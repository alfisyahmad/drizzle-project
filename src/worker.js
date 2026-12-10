/**
 * Drizzle Project — Cloudflare Worker API & D1 Sync Handler
 * Binding: env.DB (Cloudflare D1 - drizzle-db)
 * Binding: env.ASSETS (Static Assets)
 */

const STATE_KEY = 'drizzle_sim_db_clean_v1';

const SERVICE_TO_PRODUCT_ID = {
  'SRV-01': 1, // T-Shirt
  'SRV-02': 3, // Hoodie
  'SRV-03': 2, // Kemeja/PDH
  'SRV-04': 11, // Tote Bag
  'SRV-05': 1 // Design service fallback
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function cleanPhoneNumber(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('62')) digits = '0' + digits.slice(2);
  else if (digits.startsWith('8') && digits.length >= 9) digits = '0' + digits;
  return digits;
}

function mapPaymentStatus(status) {
  if (status === 'LUNAS') return 'Paid Full';
  if (status === 'DP_50_PAID' || status === 'DP_PAID' || status === 'DP_PARTIAL') return 'DP Verified';
  return 'Pending DP';
}

function mapOrderStatus(stage) {
  if (stage === 'SHIPPED') return 'Completed';
  if (stage === 'CANCELLED' || stage === 'RETURNED') return 'Cancelled';
  if (stage === 'MENUNGGU_DP') return 'Pending';
  return 'In Production';
}

async function ensureStateTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS drizzle_state (
      state_key VARCHAR(100) PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  ).run();
}

async function mirrorRelationalTables(db, state) {
  try {
    const customers = Array.isArray(state.customers) ? state.customers : [];
    const orders = Array.isArray(state.orders) ? state.orders : [];
    const materials = Array.isArray(state.materials) ? state.materials : [];

    const stmts = [
      db.prepare('DELETE FROM production_logs'),
      db.prepare('DELETE FROM order_details'),
      db.prepare('DELETE FROM orders'),
      db.prepare('DELETE FROM customers')
    ];

    const customerIdMap = new Map();
    customers.forEach((c, idx) => {
      const numericId = idx + 1;
      customerIdMap.set(c.customerId, numericId);
      stmts.push(
        db.prepare(
          'INSERT INTO customers (customer_id, name, organization, phone, email) VALUES (?, ?, ?, ?, ?)'
        ).bind(
          numericId,
          c.name || 'Pelanggan',
          c.organization || null,
          c.whatsapp || '',
          c.email || null
        )
      );
    });

    orders.forEach((o, idx) => {
      const orderNumId = idx + 1;
      const mappedCustId = customerIdMap.get(o.customerId) || 1;
      // Ensure fallback customer exists if orphaned
      if (!customerIdMap.has(o.customerId) && customers.length === 0 && idx === 0) {
        stmts.push(
          db.prepare(
            'INSERT OR IGNORE INTO customers (customer_id, name, organization, phone, email) VALUES (?, ?, ?, ?, ?)'
          ).bind(1, 'Klien Drizzle', null, '-', null)
        );
      }

      const trackingCode = o.orderId || o.tracking_code || `DRZ-2026-${String(orderNumId).padStart(3, '0')}`;
      stmts.push(
        db.prepare(
          'INSERT INTO orders (order_id, customer_id, total_pcs, status_payment, order_status, tracking_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          orderNumId,
          mappedCustId,
          Number(o.qty) || 0,
          mapPaymentStatus(o.paymentStatus),
          mapOrderStatus(o.kanbanStage),
          trackingCode,
          o.createdAt || new Date().toISOString()
        )
      );

      const productId = SERVICE_TO_PRODUCT_ID[o.serviceId] || 1;
      stmts.push(
        db.prepare(
          'INSERT INTO order_details (order_id, product_id, size_breakdown, mockup_url, notes) VALUES (?, ?, ?, ?, ?)'
        ).bind(
          orderNumId,
          productId,
          JSON.stringify(o.sizeBreakdown || {}),
          o.mockupUrl || null,
          o.briefUrl || ''
        )
      );

      const logs = Array.isArray(o.historyLogs) && o.historyLogs.length > 0
        ? o.historyLogs
        : [{ stage: o.kanbanStage || 'MENUNGGU_DP', timestamp: o.createdAt || new Date().toISOString() }];

      logs.forEach((log) => {
        stmts.push(
          db.prepare(
            'INSERT INTO production_logs (order_id, stage_name, updated_at) VALUES (?, ?, ?)'
          ).bind(
            orderNumId,
            log.stage || o.kanbanStage || 'MENUNGGU_DP',
            log.timestamp || new Date().toISOString()
          )
        );
      });
    });

    if (materials.length > 0) {
      stmts.push(db.prepare('DELETE FROM materials_scm'));
      materials.forEach((m, idx) => {
        const stockQty = Math.round(Number(m.currentStock) || 0);
        const minStock = Math.round(Number(m.minThreshold) || 0);
        const restockStatus = stockQty <= minStock ? 'Perlu Restock' : 'Aman';
        stmts.push(
          db.prepare(
            'INSERT INTO materials_scm (material_id, material_name, unit, stock_qty, min_stock, supplier_name, restock_status) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).bind(
            idx + 1,
            m.materialName || m.materialId || 'Material',
            m.unit || 'Pcs',
            stockQty,
            minStock,
            m.supplierName || 'Supplier',
            restockStatus
          )
        );
      });
    }

    await db.batch(stmts);
  } catch (err) {
    console.warn('[Worker] Relational mirror skipped/partial:', err && err.message ? err.message : err);
  }
}

function searchOrdersInState(state, rawQuery) {
  const query = (rawQuery || '').trim();
  if (!query || !state) return null;

  const orders = Array.isArray(state.orders) ? state.orders : [];
  const customers = Array.isArray(state.customers) ? state.customers : [];
  const cleanQ = cleanPhoneNumber(query);
  const upperQ = query.toUpperCase();

  const directOrder = orders.find((o) =>
    (o.orderId && o.orderId.toUpperCase() === upperQ) ||
    (o.tracking_code && o.tracking_code.toUpperCase() === upperQ)
  );

  if (directOrder) {
    const cust = customers.find((c) => c.customerId === directOrder.customerId) || {};
    const siblingOrders = orders.filter((o) => o.customerId === directOrder.customerId);
    return {
      matchType: 'ORDER',
      activeOrder: directOrder,
      customer: cust,
      allOrders: siblingOrders.length > 0 ? siblingOrders : [directOrder]
    };
  }

  const matchedCustomer = customers.find((c) => {
    const cPhoneClean = cleanPhoneNumber(c.whatsapp);
    return (cleanQ.length >= 4 && cPhoneClean && (cPhoneClean.includes(cleanQ) || cleanQ.includes(cPhoneClean))) ||
      (c.name && c.name.toLowerCase().includes(query.toLowerCase()));
  });

  if (matchedCustomer) {
    const custOrders = orders.filter((o) => o.customerId === matchedCustomer.customerId);
    if (custOrders.length > 0) {
      return {
        matchType: 'CUSTOMER',
        customer: matchedCustomer,
        activeOrder: custOrders[0],
        allOrders: custOrders
      };
    }
    return {
      matchType: 'CUSTOMER_NO_ORDERS',
      customer: matchedCustomer,
      activeOrder: null,
      allOrders: []
    };
  }

  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith('/api/')) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: 'D1 binding DB is not configured.' }, 500);
      }

      try {
        if (path === '/api/health' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const tablesRes = await env.DB.prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
          ).all();
          return jsonResponse({
            ok: true,
            database: 'drizzle-db',
            tables: (tablesRes.results || []).map((r) => r.name)
          });
        }

        if (path === '/api/db' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const row = await env.DB.prepare(
            'SELECT payload, updated_at FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          if (!row) {
            return jsonResponse({ ok: true, exists: false, data: null });
          }

          return jsonResponse({
            ok: true,
            exists: true,
            data: JSON.parse(row.payload),
            updatedAt: row.updated_at
          });
        }

        if (path === '/api/db' && request.method === 'PUT') {
          await ensureStateTable(env.DB);
          const body = await request.json();
          const state = body && body.data ? body.data : body;
          if (!state || typeof state !== 'object' || Array.isArray(state)) {
            return jsonResponse({ ok: false, error: 'Invalid database state payload.' }, 400);
          }

          const serialized = JSON.stringify(state);
          await env.DB.prepare(
            `INSERT INTO drizzle_state (state_key, payload, updated_at)
             VALUES (?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(state_key) DO UPDATE SET
               payload = excluded.payload,
               updated_at = CURRENT_TIMESTAMP`
          ).bind(STATE_KEY, serialized).run();

          await mirrorRelationalTables(env.DB, state);

          return jsonResponse({
            ok: true,
            saved: true,
            ordersCount: Array.isArray(state.orders) ? state.orders.length : 0,
            customersCount: Array.isArray(state.customers) ? state.customers.length : 0
          });
        }

        if (path === '/api/tracking' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const query = (url.searchParams.get('q') || '').trim();
          const row = await env.DB.prepare(
            'SELECT payload, updated_at FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          if (!row) {
            return jsonResponse({ ok: true, exists: false, result: null });
          }

          const state = JSON.parse(row.payload);
          const result = query ? searchOrdersInState(state, query) : null;
          return jsonResponse({
            ok: true,
            exists: true,
            result,
            ordersCount: Array.isArray(state.orders) ? state.orders.length : 0,
            updatedAt: row.updated_at
          });
        }

        if (path === '/api/reset' && request.method === 'POST') {
          await ensureStateTable(env.DB);
          let body = null;
          try {
            body = await request.json();
          } catch (_) {
            body = null;
          }

          const cleanState = body && body.data && typeof body.data === 'object' ? body.data : null;
          if (cleanState) {
            await env.DB.prepare(
              `INSERT INTO drizzle_state (state_key, payload, updated_at)
               VALUES (?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(state_key) DO UPDATE SET
                 payload = excluded.payload,
                 updated_at = CURRENT_TIMESTAMP`
            ).bind(STATE_KEY, JSON.stringify(cleanState)).run();
            await mirrorRelationalTables(env.DB, cleanState);
          } else {
            await env.DB.prepare('DELETE FROM drizzle_state WHERE state_key = ?').bind(STATE_KEY).run();
            await mirrorRelationalTables(env.DB, { customers: [], orders: [], materials: [] });
          }

          return jsonResponse({ ok: true, reset: true });
        }

        return jsonResponse({ ok: false, error: 'API endpoint not found.' }, 404);
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err && err.message ? err.message : 'Internal D1 Worker Error' },
          500
        );
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  }
};

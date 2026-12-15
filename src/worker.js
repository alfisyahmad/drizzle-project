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
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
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

function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '-';
  if (digits.length <= 6) return digits.slice(0, 2) + '••••';
  return digits.slice(0, 4) + '••••' + digits.slice(-3);
}

function maskEmail(email) {
  const raw = String(email || '').trim();
  if (!raw || !raw.includes('@')) return '-';
  const [local, domain] = raw.split('@');
  const prefix = local.length > 2 ? local.slice(0, 2) : local.slice(0, 1);
  return `${prefix}***@${domain}`;
}

function maskAddress(address) {
  const raw = String(address || '').trim();
  if (!raw) return 'Studio Drizzle Solo (Pick-up)';
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return `Alamat terverifikasi (${parts.slice(-2).join(', ')})`;
  }
  return `${raw.slice(0, Math.min(8, raw.length))}•••• (Terverifikasi)`;
}

function sanitizeCustomerForTracking(cust) {
  if (!cust || typeof cust !== 'object') return {};
  return {
    customerId: cust.customerId || '',
    name: cust.name || 'Klien Drizzle',
    organization: cust.organization || 'Umum',
    segment: cust.segment || 'Baru',
    whatsapp: maskPhone(cust.whatsapp),
    email: maskEmail(cust.email),
    address: maskAddress(cust.address)
  };
}

function sanitizeOrderForTracking(order) {
  if (!order || typeof order !== 'object') return null;
  return {
    orderId: order.orderId,
    tracking_code: order.tracking_code || order.orderId,
    serviceId: order.serviceId,
    serviceName: order.serviceName,
    serviceMode: order.serviceMode,
    qty: order.qty,
    sizeBreakdown: order.sizeBreakdown || null,
    briefUrl: order.briefUrl || '-',
    totalPrice: order.totalPrice || 0,
    dpAmount: order.dpAmount || Math.round((order.totalPrice || 0) * 0.5),
    paidAmount: order.paidAmount || 0,
    paymentStatus: order.paymentStatus || 'UNPAID',
    kanbanStage: order.kanbanStage || 'MENUNGGU_DP',
    waitingPO: Boolean(order.waitingPO),
    poShortage: Array.isArray(order.poShortage) ? order.poShortage : [],
    trackingResi: order.trackingResi || '',
    shippingCarrier: order.shippingCarrier || '',
    cancelReason: order.cancelReason || '',
    returnReason: order.returnReason || '',
    returnRefundAmount: order.returnRefundAmount || 0,
    createdAt: order.createdAt || '-',
    historyLogs: Array.isArray(order.historyLogs) ? order.historyLogs : []
  };
}

function constantTimeEqual(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  if (strA.length !== strB.length) return false;
  let diff = 0;
  for (let i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

function getProvidedAdminKey(request) {
  const xKey = request.headers.get('X-Admin-Key');
  if (xKey) return xKey.trim();
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function isAdminAuthorized(request, env) {
  const secret = env && env.ADMIN_API_KEY ? String(env.ADMIN_API_KEY).trim() : '';
  if (!secret) return { configured: false, authorized: true };
  const provided = getProvidedAdminKey(request);
  return { configured: true, authorized: constantTimeEqual(provided, secret) };
}

function isOriginAllowed(request, url, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  if (origin === url.origin) return true;
  const extra = env && env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS) : '';
  if (!extra) return false;
  const allowedList = extra.split(',').map((s) => s.trim()).filter(Boolean);
  return allowedList.includes(origin);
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

    const categories = Array.isArray(state.financeCategories) ? state.financeCategories : [];
    if (categories.length > 0) {
      stmts.push(db.prepare('DELETE FROM finance_categories'));
      categories.forEach((cat) => {
        stmts.push(
          db.prepare(
            'INSERT OR REPLACE INTO finance_categories (category_id, name, tx_type, is_default) VALUES (?, ?, ?, ?)'
          ).bind(
            cat.categoryId || 'CAT-OTHER',
            cat.name || 'Lainnya',
            cat.txType || 'EXPENSE',
            cat.isDefault ? 1 : 0
          )
        );
      });
    }

    const ledger = Array.isArray(state.financeLedger) ? state.financeLedger : [];
    stmts.push(db.prepare('DELETE FROM finance_ledger'));
    ledger.forEach((tx, idx) => {
      stmts.push(
        db.prepare(
          'INSERT INTO finance_ledger (tx_id, tx_date, tx_type, category_id, category_name, account_name, order_code, po_code, amount, description, source, idempotency_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          tx.txId || `TRX-${String(idx + 1).padStart(3, '0')}`,
          tx.txDate || new Date().toISOString().slice(0, 16).replace('T', ' '),
          tx.txType || 'EXPENSE',
          tx.categoryId || null,
          tx.categoryName || null,
          tx.account || 'Transfer Bank BCA',
          tx.orderId || null,
          tx.poId || null,
          Math.round(Number(tx.amount) || 0),
          tx.description || tx.note || '',
          tx.source || 'MANUAL',
          tx.idempotencyKey || null
        )
      );
    });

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

  // 1. Exact Tracking Code / Order ID match
  const directOrder = orders.find((o) =>
    (o.orderId && o.orderId.toUpperCase() === upperQ) ||
    (o.tracking_code && o.tracking_code.toUpperCase() === upperQ)
  );

  if (directOrder) {
    const cust = customers.find((c) => c.customerId === directOrder.customerId) || {};
    const siblingOrders = orders.filter((o) => o.customerId === directOrder.customerId);
    return {
      matchType: 'ORDER',
      activeOrder: sanitizeOrderForTracking(directOrder),
      customer: sanitizeCustomerForTracking(cust),
      allOrders: (siblingOrders.length > 0 ? siblingOrders : [directOrder]).map(sanitizeOrderForTracking)
    };
  }

  // 2. Strict WhatsApp Number match (>= 8 digits exact normalized phone, never partial name wildcard)
  if (cleanQ.length >= 8) {
    const matchedCustomer = customers.find((c) => {
      const cPhoneClean = cleanPhoneNumber(c.whatsapp);
      return cPhoneClean && cPhoneClean === cleanQ;
    });

    if (matchedCustomer) {
      const custOrders = orders.filter((o) => o.customerId === matchedCustomer.customerId);
      if (custOrders.length > 0) {
        return {
          matchType: 'CUSTOMER',
          customer: sanitizeCustomerForTracking(matchedCustomer),
          activeOrder: sanitizeOrderForTracking(custOrders[0]),
          allOrders: custOrders.map(sanitizeOrderForTracking)
        };
      }
      return {
        matchType: 'CUSTOMER_NO_ORDERS',
        customer: sanitizeCustomerForTracking(matchedCustomer),
        activeOrder: null,
        allOrders: []
      };
    }
  }

  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith('/api/')) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: 'Database service unavailable.' }, 500);
      }

      if (!isOriginAllowed(request, url, env)) {
        return jsonResponse({ ok: false, error: 'Cross-origin request forbidden.' }, 403);
      }

      try {
        if (path === '/api/health' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const tablesRes = await env.DB.prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
          ).all();
          const authProtected = Boolean(env && env.ADMIN_API_KEY && String(env.ADMIN_API_KEY).trim().length > 0);
          return jsonResponse({
            ok: true,
            database: 'drizzle-db',
            authProtected,
            tables: (tablesRes.results || []).map((r) => r.name)
          });
        }

        if (path === '/api/db' && request.method === 'GET') {
          const auth = isAdminAuthorized(request, env);
          if (!auth.authorized) {
            return jsonResponse({ ok: false, error: 'Unauthorized', authRequired: true }, 401);
          }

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
          const auth = isAdminAuthorized(request, env);
          if (!auth.authorized) {
            return jsonResponse({ ok: false, error: 'Unauthorized', authRequired: true }, 401);
          }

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

        // Public write-only order intake endpoint (never exposes full customer DB to public client)
        if (path === '/api/orders' && request.method === 'POST') {
          await ensureStateTable(env.DB);
          const body = await request.json();
          const incomingOrder = body && body.order;
          const incomingCustomer = body && body.customer;
          if (!incomingOrder || typeof incomingOrder !== 'object' || !incomingOrder.orderId || !incomingCustomer || !incomingCustomer.whatsapp) {
            return jsonResponse({ ok: false, error: 'Invalid order payload.' }, 400);
          }

          const row = await env.DB.prepare(
            'SELECT payload FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          const state = row ? JSON.parse(row.payload) : {
            customers: [],
            orders: [],
            materials: [],
            purchaseOrders: [],
            financeLedger: []
          };
          if (!Array.isArray(state.customers)) state.customers = [];
          if (!Array.isArray(state.orders)) state.orders = [];

          // Merge or insert customer safely without overwriting full DB
          const phoneClean = cleanPhoneNumber(incomingCustomer.whatsapp);
          const existingCust = state.customers.find((c) => cleanPhoneNumber(c.whatsapp) === phoneClean);
          if (existingCust) {
            existingCust.totalOrders = (existingCust.totalOrders || 0) + 1;
            existingCust.totalSpent = (existingCust.totalSpent || 0) + (Number(incomingOrder.totalPrice) || 0);
            existingCust.lastOrderAt = incomingCustomer.lastOrderAt || incomingOrder.createdAt;
            if (incomingCustomer.organization) {
              existingCust.organization = incomingCustomer.organization;
              existingCust.segment = 'Instansi';
            } else if (existingCust.segment !== 'Instansi') {
              existingCust.segment = 'Repeat';
            }
            if (incomingCustomer.name) existingCust.name = incomingCustomer.name;
            if (incomingCustomer.email) existingCust.email = incomingCustomer.email;
            if (incomingCustomer.address) existingCust.address = incomingCustomer.address;
            incomingOrder.customerId = existingCust.customerId;
          } else {
            state.customers.push(incomingCustomer);
          }

          if (!state.orders.some((o) => o.orderId === incomingOrder.orderId)) {
            state.orders.unshift(incomingOrder);
          }

          if (Array.isArray(body.materials) && body.materials.length > 0) {
            state.materials = body.materials;
          }
          if (Array.isArray(body.purchaseOrders) && body.purchaseOrders.length > 0) {
            state.purchaseOrders = body.purchaseOrders;
          }

          await env.DB.prepare(
            `INSERT INTO drizzle_state (state_key, payload, updated_at)
             VALUES (?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(state_key) DO UPDATE SET
               payload = excluded.payload,
               updated_at = CURRENT_TIMESTAMP`
          ).bind(STATE_KEY, JSON.stringify(state)).run();

          await mirrorRelationalTables(env.DB, state);

          return jsonResponse({
            ok: true,
            saved: true,
            orderId: incomingOrder.orderId
          }, 201);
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
            updatedAt: row.updated_at
          });
        }

        if (path === '/api/reset' && request.method === 'POST') {
          const auth = isAdminAuthorized(request, env);
          if (!auth.authorized) {
            return jsonResponse({ ok: false, error: 'Unauthorized', authRequired: true }, 401);
          }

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
        console.error('[Worker] Internal D1 API error:', err && err.message ? err.message : err);
        return jsonResponse({ ok: false, error: 'Internal server error.' }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  }
};

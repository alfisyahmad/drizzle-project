/**
 * Cloudflare Pages Function: /api/state
 * Synchronizes full DrizzleOS CRM, SCM, ERP & Orders state with Cloudflare D1 (binding: DB).
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json; charset=utf-8'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: CORS_HEADERS
  });
}

async function ensureSchema(db) {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS drizzle_state (
        state_key TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS drizzle_orders (
        order_code TEXT PRIMARY KEY,
        client_name TEXT NOT NULL,
        wa_number TEXT NOT NULL,
        service_name TEXT NOT NULL,
        total_amount INTEGER NOT NULL DEFAULT 0,
        dp_amount INTEGER NOT NULL DEFAULT 0,
        payment_method TEXT NOT NULL DEFAULT 'BANK_SAMPLE',
        status TEXT NOT NULL DEFAULT 'MENUNGGU_DP',
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
  ]);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    const stateRow = await db
      .prepare("SELECT state_json, updated_at FROM drizzle_state WHERE state_key = 'main' LIMIT 1")
      .first();

    const { results: orderRows } = await db
      .prepare('SELECT payload_json, order_code, status, updated_at FROM drizzle_orders ORDER BY created_at DESC')
      .all();

    let state = null;
    if (stateRow && stateRow.state_json) {
      try {
        state = JSON.parse(stateRow.state_json);
      } catch (e) {}
    }

    const orders = (orderRows || []).map((r) => {
      try {
        return JSON.parse(r.payload_json);
      } catch (e) {
        return { orderId: r.order_code, kanbanStage: r.status };
      }
    });

    return jsonResponse({
      ok: true,
      hasData: Boolean(state || orders.length > 0),
      state,
      orders,
      updated_at: stateRow ? stateRow.updated_at : null
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to read state' }, 500);
  }
}

async function handleSaveState(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    const body = await context.request.json();
    const now = new Date().toISOString();

    const orders = Array.isArray(body.orders) ? body.orders : [];
    const customers = Array.isArray(body.customers) ? body.customers : [];
    const customerMap = new Map(customers.map((c) => [c.customerId, c]));

    // Store non-order collections in drizzle_state (also keep orders count metadata)
    const statePayload = {
      schemaVersion: body.schemaVersion,
      tenantConfig: body.tenantConfig,
      services: body.services,
      customers,
      materials: body.materials,
      purchaseOrders: body.purchaseOrders,
      financeLedger: body.financeLedger
    };

    const stmts = [
      db.prepare(`
        INSERT INTO drizzle_state (state_key, state_json, updated_at)
        VALUES ('main', ?, ?)
        ON CONFLICT(state_key) DO UPDATE SET
          state_json = excluded.state_json,
          updated_at = excluded.updated_at
      `).bind(JSON.stringify(statePayload), now)
    ];

    // Sync orders table with current active orders list
    if (orders.length === 0) {
      stmts.push(db.prepare('DELETE FROM drizzle_orders'));
    } else {
      for (const o of orders) {
        const cust = customerMap.get(o.customerId) || {};
        const orderCode = String(o.orderId || o.order_code || '').trim();
        if (!orderCode) continue;
        stmts.push(
          db.prepare(`
            INSERT INTO drizzle_orders (
              order_code, client_name, wa_number, service_name,
              total_amount, dp_amount, payment_method, status,
              payload_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(order_code) DO UPDATE SET
              client_name = excluded.client_name,
              wa_number = excluded.wa_number,
              service_name = excluded.service_name,
              total_amount = excluded.total_amount,
              dp_amount = excluded.dp_amount,
              payment_method = excluded.payment_method,
              status = excluded.status,
              payload_json = excluded.payload_json,
              updated_at = excluded.updated_at
          `).bind(
            orderCode,
            String(cust.name || o.client_name || 'Pelanggan'),
            String(cust.whatsapp || o.wa_number || ''),
            String(o.serviceName || o.serviceId || 'Custom Order'),
            Number(o.totalPrice || 0) || 0,
            Number(o.dpAmount || 0) || 0,
            String(o.paymentMethod || 'BANK_SAMPLE'),
            String(o.kanbanStage || 'MENUNGGU_DP'),
            JSON.stringify(o),
            String(o.createdAt || now),
            now
          )
        );
      }
    }

    await db.batch(stmts);
    return jsonResponse({ ok: true, ordersCount: orders.length, updated_at: now });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to save state' }, 500);
  }
}

export async function onRequestPost(context) {
  return handleSaveState(context);
}

export async function onRequestPut(context) {
  return handleSaveState(context);
}

export async function onRequestPatch(context) {
  return handleSaveState(context);
}

export async function onRequestDelete(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    await db.batch([
      db.prepare('DELETE FROM drizzle_orders'),
      db.prepare("DELETE FROM drizzle_state WHERE state_key = 'main'")
    ]);
    return jsonResponse({ ok: true, reset: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to reset state' }, 500);
  }
}

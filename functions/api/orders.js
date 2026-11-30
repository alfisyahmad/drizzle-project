/**
 * Cloudflare Pages Function: /api/orders
 * Handles GET, POST, PUT, PATCH, DELETE for Drizzle Project orders in Cloudflare D1 (binding: DB).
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
  await db.prepare(`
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
  `).run();
}

function normalizePhoneDigits(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('62')) digits = '0' + digits.slice(2);
  return digits;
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
    const url = new URL(context.request.url);
    const code = (url.searchParams.get('code') || '').trim().toUpperCase();
    const wa = (url.searchParams.get('wa') || url.searchParams.get('phone') || '').trim();
    const q = (url.searchParams.get('q') || '').trim();

    if (code) {
      const row = await db
        .prepare('SELECT * FROM drizzle_orders WHERE UPPER(order_code) = ? LIMIT 1')
        .bind(code)
        .first();
      return jsonResponse({
        ok: true,
        order: row ? safeParsePayload(row) : null,
        orders: row ? [safeParsePayload(row)] : []
      });
    }

    const searchQuery = wa || q;
    if (searchQuery) {
      const upperQ = searchQuery.toUpperCase();
      const normDigits = normalizePhoneDigits(searchQuery);
      const { results } = await db
        .prepare('SELECT * FROM drizzle_orders ORDER BY created_at DESC')
        .all();

      const matched = (results || []).filter((row) => {
        if (String(row.order_code || '').toUpperCase() === upperQ) return true;
        if (normDigits.length >= 6) {
          const rowDigits = normalizePhoneDigits(row.wa_number);
          return rowDigits === normDigits || rowDigits.endsWith(normDigits) || normDigits.endsWith(rowDigits);
        }
        return false;
      }).map(safeParsePayload);

      return jsonResponse({
        ok: true,
        order: matched[0] || null,
        orders: matched
      });
    }

    const { results } = await db
      .prepare('SELECT * FROM drizzle_orders ORDER BY created_at DESC')
      .all();

    return jsonResponse({
      ok: true,
      orders: (results || []).map(safeParsePayload)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to query orders' }, 500);
  }
}

export async function onRequestPost(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    const body = await context.request.json();
    const orderCode = String(body.order_code || body.orderId || '').trim();
    if (!orderCode) {
      return jsonResponse({ ok: false, error: 'order_code is required' }, 400);
    }

    const clientName = String(body.client_name || body.customerName || 'Pelanggan').trim();
    const waNumber = String(body.wa_number || body.whatsapp || '').trim();
    const serviceName = String(body.service_name || body.serviceName || body.serviceId || 'Custom Order').trim();
    const totalAmount = Number(body.total_amount ?? body.totalPrice ?? 0) || 0;
    const dpAmount = Number(body.dp_amount ?? body.dpAmount ?? 0) || 0;
    const paymentMethod = String(body.payment_method || body.paymentMethod || 'BANK_SAMPLE').trim();
    const status = String(body.status || body.kanbanStage || 'MENUNGGU_DP').trim();
    const payloadJson = typeof body.payload_json === 'string'
      ? body.payload_json
      : JSON.stringify(body.payload_json || body);
    const createdAt = String(body.created_at || body.createdAt || new Date().toISOString());
    const updatedAt = new Date().toISOString();

    await db.prepare(`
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
      orderCode, clientName, waNumber, serviceName,
      totalAmount, dpAmount, paymentMethod, status,
      payloadJson, createdAt, updatedAt
    ).run();

    return jsonResponse({ ok: true, order_code: orderCode, status }, 201);
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to save order' }, 500);
  }
}

async function handleUpdate(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    const body = await context.request.json();
    const orderCode = String(body.order_code || body.orderId || '').trim();
    if (!orderCode) {
      return jsonResponse({ ok: false, error: 'order_code is required' }, 400);
    }

    const existing = await db
      .prepare('SELECT * FROM drizzle_orders WHERE order_code = ? LIMIT 1')
      .bind(orderCode)
      .first();

    if (!existing) {
      return jsonResponse({ ok: false, error: 'Order not found' }, 404);
    }

    const status = String(body.status || body.kanbanStage || existing.status);
    const paymentMethod = String(body.payment_method || body.paymentMethod || existing.payment_method);
    const totalAmount = Number(body.total_amount ?? body.totalPrice ?? existing.total_amount) || 0;
    const dpAmount = Number(body.dp_amount ?? body.dpAmount ?? existing.dp_amount) || 0;
    const payloadJson = body.payload_json
      ? (typeof body.payload_json === 'string' ? body.payload_json : JSON.stringify(body.payload_json))
      : existing.payload_json;
    const updatedAt = new Date().toISOString();

    await db.prepare(`
      UPDATE drizzle_orders
      SET status = ?, payment_method = ?, total_amount = ?, dp_amount = ?, payload_json = ?, updated_at = ?
      WHERE order_code = ?
    `).bind(status, paymentMethod, totalAmount, dpAmount, payloadJson, updatedAt, orderCode).run();

    return jsonResponse({ ok: true, order_code: orderCode, status });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to update order' }, 500);
  }
}

export async function onRequestPut(context) {
  return handleUpdate(context);
}

export async function onRequestPatch(context) {
  return handleUpdate(context);
}

export async function onRequestDelete(context) {
  const db = context.env && context.env.DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'D1 binding DB not configured' }, 503);
  }

  try {
    await ensureSchema(db);
    const url = new URL(context.request.url);
    let code = (url.searchParams.get('code') || '').trim();
    const clearAll = url.searchParams.get('all') === 'true';

    if (clearAll) {
      await db.prepare('DELETE FROM drizzle_orders').run();
      return jsonResponse({ ok: true, cleared: true });
    }

    if (!code) {
      try {
        const body = await context.request.json();
        code = String(body.order_code || body.orderId || '').trim();
      } catch (e) {}
    }

    if (!code) {
      return jsonResponse({ ok: false, error: 'order_code is required' }, 400);
    }

    await db.prepare('DELETE FROM drizzle_orders WHERE order_code = ?').bind(code).run();
    return jsonResponse({ ok: true, deleted: code });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to delete order' }, 500);
  }
}

function safeParsePayload(row) {
  let parsed = {};
  try {
    parsed = JSON.parse(row.payload_json || '{}');
  } catch (e) {}
  return {
    ...parsed,
    orderId: parsed.orderId || row.order_code,
    order_code: row.order_code,
    client_name: row.client_name,
    wa_number: row.wa_number,
    serviceName: parsed.serviceName || row.service_name,
    totalPrice: parsed.totalPrice ?? row.total_amount,
    dpAmount: parsed.dpAmount ?? row.dp_amount,
    paymentMethod: parsed.paymentMethod || row.payment_method,
    kanbanStage: parsed.kanbanStage || row.status,
    updatedAt: row.updated_at
  };
}

/**
 * Drizzle Project — Cloudflare Worker Entrypoint (Static Assets + D1 API)
 * Routes /api/orders and /api/state to D1 handlers, and serves static assets via env.ASSETS.
 */

import * as ordersHandlers from './functions/api/orders.js';
import * as stateHandlers from './functions/api/state.js';

const METHOD_MAP = {
  OPTIONS: 'onRequestOptions',
  GET: 'onRequestGet',
  POST: 'onRequestPost',
  PUT: 'onRequestPut',
  PATCH: 'onRequestPatch',
  DELETE: 'onRequestDelete'
};

async function dispatchApi(handlers, request, env, ctx) {
  const fnName = METHOD_MAP[request.method.toUpperCase()];
  const handler = fnName ? handlers[fnName] : null;
  if (typeof handler === 'function') {
    return handler({ request, env, ctx });
  }
  return new Response(
    JSON.stringify({ ok: false, error: `Method ${request.method} not allowed` }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      }
    }
  );
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (pathname === '/api/orders') {
      return dispatchApi(ordersHandlers, request, env, ctx);
    }

    if (pathname === '/api/state') {
      return dispatchApi(stateHandlers, request, env, ctx);
    }

    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static assets binding (ASSETS) is not configured.', { status: 500 });
  }
};

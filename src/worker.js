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

const ALLOWED_KANBAN_STAGES = new Set([
  'MENUNGGU_DP', 'DESIGN', 'PRINTING', 'SEWING', 'QC', 'SHIPPED', 'CANCELLED', 'RETURNED'
]);
const ALLOWED_PAYMENT_STATUSES = new Set([
  'UNPAID', 'DP_PARTIAL', 'DP_50_PAID', 'DP_PAID', 'LUNAS'
]);
const ALLOWED_TX_TYPES = new Set(['INCOME', 'EXPENSE', 'REFUND']);
const ALLOWED_PO_STATUSES = new Set(['ORDERED', 'RECEIVED', 'CANCELLED']);
const ORDER_ID_REGEX = /^DRZ-\d{4}-\d{3,}$/;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_IMAGE_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_PAYMENT_PROOF_DATA_URL_CHARS = 700000;

const WORKER_DEFAULT_SERVICES = [
  {
    serviceId: 'SRV-01',
    category: 'APPAREL',
    name: 'Kaos Cotton Combed 24s',
    basePrice: 73000,
    minQty: 12,
    bomRecipe: [
      { materialId: 'MAT-01', qtyPerUnit: 0.034 },
      { materialId: 'MAT-04', qtyPerUnit: 0.05 },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true }
    ]
  },
  {
    serviceId: 'SRV-02',
    category: 'APPAREL',
    name: 'Hoodie / Crewneck Fleece',
    basePrice: 155000,
    minQty: 12,
    bomRecipe: [
      { materialId: 'MAT-03', qtyPerUnit: 0.05 },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true }
    ]
  },
  {
    serviceId: 'SRV-03',
    category: 'APPAREL',
    name: 'Kemeja PDH / Workshirt American Drill',
    basePrice: 120000,
    minQty: 12,
    bomRecipe: [
      { materialId: 'MAT-02', qtyPerUnit: 0.04 },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true }
    ]
  },
  {
    serviceId: 'SRV-04',
    category: 'MERCH',
    name: 'Totebag / Merchandise Custom',
    basePrice: 35000,
    minQty: 24,
    bomRecipe: [
      { materialId: 'MAT-02', qtyPerUnit: 0.02 },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true }
    ]
  },
  {
    serviceId: 'SRV-05',
    category: 'DESIGN',
    name: 'Jasa Desain Grafis & Mockup',
    basePrice: 0,
    minQty: 24,
    bomRecipe: []
  }
];

const WORKER_DEFAULT_MATERIALS = [
  { materialId: 'MAT-01', materialName: 'Kain Cotton Combed', unit: 'Roll', currentStock: 50, minThreshold: 10, unitCost: 1250000, supplierName: 'CV Tekstil Mandiri Bandung', isMandatoryPack1to1: false },
  { materialId: 'MAT-02', materialName: 'Kain American Drill', unit: 'Roll', currentStock: 30, minThreshold: 8, unitCost: 1450000, supplierName: 'PT Sinar Sandang Utama', isMandatoryPack1to1: false },
  { materialId: 'MAT-03', materialName: 'Kain Fleece', unit: 'Roll', currentStock: 25, minThreshold: 6, unitCost: 1650000, supplierName: 'PT Dunia Tekstil Bandung', isMandatoryPack1to1: false },
  { materialId: 'MAT-04', materialName: 'Tinta Sablon DTF/Plastisol', unit: 'Kg', currentStock: 40, minThreshold: 10, unitCost: 180000, supplierName: 'Mitra Kimia Sablon Grafika', isMandatoryPack1to1: false },
  { materialId: 'MAT-05', materialName: 'Polymailer & Box Packaging Drizzle', unit: 'Pcs', currentStock: 500, minThreshold: 100, unitCost: 2500, supplierName: 'CV Packindo Solusindo', isMandatoryPack1to1: true },
  { materialId: 'MAT-06', materialName: 'Thank You Card & Care Label', unit: 'Pcs', currentStock: 500, minThreshold: 100, unitCost: 500, supplierName: 'Percetakan Grafika Solo', isMandatoryPack1to1: true }
];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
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

function sanitizePaymentProof(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Data bukti pembayaran tidak valid.' };
  }
  const dataUrl = String(raw.dataUrl || '').trim();
  if (!SAFE_IMAGE_DATA_URL_REGEX.test(dataUrl)) {
    return { valid: false, error: 'Format foto bukti pembayaran tidak didukung. Gunakan file gambar PNG, JPG, JPEG, WEBP, GIF, BMP, atau AVIF.' };
  }
  if (dataUrl.length > MAX_PAYMENT_PROOF_DATA_URL_CHARS) {
    return { valid: false, error: 'Ukuran foto bukti pembayaran terlalu besar setelah dikompres. Gunakan foto yang lebih kecil.' };
  }
  const fileName = sanitizeText(raw.fileName || 'bukti-pembayaran', 120) || 'bukti-pembayaran';
  const mimeType = sanitizeText(raw.mimeType || 'image/jpeg', 40);
  const fileSizeLabel = sanitizeText(raw.fileSizeLabel || '', 30);
  const channel = sanitizeText(raw.channel || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)', 100);
  const note = sanitizeText(raw.note || '', 240);
  const uploadedAt = sanitizeText(raw.uploadedAt || new Date().toISOString().slice(0, 16).replace('T', ' '), 30);
  return {
    valid: true,
    proof: { dataUrl, fileName, mimeType, fileSizeLabel, channel, note, uploadedAt }
  };
}

function sanitizeOrderForTracking(order) {
  if (!order || typeof order !== 'object') return null;
  const proof = order.paymentProof && typeof order.paymentProof === 'object' ? order.paymentProof : null;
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
    paymentProofSummary: proof
      ? {
          fileName: sanitizeText(proof.fileName || 'bukti-pembayaran', 120),
          channel: sanitizeText(proof.channel || '', 100),
          uploadedAt: sanitizeText(proof.uploadedAt || '', 30)
        }
      : null,
    kanbanStage: order.kanbanStage || 'MENUNGGU_DP',
    waitingPO: Boolean(order.waitingPO),
    poShortage: Array.isArray(order.poShortage) ? order.poShortage : [],
    trackingResi: order.trackingResi || '',
    shippingCarrier: order.shippingCarrier || '',
    cancelReason: order.cancelReason || '',
    returnReason: order.returnReason || '',
    returnRefundAmount: order.returnRefundAmount || 0,
    createdAt: order.createdAt || '-',
    historyLogs: Array.isArray(order.historyLogs)
      ? order.historyLogs.map((log) => ({
          stage: sanitizeText(log && log.stage, 40),
          note: sanitizeText(log && log.note, 400),
          timestamp: sanitizeText(log && log.timestamp, 40),
          author: sanitizeText((log && log.author) || 'Sistem', 60)
        }))
      : []
  };
}

function isOriginAllowed(request, url, env) {
  const origin = request.headers.get('Origin');
  const extra = env && env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS) : '';
  const allowedList = extra ? extra.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const method = (request.method || 'GET').toUpperCase();
  const isMutating = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';

  const secFetchSite = (request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
  if (origin) {
    const isWebViewNullSameOrigin = origin === 'null' && secFetchSite === 'same-origin';
    if (!isWebViewNullSameOrigin && origin !== url.origin && !allowedList.includes(origin)) {
      return false;
    }
  } else if (isMutating) {
    const referer = request.headers.get('Referer');
    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (refOrigin !== url.origin && !allowedList.includes(refOrigin)) {
          return false;
        }
      } catch (_) {
        return false;
      }
    }
  }

  // Tolak permintaan mutasi lintas situs (CSRF defense-in-depth)
  if (isMutating) {
    if (secFetchSite === 'cross-site' && (!origin || !allowedList.includes(origin))) {
      return false;
    }
  }

  return true;
}

function hasUnsafePrototypeKeys(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 12) return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafePrototypeKeys(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasUnsafePrototypeKeys(value[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function isValidCalendarDate(dateStr) {
  const dk = String(dateStr || '').trim().slice(0, 10);
  if (!DATE_KEY_REGEX.test(dk)) return false;
  const [y, m, d] = dk.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === d;
}

function calculateWorkerTieredPrice(basePrice, totalPcs) {
  const base = Math.max(0, Math.round(Number(basePrice) || 0));
  if (totalPcs >= 650) return Math.round(base * 0.80);
  if (totalPcs >= 350) return Math.round(base * 0.85);
  if (totalPcs >= 150) return Math.round(base * 0.90);
  if (totalPcs >= 50) return Math.round(base * 0.95);
  return base;
}

function containsUnsafeUriScheme(text) {
  const val = String(text || '').toLowerCase();
  return /(?:^|[\s:|])(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/i.test(val);
}

function hasJsonContentType(request) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  return ct.includes('application/json');
}

async function readJsonWithLimit(request, maxBytes = 1048576) {
  const lenHeader = request.headers.get('Content-Length');
  if (lenHeader && Number(lenHeader) > maxBytes) {
    return { error: 'Ukuran payload melebihi batas maksimal yang diizinkan.', status: 413 };
  }
  let raw = '';
  try {
    raw = await request.text();
  } catch (_) {
    return { error: 'Gagal membaca body permintaan JSON.', status: 400 };
  }
  if (raw.length > maxBytes) {
    return { error: 'Ukuran payload melebihi batas maksimal yang diizinkan.', status: 413 };
  }
  if (!raw.trim()) {
    return { data: null };
  }
  try {
    const parsed = JSON.parse(raw);
    if (hasUnsafePrototypeKeys(parsed)) {
      return { error: 'Payload JSON mengandung kunci objek yang tidak diizinkan.', status: 400 };
    }
    return { data: parsed };
  } catch (_) {
    return { error: 'Format JSON tidak valid.', status: 400 };
  }
}

function sanitizeText(val, maxLen = 300) {
  return String(val === null || val === undefined ? '' : val).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function getWorkerNowWibStr(withSeconds = false) {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, withSeconds ? 19 : 16).replace('T', ' ');
}

function appendWorkerActivityLog(state, action, summary, meta = {}) {
  if (!state || typeof state !== 'object') return;
  if (!Array.isArray(state.activityLogs)) state.activityLogs = [];
  const nowStr = getWorkerNowWibStr(true);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  state.activityLogs.unshift({
    logId: `LOG-${Date.now()}-${rand}`,
    createdAt: nowStr,
    actor: meta.actor || 'Sistem Worker',
    action: String(action || 'AKTIVITAS'),
    orderId: meta.orderId || null,
    summary: sanitizeText(summary, 400),
    meta: meta.detail ? sanitizeText(JSON.stringify(meta.detail), 400) : null
  });
  if (state.activityLogs.length > 300) {
    state.activityLogs = state.activityLogs.slice(0, 300);
  }
}

function validateAdminStatePayload(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return 'Payload state database harus berupa objek JSON yang valid.';
  }
  const arrayKeys = ['orders', 'customers', 'materials', 'purchaseOrders', 'financeLedger', 'financeCategories', 'activityLogs'];
  for (const k of arrayKeys) {
    if (state[k] !== undefined && !Array.isArray(state[k])) {
      return `Kolom '${k}' harus berupa array.`;
    }
  }
  const customers = Array.isArray(state.customers) ? state.customers : [];
  for (const c of customers) {
    if (!c || typeof c !== 'object' || !sanitizeText(c.customerId, 50) || !sanitizeText(c.name, 120)) {
      return 'Setiap pelanggan harus memiliki customerId dan nama yang valid.';
    }
    const totalOrders = Number(c.totalOrders || 0);
    const totalSpent = Number(c.totalSpent || 0);
    if (!Number.isFinite(totalOrders) || totalOrders < 0 || !Number.isFinite(totalSpent) || totalSpent < 0) {
      return `Nilai totalOrders/totalSpent pada pelanggan ${sanitizeText(c.customerId, 40)} tidak valid.`;
    }
  }

  const materials = Array.isArray(state.materials) ? state.materials : [];
  for (const m of materials) {
    if (!m || typeof m !== 'object' || !sanitizeText(m.materialId, 40)) {
      return 'Setiap material gudang harus memiliki materialId yang valid.';
    }
    const stock = Number(m.currentStock || 0);
    const minT = Number(m.minThreshold || 0);
    const uCost = Number(m.unitCost || 0);
    if (!Number.isFinite(stock) || stock < 0 || !Number.isFinite(minT) || minT < 0 || !Number.isFinite(uCost) || uCost < 0) {
      return `Nilai stok atau harga satuan material ${sanitizeText(m.materialId, 40)} tidak valid.`;
    }
  }

  const orders = Array.isArray(state.orders) ? state.orders : [];
  for (const o of orders) {
    const ordId = sanitizeText(o && o.orderId, 50);
    if (!o || typeof o !== 'object' || !ordId) {
      return 'Setiap pesanan harus memiliki orderId yang valid.';
    }
    if (!ORDER_ID_REGEX.test(ordId)) {
      return `Format kode pesanan '${ordId}' tidak valid (harus DRZ-YYYY-XXX).`;
    }
    if (o.kanbanStage && !ALLOWED_KANBAN_STAGES.has(o.kanbanStage)) {
      return `Tahap Kanban '${sanitizeText(o.kanbanStage, 40)}' tidak valid untuk pesanan ${ordId}.`;
    }
    if (o.paymentStatus && !ALLOWED_PAYMENT_STATUSES.has(o.paymentStatus)) {
      return `Status pembayaran '${sanitizeText(o.paymentStatus, 40)}' tidak valid untuk pesanan ${ordId}.`;
    }
    const qty = Number(o.qty);
    const total = Number(o.totalPrice);
    const paid = Number(o.paidAmount || 0);
    const dp = Number(o.dpAmount || 0);
    const hpp = Number(o.hppTotal || 0);
    const refund = Number(o.returnRefundAmount || 0);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isFinite(total) || total < 0 || !Number.isFinite(paid) || paid < 0 || !Number.isFinite(dp) || dp < 0 || !Number.isFinite(hpp) || hpp < 0 || !Number.isFinite(refund) || refund < 0) {
      return `Nilai angka qty/total/pembayaran/HPP pada pesanan ${ordId} tidak valid.`;
    }
    if (o.paymentProof !== undefined && o.paymentProof !== null) {
      const proofCheck = sanitizePaymentProof(o.paymentProof);
      if (!proofCheck.valid) {
        return `Bukti pembayaran pada pesanan ${ordId} tidak valid: ${proofCheck.error}`;
      }
    }
  }

  const categories = Array.isArray(state.financeCategories) ? state.financeCategories : [];
  for (const cat of categories) {
    if (!cat || typeof cat !== 'object' || !sanitizeText(cat.categoryId, 50) || !sanitizeText(cat.name, 100)) {
      return 'Entri kategori keuangan tidak valid.';
    }
    if (!ALLOWED_TX_TYPES.has(cat.txType)) {
      return `Tipe kategori '${sanitizeText(cat.txType, 30)}' tidak valid.`;
    }
  }

  const ledger = Array.isArray(state.financeLedger) ? state.financeLedger : [];
  for (const tx of ledger) {
    if (!tx || typeof tx !== 'object') {
      return 'Entri catatan keuangan tidak valid.';
    }
    if (!ALLOWED_TX_TYPES.has(tx.txType)) {
      return `Tipe transaksi '${sanitizeText(tx.txType, 30)}' tidak valid (harus INCOME, EXPENSE, atau REFUND).`;
    }
    const amt = Number(tx.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return `Nominal transaksi ${sanitizeText(tx.txId, 40)} harus angka lebih dari 0.`;
    }
    const dk = String(tx.txDate || '').trim().slice(0, 10);
    if (!dk || !isValidCalendarDate(dk)) {
      return `Format tanggal transaksi '${sanitizeText(tx.txDate, 30)}' tidak valid (gunakan YYYY-MM-DD yang sah).`;
    }
    if (!sanitizeText(tx.categoryId, 50) || !sanitizeText(tx.account || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)', 100)) {
      return `Kategori dan akun kas pada transaksi ${sanitizeText(tx.txId, 40)} wajib diisi.`;
    }
    if (tx.orderId && !ORDER_ID_REGEX.test(String(tx.orderId).trim())) {
      return `Format referensi kode pesanan '${sanitizeText(tx.orderId, 40)}' tidak valid.`;
    }
  }

  const poList = Array.isArray(state.purchaseOrders) ? state.purchaseOrders : [];
  for (const po of poList) {
    if (!po || typeof po !== 'object' || !sanitizeText(po.poId, 50)) {
      return 'Entri Purchase Order tidak valid.';
    }
    if (po.poStatus && !ALLOWED_PO_STATUSES.has(po.poStatus)) {
      return `Status PO '${sanitizeText(po.poStatus, 30)}' tidak valid.`;
    }
    const poQty = Number(po.qtyOrdered);
    const poCost = Number(po.totalCost || 0);
    if (!Number.isFinite(poQty) || poQty <= 0 || !Number.isFinite(poCost) || poCost < 0) {
      return `Jumlah atau biaya PO ${sanitizeText(po.poId, 40)} tidak valid.`;
    }
  }

  return null;
}

function applyServerBomDeductionAndAutoPO(state, newOrder, nowStr) {
  if (!newOrder || newOrder.serviceMode === 'DESIGN_ONLY') {
    newOrder.materialsDeducted = true;
    newOrder.readyForProduction = true;
    return;
  }

  if (!Array.isArray(state.materials) || state.materials.length === 0) {
    state.materials = WORKER_DEFAULT_MATERIALS.map((m) => ({ ...m }));
  }
  if (!Array.isArray(state.purchaseOrders)) {
    state.purchaseOrders = [];
  }

  const qty = Math.max(1, Math.round(Number(newOrder.qty) || 1));
  const srvObj = Array.isArray(state.services) ? state.services.find((s) => s.serviceId === newOrder.serviceId) : null;
  const defSrvObj = WORKER_DEFAULT_SERVICES.find((s) => s.serviceId === newOrder.serviceId) || null;
  let bomRecipe = (srvObj && Array.isArray(srvObj.bomRecipe) && srvObj.bomRecipe.length > 0)
    ? [...srvObj.bomRecipe]
    : (defSrvObj && Array.isArray(defSrvObj.bomRecipe) ? [...defSrvObj.bomRecipe] : []);

  if (!bomRecipe.some((r) => r.materialId === 'MAT-05')) {
    bomRecipe.push({ materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true });
  }
  if (!bomRecipe.some((r) => r.materialId === 'MAT-06')) {
    bomRecipe.push({ materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true });
  }

  let anyShortage = false;
  const shortageList = [];

  bomRecipe.forEach((item) => {
    const mat = state.materials.find((m) => m.materialId === item.materialId);
    if (!mat) return;
    const isPack1to1 = Boolean(mat.isMandatoryPack1to1 || item.isMandatoryPack1to1);
    const neededQty = isPack1to1
      ? qty
      : Math.ceil(qty * 1.03 * (Number(item.qtyPerUnit) || 1));
    const remainingStock = Number(mat.currentStock || 0) - neededQty;
    const isShortage = Number(mat.currentStock || 0) < neededQty;
    const isLowStock = remainingStock <= Number(mat.minThreshold || 0);

    if (isShortage || isLowStock) {
      const shortage = Math.max(0, neededQty - Number(mat.currentStock || 0));
      const orderQty = Math.max(shortage * 2, (Number(mat.minThreshold) || 25) * 2);
      const existingPO = state.purchaseOrders.find((p) => p.materialId === mat.materialId && p.poStatus === 'ORDERED');
      let poId = existingPO ? existingPO.poId : null;
      if (!existingPO) {
        const unitCost = Number(mat.unitCost) || 0;
        let maxPoSeq = 0;
        state.purchaseOrders.forEach((p) => {
          const match = p.poId && String(p.poId).match(/PO-\d{4}-(\d+)/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxPoSeq) maxPoSeq = num;
          }
        });
        poId = `PO-${new Date().getFullYear()}-${String(maxPoSeq + 1).padStart(3, '0')}`;
        state.purchaseOrders.unshift({
          poId,
          orderId: isShortage ? newOrder.orderId : null,
          materialId: mat.materialId,
          materialName: mat.materialName,
          qtyOrdered: orderQty,
          unit: mat.unit,
          totalCost: Math.round(orderQty * unitCost),
          vendorName: mat.supplierName || 'Vendor Rekanan',
          poStatus: 'ORDERED',
          createdAt: nowStr,
          receivedAt: null
        });
      }
      if (isShortage) {
        anyShortage = true;
        shortageList.push({
          materialId: mat.materialId,
          materialName: mat.materialName,
          neededQty,
          currentStock: Number(mat.currentStock || 0),
          poId
        });
      }
    }

    mat.currentStock = Math.max(0, remainingStock);
  });

  newOrder.materialsDeducted = !anyShortage;
  newOrder.waitingPO = anyShortage;
  newOrder.poShortage = shortageList;
  newOrder.readyForProduction = !anyShortage;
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
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS activity_logs (
      log_id VARCHAR(60) PRIMARY KEY,
      created_at VARCHAR(30) NOT NULL,
      actor VARCHAR(60) NOT NULL DEFAULT 'Admin Studio',
      action VARCHAR(60) NOT NULL,
      order_code VARCHAR(50),
      summary TEXT NOT NULL,
      meta_json TEXT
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
          tx.account || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)',
          tx.orderId || null,
          tx.poId || null,
          Math.round(Number(tx.amount) || 0),
          tx.description || tx.note || '',
          tx.source || 'MANUAL',
          tx.idempotencyKey || null
        )
      );
    });

    const activityLogs = Array.isArray(state.activityLogs) ? state.activityLogs : [];
    stmts.push(db.prepare('DELETE FROM activity_logs'));
    activityLogs.slice(0, 300).forEach((log, idx) => {
      stmts.push(
        db.prepare(
          'INSERT OR REPLACE INTO activity_logs (log_id, created_at, actor, action, order_code, summary, meta_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          sanitizeText(log.logId || `LOG-${idx + 1}`, 60),
          sanitizeText(log.createdAt || new Date().toISOString().slice(0, 19).replace('T', ' '), 30),
          sanitizeText(log.actor || 'Admin Studio', 60),
          sanitizeText(log.action || 'AKTIVITAS', 60),
          log.orderId ? sanitizeText(log.orderId, 50) : null,
          sanitizeText(log.summary || '-', 500),
          log.meta ? sanitizeText(log.meta, 500) : null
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
        return jsonResponse({ ok: false, error: 'Layanan database D1 sedang tidak tersedia.' }, 500);
      }

      if (!isOriginAllowed(request, url, env)) {
        return jsonResponse({ ok: false, error: 'Akses ditolak: permintaan lintas situs (cross-origin/CSRF) tidak diizinkan.' }, 403);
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

        if (path === '/api/orders' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const row = await env.DB.prepare(
            'SELECT payload, updated_at FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          if (!row) {
            return jsonResponse({ ok: true, exists: false, orders: [], customers: [], updatedAt: null });
          }

          const state = JSON.parse(row.payload);
          return jsonResponse({
            ok: true,
            exists: true,
            orders: Array.isArray(state.orders) ? state.orders : [],
            customers: Array.isArray(state.customers) ? state.customers : [],
            updatedAt: row.updated_at
          });
        }

        if (path === '/api/db' && request.method === 'PUT') {
          if (!hasJsonContentType(request)) {
            return jsonResponse({ ok: false, error: 'Header Content-Type harus application/json.' }, 415);
          }

          const parsed = await readJsonWithLimit(request, 4194304);
          if (parsed.error) {
            return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
          }

          await ensureStateTable(env.DB);
          const body = parsed.data;
          const state = body && body.data ? body.data : body;
          const validationErr = validateAdminStatePayload(state);
          if (validationErr) {
            return jsonResponse({ ok: false, error: validationErr }, 400);
          }

          // Cegah Admin menimpa pesanan baru dari HP yang masuk bersamaan sejak sinkronisasi terakhir
          let mergedNewOrdersCount = 0;
          const knownOrderIds = body && Array.isArray(body.knownOrderIds) ? body.knownOrderIds : null;
          if (knownOrderIds) {
            const existingRow = await env.DB.prepare(
              'SELECT payload FROM drizzle_state WHERE state_key = ?'
            ).bind(STATE_KEY).first();
            if (existingRow && existingRow.payload) {
              try {
                const remoteState = JSON.parse(existingRow.payload);
                const knownSet = new Set(knownOrderIds.map((id) => String(id || '').trim().toUpperCase()).filter(Boolean));
                const clientOrderSet = new Set((Array.isArray(state.orders) ? state.orders : []).map((o) => String((o && o.orderId) || '').trim().toUpperCase()).filter(Boolean));
                const remoteOrders = Array.isArray(remoteState.orders) ? remoteState.orders : [];
                const missingRemoteOrders = remoteOrders.filter((o) => {
                  const oid = String((o && o.orderId) || '').trim().toUpperCase();
                  return oid && !knownSet.has(oid) && !clientOrderSet.has(oid);
                });

                if (missingRemoteOrders.length > 0) {
                  if (!Array.isArray(state.orders)) state.orders = [];
                  if (!Array.isArray(state.customers)) state.customers = [];
                  if (!Array.isArray(state.activityLogs)) state.activityLogs = [];

                  const remoteCustomers = Array.isArray(remoteState.customers) ? remoteState.customers : [];
                  missingRemoteOrders.slice().reverse().forEach((ro) => {
                    state.orders.unshift(ro);
                    mergedNewOrdersCount += 1;
                    const rc = remoteCustomers.find((c) => c && c.customerId === ro.customerId);
                    if (rc && !state.customers.some((c) => c && c.customerId === rc.customerId)) {
                      state.customers.push(rc);
                    }
                  });

                  const clientLogIds = new Set(state.activityLogs.map((l) => l && l.logId).filter(Boolean));
                  const missingOrderSet = new Set(missingRemoteOrders.map((o) => o.orderId));
                  const remoteLogs = Array.isArray(remoteState.activityLogs) ? remoteState.activityLogs : [];
                  remoteLogs.forEach((rl) => {
                    if (rl && rl.logId && !clientLogIds.has(rl.logId) && (!rl.orderId || missingOrderSet.has(rl.orderId))) {
                      state.activityLogs.unshift(rl);
                    }
                  });
                  state.activityLogs = state.activityLogs.slice(0, 300);
                }
              } catch (_) {}
            }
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
            mergedNewOrdersCount,
            data: mergedNewOrdersCount > 0 ? state : undefined,
            ordersCount: Array.isArray(state.orders) ? state.orders.length : 0,
            customersCount: Array.isArray(state.customers) ? state.customers.length : 0
          });
        }

        function generateServerNextOrderId(orders) {
          const year = new Date().getFullYear();
          const prefix = `DRZ-${year}-`;
          let maxSeq = 0;
          (Array.isArray(orders) ? orders : []).forEach((o) => {
            const match = o && o.orderId && String(o.orderId).toUpperCase().match(/^DRZ-(\d{4})-(\d+)$/);
            if (match && Number(match[1]) === year) {
              const seq = parseInt(match[2], 10);
              if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
            }
          });
          return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
        }

        if (path === '/api/orders/next-id' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const row = await env.DB.prepare(
            'SELECT payload FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();
          const state = row ? JSON.parse(row.payload) : { orders: [] };
          return jsonResponse({
            ok: true,
            nextOrderId: generateServerNextOrderId(state.orders)
          });
        }

        // Public write-only order intake endpoint (strictly validated; never trusts client stock/payment/PO mutations)
        if (path === '/api/orders' && request.method === 'POST') {
          if (!hasJsonContentType(request)) {
            return jsonResponse({ ok: false, error: 'Header Content-Type harus application/json.' }, 415);
          }
          const parsed = await readJsonWithLimit(request, 65536);
          if (parsed.error) {
            return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
          }

          await ensureStateTable(env.DB);
          const body = parsed.data;
          const rawOrder = body && body.order;
          const rawCustomer = body && body.customer;
          if (!rawOrder || typeof rawOrder !== 'object' || !rawCustomer || typeof rawCustomer !== 'object') {
            return jsonResponse({ ok: false, error: 'Data pesanan atau pelanggan tidak lengkap.' }, 400);
          }

          const requestedOrderId = sanitizeText(rawOrder.orderId, 40).toUpperCase();
          if (requestedOrderId && !ORDER_ID_REGEX.test(requestedOrderId)) {
            return jsonResponse({ ok: false, error: 'Format kode pesanan harus DRZ-YYYY-XXX.' }, 400);
          }

          const custName = sanitizeText(rawCustomer.name, 120);
          const custPhoneRaw = sanitizeText(rawCustomer.whatsapp, 30);
          const custPhoneDigits = cleanPhoneNumber(custPhoneRaw);
          const custEmail = sanitizeText(rawCustomer.email, 120);
          const custAddress = sanitizeText(rawCustomer.address, 300);
          const custOrg = sanitizeText(rawCustomer.organization, 120);

          if (custName.length < 2 || custPhoneDigits.length < 9 || custPhoneDigits.length > 15) {
            return jsonResponse({ ok: false, error: 'Nama pemesan atau nomor WhatsApp (9-15 digit) tidak valid.' }, 400);
          }
          if (custEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail)) {
            return jsonResponse({ ok: false, error: 'Format alamat email pemesan tidak valid.' }, 400);
          }
          if (custAddress.length < 3) {
            return jsonResponse({ ok: false, error: 'Alamat pengiriman minimal 3 karakter.' }, 400);
          }

          const requestedServiceId = sanitizeText(rawOrder.serviceId, 20).toUpperCase();
          const briefUrl = sanitizeText(rawOrder.briefUrl || '-', 600);
          if (containsUnsafeUriScheme(briefUrl)) {
            return jsonResponse({ ok: false, error: 'Tautan atau catatan brief mengandung skema URI yang tidak aman.' }, 400);
          }

          const row = await env.DB.prepare(
            'SELECT payload FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          const state = row ? JSON.parse(row.payload) : {
            customers: [],
            orders: [],
            materials: WORKER_DEFAULT_MATERIALS.map((m) => ({ ...m })),
            purchaseOrders: [],
            financeLedger: [],
            activityLogs: []
          };
          if (!Array.isArray(state.customers)) state.customers = [];
          if (!Array.isArray(state.orders)) state.orders = [];
          if (!Array.isArray(state.activityLogs)) state.activityLogs = [];

          const catalogList = Array.isArray(state.services) && state.services.length > 0
            ? state.services
            : WORKER_DEFAULT_SERVICES;
          const matchedService = catalogList.find((s) => String(s.serviceId).toUpperCase() === requestedServiceId);
          if (!matchedService) {
            return jsonResponse({ ok: false, error: 'Layanan produk yang dipilih tidak terdaftar di katalog.' }, 400);
          }

          const serviceMode = matchedService.category === 'DESIGN' ? 'DESIGN_ONLY' : 'HYBRID';
          let qty = Math.round(Number(rawOrder.qty));
          if (!Number.isFinite(qty) || qty < 1 || qty > 50000) {
            return jsonResponse({ ok: false, error: 'Jumlah pesanan (qty) harus antara 1 sampai 50.000 pcs.' }, 400);
          }

          let safeSizes = null;
          if (serviceMode !== 'DESIGN_ONLY') {
            if (!rawOrder.sizeBreakdown || typeof rawOrder.sizeBreakdown !== 'object' || Array.isArray(rawOrder.sizeBreakdown)) {
              return jsonResponse({ ok: false, error: 'Rincian ukuran (S–XXL) wajib diisi untuk pesanan produk fisik.' }, 400);
            }
            const sizeKeys = ['S', 'M', 'L', 'XL', 'XXL'];
            safeSizes = {};
            let sizeSum = 0;
            for (const sk of sizeKeys) {
              const rawVal = Number(rawOrder.sizeBreakdown[sk] || 0);
              if (!Number.isFinite(rawVal) || rawVal < 0 || !Number.isInteger(rawVal)) {
                return jsonResponse({ ok: false, error: `Jumlah ukuran ${sk} harus berupa bilangan bulat non-negatif.` }, 400);
              }
              safeSizes[sk] = rawVal;
              sizeSum += rawVal;
            }
            if (sizeSum <= 0 || sizeSum !== qty) {
              return jsonResponse({ ok: false, error: 'Total rincian ukuran (S–XXL) harus lebih dari 0 dan sama dengan total kuantitas.' }, 400);
            }
          } else {
            qty = 1;
          }

          // Hitung harga secara otoritatif di server berdasarkan katalog & tiering resmi
          const authoritativeTotalPrice = serviceMode === 'DESIGN_ONLY'
            ? Math.max(0, Math.round(Number(matchedService.basePrice) || 0))
            : qty * calculateWorkerTieredPrice(matchedService.basePrice, qty);
          if (!Number.isFinite(authoritativeTotalPrice) || authoritativeTotalPrice < 0 || authoritativeTotalPrice > 2000000000) {
            return jsonResponse({ ok: false, error: 'Total harga pesanan melebihi batas valid.' }, 400);
          }

          let orderId = requestedOrderId;
          if (!orderId || rawOrder.autoAssignOrderId === true || state.orders.some((o) => o.orderId === orderId)) {
            orderId = generateServerNextOrderId(state.orders);
          }

          const nowStr = getWorkerNowWibStr(false);
          const dpAmount = Math.round(authoritativeTotalPrice * 0.5);
          let maxCustSeq = 0;
          state.customers.forEach((c) => {
            const match = c && c.customerId && String(c.customerId).match(/^CUST-(\d+)$/);
            if (match) {
              const n = parseInt(match[1], 10);
              if (n > maxCustSeq) maxCustSeq = n;
            }
          });
          let resolvedCustomerId = `CUST-${String(maxCustSeq + 1).padStart(3, '0')}`;
          let savedCustomerObj = null;

          // Merge pelanggan berdasarkan nomor WA tanpa menimpa PII profil lama secara sepihak dari endpoint publik
          const existingCust = state.customers.find((c) => cleanPhoneNumber(c.whatsapp) === custPhoneDigits);
          if (existingCust) {
            existingCust.totalOrders = (Number(existingCust.totalOrders) || 0) + 1;
            existingCust.totalSpent = (Number(existingCust.totalSpent) || 0) + authoritativeTotalPrice;
            existingCust.lastOrderAt = nowStr;
            if (custOrg && existingCust.segment !== 'Instansi') {
              existingCust.organization = existingCust.organization || custOrg;
              existingCust.segment = 'Instansi';
            } else if (existingCust.segment !== 'Instansi') {
              existingCust.segment = 'Repeat';
            }
            resolvedCustomerId = existingCust.customerId;
            savedCustomerObj = {
              customerId: existingCust.customerId,
              name: custName,
              organization: custOrg || existingCust.organization || '',
              whatsapp: custPhoneRaw,
              segment: existingCust.segment,
              totalOrders: existingCust.totalOrders,
              totalSpent: existingCust.totalSpent,
              joinedAt: existingCust.joinedAt,
              lastOrderAt: existingCust.lastOrderAt
            };
          } else {
            savedCustomerObj = {
              customerId: resolvedCustomerId,
              name: custName,
              organization: custOrg,
              whatsapp: custPhoneRaw,
              email: custEmail,
              address: custAddress,
              segment: custOrg ? 'Instansi' : 'Baru',
              totalOrders: 1,
              totalSpent: authoritativeTotalPrice,
              joinedAt: nowStr.slice(0, 10),
              lastOrderAt: nowStr
            };
            state.customers.push(savedCustomerObj);
          }

          const sanitizedOrder = {
            orderId,
            customerId: resolvedCustomerId,
            serviceId: matchedService.serviceId,
            serviceName: sanitizeText(matchedService.name, 120),
            serviceMode,
            qty,
            sizeBreakdown: safeSizes,
            briefUrl,
            totalPrice: authoritativeTotalPrice,
            dpAmount,
            paidAmount: 0,
            paymentStatus: 'UNPAID',
            kanbanStage: 'MENUNGGU_DP',
            hppTotal: Math.round(authoritativeTotalPrice * 0.65),
            trackingResi: '',
            shippingCarrier: '',
            cancelled: false,
            returned: false,
            createdAt: nowStr,
            historyLogs: [
              {
                stage: 'MENUNGGU_DP',
                note: `Pesanan terdaftar via portal publik oleh ${custName}${custOrg ? ' [' + custOrg + ']' : ''}. Menunggu verifikasi DP 50%.`,
                timestamp: nowStr,
                author: 'Portal Pelanggan'
              }
            ]
          };

          // Deduksi BOM +3% & packaging 1:1 dihitung murni oleh server
          applyServerBomDeductionAndAutoPO(state, sanitizedOrder, nowStr);

          state.orders.unshift(sanitizedOrder);
          appendWorkerActivityLog(state, 'PESANAN_BARU', `Pesanan baru ${orderId} (${sanitizedOrder.serviceName}, ${qty} pcs, tagihan Rp ${authoritativeTotalPrice.toLocaleString('id-ID')}) diterima via portal publik.`, {
            actor: 'Portal Pelanggan',
            orderId
          });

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
            orderId,
            requestedOrderId,
            order: sanitizedOrder,
            customer: savedCustomerObj,
            materials: Array.isArray(state.materials) ? state.materials : [],
            purchaseOrders: Array.isArray(state.purchaseOrders) ? state.purchaseOrders : []
          }, 201);
        }

        if (path === '/api/payment-proof' && request.method === 'POST') {
          if (!hasJsonContentType(request)) {
            return jsonResponse({ ok: false, error: 'Header Content-Type harus application/json.' }, 415);
          }
          const parsed = await readJsonWithLimit(request, 900000);
          if (parsed.error) {
            return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
          }

          const body = parsed.data;
          const orderId = sanitizeText(body && body.orderId, 40).toUpperCase();
          if (!ORDER_ID_REGEX.test(orderId)) {
            return jsonResponse({ ok: false, error: 'Format kode pesanan harus DRZ-YYYY-XXX.' }, 400);
          }

          const proofCheck = sanitizePaymentProof(body && body.paymentProof);
          if (!proofCheck.valid) {
            return jsonResponse({ ok: false, error: proofCheck.error }, 400);
          }

          await ensureStateTable(env.DB);
          const row = await env.DB.prepare(
            'SELECT payload FROM drizzle_state WHERE state_key = ?'
          ).bind(STATE_KEY).first();

          if (!row) {
            return jsonResponse({ ok: false, error: `Pesanan ${orderId} belum ditemukan di server.` }, 404);
          }

          const state = JSON.parse(row.payload);
          const orders = Array.isArray(state.orders) ? state.orders : [];
          const targetOrder = orders.find((o) => o.orderId === orderId || o.tracking_code === orderId);
          if (!targetOrder) {
            return jsonResponse({ ok: false, error: `Pesanan ${orderId} tidak ditemukan.` }, 404);
          }

          const proof = proofCheck.proof;
          targetOrder.paymentProof = proof;
          if (!Array.isArray(targetOrder.historyLogs)) targetOrder.historyLogs = [];
          targetOrder.historyLogs.unshift({
            stage: targetOrder.kanbanStage || 'MENUNGGU_DP',
            note: `Bukti pembayaran (${proof.fileName}) diunggah untuk ${proof.channel}${proof.note ? ' — ' + proof.note : ''}. Menunggu verifikasi Admin.`,
            timestamp: proof.uploadedAt,
            author: 'Portal Pelanggan'
          });

          appendWorkerActivityLog(state, 'BUKTI_PEMBAYARAN_DIUNGGAH', `Pelanggan mengunggah bukti pembayaran (${proof.fileName}) untuk ${orderId} via ${proof.channel}.`, {
            actor: 'Portal Pelanggan',
            orderId
          });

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
            orderId,
            paymentProof: {
              fileName: proof.fileName,
              channel: proof.channel,
              uploadedAt: proof.uploadedAt
            }
          });
        }

        if (path === '/api/tracking' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const query = sanitizeText(url.searchParams.get('q') || '', 60);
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

        if (path === '/api/audit-logs' && request.method === 'GET') {
          await ensureStateTable(env.DB);
          const limit = Math.min(300, Math.max(1, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
          const orderFilter = sanitizeText(url.searchParams.get('orderId') || '', 50).toUpperCase();
          const res = orderFilter
            ? await env.DB.prepare(
                'SELECT log_id, created_at, actor, action, order_code, summary, meta_json FROM activity_logs WHERE UPPER(order_code) = ? ORDER BY created_at DESC LIMIT ?'
              ).bind(orderFilter, limit).all()
            : await env.DB.prepare(
                'SELECT log_id, created_at, actor, action, order_code, summary, meta_json FROM activity_logs ORDER BY created_at DESC LIMIT ?'
              ).bind(limit).all();

          return jsonResponse({
            ok: true,
            logs: (res.results || []).map((r) => ({
              logId: r.log_id,
              createdAt: r.created_at,
              actor: r.actor,
              action: r.action,
              orderId: r.order_code,
              summary: r.summary,
              meta: r.meta_json
            }))
          });
        }

        if (path === '/api/reset' && request.method === 'POST') {
          if (!hasJsonContentType(request)) {
            return jsonResponse({ ok: false, error: 'Header Content-Type harus application/json.' }, 415);
          }

          await ensureStateTable(env.DB);
          const parsed = await readJsonWithLimit(request, 4194304);
          if (parsed.error) {
            return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
          }
          const body = parsed.data;
          const cleanState = body && body.data && typeof body.data === 'object' ? body.data : null;

          if (cleanState) {
            const validationErr = validateAdminStatePayload(cleanState);
            if (validationErr) {
              return jsonResponse({ ok: false, error: validationErr }, 400);
            }
            appendWorkerActivityLog(cleanState, 'RESET_TRANSAKSI', 'Data transaksi direset bersih melalui API admin; master katalog & inventaris tetap terjaga.', {
              actor: 'Admin Studio'
            });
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
            await mirrorRelationalTables(env.DB, { customers: [], orders: [], materials: [], activityLogs: [] });
          }

          return jsonResponse({ ok: true, reset: true });
        }

        return jsonResponse({ ok: false, error: 'Endpoint API tidak ditemukan.' }, 404);
      } catch (err) {
        console.error('[Worker] Internal D1 API error:', err && err.message ? err.message : err);
        return jsonResponse({ ok: false, error: 'Terjadi kesalahan internal pada server Worker.' }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  }
};

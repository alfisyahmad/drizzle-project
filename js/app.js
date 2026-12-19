/**
 * DrizzleOS — Core SaaS Engine & Multi-Tenant SIM Architecture
 * LocalStorage Key: 'drizzle_sim_db_clean_v1'
 * 6 Relational Collections: services, customers, orders, materials, purchaseOrders, financeLedger
 * + tenantConfig (Multi-Tenant SaaS Configuration)
 *
 * v3.1 — Clean slate transactions, fresh DB key, flexible payment, cancel/return support
 */

const DRIZZLE_SIM_DB_KEY = 'drizzle_sim_db_clean_v1';
const CURRENT_SCHEMA_VERSION = 'v3.3.0';

// Daftar seluruh key legacy/usang yang dibersihkan otomatis dari localStorage
const DRIZZLE_LEGACY_KEYS = [
  'drizzle_sim_db',
  'drizzle_integrated_db',
  'drizzle_db',
  'drizzle_orders',
  'drizzle_customers',
  'drizzle_materials',
  'drizzle_finance',
  'drizzle_pos',
  'drizzle_app_db',
  'drizzle_sim_db_v1',
  'drizzle_sim_db_v2',
  'drizzle_state',
  'drizzle_cache'
];

/**
 * Pembersih Cache & Key Usang Otomatis:
 * Menghapus semua key localStorage versi lama/duplikat dan mempertahankan hanya 1 key aktif
 */
function purgeLegacyCaches() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    // 1. Bersihkan key legacy eksplisit
    DRIZZLE_LEGACY_KEYS.forEach(oldKey => {
      if (localStorage.getItem(oldKey) !== null) {
        localStorage.removeItem(oldKey);
        console.info(`[DrizzleOS] Legacy key '${oldKey}' dihapus otomatis.`);
      }
    });

    // 2. Pindai dan bersihkan key ber-prefix 'drizzle_' lainnya yang bukan versi aktif
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith('drizzle_') && key !== DRIZZLE_SIM_DB_KEY) {
        localStorage.removeItem(key);
        console.info(`[DrizzleOS] Cache usang '${key}' dihapus otomatis.`);
      }
    }
  } catch (err) {
    console.warn('[DrizzleOS] Gagal membersihkan cache lama:', err);
  }
}

// Jalankan auto-purge segera saat script dimuat
purgeLegacyCaches();

// 1. TENANT CONFIGURATION (Multi-Tenant SaaS Ready)
const DEFAULT_TENANT_CONFIG = {
  tenantId: 'TENANT-DRIZZLE-SOLO',
  businessName: 'Drizzle Project',
  brandLabel: 'DRIZZLE THE LABEL',
  tagline: 'Customize Your Merchandise — We Handle What You Need',
  philosophy: 'Human Help Human (All Product Include Packaging)',
  establishedYear: 2023,
  contactWA: '+62 895-2295-1860',
  contactWALink: 'https://wa.me/6289522951860',
  contactEmail: 'drizzlethelabel@gmail.com',
  contactIG: '@drizzleproject',
  studioLocation: 'Surakarta, Jawa Tengah',
  defaultPackagingRatio: 1.0, // 1:1 Rule
  defaultDpPercentage: 0.5,   // 50% DP (default, now flexible)
  currency: 'IDR',
  activeTheme: 'warm-studio',
  paymentInfo: {
    holderName: 'DIFA PUTRA PRADANA',
    bcaAccount: '3271282972',
    danaNumber: '0895608516600'
  },
  version: 'DrizzleOS v3.1 SaaS Multi-Tenant'
};

// 2. MASTER KATALOG LAYANAN (5 Layanan Utama Siap Pakai)
const INITIAL_SERVICES = [
  {
    serviceId: 'SRV-01',
    category: 'APPAREL',
    name: 'Kaos Cotton Combed 24s',
    basePrice: 73000,
    hppUnit: 47000,
    leadTimeDays: 7,
    minQty: 12,
    badge: 'BESTSELLER',
    desc: 'Cotton Combed 24s Reactive super lembut & adem, sablon DTF & Plastisol high density.',
    bomRecipe: [
      { materialId: 'MAT-01', qtyPerUnit: 0.034, name: 'Kain Cotton Combed (Roll)' },
      { materialId: 'MAT-04', qtyPerUnit: 0.05, name: 'Tinta Sablon (Kg)' },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, name: 'Polymailer/Box Drizzle (1:1)' },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, name: 'Thank You Card (1:1)' }
    ]
  },
  {
    serviceId: 'SRV-02',
    category: 'APPAREL',
    name: 'Hoodie / Crewneck Fleece',
    basePrice: 155000,
    hppUnit: 105000,
    leadTimeDays: 10,
    minQty: 12,
    badge: 'HEAVYWEIGHT',
    desc: 'Cotton Fleece 330gsm tebal hangat, tali katun, saku kangguru atau crewneck rapi.',
    bomRecipe: [
      { materialId: 'MAT-03', qtyPerUnit: 0.05, name: 'Kain Fleece (Roll)' },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, name: 'Polymailer/Box Drizzle (1:1)' },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, name: 'Thank You Card (1:1)' }
    ]
  },
  {
    serviceId: 'SRV-03',
    category: 'APPAREL',
    name: 'Kemeja PDH / Workshirt American Drill',
    basePrice: 120000,
    hppUnit: 78000,
    leadTimeDays: 10,
    minQty: 12,
    badge: 'KOMUNITAS & KANTOR',
    desc: 'American Drill premium, jahitan kokoh, bordir komputer presisi instansi & ventilasi furing.',
    bomRecipe: [
      { materialId: 'MAT-02', qtyPerUnit: 0.04, name: 'Kain American Drill (Roll)' },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, name: 'Polymailer/Box Drizzle (1:1)' },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, name: 'Thank You Card (1:1)' }
    ]
  },
  {
    serviceId: 'SRV-04',
    category: 'MERCH',
    name: 'Totebag / Merchandise Custom',
    basePrice: 35000,
    hppUnit: 21000,
    leadTimeDays: 5,
    minQty: 24,
    badge: 'MERCHANDISE',
    desc: 'Bahan kanvas tebal 12oz atau blacu natural dengan sablon awet untuk souvenir dan event.',
    bomRecipe: [
      { materialId: 'MAT-02', qtyPerUnit: 0.02, name: 'Kain American Drill / Kanvas (Roll)' },
      { materialId: 'MAT-05', qtyPerUnit: 1.0, name: 'Polymailer/Box Drizzle (1:1)' },
      { materialId: 'MAT-06', qtyPerUnit: 1.0, name: 'Thank You Card (1:1)' }
    ]
  },
  {
    serviceId: 'SRV-05',
    category: 'DESIGN',
    name: 'Jasa Desain Grafis & Mockup',
    basePrice: 0,
    hppUnit: 0,
    leadTimeDays: 3,
    minQty: 24,
    badge: 'GRATIS (MIN 2 LUSIN)',
    desc: 'Pembuatan artwork kaos, apparel mockup 3D visual, tracing logo vector, dan brief teknis produksi (Gratis dengan minimal pemesanan 2 lusin / 24 pcs).',
    bomRecipe: []
  }
];

// 3. MASTER STOK GUDANG (Kemasan Wajib Rasio 1:1)
const INITIAL_MATERIALS = [
  {
    materialId: 'MAT-01',
    materialName: 'Kain Cotton Combed',
    unit: 'Roll',
    currentStock: 50,
    minThreshold: 10,
    unitCost: 1250000,
    supplierName: 'CV Tekstil Mandiri Bandung',
    isMandatoryPack1to1: false
  },
  {
    materialId: 'MAT-02',
    materialName: 'Kain American Drill',
    unit: 'Roll',
    currentStock: 30,
    minThreshold: 8,
    unitCost: 1450000,
    supplierName: 'PT Sinar Sandang Utama',
    isMandatoryPack1to1: false
  },
  {
    materialId: 'MAT-03',
    materialName: 'Kain Fleece',
    unit: 'Roll',
    currentStock: 25,
    minThreshold: 6,
    unitCost: 1650000,
    supplierName: 'PT Dunia Tekstil Bandung',
    isMandatoryPack1to1: false
  },
  {
    materialId: 'MAT-04',
    materialName: 'Tinta Sablon DTF/Plastisol',
    unit: 'Kg',
    currentStock: 40,
    minThreshold: 10,
    unitCost: 180000,
    supplierName: 'Mitra Kimia Sablon Grafika',
    isMandatoryPack1to1: false
  },
  {
    materialId: 'MAT-05',
    materialName: 'Polymailer & Box Packaging Drizzle',
    unit: 'Pcs',
    currentStock: 500,
    minThreshold: 100,
    unitCost: 2500,
    supplierName: 'CV Packindo Solusindo',
    isMandatoryPack1to1: true // WAJIB 1:1
  },
  {
    materialId: 'MAT-06',
    materialName: 'Thank You Card & Care Label',
    unit: 'Pcs',
    currentStock: 500,
    minThreshold: 100,
    unitCost: 500,
    supplierName: 'Percetakan Grafika Solo',
    isMandatoryPack1to1: true // WAJIB 1:1
  }
];

// 4. MASTER KATEGORI & AKUN CATATAN KEUANGAN (DrizzleOS ERP Finance)
const INITIAL_FINANCE_CATEGORIES = [
  { categoryId: 'CAT-INC-DP', name: 'DP 50% Pesanan', txType: 'INCOME', isDefault: true },
  { categoryId: 'CAT-INC-FULL', name: 'Pelunasan Pesanan', txType: 'INCOME', isDefault: true },
  { categoryId: 'CAT-INC-OTHER', name: 'Pemasukan Lain', txType: 'INCOME', isDefault: true },
  { categoryId: 'CAT-EXP-FABRIC', name: 'Kain & Bahan Baku', txType: 'EXPENSE', isDefault: true },
  { categoryId: 'CAT-EXP-PACK', name: 'Kemasan 1:1 (Polymailer & Thank You Card)', txType: 'EXPENSE', isDefault: true },
  { categoryId: 'CAT-EXP-MAKLOON', name: 'Makloon / Sablon & Bordir', txType: 'EXPENSE', isDefault: true },
  { categoryId: 'CAT-EXP-SHIP', name: 'Ongkir & Pengiriman', txType: 'EXPENSE', isDefault: true },
  { categoryId: 'CAT-EXP-OP', name: 'Purchase Order / Operasional', txType: 'EXPENSE', isDefault: true },
  { categoryId: 'CAT-REF-ORDER', name: 'Refund Pembatalan / Retur', txType: 'REFUND', isDefault: true }
];

const DEFAULT_FINANCE_ACCOUNT = 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)';
const DANA_FINANCE_ACCOUNT = 'DANA 0895608516600 (a.n DIFA PUTRA PRADANA)';

const INITIAL_FINANCE_ACCOUNTS = [
  DEFAULT_FINANCE_ACCOUNT,
  DANA_FINANCE_ACCOUNT,
  'Kas Tunai Studio'
];

const LEGACY_ACCOUNT_MIGRATION = {
  'Transfer Bank BCA': DEFAULT_FINANCE_ACCOUNT,
  'E-Wallet / QRIS': DANA_FINANCE_ACCOUNT
};

// ==================== DATA AWAL BERSIH ====================
// Transaksi (customers, orders, purchaseOrders, financeLedger) selalu kosong di seed baru.
// Tidak ada INITIAL_CUSTOMERS / INITIAL_ORDERS / INITIAL_PURCHASE_ORDERS / INITIAL_FINANCE_LEDGER
// berisi data nyata supaya getDB() tidak pernah me-restore data transaksi lama.

// Helper: Bilangan bulat Rupiah aman (hindari floating point inaccuracy)
function toSafeRupiahInt(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
  }
  const raw = String(val === null || val === undefined ? '' : val).trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.-]/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.round(parsed));
}

// Helper: Format Tanggal Indonesia (e.g., "15 Des 2026" atau "15 Des 2026, 14:30")
const BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function extractDateKey(dateStr) {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

function isValidCalendarDate(dateStr) {
  const dk = extractDateKey(dateStr);
  if (!dk) return false;
  const [y, m, d] = dk.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === d;
}

function formatTanggalID(dateStr, includeTime = false) {
  if (!dateStr) return '-';
  const str = String(dateStr).trim();
  const datePart = extractDateKey(str);
  if (!datePart) return str;
  const parts = datePart.split('-');
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthLabel = BULAN_ID[monthIdx] || parts[1];
  if (includeTime) {
    const timeMatch = str.match(/(\d{2}:\d{2})/);
    if (timeMatch) return `${day} ${monthLabel} ${year}, ${timeMatch[1]}`;
  }
  return `${day} ${monthLabel} ${year}`;
}

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNowTimestampStr() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${getTodayDateStr()} ${hh}:${mm}`;
}

// Helper: Format Rupiah
function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(Number(num) || 0));
}

// Helper: Anti-XSS HTML Sanitizer
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

if (typeof window !== 'undefined') {
  window.escapeHTML = escapeHTML;
}

// Helper: Phone Number Validator (Indonesian format 9-15 digits)
function isValidPhoneNumber(phone) {
  const digits = cleanPhoneNumber(phone);
  return digits.length >= 9 && digits.length <= 15;
}

// Masking Helpers for Public PII Protection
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

function isAdminContext() {
  if (typeof window === 'undefined' || !window.location) return false;
  const path = String(window.location.pathname || '').toLowerCase().replace(/\/+$/, '');
  if (path.endsWith('/admin.html') || path === 'admin.html' || path.endsWith('/admin')) return true;
  if (typeof document !== 'undefined' && document.getElementById('tab-kanban')) return true;
  return false;
}

function logActivity(db, action, summary, meta = {}) {
  if (!db || typeof db !== 'object') return;
  if (!Array.isArray(db.activityLogs)) db.activityLogs = [];
  const ts = typeof getNowTimestampStr === 'function'
    ? getNowTimestampStr()
    : new Date().toISOString().replace('T', ' ').substring(0, 16);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  db.activityLogs.unshift({
    logId: `LOG-${Date.now()}-${rand}`,
    createdAt: ts,
    actor: (meta && meta.actor) ? String(meta.actor).trim() : (isAdminContext() ? 'Admin Studio' : 'Portal Publik'),
    action: String(action || 'AKTIVITAS').trim(),
    orderId: (meta && meta.orderId) ? String(meta.orderId).trim() : null,
    summary: String(summary || '-').trim().slice(0, 400),
    meta: (meta && meta.detail) ? JSON.stringify(meta.detail).slice(0, 400) : null
  });
  if (db.activityLogs.length > 300) {
    db.activityLogs = db.activityLogs.slice(0, 300);
  }
}

// Tiered Price Calculator
function calculateTieredPrice(serviceId, totalPcs) {
  const db = getDB();
  const srv = (db.services || []).find(s => s.serviceId === serviceId || (serviceId && typeof serviceId === 'string' && s.name.toLowerCase() === serviceId.toLowerCase()));
  if (!srv) return 73000;
  const base = srv.basePrice;

  // Volume Tier Discount
  if (totalPcs >= 650) return Math.round(base * 0.80); // 20% disc
  if (totalPcs >= 350) return Math.round(base * 0.85); // 15% disc
  if (totalPcs >= 150) return Math.round(base * 0.90); // 10% disc
  if (totalPcs >= 50)  return Math.round(base * 0.95); // 5% disc
  return base;
}

// Generate Next Order ID: DRZ-2026-XXX
function generateNextOrderId(providedDb = null) {
  const db = providedDb || getDB();
  let maxNum = 0;
  (db.orders || []).forEach(o => {
    const id = o.orderId || o.tracking_code || '';
    if (id.startsWith('DRZ-2026-')) {
      const num = parseInt(id.replace('DRZ-2026-', ''), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  });
  return `DRZ-2026-${String(maxNum + 1).padStart(3, '0')}`;
}

// Generate Next PO ID: PO-2026-XXX
function generateNextPOId(providedDb = null) {
  const db = providedDb || getDB();
  let maxNum = 0;
  (db.purchaseOrders || []).forEach(p => {
    const id = p.poId || '';
    if (id.startsWith('PO-2026-')) {
      const num = parseInt(id.replace('PO-2026-', ''), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  });
  return `PO-2026-${String(maxNum + 1).padStart(3, '0')}`;
}

// Generate Next Transaction ID: TRX-XXX
function generateNextTxId(providedDb = null) {
  const db = providedDb || getDB();
  let maxNum = 0;
  (db.financeLedger || []).forEach(t => {
    const id = t.txId || '';
    if (id.startsWith('TRX-')) {
      const num = parseInt(id.replace('TRX-', ''), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  });
  return `TRX-${String(maxNum + 1).padStart(3, '0')}`;
}

// Get Database from localStorage (or initialize with master data only — NO transaction data)
function getDB() {
  // Jalankan pembersihan cache & key versi lama setiap getDB dipanggil
  purgeLegacyCaches();

  let raw = null;
  try {
    raw = localStorage.getItem(DRIZZLE_SIM_DB_KEY);
  } catch (err) {
    console.warn('[DrizzleOS] Gagal membaca localStorage:', err);
  }
  if (!raw) {
    // First run: seed only master data, all transaction collections start EMPTY
    const initData = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      tenantConfig: DEFAULT_TENANT_CONFIG,
      services: INITIAL_SERVICES,
      materials: JSON.parse(JSON.stringify(INITIAL_MATERIALS)), // deep clone to protect defaults
      financeCategories: JSON.parse(JSON.stringify(INITIAL_FINANCE_CATEGORIES)),
      financeAccounts: [...INITIAL_FINANCE_ACCOUNTS],
      customers: [],
      orders: [],
      purchaseOrders: [],
      financeLedger: [],
      activityLogs: []
    };
    saveDB(initData, '', { skipRemote: true });
    return initData;
  }
  try {
    const data = JSON.parse(raw);
    let changed = false;

    // Pengecekan versi skema otomatis
    if (data.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      data.schemaVersion = CURRENT_SCHEMA_VERSION;
      data.services = INITIAL_SERVICES;
      changed = true;
    }

    // Ensure tenantConfig exists
    if (!data.tenantConfig) {
      data.tenantConfig = DEFAULT_TENANT_CONFIG;
      changed = true;
    }

    // Ensure services are present (master data only — never touched by transactions)
    if (!data.services || data.services.length !== INITIAL_SERVICES.length || data.services[0].name !== INITIAL_SERVICES[0].name || data.services[0].basePrice !== INITIAL_SERVICES[0].basePrice) {
      data.services = INITIAL_SERVICES;
      changed = true;
    }

    // Ensure materials are present (master data only)
    if (!data.materials || data.materials.length !== INITIAL_MATERIALS.length) {
      data.materials = JSON.parse(JSON.stringify(INITIAL_MATERIALS));
      changed = true;
    }

    // Ensure transaction collections exist as arrays (but NEVER force-restore data into them)
    if (!Array.isArray(data.customers))      { data.customers = [];       changed = true; }
    if (!Array.isArray(data.orders))         { data.orders = [];          changed = true; }
    if (!Array.isArray(data.purchaseOrders)) { data.purchaseOrders = [];  changed = true; }
    if (!Array.isArray(data.financeLedger))  { data.financeLedger = [];   changed = true; }
    if (!Array.isArray(data.activityLogs))   { data.activityLogs = [];    changed = true; }

    if (ensureFinanceConsistency(data)) {
      changed = true;
    }

    if (changed) saveDB(data, '', { skipRemote: true });
    return data;
  } catch (e) {
    console.error('Error parsing drizzle_sim_db_clean_v1:', e);
    // Corrupt data: re-initialize with clean slate
    const initData = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      tenantConfig: DEFAULT_TENANT_CONFIG,
      services: INITIAL_SERVICES,
      materials: JSON.parse(JSON.stringify(INITIAL_MATERIALS)),
      financeCategories: JSON.parse(JSON.stringify(INITIAL_FINANCE_CATEGORIES)),
      financeAccounts: [...INITIAL_FINANCE_ACCOUNTS],
      customers: [],
      orders: [],
      purchaseOrders: [],
      financeLedger: [],
      activityLogs: []
    };
    saveDB(initData, '', { skipRemote: true });
    return initData;
  }
}

// ==================== CENTRALIZED REACTIVE STATE ENGINE & REAL-TIME SYNC ====================

// Toast Notification System (Warm Studio Light Palette)
function showToast(message, type = 'info') {
  if (!message || typeof document === 'undefined') return;

  let container = document.getElementById('drizzle-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'drizzle-toast-container';
    container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'pointer-events-auto bg-[#2B311F] text-[#F4EFE6] border border-[#D6C7B2]/40 rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-2.5 text-xs transition-all duration-300 transform translate-y-3 opacity-0';

  let icon = '⚡';
  if (type === 'success') icon = '✓';
  else if (type === 'warning') icon = '⚠️';
  else if (type === 'danger') icon = '✕';

  toast.innerHTML = `
    <span class="w-5 h-5 rounded-full bg-[#D6C7B2]/20 text-[#D6C7B2] flex items-center justify-center font-bold text-[11px] shrink-0">${icon}</span>
    <span class="flex-1 text-[#F4EFE6] text-[11px] leading-tight font-sans font-medium">${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);

  // Trigger smooth enter animation
  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-3', 'opacity-0');
  });

  // Auto-dismiss after 3.5s
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 3500);
}

// ==================== CLOUDFLARE D1 REMOTE SYNC ENGINE ====================
let _d1SyncInFlight = null;
let _d1WriteChain = Promise.resolve();
let _d1PendingWrites = 0;
let _d1LatestQueuedData = null;
let _d1LastSyncedJson = '';
let _d1SyncedOrderIds = new Set();

function recordSyncedOrderIds(data) {
  if (!data || !Array.isArray(data.orders)) return;
  data.orders.forEach((o) => {
    const oid = o && o.orderId ? String(o.orderId).trim().toUpperCase() : '';
    if (oid) _d1SyncedOrderIds.add(oid);
  });
}

function normalizeDBStructure(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (data.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    data.schemaVersion = CURRENT_SCHEMA_VERSION;
    data.services = INITIAL_SERVICES;
  }
  if (!data.tenantConfig) data.tenantConfig = DEFAULT_TENANT_CONFIG;
  if (!data.services || data.services.length !== INITIAL_SERVICES.length || data.services[0].name !== INITIAL_SERVICES[0].name || data.services[0].basePrice !== INITIAL_SERVICES[0].basePrice) {
    data.services = INITIAL_SERVICES;
  }
  if (!data.materials || data.materials.length !== INITIAL_MATERIALS.length) {
    data.materials = JSON.parse(JSON.stringify(INITIAL_MATERIALS));
  }
  if (!Array.isArray(data.customers)) data.customers = [];
  if (!Array.isArray(data.orders)) data.orders = [];
  if (!Array.isArray(data.purchaseOrders)) data.purchaseOrders = [];
  if (!Array.isArray(data.financeLedger)) data.financeLedger = [];
  if (!Array.isArray(data.activityLogs)) data.activityLogs = [];
  ensureFinanceConsistency(data);
  return data;
}

function pushToRemoteD1(data) {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return Promise.resolve(false);
  if (!isAdminContext()) return Promise.resolve(false);
  _d1LatestQueuedData = data;
  _d1PendingWrites += 1;

  _d1WriteChain = _d1WriteChain.then(async () => {
    // Coalesce burst writes by always sending the latest localStorage/queued snapshot
    let payloadToSend = _d1LatestQueuedData;
    try {
      const rawLatest = localStorage.getItem(DRIZZLE_SIM_DB_KEY);
      if (rawLatest) payloadToSend = JSON.parse(rawLatest);
    } catch (_) {
      // fallback to _d1LatestQueuedData
    }
    if (!payloadToSend) return false;

    const serialized = JSON.stringify(payloadToSend);
    if (serialized === _d1LastSyncedJson) return true;

    try {
      const res = await fetch('/api/db', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: payloadToSend,
          knownOrderIds: Array.from(_d1SyncedOrderIds)
        }),
        keepalive: true
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json && json.mergedNewOrdersCount > 0 && json.data) {
          const mergedData = normalizeDBStructure(json.data);
          if (mergedData) {
            const mergedSerialized = JSON.stringify(mergedData);
            _d1LastSyncedJson = mergedSerialized;
            recordSyncedOrderIds(mergedData);
            try {
              localStorage.setItem(DRIZZLE_SIM_DB_KEY, mergedSerialized);
              window.dispatchEvent(new CustomEvent('drizzle:sync', {
                detail: {
                  message: `${json.mergedNewOrdersCount} pesanan baru dari HP disinkronkan dari D1.`,
                  remote: true,
                  timestamp: Date.now(),
                  data: mergedData
                }
              }));
            } catch (_) {}
            return true;
          }
        }
        _d1LastSyncedJson = serialized;
        recordSyncedOrderIds(payloadToSend);
        return true;
      }
    } catch (err) {
      console.warn('[DrizzleOS] D1 remote write skipped (offline/local):', err);
    }
    return false;
  }).finally(() => {
    _d1PendingWrites = Math.max(0, _d1PendingWrites - 1);
  });

  return _d1WriteChain;
}

const _remoteOrderCreatePromises = new Map();

async function submitPublicOrderToRemote(order, customer) {
  if (typeof window === 'undefined' || typeof fetch !== 'function' || !order || !customer) {
    return {
      ok: false,
      remoteSynced: false,
      offline: true,
      orderId: order && order.orderId,
      error: 'Lingkungan browser tidak mendukung sinkronisasi remote.'
    };
  }
  const tentativeOrderId = String(order.orderId || '').trim().toUpperCase();
  const reqPromise = (async () => {
    try {
      const requestBody = JSON.stringify({
        order: { ...order, autoAssignOrderId: true },
        customer
      });

      let res = null;
      let lastNetErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody
          });
          if (res.status < 500 || attempt === 1) break;
        } catch (err) {
          lastNetErr = err;
          res = null;
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 400));
          }
        }
      }

      if (!res) {
        throw lastNetErr || new Error('Gagal menghubungi server D1');
      }

      let json = null;
      try {
        json = await res.json();
      } catch (_) {
        json = null;
      }

      if (!res.ok || !json || !json.ok) {
        return {
          ok: false,
          remoteSynced: false,
          offline: false,
          status: res.status,
          orderId: tentativeOrderId,
          error: (json && json.error) ? json.error : `Server menolak pesanan (HTTP ${res.status}).`
        };
      }

      const finalOrderId = String(json.orderId || tentativeOrderId).trim().toUpperCase();
      const finalOrder = json.order || { ...order, orderId: finalOrderId };
      const finalCustomer = json.customer || customer;

      const db = getDB();
      const ordIdx = (db.orders || []).findIndex(
        (o) => o && (o.orderId === tentativeOrderId || o.orderId === finalOrderId)
      );
      if (ordIdx >= 0) {
        db.orders[ordIdx] = finalOrder;
      } else {
        db.orders = [finalOrder, ...(db.orders || [])];
      }

      if (finalCustomer && finalCustomer.customerId) {
        const custPhoneDigits = cleanPhoneNumber(finalCustomer.whatsapp || customer.whatsapp);
        const custIdx = (db.customers || []).findIndex(
          (c) => c && (
            c.customerId === finalCustomer.customerId ||
            (customer.customerId && c.customerId === customer.customerId) ||
            (custPhoneDigits && cleanPhoneNumber(c.whatsapp) === custPhoneDigits)
          )
        );
        if (custIdx >= 0) {
          db.customers[custIdx] = { ...db.customers[custIdx], ...finalCustomer };
        } else {
          db.customers.push(finalCustomer);
        }
      }

      if (Array.isArray(json.materials) && json.materials.length > 0) {
        db.materials = json.materials;
      }
      if (Array.isArray(json.purchaseOrders)) {
        db.purchaseOrders = json.purchaseOrders;
      }

      if (tentativeOrderId && finalOrderId !== tentativeOrderId && Array.isArray(db.activityLogs)) {
        db.activityLogs.forEach((log) => {
          if (log && log.orderId === tentativeOrderId) {
            log.orderId = finalOrderId;
            if (typeof log.message === 'string') {
              log.message = log.message.split(tentativeOrderId).join(finalOrderId);
            }
          }
        });
      }

      saveDB(db);
      return {
        ok: true,
        remoteSynced: true,
        offline: false,
        status: res.status,
        orderId: finalOrderId,
        requestedOrderId: tentativeOrderId,
        order: finalOrder,
        customer: finalCustomer
      };
    } catch (err) {
      console.warn('[DrizzleOS] Public order remote sync skipped (offline/local):', err);
      return {
        ok: false,
        remoteSynced: false,
        offline: true,
        orderId: tentativeOrderId,
        error: 'Koneksi ke server D1 gagal.'
      };
    } finally {
      if (tentativeOrderId) _remoteOrderCreatePromises.delete(tentativeOrderId);
    }
  })();
  if (tentativeOrderId) _remoteOrderCreatePromises.set(tentativeOrderId, reqPromise);
  return reqPromise;
}

function flushRemoteSync() {
  return _d1WriteChain;
}

async function syncFromRemote(force = false) {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (!isAdminContext()) return null;
  if (_d1PendingWrites > 0 && !force) return null;
  if (_d1SyncInFlight && !force) return _d1SyncInFlight;

  _d1SyncInFlight = (async () => {
    try {
      const res = await fetch(`/api/db?_ts=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || !json.ok) return null;

      if (_d1PendingWrites > 0 && !force) return null;

      if (json.exists && json.data) {
        const remoteData = normalizeDBStructure(json.data);
        if (!remoteData) return null;

        const remoteSerialized = JSON.stringify(remoteData);
        const currentRaw = localStorage.getItem(DRIZZLE_SIM_DB_KEY);
        _d1LastSyncedJson = remoteSerialized;
        recordSyncedOrderIds(remoteData);

        if (currentRaw !== remoteSerialized) {
          localStorage.setItem(DRIZZLE_SIM_DB_KEY, remoteSerialized);
          window.dispatchEvent(new CustomEvent('drizzle:sync', {
            detail: {
              message: '',
              remote: true,
              timestamp: Date.now(),
              data: remoteData
            }
          }));
        }
        return remoteData;
      }

      // Remote D1 is empty: push existing local transactions if any
      const localData = getDB();
      const hasLocalTransactions = (localData.orders && localData.orders.length > 0) ||
        (localData.customers && localData.customers.length > 0) ||
        (localData.purchaseOrders && localData.purchaseOrders.length > 0) ||
        (localData.financeLedger && localData.financeLedger.length > 0);
      if (hasLocalTransactions) {
        await pushToRemoteD1(localData);
      }
      return localData;
    } catch (err) {
      console.warn('[DrizzleOS] D1 remote sync unavailable:', err);
      return null;
    } finally {
      _d1SyncInFlight = null;
    }
  })();

  return _d1SyncInFlight;
}

// Centralized Reactive State Engine: Saves to localStorage, syncs to D1, emits CustomEvent, and shows Live Toast
function saveAndSyncDB(data, eventMessage = '', options = {}) {
  try {
    localStorage.setItem(DRIZZLE_SIM_DB_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving drizzle_sim_db_clean_v1:', e);
  }

  // 1. Dispatch custom event for current window/tab
  const syncEvent = new CustomEvent('drizzle:sync', {
    detail: {
      message: eventMessage,
      timestamp: Date.now(),
      data
    }
  });
  window.dispatchEvent(syncEvent);

  // 2. Sync asynchronously to Cloudflare D1 via Worker API
  if (!options || !options.skipRemote) {
    pushToRemoteD1(data);
  }

  // 3. Show brief toast notification if message provided
  if (eventMessage) {
    showToast(eventMessage, 'success');
  }
}

// Cross-Tab & Initial D1 Real-Time Sync Listeners
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DRIZZLE_SIM_DB_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        const syncEvent = new CustomEvent('drizzle:sync', {
          detail: {
            message: 'Sinkronisasi real-time dari tab lain aktif.',
            external: true,
            timestamp: Date.now(),
            data: parsed
          }
        });
        window.dispatchEvent(syncEvent);
        showToast('Data disinkronkan secara real-time dari tab lain', 'info');
      } catch (err) {
        console.error('Error parsing synced storage:', err);
      }
    }
  });

  // Pull initial state from Cloudflare D1 when script loads & on tab focus
  syncFromRemote();
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncFromRemote();
      }
    });
  }
}

// Save Database to localStorage + D1 (Delegates to Reactive saveAndSyncDB)
function saveDB(data, eventMessage = '', options = {}) {
  return saveAndSyncDB(data, eventMessage, options);
}

// Reset ONLY transaction data — master data (services, materials, tenantConfig) tetap utuh
function resetTransactionData() {
  const db = getDB();
  db.orders = [];
  db.customers = [];
  db.purchaseOrders = [];
  db.financeLedger = [];
  db.materials = JSON.parse(JSON.stringify(INITIAL_MATERIALS));
  logActivity(db, 'RESET_TRANSAKSI', 'Seluruh data transaksi (pesanan, pelanggan, PO, kas) direset bersih; master data tetap utuh.', {
    actor: 'Admin Studio'
  });
  saveAndSyncDB(db, 'Data transaksi berhasil direset. Mulai dari 0 pesanan.', { skipRemote: true });
  if (typeof fetch === 'function' && isAdminContext()) {
    fetch('/api/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: db }),
      keepalive: true
    }).then((res) => {
      if (res.ok) _d1LastSyncedJson = JSON.stringify(db);
    }).catch((err) => {
      console.warn('[DrizzleOS] D1 reset skipped:', err);
    });
  }
  return db;
}

async function resetRemoteAndLocal() {
  purgeLegacyCaches();
  try {
    if (typeof fetch === 'function' && isAdminContext()) {
      await fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
        keepalive: true
      });
    }
  } catch (err) {
    console.warn('[DrizzleOS] D1 reset skipped:', err);
  }
  _d1LastSyncedJson = '';
  try {
    localStorage.removeItem(DRIZZLE_SIM_DB_KEY);
  } catch (_) {}
}

// Legacy alias — resets transaction data (same behavior as resetTransactionData)
function resetDB() {
  return resetTransactionData();
}

// Backup seluruh database sebagai file JSON yang dapat diunduh
function backupDatabaseJSON() {
  const db = getDB();
  logActivity(db, 'EKSPOR_BACKUP', `Ekspor backup penuh database (${(db.orders || []).length} pesanan, ${(db.financeLedger || []).length} transaksi kas).`, {
    actor: 'Admin Studio'
  });
  saveAndSyncDB(db, '', { skipRemote: false });
  const json = JSON.stringify(db, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `drizzle-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  if (window.DrizzleApp) showToast('Backup berhasil diunduh ✓', 'success');
}

// ERP Module: Kanban Multi-Tahap Stages Configuration
// CANCELLED dan RETURNED ditambahkan ke validStages sebagai terminal stages
const KANBAN_STAGES_CONFIG = [
  { key: 'MENUNGGU_DP', label: '1. Menunggu DP',          badge: 'bg-amber-100 text-amber-800 border-amber-300' },
  { key: 'DESIGN',      label: '2. Desain & Brief',        badge: 'bg-sky-100 text-sky-800 border-sky-300' },
  { key: 'PRINTING',    label: '3. Sablon & Bordir',       badge: 'bg-blue-100 text-blue-800 border-blue-300' },
  { key: 'SEWING',      label: '4. Jahit & Assembly',      badge: 'bg-purple-100 text-purple-800 border-purple-300' },
  { key: 'QC',          label: '5. Quality Control',       badge: 'bg-[#E6DAC8] text-[#2B311F] border-[#C4B299]' },
  { key: 'SHIPPED',     label: '6. Siap Kirim / Terkirim', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { key: 'CANCELLED',   label: '✕ Dibatalkan',             badge: 'bg-red-100 text-red-800 border-red-300' },
  { key: 'RETURNED',    label: '↩ Dikembalikan',           badge: 'bg-rose-100 text-rose-800 border-rose-300' }
];

function getStageLabel(stageKey) {
  const found = KANBAN_STAGES_CONFIG.find(s => s.key === stageKey);
  return found ? found.label : stageKey;
}

// Determine Next Stage with DESIGN_ONLY Bypass Logic
function getNextStage(currentStage, serviceMode = 'PRODUCTION') {
  if (currentStage === 'MENUNGGU_DP') return 'DESIGN';
  if (currentStage === 'DESIGN') {
    // Mode DESIGN_ONLY melompati tahap Sablon dan Jahit, langsung masuk ke QC
    return serviceMode === 'DESIGN_ONLY' ? 'QC' : 'PRINTING';
  }
  if (currentStage === 'PRINTING') return 'SEWING';
  if (currentStage === 'SEWING') return 'QC';
  if (currentStage === 'QC') return 'SHIPPED';
  return null;
}

// Determine Previous Stage with DESIGN_ONLY Bypass Logic
function getPrevStage(currentStage, serviceMode = 'PRODUCTION') {
  if (currentStage === 'SHIPPED') return 'QC';
  if (currentStage === 'QC') {
    // Mode DESIGN_ONLY mundur langsung ke DESIGN
    return serviceMode === 'DESIGN_ONLY' ? 'DESIGN' : 'SEWING';
  }
  if (currentStage === 'SEWING') return 'PRINTING';
  if (currentStage === 'PRINTING') return 'DESIGN';
  if (currentStage === 'DESIGN') return 'MENUNGGU_DP';
  return null;
}

// Move Kanban Stage & Append Real-Time History Log
function moveKanbanStage(orderId, newStage, note = '') {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };

  const validStages = ['MENUNGGU_DP', 'DESIGN', 'PRINTING', 'SEWING', 'QC', 'SHIPPED', 'CANCELLED', 'RETURNED'];
  if (!validStages.includes(newStage)) return { success: false, reason: `Tahap produksi '${newStage}' tidak valid.` };

  // Otomatis kembalikan stok gudang SCM & proses refund jika status diubah ke CANCELLED
  if (newStage === 'CANCELLED') {
    return cancelOrder(orderId, note || 'Dibatalkan melalui perpindahan status Kanban');
  }
  if (newStage === 'RETURNED') {
    return returnOrder(orderId, note || 'Diretur melalui perpindahan status Kanban', 0);
  }

  const oldStage = order.kanbanStage;
  order.kanbanStage = newStage;
  if (!order.historyLogs) order.historyLogs = [];

  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const stageLabels = {
    MENUNGGU_DP: 'Menunggu DP 50%',
    DESIGN: 'Desain & Brief',
    PRINTING: 'Sablon & Bordir',
    SEWING: 'Jahit & Assembly',
    QC: 'Quality Control (QC)',
    SHIPPED: 'Siap Kirim / Terkirim',
    CANCELLED: 'Dibatalkan',
    RETURNED: 'Dikembalikan'
  };

  const defaultNote = note || (order.serviceMode === 'DESIGN_ONLY' && newStage === 'QC' && oldStage === 'DESIGN'
    ? `Layanan desain disetujui — bypass sablon & jahit langsung ke tahap Quality Control (QC final aset).`
    : `Status progres pengerjaan dipindahkan dari ${stageLabels[oldStage] || oldStage} ke ${stageLabels[newStage] || newStage}.`);

  order.historyLogs.unshift({
    timestamp: now,
    stage: newStage,
    note: defaultNote,
    author: 'Drizzle ERP Admin'
  });

  // If moving into physical production for the first time, check material deduction
  if (['PRINTING', 'SEWING', 'QC', 'SHIPPED'].includes(newStage) && !order.materialsDeducted) {
    deductOrderMaterials(order);
  }

  logActivity(db, 'PERUBAHAN_TAHAP', `Status ${order.orderId} dipindahkan dari ${oldStage} ke ${newStage}.`, {
    orderId: order.orderId,
    detail: { dari: oldStage, ke: newStage }
  });

  saveAndSyncDB(db, `Tahap order ${order.orderId} dipindahkan ke ${newStage}`);
  return { success: true, order };
}

// SCM Module: MRP Calculation & Mandatory 1:1 Packaging Rule (Auto-PO on shortage or threshold)
function deductOrderMaterials(order) {
  const db = getDB();
  const targetOrder = (db.orders || []).find(o => o.orderId === order.orderId);

  // 1. Bypass if order mode is DESIGN_ONLY
  if (order.serviceMode === 'DESIGN_ONLY') {
    order.materialsDeducted = true;
    order.waitingPO = false;
    order.readyForProduction = true;
    if (targetOrder) {
      targetOrder.materialsDeducted = true;
      targetOrder.waitingPO = false;
      targetOrder.readyForProduction = true;
    }
    saveAndSyncDB(db, `Layanan desain (${order.orderId}) diverifikasi — bypass pemotongan fisik & kemasan.`);
    return { success: true, bypassed: true, reason: 'Layanan desain saja — bypass pemotongan fisik & kemasan.' };
  }

  const srv = (db.services || []).find(s => s.serviceId === order.serviceId || s.name.toLowerCase() === (order.serviceName || '').toLowerCase());
  const qty = order.qty || 1;
  const shortageMaterials = [];

  // Build full BOM list (recipes + mandatory 1:1 packaging)
  let recipes = [];
  if (srv && srv.bomRecipe && srv.bomRecipe.length > 0) {
    recipes = [...srv.bomRecipe];
  }
  // Ensure MAT-05 (Polymailer) and MAT-06 (Card) are present for physical products
  if (!recipes.some(r => r.materialId === 'MAT-05')) {
    recipes.push({ materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true, name: 'Polymailer/Box Drizzle (1:1)' });
  }
  if (!recipes.some(r => r.materialId === 'MAT-06')) {
    recipes.push({ materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true, name: 'Thank You Card (1:1)' });
  }

  recipes.forEach(item => {
    const mat = (db.materials || []).find(m => m.materialId === item.materialId);
    if (mat) {
      const isPack = mat.isMandatoryPack1to1 || item.isMandatoryPack1to1;
      const neededQty = isPack ? qty : Math.ceil(qty * 1.03 * (item.qtyPerUnit || 1));
      const remainingStock = mat.currentStock - neededQty;
      const isShortage = mat.currentStock < neededQty;
      const isLowStock = remainingStock <= (mat.minThreshold || 0);

      // Trigger Auto-PO if stock is insufficient or drops to/below minimum threshold
      if (isShortage || isLowStock) {
        const shortage = Math.max(0, neededQty - mat.currentStock);
        const autoPOQty = Math.max(shortage * 2, (mat.minThreshold || 25) * 2);

        // Check if open PO already exists for this material
        const existingPO = (db.purchaseOrders || []).find(p => p.materialId === mat.materialId && p.poStatus === 'ORDERED');
        let poId = existingPO ? existingPO.poId : null;
        if (!existingPO) {
          const newPO = {
            poId: generateNextPOId(db),
            orderId: isShortage ? order.orderId : null,
            materialId: mat.materialId,
            materialName: mat.materialName || mat.name,
            vendorName: mat.supplierName || 'Vendor Rekanan',
            qtyOrdered: autoPOQty,
            unit: mat.unit,
            totalCost: autoPOQty * mat.unitCost,
            poStatus: 'ORDERED',
            createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
          };
          if (!db.purchaseOrders) db.purchaseOrders = [];
          db.purchaseOrders.unshift(newPO);
          poId = newPO.poId;
        }

        if (isShortage) {
          shortageMaterials.push({
            materialId: mat.materialId,
            materialName: mat.materialName || mat.name,
            neededQty,
            currentStock: mat.currentStock,
            poId
          });
        }
      }

      // Lock and deduct physical stock (down to 0 min)
      mat.currentStock = Math.max(0, remainingStock);
    }
  });

  order.materialsDeducted = true;
  if (targetOrder) targetOrder.materialsDeducted = true;

  if (shortageMaterials.length > 0) {
    order.waitingPO = true;
    order.readyForProduction = false;
    order.poShortage = shortageMaterials;
    if (targetOrder) {
      targetOrder.waitingPO = true;
      targetOrder.readyForProduction = false;
      targetOrder.poShortage = shortageMaterials;
    }
    const poList = shortageMaterials.map(s => s.poId).filter(Boolean).join(', ');
    const logEntry = {
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      stage: order.kanbanStage,
      note: `Kalkulasi MRP SCM: Terdeteksi ${shortageMaterials.length} bahan kurang stok di gudang. Draf PO otomatis diterbitkan (${poList}). Status: Menunggu Stok PO.`,
      author: 'SCM MRP Engine'
    };
    if (!order.historyLogs) order.historyLogs = [];
    order.historyLogs.unshift(logEntry);
    if (targetOrder) {
      if (!targetOrder.historyLogs) targetOrder.historyLogs = [];
      targetOrder.historyLogs.unshift(logEntry);
    }
  } else {
    order.waitingPO = false;
    order.readyForProduction = true;
    if (targetOrder) {
      targetOrder.waitingPO = false;
      targetOrder.readyForProduction = true;
    }
    const logEntry = {
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      stage: order.kanbanStage,
      note: `Kalkulasi MRP & Kemasan 1:1 terpenuhi. Seluruh kebutuhan material (${order.qty} pcs kemasan & kain) tersedia di gudang. Siap masuk jalur produksi.`,
      author: 'SCM MRP Engine'
    };
    if (!order.historyLogs) order.historyLogs = [];
    order.historyLogs.unshift(logEntry);
    if (targetOrder) {
      if (!targetOrder.historyLogs) targetOrder.historyLogs = [];
      targetOrder.historyLogs.unshift(logEntry);
    }
  }

  saveAndSyncDB(db, `Kalkulasi MRP pesanan ${order.orderId}: ${shortageMaterials.length > 0 ? 'PO otomatis diterbitkan' : 'Stok bahan aman'}`);
  return { success: true, deducted: true, shortages: shortageMaterials };
}

// SCM Module: Create Purchase Order (Status: ORDERED)
function createPurchaseOrder(materialId, qtyToAdd, vendorName = null, orderId = null) {
  const db = getDB();
  const mat = (db.materials || []).find(m => m.materialId === materialId);
  if (!mat) return { success: false, reason: 'Material tidak ditemukan di gudang.' };

  const parsedQty = qtyToAdd === undefined || qtyToAdd === null
    ? Math.max(20, mat.minThreshold * 2)
    : Math.round(Number(qtyToAdd));
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    return { success: false, reason: 'Jumlah pemesanan PO harus berupa angka lebih dari 0.' };
  }

  const resolvedVendor = String(vendorName !== null ? vendorName : (mat.supplierName || '')).trim();
  if (!resolvedVendor) {
    return { success: false, reason: 'Nama vendor atau supplier wajib diisi.' };
  }

  const poId = generateNextPOId(db);
  const qty = parsedQty;
  const totalCost = Math.round(qty * (Number(mat.unitCost) || 0));
  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

  const newPO = {
    poId,
    orderId: orderId || null,
    materialId: mat.materialId,
    materialName: mat.materialName || mat.name,
    vendorName: resolvedVendor,
    qtyOrdered: qty,
    unit: mat.unit,
    totalCost,
    poStatus: 'ORDERED', // Menunggu Pengiriman dari Vendor
    createdAt: now
  };

  db.purchaseOrders.unshift(newPO);
  logActivity(db, 'TERBIT_PO', `PO ${poId} diterbitkan ke ${newPO.vendorName} untuk ${newPO.materialName} (${qty} ${mat.unit}, estimasi ${formatRupiah(totalCost)}).`, {
    orderId: orderId || null,
    detail: { poId, totalCost }
  });
  saveAndSyncDB(db, `PO ${poId} berhasil diterbitkan ke ${newPO.vendorName}`);
  return { success: true, po: newPO };
}

// SCM Module: Receive Purchase Order (Status: RECEIVED -> Update Stock, Record Expense & Release Order)
function receivePurchaseOrder(poId) {
  const db = getDB();
  const po = (db.purchaseOrders || []).find(p => p.poId === poId);
  if (!po) return { success: false, reason: 'PO tidak ditemukan' };
  if (po.poStatus === 'RECEIVED') return { success: false, reason: 'PO sudah diterima sebelumnya' };

  po.poStatus = 'RECEIVED';
  const now = getNowTimestampStr();

  // 1. Add Stock to Material Inventory
  const mat = (db.materials || []).find(m => m.materialId === po.materialId);
  if (mat) {
    mat.currentStock += po.qtyOrdered;
  }

  // 2. Record Expense into Finance Ledger (idempotent by poId)
  const poIdemKey = `PO-${po.poId}`;
  const alreadyRecorded = (db.financeLedger || []).some(t => t.idempotencyKey === poIdemKey || (t.poId === po.poId && t.txType === 'EXPENSE'));
  const isPackagingMat = Boolean((mat && mat.isMandatoryPack1to1) || po.materialId === 'MAT-05' || po.materialId === 'MAT-06');
  const poCatId = isPackagingMat ? 'CAT-EXP-PACK' : 'CAT-EXP-FABRIC';
  const poCatObj = (db.financeCategories || INITIAL_FINANCE_CATEGORIES).find(c => c.categoryId === poCatId);

  if (!alreadyRecorded) {
    const txId = generateNextTxId(db);
    db.financeLedger.unshift({
      txId,
      orderId: po.orderId || null,
      poId: po.poId,
      txType: 'EXPENSE',
      categoryId: poCatId,
      categoryName: poCatObj ? poCatObj.name : (isPackagingMat ? 'Kemasan 1:1 (Polymailer & Thank You Card)' : 'Kain & Bahan Baku'),
      account: DEFAULT_FINANCE_ACCOUNT,
      amount: toSafeRupiahInt(po.totalCost),
      description: `Penerimaan PO ${po.poId} dari ${po.vendorName} (+${po.qtyOrdered} ${mat ? mat.unit : 'unit'} ${mat ? (mat.materialName || mat.name) : ''})`,
      txDate: now,
      source: 'AUTO_PO',
      idempotencyKey: poIdemKey
    });
  }

  // 3. Update Order HPP and release waitingPO if linked to a specific order
  if (po.orderId) {
    recalculateOrderHppFromExpenses(db, po.orderId);
  }

  // Release waitingPO for all orders whose material shortages are now fulfilled
  (db.orders || []).forEach(ord => {
    if (ord.waitingPO) {
      const remainingShortages = (db.purchaseOrders || []).filter(p => (p.orderId === ord.orderId || (ord.poShortage && ord.poShortage.some(s => s.materialId === p.materialId))) && p.poStatus === 'ORDERED');
      if (remainingShortages.length === 0) {
        ord.waitingPO = false;
        ord.readyForProduction = true;
        if (!ord.historyLogs) ord.historyLogs = [];
        ord.historyLogs.unshift({
          timestamp: now,
          stage: ord.kanbanStage,
          note: `Penerimaan PO ${po.poId} selesai. Seluruh material & kemasan 1:1 telah terpenuhi di gudang. Pesanan siap produksi.`,
          author: 'SCM Warehouse'
        });
      }
    }
  });

  logActivity(db, 'TERIMA_PO', `Barang PO ${po.poId} diterima (+${po.qtyOrdered} ${mat ? mat.unit : 'unit'}) & beban ${formatRupiah(toSafeRupiahInt(po.totalCost))} dicatat ke Buku Kas.`, {
    orderId: po.orderId || null,
    detail: { poId: po.poId, nominal: toSafeRupiahInt(po.totalCost) }
  });

  saveAndSyncDB(db, `Penerimaan PO ${po.poId} berhasil (+${po.qtyOrdered} ${mat ? mat.unit : 'unit'}). Arus kas keluar tercatat.`);
  return { success: true, po, material: mat };
}

// Alias for Auto-PO
function createAutoPO(materialId, qtyToAdd, orderId = null) {
  return createPurchaseOrder(materialId, qtyToAdd, null, orderId);
}

// ERP Module: Flexible Payment — mendukung nominal bebas, akun kas, dan idempotency
function recordPayment(orderId, amountPaid, note = '', options = {}) {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };
  if (order.cancelled || order.returned || order.kanbanStage === 'CANCELLED' || order.kanbanStage === 'RETURNED') {
    return { success: false, reason: 'Tidak dapat mencatat pembayaran untuk pesanan yang sudah dibatalkan atau diretur.' };
  }

  const numericAmount = Number(amountPaid);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 2000000000) {
    return { success: false, reason: 'Nominal pembayaran harus berupa angka valid lebih besar dari Rp 0.' };
  }
  const cleanAmount = toSafeRupiahInt(numericAmount);
  if (cleanAmount <= 0) {
    return { success: false, reason: 'Nominal pembayaran harus lebih besar dari Rp 0.' };
  }

  const idemKey = options && options.idempotencyKey ? String(options.idempotencyKey) : '';
  if (idemKey && (db.financeLedger || []).some(t => t.idempotencyKey === idemKey)) {
    return { success: true, duplicate: true, order };
  }

  if (options && options.txDate && !isValidCalendarDate(options.txDate)) {
    return { success: false, reason: 'Tanggal pembayaran tidak valid.' };
  }
  const now = options && options.txDate ? String(options.txDate) : getNowTimestampStr();
  if (!order.historyLogs) order.historyLogs = [];

  const prevPaid = toSafeRupiahInt(order.paidAmount);
  const totalPrice = toSafeRupiahInt(order.totalPrice);
  if (totalPrice > 0 && prevPaid >= totalPrice) {
    return { success: false, reason: `Pesanan ${order.orderId} sudah berstatus LUNAS.` };
  }

  const effectiveAmount = totalPrice > 0 ? Math.min(cleanAmount, Math.max(0, totalPrice - prevPaid)) : cleanAmount;
  if (effectiveAmount <= 0) {
    return { success: false, reason: `Tidak ada sisa tagihan pada pesanan ${order.orderId}.` };
  }

  const newTotalPaid = prevPaid + effectiveAmount;
  const dpTarget = toSafeRupiahInt(order.dpAmount) || Math.round(totalPrice * 0.5);
  const wasUnpaid = order.paymentStatus === 'UNPAID' || prevPaid === 0;
  const allowedAccounts = (db.financeAccounts && db.financeAccounts.length > 0) ? db.financeAccounts : INITIAL_FINANCE_ACCOUNTS;
  const account = (options && options.account) ? String(options.account).trim() : DEFAULT_FINANCE_ACCOUNT;
  if (!allowedAccounts.includes(account)) {
    return { success: false, reason: `Akun kas '${account}' tidak terdaftar pada sistem.` };
  }

  // Preserve 50% DP target & update paidAmount
  order.dpAmount = dpTarget;
  order.paidAmount = newTotalPaid;

  // Determine new paymentStatus
  if (totalPrice > 0 && newTotalPaid >= totalPrice) {
    order.paymentStatus = 'LUNAS';
  } else if (newTotalPaid >= dpTarget) {
    order.paymentStatus = 'DP_50_PAID';
  } else if (newTotalPaid > 0) {
    order.paymentStatus = 'DP_PAID';
  }

  // Classify Income Category accurately
  const isFullSettlement = totalPrice > 0 && newTotalPaid >= totalPrice;
  const catId = isFullSettlement ? 'CAT-INC-FULL' : 'CAT-INC-DP';
  const catObj = (db.financeCategories || INITIAL_FINANCE_CATEGORIES).find(c => c.categoryId === catId);

  // Record INCOME to financeLedger
  const txId = generateNextTxId(db);
  const description = note
    ? `Pembayaran ${formatRupiah(effectiveAmount)} untuk ${order.orderId} — ${note}`
    : (isFullSettlement
        ? `Pelunasan 100% Pesanan ${order.orderId} (${order.serviceName || order.serviceId})`
        : `Penerimaan DP 50% (${formatRupiah(effectiveAmount)}) Pesanan ${order.orderId} (${order.serviceName || order.serviceId})`);

  db.financeLedger.unshift({
    txId,
    orderId: order.orderId,
    poId: null,
    txType: 'INCOME',
    categoryId: catId,
    categoryName: catObj ? catObj.name : (isFullSettlement ? 'Pelunasan Pesanan' : 'DP 50% Pesanan'),
    account,
    amount: effectiveAmount,
    description,
    txDate: now,
    source: 'AUTO_ORDER_PAYMENT',
    idempotencyKey: idemKey || null
  });

  // Log to historyLogs
  const payNote = note ? ` — ${note}` : '';
  const statusLabel = order.paymentStatus === 'LUNAS'
    ? 'LUNAS'
    : (order.paymentStatus === 'DP_50_PAID'
        ? `DP 50% Terverifikasi (${formatRupiah(newTotalPaid)} / ${formatRupiah(totalPrice)})`
        : `DP Parsial (${formatRupiah(newTotalPaid)} / ${formatRupiah(totalPrice)})`);
  order.historyLogs.unshift({
    timestamp: now,
    stage: order.kanbanStage,
    note: `Pembayaran ${formatRupiah(effectiveAmount)} diterima via ${account}${payNote}. Status pembayaran: ${statusLabel}.`,
    author: 'Finance ERP'
  });

  // Jika berada di MENUNGGU_DP dan ada pembayaran awal/DP terverifikasi -> majukan ke tahap produksi
  if (effectiveAmount > 0 && order.kanbanStage === 'MENUNGGU_DP' && (wasUnpaid || newTotalPaid >= dpTarget)) {
    if (order.serviceMode === 'DESIGN_ONLY') {
      order.kanbanStage = 'QC';
      order.historyLogs.unshift({
        timestamp: now,
        stage: 'QC',
        note: `Pembayaran DP layanan desain diverifikasi — otomatis bypass antrean produksi fisik (Sablon & Jahit) dan langsung masuk ke tahap Quality Control (QC aset digital).`,
        author: 'Finance ERP'
      });
    } else {
      order.kanbanStage = 'DESIGN';
      order.historyLogs.unshift({
        timestamp: now,
        stage: 'DESIGN',
        note: `DP 50% diverifikasi & masuk Buku Kas — pesanan otomatis dipindahkan ke antrean Desain & Brief.`,
        author: 'Finance ERP'
      });
    }
  }

  logActivity(db, 'PEMBAYARAN_PESANAN', `Pembayaran ${formatRupiah(effectiveAmount)} untuk ${order.orderId} dicatat via ${account} (${order.paymentStatus}).`, {
    orderId: order.orderId,
    detail: { nominal: effectiveAmount, status: order.paymentStatus }
  });

  // Persist payment + stage update first before running MRP so deductOrderMaterials reads latest DB
  if (effectiveAmount > 0 && !order.materialsDeducted && order.serviceMode !== 'DESIGN_ONLY') {
    saveDB(db);
    deductOrderMaterials(order);
    const updatedDb = getDB();
    saveAndSyncDB(updatedDb, `Pembayaran ${formatRupiah(effectiveAmount)} untuk ${order.orderId} dicatat. Status: ${order.paymentStatus}`);
    return { success: true, order: (updatedDb.orders || []).find(o => o.orderId === order.orderId) || order };
  }

  saveAndSyncDB(db, `Pembayaran ${formatRupiah(effectiveAmount)} untuk ${order.orderId} dicatat. Status: ${order.paymentStatus}`);
  return { success: true, order };
}

// ERP Module: Legacy updatePaymentStatus — alias ke recordPayment untuk backward compatibility
function updatePaymentStatus(orderId, newStatus) {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };
  if (!['UNPAID', 'DP_50_PAID', 'LUNAS'].includes(newStatus)) {
    return { success: false, reason: 'Status pembayaran target tidak valid.' };
  }

  const totalPrice = toSafeRupiahInt(order.totalPrice);
  const prevPaid = toSafeRupiahInt(order.paidAmount);

  if (newStatus === 'LUNAS') {
    const remaining = Math.max(0, totalPrice - prevPaid);
    return recordPayment(orderId, remaining, 'Pelunasan via updatePaymentStatus', { idempotencyKey: `LUNAS-${order.orderId}-${totalPrice}` });
  } else if (newStatus === 'DP_50_PAID') {
    const dpVal = toSafeRupiahInt(order.dpAmount) || Math.round(totalPrice * 0.5);
    const toPay = Math.max(0, dpVal - prevPaid);
    return recordPayment(orderId, toPay, 'DP 50% via updatePaymentStatus', { idempotencyKey: `DP50-${order.orderId}-${dpVal}` });
  } else {
    // UNPAID: reset & bersihkan entri INCOME otomatis terkait order agar kas & piutang konsisten
    const now = getNowTimestampStr();
    if (!order.historyLogs) order.historyLogs = [];
    db.financeLedger = (db.financeLedger || []).filter(t => !(t.orderId === order.orderId && t.txType === 'INCOME'));
    order.paidAmount = 0;
    order.paymentStatus = 'UNPAID';
    order.historyLogs.unshift({
      timestamp: now,
      stage: order.kanbanStage,
      note: `Status pembayaran diubah menjadi UNPAID oleh Finance Admin & catatan kas masuk order disesuaikan.`,
      author: 'Finance ERP'
    });
    logActivity(db, 'RESET_PEMBAYARAN', `Status pembayaran ${order.orderId} diubah menjadi UNPAID & catatan pemasukan terkait disinkronkan.`, {
      orderId: order.orderId
    });
    saveAndSyncDB(db, `Status pembayaran ${order.orderId} diperbarui ke UNPAID`);
    return { success: true, order };
  }
}

// ERP/SCM/CRM Module: Cancel Order — kembalikan stok, catat refund jika ada, perbarui metrik CRM
function cancelOrder(orderId, reason = '') {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };
  if (order.cancelled || order.kanbanStage === 'CANCELLED') {
    return { success: false, reason: 'Pesanan sudah dibatalkan sebelumnya.' };
  }

  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
  if (!order.historyLogs) order.historyLogs = [];

  // 1. Set stage CANCELLED
  order.kanbanStage = 'CANCELLED';
  order.cancelled = true;
  order.cancelReason = reason || '';
  order.waitingPO = false;
  order.readyForProduction = false;

  // 2. Kembalikan stok bahan yang sudah dialokasikan (reverse deductOrderMaterials)
  if (order.materialsDeducted && order.serviceMode !== 'DESIGN_ONLY') {
    const srv = (db.services || []).find(s => s.serviceId === order.serviceId || s.name.toLowerCase() === (order.serviceName || '').toLowerCase());
    const qty = order.qty || 1;

    let recipes = [];
    if (srv && srv.bomRecipe && srv.bomRecipe.length > 0) {
      recipes = [...srv.bomRecipe];
    }
    // Ensure MAT-05 dan MAT-06 juga dikembalikan
    if (!recipes.some(r => r.materialId === 'MAT-05')) {
      recipes.push({ materialId: 'MAT-05', qtyPerUnit: 1.0, isMandatoryPack1to1: true });
    }
    if (!recipes.some(r => r.materialId === 'MAT-06')) {
      recipes.push({ materialId: 'MAT-06', qtyPerUnit: 1.0, isMandatoryPack1to1: true });
    }

    recipes.forEach(item => {
      const mat = (db.materials || []).find(m => m.materialId === item.materialId);
      if (mat) {
        const isPack = mat.isMandatoryPack1to1 || item.isMandatoryPack1to1;
        const returnedQty = isPack ? qty : Math.ceil(qty * 1.03 * (item.qtyPerUnit || 1));
        mat.currentStock += returnedQty;
      }
    });

    order.materialsDeducted = false; // Reset flag supaya tidak dikembalikan dua kali
    order.historyLogs.unshift({
      timestamp: now,
      stage: 'CANCELLED',
      note: `Stok bahan dikembalikan ke gudang SCM karena order dibatalkan.`,
      author: 'SCM Warehouse'
    });
  }

  // 3. Jika ada paidAmount > 0 → catat REFUND di financeLedger (idempotent)
  const paidAmount = toSafeRupiahInt(order.paidAmount);
  if (paidAmount > 0) {
    const cancelIdemKey = `CANCEL-REFUND-${order.orderId}`;
    const alreadyRefunded = (db.financeLedger || []).some(t => t.idempotencyKey === cancelIdemKey);
    if (!alreadyRefunded) {
      const catObj = (db.financeCategories || INITIAL_FINANCE_CATEGORIES).find(c => c.categoryId === 'CAT-REF-ORDER');
      const txId = generateNextTxId(db);
      db.financeLedger.unshift({
        txId,
        orderId: order.orderId,
        poId: null,
        txType: 'REFUND',
        categoryId: 'CAT-REF-ORDER',
        categoryName: catObj ? catObj.name : 'Refund Pembatalan / Retur',
        account: DEFAULT_FINANCE_ACCOUNT,
        amount: paidAmount,
        description: `Refund pembatalan Pesanan ${order.orderId} (${order.serviceName || order.serviceId})${reason ? ' — ' + reason : ''}`,
        txDate: now,
        source: 'AUTO_REFUND',
        idempotencyKey: cancelIdemKey
      });
    }
    order.refundedAmount = paidAmount;
  }

  // 4. Sinkronkan CRM: kurangi totalOrders & totalSpent pelanggan atas order yang dibatalkan
  const cust = (db.customers || []).find(c => c.customerId === order.customerId);
  if (cust) {
    cust.totalOrders = Math.max(0, (cust.totalOrders || 1) - 1);
    cust.totalSpent = Math.max(0, (cust.totalSpent || 0) - (order.totalPrice || 0));
    if (cust.segment === 'Repeat' && cust.totalOrders <= 1) {
      cust.segment = 'Baru';
    }
  }

  // 5. Log ke historyLogs
  order.historyLogs.unshift({
    timestamp: now,
    stage: 'CANCELLED',
    note: `Pesanan dibatalkan${reason ? ' — Alasan: ' + reason : ''}. ${paidAmount > 0 ? 'Refund ' + formatRupiah(paidAmount) + ' dicatat di buku kas.' : 'Tidak ada pembayaran yang perlu direfund.'}`,
    author: 'Drizzle ERP Admin'
  });

  logActivity(db, 'PEMBATALAN_PESANAN', `Pesanan ${order.orderId} dibatalkan${reason ? ' (' + reason + ')' : ''}.${paidAmount > 0 ? ' Refund ' + formatRupiah(paidAmount) + ' dicatat.' : ''}`, {
    orderId: order.orderId,
    detail: { refund: paidAmount }
  });

  // 6. saveAndSyncDB
  saveAndSyncDB(db, `Pesanan ${order.orderId} dibatalkan. ${paidAmount > 0 ? 'Refund ' + formatRupiah(paidAmount) + ' diproses.' : ''}`);
  return { success: true, order };
}

// ERP/SCM/CRM Module: Return Order — catat retur, kembalikan stok, proses refund, perbarui CRM
function returnOrder(orderId, reason = '', refundAmount = 0) {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };
  if (order.cancelled || order.kanbanStage === 'CANCELLED') {
    return { success: false, reason: 'Pesanan yang sudah dibatalkan tidak dapat diretur.' };
  }
  if (order.returned || order.kanbanStage === 'RETURNED') {
    return { success: false, reason: 'Pesanan sudah diretur sebelumnya.' };
  }
  const numericRefund = Number(refundAmount);
  if (!Number.isFinite(numericRefund) || numericRefund < 0) {
    return { success: false, reason: 'Nominal refund tidak boleh negatif atau tidak valid.' };
  }
  const cleanRefund = toSafeRupiahInt(numericRefund);

  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
  if (!order.historyLogs) order.historyLogs = [];

  // 1. Set stage RETURNED
  order.kanbanStage = 'RETURNED';
  order.returned = true;
  order.returnReason = reason || '';
  order.returnRefundAmount = cleanRefund;

  // 2. Catat log barang retur di gudang SCM — kembalikan packaging (MAT-05, MAT-06) sebagai stok retur
  const qty = order.qty || 1;
  const mat05 = (db.materials || []).find(m => m.materialId === 'MAT-05');
  const mat06 = (db.materials || []).find(m => m.materialId === 'MAT-06');
  if (mat05) mat05.currentStock += qty; // Kemasan bisa direcycle
  if (mat06) mat06.currentStock += qty; // Card bisa direcycle

  order.historyLogs.unshift({
    timestamp: now,
    stage: 'RETURNED',
    note: `Barang retur diterima di gudang SCM. Stok kemasan MAT-05 & MAT-06 dikembalikan (+${qty} pcs masing-masing).${reason ? ' Alasan retur: ' + reason : ''}`,
    author: 'SCM Warehouse'
  });

  // 3. Jika refundAmount > 0 → catat REFUND di financeLedger & kurangi totalSpent di CRM
  if (cleanRefund > 0) {
    const returnIdemKey = `RETURN-REFUND-${order.orderId}`;
    const alreadyRefunded = (db.financeLedger || []).some(t => t.idempotencyKey === returnIdemKey);
    if (!alreadyRefunded) {
      const catObj = (db.financeCategories || INITIAL_FINANCE_CATEGORIES).find(c => c.categoryId === 'CAT-REF-ORDER');
      const txId = generateNextTxId(db);
      db.financeLedger.unshift({
        txId,
        orderId: order.orderId,
        poId: null,
        txType: 'REFUND',
        categoryId: 'CAT-REF-ORDER',
        categoryName: catObj ? catObj.name : 'Refund Pembatalan / Retur',
        account: DEFAULT_FINANCE_ACCOUNT,
        amount: cleanRefund,
        description: `Refund retur Pesanan ${order.orderId} (${order.serviceName || order.serviceId})${reason ? ' — ' + reason : ''}`,
        txDate: now,
        source: 'AUTO_REFUND',
        idempotencyKey: returnIdemKey
      });
    }

    const cust = (db.customers || []).find(c => c.customerId === order.customerId);
    if (cust) {
      cust.totalSpent = Math.max(0, (cust.totalSpent || 0) - cleanRefund);
    }
  }

  // 4. Log ke historyLogs
  order.historyLogs.unshift({
    timestamp: now,
    stage: 'RETURNED',
    note: `Pesanan diretur${reason ? ' — Alasan: ' + reason : ''}. ${cleanRefund > 0 ? 'Refund ' + formatRupiah(cleanRefund) + ' dicatat di buku kas.' : 'Tidak ada refund yang diproses.'}`,
    author: 'Drizzle ERP Admin'
  });

  logActivity(db, 'RETUR_PESANAN', `Pesanan ${order.orderId} diretur${reason ? ' (' + reason + ')' : ''}.${cleanRefund > 0 ? ' Refund ' + formatRupiah(cleanRefund) + '.' : ''}`, {
    orderId: order.orderId,
    detail: { refund: cleanRefund }
  });

  // 5. saveAndSyncDB
  saveAndSyncDB(db, `Pesanan ${order.orderId} diretur. ${cleanRefund > 0 ? 'Refund ' + formatRupiah(cleanRefund) + ' diproses.' : ''}`);
  return { success: true, order };
}

const SAFE_PAYMENT_PROOF_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif);base64,[A-Za-z0-9+/=]+$/i;

function isSafePaymentProofDataUrl(url) {
  return typeof url === 'string' && SAFE_PAYMENT_PROOF_DATA_URL_REGEX.test(url.trim()) && url.trim().length <= 700000;
}

// Simpan & Sinkronkan Foto Bukti Pembayaran Klien (terikat ke kode order DRZ-2026-XXX)
async function submitPaymentProof(orderId, proofPayload) {
  const cleanOrderId = String(orderId || '').trim().toUpperCase();
  if (!/^DRZ-\d{4}-\d{3,}$/.test(cleanOrderId)) {
    return { success: false, reason: 'Kode pesanan tidak valid untuk melampirkan bukti pembayaran.' };
  }
  if (!proofPayload || typeof proofPayload !== 'object') {
    return { success: false, reason: 'Data foto bukti pembayaran tidak valid.' };
  }
  const dataUrl = String(proofPayload.dataUrl || '').trim();
  if (!SAFE_PAYMENT_PROOF_DATA_URL_REGEX.test(dataUrl)) {
    return { success: false, reason: 'Format foto bukti pembayaran tidak didukung. Gunakan file PNG, JPG, JPEG, WEBP, GIF, BMP, atau AVIF.' };
  }
  if (dataUrl.length > 700000) {
    return { success: false, reason: 'Ukuran foto bukti pembayaran melebihi batas penyimpanan. Pilih gambar yang lebih ringan.' };
  }

  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === cleanOrderId || o.tracking_code === cleanOrderId);
  if (!order) {
    return { success: false, reason: `Pesanan ${cleanOrderId} tidak ditemukan.` };
  }

  const now = getNowTimestampStr();
  const proof = {
    dataUrl,
    fileName: String(proofPayload.fileName || 'bukti-pembayaran').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 120) || 'bukti-pembayaran',
    mimeType: String(proofPayload.mimeType || 'image/jpeg').trim().slice(0, 40),
    fileSizeLabel: String(proofPayload.fileSizeLabel || '').trim().slice(0, 30),
    channel: String(proofPayload.channel || DEFAULT_FINANCE_ACCOUNT).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 100),
    note: String(proofPayload.note || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 240),
    uploadedAt: now
  };

  order.paymentProof = proof;
  if (!Array.isArray(order.historyLogs)) order.historyLogs = [];
  order.historyLogs.unshift({
    timestamp: now,
    stage: order.kanbanStage || 'MENUNGGU_DP',
    note: `Bukti pembayaran (${proof.fileName}) diunggah untuk ${proof.channel}${proof.note ? ' — ' + proof.note : ''}. Menunggu verifikasi Admin.`,
    author: 'Portal Pelanggan'
  });

  logActivity(db, 'BUKTI_PEMBAYARAN_DIUNGGAH', `Bukti pembayaran (${proof.fileName}) diunggah untuk ${cleanOrderId} via ${proof.channel}.`, {
    actor: isAdminContext() ? 'Admin Studio' : 'Portal Pelanggan',
    orderId: cleanOrderId
  });

  saveAndSyncDB(db, `Bukti pembayaran ${cleanOrderId} tersimpan.`, { skipRemote: !isAdminContext() });

  let remoteSynced = false;
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const pendingCreate = _remoteOrderCreatePromises.get(cleanOrderId);
    if (pendingCreate) {
      try { await pendingCreate; } catch (_) {}
    }
    try {
      const res = await fetch('/api/payment-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: cleanOrderId, paymentProof: proof }),
        keepalive: true
      });
      if (res.ok) {
        remoteSynced = true;
      } else {
        const errJson = await res.json().catch(() => null);
        if (res.status >= 400 && res.status < 500 && errJson && errJson.error) {
          console.warn('[DrizzleOS] Worker payment proof sync error:', errJson.error);
        }
      }
    } catch (err) {
      console.warn('[DrizzleOS] Payment proof remote sync skipped (offline/local):', err);
    }
  }

  return { success: true, order, paymentProof: proof, remoteSynced };
}

// Update Outbound Shipping Tracking Info (Courier & Resi)
function updateShippingInfo(orderId, carrier, resi) {
  const db = getDB();
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return { success: false, reason: 'Pesanan tidak ditemukan.' };

  const cleanCarrier = String(carrier || '').trim();
  const cleanResi = String(resi || '').trim();
  if (!cleanCarrier || cleanResi.length < 4) {
    return { success: false, reason: 'Ekspedisi dan nomor resi pengiriman wajib diisi (minimal 4 karakter).' };
  }

  order.shippingCarrier = cleanCarrier;
  order.trackingResi = cleanResi;
  order.kanbanStage = 'SHIPPED';

  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
  if (!order.historyLogs) order.historyLogs = [];
  order.historyLogs.unshift({
    timestamp: now,
    stage: 'SHIPPED',
    note: `Pesanan telah selesai QC & dikirimkan via ${cleanCarrier} dengan nomor resi/AWB: ${cleanResi}.`,
    author: 'Outbound SCM Logistics'
  });

  logActivity(db, 'PENGIRIMAN_RESI', `Resi pengiriman ${cleanCarrier} (${cleanResi}) diperbarui untuk ${order.orderId}.`, {
    orderId: order.orderId
  });

  saveAndSyncDB(db, `Resi ${cleanResi} (${cleanCarrier}) disimpan untuk ${order.orderId}. Status: Terkirim.`);
  return { success: true, order };
}

// Helper: Clean & Normalize Phone Numbers for CRM Matching
function cleanPhoneNumber(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^\d+]/g, '').trim();
  if (cleaned.startsWith('+62')) {
    cleaned = '0' + cleaned.substring(3);
  } else if (cleaned.startsWith('62')) {
    cleaned = '0' + cleaned.substring(2);
  } else if (cleaned.startsWith('8')) {
    cleaned = '0' + cleaned;
  }
  return cleaned;
}

// CRM Module: Register or Detect Customer by WhatsApp & Update Segment Automatically
function registerOrUpdateCustomer(custData, orderTotalPrice = 0) {
  const db = getDB();
  if (!db.customers) db.customers = [];

  const rawPhone = String(custData.whatsapp || '').trim().substring(0, 30);
  const cleanPhone = cleanPhoneNumber(rawPhone);
  const name = String(custData.name || '').trim().substring(0, 100);
  const org = String(custData.organization || '').trim().substring(0, 100);
  const email = String(custData.email || '').trim().substring(0, 100);
  const address = String(custData.address || '').trim().substring(0, 500);

  // Search existing customer by clean phone (primary) or exact name if phone not provided
  let customer = db.customers.find(c => {
    const cPhoneClean = cleanPhoneNumber(c.whatsapp);
    if (cleanPhone && cPhoneClean) {
      return cleanPhone === cPhoneClean;
    }
    if (!cleanPhone && !cPhoneClean && name && c.name) {
      return c.name.toLowerCase() === name.toLowerCase();
    }
    return false;
  });

  const now = new Date().toISOString().split('T')[0];
  const isInstansi = org && org.length > 0 && !['-', 'none', 'pribadi', 'personal', 'umum', 'individu', 'perorangan'].includes(org.toLowerCase());

  if (!customer) {
    // NEW CUSTOMER: Segment = "Instansi" (if has org) or "Baru"
    let maxNum = 0;
    (db.customers || []).forEach(c => {
      const id = c.customerId || '';
      if (id.startsWith('CUST-')) {
        const num = parseInt(id.replace('CUST-', ''), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    const custId = `CUST-${String(maxNum + 1).padStart(3, '0')}`;
    const initialSegment = isInstansi ? 'Instansi' : 'Baru';

    customer = {
      customerId: custId,
      name: name || 'Pelanggan Baru',
      organization: isInstansi ? org : '',
      whatsapp: rawPhone,
      email: email || '',
      address: address || '',
      segment: initialSegment,
      totalOrders: 1,
      totalSpent: orderTotalPrice,
      joinedAt: now,
      lastOrderAt: now
    };
    db.customers.push(customer);
  } else {
    // EXISTING CUSTOMER: Increment orders & spent, auto-upgrade segment to "Repeat" (or "Instansi" if org provided)
    customer.totalOrders = (customer.totalOrders || 0) + 1;
    customer.totalSpent = (customer.totalSpent || 0) + orderTotalPrice;
    customer.lastOrderAt = now;

    if (isInstansi) {
      customer.organization = org;
      customer.segment = 'Instansi';
    } else if (customer.segment !== 'Instansi') {
      customer.segment = 'Repeat';
    }

    if (name) customer.name = name;
    if (email) customer.email = email;
    if (address) customer.address = address;
    if (rawPhone) customer.whatsapp = rawPhone;
  }

  saveAndSyncDB(db, `Profil pelanggan ${customer.name} (Segmen: ${customer.segment}) diperbarui`);
  return customer;
}

// CRM Module: Search Orders by Exact Order ID or Strict WhatsApp Number
function searchOrdersOrCustomer(rawQuery, options = {}) {
  const db = getDB();
  const query = (rawQuery || '').trim();
  if (!query) return null;

  const orders = db.orders || [];
  const customers = db.customers || [];
  const cleanQ = cleanPhoneNumber(query);
  const upperQ = query.toUpperCase();

  // 1. Direct Order ID match
  const directOrder = orders.find(o =>
    (o.orderId && o.orderId.toUpperCase() === upperQ) ||
    (o.tracking_code && o.tracking_code.toUpperCase() === upperQ)
  );

  if (directOrder) {
    const cust = customers.find(c => c.customerId === directOrder.customerId) || {};
    // Also find any other orders from the same customer
    const siblingOrders = orders.filter(o => o.customerId === directOrder.customerId);
    return {
      matchType: 'ORDER',
      activeOrder: directOrder,
      customer: cust,
      allOrders: siblingOrders.length > 0 ? siblingOrders : [directOrder]
    };
  }

  // 2. Strict WhatsApp Number match (>= 8 digits exact normalized match; name search only for explicit internal use)
  const allowNameSearch = Boolean(options && options.allowNameSearch);
  const matchedCustomer = customers.find(c => {
    const cPhoneClean = cleanPhoneNumber(c.whatsapp);
    if (cleanQ.length >= 8 && cPhoneClean && cPhoneClean === cleanQ) return true;
    if (allowNameSearch && query.length >= 3 && c.name && c.name.toLowerCase().includes(query.toLowerCase())) return true;
    return false;
  });

  if (matchedCustomer) {
    const custOrders = orders.filter(o => o.customerId === matchedCustomer.customerId);
    if (custOrders.length > 0) {
      return {
        matchType: 'CUSTOMER',
        customer: matchedCustomer,
        activeOrder: custOrders[0], // Most recent order
        allOrders: custOrders
      };
    } else {
      return {
        matchType: 'CUSTOMER_NO_ORDERS',
        customer: matchedCustomer,
        activeOrder: null,
        allOrders: []
      };
    }
  }

  return null;
}

// ==================== CATATAN KEUANGAN ENGINE (SINGLE SOURCE OF TRUTH) ====================

function inferFinanceCategory(tx, categories) {
  const cats = Array.isArray(categories) && categories.length > 0 ? categories : INITIAL_FINANCE_CATEGORIES;
  const txType = tx.txType || 'EXPENSE';
  const desc = String(tx.description || tx.note || '').toLowerCase();

  if (tx.categoryId) {
    const exact = cats.find(c => c.categoryId === tx.categoryId);
    if (exact) return { categoryId: exact.categoryId, categoryName: exact.name };
  }

  if (txType === 'REFUND') {
    const refCat = cats.find(c => c.categoryId === 'CAT-REF-ORDER') || cats.find(c => c.txType === 'REFUND');
    return {
      categoryId: refCat ? refCat.categoryId : 'CAT-REF-ORDER',
      categoryName: refCat ? refCat.name : 'Refund Pembatalan / Retur'
    };
  }

  if (txType === 'INCOME') {
    let targetId = 'CAT-INC-OTHER';
    if (desc.includes('pelunasan') || desc.includes('lunas')) targetId = 'CAT-INC-FULL';
    else if (desc.includes('dp') || tx.orderId) targetId = 'CAT-INC-DP';
    const incCat = cats.find(c => c.categoryId === targetId) || cats.find(c => c.txType === 'INCOME');
    return {
      categoryId: incCat ? incCat.categoryId : targetId,
      categoryName: incCat ? incCat.name : 'Pemasukan Lain'
    };
  }

  // EXPENSE inference
  let expId = 'CAT-EXP-OP';
  if (desc.includes('polymailer') || desc.includes('thank you') || desc.includes('kemasan') || desc.includes('packaging') || desc.includes('mat-05') || desc.includes('mat-06')) {
    expId = 'CAT-EXP-PACK';
  } else if (desc.includes('kain') || desc.includes('combed') || desc.includes('drill') || desc.includes('fleece') || desc.includes('tinta') || desc.includes('bahan') || tx.poId) {
    expId = 'CAT-EXP-FABRIC';
  } else if (desc.includes('makloon') || desc.includes('sablon') || desc.includes('bordir') || desc.includes('jahit')) {
    expId = 'CAT-EXP-MAKLOON';
  } else if (desc.includes('ongkir') || desc.includes('kirim') || desc.includes('cargo') || desc.includes('ekspedisi')) {
    expId = 'CAT-EXP-SHIP';
  }
  const expCat = cats.find(c => c.categoryId === expId) || cats.find(c => c.txType === 'EXPENSE');
  return {
    categoryId: expCat ? expCat.categoryId : expId,
    categoryName: expCat ? expCat.name : 'Purchase Order / Operasional'
  };
}

function ensureFinanceConsistency(data) {
  if (!data || typeof data !== 'object') return false;
  let changed = false;

  if (!Array.isArray(data.financeCategories) || data.financeCategories.length === 0) {
    data.financeCategories = JSON.parse(JSON.stringify(INITIAL_FINANCE_CATEGORIES));
    changed = true;
  } else {
    INITIAL_FINANCE_CATEGORIES.forEach(defCat => {
      if (!data.financeCategories.some(c => c.categoryId === defCat.categoryId)) {
        data.financeCategories.push(JSON.parse(JSON.stringify(defCat)));
        changed = true;
      }
    });
  }

  if (!Array.isArray(data.financeLedger)) {
    data.financeLedger = [];
    changed = true;
  }

  // Normalize existing ledger rows safely (integer money, categories, account, source)
  data.financeLedger.forEach((tx, idx) => {
    if (!tx.txId) {
      tx.txId = `TRX-${String(idx + 1).padStart(3, '0')}`;
      changed = true;
    }
    const safeAmt = toSafeRupiahInt(tx.amount);
    if (tx.amount !== safeAmt) {
      tx.amount = safeAmt;
      changed = true;
    }
    if (!tx.txDate) {
      tx.txDate = getNowTimestampStr();
      changed = true;
    }
    if (!tx.account) {
      tx.account = DEFAULT_FINANCE_ACCOUNT;
      changed = true;
    } else if (LEGACY_ACCOUNT_MIGRATION[tx.account]) {
      tx.account = LEGACY_ACCOUNT_MIGRATION[tx.account];
      changed = true;
    }
    if (!tx.source) {
      tx.source = tx.poId ? 'AUTO_PO' : (tx.txType === 'REFUND' ? 'AUTO_REFUND' : (tx.orderId ? 'AUTO_ORDER_PAYMENT' : 'MANUAL'));
      changed = true;
    }
    if (!tx.categoryId || !tx.categoryName) {
      const inferred = inferFinanceCategory(tx, data.financeCategories);
      tx.categoryId = inferred.categoryId;
      tx.categoryName = inferred.categoryName;
      changed = true;
    }
  });

  // Sync daftar akun kas resmi (BCA 3271282972 & DANA 0895608516600 a.n DIFA PUTRA PRADANA + Kas Tunai Studio)
  const usedCustomAccounts = data.financeLedger
    .map(t => t.account)
    .filter(acc => acc && !INITIAL_FINANCE_ACCOUNTS.includes(acc) && acc !== 'Transfer Bank BCA' && acc !== 'Transfer Bank Mandiri' && acc !== 'E-Wallet / QRIS');
  const expectedAccounts = [...INITIAL_FINANCE_ACCOUNTS];
  usedCustomAccounts.forEach(acc => {
    if (!expectedAccounts.includes(acc)) expectedAccounts.push(acc);
  });
  if (!Array.isArray(data.financeAccounts) ||
      data.financeAccounts.length !== expectedAccounts.length ||
      expectedAccounts.some((acc, idx) => data.financeAccounts[idx] !== acc)) {
    data.financeAccounts = expectedAccounts;
    changed = true;
  }

  // Safe idempotent reconciliation for pre-existing orders with payments but missing ledger entries
  (data.orders || []).forEach(ord => {
    if (ord.baseHpp === undefined && ord.hppTotal !== undefined) {
      ord.baseHpp = toSafeRupiahInt(ord.hppTotal);
      changed = true;
    }
    const paid = toSafeRupiahInt(ord.paidAmount);
    if (paid > 0) {
      const existingOrdIncome = data.financeLedger
        .filter(t => t.orderId === ord.orderId && t.txType === 'INCOME')
        .reduce((s, t) => s + toSafeRupiahInt(t.amount), 0);
      const reconcileKey = `RECONCILE-ORD-${ord.orderId}`;
      const alreadyReconciled = data.financeLedger.some(t => t.idempotencyKey === reconcileKey);
      if (existingOrdIncome === 0 && !alreadyReconciled) {
        const isFull = toSafeRupiahInt(ord.totalPrice) > 0 && paid >= toSafeRupiahInt(ord.totalPrice);
        const catId = isFull ? 'CAT-INC-FULL' : 'CAT-INC-DP';
        const catObj = data.financeCategories.find(c => c.categoryId === catId);
        data.financeLedger.unshift({
          txId: generateNextTxId(data),
          orderId: ord.orderId,
          poId: null,
          txType: 'INCOME',
          categoryId: catId,
          categoryName: catObj ? catObj.name : (isFull ? 'Pelunasan Pesanan' : 'DP 50% Pesanan'),
          account: DEFAULT_FINANCE_ACCOUNT,
          amount: paid,
          description: `Sinkronisasi pembayaran awal Pesanan ${ord.orderId} (${ord.serviceName || ord.serviceId || 'Order'})`,
          txDate: ord.createdAt || getNowTimestampStr(),
          source: 'AUTO_RECONCILE',
          idempotencyKey: reconcileKey
        });
        changed = true;
      }
    }
  });

  // Safe idempotent reconciliation for RECEIVED POs missing EXPENSE ledger entries
  (data.purchaseOrders || []).forEach(po => {
    if (po.poStatus === 'RECEIVED' && toSafeRupiahInt(po.totalCost) > 0) {
      const poKey = `PO-${po.poId}`;
      const exists = data.financeLedger.some(t => t.idempotencyKey === poKey || (t.poId === po.poId && t.txType === 'EXPENSE'));
      if (!exists) {
        const mat = (data.materials || []).find(m => m.materialId === po.materialId);
        const isPack = Boolean((mat && mat.isMandatoryPack1to1) || po.materialId === 'MAT-05' || po.materialId === 'MAT-06');
        const catId = isPack ? 'CAT-EXP-PACK' : 'CAT-EXP-FABRIC';
        const catObj = data.financeCategories.find(c => c.categoryId === catId);
        data.financeLedger.unshift({
          txId: generateNextTxId(data),
          orderId: po.orderId || null,
          poId: po.poId,
          txType: 'EXPENSE',
          categoryId: catId,
          categoryName: catObj ? catObj.name : 'Kain & Bahan Baku',
          account: DEFAULT_FINANCE_ACCOUNT,
          amount: toSafeRupiahInt(po.totalCost),
          description: `Sinkronisasi penerimaan PO ${po.poId} (${po.materialName || po.materialId})`,
          txDate: po.createdAt || getNowTimestampStr(),
          source: 'AUTO_RECONCILE',
          idempotencyKey: poKey
        });
        changed = true;
      }
    }
  });

  return changed;
}

function recalculateOrderPaymentFromLedger(db, orderId) {
  if (!orderId) return null;
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return null;

  const totalPaid = (db.financeLedger || [])
    .filter(t => t.orderId === order.orderId && t.txType === 'INCOME')
    .reduce((sum, t) => sum + toSafeRupiahInt(t.amount), 0);

  const totalPrice = toSafeRupiahInt(order.totalPrice);
  const dpTarget = toSafeRupiahInt(order.dpAmount) || Math.round(totalPrice * 0.5);
  order.dpAmount = dpTarget;
  order.paidAmount = totalPaid;

  if (totalPrice > 0 && totalPaid >= totalPrice) {
    order.paymentStatus = 'LUNAS';
  } else if (dpTarget > 0 && totalPaid >= dpTarget) {
    order.paymentStatus = 'DP_50_PAID';
  } else if (totalPaid > 0) {
    order.paymentStatus = 'DP_PAID';
  } else {
    order.paymentStatus = 'UNPAID';
  }

  // Advance from MENUNGGU_DP if DP target met via ledger entry
  if (totalPaid > 0 && totalPaid >= dpTarget && order.kanbanStage === 'MENUNGGU_DP' && !order.cancelled && !order.returned) {
    const now = getNowTimestampStr();
    if (!order.historyLogs) order.historyLogs = [];
    order.kanbanStage = order.serviceMode === 'DESIGN_ONLY' ? 'QC' : 'DESIGN';
    order.historyLogs.unshift({
      timestamp: now,
      stage: order.kanbanStage,
      note: `Pembayaran DP terverifikasi via Catatan Keuangan (${formatRupiah(totalPaid)}). Pesanan otomatis masuk antrean produksi.`,
      author: 'Finance ERP'
    });
  }

  return order;
}

function recalculateOrderHppFromExpenses(db, orderId) {
  if (!orderId) return null;
  const order = (db.orders || []).find(o => o.orderId === orderId || o.tracking_code === orderId);
  if (!order) return null;

  if (order.baseHpp === undefined) {
    order.baseHpp = toSafeRupiahInt(order.hppTotal);
  }
  const linkedExpenses = (db.financeLedger || [])
    .filter(t => t.orderId === order.orderId && t.txType === 'EXPENSE')
    .reduce((sum, t) => sum + toSafeRupiahInt(t.amount), 0);

  order.hppTotal = toSafeRupiahInt(order.baseHpp) + linkedExpenses;
  return order;
}

function addFinanceTransaction(payload) {
  const db = getDB();
  if (!payload || typeof payload !== 'object') {
    return { success: false, reason: 'Data transaksi tidak valid.' };
  }

  if (!['INCOME', 'EXPENSE', 'REFUND'].includes(payload.txType)) {
    return { success: false, reason: 'Tipe transaksi tidak valid (harus INCOME, EXPENSE, atau REFUND).' };
  }
  const txType = payload.txType;

  const rawNumAmount = Number(payload.amount);
  if (!Number.isFinite(rawNumAmount) || rawNumAmount <= 0 || rawNumAmount > 2000000000) {
    return { success: false, reason: 'Nominal transaksi harus berupa angka valid lebih dari Rp 0.' };
  }
  const amount = toSafeRupiahInt(rawNumAmount);
  if (amount <= 0) {
    return { success: false, reason: 'Nominal transaksi harus lebih dari Rp 0.' };
  }

  const rawDate = String(payload.txDate || '').trim();
  const dateKey = extractDateKey(rawDate);
  if (!dateKey || !isValidCalendarDate(dateKey)) {
    return { success: false, reason: 'Tanggal transaksi tidak valid (gunakan format YYYY-MM-DD yang benar).' };
  }

  const description = String(payload.description || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 300);
  if (description.length < 2) {
    return { success: false, reason: 'Deskripsi atau keterangan transaksi wajib diisi (minimal 2 karakter).' };
  }

  const categories = db.financeCategories || INITIAL_FINANCE_CATEGORIES;
  const matchedCat = categories.find(c => c.categoryId === payload.categoryId);
  if (!matchedCat) {
    return { success: false, reason: 'Kategori transaksi wajib dipilih.' };
  }
  if (matchedCat.txType !== txType) {
    return { success: false, reason: `Kategori "${matchedCat.name}" tidak sesuai dengan tipe transaksi ${txType}.` };
  }

  const allowedAccounts = (Array.isArray(db.financeAccounts) && db.financeAccounts.length > 0)
    ? db.financeAccounts
    : INITIAL_FINANCE_ACCOUNTS;
  const account = String(payload.account || '').trim() || DEFAULT_FINANCE_ACCOUNT;
  if (!allowedAccounts.includes(account)) {
    return { success: false, reason: `Akun kas "${account}" tidak terdaftar pada sistem.` };
  }

  const orderId = String(payload.orderId || '').trim().toUpperCase() || null;
  if (orderId) {
    if (!/^DRZ-\d{4}-\d{3,}$/.test(orderId)) {
      return { success: false, reason: `Format kode pesanan '${orderId}' tidak valid (gunakan DRZ-YYYY-XXX).` };
    }
    if (!(db.orders || []).some(o => o.orderId === orderId)) {
      return { success: false, reason: `Kode order ${orderId} tidak ditemukan.` };
    }
  }

  const timeMatch = rawDate.match(/(\d{2}:\d{2})/);
  const txDate = timeMatch ? `${dateKey} ${timeMatch[1]}` : `${dateKey} ${getNowTimestampStr().split(' ')[1]}`;

  const tx = {
    txId: generateNextTxId(db),
    orderId,
    poId: payload.poId || null,
    txType,
    categoryId: matchedCat.categoryId,
    categoryName: matchedCat.name,
    account,
    amount,
    description,
    txDate,
    source: payload.source || 'MANUAL',
    idempotencyKey: payload.idempotencyKey || null
  };

  db.financeLedger.unshift(tx);

  if (orderId) {
    if (txType === 'INCOME') recalculateOrderPaymentFromLedger(db, orderId);
    if (txType === 'EXPENSE') recalculateOrderHppFromExpenses(db, orderId);
  }

  logActivity(db, 'TRANSAKSI_KEUANGAN_BARU', `Catatan kas ${tx.txId} (${txType} • ${matchedCat.name} • ${formatRupiah(amount)}) ditambahkan${orderId ? ' untuk ' + orderId : ''}.`, {
    orderId: orderId || null,
    detail: { txId: tx.txId, txType, nominal: amount, akun: account }
  });

  saveAndSyncDB(db, `Catatan keuangan ${tx.txId} (${formatRupiah(amount)}) berhasil ditambahkan.`);
  return { success: true, transaction: tx };
}

function updateFinanceTransaction(txId, updates) {
  const db = getDB();
  const tx = (db.financeLedger || []).find(t => t.txId === txId);
  if (!tx) return { success: false, reason: 'Catatan transaksi tidak ditemukan.' };
  if (!updates || typeof updates !== 'object') {
    return { success: false, reason: 'Data pembaruan transaksi tidak valid.' };
  }

  const prevOrderId = tx.orderId;
  const prevAmount = toSafeRupiahInt(tx.amount);
  const txType = updates.txType !== undefined ? updates.txType : tx.txType;
  if (!['INCOME', 'EXPENSE', 'REFUND'].includes(txType)) {
    return { success: false, reason: 'Tipe transaksi tidak valid (harus INCOME, EXPENSE, atau REFUND).' };
  }

  const rawNumAmount = Number(updates.amount);
  if (!Number.isFinite(rawNumAmount) || rawNumAmount <= 0 || rawNumAmount > 2000000000) {
    return { success: false, reason: 'Nominal transaksi harus berupa angka valid lebih dari Rp 0.' };
  }
  const amount = toSafeRupiahInt(rawNumAmount);
  if (amount <= 0) {
    return { success: false, reason: 'Nominal transaksi harus lebih dari Rp 0.' };
  }

  const rawDate = String(updates.txDate || '').trim();
  const dateKey = extractDateKey(rawDate);
  if (!dateKey || !isValidCalendarDate(dateKey)) {
    return { success: false, reason: 'Tanggal transaksi tidak valid (gunakan format YYYY-MM-DD yang benar).' };
  }

  const description = String(updates.description || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 300);
  if (description.length < 2) {
    return { success: false, reason: 'Deskripsi atau keterangan transaksi wajib diisi (minimal 2 karakter).' };
  }

  const categories = db.financeCategories || INITIAL_FINANCE_CATEGORIES;
  const matchedCat = categories.find(c => c.categoryId === updates.categoryId);
  if (!matchedCat) {
    return { success: false, reason: 'Kategori transaksi wajib dipilih.' };
  }
  if (matchedCat.txType !== txType) {
    return { success: false, reason: `Kategori "${matchedCat.name}" tidak sesuai dengan tipe transaksi ${txType}.` };
  }

  const allowedAccounts = (Array.isArray(db.financeAccounts) && db.financeAccounts.length > 0)
    ? db.financeAccounts
    : INITIAL_FINANCE_ACCOUNTS;
  const account = String(updates.account || '').trim() || tx.account || DEFAULT_FINANCE_ACCOUNT;
  if (!allowedAccounts.includes(account)) {
    return { success: false, reason: `Akun kas "${account}" tidak terdaftar pada sistem.` };
  }

  const orderId = String(updates.orderId || '').trim().toUpperCase() || null;
  if (orderId) {
    if (!/^DRZ-\d{4}-\d{3,}$/.test(orderId)) {
      return { success: false, reason: `Format kode pesanan '${orderId}' tidak valid (gunakan DRZ-YYYY-XXX).` };
    }
    if (!(db.orders || []).some(o => o.orderId === orderId)) {
      return { success: false, reason: `Kode order ${orderId} tidak ditemukan.` };
    }
  }

  const oldTime = String(tx.txDate || '').match(/(\d{2}:\d{2})/);
  const newTime = rawDate.match(/(\d{2}:\d{2})/);
  const timePart = newTime ? newTime[1] : (oldTime ? oldTime[1] : '00:00');

  tx.txType = txType;
  tx.amount = amount;
  tx.categoryId = matchedCat.categoryId;
  tx.categoryName = matchedCat.name;
  tx.account = account;
  tx.orderId = orderId;
  tx.description = description;
  tx.txDate = `${dateKey} ${timePart}`;

  if (prevOrderId) {
    recalculateOrderPaymentFromLedger(db, prevOrderId);
    recalculateOrderHppFromExpenses(db, prevOrderId);
  }
  if (orderId && orderId !== prevOrderId) {
    recalculateOrderPaymentFromLedger(db, orderId);
    recalculateOrderHppFromExpenses(db, orderId);
  }

  logActivity(db, 'UBAH_TRANSAKSI_KEUANGAN', `Catatan kas ${tx.txId} diperbarui (${formatRupiah(prevAmount)} → ${formatRupiah(amount)}, ${matchedCat.name}).`, {
    orderId: orderId || prevOrderId || null,
    detail: { txId: tx.txId, sebelum: prevAmount, sesudah: amount }
  });

  saveAndSyncDB(db, `Catatan keuangan ${tx.txId} berhasil diperbarui.`);
  return { success: true, transaction: tx };
}

function deleteFinanceTransaction(txId) {
  const db = getDB();
  const idx = (db.financeLedger || []).findIndex(t => t.txId === txId);
  if (idx === -1) return { success: false, reason: 'Catatan transaksi tidak ditemukan.' };

  const [removed] = db.financeLedger.splice(idx, 1);

  if (removed && removed.orderId) {
    if (removed.txType === 'INCOME') recalculateOrderPaymentFromLedger(db, removed.orderId);
    if (removed.txType === 'EXPENSE') recalculateOrderHppFromExpenses(db, removed.orderId);
  }

  logActivity(db, 'HAPUS_TRANSAKSI_KEUANGAN', `Catatan kas ${removed.txId} (${removed.txType} • ${formatRupiah(removed.amount)}) dihapus.`, {
    orderId: removed.orderId || null,
    detail: { txId: removed.txId, nominal: toSafeRupiahInt(removed.amount) }
  });

  saveAndSyncDB(db, `Catatan keuangan ${removed.txId} berhasil dihapus.`);
  return { success: true, removed };
}

function addFinanceCategory(catData) {
  const db = getDB();
  const name = String(catData && catData.name ? catData.name : '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 80);
  if (!catData || !['INCOME', 'EXPENSE', 'REFUND'].includes(catData.txType)) {
    return { success: false, reason: 'Tipe aliran kategori tidak valid.' };
  }
  const txType = catData.txType;
  if (name.length < 2) return { success: false, reason: 'Nama kategori wajib diisi (minimal 2 karakter).' };

  const duplicate = (db.financeCategories || []).some(c => c.name.toLowerCase() === name.toLowerCase() && c.txType === txType);
  if (duplicate) return { success: false, reason: `Kategori "${name}" sudah ada untuk tipe ini.` };

  const prefix = txType === 'INCOME' ? 'CAT-INC' : (txType === 'REFUND' ? 'CAT-REF' : 'CAT-EXP');
  const slug = name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 14) || 'CUSTOM';
  const categoryId = `${prefix}-${slug}-${String((db.financeCategories || []).length + 1)}`;

  const newCat = { categoryId, name, txType, isDefault: false };
  db.financeCategories.push(newCat);
  logActivity(db, 'TAMBAH_KATEGORI_KEUANGAN', `Kategori keuangan baru "${name}" (${txType}) ditambahkan.`, {
    detail: { categoryId, txType }
  });
  saveAndSyncDB(db, `Kategori "${name}" berhasil ditambahkan.`);
  return { success: true, category: newCat };
}

function deleteFinanceCategory(categoryId) {
  const db = getDB();
  const cat = (db.financeCategories || []).find(c => c.categoryId === categoryId);
  if (!cat) return { success: false, reason: 'Kategori tidak ditemukan.' };
  if (cat.isDefault) return { success: false, reason: 'Kategori bawaan sistem tidak dapat dihapus.' };

  const isUsed = (db.financeLedger || []).some(t => t.categoryId === categoryId);
  if (isUsed) {
    return { success: false, reason: `Kategori "${cat.name}" masih digunakan oleh catatan transaksi.` };
  }

  db.financeCategories = db.financeCategories.filter(c => c.categoryId !== categoryId);
  logActivity(db, 'HAPUS_KATEGORI_KEUANGAN', `Kategori keuangan kustom "${cat.name}" (${cat.txType}) dihapus.`, {
    detail: { categoryId }
  });
  saveAndSyncDB(db, `Kategori "${cat.name}" berhasil dihapus.`);
  return { success: true };
}

function matchDateInPeriod(dateStr, filters) {
  const period = (filters && filters.period) || 'ALL';
  if (period === 'ALL') return true;
  const dateKey = extractDateKey(dateStr);
  if (!dateKey) return false;

  const today = getTodayDateStr();
  if (period === 'TODAY') return dateKey === today;
  if (period === 'MONTH') return dateKey.slice(0, 7) === today.slice(0, 7);
  if (period === '7D') {
    const now = new Date(`${today}T00:00:00`);
    const past = new Date(now.getTime() - 6 * 86400000);
    const pastKey = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-${String(past.getDate()).padStart(2, '0')}`;
    return dateKey >= pastKey && dateKey <= today;
  }
  if (period === 'CUSTOM') {
    const from = filters.dateFrom ? extractDateKey(filters.dateFrom) : '';
    const to = filters.dateTo ? extractDateKey(filters.dateTo) : '';
    if (from && dateKey < from) return false;
    if (to && dateKey > to) return false;
    return true;
  }
  return true;
}

// Single Source of Truth: Dipakai oleh KPI Dashboard, Ringkasan Keuangan, Tabel Kas, Piutang, HPP, & Laporan Laba-Rugi
function getFinanceReport(filters = {}, providedDb = null) {
  const db = providedDb || getDB();
  const ledger = Array.isArray(db.financeLedger) ? db.financeLedger : [];
  const orders = Array.isArray(db.orders) ? db.orders : [];
  const customers = Array.isArray(db.customers) ? db.customers : [];
  const categories = Array.isArray(db.financeCategories) && db.financeCategories.length > 0 ? db.financeCategories : INITIAL_FINANCE_CATEGORIES;
  const accounts = Array.isArray(db.financeAccounts) && db.financeAccounts.length > 0 ? db.financeAccounts : INITIAL_FINANCE_ACCOUNTS;

  const orderFilter = (filters.orderId && filters.orderId !== 'ALL') ? String(filters.orderId).trim() : '';

  // 1. Period + Order scoped transactions (for summary, charts, accounts, P&L)
  const periodTransactions = ledger
    .filter(tx => {
      if (!matchDateInPeriod(tx.txDate, filters)) return false;
      if (orderFilter && tx.orderId !== orderFilter) return false;
      return true;
    })
    .slice()
    .sort((a, b) => String(b.txDate || '').localeCompare(String(a.txDate || '')) || String(b.txId || '').localeCompare(String(a.txId || '')));

  // 2. Table scoped transactions (adds type, category, account, search)
  const searchLower = String(filters.search || '').trim().toLowerCase();
  const filteredTransactions = periodTransactions.filter(tx => {
    if (filters.txType && filters.txType !== 'ALL' && tx.txType !== filters.txType) return false;
    if (filters.categoryId && filters.categoryId !== 'ALL' && tx.categoryId !== filters.categoryId) return false;
    if (filters.account && filters.account !== 'ALL' && tx.account !== filters.account) return false;
    if (searchLower) {
      const hay = `${tx.txId || ''} ${tx.orderId || ''} ${tx.poId || ''} ${tx.categoryName || ''} ${tx.account || ''} ${tx.description || ''}`.toLowerCase();
      if (!hay.includes(searchLower)) return false;
    }
    return true;
  });

  // 3. Income & Expense Totals
  let dpIncome = 0;
  let fullIncome = 0;
  let otherIncome = 0;
  let totalIncome = 0;
  let totalExpenseOperational = 0;
  let totalRefund = 0;

  let expFabric = 0;
  let expPackaging = 0;
  let expMakloon = 0;
  let expShipping = 0;
  let expOperational = 0;

  const expenseMap = new Map();
  const categoryStatsMap = new Map();
  categories.forEach(c => {
    categoryStatsMap.set(c.categoryId, {
      categoryId: c.categoryId,
      name: c.name,
      txType: c.txType,
      isDefault: Boolean(c.isDefault),
      count: 0,
      totalAmount: 0
    });
  });

  const accountMap = new Map();
  accounts.forEach(acc => {
    accountMap.set(acc, { account: acc, income: 0, expense: 0, balance: 0, txCount: 0 });
  });

  periodTransactions.forEach(tx => {
    const amt = toSafeRupiahInt(tx.amount);
    const catId = tx.categoryId || (tx.txType === 'INCOME' ? 'CAT-INC-OTHER' : (tx.txType === 'REFUND' ? 'CAT-REF-ORDER' : 'CAT-EXP-OP'));
    const catName = tx.categoryName || 'Lainnya';
    const accName = tx.account || DEFAULT_FINANCE_ACCOUNT;

    if (!categoryStatsMap.has(catId)) {
      categoryStatsMap.set(catId, { categoryId: catId, name: catName, txType: tx.txType, isDefault: false, count: 0, totalAmount: 0 });
    }
    const catStat = categoryStatsMap.get(catId);
    catStat.count += 1;
    catStat.totalAmount += amt;

    if (!accountMap.has(accName)) {
      accountMap.set(accName, { account: accName, income: 0, expense: 0, balance: 0, txCount: 0 });
    }
    const accStat = accountMap.get(accName);
    accStat.txCount += 1;

    if (tx.txType === 'INCOME') {
      totalIncome += amt;
      accStat.income += amt;
      accStat.balance += amt;
      if (catId === 'CAT-INC-DP') dpIncome += amt;
      else if (catId === 'CAT-INC-FULL') fullIncome += amt;
      else otherIncome += amt;
    } else if (tx.txType === 'REFUND') {
      totalRefund += amt;
      accStat.expense += amt;
      accStat.balance -= amt;
    } else {
      totalExpenseOperational += amt;
      accStat.expense += amt;
      accStat.balance -= amt;

      if (!expenseMap.has(catId)) {
        expenseMap.set(catId, { categoryId: catId, name: catName, amount: 0, count: 0 });
      }
      const eItem = expenseMap.get(catId);
      eItem.amount += amt;
      eItem.count += 1;

      if (catId === 'CAT-EXP-FABRIC') expFabric += amt;
      else if (catId === 'CAT-EXP-PACK') expPackaging += amt;
      else if (catId === 'CAT-EXP-MAKLOON') expMakloon += amt;
      else if (catId === 'CAT-EXP-SHIP') expShipping += amt;
      else expOperational += amt;
    }
  });

  const totalExpense = totalExpenseOperational + totalRefund;
  const netCash = totalIncome - totalExpense;

  const expenseBreakdown = Array.from(expenseMap.values())
    .sort((a, b) => b.amount - a.amount)
    .map(item => ({
      ...item,
      pctOfExpense: totalExpenseOperational > 0 ? Math.round((item.amount / totalExpenseOperational) * 100) : 0
    }));

  // 4. Scoped Orders (Receivables & HPP)
  const scopedOrders = orders.filter(o => {
    if (orderFilter && o.orderId !== orderFilter) return false;
    if (filters.period && filters.period !== 'ALL' && !matchDateInPeriod(o.createdAt, filters)) return false;
    return true;
  });

  let totalOrderBill = 0;
  let totalOrderPaid = 0;
  let totalReceivable = 0;
  let totalHpp = 0;
  let unverifiedDpOrdersCount = 0;
  let receivableOrdersCount = 0;

  const orderRows = scopedOrders.map(o => {
    const cust = customers.find(c => c.customerId === o.customerId) || {};
    const isClosed = o.kanbanStage === 'CANCELLED' || o.kanbanStage === 'RETURNED' || Boolean(o.cancelled) || Boolean(o.returned);
    const totalPrice = toSafeRupiahInt(o.totalPrice);
    const dpTarget = toSafeRupiahInt(o.dpAmount) || Math.round(totalPrice * 0.5);
    const paidAmount = toSafeRupiahInt(o.paidAmount);
    const remaining = isClosed ? 0 : Math.max(0, totalPrice - paidAmount);
    const hppTotal = o.hppTotal !== undefined ? toSafeRupiahInt(o.hppTotal) : Math.round(totalPrice * 0.65);
    const directExpenses = ledger
      .filter(t => t.orderId === o.orderId && t.txType === 'EXPENSE')
      .reduce((s, t) => s + toSafeRupiahInt(t.amount), 0);
    const estProfit = totalPrice - hppTotal;
    const marginPct = totalPrice > 0 ? Math.round((estProfit / totalPrice) * 100) : 0;
    const isLunas = o.paymentStatus === 'LUNAS' || (totalPrice > 0 && paidAmount >= totalPrice);
    const needsDpVerify = !isClosed && !isLunas && paidAmount < dpTarget;

    if (!isClosed) {
      totalOrderBill += totalPrice;
      totalOrderPaid += paidAmount;
      totalReceivable += remaining;
      totalHpp += hppTotal;
      if (needsDpVerify) unverifiedDpOrdersCount += 1;
      if (remaining > 0) receivableOrdersCount += 1;
    }

    return {
      orderId: o.orderId,
      createdAt: o.createdAt || '-',
      customerId: o.customerId,
      customerName: cust.name || 'Klien',
      customerOrg: cust.organization || 'Umum',
      serviceName: o.serviceName || o.serviceId,
      qty: toSafeRupiahInt(o.qty),
      totalPrice,
      dpTarget,
      paidAmount,
      remaining,
      hppTotal,
      directExpenses,
      estProfit,
      marginPct,
      paymentStatus: o.paymentStatus || 'UNPAID',
      hasPaymentProof: Boolean(o.paymentProof && isSafePaymentProofDataUrl(o.paymentProof.dataUrl)),
      kanbanStage: o.kanbanStage || 'MENUNGGU_DP',
      isClosed,
      isLunas,
      needsDpVerify
    };
  });

  const estimatedProjectProfit = totalOrderBill - totalHpp;
  const cashMarginPct = totalIncome > 0 ? Math.round((netCash / totalIncome) * 100) : 0;
  const projectMarginPct = totalOrderBill > 0 ? Math.round((estimatedProjectProfit / totalOrderBill) * 100) : 0;

  return {
    summary: {
      totalIncome,
      dpIncome,
      fullIncome,
      otherIncome,
      totalExpenseOperational,
      totalRefund,
      totalExpense,
      netCash,
      totalOrderBill,
      totalOrderPaid,
      totalReceivable,
      totalHpp,
      estimatedProjectProfit,
      cashMarginPct,
      projectMarginPct,
      unverifiedDpOrdersCount,
      receivableOrdersCount
    },
    plBreakdown: {
      income: {
        dp50: dpIncome,
        pelunasan: fullIncome,
        other: otherIncome,
        total: totalIncome
      },
      expense: {
        fabric: expFabric,
        packaging: expPackaging,
        makloon: expMakloon,
        shipping: expShipping,
        operationalAndPo: expOperational,
        refund: totalRefund,
        total: totalExpense
      },
      summary: {
        grossProfitOrNetCash: netCash,
        receivable: totalReceivable,
        totalOrderBill,
        totalOrderPaid,
        cashMarginPct,
        projectMarginPct
      }
    },
    expenseBreakdown,
    accountSummary: Array.from(accountMap.values()),
    categoryStats: Array.from(categoryStatsMap.values()),
    orderRows,
    periodTransactions,
    filteredTransactions
  };
}

// Single Source of Truth untuk Line Chart Perbandingan Bisnis di Dashboard Admin
function getBusinessComparisonSeries(filters = {}, providedDb = null) {
  const db = providedDb || getDB();
  const period = (filters && filters.period) || 'ALL';
  const report = getFinanceReport({ period, orderId: 'ALL' }, db);

  const dateMap = new Map();
  const ensureBucket = (dateKey) => {
    if (!dateMap.has(dateKey)) {
      dateMap.set(dateKey, {
        dateKey,
        shortLabel: formatTanggalID(dateKey).replace(/\s+\d{4}$/, ''),
        fullLabel: formatTanggalID(dateKey),
        income: 0,
        expense: 0,
        netCash: 0,
        orderValue: 0,
        hppTotal: 0,
        receivable: 0,
        txCount: 0,
        orderCount: 0
      });
    }
    return dateMap.get(dateKey);
  };

  (report.periodTransactions || []).forEach((tx) => {
    const key = extractDateKey(tx.txDate);
    if (!key) return;
    const bucket = ensureBucket(key);
    const amt = toSafeRupiahInt(tx.amount);
    bucket.txCount += 1;
    if (tx.txType === 'INCOME') {
      bucket.income += amt;
    } else {
      bucket.expense += amt;
    }
  });

  (report.orderRows || []).forEach((ord) => {
    if (ord.isClosed) return;
    const key = extractDateKey(ord.createdAt);
    if (!key) return;
    const bucket = ensureBucket(key);
    bucket.orderCount += 1;
    bucket.orderValue += toSafeRupiahInt(ord.totalPrice);
    bucket.hppTotal += toSafeRupiahInt(ord.hppTotal);
    bucket.receivable += toSafeRupiahInt(ord.remaining);
  });

  const hasAnyData = dateMap.size > 0;
  if (period === '7D' && hasAnyData) {
    const today = getTodayDateStr();
    const todayDate = new Date(`${today}T00:00:00`);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayDate.getTime() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      ensureBucket(key);
    }
  }

  const points = Array.from(dateMap.values())
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((pt) => ({
      ...pt,
      netCash: pt.income - pt.expense
    }));

  return {
    period,
    summary: report.summary,
    points
  };
}

// Global Export to Window
window.DrizzleApp = {
  // Core DB & D1 Sync
  getDB,
  saveDB,
  saveAndSyncDB,
  syncFromRemote,
  submitPublicOrderToRemote,
  flushRemoteSync,
  resetRemoteAndLocal,
  isAdminContext,
  logActivity,
  showToast,
  resetDB,
  resetTransactionData,
  backupDatabaseJSON,
  purgeLegacyCaches,
  schemaVersion: CURRENT_SCHEMA_VERSION,

  // Formatting & Helpers
  formatRupiah,
  toSafeRupiahInt,
  formatTanggalID,
  extractDateKey,
  isValidCalendarDate,
  getTodayDateStr,
  escapeHTML,
  cleanPhoneNumber,
  isValidPhoneNumber,
  maskPhone,
  maskEmail,
  maskAddress,

  // CRM
  registerOrUpdateCustomer,
  searchOrdersOrCustomer,

  // ERP Pricing & ID Generation
  calculateTieredPrice,
  generateNextOrderId,
  generateNextPOId,
  generateNextTxId,

  // ERP Kanban
  moveKanbanStage,
  getNextStage,
  getPrevStage,
  getStageLabel,
  KANBAN_STAGES_CONFIG,

  // SCM MRP & PO
  deductOrderMaterials,
  createPurchaseOrder,
  receivePurchaseOrder,
  createAutoPO,

  // ERP Payment & Catatan Keuangan (Single Source of Truth)
  recordPayment,
  updatePaymentStatus, // legacy alias
  addFinanceTransaction,
  updateFinanceTransaction,
  deleteFinanceTransaction,
  addFinanceCategory,
  deleteFinanceCategory,
  getFinanceReport,
  getBusinessComparisonSeries,
  ensureFinanceConsistency,
  INITIAL_FINANCE_CATEGORIES,
  INITIAL_FINANCE_ACCOUNTS,
  DEFAULT_FINANCE_ACCOUNT,
  DANA_FINANCE_ACCOUNT,

  // ERP Shipping & Payment Proof
  updateShippingInfo,
  submitPaymentProof,
  isSafePaymentProofDataUrl,

  // ERP Order Lifecycle (Skenario 6)
  cancelOrder,
  returnOrder,

  // Helper aliases (read-only references)
  tenantConfig: DEFAULT_TENANT_CONFIG,
  services: INITIAL_SERVICES,
  materials: INITIAL_MATERIALS,
  contactWA: '+62 895-2295-1860',
  contactWALink: 'https://wa.me/6289522951860',
  contactEmail: 'drizzlethelabel@gmail.com',
  contactIG: '@drizzleproject'
};

// Backward-Compatibility Alias for DrizzleStore
window.DrizzleStore = window.DrizzleApp;

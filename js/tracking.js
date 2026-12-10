/**
 * DrizzleOS — Tracking Engine & 6-Stage Stepper
 * Relies on window.DrizzleApp (drizzle_sim_db_clean_v1)
 * Supports searching by: Order ID (DRZ-2026-XXX) or WhatsApp Number
 * WhatsApp Official: +62 895-2295-1860
 */

document.addEventListener('DOMContentLoaded', () => {
  const inputCode = document.getElementById('tracking-input');
  const searchForm = document.getElementById('tracking-search-form');
  const resultBox = document.getElementById('tracking-result-box');
  const notFoundBox = document.getElementById('tracking-not-found');
  const chipsContainer = document.getElementById('sample-chips');
  const multiOrdersNav = document.getElementById('multi-orders-nav');
  let currentTrackQuery = '';
  let currentActiveOrderId = '';
  let lookupSeq = 0;

  function getKanbanStages() {
    return [
      { key: 'MENUNGGU_DP', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.MENUNGGU_DP.name') : '1. Menunggu Konfirmasi', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.MENUNGGU_DP.desc') : 'Verifikasi pesanan & pembayaran DP via WA.' },
      { key: 'DESIGN', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.DESIGN.name') : '2. Desain & Brief', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.DESIGN.desc') : 'Mockup disetujui & approval desain.' },
      { key: 'PRINTING', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.PRINTING.name') : '3. Sablon & Bordir', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.PRINTING.desc') : 'Potong bahan & sablon/bordir presisi.' },
      { key: 'SEWING', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.SEWING.name') : '4. Jahit & Assembly', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.SEWING.desc') : 'Perakitan garmen & label woven Drizzle.' },
      { key: 'QC', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.QC.name') : '5. Quality Control', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.QC.desc') : 'Steam press & kemasan wajib 1:1.' },
      { key: 'SHIPPED', label: window.DrizzleI18n ? window.DrizzleI18n.t('stage.SHIPPED.name') : '6. Siap Kirim / Selesai', desc: window.DrizzleI18n ? window.DrizzleI18n.t('stage.SHIPPED.desc') : 'Serah terima / kurir kargo ekspedisi.' }
    ];
  }

  // 1. Populate Sample Chips (Orders + WhatsApp Numbers)
  function renderSampleChips() {
    if (!chipsContainer || !window.DrizzleApp) return;
    const db = window.DrizzleApp.getDB();
    const orders = db.orders || [];
    const customers = db.customers || [];
    chipsContainer.innerHTML = '';

    if (orders.length === 0) {
      chipsContainer.innerHTML = '<span class="text-xs text-muted">Belum ada pesanan aktif. <a href="order.html" class="text-brand font-bold hover:underline">Buat Pesanan Pertama &rarr;</a></span>';
      return;
    }

    // Sample Order Chips
    orders.slice(0, 4).forEach(o => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2.5 py-1 rounded-lg bg-card hover:bg-canvas text-xs font-mono font-bold text-dark border border-borderCard transition shadow-sm';
      btn.textContent = o.orderId;
      btn.title = `Lacak Order ${o.orderId}`;
      btn.addEventListener('click', () => {
        if (inputCode) inputCode.value = o.orderId;
        lookupTracking(o.orderId);
      });
      chipsContainer.appendChild(btn);
    });

    // Sample WhatsApp Chips
    const esc = (s) => (window.DrizzleApp && window.DrizzleApp.escapeHTML) ? window.DrizzleApp.escapeHTML(s) : String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const phoneChips = customers.filter(c => c.whatsapp).slice(0, 2);
    phoneChips.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2.5 py-1 rounded-lg bg-brandLight text-brand hover:bg-brand hover:text-white text-xs font-mono font-bold border border-brand/30 transition shadow-sm flex items-center gap-1';
      btn.innerHTML = `<span>WA: ${esc(c.whatsapp)}</span>`;
      btn.title = `Lacak via WhatsApp (${c.name})`;
      btn.addEventListener('click', () => {
        if (inputCode) inputCode.value = c.whatsapp;
        lookupTracking(c.whatsapp);
      });
      chipsContainer.appendChild(btn);
    });
  }

  renderSampleChips();

  // 2. Form Submit
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = inputCode ? inputCode.value.trim() : '';
      lookupTracking(code);
    });
  }

  // 3. Check Query URL
  const urlParams = new URLSearchParams(window.location.search);
  const paramCode = urlParams.get('code') || urlParams.get('orderId') || urlParams.get('wa') || urlParams.get('phone');
  if (paramCode && inputCode) {
    inputCode.value = paramCode;
    lookupTracking(paramCode);
  }

  // Main Lookup Function (Order ID or WhatsApp Number — checks local cache + Cloudflare D1 API)
  function applyTrackingResult(result) {
    if (!result || !result.activeOrder) {
      if (resultBox) resultBox.classList.add('hidden');
      if (notFoundBox) notFoundBox.classList.remove('hidden');
      if (multiOrdersNav) multiOrdersNav.classList.add('hidden');
      return;
    }

    if (notFoundBox) notFoundBox.classList.add('hidden');
    if (resultBox) resultBox.classList.remove('hidden');

    const customer = result.customer || {};
    const allOrders = result.allOrders || [result.activeOrder];

    // Determine active order to display (preserve selection in multi-order view)
    let displayOrder = result.activeOrder;
    if (currentActiveOrderId) {
      const match = allOrders.find(o => o.orderId === currentActiveOrderId);
      if (match) displayOrder = match;
    }
    currentActiveOrderId = displayOrder.orderId;

    // Render Multi-Orders Navigation if client has more than 1 order
    renderMultiOrdersNav(allOrders, displayOrder.orderId, customer);

    // Render the active order details
    renderOrderView(displayOrder, customer);
  }

  function lookupTracking(rawQuery, skipRemoteFetch = false) {
    const query = (rawQuery || '').trim();
    currentTrackQuery = query;
    if (!query || !window.DrizzleApp) return;

    const mySeq = ++lookupSeq;
    const localResult = window.DrizzleApp.searchOrdersOrCustomer ? window.DrizzleApp.searchOrdersOrCustomer(query) : null;

    if (localResult && localResult.activeOrder) {
      applyTrackingResult(localResult);
      if (!skipRemoteFetch && window.DrizzleApp.syncFromRemote) {
        window.DrizzleApp.syncFromRemote();
      }
      return;
    }

    // Fallback to Cloudflare D1 /api/tracking so fresh devices/tabs find remote orders immediately
    if (!skipRemoteFetch && typeof fetch === 'function') {
      fetch(`/api/tracking?q=${encodeURIComponent(query)}`, { cache: 'no-store' })
        .then(res => (res.ok ? res.json() : null))
        .then(json => {
          if (mySeq !== lookupSeq) return;
          if (json && json.ok && json.result && json.result.activeOrder) {
            applyTrackingResult(json.result);
            if (window.DrizzleApp.syncFromRemote) {
              window.DrizzleApp.syncFromRemote();
            }
          } else {
            applyTrackingResult(null);
          }
        })
        .catch(() => {
          if (mySeq !== lookupSeq) return;
          applyTrackingResult(null);
        });
    } else {
      applyTrackingResult(null);
    }
  }
  window.lookupTracking = lookupTracking;

  // Real-Time Reactive Sync Listener (Cross-tab and D1 remote updates)
  window.addEventListener('drizzle:sync', () => {
    renderSampleChips();
    if (currentTrackQuery) {
      lookupTracking(currentTrackQuery, true);
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'drizzle_sim_db_clean_v1') {
      renderSampleChips();
      if (currentTrackQuery) {
        lookupTracking(currentTrackQuery);
      }
    }
  });

  function renderMultiOrdersNav(orders, activeOrderId, customer) {
    if (!multiOrdersNav) return;
    if (!orders || orders.length <= 1) {
      multiOrdersNav.classList.add('hidden');
      multiOrdersNav.innerHTML = '';
      return;
    }

    const esc = (s) => (window.DrizzleApp && window.DrizzleApp.escapeHTML) ? window.DrizzleApp.escapeHTML(s) : String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    multiOrdersNav.classList.remove('hidden');
    multiOrdersNav.innerHTML = `
      <div class="p-3.5 bg-brandLight/70 border border-brand/20 rounded-xl space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-dark">Ditemukan ${orders.length} Pesanan untuk: <strong>${esc(customer.name || 'Pelanggan')}</strong> (${esc(customer.whatsapp || '-')})</span>
          <span class="text-[10px] font-mono font-bold text-brand uppercase bg-card px-2 py-0.5 rounded border border-brand/20">CRM WhatsApp Filter</span>
        </div>
        <div class="flex flex-wrap gap-2 pt-1" id="multi-orders-btn-list"></div>
      </div>
    `;

    const btnList = multiOrdersNav.querySelector('#multi-orders-btn-list');
    orders.forEach(ord => {
      const isSelected = ord.orderId === activeOrderId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isSelected 
        ? 'px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-brand text-white shadow-sm transition'
        : 'px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-card text-dark border border-borderCard hover:border-brand transition shadow-sm';
      btn.textContent = `${ord.orderId} (${ord.serviceName || ord.serviceId})`;
      btn.addEventListener('click', () => {
        currentActiveOrderId = ord.orderId;
        renderMultiOrdersNav(orders, ord.orderId, customer);
        renderOrderView(ord, customer);
      });
      btnList.appendChild(btn);
    });
  }

  function renderOrderView(order, customer) {
    currentActiveOrderId = order.orderId;
    // Fill Summary Cards
    const codeEl = document.getElementById('res-code');
    if (codeEl) codeEl.textContent = order.orderId;

    const custNameEl = document.getElementById('res-cust-name');
    if (custNameEl) custNameEl.textContent = customer.name || 'Klien Drizzle';

    const custOrgEl = document.getElementById('res-cust-org');
    if (custOrgEl) custOrgEl.textContent = customer.organization || 'Umum';

    const prodNameEl = document.getElementById('res-prod-name');
    if (prodNameEl) prodNameEl.textContent = order.serviceName || 'Custom Apparel';

    const totalPcsEl = document.getElementById('res-total-pcs');
    if (totalPcsEl) totalPcsEl.textContent = `${order.qty} Pcs`;

    const totalPriceEl = document.getElementById('res-total-price');
    if (totalPriceEl) totalPriceEl.textContent = window.DrizzleApp.formatRupiah(order.totalPrice);

    const isEN = window.DrizzleI18n && window.DrizzleI18n.getLang() === 'en';
    const createdAtEl = document.getElementById('res-created-at');
    if (createdAtEl) createdAtEl.textContent = (isEN ? 'Ordered: ' : 'Dipesan: ') + (order.createdAt || '-');

    // Payment Badge, Summary Strip & Production Sync
    const payBadge = document.getElementById('res-pay-badge');
    const payDescEl = document.getElementById('res-pay-status-desc');
    const stagePillEl = document.getElementById('res-stage-sync-pill');
    const payTotalEl = document.getElementById('res-pay-total');
    const payDpEl = document.getElementById('res-pay-dp50');
    const payPaidEl = document.getElementById('res-pay-paid');
    const payRemEl = document.getElementById('res-pay-remaining');

    const paidAmount = order.paidAmount || 0;
    const totalPrice = order.totalPrice || 0;
    const dpTarget = order.dpAmount || Math.round(totalPrice * 0.5);
    const remainingAmount = Math.max(0, totalPrice - paidAmount);
    const isClosed = order.kanbanStage === 'CANCELLED' || order.kanbanStage === 'RETURNED';
    const isLunas = order.paymentStatus === 'LUNAS' || paidAmount >= totalPrice;
    const isDp50Verified = !isLunas && (order.paymentStatus === 'DP_50_PAID' || paidAmount >= dpTarget);

    const stageObj = getKanbanStages().find(s => s.key === order.kanbanStage);
    const stageDisplayLabel = stageObj ? stageObj.label : (window.DrizzleApp && window.DrizzleApp.getStageLabel ? window.DrizzleApp.getStageLabel(order.kanbanStage) : order.kanbanStage);

    if (payTotalEl) payTotalEl.textContent = window.DrizzleApp.formatRupiah(totalPrice);
    if (payDpEl) payDpEl.textContent = window.DrizzleApp.formatRupiah(dpTarget);
    if (payPaidEl) payPaidEl.textContent = window.DrizzleApp.formatRupiah(paidAmount);
    if (payRemEl) payRemEl.textContent = isClosed ? window.DrizzleApp.formatRupiah(0) : window.DrizzleApp.formatRupiah(remainingAmount);

    if (stagePillEl) {
      stagePillEl.textContent = (isEN ? 'Stage: ' : 'Tahap: ') + stageDisplayLabel;
    }

    if (payBadge) {
      if (order.kanbanStage === 'CANCELLED') {
        payBadge.textContent = isEN ? '⛔ Order Cancelled' : '⛔ Pesanan Dibatalkan';
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200';
      } else if (order.kanbanStage === 'RETURNED') {
        payBadge.textContent = isEN ? '🔄 Order Returned' : '🔄 Pesanan Diretur';
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
      } else if (isLunas) {
        payBadge.textContent = isEN ? '✓ Fully Paid Verified (100%)' : '✓ Lunas Terverifikasi (100%)';
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
      } else if (isDp50Verified) {
        payBadge.textContent = isEN ? '✓ 50% DP Verified' : '✓ DP 50% Terverifikasi';
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200';
      } else if (paidAmount > 0) {
        payBadge.textContent = isEN
          ? `Partial DP Paid (${window.DrizzleApp.formatRupiah(paidAmount)})`
          : `DP Parsial Diterima (${window.DrizzleApp.formatRupiah(paidAmount)})`;
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200';
      } else {
        payBadge.textContent = isEN ? '⏳ Awaiting 50% DP Confirmation' : '⏳ Menunggu Konfirmasi DP 50%';
        payBadge.className = 'text-xs font-bold font-mono px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300';
      }
    }

    if (payDescEl) {
      if (isClosed) {
        payDescEl.textContent = isEN
          ? 'This order is closed (cancelled/returned). Please contact Admin WhatsApp for refund or replacement details.'
          : 'Pesanan ini telah ditutup (dibatalkan/diretur). Hubungi Admin WhatsApp jika ada pertanyaan pengembalian dana atau penggantian.';
      } else if (isLunas) {
        payDescEl.textContent = isEN
          ? `Full payment of ${window.DrizzleApp.formatRupiah(paidAmount || totalPrice)} has been verified. Current production stage: ${stageDisplayLabel}.`
          : `Pembayaran lunas sebesar ${window.DrizzleApp.formatRupiah(paidAmount || totalPrice)} telah terverifikasi. Pesanan saat ini berada di tahap: ${stageDisplayLabel}.`;
      } else if (isDp50Verified) {
        payDescEl.textContent = isEN
          ? `Your 50% DP (${window.DrizzleApp.formatRupiah(paidAmount)}) is verified and production is active at stage "${stageDisplayLabel}". Remaining balance of ${window.DrizzleApp.formatRupiah(remainingAmount)} is due prior to shipping.`
          : `DP 50% sebesar ${window.DrizzleApp.formatRupiah(paidAmount)} telah terverifikasi oleh Admin. Pesanan aktif diproses di tahap "${stageDisplayLabel}". Sisa pelunasan ${window.DrizzleApp.formatRupiah(remainingAmount)} diselesaikan sebelum pengiriman.`;
      } else if (paidAmount > 0) {
        payDescEl.textContent = isEN
          ? `Partial payment of ${window.DrizzleApp.formatRupiah(paidAmount)} received. Current stage: ${stageDisplayLabel}. Remaining balance: ${window.DrizzleApp.formatRupiah(remainingAmount)}.`
          : `Pembayaran awal sebesar ${window.DrizzleApp.formatRupiah(paidAmount)} telah tercatat. Tahap saat ini: ${stageDisplayLabel}. Sisa tagihan: ${window.DrizzleApp.formatRupiah(remainingAmount)}.`;
      } else {
        payDescEl.textContent = isEN
          ? `Order is awaiting 50% DP confirmation (${window.DrizzleApp.formatRupiah(dpTarget)}). Design & production will begin right after Admin verifies your DP via WhatsApp.`
          : `Pesanan berada pada tahap Menunggu Konfirmasi DP 50% (${window.DrizzleApp.formatRupiah(dpTarget)}). Pengerjaan desain & produksi dimulai setelah DP terverifikasi oleh Admin via WhatsApp.`;
      }
    }

    // Payment Info Banner (show if not fully paid and not cancelled/returned)
    const payInfo = document.getElementById('res-payment-info');
    if (payInfo) {
      if (!isClosed && !isLunas) {
        payInfo.classList.remove('hidden');
      } else {
        payInfo.classList.add('hidden');
      }
    }

    // Cancelled / Returned Alert Badge
    const cancelAlert = document.getElementById('res-cancel-alert');
    const cancelTitle = document.getElementById('res-cancel-title');
    const cancelReason = document.getElementById('res-cancel-reason');
    if (cancelAlert) {
      if (order.kanbanStage === 'CANCELLED') {
        cancelAlert.classList.remove('hidden');
        cancelAlert.className = 'py-2.5 px-4 rounded-xl text-xs font-mono flex items-start gap-3 bg-rose-50 border border-rose-200 text-rose-800';
        if (cancelTitle) cancelTitle.textContent = '⛔ Pesanan Ini Telah Dibatalkan';
        if (cancelReason) cancelReason.textContent = `Alasan: ${order.cancelReason || 'Dibatalkan oleh Admin'}`;
      } else if (order.kanbanStage === 'RETURNED') {
        cancelAlert.classList.remove('hidden');
        cancelAlert.className = 'py-2.5 px-4 rounded-xl text-xs font-mono flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800';
        if (cancelTitle) cancelTitle.textContent = '🔄 Pesanan Ini Telah Diretur';
        if (cancelReason) cancelReason.textContent = `Alasan: ${order.returnReason || 'Diretur oleh Klien'}${order.returnRefundAmount ? ' (Refund: ' + window.DrizzleApp.formatRupiah(order.returnRefundAmount) + ')' : ''}`;
      } else {
        cancelAlert.classList.add('hidden');
      }
    }

    // Breakdown Ukuran
    const bdBox = document.getElementById('res-breakdown-box');
    if (bdBox) {
      if (order.sizeBreakdown) {
        bdBox.classList.remove('hidden');
        const sEl = document.getElementById('res-s'); if (sEl) sEl.textContent = order.sizeBreakdown.S || 0;
        const mEl = document.getElementById('res-m'); if (mEl) mEl.textContent = order.sizeBreakdown.M || 0;
        const lEl = document.getElementById('res-l'); if (lEl) lEl.textContent = order.sizeBreakdown.L || 0;
        const xlEl = document.getElementById('res-xl'); if (xlEl) xlEl.textContent = order.sizeBreakdown.XL || 0;
        const xxlEl = document.getElementById('res-xxl'); if (xxlEl) xxlEl.textContent = order.sizeBreakdown.XXL || 0;
      } else {
        bdBox.classList.add('hidden');
      }
    }

    // Specs
    const specsEl = document.getElementById('res-specs');
    if (specsEl) specsEl.textContent = order.briefUrl || '-';

    // Address
    const addrEl = document.getElementById('res-cust-address');
    if (addrEl) addrEl.textContent = customer.address || 'Studio Drizzle Solo (Pick-up)';

    // Shipping Box (Outbound SCM)
    const shipBox = document.getElementById('res-shipping-box');
    if (shipBox) {
      if (order.trackingResi || order.shippingCarrier) {
        shipBox.classList.remove('hidden');
        const carrierEl = document.getElementById('res-shipping-carrier');
        if (carrierEl) carrierEl.textContent = `${order.shippingCarrier || 'Ekspedisi Rekanan'} (${order.kanbanStage === 'SHIPPED' ? 'Terkirim' : 'Dalam Pengiriman'})`;
        const resiEl = document.getElementById('res-shipping-resi');
        if (resiEl) resiEl.textContent = order.trackingResi || 'Resi Segera Diupdate';
      } else {
        shipBox.classList.add('hidden');
      }
    }

    // Reorder Button
    const reorderBtn = document.getElementById('res-reorder-btn');
    if (reorderBtn) {
      reorderBtn.href = `order.html?reorder=${encodeURIComponent(order.orderId)}`;
    }

    // SCM Auto-PO Status Alert
    const poBadge = document.getElementById('res-po-status-badge');
    if (poBadge) {
      if (order.waitingPO) {
        poBadge.classList.remove('hidden');
        const textEl = document.getElementById('res-po-status-text');
        const shortageList = (order.poShortage || []).map(s => s.materialName).join(', ');
        if (textEl) {
          textEl.textContent = `Menunggu Pasokan Vendor (PO Diterbitkan SCM: ${shortageList || 'Bahan Baku & Kemasan 1:1'})`;
        }
      } else {
        poBadge.classList.add('hidden');
      }
    }

    // WhatsApp Contact Admin Button
    const waBtn = document.getElementById('res-wa-btn');
    if (waBtn) {
      const waMsg = encodeURIComponent(`Halo Admin Drizzle (+62 895-2295-1860),\nSaya ingin menanyakan pesanan dengan Kode Order: ${order.orderId} (${order.serviceName || order.serviceId}).\nMohon informasi update pengerjaan. Terima kasih!`);
      waBtn.href = `https://wa.me/6289522951860?text=${waMsg}`;
    }

    // Render 6-Stage Stepper
    renderStepper(order.kanbanStage, order.serviceMode);

    // Render History Logs Timeline
    renderHistoryTimeline(order.historyLogs || []);
  }

  function renderStepper(currentStageKey, serviceMode = 'PRODUCTION') {
    const container = document.getElementById('stepper-container');
    if (!container) return;
    container.innerHTML = '';

    const isCancelledOrReturned = currentStageKey === 'CANCELLED' || currentStageKey === 'RETURNED';

    const stageKeys = ['MENUNGGU_DP', 'DESIGN', 'PRINTING', 'SEWING', 'QC', 'SHIPPED'];
    const currentIdx = stageKeys.indexOf(currentStageKey);
    const activeIdx = currentIdx >= 0 ? currentIdx : 0;
    const isDesignOnly = serviceMode === 'DESIGN_ONLY';

    getKanbanStages().forEach((st, idx) => {
      const isBypassed = isDesignOnly && (st.key === 'PRINTING' || st.key === 'SEWING');
      let isDone = !isCancelledOrReturned && idx < activeIdx;
      let isActive = !isCancelledOrReturned && idx === activeIdx;

      if (isBypassed) {
        if (activeIdx > 1) {
          isDone = true;
          isActive = false;
        } else {
          isActive = false;
          isDone = false;
        }
      }

      const item = document.createElement('div');
      item.className = 'flex-1 text-center relative';

      let circleClass = '';
      let circleText = '';

      if (isCancelledOrReturned) {
        circleClass = 'bg-canvas text-muted border-dashed border-borderCard opacity-40';
        circleText = '—';
      } else if (isBypassed && !isDone) {
        circleClass = 'bg-canvas text-muted border-dashed border-borderCard opacity-60';
        circleText = '—';
      } else if (isDone) {
        circleClass = 'bg-emerald-500 text-white border-emerald-500';
        circleText = '✓';
      } else if (isActive) {
        circleClass = 'bg-brand text-white border-brand ring-4 ring-brand/25 animate-pulse';
        circleText = idx + 1;
      } else {
        circleClass = 'bg-card text-muted border-borderCard';
        circleText = idx + 1;
      }

      const labelDesc = isBypassed ? '<span class="text-amber-600 font-semibold">(Bypass Desain)</span>' : st.desc;

      item.innerHTML = `
        <div class="w-8 h-8 mx-auto rounded-full border-2 flex items-center justify-center font-bold text-xs font-mono shadow-sm transition-all ${circleClass}">
          ${circleText}
        </div>
        <div class="mt-2 text-[11px] font-bold ${isActive ? 'text-brand' : (isDone ? 'text-dark' : 'text-muted')}">
          ${st.label}
        </div>
        <p class="text-[10px] text-muted hidden sm:block mt-0.5">${labelDesc}</p>
      `;
      container.appendChild(item);
    });
  }

  function renderHistoryTimeline(logs) {
    const container = document.getElementById('timeline-logs-container');
    if (!container) return;
    container.innerHTML = '';

    if (!logs || logs.length === 0) {
      container.innerHTML = '<p class="text-xs text-muted">Belum ada catatan log progres.</p>';
      return;
    }

    const esc = (s) => (window.DrizzleApp && window.DrizzleApp.escapeHTML) ? window.DrizzleApp.escapeHTML(s) : String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    logs.forEach(log => {
      const item = document.createElement('div');
      item.className = 'relative flex items-start gap-3 pl-4 pb-4 border-l-2 border-borderCard last:pb-0';
      item.innerHTML = `
        <div class="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-brand"></div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-dark font-mono">[${esc(log.stage)}]</span>
            <span class="text-[10px] text-muted font-mono">${esc(log.timestamp)}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded bg-canvas text-muted">${esc(log.author || 'Sistem')}</span>
          </div>
          <p class="text-xs text-dark mt-1">${esc(log.note)}</p>
        </div>
      `;
      container.appendChild(item);
    });
  }

  // Listen for language changes to re-render dynamically
  window.addEventListener('drizzle:langChanged', () => {
    renderSampleChips();
    if (currentTrackQuery) {
      window.lookupTracking(currentTrackQuery);
    }
  });
});

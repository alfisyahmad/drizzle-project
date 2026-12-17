/**
 * DrizzleOS — Catatan Keuangan & Laporan Laba-Rugi Module
 * Terintegrasi penuh dengan window.DrizzleApp (Single Source of Truth)
 */

(function () {
  const esc = (s) => (window.DrizzleApp && window.DrizzleApp.escapeHTML)
    ? window.DrizzleApp.escapeHTML(s)
    : String(s === null || s === undefined ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

  const fmtRp = (n) => (window.DrizzleApp ? window.DrizzleApp.formatRupiah(n) : `Rp ${Math.round(Number(n) || 0)}`);
  const fmtDate = (d, withTime = false) => (window.DrizzleApp && window.DrizzleApp.formatTanggalID)
    ? window.DrizzleApp.formatTanggalID(d, withTime)
    : (d || '-');

  const state = {
    subTab: 'overview',
    period: 'ALL',
    dateFrom: '',
    dateTo: '',
    orderId: 'ALL',
    txType: 'ALL',
    categoryId: 'ALL',
    account: 'ALL',
    search: '',
    sortBy: 'DATE_DESC',
    page: 1,
    pageSize: 10,
    editingTxId: null,
    chartMetric: 'INCOME_EXPENSE',
    chartPeriod: 'ALL',
    chartActiveIdx: null,
    _lastChartPoints: []
  };

  function getPeriodLabel() {
    if (state.period === 'TODAY') return `Hari Ini (${fmtDate(window.DrizzleApp.getTodayDateStr())})`;
    if (state.period === '7D') return '7 Hari Terakhir';
    if (state.period === 'MONTH') return 'Bulan Ini';
    if (state.period === 'CUSTOM') {
      const from = state.dateFrom ? fmtDate(state.dateFrom) : 'Awal';
      const to = state.dateTo ? fmtDate(state.dateTo) : 'Sekarang';
      return `${from} s/d ${to}`;
    }
    return 'Semua Periode';
  }

  function getCurrentFilters() {
    return {
      period: state.period,
      dateFrom: state.dateFrom,
      dateTo: state.dateTo,
      orderId: state.orderId,
      txType: state.txType,
      categoryId: state.categoryId,
      account: state.account,
      search: state.search
    };
  }

  function sortTransactions(list) {
    const arr = list.slice();
    if (state.sortBy === 'DATE_ASC') {
      return arr.sort((a, b) => String(a.txDate || '').localeCompare(String(b.txDate || '')) || String(a.txId || '').localeCompare(String(b.txId || '')));
    }
    if (state.sortBy === 'AMOUNT_DESC') {
      return arr.sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    }
    if (state.sortBy === 'AMOUNT_ASC') {
      return arr.sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0));
    }
    return arr.sort((a, b) => String(b.txDate || '').localeCompare(String(a.txDate || '')) || String(b.txId || '').localeCompare(String(a.txId || '')));
  }

  function switchFinanceSubTab(subTab) {
    state.subTab = subTab;
    const tabs = ['overview', 'transactions', 'accounts', 'categories', 'report'];
    tabs.forEach((t) => {
      const panel = document.getElementById(`fin-panel-${t}`);
      const btn = document.getElementById(`fin-subbtn-${t}`);
      if (panel) panel.classList.toggle('hidden', t !== subTab);
      if (btn) {
        btn.className = t === subTab
          ? 'px-3.5 py-2 rounded-lg text-xs font-bold bg-brand text-white shadow-sm transition whitespace-nowrap'
          : 'px-3.5 py-2 rounded-lg text-xs font-semibold bg-canvas text-muted hover:text-dark border border-borderCard transition whitespace-nowrap';
      }
    });
    renderFinanceModule();
  }

  function populateOrderAndFilterSelects(db) {
    const orders = db.orders || [];
    const categories = db.financeCategories || window.DrizzleApp.INITIAL_FINANCE_CATEGORIES || [];
    const accounts = db.financeAccounts || window.DrizzleApp.INITIAL_FINANCE_ACCOUNTS || [];

    const orderSel = document.getElementById('fin-filter-order');
    if (orderSel) {
      const current = state.orderId;
      orderSel.innerHTML = '<option value="ALL">Semua Pesanan (Umum + Order)</option>';
      orders.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.orderId;
        opt.textContent = `${o.orderId} — ${o.serviceName || o.serviceId}`;
        orderSel.appendChild(opt);
      });
      orderSel.value = orders.some(o => o.orderId === current) ? current : 'ALL';
      state.orderId = orderSel.value;
    }

    const catFilterSel = document.getElementById('fin-tx-filter-category');
    if (catFilterSel) {
      const current = state.categoryId;
      catFilterSel.innerHTML = '<option value="ALL">Semua Kategori</option>';
      categories.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.categoryId;
        const typeLabel = c.txType === 'INCOME' ? 'Masuk' : (c.txType === 'REFUND' ? 'Refund' : 'Keluar');
        opt.textContent = `${c.name} (${typeLabel})`;
        catFilterSel.appendChild(opt);
      });
      catFilterSel.value = categories.some(c => c.categoryId === current) ? current : 'ALL';
      state.categoryId = catFilterSel.value;
    }

    const accFilterSel = document.getElementById('fin-tx-filter-account');
    if (accFilterSel) {
      const current = state.account;
      accFilterSel.innerHTML = '<option value="ALL">Semua Akun / Kas</option>';
      accounts.forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        accFilterSel.appendChild(opt);
      });
      accFilterSel.value = accounts.includes(current) ? current : 'ALL';
      state.account = accFilterSel.value;
    }

    // Also keep payment modal account selector synced
    const payAccSel = document.getElementById('payment-account-input');
    if (payAccSel) {
      const prev = payAccSel.value;
      payAccSel.innerHTML = '';
      accounts.forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        payAccSel.appendChild(opt);
      });
      payAccSel.value = accounts.includes(prev) ? prev : (accounts[0] || window.DrizzleApp.DEFAULT_FINANCE_ACCOUNT || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)');
    }
  }

  function renderOrderLinkBadge(orderId) {
    if (!orderId) return '<span class="text-muted text-[11px] font-mono">Umum / Non-Order</span>';
    return `<button type="button" data-fin-action="open-order-detail" data-order-id="${esc(orderId)}" class="font-mono font-bold text-brand hover:text-brandDark underline decoration-dotted underline-offset-2 text-[11px]" title="Lihat detail pesanan &amp; keuangan ${esc(orderId)}">${esc(orderId)}</button>`;
  }

  function renderTypeBadge(txType) {
    if (txType === 'INCOME') {
      return '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold border border-emerald-200 text-[10px]">KAS MASUK</span>';
    }
    if (txType === 'REFUND') {
      return '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-mono font-bold border border-amber-200 text-[10px]">REFUND</span>';
    }
    return '<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-mono font-bold border border-rose-200 text-[10px]">KAS KELUAR</span>';
  }

  function renderOverview(report) {
    const s = report.summary;
    const setEl = (id, text, cls = null) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      if (cls) el.className = cls;
    };

    setEl('fin-total-income', fmtRp(s.totalIncome));
    setEl('fin-total-expense', fmtRp(s.totalExpense));
    setEl('fin-total-receivable', fmtRp(s.totalReceivable));
    setEl(
      'fin-net-cash',
      fmtRp(s.netCash),
      `text-lg font-bold font-mono mt-1 tabular-nums ${s.netCash >= 0 ? 'text-emerald-700' : 'text-rose-600'}`
    );
    setEl(
      'fin-profit-margin',
      `${s.cashMarginPct >= 0 ? '+' : ''}${s.cashMarginPct}%`,
      `text-lg font-bold font-mono mt-1 tabular-nums ${s.cashMarginPct >= 0 ? 'text-brand' : 'text-rose-600'}`
    );
    setEl('fin-margin-sub', `Margin HPP Proyek: ${s.projectMarginPct}%`);

    // Visual Pemasukan vs Pengeluaran
    const vsBox = document.getElementById('fin-income-vs-expense-box');
    if (vsBox) {
      const totalFlow = s.totalIncome + s.totalExpense;
      const inPct = totalFlow > 0 ? Math.round((s.totalIncome / totalFlow) * 100) : 0;
      const outPct = totalFlow > 0 ? Math.max(0, 100 - inPct) : 0;

      vsBox.innerHTML = `
        <div class="space-y-3 text-xs">
          <div class="flex justify-between items-center font-mono text-[11px]">
            <span class="text-emerald-700 font-bold">Pemasukan (${inPct}%)</span>
            <span class="text-rose-700 font-bold">Pengeluaran (${outPct}%)</span>
          </div>
          <div class="w-full h-3.5 rounded-full bg-canvas border border-borderCard overflow-hidden flex">
            <div style="width: ${inPct}%" class="bg-emerald-500 h-full transition-all duration-300"></div>
            <div style="width: ${outPct}%" class="bg-rose-500 h-full transition-all duration-300"></div>
          </div>
          <div class="grid grid-cols-2 gap-2.5 pt-2">
            <div class="p-2.5 rounded-lg bg-canvas border border-borderCard">
              <span class="text-[10px] font-mono text-muted uppercase block">DP 50% Diterima</span>
              <strong class="font-mono text-emerald-700 text-xs">${fmtRp(s.dpIncome)}</strong>
            </div>
            <div class="p-2.5 rounded-lg bg-canvas border border-borderCard">
              <span class="text-[10px] font-mono text-muted uppercase block">Pelunasan &amp; Lainnya</span>
              <strong class="font-mono text-emerald-700 text-xs">${fmtRp(s.fullIncome + s.otherIncome)}</strong>
            </div>
            <div class="p-2.5 rounded-lg bg-canvas border border-borderCard">
              <span class="text-[10px] font-mono text-muted uppercase block">Beban Bahan, PO &amp; Ops</span>
              <strong class="font-mono text-rose-700 text-xs">${fmtRp(s.totalExpenseOperational)}</strong>
            </div>
            <div class="p-2.5 rounded-lg bg-canvas border border-borderCard">
              <span class="text-[10px] font-mono text-muted uppercase block">Refund Pembatalan / Retur</span>
              <strong class="font-mono text-amber-700 text-xs">${fmtRp(s.totalRefund)}</strong>
            </div>
          </div>
        </div>
      `;
    }

    // Komposisi Pengeluaran per Kategori
    const compBox = document.getElementById('fin-expense-composition-box');
    if (compBox) {
      if (report.expenseBreakdown.length === 0) {
        compBox.innerHTML = '<div class="py-8 text-center text-xs text-muted">Belum ada catatan pengeluaran pada periode &amp; filter terpilih.</div>';
      } else {
        compBox.innerHTML = report.expenseBreakdown.map((item) => `
          <div class="space-y-1">
            <div class="flex justify-between items-center text-xs gap-2">
              <span class="font-semibold text-dark truncate">${esc(item.name)} <span class="text-[10px] font-mono text-muted">(${item.count}x)</span></span>
              <span class="font-mono font-bold text-dark whitespace-nowrap">${fmtRp(item.amount)} <span class="text-[10px] text-muted">(${item.pctOfExpense}%)</span></span>
            </div>
            <div class="w-full h-2 rounded-full bg-canvas border border-borderCard overflow-hidden">
              <div style="width: ${Math.max(4, item.pctOfExpense)}%" class="h-full bg-brand rounded-full transition-all duration-300"></div>
            </div>
          </div>
        `).join('');
      }
    }

    // Daftar Transaksi Terbaru (Overview)
    const recentBody = document.getElementById('fin-recent-ledger-body');
    if (recentBody) {
      const recent = report.periodTransactions.slice(0, 6);
      if (recent.length === 0) {
        recentBody.innerHTML = '<tr><td colspan="6" class="px-4 py-6 text-center text-muted text-xs">Belum ada catatan keuangan pada periode ini. Klik <strong>+ Catat Transaksi</strong> untuk menambah catatan kas.</td></tr>';
      } else {
        recentBody.innerHTML = recent.map((tx) => {
          const isIncome = tx.txType === 'INCOME';
          return `
            <tr class="hover:bg-canvas/50 transition">
              <td class="px-4 py-2.5 font-mono text-[11px] text-muted whitespace-nowrap">${esc(fmtDate(tx.txDate, true))}</td>
              <td class="px-4 py-2.5">${renderTypeBadge(tx.txType)}</td>
              <td class="px-4 py-2.5 text-xs font-medium text-dark">${esc(tx.categoryName || '-')}</td>
              <td class="px-4 py-2.5">${tx.orderId ? renderOrderLinkBadge(tx.orderId) : `<span class="font-mono text-[11px] text-muted">${esc(tx.poId || 'Umum')}</span>`}</td>
              <td class="px-4 py-2.5 text-xs text-dark">${esc(tx.description || '-')}</td>
              <td class="px-4 py-2.5 text-right font-mono font-bold whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-rose-600'}">${isIncome ? '+' : '-'}${fmtRp(tx.amount)}</td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  function renderTransactionsTable(report) {
    const tbody = document.getElementById('ledger-table-body');
    if (!tbody) return;

    const sorted = sortTransactions(report.filteredTransactions);
    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;

    const startIdx = (state.page - 1) * state.pageSize;
    const pageItems = sorted.slice(startIdx, startIdx + state.pageSize);

    const countEl = document.getElementById('fin-tx-pagination-info');
    if (countEl) {
      countEl.textContent = totalItems === 0
        ? '0 transaksi ditemukan'
        : `Menampilkan ${startIdx + 1}–${Math.min(startIdx + state.pageSize, totalItems)} dari ${totalItems} catatan`;
    }

    const pageEl = document.getElementById('fin-tx-page-label');
    if (pageEl) pageEl.textContent = `Hal ${state.page} / ${totalPages}`;

    const prevBtn = document.getElementById('fin-tx-prev-btn');
    const nextBtn = document.getElementById('fin-tx-next-btn');
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= totalPages;

    if (pageItems.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="px-4 py-8 text-center text-muted text-xs">Tidak ada catatan transaksi yang sesuai dengan filter.</td></tr>';
      return;
    }

    tbody.innerHTML = pageItems.map((l) => {
      const isIncome = l.txType === 'INCOME';
      const refHtml = l.orderId
        ? renderOrderLinkBadge(l.orderId)
        : `<span class="font-mono text-[11px] text-muted">${esc(l.poId || '-')}</span>`;

      return `
        <tr class="hover:bg-canvas/50 transition">
          <td class="px-3.5 py-3 font-mono font-bold text-dark whitespace-nowrap">${esc(l.txId)}</td>
          <td class="px-3.5 py-3 font-mono text-muted text-[11px] whitespace-nowrap">${esc(fmtDate(l.txDate, true))}</td>
          <td class="px-3.5 py-3 whitespace-nowrap">${renderTypeBadge(l.txType)}</td>
          <td class="px-3.5 py-3 text-xs font-medium text-dark">${esc(l.categoryName || '-')}</td>
          <td class="px-3.5 py-3 text-[11px] font-mono text-muted whitespace-nowrap">${esc(l.account || window.DrizzleApp.DEFAULT_FINANCE_ACCOUNT || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)')}</td>
          <td class="px-3.5 py-3 whitespace-nowrap">${refHtml}</td>
          <td class="px-3.5 py-3 text-dark max-w-xs">${esc(l.description || l.note || '-')}</td>
          <td class="px-3.5 py-3 text-right font-mono font-bold whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-rose-600'}">
            ${isIncome ? '+' : '-'}${fmtRp(l.amount)}
          </td>
          <td class="px-3.5 py-3 text-right whitespace-nowrap">
            <button type="button" data-fin-action="edit-tx" data-tx-id="${esc(l.txId)}" class="px-2 py-1 rounded bg-canvas border border-borderCard hover:border-brand text-[10px] font-mono font-bold text-dark mr-1">Ubah</button>
            <button type="button" data-fin-action="delete-tx" data-tx-id="${esc(l.txId)}" class="px-2 py-1 rounded bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[10px] font-mono font-bold text-rose-700">Hapus</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAccountsReceivablesAndHpp(report) {
    // 1. Account Balances
    const accGrid = document.getElementById('fin-accounts-grid');
    if (accGrid) {
      accGrid.innerHTML = report.accountSummary.map((acc) => `
        <div class="bg-card border border-borderCard rounded-xl p-4 space-y-2 shadow-sm">
          <div class="flex items-center justify-between">
            <strong class="font-bold text-xs text-dark">${esc(acc.account)}</strong>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-canvas border border-borderCard text-muted">${acc.txCount} trx</span>
          </div>
          <div class="text-base font-extrabold font-mono ${acc.balance >= 0 ? 'text-dark' : 'text-rose-600'}">${fmtRp(acc.balance)}</div>
          <div class="flex justify-between text-[11px] font-mono pt-1 border-t border-borderCard">
            <span class="text-emerald-700">+${fmtRp(acc.income)}</span>
            <span class="text-rose-600">-${fmtRp(acc.expense)}</span>
          </div>
        </div>
      `).join('');
    }

    // 2. Order Payment & DP 50% Verification Table
    const payOrdersBody = document.getElementById('payment-orders-table-body');
    if (payOrdersBody) {
      if (report.orderRows.length === 0) {
        payOrdersBody.innerHTML = '<tr><td colspan="7" class="px-4 py-6 text-center text-muted text-xs">Belum ada pesanan terdaftar pada filter ini.</td></tr>';
      } else {
        payOrdersBody.innerHTML = report.orderRows.map((o) => {
          let badgeHtml = '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-300 font-mono font-bold text-[10px]">⚠ Belum Verifikasi DP 50%</span>';
          if (o.isClosed) {
            badgeHtml = `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold text-[10px]">${esc(o.kanbanStage)}</span>`;
          } else if (o.isLunas) {
            badgeHtml = '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">✓ Lunas Terverifikasi</span>';
          } else if (o.paidAmount >= o.dpTarget || o.paymentStatus === 'DP_50_PAID') {
            badgeHtml = '<span class="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono font-bold text-[10px]">✓ DP 50% Terverifikasi (Sisa Piutang)</span>';
          } else if (o.paidAmount > 0) {
            badgeHtml = '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-300 font-mono font-bold text-[10px]">⚠ DP Parsial (&lt; 50%)</span>';
          }

          let actionHtml = '<span class="text-muted text-[10px] font-mono">—</span>';
          if (!o.isClosed && !o.isLunas) {
            if (o.paidAmount === 0) {
              actionHtml = `
                <div class="inline-flex items-center gap-1">
                  <button type="button" data-fin-action="verify-dp" data-order-id="${esc(o.orderId)}" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-bold text-[10px] transition whitespace-nowrap">
                    ✓ Verifikasi DP 50%
                  </button>
                  <button type="button" data-fin-action="open-payment" data-order-id="${esc(o.orderId)}" class="px-2 py-1 rounded bg-canvas border border-borderCard hover:border-brand text-dark font-mono font-semibold text-[10px] transition whitespace-nowrap" title="Input Nominal Pembayaran">
                    💳
                  </button>
                </div>`;
            } else {
              actionHtml = `
                <button type="button" data-fin-action="open-payment" data-order-id="${esc(o.orderId)}" class="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white font-mono font-bold text-[10px] transition whitespace-nowrap">
                  💳 Catat Pelunasan
                </button>`;
            }
          } else if (o.isLunas) {
            actionHtml = '<span class="text-emerald-700 font-mono font-bold text-[10px]">✓ Selesai</span>';
          }

          const proofBadgeHtml = o.hasPaymentProof
            ? `<button type="button" data-fin-action="open-proof-preview" data-order-id="${esc(o.orderId)}" class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brandLight border border-brand/30 text-brand hover:bg-brand hover:text-white font-mono font-bold text-[10px] transition">📷 Bukti Transfer</button>`
            : '';

          return `
            <tr class="hover:bg-canvas/50 transition ${o.needsDpVerify ? 'bg-amber-50/30' : ''}">
              <td class="px-4 py-3">
                <div>${renderOrderLinkBadge(o.orderId)}</div>
                <span class="text-[10px] font-mono text-muted">${esc(o.kanbanStage)}</span>
              </td>
              <td class="px-4 py-3">
                <span class="font-bold text-dark block">${esc(o.customerName)}</span>
                <span class="text-[11px] text-muted">${esc(o.serviceName)} (${o.qty} pcs)</span>
              </td>
              <td class="px-4 py-3 font-mono font-bold text-dark">${fmtRp(o.totalPrice)}</td>
              <td class="px-4 py-3 font-mono font-bold text-brand">${fmtRp(o.dpTarget)}</td>
              <td class="px-4 py-3 font-mono text-[11px]">
                <span class="text-emerald-600 font-bold block">${fmtRp(o.paidAmount)}</span>
                <span class="${o.remaining > 0 ? 'text-amber-700 font-bold' : 'text-muted'} block">Sisa: ${fmtRp(o.remaining)}</span>
              </td>
              <td class="px-4 py-3">
                <div>${badgeHtml}</div>
                ${proofBadgeHtml}
              </td>
              <td class="px-4 py-3 text-right">${actionHtml}</td>
            </tr>
          `;
        }).join('');
      }
    }

    // 3. HPP & Margin Table
    const hppBody = document.getElementById('hpp-table-body');
    if (hppBody) {
      if (report.orderRows.length === 0) {
        hppBody.innerHTML = '<tr><td colspan="7" class="px-4 py-6 text-center text-muted text-xs">Belum ada proyek pesanan pada filter ini.</td></tr>';
      } else {
        hppBody.innerHTML = report.orderRows.map((o) => `
          <tr class="hover:bg-canvas/50 transition">
            <td class="px-4 py-3">${renderOrderLinkBadge(o.orderId)}</td>
            <td class="px-4 py-3">
              <span class="font-bold text-dark block">${esc(o.customerName)}</span>
              <span class="text-[11px] text-muted">${esc(o.serviceName)}</span>
            </td>
            <td class="px-4 py-3 text-center font-mono font-bold">${o.qty} pcs</td>
            <td class="px-4 py-3 font-mono font-bold text-dark">${fmtRp(o.totalPrice)}</td>
            <td class="px-4 py-3 font-mono text-rose-600">
              ${fmtRp(o.hppTotal)}
              ${o.directExpenses > 0 ? `<span class="block text-[10px] text-muted">(Incl. biaya tercatat: ${fmtRp(o.directExpenses)})</span>` : ''}
            </td>
            <td class="px-4 py-3 font-mono font-bold ${o.estProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${fmtRp(o.estProfit)}</td>
            <td class="px-4 py-3 text-center font-mono font-bold ${o.marginPct >= 30 ? 'text-emerald-600' : (o.marginPct >= 0 ? 'text-amber-600' : 'text-rose-600')}">${o.marginPct}%</td>
          </tr>
        `).join('');
      }
    }
  }

  function renderCategoriesPanel(report) {
    const body = document.getElementById('fin-categories-body');
    if (!body) return;
    body.innerHTML = report.categoryStats.map((c) => {
      const badge = c.txType === 'INCOME'
        ? '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">PEMASUKAN</span>'
        : (c.txType === 'REFUND'
            ? '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono font-bold text-[10px]">REFUND</span>'
            : '<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold text-[10px]">PENGELUARAN</span>');
      const action = c.isDefault
        ? '<span class="text-[10px] font-mono text-muted">Bawaan Sistem</span>'
        : `<button type="button" data-fin-action="remove-category" data-cat-id="${esc(c.categoryId)}" class="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[10px] font-mono font-bold">Hapus</button>`;
      return `
        <tr class="hover:bg-canvas/50 transition">
          <td class="px-4 py-2.5 font-bold text-dark text-xs">${esc(c.name)}</td>
          <td class="px-4 py-2.5">${badge}</td>
          <td class="px-4 py-2.5 text-center font-mono font-bold">${c.count}</td>
          <td class="px-4 py-2.5 text-right font-mono font-bold text-dark">${fmtRp(c.totalAmount)}</td>
          <td class="px-4 py-2.5 text-right">${action}</td>
        </tr>
      `;
    }).join('');
  }

  function renderPLReport(report, db) {
    const pl = report.plBreakdown;
    const s = report.summary;
    const periodEl = document.getElementById('fin-pl-period-label');
    if (periodEl) {
      const orderScope = state.orderId === 'ALL' ? 'Semua Pesanan' : `Order ${state.orderId}`;
      periodEl.textContent = `Periode: ${getPeriodLabel()} • Cakupan: ${orderScope} • Dicetak: ${fmtDate(window.DrizzleApp.getTodayDateStr())}`;
    }

    const setPl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setPl('pl-inc-dp', fmtRp(pl.income.dp50));
    setPl('pl-inc-full', fmtRp(pl.income.pelunasan));
    setPl('pl-inc-other', fmtRp(pl.income.other));
    setPl('pl-inc-total', fmtRp(pl.income.total));

    setPl('pl-exp-fabric', fmtRp(pl.expense.fabric));
    setPl('pl-exp-pack', fmtRp(pl.expense.packaging));
    setPl('pl-exp-makloon', fmtRp(pl.expense.makloon));
    setPl('pl-exp-ship', fmtRp(pl.expense.shipping));
    setPl('pl-exp-op', fmtRp(pl.expense.operationalAndPo));
    setPl('pl-exp-refund', fmtRp(pl.expense.refund));
    setPl('pl-exp-total', fmtRp(pl.expense.total));

    setPl('pl-net-cash', fmtRp(pl.summary.grossProfitOrNetCash));
    setPl('pl-total-bill', fmtRp(pl.summary.totalOrderBill));
    setPl('pl-receivable', fmtRp(pl.summary.receivable));
    setPl('pl-margin-pct', `${pl.summary.cashMarginPct}% (Kas) / ${pl.summary.projectMarginPct}% (HPP)`);

    const notesEl = document.getElementById('pl-operational-notes');
    if (notesEl) {
      const lowMatCount = (db.materials || []).filter(m => m.currentStock <= m.minThreshold).length;
      const openPoCount = (db.purchaseOrders || []).filter(p => p.poStatus === 'ORDERED').length;
      notesEl.innerHTML = `
        <ul class="list-disc pl-4 space-y-1 text-xs text-muted">
          <li>Tercatat <strong>${report.periodTransactions.length} transaksi kas</strong> pada filter aktif (${report.orderRows.length} pesanan terkait).</li>
          <li><strong>${s.unverifiedDpOrdersCount} pesanan</strong> belum terverifikasi DP 50% dan <strong>${s.receivableOrdersCount} pesanan</strong> masih memiliki sisa piutang klien sebesar <strong>${fmtRp(s.totalReceivable)}</strong>.</li>
          <li>Status Gudang SCM: <strong>${lowMatCount} material stok kritis</strong> &amp; <strong>${openPoCount} Purchase Order (ORDERED)</strong> menunggu penerimaan barang.</li>
        </ul>
      `;
    }
  }

  function renderFinanceModule() {
    if (!window.DrizzleApp || !window.DrizzleApp.getFinanceReport) return;
    const db = window.DrizzleApp.getDB();
    populateOrderAndFilterSelects(db);
    const report = window.DrizzleApp.getFinanceReport(getCurrentFilters(), db);

    renderOverview(report);
    renderTransactionsTable(report);
    renderAccountsReceivablesAndHpp(report);
    renderCategoriesPanel(report);
    renderPLReport(report, db);
  }

  // Filter Event Handlers
  function setPeriod(period) {
    state.period = period;
    state.page = 1;
    const customBox = document.getElementById('fin-custom-dates');
    if (customBox) customBox.classList.toggle('hidden', period !== 'CUSTOM');
    renderFinanceModule();
  }

  function setFilter(key, value) {
    state[key] = value;
    state.page = 1;
    renderFinanceModule();
  }

  function resetFilters() {
    state.period = 'ALL';
    state.dateFrom = '';
    state.dateTo = '';
    state.orderId = 'ALL';
    state.txType = 'ALL';
    state.categoryId = 'ALL';
    state.account = 'ALL';
    state.search = '';
    state.sortBy = 'DATE_DESC';
    state.page = 1;

    const bindVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    bindVal('fin-filter-period', 'ALL');
    bindVal('fin-date-from', '');
    bindVal('fin-date-to', '');
    bindVal('fin-filter-order', 'ALL');
    bindVal('fin-tx-filter-type', 'ALL');
    bindVal('fin-tx-filter-category', 'ALL');
    bindVal('fin-tx-filter-account', 'ALL');
    bindVal('fin-tx-search', '');
    bindVal('fin-tx-sort', 'DATE_DESC');

    const customBox = document.getElementById('fin-custom-dates');
    if (customBox) customBox.classList.add('hidden');
    renderFinanceModule();
  }

  function changePage(delta) {
    state.page = Math.max(1, state.page + delta);
    renderFinanceModule();
  }

  // Modal Tambah / Ubah Transaksi
  function syncTxModalCategories(selectedCatId = null) {
    const db = window.DrizzleApp.getDB();
    const typeEl = document.getElementById('fin-tx-type');
    const catEl = document.getElementById('fin-tx-category');
    if (!typeEl || !catEl) return;

    const txType = typeEl.value;
    const cats = (db.financeCategories || []).filter(c => c.txType === txType);
    catEl.innerHTML = '';
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.categoryId;
      opt.textContent = c.name;
      catEl.appendChild(opt);
    });
    if (selectedCatId && cats.some(c => c.categoryId === selectedCatId)) {
      catEl.value = selectedCatId;
    }
  }

  function openTxModal(txId = null, prefillOrderId = null, prefillType = 'EXPENSE') {
    const db = window.DrizzleApp.getDB();
    state.editingTxId = txId || null;

    const titleEl = document.getElementById('fin-tx-modal-title');
    const errEl = document.getElementById('fin-tx-error');
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.add('hidden');
    }

    const orderSel = document.getElementById('fin-tx-order');
    if (orderSel) {
      orderSel.innerHTML = '<option value="">Umum / Non-Order</option>';
      (db.orders || []).forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.orderId;
        opt.textContent = `${o.orderId} — ${o.serviceName || o.serviceId}`;
        orderSel.appendChild(opt);
      });
    }

    const accSel = document.getElementById('fin-tx-account');
    if (accSel) {
      accSel.innerHTML = '';
      (db.financeAccounts || window.DrizzleApp.INITIAL_FINANCE_ACCOUNTS || []).forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        accSel.appendChild(opt);
      });
    }

    if (txId) {
      const tx = (db.financeLedger || []).find(t => t.txId === txId);
      if (!tx) return;
      if (titleEl) titleEl.textContent = `Ubah Catatan Keuangan — ${tx.txId}`;
      document.getElementById('fin-tx-type').value = tx.txType || 'EXPENSE';
      syncTxModalCategories(tx.categoryId);
      document.getElementById('fin-tx-date').value = window.DrizzleApp.extractDateKey(tx.txDate) || window.DrizzleApp.getTodayDateStr();
      document.getElementById('fin-tx-amount').value = tx.amount || '';
      document.getElementById('fin-tx-account').value = tx.account || window.DrizzleApp.DEFAULT_FINANCE_ACCOUNT || 'BCA 3271282972 (a.n DIFA PUTRA PRADANA)';
      document.getElementById('fin-tx-order').value = tx.orderId || '';
      document.getElementById('fin-tx-desc').value = tx.description || '';
    } else {
      if (titleEl) titleEl.textContent = 'Tambah Catatan Keuangan Baru';
      document.getElementById('fin-tx-type').value = prefillType || 'EXPENSE';
      syncTxModalCategories();
      document.getElementById('fin-tx-date').value = window.DrizzleApp.getTodayDateStr();
      document.getElementById('fin-tx-amount').value = '';
      document.getElementById('fin-tx-order').value = prefillOrderId || (state.orderId !== 'ALL' ? state.orderId : '');
      document.getElementById('fin-tx-desc').value = '';
    }

    updateTxAmountPreview();
    document.getElementById('finance-tx-modal').classList.remove('hidden');
  }

  function closeTxModal() {
    state.editingTxId = null;
    const modal = document.getElementById('finance-tx-modal');
    if (modal) modal.classList.add('hidden');
  }

  function updateTxAmountPreview() {
    const inp = document.getElementById('fin-tx-amount');
    const prev = document.getElementById('fin-tx-amount-preview');
    if (!inp || !prev) return;
    const val = window.DrizzleApp.toSafeRupiahInt(inp.value);
    prev.textContent = val > 0 ? fmtRp(val) : 'Rp 0';
  }

  function submitTxForm(e) {
    if (e) e.preventDefault();
    const errEl = document.getElementById('fin-tx-error');
    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
      }
    };

    const rawAmount = document.getElementById('fin-tx-amount').value;
    const numericAmount = Number(rawAmount);
    const txDate = document.getElementById('fin-tx-date').value;
    const desc = (document.getElementById('fin-tx-desc').value || '').trim();
    const orderId = (document.getElementById('fin-tx-order').value || '').trim();

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showErr('Nominal transaksi harus berupa angka lebih besar dari Rp 0.');
      return;
    }
    if (!txDate || (window.DrizzleApp.isValidCalendarDate && !window.DrizzleApp.isValidCalendarDate(txDate))) {
      showErr('Tanggal transaksi tidak valid. Gunakan tanggal kalender yang benar.');
      return;
    }
    if (desc.length < 2) {
      showErr('Deskripsi atau keterangan transaksi wajib diisi (minimal 2 karakter).');
      return;
    }
    if (orderId && !/^DRZ-\d{4}-\d{3,}$/.test(orderId)) {
      showErr('Format referensi kode pesanan harus DRZ-YYYY-XXX.');
      return;
    }

    const payload = {
      txType: document.getElementById('fin-tx-type').value,
      txDate,
      amount: numericAmount,
      categoryId: document.getElementById('fin-tx-category').value,
      account: document.getElementById('fin-tx-account').value,
      orderId,
      description: desc
    };

    const res = state.editingTxId
      ? window.DrizzleApp.updateFinanceTransaction(state.editingTxId, payload)
      : window.DrizzleApp.addFinanceTransaction(payload);

    if (!res.success) {
      showErr(res.reason || 'Gagal menyimpan catatan keuangan.');
      return;
    }

    closeTxModal();
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  function deleteTx(txId) {
    const db = window.DrizzleApp.getDB();
    const tx = (db.financeLedger || []).find(t => t.txId === txId);
    if (!tx) return;
    const extraNote = tx.orderId && tx.txType === 'INCOME'
      ? `\n\nPerhatian: Nominal pembayaran & status piutang pesanan ${tx.orderId} akan dihitung ulang otomatis.`
      : '';
    if (!confirm(`Hapus catatan keuangan ${txId} (${fmtRp(tx.amount)})?${extraNote}`)) return;

    const res = window.DrizzleApp.deleteFinanceTransaction(txId);
    if (!res.success) {
      alert(res.reason || 'Gagal menghapus catatan.');
      return;
    }
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  // Kategori CRUD
  function submitCategoryForm(e) {
    if (e) e.preventDefault();
    const nameEl = document.getElementById('fin-cat-name-input');
    const typeEl = document.getElementById('fin-cat-type-input');
    const errEl = document.getElementById('fin-cat-error');
    if (errEl) errEl.classList.add('hidden');

    const res = window.DrizzleApp.addFinanceCategory({
      name: nameEl ? nameEl.value : '',
      txType: typeEl ? typeEl.value : 'EXPENSE'
    });

    if (!res.success) {
      if (errEl) {
        errEl.textContent = res.reason;
        errEl.classList.remove('hidden');
      }
      return;
    }

    if (nameEl) nameEl.value = '';
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  function removeCategory(categoryId) {
    if (!confirm('Hapus kategori kustom ini?')) return;
    const res = window.DrizzleApp.deleteFinanceCategory(categoryId);
    if (!res.success) {
      alert(res.reason || 'Gagal menghapus kategori.');
      return;
    }
    if (typeof window.renderAll === 'function') window.renderAll();
  }

  // Modal Detail Pesanan & Keuangan (Klik DRZ-2026-XXX)
  function openOrderDetailModal(orderId) {
    const db = window.DrizzleApp.getDB();
    const order = (db.orders || []).find(o => o.orderId === orderId);
    if (!order) return;
    const cust = (db.customers || []).find(c => c.customerId === order.customerId) || {};
    const txs = (db.financeLedger || []).filter(t => t.orderId === order.orderId);

    const total = window.DrizzleApp.toSafeRupiahInt(order.totalPrice);
    const paid = window.DrizzleApp.toSafeRupiahInt(order.paidAmount);
    const dp = window.DrizzleApp.toSafeRupiahInt(order.dpAmount) || Math.round(total * 0.5);
    const remaining = (order.kanbanStage === 'CANCELLED' || order.kanbanStage === 'RETURNED') ? 0 : Math.max(0, total - paid);
    const hpp = order.hppTotal !== undefined ? window.DrizzleApp.toSafeRupiahInt(order.hppTotal) : Math.round(total * 0.65);
    const estProfit = total - hpp;
    const marginPct = total > 0 ? Math.round((estProfit / total) * 100) : 0;

    const hasProof = Boolean(order.paymentProof && window.DrizzleApp.isSafePaymentProofDataUrl && window.DrizzleApp.isSafePaymentProofDataUrl(order.paymentProof.dataUrl));
    const proofSectionHtml = hasProof
      ? `<div class="bg-canvas border border-brand/30 rounded-xl p-3 flex items-center gap-3 text-xs">
           <img src="${order.paymentProof.dataUrl}" alt="Bukti Pembayaran" class="w-16 h-16 object-cover rounded-lg border border-borderCard bg-card flex-shrink-0">
           <div class="flex-1 min-w-0 space-y-0.5">
             <span class="font-bold text-emerald-700 block">📷 Bukti Pembayaran Pelanggan</span>
             <span class="text-[11px] font-mono text-dark block truncate">${esc(order.paymentProof.channel || '-')}</span>
             <span class="text-[11px] text-muted block truncate">${esc(order.paymentProof.fileName || '-')} • ${esc(order.paymentProof.uploadedAt || '-')}${order.paymentProof.note ? ' • ' + esc(order.paymentProof.note) : ''}</span>
           </div>
           <button type="button" data-fin-action="modal-open-proof" data-order-id="${esc(order.orderId)}" class="px-3 py-1.5 rounded-lg bg-brandLight border border-brand/35 text-brand hover:bg-brand hover:text-white font-bold text-[11px] whitespace-nowrap transition">
             Perbesar Foto
           </button>
         </div>`
      : '';

    document.getElementById('order-fin-modal-title').textContent = `Detail Keuangan & Pesanan — ${order.orderId}`;
    document.getElementById('order-fin-modal-body').innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-canvas border border-borderCard rounded-xl p-4 text-xs">
        <div class="space-y-1">
          <span class="text-[10px] font-mono uppercase text-muted block">Informasi Klien &amp; Produksi</span>
          <strong class="text-dark text-sm block">${esc(cust.name || 'Klien')} <span class="font-normal text-muted">[${esc(cust.organization || 'Umum')}]</span></strong>
          <div class="text-muted">${esc(order.serviceName || order.serviceId)} &bull; <strong>${order.qty} pcs</strong></div>
          <div class="font-mono text-[11px] text-dark">Tahap Kanban: <span class="px-1.5 py-0.5 rounded bg-card border border-borderCard font-bold">${esc(order.kanbanStage)}</span></div>
        </div>
        <div class="space-y-1 font-mono">
          <span class="text-[10px] uppercase text-muted block">Ringkasan Tagihan &amp; HPP</span>
          <div class="flex justify-between"><span>Total Tagihan:</span><strong>${fmtRp(total)}</strong></div>
          <div class="flex justify-between"><span>Target DP 50%:</span><strong class="text-brand">${fmtRp(dp)}</strong></div>
          <div class="flex justify-between"><span>Sudah Dibayar:</span><strong class="text-emerald-600">${fmtRp(paid)}</strong></div>
          <div class="flex justify-between"><span>Sisa Piutang:</span><strong class="${remaining > 0 ? 'text-amber-700' : 'text-emerald-600'}">${fmtRp(remaining)}</strong></div>
          <div class="flex justify-between border-t border-borderCard pt-1"><span>HPP / Laba Kotor:</span><strong>${fmtRp(hpp)} / ${fmtRp(estProfit)} (${marginPct}%)</strong></div>
        </div>
      </div>
      ${proofSectionHtml}

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold font-mono uppercase text-dark">Catatan Transaksi Terkait (${txs.length})</h4>
          <div class="flex items-center gap-1.5">
            ${remaining > 0 && order.kanbanStage !== 'CANCELLED' && order.kanbanStage !== 'RETURNED'
              ? `<button type="button" data-fin-action="modal-open-payment" data-order-id="${esc(order.orderId)}" class="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">💳 Catat Pembayaran</button>`
              : ''}
            <button type="button" data-fin-action="modal-open-tx" data-order-id="${esc(order.orderId)}" class="px-2.5 py-1 rounded bg-brand hover:bg-brandDark text-white text-[11px] font-bold">+ Catat Biaya Order</button>
          </div>
        </div>
        <div class="border border-borderCard rounded-xl overflow-hidden">
          <table class="w-full text-left text-xs">
            <thead class="bg-canvas text-muted font-mono uppercase text-[10px] border-b border-borderCard">
              <tr>
                <th class="px-3 py-2">Tanggal</th>
                <th class="px-3 py-2">Tipe</th>
                <th class="px-3 py-2">Kategori</th>
                <th class="px-3 py-2">Keterangan</th>
                <th class="px-3 py-2 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-borderCard">
              ${txs.length === 0
                ? '<tr><td colspan="5" class="px-3 py-4 text-center text-muted text-xs">Belum ada catatan keuangan yang terhubung dengan pesanan ini.</td></tr>'
                : txs.map(t => `
                    <tr>
                      <td class="px-3 py-2 font-mono text-[11px] text-muted whitespace-nowrap">${esc(fmtDate(t.txDate, true))}</td>
                      <td class="px-3 py-2">${renderTypeBadge(t.txType)}</td>
                      <td class="px-3 py-2">${esc(t.categoryName || '-')}</td>
                      <td class="px-3 py-2">${esc(t.description || '-')}</td>
                      <td class="px-3 py-2 text-right font-mono font-bold ${t.txType === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'}">${t.txType === 'INCOME' ? '+' : '-'}${fmtRp(t.amount)}</td>
                    </tr>
                  `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-borderCard text-xs">
        <div class="flex gap-2">
          <button type="button" data-fin-action="modal-open-spk" data-order-id="${esc(order.orderId)}" class="px-3 py-1.5 rounded-lg bg-canvas border border-borderCard hover:border-dark font-semibold">🖨️ Lihat SPK</button>
          <a href="tracking.html?code=${encodeURIComponent(order.orderId)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-[#FF791D] hover:bg-[#E0630B] active:bg-[#CC783F] text-white border border-[#33302D] font-bold transition shadow-[2px_2px_0_0_#665448] inline-flex items-center gap-1">🔍 Lacak Pesanan &rarr;</a>
        </div>
        <button type="button" data-fin-action="close-order-detail" class="px-4 py-1.5 rounded-lg bg-canvas border border-borderCard hover:border-dark font-semibold">Tutup</button>
      </div>
    `;

    document.getElementById('order-finance-detail-modal').classList.remove('hidden');
  }

  function closeOrderDetailModal() {
    const modal = document.getElementById('order-finance-detail-modal');
    if (modal) modal.classList.add('hidden');
  }

  // Ekspor, Salin & Cetak Laporan
  function copyPLSummary() {
    const report = window.DrizzleApp.getFinanceReport(getCurrentFilters());
    const pl = report.plBreakdown;
    const text = [
      'LAPORAN LABA-RUGI RINGKAS — DRIZZLEOS',
      `Periode: ${getPeriodLabel()} | Order: ${state.orderId === 'ALL' ? 'Semua Pesanan' : state.orderId}`,
      '----------------------------------------',
      'A. PEMASUKAN (KAS MASUK)',
      `  • DP 50% Diterima        : ${fmtRp(pl.income.dp50)}`,
      `  • Pelunasan Diterima     : ${fmtRp(pl.income.pelunasan)}`,
      `  • Pemasukan Lain         : ${fmtRp(pl.income.other)}`,
      `  TOTAL PEMASUKAN          : ${fmtRp(pl.income.total)}`,
      '',
      'B. PENGELUARAN (BEBAN & PO)',
      `  • Kain & Bahan Baku      : ${fmtRp(pl.expense.fabric)}`,
      `  • Kemasan 1:1            : ${fmtRp(pl.expense.packaging)}`,
      `  • Makloon / Sablon       : ${fmtRp(pl.expense.makloon)}`,
      `  • Ongkir & Pengiriman    : ${fmtRp(pl.expense.shipping)}`,
      `  • PO / Operasional       : ${fmtRp(pl.expense.operationalAndPo)}`,
      `  • Refund Retur/Batal     : ${fmtRp(pl.expense.refund)}`,
      `  TOTAL PENGELUARAN        : ${fmtRp(pl.expense.total)}`,
      '',
      'C. RINGKASAN LABA & PIUTANG',
      `  • Laba Kotor / Kas Bersih: ${fmtRp(pl.summary.grossProfitOrNetCash)}`,
      `  • Sisa Piutang Klien     : ${fmtRp(pl.summary.receivable)}`,
      `  • Margin Laba (Kas/HPP)  : ${pl.summary.cashMarginPct}% / ${pl.summary.projectMarginPct}%`
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        window.DrizzleApp.showToast('Ringkasan laporan laba-rugi disalin ke clipboard ✓', 'success');
      }).catch(() => {
        window.DrizzleApp.showToast('Gagal menyalin otomatis ke clipboard.', 'warning');
      });
    }
  }

  function exportTransactionsCSV() {
    const report = window.DrizzleApp.getFinanceReport(getCurrentFilters());
    const rows = sortTransactions(report.filteredTransactions);
    if (rows.length === 0) {
      window.DrizzleApp.showToast('Tidak ada data transaksi untuk diekspor.', 'warning');
      return;
    }

    const csvEscape = (v) => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
    const header = ['ID Transaksi', 'Tanggal', 'Tipe', 'Kategori', 'Akun Kas', 'Kode Order', 'Kode PO', 'Nominal (IDR)', 'Keterangan'];
    const lines = [header.map(csvEscape).join(',')];
    rows.forEach((tx) => {
      lines.push([
        tx.txId,
        tx.txDate,
        tx.txType,
        tx.categoryName || '',
        tx.account || '',
        tx.orderId || '',
        tx.poId || '',
        window.DrizzleApp.toSafeRupiahInt(tx.amount),
        tx.description || ''
      ].map(csvEscape).join(','));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catatan-keuangan-drizzle-${window.DrizzleApp.getTodayDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    window.DrizzleApp.showToast('Ekspor CSV Catatan Keuangan berhasil diunduh ✓', 'success');
  }

  function printPLReport() {
    document.body.classList.add('print-pl-mode');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('print-pl-mode');
    }, 500);
  }

  // ==================== LINE CHART PERBANDINGAN BISNIS ====================
  function formatShortAxisRp(val) {
    const num = Math.round(Number(val) || 0);
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 1000000) {
      const jt = (abs / 1000000).toFixed(abs % 1000000 === 0 ? 0 : 1).replace('.', ',');
      return `${sign}Rp ${jt}jt`;
    }
    if (abs >= 1000) {
      return `${sign}Rp ${Math.round(abs / 1000)}rb`;
    }
    return `${sign}Rp ${abs}`;
  }

  function getChartConfig(metric) {
    if (metric === 'NET_CASH') {
      return {
        primaryLabel: 'Kas Bersih (Masuk − Keluar)',
        primaryColor: '#FF791D',
        secondaryLabel: 'Total Pemasukan',
        secondaryColor: '#665448',
        getPrimary: (p) => p.netCash,
        getSecondary: (p) => p.income
      };
    }
    if (metric === 'ORDER_HPP') {
      return {
        primaryLabel: 'Nilai Order Masuk',
        primaryColor: '#FF791D',
        secondaryLabel: 'Estimasi HPP Produksi',
        secondaryColor: '#996C4E',
        getPrimary: (p) => p.orderValue,
        getSecondary: (p) => p.hppTotal
      };
    }
    return {
      primaryLabel: 'Pemasukan (Kas Masuk)',
      primaryColor: '#FF791D',
      secondaryLabel: 'Pengeluaran & Refund',
      secondaryColor: '#665448',
      getPrimary: (p) => p.income,
      getSecondary: (p) => p.expense
    };
  }

  function updateChartControlButtons() {
    ['INCOME_EXPENSE', 'NET_CASH', 'ORDER_HPP'].forEach((m) => {
      const btn = document.getElementById(`biz-metric-${m}`);
      if (!btn) return;
      btn.className = m === state.chartMetric
        ? 'px-2.5 py-1 rounded text-[11px] font-bold bg-brand text-white shadow-sm transition'
        : 'px-2.5 py-1 rounded text-[11px] font-semibold text-muted hover:text-dark transition';
    });

    ['ALL', '7D', 'MONTH'].forEach((p) => {
      const btn = document.getElementById(`biz-period-${p}`);
      if (!btn) return;
      btn.className = p === state.chartPeriod
        ? 'px-2.5 py-1 rounded text-[11px] font-mono font-bold bg-dark text-white transition'
        : 'px-2.5 py-1 rounded text-[11px] font-mono font-semibold text-muted hover:text-dark transition';
    });

    const periodBadge = document.getElementById('biz-chart-period-badge');
    if (periodBadge) {
      const labels = { ALL: 'Periode: Semua', '7D': 'Periode: 7 Hari Terakhir', MONTH: 'Periode: Bulan Ini' };
      periodBadge.textContent = labels[state.chartPeriod] || 'Periode: Semua';
    }
  }

  function selectChartPoint(idx) {
    const points = state._lastChartPoints || [];
    if (!points.length || idx < 0 || idx >= points.length) return;
    state.chartActiveIdx = idx;

    const pt = points[idx];
    const cfg = getChartConfig(state.chartMetric);
    const valA = cfg.getPrimary(pt);
    const valB = cfg.getSecondary(pt);
    const diff = valA - valB;

    const tipBar = document.getElementById('biz-chart-tooltip-bar');
    if (tipBar) {
      const diffLabel = state.chartMetric === 'ORDER_HPP' ? 'Est. Laba' : (state.chartMetric === 'NET_CASH' ? 'Beban Keluar' : 'Selisih');
      const diffValue = state.chartMetric === 'NET_CASH' ? pt.expense : diff;
      tipBar.innerHTML = `
        <span class="font-bold text-dark">${esc(pt.fullLabel)}</span>
        <span class="text-brand font-bold">${esc(cfg.primaryLabel)}: ${fmtRp(valA)}</span>
        <span class="text-espresso font-semibold">${esc(cfg.secondaryLabel)}: ${fmtRp(valB)}</span>
        <span class="text-muted">${diffLabel}: <strong class="${diffValue >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${fmtRp(diffValue)}</strong> (${pt.txCount} trx &bull; ${pt.orderCount} order)</span>
      `;
    }

    // Highlight active SVG guide & dots smoothly
    const guide = document.getElementById('biz-chart-guide');
    const dotA = document.getElementById(`biz-dot-a-${idx}`);
    if (guide && dotA) {
      const cx = dotA.getAttribute('cx');
      guide.setAttribute('x1', cx);
      guide.setAttribute('x2', cx);
      guide.classList.remove('hidden');
    }
    points.forEach((_, i) => {
      const a = document.getElementById(`biz-dot-a-${i}`);
      const b = document.getElementById(`biz-dot-b-${i}`);
      if (a) a.setAttribute('r', i === idx ? '6' : '4');
      if (b) b.setAttribute('r', i === idx ? '5.5' : '3.5');
    });
  }

  function setChartMetric(metric) {
    state.chartMetric = metric;
    renderBusinessLineChart();
  }

  function setChartPeriod(period) {
    state.chartPeriod = period;
    state.chartActiveIdx = null;
    renderBusinessLineChart();
  }

  function renderBusinessLineChart(providedDb = null) {
    const container = document.getElementById('biz-line-chart-container');
    const legendEl = document.getElementById('biz-chart-legend');
    const tipBar = document.getElementById('biz-chart-tooltip-bar');
    if (!container || !window.DrizzleApp || !window.DrizzleApp.getBusinessComparisonSeries) return;

    updateChartControlButtons();

    const db = providedDb || window.DrizzleApp.getDB();
    const series = window.DrizzleApp.getBusinessComparisonSeries({ period: state.chartPeriod }, db);
    const points = series.points || [];
    const cfg = getChartConfig(state.chartMetric);
    const sum = series.summary || {};
    state._lastChartPoints = points;

    if (legendEl) {
      const totalPrimary = state.chartMetric === 'NET_CASH'
        ? sum.netCash
        : (state.chartMetric === 'ORDER_HPP' ? sum.totalOrderBill : sum.totalIncome);
      const totalSecondary = state.chartMetric === 'NET_CASH'
        ? sum.totalIncome
        : (state.chartMetric === 'ORDER_HPP' ? sum.totalHpp : sum.totalExpense);

      legendEl.innerHTML = `
        <div class="flex items-center gap-1.5">
          <span class="w-3 h-0.5 inline-block rounded" style="background:${cfg.primaryColor}"></span>
          <span class="w-2 h-2 rounded-full inline-block" style="background:${cfg.primaryColor}"></span>
          <span class="text-dark font-semibold">${esc(cfg.primaryLabel)}:</span>
          <strong class="text-brand">${fmtRp(totalPrimary || 0)}</strong>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="w-3 h-0.5 inline-block border-t-2 border-dashed" style="border-color:${cfg.secondaryColor}"></span>
          <span class="w-2 h-2 rounded-full inline-block" style="background:${cfg.secondaryColor}"></span>
          <span class="text-dark font-semibold">${esc(cfg.secondaryLabel)}:</span>
          <strong class="text-espresso">${fmtRp(totalSecondary || 0)}</strong>
        </div>
      `;
    }

    if (points.length === 0) {
      if (tipBar) {
        tipBar.innerHTML = '<span class="text-muted">Belum ada aktivitas transaksi atau pesanan pada periode ini.</span>';
      }
      container.innerHTML = `
        <div class="bg-canvas/80 border border-dashed border-borderCard rounded-xl p-6 text-center space-y-2.5">
          <div class="text-xs font-semibold text-dark">Belum ada data transaksi atau pesanan untuk ditampilkan di grafik.</div>
          <p class="text-[11px] text-muted max-w-md mx-auto">Buat pesanan baru atau catat transaksi keuangan di menu Catatan Keuangan &amp; HPP untuk melihat tren perbandingan bisnis secara otomatis.</p>
          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button type="button" onclick="switchTab('finance'); window.DrizzleFinance.openTxModal()" class="px-3 py-1.5 rounded-lg bg-brand hover:bg-brandDark text-white text-xs font-bold transition">+ Catat Transaksi</button>
            <a href="order.html" class="px-3 py-1.5 rounded-lg bg-card border border-borderCard hover:border-dark text-dark text-xs font-semibold transition">Buat Pesanan Baru</a>
          </div>
        </div>
      `;
      return;
    }

    const W = 760;
    const H = 225;
    const padL = 68;
    const padR = 24;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const valsA = points.map(cfg.getPrimary);
    const valsB = points.map(cfg.getSecondary);
    const allVals = valsA.concat(valsB).concat([0]);
    let minVal = Math.min(...allVals);
    let maxVal = Math.max(...allVals);
    if (minVal === maxVal) {
      maxVal = minVal + 100000;
    }
    const range = maxVal - minVal;
    maxVal = maxVal + Math.round(range * 0.08);
    if (minVal < 0) minVal = minVal - Math.round(range * 0.08);

    const getX = (idx) => {
      if (points.length === 1) return padL + plotW / 2;
      return padL + (idx / (points.length - 1)) * plotW;
    };
    const getY = (val) => padT + ((maxVal - val) / (maxVal - minVal)) * plotH;

    const coordsA = points.map((p, i) => ({ x: getX(i), y: getY(cfg.getPrimary(p)) }));
    const coordsB = points.map((p, i) => ({ x: getX(i), y: getY(cfg.getSecondary(p)) }));

    const polyA = coordsA.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const polyB = coordsB.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const baseY = getY(Math.max(0, minVal));
    const areaA = points.length > 1
      ? `M ${coordsA[0].x.toFixed(1)},${baseY.toFixed(1)} ` +
        coordsA.map(c => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
        ` L ${coordsA[coordsA.length - 1].x.toFixed(1)},${baseY.toFixed(1)} Z`
      : '';

    // Horizontal Y gridlines (4 ticks)
    const gridTicks = 4;
    let gridSvg = '';
    for (let t = 0; t <= gridTicks; t++) {
      const val = minVal + ((maxVal - minVal) * (t / gridTicks));
      const y = getY(val);
      gridSvg += `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#DDD4C4" stroke-dasharray="3 3" stroke-width="1" />
        <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#6E655E" font-size="10" font-family="JetBrains Mono, monospace">${esc(formatShortAxisRp(val))}</text>
      `;
    }

    // Zero baseline highlight when negative values exist
    let zeroLineSvg = '';
    if (minVal < 0 && maxVal > 0) {
      const y0 = getY(0);
      zeroLineSvg = `<line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W - padR}" y2="${y0.toFixed(1)}" stroke="#665448" stroke-width="1.2" stroke-opacity="0.55" />`;
    }

    // X-axis labels (thin out if many dates)
    const labelStep = points.length > 10 ? Math.ceil(points.length / 7) : 1;
    let xLabelsSvg = '';
    points.forEach((p, i) => {
      if (i % labelStep !== 0 && i !== points.length - 1) return;
      const x = getX(i);
      xLabelsSvg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="#6E655E" font-size="10" font-family="JetBrains Mono, monospace">${esc(p.shortLabel)}</text>`;
    });

    // Interactive points & hit targets
    let pointsSvg = '';
    points.forEach((p, i) => {
      const cA = coordsA[i];
      const cB = coordsB[i];
      pointsSvg += `
        <g class="cursor-pointer" onmouseenter="window.DrizzleFinance.selectChartPoint(${i})" onclick="window.DrizzleFinance.selectChartPoint(${i})">
          <circle id="biz-dot-b-${i}" cx="${cB.x.toFixed(1)}" cy="${cB.y.toFixed(1)}" r="3.5" fill="#FAF8F4" stroke="${cfg.secondaryColor}" stroke-width="2" />
          <circle id="biz-dot-a-${i}" cx="${cA.x.toFixed(1)}" cy="${cA.y.toFixed(1)}" r="4" fill="#FAF8F4" stroke="${cfg.primaryColor}" stroke-width="2.5" />
          <rect x="${(cA.x - 16).toFixed(1)}" y="${padT}" width="32" height="${plotH}" fill="transparent" />
        </g>
      `;
    });

    const singleNote = points.length === 1
      ? '<p class="text-[11px] text-muted text-center mt-1 font-mono">Baru tersedia 1 titik tanggal — tambah transaksi di tanggal berbeda untuk melihat kurva tren multi-hari.</p>'
      : '';

    container.innerHTML = `
      <div class="bg-canvas/55 border border-borderCard rounded-xl p-2 sm:p-3">
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-48 sm:h-56 select-none" role="img" aria-label="Line chart perbandingan bisnis DrizzleOS">
          <defs>
            <linearGradient id="bizChartAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${cfg.primaryColor}" stop-opacity="0.22" />
              <stop offset="100%" stop-color="${cfg.primaryColor}" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          ${gridSvg}
          ${zeroLineSvg}
          <line id="biz-chart-guide" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="#996C4E" stroke-dasharray="3 3" stroke-width="1.2" class="hidden" />
          ${areaA ? `<path d="${areaA}" fill="url(#bizChartAreaGrad)" />` : ''}
          ${points.length > 1 ? `<polyline fill="none" stroke="${cfg.secondaryColor}" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round" stroke-linecap="round" points="${polyB}" />` : ''}
          ${points.length > 1 ? `<polyline fill="none" stroke="${cfg.primaryColor}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" points="${polyA}" />` : ''}
          ${pointsSvg}
          ${xLabelsSvg}
        </svg>
        ${singleNote}
      </div>
    `;

    const defaultIdx = (state.chartActiveIdx !== null && state.chartActiveIdx < points.length)
      ? state.chartActiveIdx
      : points.length - 1;
    selectChartPoint(defaultIdx);
  }

  window.DrizzleFinance = {
    renderFinanceModule,
    renderBusinessLineChart,
    setChartMetric,
    setChartPeriod,
    selectChartPoint,
    switchFinanceSubTab,
    setPeriod,
    setFilter,
    resetFilters,
    changePage,
    syncTxModalCategories,
    openTxModal,
    closeTxModal,
    updateTxAmountPreview,
    submitTxForm,
    deleteTx,
    submitCategoryForm,
    removeCategory,
    openOrderDetailModal,
    closeOrderDetailModal,
    copyPLSummary,
    exportTransactionsCSV,
    printPLReport
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('[data-fin-action]') : null;
      if (!btn) return;
      const action = btn.getAttribute('data-fin-action');
      const orderId = btn.getAttribute('data-order-id') || '';
      const txId = btn.getAttribute('data-tx-id') || '';
      const catId = btn.getAttribute('data-cat-id') || '';

      if (action === 'open-order-detail' && orderId) {
        openOrderDetailModal(orderId);
      } else if (action === 'edit-tx' && txId) {
        openTxModal(txId);
      } else if (action === 'delete-tx' && txId) {
        deleteTx(txId);
      } else if (action === 'verify-dp' && orderId && typeof window.verifyDP50Fast === 'function') {
        window.verifyDP50Fast(orderId);
      } else if (action === 'open-payment' && orderId && typeof window.openPaymentModal === 'function') {
        window.openPaymentModal(orderId);
      } else if (action === 'open-proof-preview' && orderId && typeof window.openPaymentProofPreview === 'function') {
        window.openPaymentProofPreview(orderId);
      } else if (action === 'modal-open-proof' && orderId) {
        closeOrderDetailModal();
        if (typeof window.openPaymentProofPreview === 'function') window.openPaymentProofPreview(orderId);
      } else if (action === 'remove-category' && catId) {
        removeCategory(catId);
      } else if (action === 'modal-open-payment' && orderId) {
        closeOrderDetailModal();
        if (typeof window.openPaymentModal === 'function') window.openPaymentModal(orderId);
      } else if (action === 'modal-open-tx' && orderId) {
        closeOrderDetailModal();
        openTxModal(null, orderId, 'EXPENSE');
      } else if (action === 'modal-open-spk' && orderId) {
        closeOrderDetailModal();
        if (typeof window.openSPKModal === 'function') window.openSPKModal(orderId);
      } else if (action === 'close-order-detail') {
        closeOrderDetailModal();
      }
    });
  }
})();

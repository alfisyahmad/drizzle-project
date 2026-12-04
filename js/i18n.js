/**
 * DrizzleOS — Internationalization (i18n) Engine
 * Supported Languages: Indonesian ('id', default) & English ('en')
 * Stored in localStorage: 'drizzle_lang'
 */

(function() {
  'use strict';

  const DRIZZLE_LANG_KEY = 'drizzle_lang';

  const translations = {
    id: {
      // Common Navigation
      'nav.brand': 'Drizzle Project',
      'nav.tagline': 'Merch & Creative Studio',
      'nav.catalog': 'Beranda & Katalog',
      'nav.order': 'Pesan Sekarang',
      'nav.tracking': 'Lacak Pesanan',
      'nav.admin': 'Dashboard Admin',
      'nav.cta_order': 'Pesan Custom →',
      'nav.live_sync': 'Live Sync Aktif',

      // Footer
      'footer.desc': 'Solusi terpadu konveksi apparel berkualitas dan konsultasi identitas brand di Surakarta. Sistem DrizzleOS menghubungkan CRM Klien, SCM Gudang, dan ERP Produksi.',
      'footer.nav_title': 'Navigasi Sistem',
      'footer.contact_title': 'Kontak Studio',
      'footer.rights': 'Hak Cipta Dilindungi.',

      // index.html - Hero
      'hero.badge': 'Customize Your Merchandise — We Handle What You Need',
      'hero.title_pre': 'Custom Merchandise, Apparel & ',
      'hero.title_hl': 'Creative Studio',
      'hero.desc': 'Solusi terpadu konveksi apparel berkualitas dan konsultasi identitas brand. Dari ide konsep, produksi presisi dengan kemasan eksklusif, hingga pelacakan real-time.',
      'hero.btn_order': 'Pesan Custom / Konsultasi',
      'hero.btn_track': 'Lacak Pesanan',

      // index.html - Trust Ribbon
      'trust.pkg_title': 'All Product',
      'trust.pkg_hl': 'Include Packaging',
      'trust.pkg_desc': 'Setiap pcs lengkap Polymailer & Thank You Card (1:1).',
      'trust.apparel_title': 'Apparel Katalog',
      'trust.apparel_hl': '12 Lini Produk',
      'trust.apparel_desc': 'T-shirt, kemeja, jaket, polo, jersey, rompi.',
      'trust.creative_title': 'Layanan Kreatif',
      'trust.creative_hl': '7 Jasa Desain',
      'trust.creative_desc': 'Brand Identity, layout, editorial & social media.',

      // index.html - Catalog Section
      'catalog.badge': 'Service Hub // Katalog Terpadu Drizzle',
      'catalog.title': 'Katalog Layanan & Produk Custom',
      'catalog.desc': 'Pilih filter kategori untuk melihat spesifikasi produk konveksi, merchandise, maupun paket jasa desain kreatif.',
      'catalog.filter_all': 'Semua Layanan (19)',
      'catalog.filter_apparel': 'Apparel (9)',
      'catalog.filter_merch': 'Merchandise (3)',
      'catalog.filter_design': 'Creative (7)',
      'catalog.pkg_banner': '✓ <strong>Aturan Wajib Kemasan 1:1:</strong> Seluruh produk fisik apparel & merchandise sudah termasuk kemasan eksklusif Polymailer/Box dan Thank You Card gratis.',
      'catalog.pkg_order_now': 'Pesan Sekarang →',
      'catalog.card_start_from': 'Mulai Dari',
      'catalog.card_order_btn': 'Pesan →',
      'catalog.card_free_2dz': 'Gratis (Min. 2 Lusin)',
      'catalog.card_free_badge': 'Gratis Min. 2 Lusin',
      'catalog.card_creative_badge': 'Studio Creative',
      'catalog.card_pkg_badge': 'Include Packaging 1:1',
      'catalog.card_min_pcs': 'Min {qty} pcs',
      'catalog.card_min_2dz': 'Min 2 Lusin',
      'catalog.card_design_pkg': 'Paket Desain',

      // index.html - Portfolio Section
      'portfolio.badge': 'Client Portfolio // Proyek Nyata Mitra Drizzle',
      'portfolio.title': 'Rekap Proyek Klien & Portofolio Riil',
      'portfolio.desc': 'Portofolio pengerjaan order apparel custom konveksi dan merchandise dari berbagai universitas, instansi, dan komunitas.',
      'portfolio.filter_all': 'Semua Kategori (17 Proyek)',
      'portfolio.filter_tshirt': 'T-Shirt & Kaos (9)',
      'portfolio.filter_shirt': 'Kemeja PDH (5)',
      'portfolio.filter_outer': 'Jaket & Outer (3)',
      'portfolio.cat_tshirt': 'T-Shirt & Kaos Komunitas',
      'portfolio.cat_shirt': 'Kemeja PDH & Seragam Instansi',
      'portfolio.cat_outer': 'Jaket, Outerwear & Polo Shirt',
      'portfolio.card_track': 'Lacak Status →',
      'portfolio.card_reorder': 'Pesan Model Ini',
      'portfolio.projects_count': '{count} Proyek',

      // order.html - Main
      'order.badge': 'Formulir Terpadu // Portal Pemesanan',
      'order.title': 'Form Pemesanan dan Konsultasi',
      'order.desc': 'Pilih kategori layanan di bawah ini. Kode tracking otomatis <span class="font-mono text-dark font-semibold">DRZ-2026-XXX</span> akan diterbitkan langsung setelah pengiriman formulir.',
      'order.tab_apparel': '👕 Apparel Custom',
      'order.tab_merch': '🎁 Merchandise',
      'order.tab_creative': '🎨 Creative',
      'order.portfolio_drawer_btn': 'Lihat Rekap 17 Proyek Klien Terdahulu (Inspirasi Spesifikasi)',
      'order.portfolio_drawer_desc': 'Klik salah satu proyek klien untuk mengisi otomatis form pemesanan dengan spesifikasi yang sama.',

      // order.html - Form Sections
      'order.sec_contact': '1. Data Pemesan & Kontak',
      'order.lbl_name': 'Nama Lengkap / PIC *',
      'order.ph_name': 'Contoh: Budi Santoso',
      'order.lbl_wa': 'Nomor WhatsApp (Aktif) *',
      'order.ph_wa': '08xxxxxxxxxx (untuk konfirmasi & invoice)',
      'order.lbl_org': 'Nama Instansi / Komunitas (Opsional)',
      'order.ph_org': 'Contoh: BEM Fakultas Teknik UNS / Komunitas Vespa Solo',
      'order.lbl_addr': 'Alamat Pengiriman Lengkap *',
      'order.ph_addr': 'Jl. Slamet Riyadi No. XX, Surakarta, Jawa Tengah (Kode Pos: 571xx)',

      'order.sec_spec': '2. Spesifikasi Produk & Layanan',
      'order.lbl_service': 'Pilih Produk / Layanan *',
      'order.lbl_qty': 'Jumlah Pesanan (Pcs) *',
      'order.lbl_size_matrix': 'Matriks Ukuran (S - XXL)',
      'order.lbl_notes': 'Catatan Desain & Brief *',
      'order.ph_notes': 'Jelaskan detail warna bahan, posisi sablon/bordir, deadline acara, atau tautan Google Drive desain...',
      'order.lbl_courier': 'Pilihan Pengiriman / Ekspedisi *',

      'order.sec_pricing': '3. Rincian Estimasi Biaya & DP 50%',
      'order.lbl_est_total': 'Total Estimasi Biaya:',
      'order.lbl_est_dp': 'Uang Muka (DP 50%):',
      'order.lbl_dp_info': 'Pembayaran DP 50% diperlukan untuk memulai proses desain dan pra-produksi.',
      'order.btn_submit': 'Kirim Pesanan & Terbitkan Tracking →',
      'order.submitting': 'Memproses Pesanan...',

      // Modal sukses order
      'modal.success_badge': 'Pesanan Berhasil Terdaftar',
      'modal.success_title': 'Kode Tracking Diterbitkan!',
      'modal.success_desc': 'Simpan kode tracking unik di bawah ini untuk memantau status verifikasi DP dan tahapan produksi secara real-time.',
      'modal.order_id_label': 'Kode Pesanan (Order ID)',
      'modal.btn_copy': 'Salin',
      'modal.cust_status_label': 'Status Pelanggan:',
      'modal.cust_name_label': 'Nama Klien & Instansi',
      'modal.cust_wa_label': 'Nomor WhatsApp',
      'modal.total_bill_label': 'Total Tagihan:',
      'modal.dp_bill_label': 'Tagihan Uang Muka (DP 50%):',
      'modal.dp_bill_note': 'Diperlukan untuk memulai desain & pra-produksi',
      'modal.payment_title': 'Instruksi Pembayaran DP 50%',
      'modal.payment_status_wait': 'Menunggu DP 50%',
      'modal.pay_tab_bank': 'Transfer Bank (Contoh)',
      'modal.pay_tab_wa': 'Dialihkan ke WhatsApp',
      'modal.sample_badge': 'Contoh',
      'modal.bank_note': 'Pilih salah satu rekening bank contoh di bawah ini. Rekening berikut merupakan data contoh/simulasi (bukan rekening asli Drizzle Project).',
      'modal.btn_copy_acc': 'Salin No.',
      'modal.dp_nominal_label': 'Nominal DP yang harus ditransfer:',
      'modal.btn_copy_nominal': 'Salin Nominal',
      'modal.bank_disclaimer': '* Catatan: Rekening di atas bersifat contoh/simulasi. Pembayaran sesungguhnya akan dikonfirmasi langsung bersama Admin via WhatsApp.',
      'modal.wa_redirect_title': 'Pembayaran Dialihkan ke WhatsApp Admin',
      'modal.wa_redirect_desc': 'Proses instruksi pembayaran DP 50% dan konfirmasi rekening tujuan akan diarahkan langsung ke WhatsApp Admin Drizzle. Admin akan membalas dengan detail nomor rekening, nominal tepat, dan panduan transfer.',
      'modal.wa_redirect_note': 'Klik tombol "Kirim Rincian Pesanan ke WhatsApp Admin" di bawah — metode pembayaran ini akan disertakan otomatis dalam pesan ringkasan pesanan.',
      'modal.btn_wa_send': '📱 Kirim Rincian Pesanan ke WhatsApp Admin',
      'modal.btn_tracking': 'Buka Halaman Pelacakan Real-Time →',
      'modal.btn_new_order': 'Buat Pesanan Baru Lainnya',
      'modal.btn_close': 'Tutup modal',

      // tracking.html
      'tracking.badge': 'Customer Tracking Portal',
      'tracking.title': 'Lacak Status Pesanan',
      'tracking.desc': 'Masukkan Kode Pesanan unik Anda (<span class="font-mono text-dark font-semibold">DRZ-2026-XXX</span>) atau Nomor WhatsApp untuk memantau status verifikasi pembayaran DP, progres 6 tahap produksi, hingga nomor resi kargo.',
      'tracking.ph_search': 'Masukkan Kode Order (DRZ-2026-XXX) atau Nomor WhatsApp (08xxx)...',
      'tracking.btn_search': 'Lacak Sekarang',
      'tracking.sample_label': 'Contoh Kode / WhatsApp:',
      'tracking.not_found_title': 'Pesanan Tidak Ditemukan',
      'tracking.not_found_desc': 'Silakan periksa kembali kode pesanan atau nomor WhatsApp yang Anda masukkan.',
      'tracking.btn_create_order': 'Buat Pesanan Baru →',
      'tracking.order_code_lbl': 'Kode Pesanan (Order ID)',
      'tracking.pay_summary_title': 'Ringkasan Status Pembayaran',
      'tracking.pay_total_lbl': 'Total Tagihan',
      'tracking.pay_dp_lbl': 'Tagihan DP 50%',
      'tracking.pay_paid_lbl': 'Sudah Dibayar',
      'tracking.pay_rem_lbl': 'Sisa Pelunasan',
      'tracking.pay_wa_title': '💬 Konfirmasi Pembayaran via WhatsApp:',
      'tracking.pay_wa_desc': 'Metode pembayaran & bukti transfer DP 50% / pelunasan dapat dikirim langsung ke Admin. Hubungi:',
      'tracking.order_info': 'Informasi Pesanan',
      'tracking.customer_info': 'Detail Pemesan',
      'tracking.spec_info': 'Spesifikasi & Ukuran',
      'tracking.payment_status': 'Status Pembayaran',
      'tracking.history_log': 'Log Riwayat Tracking',
      'tracking.resi_title': 'Nomor Resi Pengiriman',
      'tracking.no_resi': 'Belum Ada Resi (Dalam Produksi)',
      'tracking.multiple_orders': 'Ditemukan {count} Pesanan untuk Nomor Ini:',

      // admin.html - Header & KPIs
      'admin.badge': 'Unified Management Console',
      'admin.collections_badge': '6 Koleksi Relasional',
      'admin.title': 'Dashboard Terpadu CRM • ERP • SCM',
      'admin.desc': 'Memantau alur operasional 12 lini apparel & 7 layanan kreatif Drizzle Project, integrasi Kanban, MRP, dan Buku Kas.',
      'admin.btn_backup': '⬇ Backup (.JSON)',
      'admin.btn_reset': '🗑 Reset Transaksi (Mulai Bersih)',
      'admin.btn_refresh': '↻ Segarkan',

      'admin.kpi_active_title': 'Total Order Aktif',
      'admin.kpi_revenue_title': 'Total Omzet Masuk',
      'admin.kpi_mrp_title': 'Material Stok Kritis',
      'admin.kpi_margin_title': 'Margin Keuntungan',

      // admin.html - Tabs & Finance Verification
      'admin.tab_kanban': '📌 Kanban Produksi (6 Tahap)',
      'admin.tab_crm': '👥 Modul CRM (Klien & Segmen)',
      'admin.tab_scm': '📦 Modul SCM (Gudang, MRP & PO)',
      'admin.tab_finance': '💰 Buku Kas ERP (Finance & Laba)',
      'admin.tab_tenant': '⚙️ Pengaturan Tenant',
      'admin.fin_income': 'Kas Masuk (DP & Lunas)',
      'admin.fin_expense': 'Pengeluaran Bahan (PO)',
      'admin.fin_receivable': 'Piutang Klien (Unpaid/DP)',
      'admin.fin_net': 'Estimasi Kas Bersih',
      'admin.fin_pay_title': 'Verifikasi DP 50% & Piutang Pesanan',
      'admin.fin_pay_desc': 'Verifikasi pembayaran DP 50% akan memindahkan order dari MENUNGGU_DP ke tahap produksi & mencatat Kas Masuk otomatis.',
      'admin.fin_col_order': 'Kode Order',
      'admin.fin_col_client': 'Klien & Layanan',
      'admin.fin_col_total': 'Total Tagihan',
      'admin.fin_col_dp': 'Target DP 50%',
      'admin.fin_col_paid': 'Terbayar / Sisa',
      'admin.fin_col_status': 'Status Pembayaran',
      'admin.fin_col_action': 'Aksi',
      'admin.pay_modal_lbl_amount': 'Jumlah Pembayaran Diterima (Rp) *',
      'admin.pay_modal_lbl_note': 'Catatan Pembayaran (Opsional)',
      'admin.pay_modal_wa_note': '💬 Metode & nominal pembayaran dikonfirmasi bersama klien via WhatsApp:',
      'admin.pay_modal_btn_save': '✓ Simpan Pembayaran ke Kas ERP',
      'admin.pay_modal_btn_cancel': 'Batal',

      // Kanban Stages (ID)
      'stage.MENUNGGU_DP.name': '1. Menunggu Konfirmasi',
      'stage.MENUNGGU_DP.desc': 'Verifikasi pesanan & pembayaran DP via WA.',
      'stage.DESIGN.name': '2. Desain & Brief',
      'stage.DESIGN.desc': 'Mockup disetujui & approval desain.',
      'stage.PRINTING.name': '3. Sablon & Bordir',
      'stage.PRINTING.desc': 'Potong bahan & sablon/bordir presisi.',
      'stage.SEWING.name': '4. Jahit & Assembly',
      'stage.SEWING.desc': 'Perakitan garmen & label woven Drizzle.',
      'stage.QC.name': '5. Quality Control',
      'stage.QC.desc': 'Steam press & kemasan wajib 1:1.',
      'stage.SHIPPED.name': '6. Siap Kirim / Selesai',
      'stage.SHIPPED.desc': 'Serah terima / kurir kargo ekspedisi.',

      // Statuses & Badges
      'status.MENUNGGU_DP': 'Menunggu DP',
      'status.DESIGN': 'Desain',
      'status.PRINTING': 'Sablon/Bordir',
      'status.SEWING': 'Jahit/Assembly',
      'status.QC': 'Quality Control',
      'status.SHIPPED': 'Selesai/Kirim',
      'status.CANCELLED': 'Dibatalkan',
      'status.RETURNED': 'Diretur',

      'pay.UNPAID': 'Belum Bayar',
      'pay.DP_50_PAID': 'DP 50% Terverifikasi',
      'pay.DP_PAID': 'DP Terverifikasi',
      'pay.LUNAS': 'Lunas Terverifikasi',

      'seg.BARU': 'Klien Baru',
      'seg.REPEAT': 'Repeat Order',
      'seg.INSTANSI': 'Instansi/Korporat',

      // Notifications / Toast
      'toast.sync': 'Data disinkronkan secara real-time dari tab lain',
      'toast.backup': 'Backup berhasil diunduh ✓',
      'toast.order_created': 'Pesanan berhasil dibuat! Kode: {code}',
      'toast.lang_changed': 'Bahasa berhasil diubah ke Bahasa Indonesia'
    },

    en: {
      // Common Navigation
      'nav.brand': 'Drizzle Project',
      'nav.tagline': 'Merch & Creative Studio',
      'nav.catalog': 'Home & Catalog',
      'nav.order': 'Order Now',
      'nav.tracking': 'Track Order',
      'nav.admin': 'Admin Dashboard',
      'nav.cta_order': 'Custom Order →',
      'nav.live_sync': 'Live Sync Active',

      // Footer
      'footer.desc': 'Integrated high-quality custom apparel merchandise and brand identity consulting in Surakarta. DrizzleOS seamlessly connects Client CRM, Warehouse SCM, and Production ERP.',
      'footer.nav_title': 'System Navigation',
      'footer.contact_title': 'Studio Contact',
      'footer.rights': 'All Rights Reserved.',

      // index.html - Hero
      'hero.badge': 'Customize Your Merchandise — We Handle What You Need',
      'hero.title_pre': 'Custom Merchandise, Apparel & ',
      'hero.title_hl': 'Creative Studio',
      'hero.desc': 'Integrated high-quality apparel manufacturing and brand identity consulting. From conceptual ideas, precision production with exclusive packaging, to real-time tracking.',
      'hero.btn_order': 'Custom Order / Consultation',
      'hero.btn_track': 'Track Order',

      // index.html - Trust Ribbon
      'trust.pkg_title': 'All Products',
      'trust.pkg_hl': 'Include Packaging',
      'trust.pkg_desc': 'Every piece includes Polymailer & Thank You Card (1:1).',
      'trust.apparel_title': 'Apparel Catalog',
      'trust.apparel_hl': '12 Product Lines',
      'trust.apparel_desc': 'T-shirts, shirts, jackets, polos, jerseys, vests.',
      'trust.creative_title': 'Creative Services',
      'trust.creative_hl': '7 Design Services',
      'trust.creative_desc': 'Brand Identity, layout, editorial & social media.',

      // index.html - Catalog Section
      'catalog.badge': 'Service Hub // Drizzle Unified Catalog',
      'catalog.title': 'Custom Services & Products Catalog',
      'catalog.desc': 'Filter by category to view specifications for apparel, merchandise, or creative design packages.',
      'catalog.filter_all': 'All Services (19)',
      'catalog.filter_apparel': 'Apparel (9)',
      'catalog.filter_merch': 'Merchandise (3)',
      'catalog.filter_design': 'Creative (7)',
      'catalog.pkg_banner': '✓ <strong>Mandatory 1:1 Packaging Rule:</strong> All physical apparel & merchandise include complimentary exclusive Polymailer/Box packaging and Thank You Card.',
      'catalog.pkg_order_now': 'Order Now →',
      'catalog.card_start_from': 'Starting From',
      'catalog.card_order_btn': 'Order →',
      'catalog.card_free_2dz': 'Free (Min. 2 Dozen)',
      'catalog.card_free_badge': 'Free Min. 2 Dozen',
      'catalog.card_creative_badge': 'Creative Studio',
      'catalog.card_pkg_badge': 'Include Packaging 1:1',
      'catalog.card_min_pcs': 'Min {qty} pcs',
      'catalog.card_min_2dz': 'Min 2 Dozen',
      'catalog.card_design_pkg': 'Design Package',

      // index.html - Portfolio Section
      'portfolio.badge': 'Client Portfolio // Real Projects of Drizzle Partners',
      'portfolio.title': 'Client Projects & Real Portfolio',
      'portfolio.desc': 'Portfolio of custom apparel and merchandise orders from various universities, institutions, and communities.',
      'portfolio.filter_all': 'All Categories (17 Projects)',
      'portfolio.filter_tshirt': 'T-Shirt & Tees (9)',
      'portfolio.filter_shirt': 'PDH Shirts (5)',
      'portfolio.filter_outer': 'Jackets & Outer (3)',
      'portfolio.cat_tshirt': 'T-Shirt & Community Tees',
      'portfolio.cat_shirt': 'PDH Shirt & Institution Uniforms',
      'portfolio.cat_outer': 'Jackets, Outerwear & Polo Shirts',
      'portfolio.card_track': 'Track Status →',
      'portfolio.card_reorder': 'Order This Model',
      'portfolio.projects_count': '{count} Projects',

      // order.html - Main
      'order.badge': 'Unified Form // Order Portal',
      'order.title': 'Order and Consultation Form',
      'order.desc': 'Select a service category below. An automatic tracking code <span class="font-mono text-dark font-semibold">DRZ-2026-XXX</span> will be issued immediately upon form submission.',
      'order.tab_apparel': '👕 Custom Apparel',
      'order.tab_merch': '🎁 Merchandise',
      'order.tab_creative': '🎨 Creative',
      'order.portfolio_drawer_btn': 'View 17 Past Client Projects (Specification Inspiration)',
      'order.portfolio_drawer_desc': 'Click any past client project to automatically populate the order form with identical specifications.',

      // order.html - Form Sections
      'order.sec_contact': '1. Client & Contact Information',
      'order.lbl_name': 'Full Name / PIC *',
      'order.ph_name': 'e.g., John Doe',
      'order.lbl_wa': 'WhatsApp Number (Active) *',
      'order.ph_wa': '08xxxxxxxxxx (for confirmation & invoice)',
      'order.lbl_org': 'Institution / Community (Optional)',
      'order.ph_org': 'e.g., Engineering Student Board / Solo Motor Club',
      'order.lbl_addr': 'Complete Shipping Address *',
      'order.ph_addr': '123 Main Street, Solo, Central Java (Postal Code: 571xx)',

      'order.sec_spec': '2. Product & Service Specifications',
      'order.lbl_service': 'Select Product / Service *',
      'order.lbl_qty': 'Order Quantity (Pcs) *',
      'order.lbl_size_matrix': 'Size Matrix (S - XXL)',
      'order.lbl_notes': 'Design Notes & Brief *',
      'order.ph_notes': 'Detail fabric colors, print/embroidery placement, event deadline, or Google Drive artwork link...',
      'order.lbl_courier': 'Courier & Delivery Option *',

      'order.sec_pricing': '3. Cost Summary & 50% Down Payment',
      'order.lbl_est_total': 'Total Estimated Cost:',
      'order.lbl_est_dp': 'Down Payment (50% DP):',
      'order.lbl_dp_info': '50% down payment required to initiate design and pre-production.',
      'order.btn_submit': 'Submit Order & Generate Tracking →',
      'order.submitting': 'Processing Order...',

      // Modal sukses order (EN)
      'modal.success_badge': 'Order Successfully Registered',
      'modal.success_title': 'Tracking Code Issued!',
      'modal.success_desc': 'Save the unique tracking code below to monitor DP verification status and production stages in real-time.',
      'modal.order_id_label': 'Order Code (Order ID)',
      'modal.btn_copy': 'Copy',
      'modal.cust_status_label': 'Customer Status:',
      'modal.cust_name_label': 'Client & Organization',
      'modal.cust_wa_label': 'WhatsApp Number',
      'modal.total_bill_label': 'Total Bill:',
      'modal.dp_bill_label': 'Down Payment (50% DP):',
      'modal.dp_bill_note': 'Required to start design & pre-production',
      'modal.payment_title': 'DP 50% Payment Instructions',
      'modal.payment_status_wait': 'Awaiting 50% DP',
      'modal.pay_tab_bank': 'Bank Transfer (Sample)',
      'modal.pay_tab_wa': 'Via WhatsApp',
      'modal.sample_badge': 'Sample',
      'modal.bank_note': 'Select one of the sample bank accounts below. These are sample/simulated accounts and not real Drizzle Project accounts.',
      'modal.btn_copy_acc': 'Copy Acc.',
      'modal.dp_nominal_label': 'DP amount to transfer:',
      'modal.btn_copy_nominal': 'Copy Amount',
      'modal.bank_disclaimer': '* Note: The accounts above are sample/simulated accounts. Actual payment will be confirmed directly with Admin via WhatsApp.',
      'modal.wa_redirect_title': 'Payment Redirected to WhatsApp Admin',
      'modal.wa_redirect_desc': 'The 50% DP payment instructions and destination account confirmation will be directed to Drizzle Admin via WhatsApp. Admin will reply with the account number, exact amount, and transfer guide.',
      'modal.wa_redirect_note': 'Click the "Send Order Details to WhatsApp Admin" button below — your selected payment method will be included automatically in the order summary message.',
      'modal.btn_wa_send': '📱 Send Order Details to WhatsApp Admin',
      'modal.btn_tracking': 'Open Real-Time Tracking Page →',
      'modal.btn_new_order': 'Place Another New Order',
      'modal.btn_close': 'Close modal',

      // tracking.html
      'tracking.badge': 'Customer Tracking Portal',
      'tracking.title': 'Track Order Status',
      'tracking.desc': 'Enter your unique Order Code (<span class="font-mono text-dark font-semibold">DRZ-2026-XXX</span>) or WhatsApp Number to monitor DP payment verification, 6-stage production progress, and cargo tracking number.',
      'tracking.ph_search': 'Enter Order Code (DRZ-2026-XXX) or WhatsApp Number (08xxx)...',
      'tracking.btn_search': 'Track Now',
      'tracking.sample_label': 'Sample Code / WhatsApp:',
      'tracking.not_found_title': 'Order Not Found',
      'tracking.not_found_desc': 'Please double check the entered order code or WhatsApp number.',
      'tracking.btn_create_order': 'Create New Order →',
      'tracking.order_code_lbl': 'Order Code (Order ID)',
      'tracking.pay_summary_title': 'Payment Status Summary',
      'tracking.pay_total_lbl': 'Total Bill',
      'tracking.pay_dp_lbl': '50% DP Bill',
      'tracking.pay_paid_lbl': 'Paid Amount',
      'tracking.pay_rem_lbl': 'Remaining Balance',
      'tracking.pay_wa_title': '💬 WhatsApp Payment Confirmation:',
      'tracking.pay_wa_desc': 'Payment method & 50% DP / balance transfer proof can be sent directly to Admin. Contact:',
      'tracking.order_info': 'Order Information',
      'tracking.customer_info': 'Client Details',
      'tracking.spec_info': 'Specifications & Sizes',
      'tracking.payment_status': 'Payment Status',
      'tracking.history_log': 'Tracking History Log',
      'tracking.resi_title': 'Shipping Tracking / AWB Number',
      'tracking.no_resi': 'No AWB Yet (In Production)',
      'tracking.multiple_orders': 'Found {count} Orders for This Number:',

      // admin.html - Header & KPIs
      'admin.badge': 'Unified Management Console',
      'admin.collections_badge': '6 Relational Collections',
      'admin.title': 'Unified Dashboard CRM • ERP • SCM',
      'admin.desc': 'Monitor operational workflows for 12 apparel lines & 7 creative services of Drizzle Project, Kanban integration, MRP, and Finance Ledger.',
      'admin.btn_backup': '⬇ Backup (.JSON)',
      'admin.btn_reset': '🗑 Reset Transactions (Clean Slate)',
      'admin.btn_refresh': '↻ Refresh',

      'admin.kpi_active_title': 'Total Active Orders',
      'admin.kpi_revenue_title': 'Total Revenue Received',
      'admin.kpi_mrp_title': 'Critical Stock Materials',
      'admin.kpi_margin_title': 'Net Profit Margin',

      // admin.html - Tabs & Finance Verification
      'admin.tab_kanban': '📌 Production Kanban (6 Stages)',
      'admin.tab_crm': '👥 CRM Module (Clients & Segments)',
      'admin.tab_scm': '📦 SCM Module (Warehouse, MRP & PO)',
      'admin.tab_finance': '💰 ERP Ledger (Finance & Profit)',
      'admin.tab_tenant': '⚙️ Tenant Settings',
      'admin.fin_income': 'Cash Inflow (DP & Paid)',
      'admin.fin_expense': 'Material Expenses (PO)',
      'admin.fin_receivable': 'Client Receivables (Unpaid/DP)',
      'admin.fin_net': 'Estimated Net Cash',
      'admin.fin_pay_title': '50% DP Verification & Order Receivables',
      'admin.fin_pay_desc': 'Verifying 50% DP moves the order from MENUNGGU_DP to production & automatically records Cash Inflow.',
      'admin.fin_col_order': 'Order Code',
      'admin.fin_col_client': 'Client & Service',
      'admin.fin_col_total': 'Total Bill',
      'admin.fin_col_dp': '50% DP Target',
      'admin.fin_col_paid': 'Paid / Balance',
      'admin.fin_col_status': 'Payment Status',
      'admin.fin_col_action': 'Action',
      'admin.pay_modal_lbl_amount': 'Payment Amount Received (IDR) *',
      'admin.pay_modal_lbl_note': 'Payment Note (Optional)',
      'admin.pay_modal_wa_note': '💬 Payment method & amount confirmed with client via WhatsApp:',
      'admin.pay_modal_btn_save': '✓ Save Payment to ERP Cashbook',
      'admin.pay_modal_btn_cancel': 'Cancel',

      // Kanban Stages (EN)
      'stage.MENUNGGU_DP.name': '1. Awaiting Confirmation',
      'stage.MENUNGGU_DP.desc': 'Order verification & DP payment via WA.',
      'stage.DESIGN.name': '2. Design & Brief',
      'stage.DESIGN.desc': 'Mockup approved & design sign-off.',
      'stage.PRINTING.name': '3. Printing & Embroidery',
      'stage.PRINTING.desc': 'Fabric cutting & precision print/embroidery.',
      'stage.SEWING.name': '4. Sewing & Assembly',
      'stage.SEWING.desc': 'Garment assembly & woven Drizzle labels.',
      'stage.QC.name': '5. Quality Control',
      'stage.QC.desc': 'Steam press & mandatory 1:1 packaging.',
      'stage.SHIPPED.name': '6. Ready to Ship / Completed',
      'stage.SHIPPED.desc': 'Handover / expedition cargo courier.',

      // Statuses & Badges
      'status.MENUNGGU_DP': 'Awaiting DP',
      'status.DESIGN': 'Design',
      'status.PRINTING': 'Print/Embroidery',
      'status.SEWING': 'Sewing/Assembly',
      'status.QC': 'Quality Control',
      'status.SHIPPED': 'Completed/Shipped',
      'status.CANCELLED': 'Cancelled',
      'status.RETURNED': 'Returned',

      'pay.UNPAID': 'Unpaid',
      'pay.DP_50_PAID': '50% DP Verified',
      'pay.DP_PAID': 'DP Verified',
      'pay.LUNAS': 'Fully Paid Verified',

      'seg.BARU': 'New Client',
      'seg.REPEAT': 'Repeat Order',
      'seg.INSTANSI': 'Institution/Corporate',

      // Notifications / Toast
      'toast.sync': 'Data synced in real-time from another tab',
      'toast.backup': 'Backup downloaded successfully ✓',
      'toast.order_created': 'Order created successfully! Code: {code}',
      'toast.lang_changed': 'Language successfully changed to English'
    }
  };

  function getLang() {
    try {
      const stored = localStorage.getItem(DRIZZLE_LANG_KEY);
      if (stored === 'en' || stored === 'id') return stored;
    } catch(e) {}
    return 'id';
  }

  function setLang(lang) {
    if (lang !== 'id' && lang !== 'en') lang = 'id';
    try {
      localStorage.setItem(DRIZZLE_LANG_KEY, lang);
    } catch(e) {}
    document.documentElement.lang = lang;
    updateSwitcherButtons(lang);
    applyTranslations();
    window.dispatchEvent(new CustomEvent('drizzle:langChanged', { detail: { lang } }));
  }

  function t(key, params = {}, fallback = '') {
    const lang = getLang();
    let str = (translations[lang] && translations[lang][key] !== undefined)
      ? translations[lang][key]
      : ((translations['id'] && translations['id'][key] !== undefined) ? translations['id'][key] : (fallback || key));

    if (params && typeof params === 'object') {
      Object.keys(params).forEach(p => {
        str = str.replace(new RegExp('\\{' + p + '\\}', 'g'), params[p]);
      });
    }
    return str;
  }

  function updateSwitcherButtons(lang) {
    const activeClass = ['bg-brand', 'text-white', 'font-bold', 'shadow-xs'];
    const inactiveClass = ['text-muted', 'hover:text-dark', 'font-medium'];

    document.querySelectorAll('.lang-btn-id').forEach(btn => {
      if (lang === 'id') {
        btn.classList.add(...activeClass);
        btn.classList.remove(...inactiveClass);
      } else {
        btn.classList.remove(...activeClass);
        btn.classList.add(...inactiveClass);
      }
    });

    document.querySelectorAll('.lang-btn-en').forEach(btn => {
      if (lang === 'en') {
        btn.classList.add(...activeClass);
        btn.classList.remove(...inactiveClass);
      } else {
        btn.classList.remove(...activeClass);
        btn.classList.add(...inactiveClass);
      }
    });
  }

  function applyTranslations(root = document) {
    // 1. Text elements
    root.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key);
      }
    });

    // 2. HTML elements
    root.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      if (key) {
        el.innerHTML = t(key);
      }
    });

    // 3. Placeholders
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) {
        el.setAttribute('placeholder', t(key));
      }
    });

    // 4. Titles
    root.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key) {
        el.setAttribute('title', t(key));
      }
    });
  }

  function renderSwitcherHTML() {
    return `
      <div class="lang-switcher inline-flex items-center rounded-lg border border-borderCard bg-card p-0.5 text-xs font-mono shadow-sm" title="Pilih Bahasa / Select Language">
        <button type="button" data-lang="id" onclick="window.DrizzleI18n.setLang('id')" class="lang-btn-id px-2 py-1 rounded-md transition font-bold">ID</button>
        <button type="button" data-lang="en" onclick="window.DrizzleI18n.setLang('en')" class="lang-btn-en px-2 py-1 rounded-md transition text-muted hover:text-dark">EN</button>
      </div>
    `;
  }

  function init() {
    const lang = getLang();
    document.documentElement.lang = lang;
    updateSwitcherButtons(lang);
    applyTranslations();
  }

  // Export to window
  window.DrizzleI18n = {
    getLang,
    setLang,
    t,
    applyTranslations,
    updateSwitcherButtons,
    renderSwitcherHTML,
    translations,
    init
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

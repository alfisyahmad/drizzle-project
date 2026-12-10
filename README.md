# Drizzle Project — Integrated CRM, SCM & ERP System (DrizzleOS)

Sistem manajemen operasional terintegrasi berbasis web untuk Drizzle Project (vendor merchandise, konveksi apparel custom, dan creative studio di Surakarta). Seluruh modul terhubung secara real-time menggunakan database relasional di browser (localStorage: drizzle_sim_db_clean_v1).

---

## Ringkasan Modul & Alur Sistem

* **CRM (Customer Relationship):** Auto-segmentasi klien via WhatsApp (Baru, Repeat, Instansi), katalog layanan, form pemesanan mandiri (auto-ID DRZ-2026-XXX & kalkulasi DP 50%), serta pelacakan status real-time 6 tahap.
* **SCM (Supply Chain & Gudang):** Alokasi otomatis bahan baku dan kemasan wajib 1:1 (Polymailer/Box + Thank You Card) dengan buffer +3%, peringatan stok kritis, auto-PO ke vendor (PO-2026-XXX), dan input resi pengiriman.
* **ERP (Produksi & Finance):** Papan Kanban 6 tahap (MENUNGGU_DP → DESIGN → PRINTING → SEWING → QC → SHIPPED, dengan auto-bypass ke QC untuk jasa desain), buku kas otomatis (INCOME/EXPENSE/REFUND), serta 4 KPI eksekutif.
* **Database Lokal (drizzle_sim_db_clean_v1):** Mencakup entitas services, customers, orders, materials, purchaseOrders, financeLedger, dan tenantConfig yang tersinkronisasi otomatis antar-tab.

---

## Kontak & Layanan Resmi

* **WhatsApp Resmi:** +62 895-2295-1860
* **Lokasi Studio:** Surakarta (Solo), Jawa Tengah
* **Layanan Utama:** Kaos Cotton Combed 24s, Hoodie/Crewneck, Kemeja PDH/Workshirt, Totebag/Merchandise Custom, dan Jasa Desain Grafis.
* **Status Data:** Clean slate operasional (0 transaksi awal, dilengkapi fitur reset transaksi & backup JSON).

---

## Struktur Berkas

* **index.html** — Landing page & katalog layanan
* **order.html** — Form pemesanan mandiri
* **tracking.html** — Portal pelacakan pesanan publik
* **admin.html** — Dasbor terpadu (Kanban, CRM, SCM, Finance)
* **assets/** — Aset visual & portofolio
* **js/app.js** — Core engine (Database, MRP, Finance, Sync)
* **js/i18n.js** — Modul dwibahasa (ID/EN) dan state bahasa localStorage
* **js/tracking.js** — Logika stepper & riwayat tracking
* **schema.sql** — Referensi skema database
* **wrangler.json** — Konfigurasi Cloudflare Pages
* **PROMPT.md** — Konteks & profil bisnis Drizzle Project
* **README.md** — Dokumentasi sistem

---

## Tech Stack

* **Frontend:** HTML5 Semantic, Tailwind CSS CDN, Vanilla JavaScript (ES6)
* **Tipografi:** Inter & JetBrains Mono
* **Internasionalisasi (i18n):** Dukungan dwibahasa Indonesia (ID) & Inggris (EN) dengan preferensi tersimpan di localStorage
* **Database & Sync:** Browser localStorage, CustomEvent, dan window.storage
* **Hosting & CI/CD:** GitHub + Cloudflare Pages (auto-deploy)

---

## Fitur Dwibahasa (Bilingual ID/EN)

Aplikasi DrizzleOS dilengkapi fitur pengalih bahasa instan antara Bahasa Indonesia (ID) dan Bahasa Inggris (EN) yang terpasang konsisten pada bilah navigasi seluruh halaman. Pilihan bahasa pengguna tersimpan secara persisten di localStorage (drizzle_lang) sehingga tetap bertahan saat berpindah halaman maupun me-refresh peramban. Seluruh terminologi navigasi, katalog layanan, form pemesanan, papan Kanban, ringkasan tagihan, dan pelacakan pesanan telah diterjemahkan secara natural dan konsisten.

---


## Tim Pengembang (Kelompok 7)

- Alfi Syahrin Ramadhan (068)
- Muhammad Rozaki (078)
- Dewa Arungjiwa Mahardika (093)
- Brocklyn Diga Pratama (080)


---

Status Verifikasi UAT: Seluruh alur logika bisnis CRM, SCM Gudang, ERP Kanban 6-tahap, kalkulasi MRP bahan & kemasan 1:1, serta pelacakan pesanan real-time telah diuji secara menyeluruh dan diverifikasi lulus UAT oleh Muhammad Rozaki.

---

## System Analysis, Business Process & QA Testing Notes
**PIC:** Muhammad Rozaki (`078`) — *System Analysis, Business Process & Testing*

### 1. Business Process Flow (`As-Is` → `To-Be` DrizzleOS)
- **As-Is:** Pencatatan pesanan via chat manual, pengecekan stok bahan & kemasan 1:1 secara terpisah, verifikasi DP 50% manual, dan rekap keuangan/progres belum terpusat.
- **To-Be:** Pemesanan terstruktur di `order.html` (otomatis hitung total & DP 50% + kode `DRZ-2026-XXX`), pemrosesan di `admin.html` (Kanban 6 tahap `MENUNGGU_DP`, `DESIGN`, `PRINTING`, `SEWING`, `QC`, `SHIPPED`, plus `CANCELLED` dan modul CRM, SCM, ERP), serta pelacakan status klien di `tracking.html`.

### 2. End-to-End QA Checklist
- [x] **Order & DP 50% (`order.html`):** Form pemesanan menghitung total tagihan dan DP 50% otomatis, menerbitkan kode `DRZ-2026-XXX`, dan menampilkan opsi transfer contoh / WhatsApp Admin.
- [x] **Kanban & Modul Internal (`admin.html`):** Pesanan baru masuk ke antrean/tahap awal dan dapat dipindahkan lintas tahap produksi hingga `SHIPPED` dengan pembaruan ringkasan CRM, SCM, dan ERP.
- [x] **Pelacakan Status (`tracking.html`):** Pencarian kode `DRZ-2026-XXX` menampilkan status tahapan pesanan terkini secara konsisten.
- [x] **Bilingual & Responsivitas (`ID/EN`):** Switch bahasa ID/EN dan tampilan layout pada berbagai ukuran layar berjalan tanpa error konsol.

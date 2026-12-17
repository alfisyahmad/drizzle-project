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
* **js/app.js** — Core engine (Database, D1 API Sync, MRP, Finance)
* **js/tracking.js** — Logika stepper & riwayat tracking
* **src/worker.js** — Entrypoint Cloudflare Workers & endpoint API D1
* **schema.sql** — Referensi skema database
* **wrangler.json** — Konfigurasi Cloudflare Workers, Assets & D1
* **PROMPT.md** — Konteks & profil bisnis Drizzle Project
* **README.md** — Dokumentasi sistem

---

## Tech Stack

* **Frontend:** HTML5 Semantic, Tailwind CSS CDN, Vanilla JavaScript (ES6)
* **Tipografi:** Playfair Display, Plus Jakarta Sans & JetBrains Mono
* **Database & Sync:** Cloudflare D1 (drizzle-db), Browser localStorage, CustomEvent, dan window.storage
* **Hosting & CI/CD:** GitHub + Cloudflare Workers & Pages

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
- [x] **Order & DP 50% (`order.html`):** Form pemesanan menghitung total tagihan dan DP 50% otomatis, menerbitkan kode `DRZ-2026-XXX`, dan menampilkan opsi transfer BCA `3271282972` / DANA `0895608516600` (a.n `DIFA PUTRA PRADANA`) serta WhatsApp Admin.
- [x] **Kanban & Modul Internal (`admin.html`):** Pesanan baru masuk ke antrean/tahap awal dan dapat dipindahkan lintas tahap produksi hingga `SHIPPED` dengan pembaruan ringkasan CRM, SCM, dan ERP.
- [x] **Pelacakan Status (`tracking.html`):** Pencarian kode `DRZ-2026-XXX` menampilkan status tahapan pesanan terkini secara konsisten.
- [x] **Responsivitas & Konsistensi UI:** Tampilan layout di desktop maupun mobile serta konsistensi antarmuka Bahasa Indonesia berjalan tanpa error konsol.

---

## Trial dan Error Bersama Mitra Lalu Perbaikan

### 1. Alur Pemesanan, DP 50%, dan Konfirmasi WhatsApp
* **Trial bersama mitra:** Menguji alur pemesanan mandiri di order.html mulai dari pemilihan layanan (Apparel, Merchandise, Creative), kalkulasi harga tiering dan DP 50%, penerbitan kode tracking DRZ-2026-XXX, hingga konfirmasi pembayaran via WhatsApp Admin (+62 895-2295-1860).
* **Kendala yang ditemukan:** Modal sukses order awalnya belum menyediakan opsi metode pembayaran yang jelas (antara contoh rekening transfer bank dan pengalihan langsung ke WhatsApp Admin), belum memiliki tombol tutup (ikon silang, klik backdrop, dan tombol Escape), serta sempat mencantumkan label Simulasi UAS. Di sisi admin.html, PIN gate juga sempat menghambat akses cepat saat demo operasional.
* **Perbaikan di DrizzleOS:** Menambahkan tab pilihan Transfer Bank (Contoh) lengkap dengan tombol salin nomor rekening dan nominal DP 50% serta tab Dialihkan ke WhatsApp Admin yang otomatis menyertakan metode bayar pada pesan WA; menambahkan tombol tutup modal dan ringkasan pembayaran di tracking.html; serta menonaktifkan PIN gate di admin.html.

### 2. Sinkronisasi Pesanan Lintas Perangkat dan Cloudflare D1
* **Trial bersama mitra:** Menguji skenario nyata saat klien mengirim pesanan dari perangkat berbeda (order.html), lalu Admin memprosesnya dari perangkat studio (admin.html) dan klien mengecek progres di tracking.html.
* **Kendala yang ditemukan:** Penyimpanan awal berbasis localStorage (drizzle_sim_db_clean_v1) hanya tersinkronisasi antar-tab di browser yang sama sehingga pesanan dari perangkat klien tidak terbaca di perangkat Admin. Pada percobaan awal integrasi Cloudflare D1, Worker sempat gagal terhubung sebelum konfigurasi binding ASSETS dan database_id D1 disesuaikan.
* **Perbaikan di DrizzleOS:** Mengonfigurasi binding Cloudflare D1 (DB menuju drizzle-db) di wrangler.json dan endpoint API pada src/worker.js agar alur order.html, tracking.html, dan admin.html tersinkronisasi terpusat lintas perangkat.

### 3. Logika Bisnis ERP, CRM, dan SCM (Stok & Kemasan 1:1)
* **Trial bersama mitra:** Menguji segmentasi pelanggan otomatis via WhatsApp (Baru, Repeat, Instansi), papan Kanban 6 tahap (MENUNGGU_DP, DESIGN, PRINTING, SEWING, QC, SHIPPED), pesanan jasa desain (DESIGN_ONLY), aturan kemasan wajib 1:1 (Polymailer/Box + Thank You Card), serta pembatalan (CANCELLED) dan retur (RETURNED).
* **Kendala yang ditemukan:** Metrik pelanggan pada CRM sempat tidak ikut diperbarui saat pesanan dibatalkan atau diretur, belum ada idempotency guard untuk mencegah pencatatan ganda, dan layanan desain (DESIGN_ONLY) tidak melewati tahap sablon maupun jahit.
* **Perbaikan di DrizzleOS:** Menambahkan idempotency guard serta sinkronisasi metrik CRM saat cancel/return, auto-bypass langsung ke tahap QC untuk DESIGN_ONLY, alokasi MRP bahan baku dan kemasan 1:1 dengan buffer +3%, penerbitan PO-2026-XXX saat stok kritis, dan pencatatan buku kas otomatis (INCOME, EXPENSE, REFUND) beserta perhitungan margin keuntungan.

### 4. Tampilan Visual, Kontras Warna, dan Konsistensi Bahasa
* **Trial bersama mitra:** Menguji tampilan lookbook hero, katalog layanan, dan keterbacaan komponen di desktop maupun mobile.
* **Kendala yang ditemukan:** Pada eksplorasi beberapa variasi palet warna sempat muncul kontras tombol yang kurang tajam serta entitas HTML (&amp;) yang tercetak ganda pada judul. Selain itu, pada fitur dwibahasa ID/EN sebagian label dinamis masih tampil campur sehingga antarmuka distandarkan penuh ke Bahasa Indonesia.
* **Perbaikan di DrizzleOS:** Menyelaraskan palet krem hangat, espresso (#33302D), dan aksen oranye brand (#FF791D) dengan foto hero full-bleed, membersihkan entitas HTML ganda, dan menstandarkan antarmuka Bahasa Indonesia di seluruh halaman.

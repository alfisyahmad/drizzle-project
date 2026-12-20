# Drizzle Project — Integrated CRM, SCM & ERP System (DrizzleOS)

Sistem manajemen operasional terintegrasi berbasis web untuk **Drizzle Project** (vendor merchandise, konveksi apparel custom, dan creative studio di Surakarta).

## Kontak & Layanan Resmi
- **WhatsApp Resmi:** +62 895-2295-1860
- **Lokasi Studio:** Surakarta (Solo), Jawa Tengah
- **Layanan Utama:** Kaos Cotton Combed 24s, Hoodie/Crewneck, Kemeja PDH/Workshirt, Totebag/Merchandise Custom, dan Jasa Desain Grafis
- **Pembayaran Resmi:** BCA `3271282972` & DANA `0895608516600` (a.n. `DIFA PUTRA PRADANA`)
- **Website Live:** https://drizzle-project.drizzlethelabel.workers.dev/

## Kelompok
- Alfi Syahrin Ramadhan (068)
- Muhammad Rozaki (078)
- Brocklyn Diga Pratama (080)
- Dewa Arungjiwa Mahardika (093)

## Ringkasan Modul
- **CRM (Customer Relationship):** Auto-segmentasi klien via WhatsApp (Baru, Repeat, Instansi), katalog layanan, form pemesanan mandiri (`order.html` dengan kode `DRZ-2026-XXX` & DP 50%), serta pelacakan status real-time (`tracking.html`).
- **SCM (Supply Chain & Gudang):** Alokasi otomatis bahan baku dan kemasan wajib 1:1 (*Polymailer/Box* + *Thank You Card*) dengan buffer +3%, peringatan stok kritis, auto-PO (`PO-2026-XXX`), dan input resi pengiriman.
- **ERP (Produksi & Finance):** Papan Kanban 6 tahap (`MENUNGGU_DP` → `DESIGN` → `PRINTING` → `SEWING` → `QC` → `SHIPPED`, termasuk *bypass* untuk `DESIGN_ONLY`), Catatan Keuangan & HPP, serta sinkronisasi lintas perangkat via Cloudflare Workers & D1 (`drizzle-db`).

## Tech Stack
- **Frontend:** HTML5 Semantic, Tailwind CSS CDN, Vanilla JavaScript (ES6)
- **Tipografi:** Playfair Display, Plus Jakarta Sans & JetBrains Mono
- **Database & Sync:** Cloudflare D1 (`drizzle-db`), `localStorage`, `CustomEvent`, dan `window.storage`
- **Hosting & CI/CD:** GitHub + Cloudflare Workers & Pages

## Struktur Berkas
- `index.html` — Landing page & katalog layanan
- `order.html` — Form pemesanan mandiri
- `tracking.html` — Portal pelacakan pesanan publik
- `admin.html` — Dasbor terpadu (Kanban, CRM, SCM, Finance)
- `assets/` — Aset visual & portofolio
- `js/app.js` — Core engine (Database, D1 API Sync, MRP, Finance)
- `js/tracking.js` — Logika stepper & riwayat tracking
- `src/worker.js` — Entrypoint Cloudflare Workers & endpoint API D1
- `schema.sql` — Referensi skema database
- `wrangler.json` — Konfigurasi Cloudflare Workers, Assets & D1
- `PROMPT.md` — Konteks & profil bisnis Drizzle Project
- `README.md` — Dokumentasi sistem

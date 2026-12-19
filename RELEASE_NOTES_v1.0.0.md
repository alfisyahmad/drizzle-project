## DrizzleOS v1.0.0 — Sistem Informasi Manajemen (UAS SIM)

### Ringkasan Projek
**DrizzleOS** adalah aplikasi web Sistem Informasi Manajemen (ERP, SCM & CRM) untuk vendor custom merchandise **Drizzle Project** (`https://drizzle-project.drizzlethelabel.workers.dev/`), dibangun dengan HTML5, Tailwind CSS, Vanilla JavaScript, Cloudflare Workers/Pages, dan database Cloudflare D1 (`drizzle-db`).

### Fitur Utama
- **Pemesanan & Pembayaran DP 50% (`order.html`):** Pembuatan kode tracking (`DRZ-2026-XXX`), instruksi transfer resmi (BCA `3271282972` & DANA `0895608516600` a.n. `DIFA PUTRA PRADANA`), unggah foto bukti pembayaran, banner status sinkronisasi + kirim ulang ke server, serta tombol **Kirim & Selesai** ke beranda.
- **Pelacakan Real-Time (`tracking.html`):** Pemantauan status verifikasi pembayaran dan tahapan produksi per kode pesanan.
- **Dashboard Admin (`admin.html`):** Papan Kanban Produksi 6 Tahap dengan sinkronisasi lintas perangkat (termasuk dukungan WebView HP & penggabungan pesanan baru agar tidak tertimpa), Direktori Pelanggan (CRM), Gudang & MRP Material (SCM), Catatan Keuangan & HPP + grafik perbandingan bisnis, serta Log Aktivitas.

### Cara Menjalankan Projek
- **Akses Live:** Buka `https://drizzle-project.drizzlethelabel.workers.dev/`.
- **Lokal:**
  1. `git clone https://github.com/alfisyahmad/drizzle-project.git`
  2. `cd drizzle-project`
  3. `npx wrangler dev` (atau jalankan file statis melalui local server).

### Anggota Kelompok
- Alfi Syahrin Ramadhan (068)
- Muhammad Rozaki (078)
- Brocklyn Diga Pratama (080)
- Dewa Arungjiwa Mahardika (093)

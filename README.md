# Meraih Impian
Platform latihan, bank soal, dan tryout untuk pelajar SD–SMK. Next.js App Router, TypeScript, Prisma, PostgreSQL.

## Lokal (Windows CMD / PowerShell)
1. Buat database PostgreSQL `meraih_impian`, salin `.env.example` menjadi `.env`, dan sesuaikan `DATABASE_URL`.
2. `npm ci`
3. `npx prisma migrate deploy` (backup database terlebih dahulu untuk instalasi yang sudah berisi data).
4. Isi `SEED_ADMIN_PASSWORD` minimal 12 karakter lalu `npx prisma db seed`. Jika sebelumnya menggunakan password default, set `SEED_ROTATE_ADMIN=true` saat menjalankan seed, lalu ubah kembali ke false. Data contoh hanya dibuat bila `SEED_DEMO_DATA=true`.
5. `npm run dev` dan buka http://localhost:3000.

## Validasi
`npm run typecheck`, `npm test`, `npm run lint`, `npm run build`.
GitHub Actions menguji migrasi pada PostgreSQL bersih serta menjalankan pemeriksaan kode.

## Upgrade database dan rollout
- Buat backup PostgreSQL yang diuji pemulihannya; jangan menjalankan `migrate reset` pada data hidup.
- Migrasi menambahkan snapshot soal dan batas waktu. Hasil lama di-backfill memakai data soal yang masih tersedia; perubahan historis yang terjadi sebelum rilis tidak bisa dipulihkan. Sesi lama berbasis cookie HMAC sengaja tidak berlaku; pengguna login kembali.
- Paket lama menjadi PRACTICE. Admin dapat menetapkan jenis TRYOUT melalui editor paket. Sesi lama yang sedang berlangsung mempertahankan deadline lama.
- Seed admin tidak lagi mempunyai kata sandi bawaan. Rotasikan password yang pernah menggunakan default.
- Konfigurasikan APP_URL HTTPS untuk sitemap/metadata dan tautan akun. Verifikasi email dan pemulihan password memerlukan RESEND_API_KEY dan MAIL_FROM dengan domain yang sudah diverifikasi. Tanpa konfigurasi tersebut fitur pengiriman email tidak aktif.
- Gambar soal disimpan di database, maksimal 500 KB per gambar; hanya PNG/JPEG/WebP, tidak menerima SVG. Untuk volume besar, pindahkan media ke object storage dan terapkan kebijakan retensi media.
- Rate limit login berdasarkan email menggunakan tabel database. Tambahkan rate limit IP di reverse proxy/CDN produksi untuk mengatasi percobaan terhadap banyak akun. Jadwalkan pembersihan rate_limits, auth_sessions, account_tokens yang kedaluwarsa.
- Admin dapat mengimpor CSV per mata pelajaran maksimal 200 soal; semua hasil impor berstatus REVIEW. Template dapat diunduh lewat halaman Impor. Export laporan hanya dapat diakses admin.
- Kebijakan privasi dan syarat penggunaan adalah draf awal yang perlu ditinjau, termasuk kontak, persetujuan orang tua/wali, retensi dan mekanisme penghapusan data sebelum peluncuran.
- Monetisasi/pembayaran belum diaktifkan; memerlukan pilihan model bisnis, konfigurasi provider, dan kebijakan operasional.

## Backup
Gunakan `pg_dump -Fc -d meraih_impian -f meraih_impian.backup` dengan kredensial lokal yang dikonfigurasi secara aman. Uji pemulihan di database terpisah menggunakan `pg_restore`. Simpan backup terenkripsi di luar repository.

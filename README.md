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
- Admin dan guru dapat mengimpor XLSX/CSV per mata pelajaran maksimal 200 soal; semua hasil impor berstatus REVIEW. Template dapat diunduh lewat halaman Impor. Export laporan dan bank soal seluruh pengguna hanya dapat diakses admin.
- Kebijakan privasi dan syarat penggunaan adalah draf awal yang perlu ditinjau, termasuk kontak, persetujuan orang tua/wali, retensi dan mekanisme penghapusan data sebelum peluncuran.
- Semua paket latihan, materi, dan tryout gratis. Pembayaran serta pembatasan voucher/premium tidak diaktifkan.

## Backup
Gunakan `pg_dump -Fc -d meraih_impian -f meraih_impian.backup` dengan kredensial lokal yang dikonfigurasi secara aman. Uji pemulihan di database terpisah menggunakan `pg_restore`. Simpan backup terenkripsi di luar repository.

## Perluasan fitur (29 Desember 2026)
- Guru: edit soal sendiri yang belum terbit, susun paket draf, dan lihat ringkasan hasil hanya dari siswa yang ditugaskan admin. Penugasan dan nonaktif/aktif pengguna tersedia pada halaman edit pengguna.
- Tryout: jadwal buka/tutup WIB, batas percobaan, deadline server, peringkat anonim berdasarkan skor terbaik, dan pembahasan ditahan sampai jadwal berakhir. Sesi yang sudah dimulai tidak diubah; gunakan paket baru untuk perubahan konten/jadwal. Ranking hanya menghitung peserta STUDENT pada tryout baru.
- Impor: template XLSX/CSV, validasi dan preview, impor atomik dengan maksimal 200 soal. Formula spreadsheet ditolak. Rumus matematika dalam soal/opsi/pembahasan ditulis seperti `\(\frac{1}{2}\)` atau `\[x^2+1\]`.
- Favorit soal terpisah dari favorit paket. Mekanisme premium/voucher lama sekarang nonaktif; catatan historis tetap tersimpan.
- Bank soal awal: setelah seed jenjang, set `SEED_REVIEW_BANK=true` dan jalankan `npm run seed:bank`. Ini menambah 120 soal matematika orisinal SD–SMK sebagai DRAFT (tidak menerbitkan atau menimpa soal yang sudah diedit). Target 5.000 soal tetap perlu produksi dan review bertahap.
- Jalankan `npx prisma migrate deploy` setelah backup. Jika production menggunakan proses otomatis, konfigurasikan HTTPS, akun email, kebijakan data siswa, dan pemeriksaan akses. Tryout bukan ujian dengan proctoring; jangan memakai ulang soal yang pembahasannya sudah terbuka pada tryout kompetitif.
- Untuk finalisasi tryout kedaluwarsa saat peserta offline dan pembersihan sesi, jalankan POST `/api/maintenance` setiap beberapa menit dari scheduler dengan header `Authorization: Bearer <CRON_SECRET>` (secret acak minimal 32 karakter). Endpoint tidak aktif bila secret tidak diatur. Akses dashboard/riwayat sendiri juga menyelesaikan sesi kedaluwarsa.

## Materi gratis dan review konten
- Setelah backup, jalankan `npx prisma migrate deploy` dan `npx prisma generate`. Migrasi free-learning menambah materi dan laporan soal, serta membuka seluruh paket yang sebelumnya premium. Tidak ada tabel data lama yang dihapus.
- Untuk menambahkan konten awal, jalankan `npm run seed:learning`. Script ini menyiapkan 27 modul dan 81 soal baru dengan contoh/pembahasan pada 15 kombinasi jenjang/kelas SD–SMK. Konten lama tidak diperbarui. Seed dapat dipanggil ulang; soal dan materi yang sudah tersedia dilewati. Penempatan kelas bersifat usulan, bukan pemetaan kurikulum resmi. Semua konten baru berstatus REVIEW.
- Admin membuka **Materi**, membaca isi dan memilih status PUBLISHED. Guru hanya dapat mengajukan/mengedit materi miliknya yang belum terbit; admin memberikan catatan melalui status DRAFT.
- Admin membuka **Moderasi soal** untuk meninjau soal yang sudah terbit, menarik soal bermasalah menjadi DRAFT dengan catatan, atau menerbitkan draf. Guru dapat menerbitkan dan menyusun paket sendiri sesuai penugasan.
- Siswa melaporkan kesalahan dari halaman hasil miliknya setelah pembahasan tersedia. Admin memeriksa laporan pada **Laporan soal** dan mencatat penyelesaian. Perbaikan konten tidak mengubah snapshot/nilai sesi terdahulu.
- Konten starter 120 soal matematika pada `seed:bank` tetap tersedia terpisah; tidak ada kewajiban menambah dataset tersebut jika sudah ada.

## Impor soal guru
- Buka menu **Impor Soal** di dashboard guru (`/guru/impor`). Unduh template XLSX atau CSV, pilih jenjang, kelas, mata pelajaran, serta topik opsional. Hapus atau ganti baris contoh. Maksimal 200 soal / 500 KB per file.
- Periksa preview opsi dan kunci; saat dikonfirmasi, server memvalidasi ulang dan menyimpan seluruh file secara atomik sebagai DRAFT atau PUBLISHED sesuai pilihan, dengan guru yang login sebagai penulis. Duplikasi menolak seluruh file. Guru hanya dapat mengekspor soal miliknya dalam penugasan aktif, bukan data admin.
- Riwayat menampilkan tanggal dan jumlah setiap impor sukses dari audit log milik guru yang login. Periksa status publikasi masing-masing soal pada menu Manajemen Soal.

## Navigasi dashboard
- Admin, guru, dan siswa memakai sidebar dan headbar yang sama sesuai perannya. Kelompok menu dapat dibuka/tutup; halaman aktif membuka kelompok terkait. Pada HP, gunakan tombol menu untuk melihat sidebar.
- Klik avatar di headbar untuk profil, bantuan, beranda website, dan keluar. Halaman profil tetap berada dalam dashboard. Pengaturan kelas dan target soal hanya ditampilkan untuk siswa.
- Dashboard admin menampilkan ringkasan dan tindak lanjut. Daftar konten lama tetap tersedia melalui `/admin?tab=packages`, `/admin?tab=questions`, dan `/admin?tab=users`. Mode mengerjakan latihan tetap bebas dari sidebar.

## Kelas bimbingan dan UX (30 Desember 2026)
- Backup database lama, kemudian `npx prisma migrate deploy` dan `npx prisma generate`. Dua migrasi baru bersifat aditif: kelas/tugas/notifikasi/progres materi dan foto profil. Tidak ada dependency baru.
- Admin menugaskan siswa lewat **Pengguna → edit guru**. Guru membuka **Bimbingan → Kelas bimbingan**, memilih anggota yang sudah ditugaskan (maksimal 100 siswa per kelompok), dan membuat tugas dari paket latihan PUBLISHED. Guru tidak dapat mencari atau menambahkan siswa di luar penugasan admin.
- Tugas memakai snapshot soal saat dikirim dan daftar penerima saat diterbitkan. Mengubah anggota kelas tidak mengirim ulang tugas lama. Menghapus penugasan siswa pada admin mencabut akses guru/siswa terhadap tugas terkait, tetapi hasil latihan yang sudah dikerjakan siswa tetap tersimpan. Perubahan role juga mencabut relasi yang tidak lagi sesuai.
- Siswa melihat tugas di **Tugas saya** dan notifikasi di ikon lonceng. Tenggat menggunakan WIB; tiap tugas punya satu sesi khusus, terpisah dari latihan mandiri. Jawaban tertunda setelah tenggat tidak dihitung; scheduler yang sudah ada menyelesaikan sesi kedaluwarsa. Tugas dapat dibatalkan sebelum ada percobaan. Tugas merupakan latihan formatif (bukan ujian tertutup); hanya paket latihan terbit yang boleh dipakai, dan jika paket/soal dicabut sebelum siswa mulai, siswa diminta menghubungi guru.
- Guru dapat melihat hasil tugas, mengekspor CSV dan melihat riwayat siswa aktif yang ditugaskan. Admin dapat memfilter laporan dan ekspor CSV/XLSX dengan filter sama. Siswa dapat memfilter riwayat latihan, menandai materi selesai dan menerima pengumuman. Notifikasi internal diperbarui saat navigasi/revalidasi (bukan push realtime atau email).
- Manajemen soal guru menggunakan daftar dengan filter/pagination, editor terpisah, pilihan jenjang/kelas/pelajaran/topik yang saling terkait, draf/terbit, toolbar formula KaTeX, dan upload gambar opsional 500 KB. Guru dapat mengedit soal miliknya dalam cakupan penugasan, termasuk soal terbit. Editor mendukung pilihan ganda, pilihan ganda kompleks, benar/salah, dan isian singkat.
- Foto profil opsional 500 KB PNG/JPEG/WebP, ditampilkan hanya untuk pemilik akun dan dilayani endpoint autentikasi tanpa cache, dapat dihapus kapan saja. Jangan mengunggah data pribadi anak sebagai gambar soal publik.
- Admin dapat mengirim pengumuman internal ke guru/siswa aktif melalui Pengaturan Website, dengan konfirmasi penerima. Rate limit 3 kiriman/jam. Siapkan IP rate-limit, HTTPS, konfigurasi email, backup berkala, monitoring, kajian privasi dan scheduler di lingkungan produksi.
- CI menguji constraint kepemilikan kelas, penerima dan satu percobaan tugas dengan `RUN_DB_INTEGRATION=1 node --import tsx --test tests/guided-learning.integration.ts` (hanya database tes yang telah di-seed dan dimigrasi).

### Soal campuran, latihan acak, dan jadwal
- Setelah mengambil perubahan, jalankan `npx prisma migrate deploy` dan `npx prisma generate`. Migrasi mempertahankan data lama; soal lama menjadi pilihan ganda.
- Admin dan guru dapat memilih pilihan ganda (A–D, E opsional), pilihan ganda kompleks (minimal dua kunci), benar/salah, dan isian singkat. Penilaian kompleks harus tepat seluruh pilihan. Untuk isian, alternatif dipisahkan `|`; perbedaan kapital dan spasi tidak memengaruhi penilaian, tetapi tidak ada penilaian semantik.
- Template CSV/XLSX baru memiliki `questionType` dan `optionE` setelah kolom lama. Untuk kompleks gunakan kunci seperti `A,C`; benar/salah gunakan A/B; isian gunakan teks jawaban, kosongkan opsi. Template lama tetap dibaca.
- Siswa dapat membuat latihan acak gratis dari soal Published berdasarkan pelajaran, topik, kesulitan, semester, kurikulum, dan jumlah (1–30). Selesaikan sesi acak sebelumnya sebelum memulai sesi baru. Sesi pribadi bukan paket publik; snapshot memastikan hasil tetap konsisten. Soal pada tryout Published yang belum berakhir atau tanpa tanggal berakhir tidak masuk generator.
- Agenda tryout menggunakan WIB dan dapat ditelusuri per bulan serta status.
- Tambahan 60 soal orisinal campuran (15 kombinasi jenjang/kelas), tanpa klaim kesesuaian kurikulum resmi: set `SEED_REVIEW_BANK=true` lalu jalankan `npm run seed:mixed` setelah data master tersedia. Soal baru berstatus DRAFT, tidak menimpa soal yang sudah ada. Total dataset starter: 261 soal jika seluruh seed dijalankan. Target 5.000 masih memerlukan penulisan dan review bertahap.

### Pilihan massal soal
- Di Admin → Moderasi soal, gunakan **Pilih semua di halaman ini** atau **Pilih semua ... sesuai filter**, lalu terbitkan atau kembalikan untuk revisi dengan catatan yang sama. Filter kode/isi dan topik tetap berlaku.
- Di Guru → Manajemen soal, pilih **draf milik sendiri** untuk diajukan ke admin atau dihapus. Soal yang telah diajukan atau terbit tidak dapat diproses guru melalui fitur massal.
- Maksimal 5.000 soal per operasi; pemilihan seluruh filter memuat ID dan versi terbaru, sedangkan versi soal yang sudah tampil tetap dipertahankan. Jika versi/status/kepemilikan berubah, soal tersebut dilewati. Konfirmasi diperlukan; perpindahan halaman/filter mengosongkan pilihan. Soal yang terhubung dengan paket, tugas, atau riwayat siswa tidak dihapus.
- Proses dilakukan dalam transaksi dan dicatat per soal di audit log. Notifikasi hasil massal dikelompokkan per penerima.


## Penugasan guru & kode soal otomatis

- Admin → Pengguna → Tambah/Edit guru: pilih seluruh kurikulum (termasuk data master baru) atau pilih mata pelajaran berdasarkan jenjang dan kelas. Pelajaran Umum mencakup semua kelas dalam jenjangnya. Akses terbatas kosong berarti belum memiliki penugasan.
- Migrasi mempertahankan akses penuh guru lama, mengubah antrean soal REVIEW menjadi DRAFT tanpa publikasi otomatis, dan mempertahankan kode lama. Guru baru tidak mendapat akses sebelum dipilih admin.
- Guru mengelola soal sendiri, memilih DRAFT/PUBLISHED, mengimpor Excel/CSV, menerbitkan massal, dan membuat paket latihan/tryout. Paket dengan riwayat pengerjaan tidak boleh diubah isinya. Soal yang ditarik ke draf membuat paket terkait tidak tersedia bagi peserta baru sampai diterbitkan kembali; snapshot riwayat tetap utuh.
- Kode baru dibuat dari sequence PostgreSQL dengan format MI-JENJANG-NOMOR. Template impor baru tanpa kolom code. Template lama diterima, kode manual diabaikan. Impor hanya menambah soal; isi yang sama dalam satu mata pelajaran atau dalam file ditolak seluruhnya. Kode export membantu mencari/mengedit soal yang sudah ada melalui web.
- SweetAlert2 menampilkan hasil dari server dan konfirmasi aksi destruktif di tengah layar. Tombol mutasi tetap terkunci saat request berlangsung.
- Setelah pull perubahan ini: hentikan dev server, jalankan `npm ci`, `npx prisma migrate deploy`, dan `npm run dev`. Back up database sebelum migrasi.

## Penyempurnaan pembelajaran (31 Desember 2026)

- Semua fitur tetap gratis. Admin menjaga data master: penghapusan data yang masih direferensikan dan pemindahan induk master yang masih dipakai diblokir.
- Guru dapat menerbitkan materi miliknya sesuai penugasan kurikulum. Admin tetap dapat mengawasi. Duplikasi soal/paket menghasilkan draf dengan kode baru, tanpa membawa riwayat, jadwal, atau peserta lama.
- Pembahasan hasil memperlihatkan pilihan siswa, kunci dan penjelasan berdasarkan snapshot. Cetak hasil melalui dialog browser (termasuk simpan PDF); pembahasan tryout berperingkat tetap mengikuti waktu rilis. Analisis soal, analisis topik, remedial, diagnostik, dan agenda tersedia melalui dashboard. Analisis topik memakai maksimal 2.000 jawaban terbaru dan data master saat ini.
- Admin → Pengguna → Impor akun/penugasan: unduh template sesuai jenis impor. Akun hanya siswa/guru (maks. 30 per file, kata sandi awal berbeda minimal 12 karakter). Penugasan siswa atau kurikulum maksimal 200 baris. Impor bersifat atomik. File akun berisi kata sandi awal: simpan aman, distribusikan individual, lalu hapus setelah digunakan. Guru baru tetap perlu ditugaskan.
- Form soal memulihkan draf teks/math dalam tab browser selama maksimal 24 jam. Tidak termasuk file gambar yang baru dipilih; tidak menyimpan ke server sebelum tombol Simpan ditekan. Profil menampilkan sesi login aktif dan memungkinkan mencabut sesi lain.
- Pusat bantuan menyediakan FAQ dan tiket internal. Pengingat tugas dikirim saat endpoint maintenance berjalan, maksimal 24 jam sebelum tenggat, sekali per penerima. Jadwalkan endpoint maintenance menggunakan CRON_SECRET yang sudah dikonfigurasi; tanpa scheduler tidak ada pengingat otomatis.
- Upgrade: backup database, pull branch, `npx prisma migrate deploy`, `npx prisma generate`, `npm run dev`. Tidak ada paket npm baru pada pembaruan ini.
- Tambahan opsional 21 materi dan 84 soal orisinal beragam jenjang. PowerShell: `$env:SEED_REVIEW_BANK="true"` lalu `npm run seed:expanded`. Seed tidak menimpa konten lama dan tidak menerbitkan otomatis. Guru/admin harus memeriksa penempatan kelas, materi, kunci, dan pembahasan. Target 5.000 soal berkualitas masih memerlukan penulisan dan review.
- Pengujian database: gunakan database tes terpisah, migrasikan dan seed dahulu; jalankan `RUN_DB_INTEGRATION=1 node --import tsx --test --test-concurrency=1 tests/*.integration.ts` (sintaks shell bash; set variabel lingkungan secara terpisah di PowerShell). Jangan jalankan terhadap database produksi.

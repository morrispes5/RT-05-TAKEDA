# Keputusan dan ADR

## Prioritas sumber

1. Instruksi langsung terbaru pemilik.
2. Kebutuhan bisnis yang terverifikasi dari diskusi/logbook.
3. Baseline frontend yang diterima dan handoff terbaru.
4. Keputusan rekayasa v1 dalam paket ini.
5. Dokumen/asisten lama yang belum terverifikasi.

Konflik tidak diselesaikan dengan menyalin keputusan lama yang tampak paling teknis. SQLite/Drizzle/web-only pernah muncul dalam rancangan lama, tetapi paket kini mengikuti permintaan eksplisit website+mobile+REST API+Neon+Redis+Hostinger.

## Kebutuhan produk dipertahankan

| ID | Keputusan | Dasar |
| --- | --- | --- |
| P01 | Nama RT05 TAKEDA | Nama final proyek |
| P02 | Website publik tanpa akun, layanan warga mobile | Logbook 2 dan diskusi |
| P03 | Iuran Rp75.000/rumah/bulan, offline, tanpa gateway | Koreksi eksplisit pembayaran |
| P04 | Pengurus admin setara | Logbook 2/diskusi |
| P05 | Akun tambahan approval dan link keluarga/rumah | Logbook 2 |
| P06 | Token 6 digit acak dan rotasi | Logbook 2/diskusi |
| P07 | Anonim ke warga, terlihat admin | Logbook 2/diskusi |
| P08 | Arsip/audit/transparansi/histori ≥12 bulan | Logbook 2/diskusi |
| P09 | Approved frontend dipertahankan; CMS Artikel/Dokumentasi | Handoff repo terbaru |
| P10 | Paket konteks dan milestone dikirim di chat, tidak edit GitHub pada sesi desain | Instruksi 10 Oktober 2026 |
| P11 | Domain morriz.tech | Koreksi typo pemilik 10 Oktober 2026 |
| P12 | Jumlah developer tidak membatasi rancangan | Koreksi pemilik |
| P13 | Vercel tetap preview; production di subdomain morriz.tech (rancangan takeda.morriz.tech) pada VPS Hostinger | Instruksi pemilik di sesi M01, 10 Oktober 2026 |
| P14 | Pemilik menawarkan akses panel Hostinger/DNS lewat Chrome dan emulator Android untuk tahap berikutnya | Instruksi pemilik di sesi M01; dipakai pada M04/M05 dengan konfirmasi per tindakan eksternal |
| P15 | Kerjakan semampunya lintas milestone dengan izin VPS/Docker/PC; hemat SSD; desain mobile boleh kolaborasi Google Stitch | Instruksi pemilik sesi 3, 10 Oktober 2026 |
| P16 | Codex mengoordinasikan Claude Code, Grok, dan Kimi dengan ownership terpisah; selesaikan satu tahap dan gate sebelum maju, checkpoint bila limit atau listrik mati | Instruksi pemilik 11 Oktober 2026; mempersempit eksekusi serentak P15. Rencana di COORDINATION.md |
| P17 | Target lanjutan sampai M05 secara bertahap; cocokkan dengan planning dan Drive capstone, laporkan setiap perbedaan; tidak membuka seluruh roadmap dalam satu hari | Instruksi pemilik terbaru 11 Oktober 2026 |
| P18 | Buka M06 lalu M07 setelah M06 passed; akun utama langsung aktif dengan keluarga belum_verifikasi, tambahan menunggu persetujuan; rumah existing tidak auto-merge; email menggunakan password aplikasi tanpa Google OAuth; album tambahan sekarang; laporan pada satu folder Drive; SMTP harus terbukti sampai inbox; production/data nyata tertahan insiden credential | Rencana pemilik yang diminta diimplementasikan12 Oktober2026; memperluas batas P17 secara bertahap |
| P19 | Lanjutkan sampai M06 dan M07 melalui Orca; andalkan Claude Code untuk backend/database serta Grok untuk mobile/build/infrastruktur, Codex membantu Chrome dan koordinasi. Pemilik mengotorisasi pengelolaan akun existing GitHub, Vercel, Drive, dan VPS Hostinger dalam lingkup ini. Kimi Code memperbarui dokumentasi manusia di folder Drive Capstone/Tugas dan Project existing: user flow, use case, diagram, layar nyata, alasan dan perbandingan perubahan. Credential tetap privat; gate M06 sebelum M07 dan batas data sintetis/production tetap berlaku. | Instruksi langsung pemilik setelah pemulihan sesi12 Oktober2026 |
| P20 | Database tetap PostgreSQL. Tambah satu PostgreSQL gratis kedua (penyedia lain selain Neon dengan plugin di Claude; dipilih Supabase Free, jeda 7 hari dimitigasi sinkron + pemantau) sebagai cadangan agar kuota/gangguan Neon tidak mematikan aplikasi. Risiko yang sepadan diterima. Perawatan arsitektur ini diserahkan ke agent (Claude Code dan agent berikutnya). | Instruksi langsung pemilik 18 Oktober 2026; dirinci di ADR29 |

## ADR rekayasa v1

### ADR01 — Modular monolith dan empat komponen

Status: dipilih untuk eksekusi v1.
website/mobile/rest-api/docs pada satu Git repository; infra/ untuk dukungan.
Laravel API memiliki domain/database; web mempunyai shell renderer saja.
Alasan: mempertahankan frontend, mengurangi duplikasi bisnis, deploy terpisah tanpa microservices.

### ADR02 — Stack

Laravel 13/Eloquent/PostgreSQL Neon, Blade/Tailwind existing, Flutter Android.
Flutter adalah pilihan rekayasa paket ini; handoff sebelumnya belum menetapkan framework.
Redis queue/cache dan Docker Hostinger. Tidak memakai Express/Nest atau database bisnis kedua.
Versi pasti dipin setelah kompatibilitas diverifikasi; tidak mengubah lockfile accepted untuk mengejar versi terbaru.

### ADR03 — Same-origin API

Host takeda.morriz.tech, API /api/v1, csrf route ke API.
Alasan: menyederhanakan cookie/CSRF/CORS CMS dan konfigurasi mobile.
Staging host/data/secrets terpisah. Host ini rancangan; belum klaim DNS telah aktif.

### ADR04 — Auth

Sanctum bearer per device mobile; cookie session+CSRF CMS.
API role/status policy selalu menjadi otoritas. Tidak menggunakan Neon Auth tambahan pada v1; Neon hanya database untuk arsitektur ini.
Token registrasi bukan API token.

### ADR05 — Keuangan sinkron dan immutable

DB transaction/row locks/constraints/idempotency untuk offline payment.
V1 full-month settlement; partial/overpay ditolak karena kebijakannya belum disepakati.
Koreksi reversal/replacement, kas signed entries, audit.
Alasan: menjaga rekam asal dan mencegah retry/concurrency menggandakan uang.

### ADR06 — Redis+outbox

Antrean dan cache terpisah. Outbox durable di Postgres, jobs at-least-once, consumer idempotent.
Payment commit tidak bergantung push/email sukses.
Polling outbox tiap menit dapat menahan compute Neon tetap aktif; evaluasi biaya/interval setelah pengukuran. Jangan menjanjikan scale-to-zero sambil rutin mengakses DB.

### ADR07 — Storage

VPS persistent volume + offsite encrypted backup; filesystem adapter memudahkan pindah ke S3 bila kebutuhan muncul.
Private upload terlebih dahulu; publik hanya published media. Tidak menambah MinIO/S3 berbayar untuk mulai.

### ADR08 — Android first

Satu aplikasi warga/pengurus; APK signed melalui HTTPS. iOS/Play Store lanjutan.
Runtime Flutter berada di HP; VPS menyediakan layanan dan artifact download.

### ADR09 — Iterasi dan staging awal

M00 baseline +16 milestone lanjutan. Staging fondasi M04, production M16.
Gate berdasarkan perilaku nyata, bukan jumlah developer/jumlah LOC.

### ADR10 — Batas administratif v1

Akun utama dapat mengedit keluarga sendiri, tambahan memakai layanan setelah approval.
Grant admin hanya operator command; seluruh admin aplikasi hak setara.
House billing start/enabled manual; tidak menghapus tunggakan ketika penghuni pindah.
Detail ini dipilih sebagai default terbatas, bukan diklaim persetujuan mitra baru.

### ADR11 — Migrasi monorepo dengan git mv di repository asal

Tanggal/status: 10 Oktober 2026, diterapkan pada M01.
Keputusan: frontend dipindah ke `website/` dengan `git mv` di repository `morrispes5/RT-05-TAKEDA`, bukan ZIP/subtree ke repo baru. Dokumentasi frontend ke `docs/website/`, workflow ke `.github/workflows/website.yml` (working-directory `website`), pemeriksaan repo di `.github/workflows/repo.yml`.
Alasan: Git history dan release tag tetap satu; `git log --follow` tetap bekerja; tidak ada `.git` bersarang.
Terdampak: semua perintah web dijalankan dari `website/`; `scripts/package-frontend.ps1` kini mengarsipkan subtree `website/` dengan prefix ZIP `web/` yang sama.

### ADR12 — Jembatan vercel.json root selama transisi

Tanggal/status: 10 Oktober 2026, sementara.
Keputusan: `website/vercel.json` kanonik (`outputDirectory: preview`). `vercel.json` root (`outputDirectory: website/preview`) dipertahankan sampai pemilik mengubah Root Directory proyek Vercel menjadi `website`; `infra/scripts/check-repo.mjs` menjaga kesetaraan keduanya.
Alasan: M01 tidak boleh mengubah integrasi Vercel eksternal, tetapi merge ke `main` tidak boleh memutus preview live.
Penghapusan: setelah Root Directory diubah dan `check-live` lulus, hapus file root dalam PR terpisah. Instruksi: docs/website/VERCEL_ROOT.md.

### ADR13 — Neon: satu project, branch per lingkungan, role runtime via SQL

Tanggal/status: 10 Oktober 2026, diterapkan M02 (dev).
Keputusan: project Neon `rt05-takeda` (id raspy-sky-23605923, aws-ap-southeast-1, Postgres 17, paket gratis) dibuat atas persetujuan pemilik di sesi M02. Branch `production` (default, kosong sampai M16) dan `dev` (sintetis). Staging dibuat sebagai branch terpisah pada M04. Role `rt05_owner` = pemilik schema/migration (endpoint direct); role `rt05_app` = runtime DML (endpoint pooled), dibuat lewat SQL agar bukan anggota `neon_superuser`. Hak runtime berasal dari satu sumber `infra/sql/grant-runtime-role.sql`.
Alasan: isolasi data/credential per branch tanpa layanan berbayar; least privilege runtime. Production dapat dipindah ke project terpisah lewat ADR bila kuota/isolasi menuntut.
Catatan: Neon menolak verifier SCRAM pada CREATE ROLE ("only supports plaintext passwords"); password acak dikirim lewat TLS dan tidak dicetak.

### ADR14 — Pooler Neon tanpa named prepared statement

Tanggal/status: 10 Oktober 2026, diterapkan M02.
Trigger: `rt05:db-smoke` di endpoint pooled gagal 25P02 — pdo_pgsql mengirim DEALLOCATE SQL yang ditolak PgBouncer mode transaksi.
Keputusan: `PGSQL_ATTR_DISABLE_PREPARES=true` untuk kedua koneksi; parameter tetap terpisah (PQexecParams), bukan emulasi string. Tes CI memastikan `pg_prepared_statements` tetap 0 pada koneksi direct.

### ADR15 — TLS verify-full dan CA bundle

Tanggal/status: 10 Oktober 2026, diterapkan M02.
Keputusan: staging/production wajib `sslmode=verify-full` + `sslrootcert`; `/health/ready` (503 misconfigured) dan `rt05:db-smoke` gagal tertutup bila tidak. Parameter URL Neon mengalahkan env, sehingga kebijakan diperiksa pada konfigurasi akhir (`TlsPolicy`). PHP Windows tidak mendukung `sslrootcert=system`; dev Windows memakai salinan CA bundle pada path tanpa spasi.
Bukti: CA asli tersambung; CA palsu ditolak "certificate verify failed"; tanpa TLS ditolak Neon.

### ADR17 — Nama tabel domain mengikuti ERD v1.1 tim

Tanggal/status: 10 Oktober 2026, diterapkan M06–M12.
Trigger: ERD v1.1 (31 tabel, Drive "ERD RT 05 TAKEDA (CAPSTONE PROJECT)") ditemukan; DATABASE.md mewajibkan rekonsiliasi.
Keputusan: tabel domain memakai nama ERD v1.1 (akun, rumah, keluarga, warga, penghunian, pengaduan, aspirasi, tagihan_iuran, pembayaran_iuran, alokasi_pembayaran, transaksi_kas, notifikasi, dst). Penyesuaian rekayasa: rupiah bigint (bukan decimal), status tagihan eksplisit, pembalikan pembayaran (bukan edit), sequence nomor bukti, token terenkripsi + digest, akun.jenis utama/tambahan, permohonan_akun menyimpan nama/alamat diajukan. Tabel operasi (audit_logs, outbox_events, idempotency_requests, system_settings, failed_jobs) tetap nama Inggris; audit_logs ≙ audit_log ERD. Konten publik (profil_rt, pengurus_rt, fasilitas, artikel, album_galeri, foto_galeri) menyusul M13. Path API mengikuti docs/API.md (Inggris), field JSON mengikuti kolom (Indonesia).

### ADR18 — Deploy VPS di belakang proxy Coolify existing

Tanggal/status: 10 Oktober 2026.
Keputusan: stack RT05 (gateway Caddy, api/worker/scheduler/migrate FrankenPHP, web FrankenPHP, Redis) dijalankan sebagai project Compose sendiri yang menempel ke Traefik Coolify lewat label (jaringan `coolify`), bukan proxy kedua di 80/443. Dipicu panel Coolify :8000 tidak terjangkau dan akses shell agent ditolak; deploy dijalankan pemilik dengan `infra/scripts/deploy-vps.sh`. Credential tidak pernah diketik agent ke form web.
Media upload memakai volume `api-storage` (backup offsite masih M16).

### ADR19 — Hemat disk PC pengembang

Tanggal/status: 10 Oktober 2026, instruksi pemilik.
Keputusan: tidak memasang WSL2/Docker di PC; tes Postgres/Redis/Docker di GitHub Actions. Flutter SDK ramping (Android saja, 1,4 GB) di C:\Users\USER\dev\flutter; APK dibangun di CI (artifact) lalu dipasang ke emulator dengan adb.

### ADR16 — Tabel users ditunda ke M06

Tanggal/status: 10 Oktober 2026, diterapkan M02.
Keputusan: migration default Laravel (users/sessions/cache/jobs bigint) dihapus. users UUID dengan role/status dibuat M06; `audit_logs.actor_id` dan `idempotency_requests.actor_id` mendapat FK pada migration M06. Sesi/cache/queue memakai Redis (M03), bukan tabel database.

### ADR21 — Foto pengaduan M08: unggah bersama laporan, proses di worker-media

Tanggal/status: 14 Oktober 2026, diterapkan pada branch M08.
Trigger: gate M08 (worker mencapai ready, retry aman, spoof/oversized/foreign-parent ditolak).
Keputusan sebelumnya: API.md merancang `POST /media` lalu `media_ids` pada create; source awal
mentranskode sinkron di request tanpa status.
Keputusan baru: foto tetap multipart pada `POST /complaints` (kontrak dan APK existing), tetapi
request hanya memvalidasi dan menyimpan berkas mentah privat; `ProcessComplaintPhoto` di antrean
`media` mentranskode menjadi `siap`/`gagal`. Tabel `foto_pengaduan` diperluas additive (status,
percobaan, kode_gagal, updated_at); baris lama default `siap`. `/media` dan `media_assets` tetap
planned untuk konten M13.
Alasan/tradeoff: tidak ada referensi media dari client, sehingga owner/purpose/parent ditetapkan
server saat create dan referensi asing tidak mungkin; satu request untuk warga. Biaya: foto tidak
dapat ditambah setelah laporan dibuat (v1 tidak memintanya).
Kompatibilitas: image M07 tetap dapat membaca/menulis (default `siap`). Tes `M08ComplaintMediaTest`.
Sumber instruksi pemilik: handoff M08 13 Oktober 2026.

### ADR24 — Usulan kegiatan bukan agenda kedua

Tanggal/status: 15 Oktober 2026, instruksi pemilik; direvisi 16 Oktober 2026 atas instruksi pemilik (requirement [USULAN_KEGIATAN.md](USULAN_KEGIATAN.md)).
Keputusan: tabel `usulan_kegiatan` menyimpan pengajuan warga dan keputusan pengurus. Tabel `agenda` tetap satu-satunya jadwal resmi. **Persetujuan langsung menyalin usulan sekali ke `agenda`** (`agenda_id` unik) dalam transaksi yang sama dan memberi tahu semua warga aktif lewat `agenda.dibuat`; tidak ada langkah "masukkan ke agenda" terpisah (endpoint `schedule` dari draf 15 Oktober dihapus sebelum rilis). Suntingan agenda setelah itu tidak menulis ulang usulan.
Form: jenis, nama, waktu mulai/selesai (paling cepat 24 jam, maksimal 12 jam), lokasi, deskripsi, perkiraan peserta, kebutuhan dari RT, dan pernyataan penanggung jawab (`pernyataan_at`). Batas 24 jam dan 12 jam adalah default yang dapat diubah pemilik.
Dokumen: privat di disk `local`, kunci acak, tanpa nama berkas asli. PDF dicek magic bytes; TXT hanya `.txt` UTF-8 tanpa kontrol/markup; gambar menjadi JPEG di request yang sama. DOCX tidak diterima (diminta ekspor PDF). Aplikasi membuka dokumen lewat tautan relatif bertanda tangan 5 menit agar tidak perlu plugin penampil; tautan dibuat hanya untuk pengusul/pengurus.
Status: `diajukan`, `ditinjau`, `perlu_revisi`, `disetujui`, `ditolak`. Catatan wajib untuk `perlu_revisi` dan `ditolak`; persetujuan untuk waktu yang sudah lewat ditolak. Riwayat dan versi optimistik disimpan. Warga hanya melihat usulan sendiri; warga lain mendapat 404, termasuk unduhan. Akun menunggu tidak boleh mengajukan. Pengurus melihat peringatan jadwal bentrok (bukan pemblokir). Bukan feed publik dan bukan halaman website.
Notifikasi: `usulan.diajukan`/`usulan.diperbaiki` ke pengurus, `usulan.status_berubah` ke pengusul, `agenda.dibuat` ke semua warga aktif.
Setiap tombol aksi memakai standar alert yang sama (konfirmasi, spinner, alert sukses/gagal/konflik, dialog hasil) — §7 requirement.

### ADR25 — Push M10: FCM HTTP v1 tanpa SDK, sama di shared hosting dan VPS

Tanggal/status: 17 Oktober 2026, instruksi pemilik ("jangan andalkan VPS, buat fleksibel"). Implementasi; live FCM menunggu project Firebase pemilik.
Keputusan: push memakai FCM HTTP v1 lewat Laravel HTTP client + ext-openssl (JWT service account → token OAuth, cache terenkripsi ±55 menit). Tidak ada paket Composer, daemon, atau Redis tambahan, sehingga jalur yang sama berjalan di shared hosting (antrean database setelah response + `rt05:shared-tick`) dan VPS (Redis + worker). Kredensial hanya dari env (`FCM_CREDENTIALS_PATH` di luar web root atau `FCM_CREDENTIALS_BASE64`); tanpa kredensial `NullGateway`: inbox tetap, `notifikasi.push_status=dilewati`.
Alur: `ProcessOutboxEvent` menulis inbox dan menandai event selesai, **baru kemudian** mengantrekan `SendPush` (event ID). `SendPush` mengunci notifikasi `FOR UPDATE SKIP LOCKED` per 50 penerima, mengirim paralel 20, maksimal 15 detik per putaran lalu melanjutkan dengan job baru. Hasil: terkirim, dilewati (preferensi mati, tanpa HP, kedaluwarsa >24 jam, tanpa kredensial), gagal (ditolak provider atau 4 percobaan habis). 429/5xx/jaringan → release 30/120/600 detik. Token UNREGISTERED/404 dihapus. Event outbox dan inbox tidak pernah diubah oleh kegagalan push. `rt05:push-recover` (VPS tiap 10 menit, shared di sweep 15 menit) mengantrekan ulang push yang hilang.
Perangkat: tabel `perangkat_push` (token terenkripsi APP_KEY, `token_hash` unik, FK cascade ke `personal_access_tokens`). Push hanya ke akun aktif dengan sesi mobile berlaku.
Pengingat H-1: dikirim saat agenda masuk jendela 24 jam (catch-up setelah downtime selama agenda belum mulai), dedup dengan kunci baris + `pengingat_terkirim_at`, dilewati bila warga sudah diberi tahu di dalam jendela (`agenda.dibuat`/`agenda.diubah`); pengingat basi (waktu berubah atau agenda sudah mulai) tidak membuat inbox.
Jadwal shared: ekspresi tetap (`hourly`, `dailyAt`) bisa terlewat bila cron 15 menit terlambat. Profil shared memeriksa tiap task setiap tick dan menjalankannya bila jatuh tempo (`SharedHosting::dueEvery/dueSlot`, penanda di cache file, tanpa query database saat belum jatuh tempo). Profil VPS tidak berubah.
Mobile: `firebase_messaging` dengan `FirebaseOptions` dari `--dart-define` (nilai klien, bukan secret; CI dari repository variables `FIREBASE_*` tervalidasi). Tanpa nilai itu `NoPushClient`. Data push hanya petunjuk: jenis dari daftar tetap dan UUID, detail dimuat ulang dari API.
Batas: belum ada bukti provider nyata, HP foreground/background/terminated, dan project Firebase. Bukan WhatsApp otomatis atau sinkronisasi Google Calendar.

### ADR26 — Kas RT khusus pengurus; transparansi iuran tersembunyi secara bawaan

Tanggal/status: 17 Oktober 2026, instruksi pemilik (jalan tengah dengan permintaan Ketua RT). Mengubah BR15/FR16.
Keputusan: ringkasan kas RT (saldo, pemasukan/pengeluaran bulan ini, mutasi) **hanya untuk pengurus**. Endpoint dipindah dari `GET /cash/summary` (warga) ke `GET /admin/cash/summary` (pengurus); warga 403, path lama 404. Penolakan ditegakkan server, bukan hanya disembunyikan di aplikasi. Karena kas tidak lagi dibaca warga, keterangan mutasi tidak lagi disanitasi (`Present::kas` selalu detail).
Tab Iuran warga: satu halaman, **iuran rumah sendiri lebih dulu**; bagian "Transparansi iuran warga" tersembunyi setiap kali aplikasi dibuka. Data rumah lain baru diminta dari API setelah warga menekan "Lihat transparansi iuran" dan mengonfirmasi dialog ("hanya kode rumah, nominal, status; jangan disebarkan atau dipakai menagih"), lalu bisa disembunyikan lagi. Isi transparansi tetap BR15: kode rumah, periode, nominal, status, tanpa nama/kontak. Pengurus tetap memiliki tab Pembayaran, Kas, dan Transparansi tanpa gerbang.
Alasan: pemilik menilai kas tidak perlu dibuka ke warga; RT meminta transparansi iuran tetap ada, jadi tampil hanya atas pilihan sadar warga.

### ADR27 — Keuangan M12: rekonsiliasi harian, konfirmasi saldo negatif, ekspor CSV stream

Tanggal/status: 17 Oktober 2026, implementasi M12.
Rekonsiliasi: `rt05:rekonsiliasi-keuangan` (domain `Reconciliation`) memeriksa tagihan ↔ alokasi aktif ↔ pembayaran ↔ buku kas (lunas tanpa alokasi, belum bayar beralokasi, alokasi beda nominal/lintas rumah, pembayaran tercatat tanpa kas atau kas dibalik, pembayaran batal masih beralokasi atau tanpa pembalikan, kas iuran tanpa pembayaran, pembalikan tidak netral, saldo awal ganda). Hanya membaca dan mengeluarkan angka tanpa kode rumah/nama; exit 1 + log warning bila tidak cocok. Tidak memperbaiki otomatis: koreksi selalu lewat pembalikan oleh pengurus. Jadwal VPS `dailyAt 01:30 WIB`; shared sekali per tanggal WIB setelah 01.00 (dicatat walau gagal agar tidak berulang tiap tick).
Saldo negatif: kas manual memakai advisory lock transaksi agar saldo yang diperiksa tidak basi; hasil negatif tanpa `konfirmasi_saldo_negatif` → 422 tanpa tulisan; kunci idempotensi yang sama boleh dipakai ulang karena reservasi ikut dibatalkan.
Ekspor: CSV iuran/kas/rumah tetap di-stream sinkron untuk pengurus (`Cache-Control: no-store`, audit `ekspor.csv`, sel formula diberi prefiks). Skala satu RT (ratusan baris) kecil, sesuai catatan profil shared "ekspor kecil boleh stream". Ekspor besar via worker/unduhan privat kedaluwarsa (FR19) ditunda sampai ada kebutuhan volume; bukan blocker M12.
Mobile pengurus: pembatalan pembayaran lewat tombol "Batalkan" yang terlihat (bukan tekan lama), kas manual bisa dibalik (`dapat_dibalik`), alasan minimal 5 karakter, konfirmasi bahaya, dialog hasil. Warga tidak melihat kas (ADR26), jadi bagian ROADMAP "warga … cash" digantikan keputusan itu.

### ADR28 — Konten publik M13: satu tabel berjenis, draf berversi, snapshot terbit

Tanggal/status: 17 Oktober 2026, implementasi M13.
Keputusan: artikel, album, fasilitas, dan profil situs memakai satu tabel `konten` (jenis + slug unik per jenis) dengan `draf` jsonb yang diedit berversi (409 VERSION_CONFLICT) dan `terbit` jsonb sebagai snapshot terpisah. Pengunjung hanya membaca snapshot, jadi draf tidak pernah bocor dan edit draf tidak mengubah website sampai diterbitkan. Ini lebih sederhana daripada empat tabel ERD rancangan (articles, albums, album_photos, facilities) dengan perilaku yang sama: aturan payload per jenis divalidasi server, dan urutan/alt/caption foto album disimpan di payload.
Terbit: validasi penuh; semua media yang dirujuk harus ada dan berstatus siap (422 MEDIA_NOT_READY); snapshot memuat URL media yang sudah diselesaikan. Mengganti slug lalu terbit menyimpan slug lama di `konten_slug_lama` → GET publik slug lama 301 ke slug baru; slug lama tidak bisa dipakai konten lain (409 SLUG_TAKEN). Arsip menghapus dari publik (404) dan mengunci edit (409 CONTENT_ARCHIVED). Terbit/arsip mencatat outbox `konten.diterbitkan/diarsipkan` untuk invalidasi cache website (dikonsumsi M14; v1 tanpa inbox).
Media: unggahan pengurus diproses di request (magic bytes, encode ulang JPEG ≤1600 px, EXIF dibuang), disimpan privat dengan nama acak; publik hanya bila dirujuk snapshot terbit (`/public/media/{id}`), pratinjau draf hanya pengurus (no-store). Foto website yang sudah diterima dirujuk lewat path `/images/…` (sumber statis), tidak disalin.
Impor: `rt05:konten-impor` dari `rest-api/database/seeders/konten/` — artikel.json dan album.json salinan byte-identik website (diuji), fasilitas.json dan profil.json diekstrak kata per kata dari Blade website (diuji). Idempotent; slug yang ada atau pernah diganti tidak ditimpa. Tidak mengarang fakta: sekretaris/bendahara tetap "Nama belum dipublikasikan", album 17 Agustus tanpa tahun.
Publik: `GET /public/{articles|albums|facilities}[/{slug}]`, `/public/site-profile`; tanpa akun, throttle 120/menit, `Cache-Control: public, max-age=60`, ETag per versi terbit, tanpa ID akun pembuat.

## Input operasional yang belum tersedia

### ADR22 — Aspirasi M09: domain terpisah, anonimitas sama dengan pengaduan, tiga status

Tanggal/status: 13 Oktober 2026, diterapkan pada branch M09.
Trigger: gate M09 dan permintaan pemilik agar M09 tetap selaras dengan capstone.
Keputusan sebelumnya: BUSINESS_RULES BR08 (pengaduan dan aspirasi terpisah) dan status aspirasi
`submitted → reviewed → completed`; ERD Tugas 03 menggambarkan tabel `aspirasi` tanpa kolom
`sembunyikan_identitas` dan tanpa `versi`, sedangkan draf kelompok lama menyebut empat status.
Keputusan baru: tabel `aspirasi` dan `riwayat_aspirasi` tetap terpisah dari pengaduan. Kolom
`sembunyikan_identitas` dan `versi` dipertahankan (BR09 mewajibkan uji anonimitas untuk laporan
dan aspirasi; `versi` untuk 409). Status tetap tiga (`diajukan`, `ditinjau`, `selesai`) sesuai BUSINESS_RULES;
empat status pada draf lama adalah dokumen historis. Tanpa kategori dan foto, sesuai ERD capstone.
Alasan/tradeoff: satu aturan anonimitas dan satu mekanisme versi untuk kedua modul mencegah
perilaku berbeda; selisih terhadap ERD akademik dilaporkan di CAPSTONE_ALIGNMENT, bukan disembunyikan.
Dokumen/endpoint/migration/mobile/web terdampak: API.md, openapi.yaml (skema Aspiration*), ERD.md,
MOBILE.md; tanpa migration baru; `archived_at` ditambahkan pada respons aspirasi.
Rencana kompatibilitas dan pengujian: kontrak lama kompatibel (bidang baru, filter status tidak valid
kini 422); `M09AspirationTest` dan `m09_aspirations_test.dart`.
Sumber instruksi pemilik: "lanjutkan ke milestone 9 ... sesuaikan lagi dengan capstone project".

### ADR20 — SMTP Resend untuk staging M06

13 Oktober2026. Pemilik melanjutkan pekerjaan sesudah login Resend. Domain
pengirim existing terverifikasi; coordinator membuat key khusus RT05 dengan
izin Sending/domain, Claude memasang hanya MAIL_* pada API/worker-default
staging. Tidak memakai key proyek lain atau mengubah DB/APP_KEY/DNS/production.
Ini integrasi SMTP pengirim; autentikasi warga tetap email/sandi aplikasi.

Coordinator memilih Gmail pemilik yang sudah terhubung sebagai default uji
sintetis setelah pertanyaan preferensi dan asumsi diumumkan; pilihan itu bukan
persetujuan RT atas kontak resmi baru. Akun/fixture penerima lama dipertahankan
privat. Bukti INBOX/browser/Android dan verifier A/B4/4 menerima gate M06.
Credential/recipient/kode tetap privat, bukan Git atau dokumentasi publik.

### Otorisasi lanjutan pemilik 11 Oktober 2026

Pemilik menyediakan Chrome pada Hostinger dan mengizinkan penggunaan terminal,
emulator Android, serta akses yang diperlukan untuk deployment. Coordinator
boleh melanjutkan staging setelah gate tahap aktif lulus tanpa meminta ulang
izin akses tersebut. Urutan bertahap P16 tetap berlaku; otorisasi akses tidak
menjadi bukti gate production/UAT/signing/credential telah selesai. Penolakan
pengaman sebelumnya tetap dicatat dan tidak diakali.

| Input | Ditangani pada | Dampak |
| --- | --- | --- |
| Neon project/branches/credentials actual | M02/M04 | Tersedia untuk dev sejak M02 (ADR13); staging/production branch belum dibuat |
| VPS access/proxy/resources actual | M04 | Images/runbook bisa dibuat; deploy live perlu akses |
| DNS morriz.tech dan otorisasi record | M04/M16 | Tidak menebak IP atau mengubah apex |
| SMTP credentials | M06/M10 | Adapter local tersedia; reset real belum passed |
| FCM project/service account | M10 | Tersedia 17 Oktober 2026: project `rt05-takeda` (Spark). Service account hanya di env privat server; production memakai service account sendiri saat M16 |
| Offsite backup destination/key | M16 | Production recovery gate belum passed |
| Android app ID/signing key | M05/M15 | Pin app ID tanpa konflik; release perlu key aman. Keputusan pemilik 17 Oktober 2026: distribusi warga **tanpa Play Store** dan tanpa peringatan Play Protect → kunci rilis tetap + verifikasi developer Android + pendaftaran aplikasi (identitas pemilik, M15) |
| Kontak nyata/privacy retention mitra | M15 | Tidak memasukkan data nyata sebelum notice final |
| ERD/prototype lama lengkap | M02 | Reconcile bila tersedia; tidak mengarang isi file |
| Flutter SDK di PC pengembang | M05 | Tidak ditemukan pada inspeksi M01; Android SDK, AVD Pixel_7a/Pixel_8a, dan JBR Android Studio tersedia |
| Akses proyek Vercel preview dari connector agent | M01/M14 | Proyek tidak terlihat di team `morriz`; perubahan Root Directory dilakukan pemilik di dashboard |

## Template perubahan

ADR-NN — Judul
Tanggal/status:
Trigger:
Keputusan sebelumnya:
Keputusan baru:
Alasan/tradeoff:
Dokumen/endpoint/migration/mobile/web terdampak:
Rencana kompatibilitas dan pengujian:
Sumber instruksi pemilik:

Catat sumber apa adanya; keputusan agent tidak dilabeli sebagai persetujuan RT yang belum diberikan.


### ADR23 — Profil shared hosting untuk anggaran tahun pertama

Tanggal: 15 Oktober 2026. Status: keputusan desain diterapkan pada branch; penerimaan live blocked.
Sumber: pemilik meminta perencanaan dan eksekusi penyesuaian milestone, tetap Laravel/PostgreSQL, memperbolehkan promo tahun pertama. Tidak mengubah BR, desain M00, atau kelulusan historis.

Target biaya hosting+domain ≤Rp500.000 untuk tahun pertama; kandidat Biznet Personal Large Rp399.000 (belum total checkout). Tidak membeli sebelum PHP/CLI/cron/pdo_pgsql/TLS/outbound/resource/routing lolos. Renewal dicatat saat serah terima, bukan diasumsikan sama dengan promo. Domain produksi .com RT belum dipilih.

Profil `vps` tetap default. Profil `shared` memakai queue PostgreSQL additive, file cache/session, dan file lock (satu host, gagal tertutup). Jalur utama pekerjaan adalah setelah response terkirim, bukan daemon dan bukan cron tiap menit. Cron 10–15 menit hanya jaring: outbox, foto tertahan, dan jadwal. Tick yang idle tidak membuka database. Penanda file bukan sumber kebenaran.

Produksi Neon dipisah project dari dev/staging; belum provision. Neon Free per 15 Oktober 2026: 100 CU-hours, 1 GB per project (naik dari 0,5 GB pada 2 Oktober 2026), suspend 5 menit. Media tetap disk lokal privat. R2 gratis tetap minta metode pembayaran saat aktivasi, jadi bukan default. Kuota harian profil shared: 5 pengaduan dan 25 foto per akun. Resend HTTP adalah transport yang dituju karena SMTP sering diblokir; paket `resend/resend-php` belum dipasang dan SMTP staging yang sudah lulus tidak diganti diam-diam. FCM tetap gate M10. Backup offsite/restore tetap wajib.

Lihat SHARED_HOSTING.md untuk acceptance, dampak M00–M16, rollback, dan blocker. Menyesuaikan ADR13/16/18 untuk profil shared saja. M09 PR24 tetap independen; tidak merge/rebase/ubah branch rekan.

Koreksi 15 Oktober 2026, masih pada ADR ini. Email reset masuk antrean database dan tidak menulis outbox, jadi listener `JobQueued` ikut mendaftarkan pengurasan setelah response (satu kali per proses). Reservasi `jobs` menolak pemrosesan ganda. Heartbeat `shared-tick` ditulis hanya setelah tick selesai. Bila `RT05_HEARTBEAT_MAX_AGE` kosong, umur sehat adalah 900 detik interval cron ditambah 300 detik keterlambatan, bukan 300 detik. Tanpa `pcntl` tidak ada timeout keras: `--max-time` tetap antar-job, dan yang dipasang adalah batas SMTP, soket, `statement_timeout`, serta waktu CPU. Job yang macet di luar batas itu tidak dihentikan paksa.

### ADR29 — PostgreSQL cadangan aktif-pasif di luar Neon

**Pembaruan 12 Desember 2026:** pemilik meminta backup database harian di GitHub Actions repo utama. Ketentuan
penyimpanan di butir 3 mengizinkan artifact dengan retensi 14 hari setelah dump dienkripsi dengan kunci publik age
pemilik. Simpan kunci privat di luar GitHub. Dump polos hanya dipakai sementara di runner untuk membuat dan memeriksa
arsip. Sinkron ke project Neon cadangan tetap opsional.

Tanggal: 18 Oktober 2026. Status: **keputusan arsitektur pemilik (P20) diterima; implementasi belum dimulai**. Tidak mengubah BR, kontrak API, atau kelulusan M01–M13.

Keputusan sebelumnya: ADR02 "tanpa database bisnis kedua"; ADR13/ADR23 hanya Neon. Pemilik pernah kehilangan akses proyek lain saat CU-hours Neon Free habis (compute disuspend sampai bulan berikutnya) dan meminta cadangan PostgreSQL di penyedia lain.

Keputusan baru:

1. **Satu penulis.** Pada satu waktu hanya satu database yang menerima tulisan: `primary` (Neon) atau `standby`. Tidak ada aktif-aktif, sinkron dua arah, sharding, atau membagi tabel antar penyedia. Ini menjaga ADR05 (keuangan atomik, kunci baris, idempotensi). Standby bukan database bisnis kedua menurut ADR02, melainkan salinan database yang sama.
2. **Penyedia standby: Supabase Free (PostgreSQL), dipilih pemilik 18 Oktober 2026.** Plugin/MCP Supabase sudah tersambung bagi agent (org `morrispes5`). Alasan: tanpa kuota jam compute, jadi justru menutup kelemahan Neon (CU-hours); ada region Singapura; gratis. Kuota per riset 18 Oktober 2026 dari sumber pihak ketiga (konfirmasi di halaman resmi sebelum provision): DB 500 MB/project (data RT <100 MB/tahun), maksimal 2 project aktif per org, **project dijeda setelah 7 hari tidak aktif**.
   - **Mitigasi jeda (wajib):** sinkron berkala (butir 3) menjaga aktivitas; PoC harus membuktikan sinkron dihitung sebagai aktivitas oleh Supabase. Pemantau harian mengecek status project. Bila dijeda, project dinyalakan lagi lewat plugin (`restore_project`) atau dasbor **selagi Neon masih primary**, dan tidak ada pindah sebelum standby menyala dan tersinkron.
   - Koneksi dari shared hosting memakai pooler Supavisor IPv4 bila koneksi langsung hanya IPv6. Tanpa named prepared statement (ADR14), TLS verify-full (ADR15), role migrator/runtime terpisah (ADR13/16): verifikasi saat PoC.
   - Opsi lain yang dibandingkan dengan syarat ada plugin di Claude: project Neon kedua (gratis, satu penyedia dengan primary; boleh ditambahkan nanti lewat ADR susulan bila Supabase gagal PoC), PlanetScale Postgres (~$5/bulan, berbayar), Railway (kredit gratis $1/bulan, praktis berbayar), Render (Postgres gratis dihapus setelah 30 hari). Tanpa plugin: Aiven Free (CLI), PostgreSQL cPanel. Database non-PostgreSQL tidak memenuhi syarat karena aplikasi memakai `jsonb`, `gen_random_uuid`, antrean `SKIP LOCKED`, dan kunci baris. Mengganti penyedia memerlukan ADR susulan, bukan diam-diam.
3. **Sinkron satu arah primary → standby** secara berkala (rancangan awal tiap 6 jam dan setelah tutup buku harian). Data kecil (<100 MB/tahun), jadi salinan utuh (dump/restore atau salin per tabel) lebih sederhana daripada logical replication. Setiap sinkron membangunkan Neon, jadi intervalnya ikut anggaran CU-hours. Shared hosting biasanya tidak punya `pg_dump`/`psql`. Pilih pelaksana (perintah artisan PHP di hosting, workflow terjadwal CI, atau mesin operator) saat implementasi. Dump polos tidak boleh diunggah sebagai artifact. Jangan commit dump database.
4. **Pindah terencana sebelum kuota habis.** Pantau konsumsi compute Neon lewat API Neon (field konsumsi diverifikasi saat implementasi). Pada ambang sekitar 85% kuota bulanan: mode perawatan singkat (tulis ditolak 503 dengan pesan jelas) → salinan akhir primary → standby → verifikasi jumlah baris dan rekonsiliasi keuangan (`rt05:rekonsiliasi-keuangan`) → koneksi aktif dipindah ke standby → mode perawatan dicabut. Tanpa kehilangan data, karena tidak ada tulisan selama penyalinan.
5. **Kembali ke Neon** setelah kuota bulan baru pulih, dengan langkah yang sama ke arah sebaliknya (standby → Neon, salinan utuh). Tidak perlu penggabungan, karena Neon tidak menerima tulisan selama standby aktif.
6. **Pindah darurat** (Neon mati mendadak): standby dipakai dari salinan terakhir. Tulisan sejak salinan terakhir hilang (RPO = interval sinkron). Pembayaran tetap offline dengan bukti fisik, jadi pengurus mencatat ulang. Setelah Neon pulih, kembali seperti butir 5 dari standby, bukan menggabungkan dua database.
7. **Penanda database aktif** disimpan di satu tempat yang dibaca semua proses API (web, setelah response, cron), misalnya file privat di hosting atau env + `config:cache`. Semua proses wajib berpindah bersama. Proses yang masih menulis ke database lama adalah bug kritis.
8. **Kurangi bangun Neon tetap prioritas pertama**, karena ADR ini adalah jaring, bukan alasan boros. Temuan 18 Oktober 2026: `rt05:shared-tick` menjalankan sweep (`rt05:media-recover`, `rt05:push-recover`) setiap 900 detik walau idle, sehingga Neon bangun sekitar 96×/hari (≈60 CU-hours/bulan menurut perkiraan SHARED_HOSTING.md). Ini tidak sejalan dengan kalimat ADR23 "tick yang idle tidak membuka database" untuk tick yang jatuh di jendela sweep. Tambahkan juga cache baca di hosting (konten publik) dan di aplikasi Flutter (tampilkan data terakhir, muat ulang terbatas).
9. Backup offsite terenkripsi harian (DB + media) tetap wajib dan terpisah dari standby. Standby menangani ketersediaan; backup menangani kehilangan/kerusakan data.

Alasan/tradeoff: risiko yang diterima pemilik adalah perawatan 1–2 menit beberapa kali per bulan, RPO beberapa jam hanya pada pindah darurat, serta tambahan satu akun, satu script, dan prosedur yang harus dilatih. Imbalannya: kuota Neon habis tidak lagi mematikan aplikasi. Biaya tetap Rp0 selama kuota gratis cukup. Tidak menambah layanan berbayar.

Terdampak: config database `rest-api`, perintah artisan baru (sinkron, pantau kuota, pindah, kembali), mode perawatan tulis, SHARED_HOSTING.md (preflight + acceptance), DEPLOYMENT/runbook M16, PROGRESS.md. Website dan mobile tetap tidak terhubung langsung ke database mana pun.

Rencana pengujian (gate sebelum production): Postgres lokal dua instance untuk tes otomatis pindah/kembali. Selama perawatan tidak ada tulisan yang lolos. Setelah pindah, jumlah baris dan rekonsiliasi keuangan identik, sequence/UUID tidak bentrok, antrean `jobs`/outbox/media yang tertunda tetap diproses sekali. Latihan di staging minimal satu siklus pindah + kembali, dan pengukuran CU-hours 7 hari. Tanpa bukti ini status tetap blocked.

Sumber instruksi pemilik: sesi Claude Code 18 Oktober 2026 ("database kita intinya tetap PostgreSQL… yang satunya Neon, satunya lagi apa… yang penting ada di pluginnya… gue serahin agent lu untuk ngerawatnya"), lalu sempat menolak Supabase karena jeda 7 hari, lalu setelah membandingkan lima opsi yang punya plugin: "backupnya pakai supabase aja… yang lainnya pada berbayar".

### ADR30 — M14: website membaca API konten; CMS web memakai sesi cookie API

Tanggal: 18–19 Oktober 2026. Status: **diterapkan di branch `codex/m14-website-api`**. Tidak mengubah BR; menambah satu perilaku kontrak kecil (302 foto statis pada pratinjau admin).

1. **Website hanya membaca snapshot terbit.** `website/app/Support/SiteContent.php` mengambil `/api/v1/public/articles` dan `/api/v1/public/albums` dari `RT05_CONTENT_API` (staging: `http://api` di jaringan Docker; shared hosting: origin publik sendiri). Hasil disimpan sebagai *fresh* 60 detik dan *last-good* tanpa batas di cache file website. API gagal → penanda gagal 30 detik (tidak menunggu timeout tiap request) → last-good → JSON baked di `resources/data`. Website tidak pernah membaca draf, database, atau Redis. Ini juga cache baca konten publik yang diminta ADR29 butir 8: Neon hanya dibangunkan paling sering sekali per menit oleh website, dan hanya saat ada pengunjung.
2. **Tanpa `RT05_CONTENT_API` perilaku lama tetap** (preview statis Vercel, tes baseline): JSON baked dan CMS mode demo IndexedDB. Mode dipilih di Blade (`data-cms-mode`), bukan oleh JavaScript, sehingga preview statis tidak pernah mencoba login.
3. **CMS web mode server** (`resources/js/content-api.js`) memakai antarmuka yang sama dengan `PreviewContentRepository`. Login `/pengurus/masuk` → `GET /sanctum/csrf-cookie` → `POST /api/v1/auth/web-login` (M06: cookie HttpOnly, hanya pengurus aktif, pesan generik). Mutation mengirim `X-XSRF-TOKEN` dari cookie `rt05_api_xsrf`; 419 diulang sekali dengan token baru. Tidak ada token di JavaScript atau localStorage. 401 → kembali ke login dengan `kembali=` yang hanya menerima path `/pengurus…`.
4. **Simpan eksplisit, bukan autosave**, karena validasi server ketat (panjang minimum, https). Batas input editor diselaraskan dengan aturan `Contents::rules`. Foto diperkecil di browser (≤1600 px, WebP) lalu diunggah ke `POST /admin/content-media` saat draf disimpan; server tetap memvalidasi dan membuang metadata. Versi (`versi`) dilacak per konten; versi basi → 409 dengan pesan “diubah di perangkat lain”, isian tidak dibuang. Tombol Terbitkan dan Arsipkan memakai konfirmasi dan pesan berhasil/gagal.
5. **Foto statis website pada editor**: `GET /admin/content-media/{id}/file` untuk media `statis` menjawab 302 ke path `/images/…` (sebelumnya 404), agar album impor baseline bisa ditampilkan dan diedit di CMS web.

Alasan: implementasi paling sederhana yang memenuhi gate M14 tanpa mengganti UI yang diterima dan tanpa layanan baru. Tradeoff: perubahan terbit muncul di website paling lambat ±60 detik (cache fresh); diterima demi mengurangi bangun Neon.

Terdampak: `website/` (SiteContent, cms-preview.js, content-api.js, pengurus.blade.php, export-preview.php), `infra/compose.production.yml` (env web), `rest-api` ContentController + tes M14, `docs/openapi.yaml`, `docs/website/CONTENT_PREVIEW.md`.

### ADR31 — M15: APK rilis dengan kunci tetap, pemulihan draf kamera, dan anggaran latensi Neon

Tanggal: 19 Oktober 2026. Status: **diterapkan di branch `codex/m15-uat-release`**.

1. **Kunci rilis tetap.** Keystore PKCS12 RSA 4096 (alias `rt05-takeda-release`, berlaku s.d. 2056) dibuat agent atas
   persetujuan pemilik. Disimpan hanya di dua tempat: secret GitHub environment `release` (dipakai CI, tidak bisa dibaca
   ulang) dan folder Google Drive pribadi pemilik "RT05 TAKEDA - Kunci rilis Android (RAHASIA, jangan dibagikan)" (izin:
   hanya pemilik; salinan diverifikasi hash `f5e3a3a5…`). Tidak ada salinan di PC atau repo. Sidik jari sertifikat publik
   `DB:A8:BC:3F:61:79:CB:74:7A:AC:E1:B9:BA:DA:7A:BB:C5:68:58:3D:26:BB:17:64:93:74:F6:B7:59:E4:06:9A` disimpan sebagai
   repository variable `RT05_RELEASE_CERT_SHA256` dan dipakai untuk verifikasi developer Android (pemilik).
2. **Workflow `Mobile release APK`** (`.github/workflows/mobile-release.yml`) hanya `workflow_dispatch` (staging/prod),
   menjalankan analyze + test, menulis `key.properties` sementara, build `--release` dengan versionCode `1000 + run`,
   menghapus kunci dari runner, lalu memverifikasi skema v2 dan sertifikat == variabel di atas sebelum mengunggah artifact.
   Gradle memakai kunci debug bila `key.properties` tidak ada (build lokal); APK seperti itu gagal di verifikasi CI.
   APK rilis tidak bisa menimpa APK debug yang sudah terpasang (tanda tangan berbeda): pasang rilis setelah uninstall sekali.
3. **Pemulihan draf kamera** (ditunda dari M08): sebelum kamera dibuka, isian pengaduan baru disimpan terenkripsi
   (`flutter_secure_storage`), terikat ID akun. Bila Android menutup aplikasi, formulir memulihkan isian + foto
   (`ImagePicker.retrieveLostData`) dan beranda menampilkan kartu "Pengaduan belum terkirim". Draf akun lain dihapus,
   tidak ditampilkan. Tidak ada data dikirim ke server sebelum pengguna menekan Kirim.
4. **Anggaran latensi.** Diukur 19 Oktober 2026 dari container API staging: koneksi baru ke Neon 130–440 ms, tiap query
   ±55–65 ms (pooled dan direct sama; TCP 17 ms; jarak Indonesia→Singapura + proxy Neon). Latensi API = koneksi + jumlah
   query × ±60 ms. Keputusan: (a) Sanctum tidak menulis `last_used_at` per request (kolom tidak dipakai; satu UPDATE
   hilang dari setiap request bearer); (b) jumlah query per layar dijaga tes anggaran `M15PerformanceBudgetTest`;
   (c) **tidak** memakai koneksi persisten PDO: transaksi yang terputus bisa terbawa ke request berikutnya (risiko ADR05),
   jadi biaya koneksi diterima.
5. **Header keamanan website** dari middleware aplikasi (`SecurityHeaders`), bukan gateway, agar sama di VPS dan shared
   hosting: `X-Frame-Options: DENY` (CMS tidak bisa dibingkai), `Permissions-Policy`, dan HSTS 1 tahun tanpa
   `includeSubDomains` hanya lewat HTTPS.
6. **Neon boleh tidur saat idle (profil VPS).** 19 Oktober 2026 branch `staging` tercatat aktif ±95% waktu (48 CU-jam
   dalam 8,4 hari) karena `rt05:outbox-dispatch` tiap menit, `media-recover`/`push-recover` tiap 10 menit, dan
   healthcheck website `/` (merender beranda → baca konten API). Kuota Free 100 CU-jam/bulan per **project** dipakai
   bersama branch `production`, jadi laju itu menghabiskan kuota ±28 Oktober. Keputusan: `IdleGuard` (penanda Redis
   10 menit dari `Outbox::record` setelah commit) — sweep database jalan tiap menit hanya saat aktif, selain itu sweep
   pengaman tiap jam; cache gagal = dianggap aktif. Healthcheck website memakai `/up`. Notifikasi baru tetap ≤60 detik.
   Profil shared tetap memakai mekanisme `shared-tick` (ADR23). Pengurangan bangun yang tersisa (pengingat agenda dan
   rotasi token tiap jam) diterima: ±1 bangun per jam.
7. **Mutex scheduler berumur pendek.** Insiden staging 19 Oktober 2026: deploy `0717e51` menghentikan scheduler lama di
   tengah `rt05:outbox-dispatch`; mutex `withoutOverlapping()` bawaan Laravel (24 jam, di Redis cache yang persisten)
   tertinggal, sehingga outbox tidak dikirim (notifikasi uji tidak sampai 120 dtk; event 03:10 dan 03:25 UTC tertahan).
   Dipulihkan dengan `php artisan schedule:clear-cache` (event terkirim 03:30). Keputusan: semua task memakai
   `withoutOverlapping(N)` — outbox 5 menit, recover 10 menit, lainnya 60 menit — juga di profil shared (proses yang
   dibunuh timeout hosting). Risiko ini sudah ada sebelum IdleGuard; terlihat karena uji latensi M15.

### ADR32 — UAT M15: edit foto pengaduan dan batas unggah per akun

Tanggal: 19 Oktober 2026 (UAT tim pemilik, 4 penguji). Status: **diterapkan di branch `codex/m15-uat-fixes`**.
Instruksi pemilik: banyak keluhan foto pengaduan tidak bisa diedit; batasi ukuran dan spam unggahan
("1 orang iseng upload foto 20 MB × 100"). Aspirasi tetap teks saja (pemilik memilih tidak menambah foto aspirasi).

1. **Mengubah ADR21 butir "foto hanya saat laporan dibuat".** Pelapor dapat menambah (`POST /complaints/{id}/photos`)
   dan menghapus (`DELETE /complaints/{id}/photos/{photoId}?versi=`) foto selama pengaduan **diajukan** dan belum
   diarsip, total maks. 5. Aturan versi sama dengan edit teks (409 bila basi, 403 `COMPLAINT_LOCKED` selain pemilik/
   status). Foto baru melewati jalur ADR21 yang sama (stage privat → worker-media → siap/gagal, metadata dibuang);
   berkas foto yang dihapus ikut dihapus setelah commit. Audit `pengaduan.foto_ditambah` / `pengaduan.foto_dihapus`.
2. **Batas unggah semua profil** (sebelumnya batas harian hanya profil shared, ADR23): per akun per hari WIB maks.
   5 pengaduan dan 25 foto (termasuk foto tambahan), dikunci baris akun agar unggahan paralel tidak lolos; ukuran
   maks. 5 MB per foto di VPS (shared tetap 4 MB); throttle `laporan` 20/jam juga berlaku untuk tambah foto.
   Aplikasi sudah memperkecil foto ke ≤1600 px kualitas 80, jadi batas 5 MB hanya menolak unggahan di luar aplikasi.
3. Keluhan "halaman kas admin putih" berasal dari APK M10: memanggil `/api/v1/cash/summary` yang dipindah ke
   `/api/v1/admin/cash/summary` (ADR26). APK M15+ memakai endpoint baru; tes `m15_finance_uat_test` memakai bentuk
   respons staging pada lebar 320–360 dp dan teks 2×.

### ADR33 — UAT M15 putaran 2: ekspor CSV di aplikasi, tagihan langsung, blok wajib, revisi permohonan akun

Tanggal: 20 Oktober 2026 (laporan UAT tim pemilik). Status: **diterapkan di branch `codex/m15-uat-fixes-2`**.

1. **Ekspor CSV di aplikasi pengurus** (permintaan klien): tombol *Ekspor CSV* di tab Pembayaran, Kas, dan Rekap
   (rekap = `exports/iuran?periode=YYYY-MM`). Ekspor baru `pembayaran` (nomor bukti, rumah, tanggal, periode, total,
   status, catatan, alasan pembatalan). CSV UTF-8 ber-BOM agar langsung terbuka di Excel/Google Sheets; disimpan
   lewat dialog "Simpan sebagai" Android (`file_picker`). Sel formula tetap diberi prefiks (ADR27).
2. **Tagihan langsung**: rumah baru (pengurus), perubahan tagihan rumah, dan registrasi akun utama menjalankan
   `Dues::catchUp` setelah commit (idempotent, gagal hanya dicatat log), sehingga warga baru langsung melihat tagihan
   bulan berjalan tanpa menunggu generator harian/Rekap. *Mulai tagih* dipilih lewat dialog bulan, bukan diketik.
3. **Blok wajib** untuk rumah baru (pengurus) dan registrasi akun utama; akun tambahan tetap opsional karena
   dicocokkan ke rumah lama yang mungkin tanpa blok.
4. **Revisi permohonan akun tambahan**: status baru `perlu_revisi` (migrasi aditif). Pengurus *Minta perbaikan*
   dengan catatan wajib; pemohon melihat catatan di layar status dan mengirim ulang nama/hubungan/alamat
   (`PATCH /auth/additional-account-request`), rumah dicocokkan ulang diam-diam, pengurus diberi tahu. Tolak tetap
   tersedia dari `diajukan` maupun `perlu_revisi`.
5. **Dokumen usulan**: PDF dan TXT maks. 1 MB (disimpan apa adanya); foto maks. 8 MB karena diperkecil ulang.
6. **CMS web**: tampilan *Lihat arsip* (hanya baca), pesan jelas bahwa draf konten terbit belum tampil sampai
   *Terbitkan*, dan cache konten website 15 detik (sebelumnya 60).
7. **Foto sampul artikel** (temuan E, dikonfirmasi 20 Okt dari data staging: sampul asli tersimpan dan terbit, tetapi
   website tetap menggambar SVG): bila artikel punya sampul, website menampilkan foto asli itu di kartu, artikel
   pilihan, dan halaman baca (`partials/article-visual`); tanpa sampul tetap ilustrasi SVG yang diterima. Tidak ada
   gambar AI. Katalog baked/Vercel tanpa sampul, sehingga tampilannya tidak berubah.

### ADR34 — UAT M15 putaran 3: pulihkan arsip, tombol Kembali, jam selesai manual, validasi akun tambahan

Tanggal: 20 Oktober 2026 (laporan UAT tim pemilik pada APK 1008). Status: **diterapkan di branch `codex/m15-restore-archive`**.
Instruksi pemilik: arsip harus bisa dikembalikan; jam selesai usulan tidak boleh terisi sendiri; tombol Kembali meminta
konfirmasi; akun tambahan divalidasi dari nama, hubungan, dan nama kepala keluarga dengan alamat opsional.

1. **Pulihkan arsip** mengubah ADR33 butir 6 (arsip hanya baca) dan teks "Arsip bersifat final" pada akun. Endpoint admin
   `POST {articles|albums|facilities}/{id}/restore` (versi wajib), `POST houses|families|accounts/{id}/restore` (alasan
   wajib, teraudit `*.dipulihkan`). Bukan arsip → 409 `NOT_ARCHIVED`.
   - **Konten** kembali **draf**, bukan terbit: pengurus meninjau lalu menekan Terbitkan. Slug arsip tidak pernah dilepas,
     jadi tidak bisa bentrok. Tanpa event outbox karena draf tidak tampil publik.
   - **Rumah**: `archived_at` dikosongkan. `tagihan_aktif` tetap false (arsip mematikannya); pengurus menyalakan lewat Ubah
     tagihan supaya tagihan tidak muncul tanpa sengaja. Hunian yang ditutup saat arsip tidak dibuka lagi.
   - **Akun**: kembali **nonaktif** (belum bisa masuk) sampai pengurus mengaktifkan. Tautan keluarga tidak dibuka otomatis;
     pengurus menautkan ulang. Tidak ada pemulihan akun sendiri.
   - **Keluarga**: aktif lagi bersama anggota yang ikut diarsipkan olehnya (keanggotaan berakhir `diarsipkan` dalam jendela
     satu menit sebelum `archived_at` keluarga; status `pindah` yang dipasang arsip kembali `aktif`). Anggota yang sudah pindah
     atau meninggal lebih dulu tidak ikut. Hunian rumah dan tautan akun tidak dibuka otomatis. Versi keluarga naik.
   - Pengaduan, aspirasi, agenda, dan pengumuman belum punya layar arsip di aplikasi, jadi belum diberi Pulihkan.
2. **Tombol Kembali (mobile)**: `HomeShell` memakai `PopScope`. Dari tab selain yang pertama kembali ke tab pertama
   (dashboard); dari tab pertama muncul dialog "Keluar dari aplikasi?" lalu `SystemNavigator.pop` (sesi tidak dikeluarkan).
   Halaman yang di-push tetap menutup lebih dulu.
3. **Jam selesai usulan** tidak pernah terisi otomatis. Mengganti jam mulai mempertahankan jam selesai hanya bila masih di
   hari yang sama dan setelah jam mulai; selain itu dikosongkan. Pemilih jam selesai mulai dari jam mulai (bukan +2 jam).
4. **Akun tambahan**: wajib `nama`, `hubungan_keluarga`, `nama_kepala`; `blok`/`jalan`/`nomor` opsional (kolom aditif
   `permohonan_akun.nama_kepala_diajukan`; `alamat_diajukan` boleh null). Rumah dicocokkan diam-diam: alamat lengkap bila
   diisi dan cocok; selain itu nama kepala (tanpa beda huruf besar/kecil dan spasi ganda) hanya bila tepat satu rumah aktif
   berpenghuni; ganda atau tidak ada → `rumah_cocok` null dan pengurus memilih rumah saat menyetujui. Pemohon tidak diberi
   tahu hasil pencocokan. Berlaku juga untuk perbaikan permohonan (`PATCH /auth/additional-account-request`).
5. **Tidak diubah**: aturan minimal 10 karakter untuk ringkasan, pembuka, dan isi bagian artikel serta deskripsi album
   (validasi M13). Bila pemilik ingin melonggarkannya, itu keputusan terpisah.

### ADR35 — Permintaan Pak RT (rapat 20 Okt 2026): Profil RT05, iuran tanpa transparansi, bukti transfer, WhatsApp, NIK/KK opsional, Kebijakan Privasi

Tanggal: 21 Oktober 2026 (instruksi pemilik setelah rapat dengan Ketua RT, 20 Okt 20.00 WIB). Status: **diterapkan di branch
`codex/m15b-permintaan-rt`** (milestone usulan M15b, di antara M15 dan M16). Instruksi pemilik terbaru mengubah keputusan
lama yang disebut di bawah.

1. **Profil RT05 (website).** Menu dan judul "Profil RT" menjadi "Profil RT05". Halaman `/profil` tidak lagi menulis
   pengurus secara mati di Blade: website membaca `/api/v1/public/site-profile` (cache dan cadangan sama dengan artikel;
   belum terbit/404/API mati → `resources/data/profil.json`, salinan byte-identik seeder). Profil mendapat kolom
   `tentang` (≤3000, paragraf dipisah baris kosong) berisi cerita Taman Kedaung yang ditulis agent dari fakta terverifikasi
   (Kelurahan Kedaung, Kecamatan Pamulang, Kota Tangerang Selatan; dulu bagian Kecamatan Ciputat) tanpa angka atau tahun
   karangan. Migrasi data `2026_10_21_000200` mengisi `tentang` hanya bila belum ada. Pengurus mengedit wilayah,
   ringkasan, cerita, dan daftar pengurus (tambah/hapus, 1–12 orang) di **CMS web `/pengurus/profil`** dan di aplikasi.
   Ini memperluas batas "login web hanya Artikel dan Dokumentasi" khusus untuk profil RT, atas permintaan pemilik.
   Aplikasi lama yang tidak mengirim `tentang` tidak menghapus cerita yang ada.
2. **Transparansi iuran dihapus dari warga.** Mengubah ADR26/BR15/FR16: `GET /dues/transparency` kini khusus pengurus
   (warga 403) dan kartu transparansi hilang dari aplikasi warga. Warga hanya melihat tagihan rumahnya sendiri.
3. **Konfirmasi pembayaran.** Warga dapat mengirim foto bukti transfer (`POST /dues/confirmations`, tabel
   `konfirmasi_iuran`, ditranskode langsung seperti foto pengaduan, maks 5/hari) atau chat bendahara lewat WhatsApp.
   Ini **bukan** pembayaran: status tagihan tidak berubah sampai pengurus mencatat pembayaran offline; pengurus lalu
   menandai bukti selesai atau menolaknya dengan catatan. Tetap tanpa pembayaran online, QRIS, atau checkout.
4. **WhatsApp tanpa API.** Semua tombol memakai tautan `https://wa.me/<nomor>` (nomor dinormalisasi ke 62…). Nomor
   bendahara disimpan di `system_settings` (`kontak.pengurus`), diubah pengurus lewat aplikasi, dibaca semua akun aktif.
   Nomor uji dari pemilik **tidak** disimpan di Git; diisi lewat aplikasi di staging. Pengurus juga mendapat tombol
   WhatsApp di samping setiap anggota keluarga yang nomornya terisi.
5. **NIK dan nomor KK opsional.** Mengubah BUSINESS_RULES D, SECURITY "Data pribadi", PRD §10, dan ERD "tidak
   dikoleksi": `warga.nik` dan `keluarga.nomor_kk` (16 digit) boleh diisi akun utama untuk keluarganya atau pengurus
   untuk keluarga mana pun; tidak pernah wajib dan tidak diminta saat daftar. Disimpan dengan cast `encrypted` (APP_KEY),
   API hanya mengirim bentuk tersamar (`3674••••••••0001`), audit hanya mencatat nama kolom. Akun tambahan hanya membaca
   bentuk tersamar. Impor dari Excel RT dan ekspor berisi NIK belum dibuat (perlu keputusan dan dasar hukum terpisah).
   Konsekuensi: rotasi APP_KEY production wajib menyertakan migrasi ulang enkripsi kolom ini.
6. **Kebijakan Privasi dan lengkapi data.** Setelah masuk, akun aktif wajib membaca dan menyetujui Kebijakan Privasi
   versi terbaru (`akun.privasi_versi`, `POST /auth/privacy-consent`, versi di `App\Support\Privacy::VERSION`);
   akun menunggu tetap ke halaman menunggu. Teks di aplikasi (`privacy_policy.dart`) dan `docs/PRIVACY_NOTICE.md`.
   Kontak resmi, masa simpan setelah pindah, dan batas waktu tanggapan belum diputuskan pemilik, jadi teks merujuk ke
   pengurus lewat aplikasi tanpa nomor/email karangan. Beranda akun utama menampilkan kartu opsional "Lengkapi data
   keluarga" bila WhatsApp, NIK, atau nomor KK kepala keluarga masih kosong ("Nanti saja" berlaku per sesi).
7. **Tombol Kembali** tetap seperti ADR34; syarat daftar tidak berubah (email, kata sandi, token, alamat; WhatsApp
   opsional).

### ADR36 — Penutupan M15 atas keputusan pemilik; sisa gate dipindah ke M16

Tanggal: 22 Oktober 2026 (jawaban pemilik di sesi Claude). Status: **diputuskan**.

1. **M15 passed** dengan bukti UAT berupa: uji tim pemilik putaran 1–3 (19–21 Okt; temuan diperbaiki ADR32–ADR35), demo aplikasi
   ke Ketua RT pada 20 Okt 2026 pukul 20.00 WIB (pemilik melaporkan "bagus"; menghasilkan permintaan M15b), dan uji agent di emulator
   pada APK 1010 dan 1011 dengan akun sintetis staging. **Tidak ada nilai kemudahan 1–5 per peserta** yang dicatat; angka tidak
   dikarang. Target TESTING.md "≥80% nilai 4–5" tidak diukur dan diterima pemilik sebagai risiko.
2. Gate lain M15 terpenuhi: alur kritis lulus (tes otomatis rest-api 340, Flutter 267, website 21; live CMS 21/21 dan 9/9), tidak ada
   bug high/critical terbuka, provider nyata bekerja di staging (Neon, FCM, email), APK bertanda tangan kunci tetap terpasang (1011).
3. **Dipindah ke M16** (bukan dibatalkan): verifikasi developer Android (identitas pemilik), kontak resmi dan masa simpan di Kebijakan
   Privasi, latihan pindah/kembali ke PostgreSQL cadangan (ADR29), uji pada hosting production Biznet (profil shared; preflight
   SHARED_HOSTING sebelum membeli), uji aksesibilitas manual TalkBack, dan pemulihan otomatis foto/push yang masih menunggu sweep per
   jam. Issue #47 (bukti performa 404) ikut ke M16.
4. Permintaan pemilik untuk rilis berikutnya: setiap versi APK baru langsung diberitahukan (nomor, tanggal, jam, tautan), dan bug yang
   ditemukan di versi sebelumnya wajib sudah diperbaiki serta dikunci tes regresi sebelum rilis.

### ADR37 — M16 tanpa verifikasi developer Android; verifikasi menjadi opsi terakhir

Tanggal: 22 Oktober 2026 (jawaban pemilik di sesi Claude). Status: **diputuskan**.

1. Pemilik menunda pendaftaran Android Developer Console (biaya US$25 sekali bayar, KTP + bukti alamat, kartu Visa/Mastercard)
   setelah membahas risiko akun Gmail diretas dan ketergantungan pada identitas pribadi. Verifikasi menjadi **opsi terakhir**,
   bukan gate M16.
2. Dasar: aturan yang berlaku di Indonesia sejak 30 September 2026 hanya memeriksa pemasangan lewat toko yang berpartisipasi.
   Unduhan langsung dari situs resmi belum diperiksa (FAQ Google, dicek 22 Okt 2026). Warga tetap melihat izin bawaan Android
   "pasang aplikasi tidak dikenal" dan mungkin pemindaian Play Protect. Kepercayaan dibangun lewat halaman unduh resmi, SHA-256,
   panduan pasang, versi 1.0.0, dan sosialisasi pengurus.
3. Risiko yang diterima: Google merencanakan pemeriksaan semua aplikasi pada 2027. Bila berlaku, aplikasi tanpa developer
   terverifikasi hanya bisa dipasang lewat "advanced flow". Pantau pengumuman Google. Bila diperlukan, daftar memakai nama paket
   `tech.morriz.takeda` dan kunci rilis yang sama (ADR31), jadi warga tidak perlu memasang ulang.
4. Sebelum pendaftaran (bila nanti dilakukan): amankan Gmail dan GitHub dengan 2FA dan kode cadangan, pisahkan kata sandi kunci
   rilis dari Drive yang sama, dan siapkan Pengelola Akun Tidak Aktif Google. Dicatat di [M16_PLAN.md](M16_PLAN.md) bagian 3.

### ADR38 — Keputusan pemilik M16 (22 Okt 2026) dan perbaikan audit keamanan bagian kode

Tanggal: 22 Oktober 2026 (jawaban pemilik di sesi Claude). Status: **diputuskan**.

1. **Admin pertama (K5):** sementara memakai staging dengan email RT `takedatamankedaung@gmail.com` (akun pengurus dibuat
   agent lewat `rt05:pengurus buat`, kata sandi diberikan ke pemilik lewat berkas catatan lokal, tidak di Git/chat). Production
   dibuat ulang saat live.
2. **Backup offsite:** Google Drive pemilik (penyimpanan masih lega). Dump tetap terenkripsi sebelum keluar mesin operator.
3. **Lokasi (K7):** tetap "Ciputat" di judul, deskripsi, footer, dan kontak; teks profil boleh menjelaskan Kecamatan Pamulang.
4. **Belum diputuskan:** domain production (K1) dan kontak resmi + masa simpan privasi (K4) belum didiskusikan dengan pengurus.
5. **Audit keamanan (sesi "Menjalankan aplikasi Android tanpa RAM", 22 Okt), bagian kode yang dikerjakan:** token
   registrasi diganti otomatis setelah `RegistrationToken::MAX_FAILURES` (30) salah tebak lintas IP (kolom
   `token_registrasi.percobaan_gagal`, event `token.dirotasi_otomatis` ke inbox pengurus); event `akun.registrasi_utama` kini
   memberi tahu pengurus; ekspor CSV Kas dan Pembayaran menghormati `?periode` (tanggal transaksi/bayar); `/health/ready`
   menyimpan hasil cek database 10 detik; `mask_bindings_in_exception_messages` aktif. Butir VPS (SSH tanpa password),
   setelan GitHub (reviewer environment `release`, proteksi `main`), dan rotasi kredensial lama menunggu izin eksplisit pemilik.
6. **Jawaban lanjutan 22 Okt ±10.15 WIB:** setelan GitHub **dibiarkan seperti sekarang** (tanpa proteksi `main` dan tanpa reviewer
   environment `release`); akun kolaborator `takeda05` adalah akun pemilik sendiri khusus RT05. SSH VPS lama tidak diubah sampai
   habis 4 Nov; VPS baru (2 Nov) langsung login kunci saja + firewall/fail2ban setelah konsol browser Hostinger dipastikan bisa
   masuk, dengan cadangan kunci SSH di Drive pribadi pemilik (PC pemilik hanya satu). Rotasi kredensial lama saat pindah VPS.
7. **Performa staging (uji beban 22 Okt):** penyebab P95 naik dari 781 ms (M15) ke 1,7 dtk: (a) website menunggu tiga panggilan
   API setiap jendela fresh 15 dtk habis dan banyak pengunjung melakukannya bersamaan; (b) FrankenPHP bawaan hanya 2 thread per
   CPU (4 di VPS 2 CPU), padahal tiap request API menunggu koneksi baru ke Neon ±184 ms + ±18 ms per query. Perbaikan: website
   menyajikan last-good lalu memperbarui setelah response (satu proses, kunci file); `FRANKENPHP_CONFIG` api `num_threads 16`,
   web `num_threads 8` (bisa diganti `RT05_API_FRANKENPHP_CONFIG`/`RT05_WEB_FRANKENPHP_CONFIG`). Koneksi persisten ke Neon
   sengaja tidak dipakai (dapat menahan compute tetap bangun, ADR31).
8. **Sisa audit bagian kode (22 Okt siang):** tagihan, pembayaran, dan alokasi dikunci trigger database (migrasi
   `2026_10_22_000200_kunci_tagihan_pembayaran`): tagihan hanya boleh berubah status; pembayaran hanya tercatat → dibatalkan
   sekali dan tidak boleh dihapus; alokasi hanya dibatalkan sekali dan tidak boleh dihapus. Tagihan tanpa alokasi masih boleh
   dihapus (FK alokasi menolak yang pernah dibayar). CMS `/pengurus` memakai CSP ketat (`script-src 'self'`, kecuali env local).
   Aplikasi menghapus salinan foto di folder cache setelah pengaduan terkirim atau foto bukti/edit sudah dibaca ke memori.
   Belum: pin versi image + `--pull` saat deploy (mengubah skrip deploy immutable), enumerasi email saat pendaftaran (rendah).

### ADR39 — PostgreSQL cadangan memakai Neon project kedua (menggantikan pilihan Supabase di ADR29)

Tanggal: 22 Oktober 2026 (jawaban pemilik: "buat neon project kedua aja, biar ga ribet"). Status: **diputuskan**.

1. Supabase Free tidak bisa dipakai: akun pemilik sudah memakai dua project aktif (batas paket gratis). Alternatif gratis lain
   dinilai: Aiven Free (PostgreSQL asli, tetapi region tidak bisa dipilih dan dapat dimatikan bila tidak dipakai), Prisma Postgres
   (100 ribu operasi/bulan), CockroachDB (tidak kompatibel penuh: trigger plpgsql, advisory lock), Render (dihapus 30 hari),
   Railway/Koyeb (berbayar/jam terbatas).
2. Cadangan = Neon project **`rt05-takeda-cadangan`** (`long-star-75282377`, aws-ap-southeast-1, PostgreSQL 17, 0,25 CU,
   scale-to-zero). Kuota 100 CU-jam terpisah dari project utama, jadi kuota habis di project utama tidak mematikan cadangan.
   Risiko yang diterima: gangguan Neon atau akun Neon ikut mengenai cadangan; Aiven bisa ditambahkan nanti sebagai lapis kedua.
3. Role: `rt05_owner` (pemilik schema, migrasi/sinkron) dan `rt05_app` (runtime, DML saja) dibuat lewat SQL, bukan API Neon,
   karena role buatan API otomatis anggota `neon_superuser`. Kredensial hanya di berkas privat (PC operator `~/.rt05`, VPS
   `/root/.rt05/standby`), tidak di Git.
4. Sinkron satu arah utama → cadangan dengan `infra/scripts/standby-sync.sh` (pg_dump → pg_restore --clean, bandingkan baris +
   total rupiah). Prinsip ADR29 lain tetap: satu penulis, pindah terencana ~85% kuota, kembali dengan salinan utuh.
5. Bukti 22 Okt: sinkron staging → cadangan 19 dtk, 13 tabel cocok; API image `b1d080d` dengan role `rt05_app` di cadangan:
   `rt05:db-smoke` tulis/baca ok + DDL ditolak, `rt05:rekonsiliasi-keuangan` cocok (saldo sama). Belum: latihan pindah + kembali
   pada staging yang sedang dipakai (perlu jendela waktu yang disepakati pemilik) dan jadwal sinkron otomatis (setelah production).
6. Kuota project utama per 22 Okt: active_time 822.860 dtk (±229 jam × 0,25 CU ≈ 57 CU-jam dari 100), reset 1 Nov.

### ADR40 — Air Bersih KSM: calon fitur pengurus RT05, sementara hanya tautan

Tanggal: 23 Oktober 2026 (instruksi pemilik). Status: **diputuskan untuk tahap sementara; penggabungan menunggu diskusi tim**.

1. **Air Bersih KSM** = aplikasi pengurus KSM Banyu Bening (koperasi air warga RT 05 RW 07 Taman Kedaung): catat meter air,
   terbitkan tagihan air, catat pembayaran. Repo terpisah `morrispes5/air-bersih-ksm-claude` (folder lokal pemilik
   `Documents/AIR BERSIH KSM CLAUDE`), stack SvelteKit 3 + Drizzle + WoWSQL + Better Auth, live di
   https://airbersih-ksm-claude.vercel.app dengan akun sendiri. Dokumen kanonik: `docs/PRD.md` di repo itu (Fase 6).
2. Keputusan pemilik: Air Bersih KSM **bukan aplikasi yang berdiri sendiri selamanya**, melainkan **calon fitur/subfitur RT05**
   di bagian pengurus (admin), web dan mobile. Penggabungan kode menunggu diskusi pemilik dengan tim capstone.
3. **Sementara hanya tautan** (tidak ada data air bersih di database RT05, tidak ada API, tidak ada login bersama):
   - Website: Area Pengurus (`/pengurus`, sidebar) → "Tagihan air KSM", tab baru, URL dari
     `config('services.air_bersih_ksm.url')` (env `AIR_BERSIH_KSM_URL`, bawaan URL Vercel di atas).
   - Mobile: pengurus → Lainnya → kartu "Air bersih KSM" → "Tagihan air KSM" (`lib/features/pengurus/air_bersih_link.dart`),
     dibuka di browser. Gagal membuka → pesan, tanpa crash.
4. Saat penggabungan dibuka nanti (milestone baru, bukan diam-diam): data & aturan bisnis pindah ke `rest-api`/Neon sesuai
   AGENTS (bukan WoWSQL); layar pengurus di aplikasi mobile; perlu hak terpisah **pengurus KSM** karena BR07 membuat semua admin RT
   setara sementara tidak semua pengurus RT adalah pengurus KSM; perhitungkan kuota Neon (100 CU-jam/bulan). Aturan tagihan air
   (tarif per m³ + biaya admin, pasif = admin saja, nomor KSM-001, jatuh tempo +8 hari, foto meter 6 bulan) mengikuti PRD Air
   Bersih KSM; data dapat dipindah dari file "Unduh cadangan" Excel aplikasi itu. Tautan sementara (butir 3) dihapus setelah
   fitur asli tersedia.

### ADR41 — Air Bersih KSM tetap aplikasi terpisah; menu berlogo khusus pengurus (menggantikan butir 2–4 ADR40)

Tanggal: 24 Oktober 2026 (instruksi pemilik). Status: **diputuskan**.

1. Air Bersih KSM **tidak digabung** ke RT05 dan **tidak ada API/login bersama**. Aplikasi itu tetap berdiri sendiri
   (SvelteKit + WoWSQL + Vercel) dengan login sendiri; akun air bersih hanya diberikan pemilik kepada Ketua RT. Rencana
   penggabungan/porting di ADR40 butir 2 dan 4 dibatalkan. Tidak ada tabel, endpoint, atau hak baru di `rest-api`.
2. RT05 hanya menyediakan **pintu masuk** "Air Bersih KSM" dengan **logo KSM Banyu Bening** (tanpa ikon panah) yang
   mengalihkan pengurus ke aplikasi itu; di sana pengurus login lagi.
3. **Hanya pengurus** (semua admin RT05, BR07: hak setara) yang melihat menu itu. **Warga tidak boleh melihatnya**:
   - Mobile: kartu di Lainnya pengurus (`lib/features/pengurus/air_bersih_link.dart`); warga tidak punya tab itu (diuji
     dengan aplikasi utuh untuk kedua peran).
   - Web: sidebar Area Pengurus hanya di mode server, dirender `hidden` dan dibuka `cms-preview.js` setelah `/me`
     terbukti `peran = pengurus`. Pratinjau statis Vercel (tanpa login) dan halaman publik tidak memuatnya sama sekali.
4. Logo: `website/public/images/logo/air-bersih-ksm.png` = salinan byte-identik `static/logo-ksm.png` repo Air Bersih;
   `mobile/assets/brand/air-bersih-ksm.png` byte-identik dengan website (diuji).

### ADR42 — Fitur tambahan RT: tanggal lahir anggota keluarga dan statistik kelompok umur warga

Tanggal: 24 Oktober 2026 (permintaan Pak RT lewat pemilik; pemilik menyetujui kelompok usulan dan persetujuan ulang privasi).
Status: **diputuskan**. Fitur tambahan RT di luar M00–M16 (seperti M15b), rilis APK 1015.

1. `warga.tanggal_lahir` (date, nullable, migrasi aditif `2026_10_24_000100`). Umur **tidak disimpan**; dihitung tahun penuh
   per tanggal hari ini di WIB (`App\Domain\Residents\AgeGroups`, sama dengan `birth_date.dart` di aplikasi). Validasi
   1900-01-01 s.d. hari ini. Opsional di semua jalur.
2. Kelompok (dasar: siklus hidup Cek Kesehatan Gratis Kemenkes; lansia ≥60 sesuai UU 13/1998; dirinci untuk RT):
   balita 0–5, anak-anak 6–12, remaja 13–17, dewasa 18–59, lansia 60–69, lansia 70+ ≥70.
3. Pengisian: akun utama untuk keluarganya (tambah/ubah anggota, termasuk kepala lewat data anggota); **pengurus CRUD penuh**
   (tambah anggota, ubah, kosongkan, arsipkan) sehingga Pak RT dapat mengisi dari data manual RT bila warga tidak mengisi.
4. `GET /api/v1/admin/age-stats` khusus pengurus: total warga aktif, jumlah per kelompok, belum diisi, ringkasan per rumah,
   daftar warga yang dapat disaring kelompok, rentang umur bebas (`min`/`max`, mis. 60–65), atau `belum_diisi`. Aplikasi:
   tab Warga → **Statistik usia**; ketuk warga untuk mengubah datanya.
5. Privasi: tanggal lahir hanya untuk pengurus dan keluarga sendiri. Kebijakan Privasi versi **2026-10-24** menambah tanggal
   lahir dan tujuannya; semua akun diminta menyetujui ulang sekali (disetujui pemilik). Tanpa jenis kelamin dan tanpa impor
   Excel otomatis (belum diminta).

### ADR43 — Hasil rapat RT 24 Okt 2026: milestone M17–M20, M16 dijalankan sesudah domain diputuskan

Tanggal: 25 Oktober 2026 (dokumen pemilik "JAWABAN CLAUDE DAN MEETING RT 24 OKTOBER 2026" + jawaban pemilik di sesi Claude).
Status: **diputuskan**. Mengubah ADR36/M16 "milestone terakhir": masih ada M17–M20 sebelum rilis penuh.

**Jadwal:** soft launch **beta 8 Nov – Des 2026**, rilis penuh **paling lambat awal 2027**. Beta memakai data warga asli, jadi
harus di **production** (bukan staging, AGENTS); domain diputuskan awal November, lalu M16 production. Urutan kerja:
Urutan awal: M17 → M18 → (2 Nov pindah VPS staging) → M16 production + beta → M19 → M20.
**Perubahan 27 Okt (ADR45): M19 didahulukan sebelum M16; urutan aktif M17 → M18 → M19 → M16 → M20.**

**Fakta dan keputusan yang mengikat (sumber: pemilik/Pak RT):**
1. Kontak resmi pengurus: **Ketua RT Agus Ferdiansyah**; nomor WhatsApp-nya boleh dipublikasikan di halaman Kontak dan Kebijakan Privasi. Nomor diisi lewat
   konten/pengaturan (database), **tidak ditulis di Git** (repo publik).
2. Bendahara **Mas Wirawan** boleh dipublikasikan; nomor WhatsApp bendahara diisi di pengaturan aplikasi (database), bukan Git.
   Sekretaris tetap belum dipublikasikan.
3. Semua pengurus setara hak bisnis (BR07 tetap). **Super admin = akun `takedatamankedaung@gmail.com`**: satu-satunya akun yang
   boleh mengangkat/menurunkan warga menjadi pengurus dari aplikasi (pengurus terakhir tidak bisa diturunkan; diaudit).
   Kata sandi diberikan ke pemilik lewat berkas catatan lokal, tidak di Git/chat. Akun uji sintetis M06 tetap dijaga.
4. Alamat: jalan RT 05 = **Mawar 8 s.d. Mawar 14**; penulisan dibakukan (pilihan jalan, blok, nomor).
5. Kepala keluarga meninggal → pengurus memindahkan kepala ke istri/anak (fitur sudah ada). Akun anak/istri yang mendaftar
   dengan alamat/kepala yang sama otomatis dicocokkan dan masuk keluarga itu **setelah disetujui pengurus** (aturan tetap).
6. **Keuangan (M18, kritis):** iuran bawaan Rp75.000; nominal bayar boleh berbeda.
   - Bayar kurang: bendahara memilih saat menyetujui — **lunas dengan keringanan** (sisa dibebaskan, alasan wajib) atau **kurang
     bayar** (sisa tetap tunggakan).
   - Rumah kedua / rumah jarang dipakai: **tarif khusus per rumah** (nominal, mulai bulan, alasan) diatur pengurus.
   - Bayar lebih: bendahara memilih — **sumbangan ke kas** atau **titipan bulan berikutnya**.
   - Bukti transfer warga memuat nominal (75.000 bawaan atau nominal lain); bendahara menyetujui dengan nominal yang dapat
     dikoreksi; kas bertambah sebesar uang yang benar-benar diterima. Semua nominal di halaman pengurus dapat dikoreksi lewat
     jalur koreksi (pembalikan + rekaman pengganti), tidak pernah diedit diam-diam.
   - **Saldo kas transparan ke warga**: saldo + ringkasan masuk/keluar per bulan (tanpa nama rumah). Status iuran rumah lain
     tetap tertutup (mengubah sebagian ADR26/ADR35).
   - Laporan bulanan **dan tahunan**; Excel `.xlsx` rapi: sheet per bulan, rekap tahunan, tabel rumah × bulan.
7. Masa simpan data setelah warga pindah/meninggal: **12 bulan lalu dianonimkan**; catatan iuran/kas tetap sebagai bukti.
8. **Tombol panik (M19, uji coba):** aktivasi 3 langkah (tekan → baca ketentuan + jenis darurat: kebakaran, kemalingan,
   penyerangan, darurat serius lain → konfirmasi Ya/Batal). Penerima: **semua warga dan pengurus**; **tidak boleh anonim**
   (nama, rumah, jenis). Bunyi seperti alarm di Android (kanal notifikasi alarm, izin pengguna). Penyalahgunaan: peringatan,
   **3 kali → tombol panik akun itu dinonaktifkan**. Bukan pengganti 112/damkar/polisi.
9. **iPhone (M20):** aplikasi iOS asli butuh Apple Developer berbayar (±US$99/tahun, kartu) dan Mac; pemilik tidak punya kartu
   kredit/NPWP. Jalan gratis: **versi web yang dipasang di layar utama iPhone (PWA)** dari kode yang sama/website, diuji di iPhone
   nyata lewat Safari (tanpa emulator). Fitur yang bergantung Android (alarm panik) terbatas di iPhone.
10. Teknis: hosting Biznet NEO Personal Large menunggu jawaban 6 pertanyaan (sudah dikirim); VPS staging baru 2 Nov; backup
    otomatis lewat **GitHub Actions ke Drive pemilik** (bukan PC lokal); pemantau uptime gratis (pemilik diajari); hanya layanan
    gratis (tanpa kartu kredit/NPWP).

**Penerimaan M17, 25 Oktober 2026 (sesi Codex):** pemilik memilih “Ya, emulator cukup” untuk gate penutupan M17,
setelah tes otomatis dan checklist APK 1018 lulus. Bukti dicatat sebagai emulator/staging, bukan HP nyata atau UAT mitra.
Hasil verifikasi di [VERIFICATION_1018.md](evidence/m17/VERIFICATION_1018.md). Gate M16 tetap terpisah.

### ADR44 — M18: pembayaran fleksibel, keringanan, titipan manual, kas dan laporan

Tanggal: 25 Oktober 2026. **Status: diputuskan, disetujui pemilik 25 Oktober 2026.**
Spesifikasi dan tes: [M18_PLAN.md](M18_PLAN.md). Belum mengubah kontrak API/skema/perilaku aktif M17.

**Sudah diputuskan pemilik:** titipan digunakan **atas pilihan pengurus**, bukan otomatis. Tidak perlu meminta
keputusan itu lagi. Semua pengurus setara tetap mengikat (BR07). Pemilik meminta lanjut implementasi M18 setelah rencana disampaikan, dengan banyak pengujian dan gate keuangan ketat.

**Keputusan implementasi:**

1. Tarif khusus per rumah memakai riwayat versi dan mulai bulan. Tagihan menyimpan snapshot; tarif baru tidak
   mengubah tagihan existing. Salah input tarif/keringanan/nominal dikoreksi tercatat, tidak UPDATE nilai asal.
   Koreksi tagihan existing berupa penyesuaian beralasan, pembalikan + pengganti; snapshot asal dan kas tidak diubah.
2. Pembayaran boleh sebagian, berulang, atau berlebih. Kekurangan wajib dipilih sebagai tunggakan atau keringanan
   beralasan; kelebihan sebagai sumbangan atau titipan. Alokasi ke periode terpilih mengikuti bulan tertua.
3. Satu penerimaan uang membuat satu pemasukan kas sebesar uang nyata. Keringanan bukan kas. Penerimaan titipan
   menambah kas sekali; penggunaan manual titipan tidak membuat pembayaran/kas baru. Titipan melekat pada rumah,
   saldo tidak negatif, tanpa pemindahan antarrumah atau pencairan otomatis.
4. Bukti transfer menyimpan nominal pengajuan asli. Persetujuan bernominal terkoreksi membuat pembayaran dan kas
   dalam satu transaksi, alasan koreksi wajib, tautan bukti unik. Bukti historis tidak dipasangkan secara perkiraan.
5. Koreksi = pembalikan + pengganti atomik, alasan wajib, histori asal tetap. Titipan yang sudah dipakai harus
   dibalik penggunaannya dahulu sebelum sumber uang dikoreksi; tidak membatalkan pelunasan lain diam-diam.
6. Integer rupiah, CHECK/FK/unique dan trigger menjaga ledger; satu advisory lock keuangan + row lock berurutan,
   idempotensi existing dan fingerprint pratinjau mencegah retry/concurrency mengubah arti transaksi. Kas bertanda
   existing dipertahankan. Rekonsiliasi diperluas untuk seluruh persamaan dan harus menghasilkan 0 masalah.
7. Warga aktif melihat tagihan/tunggakan/titipan rumah sendiri serta kas agregat bulanan tanpa identitas rumah
   lain. Mengubah sebagian ADR26/35, tidak membuka `/dues/transparency` ke warga. Kebijakan privasi harus diperbarui
   dan persetujuan memvalidasi versi teks yang benar-benar ditampilkan client.
   Implementasi: teks M18 versi 26 Oktober 2026, aktif bersama flag keuangan v2. Saat flag nonaktif server tetap
   meminta versi 25 Oktober; APK baru membawa kedua teks. Versi server yang tidak dikenali APK tidak dapat disetujui
   dengan hanya menyalin nomornya. Endpoint kas warga menolak akses sebelum persetujuan teks M18.
8. Laporan bulanan/tahunan dan XLSX memakai satu layanan perhitungan. Tahun kalender, WIB, 14 sheet (rekap tahun,
   rumah×bulan, 12 bulan), angka sama dengan API, koreksi lintas bulan terpisah. OpenSpout 4.32.0 diusulkan setelah
   dry-run dependency berhasil; belum ditambahkan ke repo.
9. Implementasi PR kecil: DB/domain → API/OpenAPI/ERD → mobile pengurus → transparansi warga → laporan/Excel.
   Flag default off; setelah aktif, mutasi keuangan perlu client kontrak v2. Jangan rollback ke kode M17 sesudah
   transaksi v2 tercatat. Staging sintetis + emulator + rekonsiliasi dahulu, satu APK M18 yang dibagikan sesudah lulus.

**Persetujuan:** instruksi pemilik 25 Okt “lanjut ke milestone 18 ... harus banyak pengujian”. Implementasi boleh dimulai; semua angka PASS M17 bukan bukti penerimaan M18.

### ADR45 — M19 tombol panik sebelum M16; dokumentasi lokal tanpa akses origin otomatis

Tanggal: **27 Oktober 2026**. Status: **diputuskan oleh pemilik**.

Pemilik mengoreksi langkah berikutnya: “ubah ke milestone 19 ... panic button dulu” dan meminta berfokus pada
dokumentasi Claude karena akses `origin` berulang memunculkan permintaan kata sandi Git di PC.

1. Urutan kerja aktif menjadi **M17 → M18 → M19 → M16 → M20**. Menggantikan bagian urutan ADR43;
   ketentuan tombol panik ADR43 butir 8 dan ROADMAP M19 tetap berlaku. M18 tetap passed staging/emulator.
2. M19 dimulai dengan merinci rencana dari dokumentasi yang sudah ada: [M19_PLAN.md](M19_PLAN.md).
   Status awal perencanaan, bukan fitur selesai atau bukti alarm bekerja. Gate HP nyata M19 tetap wajib.
3. Jadwal pindah VPS staging 2 Nov dan target beta 8 Nov dari ADR43 tetap rencana yang harus dinilai terhadap
   hasil M19. Perubahan prioritas tidak menghapus gate M16 dan tidak mengotorisasi perubahan production/DNS.
4. Sesi lanjutan memakai dokumentasi dan Git lokal; **jangan fetch, pull, push, atau mengakses remote `origin`
   secara otomatis**. Otorisasi remote sebelumnya tidak dipakai sebagai alasan mengulang akses yang kini dilarang.
   Akses remote menunggu instruksi baru pemilik. Tidak mengubah credential helper, URL remote, atau autentikasi.

**Eksekusi lokal 27 Okt:** pemilik kemudian meminta “okee gass lgsg aja eksekusi”. Implementasi M19 lokal
diotorisasi; larangan origin tetap berlaku. Default teknis kandidat, tes dan gate ditulis di M19_PLAN bagian 7
dan [LOCAL_IMPLEMENTATION.md](evidence/m19/LOCAL_IMPLEMENTATION.md). Ini bukan penerimaan alarm HP nyata atau izin production.

**Rilis uji 27 Okt:** pemilik kemudian meminta memakai Hostinger/Chrome/plugin untuk memperbarui unduhan ke build
terbaru agar diuji di HP, serta memastikan shortcut ada di Home. Jalur teknis rilis menggunakan API GitHub untuk
publikasi kode/PR/CI/build bertanda tangan dan jalur staging Hostinger yang sudah ada; **tidak menjalankan transport
Git ke origin di PC atau mengubah autentikasi Git**. Sertifikat APK lama dipertahankan. API M19 ikut dipasang di staging,
audience uji dibatasi akun sintetis; tidak production atau broadcast warga asli. Gate HP nyata tetap terbuka.

### ADR46 — Pembaruan APK dari dalam aplikasi

Tanggal: **27 Oktober 2026**. Status: **diputuskan oleh pemilik**.

Pemilik bertanya apakah aplikasi bisa memperbarui diri "kayak Claude Code dan Codex": ada tombol versi terbaru lalu
langsung terpasang. Jawaban pemilik atas penjelasan batas Android: “Gas, kerjain fitur update APK dari dalam aplikasi.
Rilisnya digabung sama revisi hasil uji HP aku nanti.”

1. Sumber tetap `/unduh/versi.json` di situs resmi yang sama dengan API (M16). Aplikasi hanya menerima berkas
   `/unduh/*.apk` relatif dengan SHA-256 64 heksa; entri lain diabaikan dan kembali ke tautan halaman unduh resmi.
2. Android memilih APK sesuai ABI HP (urutan `Build.SUPPORTED_ABIS`), mengunduh ke cache aplikasi
   (`cache/pembaruan`), lalu **sebelum** sesi pemasangan: SHA-256 harus sama dengan `versi.json`, paket harus
   `tech.morriz.takeda`, dan versionCode lebih tinggi dari yang terpasang. Gagal = berkas dihapus, tidak dipasang.
3. Pemasangan memakai `PackageInstaller` dengan izin `REQUEST_INSTALL_PACKAGES`. Android tetap meminta izin
   "Izinkan dari sumber ini" sekali dan konfirmasi **Install** setiap pembaruan; aplikasi di luar Play Store tidak bisa
   memasang diam-diam. Tanda tangan tetap kunci rilis ADR31; APK bertanda tangan lain ditolak Android.
4. Pop-up "Versi baru tersedia" muncul sekali setiap aplikasi dibuka, hanya bila shell tampil paling atas (tidak
   menutupi halaman darurat/notifikasi). Tombol **Perbarui sekarang** tetap ada di kartu Tentang aplikasi; tautan
   halaman unduh resmi tetap sebagai cadangan. Tidak ada pembaruan wajib atau pemblokiran versi lama.
5. Warga yang memasang APK sebelum fitur ini (≤1025) memperbarui manual sekali dari Drive/`/unduh`; sesudahnya lewat
   tombol. Fitur ini dirilis bersama revisi uji HP M19 dalam satu APK, bukan rilis tersendiri. Penerimaan alur
   unduh-pasang di HP nyata memerlukan dua build berurutan yang sama-sama memuat fitur ini.

### ADR47 — Peta Google dan alamat lingkungan di website

Tanggal: **29 Oktober 2026**. Status: **diputuskan oleh pemilik**.

1. Teks footer tetap **"Taman Kedaung, Ciputat"** (ADR38). Baris itu adalah tautan ke peta pengurus
   `https://maps.app.goo.gl/jzVGMiRRp8nV5otd7` (tab baru). Bukan daftar gang di footer.
2. Alamat lengkap dan 7 gang ditampilkan di **Profil RT05** (bukan CMS `tentang`): RT 05 RW 07 Perum Taman Kedaung;
   Kel. Kedaung, Kec. Pamulang, Kota Tangerang Selatan **15445**; gang Mawar 8, 9, 10, 11, 12, **12A/13**, dan 14.
   Penulisan publik **RT 05 RW 07**, bukan 005/007.
3. Halaman Kontak menambah kode pos dan tautan peta yang sama pada baris Lingkungan; daftar gang tidak diulang di situ.

### ADR48 — Revisi alur Tombol Panik (M19R)

Tanggal: **29 Oktober 2026**. Status: **diputuskan oleh pemilik** (brief M19R). Mengubah sebagian ADR43 butir 8 dan audit 27 Oktober.

1. Aktivasi tetap tiga langkah: tekan FAB → baca ketentuan (wajib scroll sampai bawah) → konfirmasi dengan **geser slider**. Bukan dropdown jenis + Ya/Batal.
2. **Jenis darurat tidak wajib** sebelum alarm menyala. Pelapor boleh mengisi chip opsional setelahnya. APK lama yang masih mengirim `jenis` tetap diterima.
3. FAB merah 56dp hanya di tab Beranda/Ringkasan (bukan di navbar, bukan di semua tab). Ikon sirine. Saat fitur/akun nonaktif, FAB abu-abu tetap tampil.
4. Toggle pengurus aktif/nonaktif pindah ke Lainnya, bukan di halaman ketentuan.
5. Pelapor dapat membatalkan alarm aktif (`dibatalkan_pelapor`); tidak dihitung penyalahgunaan. Riwayat tidak dihapus.
6. Judul notifikasi penerima: **"DARURAT di RT 05"**. Isi push tetap generik tanpa nama/rumah di layar kunci (aturan M19); identitas hanya lewat API terautentikasi. Jenis disebut di isi hanya jika sudah terisi saat fanout.
7. Belum diputuskan pemilik: arti "semua keluarga"; FAB di semua tab; ikon SOS vs sirine (default sirine).

### ADR49 — Impor rekap iuran bendahara sebagai "lunas di buku lama"

Tanggal: **29 Oktober 2026**. Status: **diputuskan pemilik** (arah kerja); nilai tarif per rumah menunggu bendahara.
Rincian: [M18_IMPOR_BUKU_LAMA.md](M18_IMPOR_BUKU_LAMA.md).

1. Data awal iuran berasal dari Excel rekap bendahara. Yang diimpor hanya alamat rumah, tarif, dan angka bayar per bulan
   tahun berjalan. **NIK, No KK, nama, pekerjaan tidak diimpor**; warga tetap mendaftar sendiri dan dicocokkan ke rumah.
2. Bulan yang sudah dibayar sebelum aplikasi dicatat sebagai **pelunasan buku lama tanpa kas**. Uangnya masuk aplikasi
   sekali lewat saldo awal kas resmi bendahara. Tidak dicatat sebagai pembayaran agar kas tidak terhitung dua kali.
3. Nominal yang berbeda dari tarif umum tidak ditebak: impor diblokir sampai berkas keputusan menetapkan tarif khusus
   (dengan alasan) atau menegaskan tarif umum. Kelebihan bayar di buku lama hanya dilaporkan.
4. Impor dua tahap (cek tanpa tulis → terapkan), satu kali per tahun, satu transaksi, audit angka saja, tanpa notifikasi.
   Pelaksanaan production memerlukan izin pemilik; uji dahulu pada branch Neon salinan.
5. Koreksi per bulan lewat aplikasi: pembatalan pelunasan buku lama dengan alasan (append-only).
6. Pekerjaan ini digabung di branch PR #103 (M19R) atas instruksi pemilik 29 Okt agar merge bersama.

### ADR50 — Alarm darurat berdering seperti panggilan

Tanggal: **29 Oktober 2026**. Status: **diputuskan pemilik** ("semua warga dan pengurus dapat semacam telepon berkelanjutan").
Mengubah sebagian ADR43 butir 8 (bunyi alarm sekali lewat kanal notifikasi).

1. Push alarm (`jenis darurat`) dikirim **data-only** prioritas tinggi dengan `alarm=1`. Penerima Android aplikasi
   (`EmergencyAlarmReceiver`) menampilkan notifikasi kanal baru `rt05_darurat_v2` yang **berdering berulang**
   (FLAG_INSISTENT) sampai dibuka, diusap, atau 10 menit (umur alarm). Berlaku juga saat aplikasi tertutup.
2. Saat HP terkunci/layar mati: **layar alarm penuh** generik ("DARURAT di RT 05", tombol Buka detail / Matikan bunyi).
   Detail nama/rumah hanya di aplikasi setelah HP dibuka kuncinya (privasi layar kunci tetap).
3. Izin: notifikasi (Android 13+, diminta aplikasi) dan **notifikasi layar penuh** (Android 14+, diizinkan pengguna di
   pengaturan). Beranda menampilkan kartu "Izinkan alarm darurat" bila salah satunya belum aktif. Tanpa izin layar penuh,
   alarm tetap berdering sebagai notifikasi.
4. Pembatalan oleh pelapor mengirim `alarm_selesai=<id kejadian>` sehingga dering di HP penerima berhenti.
5. APK lama (≤ build sebelum ADR50) tidak membunyikan alarm data-only saat aplikasi tertutup: semua penguji/warga wajib
   memasang APK terbaru. Penerima tetap bergantung pada pengaturan baterai/OEM HP; uji di HP nyata tim.

### ADR51 — Ganti akun di HP untuk pemilik dua rumah

Tanggal: **31 Oktober 2026**. Status: **diputuskan pemilik** (pilihan "Ganti akun di HP", rencana 31 Okt). Bagian domain
akun M17; dirilis bersama APK 1028 sebelum soft launch 8 Nov.

1. Satu rumah tetap satu akun utama (tautan akun → keluarga → penghunian aktif tidak berubah). Pemilik dua rumah memakai
   dua akun (email berbeda, mis. alias Gmail `nama+rumah2@`), masing-masing lewat pendaftaran dan persetujuan pengurus.
   Server tidak diubah; akun "satu akun banyak rumah" ditunda sampai setelah peluncuran.
2. HP menyimpan token tiap akun di secure storage dan berpindah setelah `GET /auth/me` berhasil (PR #107, Natanael +
   Cursor). Keluar hanya melepas akun aktif; akun lain tetap tersimpan.
3. Semua provider data akun memakai `accountApi(ref)` (mobile/lib/core/api.dart) sehingga dimuat ulang saat akun aktif
   berganti. Tanpa ini, provider autoDispose yang langsung ditonton tab baru menampilkan data rumah sebelumnya (audit
   Claude 31 Okt, tes regresi di `test/account_switch_test.dart`).
4. Push/alarm terdaftar ke akun aktif (`PUT /devices/{id}` memindahkan baris perangkat). Alarm panik tetap berbunyi sekali
   per HP. Notifikasi akun yang tidak aktif hanya ada di Kotak masuk akun itu.
5. Tarif rumah kedua yang dinegosiasikan memakai tarif khusus beralasan (ADR44), bukan fitur baru.

### ADR52 — Pratinjau data iuran asli di staging

Tanggal: **31 Oktober 2026**. Status: **diizinkan pemilik** ("Aku mau liat dulu di staging … biar nanti pas production
nya ga salah tampilan"). Pengecualian sekali dari aturan "data asli hanya di production".

1. Pratinjau memakai branch Neon terpisah `pratinjau-data-asli` dari branch staging. Data uji staging tidak disentuh dan
   staging dikembalikan ke branch data uji setelah pemilik melihat. Branch pratinjau dihapus setelah production jalan.
2. Yang masuk hanya hasil impor ADR49: alamat rumah, tarif, dan status bayar per bulan. NIK, No KK, dan nama tidak masuk.
   Excel tetap di PC, tidak diunggah ke VPS/Git/CI. Saldo awal kas tidak diisi.
3. Hanya akun pengurus staging yang melihat status bayar seluruh rumah. Tidak ada notifikasi ke warga.

### ADR53 — Pemutihan, bayar sesuai kemampuan, dan cara bayar tunai/transfer

Tanggal: **31 Oktober 2026**. Status: **diputuskan pemilik** (pesan 31 Okt: warga yang tidak pernah bayar "ada
pemutihan … nggak usah bayar, tapi bulan depan bayar"; "dibayar 50.000 itu nggak ada tunggakan … kesadaran diri dia
sendiri"; rekap "ada yang bayar cash maupun lewat TF"; data rekap lengkap sampai September 2026). Mengubah sebagian
BR iuran fleksibel (ADR44 butir "kurang wajib tunggakan atau keringanan beralasan").

1. **Bayar di bawah tarif = lunas, tanpa tunggakan.** Pilihan `perlakuan_kurang=sukarela` menutup sisa dengan
   keringanan jenis `sukarela`; alasan opsional (bawaan "Bayar di bawah tarif sesuai kemampuan"). Kas bertambah sebesar
   uang diterima. Ini pilihan bawaan di HP. Pengurus tetap bisa memilih **Dicicil** (`kurang_bayar`, sisa ditagih) atau
   keringanan beralasan. Label tagihan "Lunas" (atau "Lunas (buku lama)").
2. **Pemutihan buku lama.** `rt05:impor-buku-lama --putihkan`: bulan buku lama yang tidak dibayar dicatat keringanan jenis
   `pemutihan` (label "Diputihkan"), yang dibayar kurang dicatat `sukarela`. Tanpa kas, bukan tunggakan. Mulai bulan
   sesudah batas buku lama tagihan berjalan biasa. Pemutihan tercatat dan dapat dibatalkan per bulan seperti keringanan.
3. **Cara bayar.** `pembayaran_iuran.metode` (`tunai`/`transfer`), dipilih pengurus saat mencatat; persetujuan bukti
   transfer warga selalu `transfer`. Impor membaca sel bulan yang berwarna oranye/biru (keterangan rekap "pembayaran via
   TRF") sebagai `transfer` pada `pelunasan_buku_lama.metode`. Sel tanpa warna tidak ditebak tunai: metodenya kosong.
   Rekap 29 Okt yang dipegang Claude belum punya sel bulan berwarna transfer (warna hanya di baris keterangan), jadi
   tanda TF baru muncul bila bendahara mewarnai rekap terbarunya.
4. **Rumah hasil impor dapat ditempati pendaftar pertama.** Pendaftaran akun utama ke alamat rumah yang sudah ada tetapi
   belum berpenghuni (hasil impor/sensus) memakai rumah itu, sehingga riwayat iuran tersambung. Rumah yang sudah dihuni
   keluarga atau diarsipkan tetap ditolak. Keluarga baru tetap berstatus belum diverifikasi pengurus. Mengganti aturan
   M06 lama "rumah tanpa keluarga ditolak tanpa merge", yang membuat 187 rumah impor tidak bisa didaftari.
5. HP warga menampilkan iuran **per tahun** (12 bulan sekilas + rincian bulan) seperti rekap bendahara.

### ADR54 — Production di Biznet NEO Web Hosting `rt05takeda.com`; empat tahap rilis

Tanggal: **5 November 2026**. Status: **diputuskan pemilik** (pesan 5 Nov: hosting dibeli "1 tahun di mulai dari 5
november 2026"; "neon sementara pake database aku dulu"; "pakai domain yang udah aku register rt05takeda.com"; "kita
sekarang sudah resmi memasuki tahap production"; urutan "Lokal > vercel preview > staging > production"). Menjawab K1
(nama domain) di M16_PLAN dan menggantikan rancangan P13 `takeda.morriz.tech` untuk production.

1. **Hosting production:** Biznet Gio NEO Web Hosting **Personal Large** + domain gratis **`rt05takeda.com`**, aktif
   5 Nov 2026 s.d. 5 Nov 2027, akun portal Biznet memakai email khusus RT (bukan akun pribadi pemilik). Perpanjangan
   menurut portal Rp612.000/tahun (jatuh tempo 5 Nov 2027); invoice 4 Nov menulis perkiraan Rp981.000 (harga coret
   promo). Profil `shared` (ADR23): tanpa SSH/CLI, PHP sampai 8.4, cron cPanel, document root terkunci `public_html`.
2. **Neon production sementara di akun Neon pribadi pemilik**, project baru terpisah dari staging dan cadangan.
   Saran agent memindahkan project production + cadangan ke akun email RT demi serah terima ditunda, bukan ditolak;
   dicatat lagi sebelum serah terima (G12).
6. **Serah terima ke RT:** akun email khusus RT dan akun Biznet (hosting + domain) diserahkan ke pengurus RT beserta
   pelatihan cara memakainya (pesan pemilik 5 Nov). Karena itu semua konfigurasi production (cPanel, DNS, SSL, cron, email
   domain) dibuat di akun RT tersebut, dicatat langkahnya di SOP pengurus, dan tidak bergantung pada akun pribadi pemilik
   kecuali Neon (butir 2), GitHub, Firebase, dan kunci rilis APK (ADR31).
3. **Staging tidak dipindah.** Tetap di VPS Biznet NEO Lite `takeda-staging.morriz.tech` (APK flavor staging dan akun
   uji tim menunjuk ke sana). VPS staging diakses lewat SSH; portal Biznet akun pribadi dan Coolify tidak dibutuhkan
   untuk production.
4. **Empat tahap rilis, satu arah:** Lokal → Vercel preview (`rt05takeda.vercel.app`, website statis, `noindex`) →
   Staging → Production. Commit yang naik ke production harus commit `main` yang sudah lulus di staging. Data warga asli
   hanya di production (pratinjau ADR52 dihapus setelah production jalan).
5. Bila uji koneksi hosting → Neon 5432 (RUNBOOK_PRODUCTION 1a) gagal, setup shared dihentikan dan pemilik memutuskan
   production sementara di VPS (`infra/compose.production.yml`) dengan domain yang sama.

### ADR55 — Neon dari hosting bersama lewat jembatan WebSocket 443

Tanggal: **6 November 2026**. Status: **diusulkan, uji hosting lulus sebagian** (pemilik 6 Nov: tetap PostgreSQL/Neon,
tidak bergantung VPS pribadi, tidak memakai Oracle; "coba semua alternatif ... langsung eksekusi"). Mengganti ADR54
butir 5 (fallback API di VPS) untuk production.

1. Hosting NEO memblokir TCP keluar 5432 dan Biznet menolak membukanya (tiket T744194). Neon menerima protokol
   PostgreSQL di dalam WebSocket `wss://<endpoint>/v2` port 443, yang terbuka dari hosting.
2. `rest-api/bin/neon-ws-bridge.php` (dipindah dari `infra/shared/` 6 Nov agar ikut paket rilis; PHP murni, tanpa dependensi) berjalan sebagai proses latar akun hosting,
   mendengarkan unix socket `~/rt05-pg/.s.PGSQL.5432` (folder 0700, umask 0077) dan meneruskan byte apa adanya ke Neon.
   Jembatan tidak mem-parsing kueri, tidak mencatat isi/kata sandi; log hanya waktu mulai dan galat koneksi.
3. Laravel API memakai `DB_HOST=/home/<akun>/rt05-pg`, `DB_PORT=5432`, `DB_SSLMODE=disable`. Hop lokal unix socket tanpa
   TLS; **TLS verify-peer + verify-peer-name ada di hop wss ke Neon** (CA bundle hosting). Ini pengecualian tertulis atas
   preflight shared #3 ("verify-full, jangan sslmode=require") khusus hop lokal.
4. Satu instance dijamin `flock` (`bridge.lock`). Penyalaan: watchdog di `rt05:shared-tick` (cron tiap menit) dan
   penyalaan saat request bila socket tidak ada (menutup fd warisan lsphp >2 sebelum `setsid`). **Dibuat 6 Nov malam**
   (branch `codex/m16-jembatan-neon`): `App\Support\Database\NeonBridge` + konektor `db.connector.pgsql`
   (`BridgedPostgresConnector`, menyalakan jembatan sebelum koneksi pertama bila belum hidup), watchdog di awal
   `rt05:shared-tick`, operator `php artisan rt05:neon-bridge status|start|stop`, `TlsPolicy` menerima `sslmode=disable`
   hanya bila host koneksi = folder jembatan dan `RT05_NEON_HOST` = `*.neon.tech`. Aktif hanya dengan
   `RT05_NEON_BRIDGE=true`; profil lain tidak berubah. Cek hidup hanya flock + socket, tidak membuka Neon.
5. Migrasi/DDL tetap dijalankan operator dari PC/CI langsung ke Neon 5432 (role migrator); hosting hanya DML pooled.
6. Profil VPS/staging tidak berubah. Bila hosting kelak mematikan proses latar secara rutin, atau Biznet melarangnya,
   opsi berikutnya diputuskan pemilik lagi; jangan pindah diam-diam.
7. Risiko terbuka: (a) ketahanan proses latar jangka panjang belum terbukti; (b) setiap request membuka koneksi
   WebSocket baru (±110 ms dari hosting); (c) Imunify360 bot-protection menantang klien non-browser dari IP bereputasi
   buruk (VPN/WARP/datacenter tertentu); dari IP VPS Biznet lolos. Uji di HP nyata (M16.7) sebelum minta Biznet apa pun.
8. Temuan 6 Nov malam: proses uji pertama (PID 1683954, mulai 17.33 WIB) **mati tanpa log** antara 17.55 dan 18.09 WIB
   (umur 22–36 menit; tidak ada proses akun tersisa, crontab kosong). Penyebab belum diketahui (dugaan pembunuh proses
   hosting). Dari PC rumah tanpa WARP (IP MyRepublic) curl/User-Agent Dart/JSON **lolos** Imunify360. Uji ulang dengan
   stderr + kode keluar tercatat dan proses kenari `sleep` dimulai 18.11 WIB (PROGRESS). Watchdog tiap menit + penyalaan
   saat request membuat kematian proses tidak memutus layanan lebih dari ±1 menit (tanpa request) atau ±3 detik
   (request pertama), asalkan hosting tidak melarang proses latar.
9. Uji kedua (18.11–18.42 WIB): mati lagi di umur ±28–30 menit, bersamaan dengan kenari `sleep` dan pergantian induk
   lsphp akun. Proses yang lahir dari web ikut dibunuh saat lsphp didaur ulang. Jalur utama penyalaan = cron
   `rt05:shared-tick`; penyalaan saat request hanya cadangan. Ketahanan proses dari cron belum diuji (butuh izin cron).
10. Koreksi 6 Nov malam: jembatan dari **cron juga mati di umur ±31 menit** → hosting membatasi umur setiap proses
    akun ±30 menit (bukan daur ulang lsphp). Keputusan pemilik: **restart rapi sebelum 30 menit**. Jembatan di umur
    `RT05_BRIDGE_MAX_AGE` (default 1500 dtk) menutup listener + socket, melepas kunci, menyalakan pengganti (fd > 2
    ditutup, `setsid`), lalu tetap melayani koneksi yang sedang berjalan maks 60 dtk dan keluar. Celah tanpa socket
    hanya selama PHP pengganti start (milidetik); konektor Laravel menunggu socket ≤3 dtk. Watchdog cron tetap sebagai
    jaring bila pengganti gagal.
11. 6 Nov 20.50 WIB: setelah akun dipindah ke PHP Selector **8.4** (8.2 bawaan terlalu tua untuk composer.lock),
    `disable_functions` = `exec, passthru, shell_exec, system, proc_open, popen, curl_exec, curl_multi_exec,
    parse_ini_file, show_source` untuk web **dan** CLI (serah terima pertama di hosting: `pengganti_gagal`). Maka:
    pengganti dibuat dengan `pcntl_fork` + `posix_setsid` + `pcntl_exec` (anak menutup socket koneksi lama dulu),
    dan penyala utama = cron tiap menit `php artisan rt05:neon-bridge run` (proses artisan berganti menjadi jembatan
    lewat `pcntl_exec`; bila jembatan hidup langsung keluar). Penyalaan dari request web (`exec`) tidak berlaku di
    Biznet; konektor hanya menunggu jembatan yang dinyalakan cron. HTTP Laravel memakai stream PHP karena `curl_exec`
    diblokir (dibuktikan saat M16.5).
12. Akibat yang sama untuk **scheduler**: `schedule:run` menjalankan setiap command terjadwal sebagai proses baru
    (Symfony Process/`proc_open`), jadi di Biznet tidak ada tugas terjadwal yang benar-benar berjalan walau log
    menulis "DONE" (cron.log 6 Nov 21.25 WIB; probe CLI: `proc_open=0 exec=0 pcntl_exec=1`). Profil shared kini tidak
    memakai scheduler Laravel: `App\Support\SharedSchedule` memanggil tugas jatuh tempo dengan `Artisan::call` di
    dalam proses `rt05:shared-tick` (aturan catch-up dan slot sama, kunci tumpang tindih file 60 menit, gagal → dicoba
    tick berikutnya kecuali rekonsiliasi yang dilaporkan sekali per hari). Profil VPS tidak berubah.

### ADR56 — Email production lewat SMTP Resend 587; cek operator tanpa SSH

7 November 2026 (M16.5, izin pemilik "lanjut M16.5"). Hosting Biznet membuka TCP keluar 587 (465 ditolak) dan
`curl_exec` diblokir. SMTP Resend sudah lulus di staging (ADR20), jadi production memakai `MAIL_MAILER=smtp`,
`smtp.resend.com:587` STARTTLS, user `resend`, sandi = API key Resend khusus domain `rt05takeda.com` (izin Sending saja)
yang diisi pemilik langsung ke `.env` hosting. Paket `resend/resend-php` tidak ditambahkan: tidak perlu dependensi baru
untuk transport yang sudah terbukti. Pengirim `noreply@rt05takeda.com`, nama "RT05 TAKEDA". DNS (DKIM `resend._domainkey`,
MX + SPF subdomain `send`, DMARC `p=none`) ditambahkan di Zone Editor hanya atas izin pemilik untuk record tersebut.

Karena hosting tanpa SSH, bukti dijalankan lewat cron sekali jalan: `rt05:mail-test <inbox pemilik>` (langsung, bukan
antrean; ditolak bila transport log) dan `rt05:push-check` (OAuth + `validate_only` ke token sintetis; tidak ada perangkat
yang menerima). Output tanpa kredensial; alamat penerima disamarkan.

### ADR57 — Soft launch 8 Nov 2026 di VPS pemilik `takeda.morriz.tech` dengan Neon production

7 November 2026 ±18.00 WIB. Keputusan pemilik: "untuk soft launching besok kita pakai VPS aku dulu … yang udah
pasti-pasti aja"; setelah soft launch baru pindah ke Biznet NEO Web Hosting (`rt05takeda.com`, ADR54). Pilihan pemilik
(dialog 7 Nov): alamat **`https://takeda.morriz.tech`** (DNS sudah ke VPS 139.190.105.219; default APK flavor prod),
database **Neon production** (`jolly-voice-55175426`, sudah dimigrasi M16.2), dan **staging dimatikan sementara**
(RAM VPS 2 GB tidak cukup untuk dua tumpukan; volume dan database staging tetap, termasuk akun admin M6 yang harus
dipertahankan).

1. Deploy `infra/scripts/deploy-production-vps.sh` (compose project `rt05-production`, env `/root/.rt05/.env.production`
   mode 600, image bertag SHA turunan `main`). Tidak menjalankan migrasi; ditolak bila SHA membawa migrasi lebih baru
   dari `2026_10_31_000100_m18_metode_pemutihan`. Sandi owner Neon tidak ada di VPS (runtime dan job migrasi sama-sama
   `rt05_app`, jadi cek isolasi kredensial staging tidak dipakai di sini).
2. Env production dibuat dari env staging: SMTP Resend (`takeda@mail.morriztech.cloud`) dan FCM project `rt05-takeda`
   disalin; `APP_KEY` dan sandi Redis baru; `RT05_FINANCE_V2=true`; tombol panik **nonaktif** sampai M19 lulus HP nyata.
3. Shared hosting `rt05takeda.com` tetap menyajikan website publik dan membaca Neon production yang sama. Hanya satu
   penjadwal boleh aktif: cron `rt05:shared-tick` di cPanel dihapus selama VPS menjadi production (butuh izin pemilik),
   cron jembatan tetap. Media unggahan HP tersimpan di volume VPS dan harus disalin saat pindah ke hosting.
4. Data iuran: impor Excel bendahara dari PC (`--sampai=2026-09 --putihkan`, Excel tidak diunggah), lalu catch-up
   tagihan Oktober–November agar pengurus bisa mencatat bulan berjalan. Admin pertama `takedatamankedaung@gmail.com`
   dibuat lewat `rt05:pengurus buat` (sandi acak + email atur sandi; agent tidak memegang sandi).
5. Pindah ke shared hosting setelah soft launch: APK baru dengan `RT05_PROD_BASE_URL=https://rt05takeda.com` lewat
   pembaruan dalam aplikasi (ADR46), salin media, hentikan tumpukan VPS, pasang kembali cron shared-tick, nyalakan staging.
   `APP_KEY` API shared **wajib sama** dengan `API_APP_KEY` VPS: NIK, nomor KK, token push, dan token registrasi
   dienkripsi/di-HMAC dengan kunci itu (temuan 7 Nov 21.35 WIB: token buatan shared tak terbaca di VPS → dirotasi).

### ADR58 — Registrasi mencocokkan rumah lewat blok + nomor; rumah di luar data RT tanpa tagihan (7 Nov 2026)

Konteks: rekap iuran Excel (187 rumah D1–D7) hanya sumber **daftar rumah dan riwayat iuran**, bukan data warga. Nama dan
jalan di rekap bisa keliru (satu blok melintasi beberapa jalan). Uji pemilik 7 Nov 22.11 WIB: rekap D5 No. 21 "Mawar 12",
pendaftar mengetik "Mawar 10" → registrasi membuat rumah ganda `D5-21-2` bertagihan November ganda.

Keputusan pemilik:
1. Akun utama menempati rumah aktif yang **blok + nomor**-nya sama (normalisasi "Blok D 5"="D5", "021"="21"); jalan dan
   nama tidak ikut dicocokkan. Alamat persis tetap diutamakan; rumah sudah berpenghuni tetap `HOUSE_ALREADY_REGISTERED`
   (arahkan ke akun tambahan). Akun tambahan juga dicocokkan lewat blok + nomor.
2. Jalan isian warga dipakai untuk rumah itu (audit `rumah.jalan_dikoreksi_registrasi`), kecuali bentrok dengan rumah lain.
3. Blok + nomor yang tidak ada di data RT **tidak ditolak** (pemilik tidak mau "hubungi pengurus"): rumah dibuat
   `tagihan_aktif=false`, `mulai_tagih=null`; pengurus memeriksa lalu menyalakan tagihan lewat Ubah rumah. Mengganti
   perilaku UAT M15 "rumah baru langsung ditagih bulan berjalan" untuk rumah buatan registrasi (rumah buatan pengurus tetap).
4. Data uji 7 Nov dikoreksi: keluarga pindah ke `D5-21` (jalan → Mawar 10), tagihan ganda dinolkan lewat
   `penyesuaian_tagihan`, `D5-21-2` diarsipkan (`alamat_key` dilepas). Rekonsiliasi 0 masalah.

### ADR59 — Tombol panik dibuka di production sebelum uji HP nyata (8 Nov 2026)

Konteks: ADR57 menahan `RT05_PANIC_ENABLED=false` sampai gate HP nyata M19 lulus. Pagi 8 Nov pemilik memerintahkan
"tombol paniknya tolong diaktifin dari sisi server", setelah agent memeriksa bug lebih dulu.

Keputusan pemilik dan pelaksanaannya:
1. VPS production: `RT05_PANIC_ENABLED=true`, `RT05_PANIC_AUDIENCE=all` (runbook langkah 5). Cadangan env lama
   `/root/.rt05/.env.production.bak-sebelum-panik-202611080833`. Container api/web/worker/scheduler dibuat ulang tanpa build.
2. Sebelum dibuka: CI API `5358e68` hijau (tes M19 ikut), push-check FCM ok, simulasi alur penuh di container production
   dalam transaksi yang di-rollback (status, gate privasi, saklar pengurus, kirim, ubah jenis, batal, tampilan pengurus)
   semua 2xx/403 sesuai rancangan, 0 tulisan dan 0 push terkirim.
3. Akibat yang diterima: versi privasi wajib naik ke `2026-10-27`, jadi semua akun diminta menyetujui ulang saat membuka
   aplikasi. Saklar fitur (`darurat.fitur`) tetap dinyalakan **pengurus sendiri** di aplikasi (Lainnya) setelah menyetujui
   privasi; agent tidak memalsukan persetujuan atas nama admin. Warga yang belum menyetujui privasi baru tidak menerima alarm.
4. M19 **tetap belum passed**: bunyi alarm saat HP terkunci/aplikasi ditutup belum dibuktikan di HP nyata. Uji pertama di
   production dilakukan pemilik bersama pengurus (UJI_HP_M19.md), laporan uji ditutup "selesai" tanpa penanda penyalahgunaan.
5. Saat pindah ke shared hosting (ADR57 butir 5) env API shared ikut `RT05_PANIC_ENABLED=true` + `RT05_PANIC_AUDIENCE=all`.
   Website shared `rt05takeda.com/kebijakan-privasi` masih teks lama sampai env web shared ikut dinyalakan.

### ADR61 — Database menolak hapus permanen data inti; filter daftar tidak sah dijawab 422 (16 Nov 2026)

Konteks: pemilik meminta "soft delete" agar akun/data yang terhapus tidak langsung hilang dan bisa dikembalikan, sekaligus
review keamanan ulang. Review atas `main` `0658eb0` menemukan aplikasi **sudah** tidak pernah menghapus data inti: akun,
rumah, keluarga, warga, konten, pengaduan, aspirasi memakai arsip bertanggal (`archived_at`, status `diarsipkan`) yang
dapat dipulihkan pengurus (BR18, ADR34), dan keuangan/audit sudah dikunci trigger. Yang belum ada: pengaman di database
bila baris dihapus di luar aplikasi (bug baru, SQL manual, skrip salah sasaran). Role runtime `rt05_app` memegang hak
DELETE pada semua tabel.

Keputusan:

1. Migrasi `2026_11_16_000100_larang_hapus_permanen_data_inti`: trigger `BEFORE DELETE` dan `BEFORE TRUNCATE` pada `akun`,
   `warga`, `keluarga`, `rumah`, `penghunian`, `keanggotaan_keluarga`, `tautan_akun`, `permohonan_akun`, `pengaduan`,
   `riwayat_pengaduan`, `aspirasi`, `riwayat_aspirasi`, `usulan_kegiatan`, `riwayat_usulan_kegiatan`, `agenda`,
   `pengumuman`, `konten`, `konfirmasi_iuran`, `tagihan_iuran`. Hapus ditolak dengan SQLSTATE 42501 untuk semua role,
   termasuk pemilik schema. Aditif, tidak mengubah baris; jalur aplikasi tidak berubah karena tidak pernah menghapus
   tabel ini.
2. Pembersihan yang disengaja membuka izin untuk satu transaksi saja: `SET LOCAL rt05.izinkan_hapus = ya`. Di production
   hanya atas izin pemilik per tindakan, setelah branch Neon cadangan dibuat (aturan production di HANDOFF).
3. Tetap boleh dihapus aplikasi (disengaja): token akses, perangkat push, token reset, antrean, idempotency, slug lama,
   dan foto pengaduan yang dihapus pemiliknya selama *diajukan* (ADR32).
4. Anonimisasi arsip 12 bulan (ADR43 butir 7) tidak berubah: itu UPDATE, bukan DELETE. Sebelum 12 bulan arsip bisa
   dipulihkan; sesudahnya identitas sudah dianonimkan dan tidak bisa dikembalikan (janji Kebijakan Privasi).
5. Filter query daftar divalidasi (`bulan`, `kategori_id`, `rumah_id`, `periode`, `q`, `status`, `jenis`, `entity_type`):
   nilai tidak sah dijawab 422. Sebelumnya `GET /agendas?bulan=abc` dan `GET /complaints?kategori_id=abc` dari akun warga
   menghasilkan 500.

Akibat: migrasi M07 memasang ulang trigger untuk dua tabelnya bila fungsi pengaman sudah ada (kasus rollback M07 lalu
migrate). Tes yang memang membuang baris memakai `TestCase::hapusPermanen()`. Production belum berubah sampai PR digabung
dan migrasi dijalankan atas izin pemilik.

### ADR63 — Iuran wajib per rumah: kurang menjadi tunggakan, lebih menjadi sumbangan (22 Des 2026)

Konteks: Pak RT meminta setiap warga punya nominal wajib ("ID ref") yang dapat diubah pengurus, diambil dari kebiasaan bayar
Januari–September 2026. Bayar kurang dari nominal itu = minus; lebih = sumbangan. Pemilik menyerahkan caranya ke agent
dengan syarat simpel dan efisien.

Temuan rekap bendahara (angka agregat, 187 rumah): 135 rumah biasa membayar 75 rb, 12 rumah 85 rb, 8 rumah di bawah 75 rb,
32 rumah tanpa catatan bayar Januari–September 2026 (13 di antaranya nihil sejak 2024). Tidak ada baris 100 rb: pemilik dua rumah tercatat dua baris. Dari 8 rumah di bawah
75 rb, 7 tampak sebagai rumah kedua.

Keputusan:

1. "ID ref" = tarif rumah yang sudah ada (`tarif_rumah`, ADR44). Tidak ada tabel, migrasi, atau data ganda baru. Tetap **per
   rumah**, bukan digabung per orang, supaya hitungan tidak kacau bila satu rumah dijual atau dikontrakkan.
2. Rumah tanpa nominal khusus **mengikuti tarif umum**, bukan menyimpan angka 75 rb. Kenaikan tarif cukup diubah sekali;
   hanya rumah khusus yang ditinjau satu per satu. Aplikasi menyimpan nominal yang sama dengan tarif umum sebagai mode umum.
3. Bawaan form penerimaan diubah: kurang = `kurang_bayar` (tunggakan), lebih = `sumbangan`. Mengganti **bawaan** ADR53 butir 1;
   pilihan lunas sesuai kemampuan, keringanan, dan titipan tetap ada.
4. Bila rumah masih menunggak bulan lain yang tidak dicentang, kelebihan **tidak** otomatis menjadi sumbangan. Pengurus
   melihat peringatan dan memilih sendiri.
5. Layar baru Lainnya → **Iuran wajib** (`GET /admin/dues-obligations`). Mengubah lagi bulan yang sama menggantikan versi
   aktifnya, riwayat tetap ada. Perubahan berlaku mulai bulan depan; tagihan lama tidak berubah.

Keputusan pemilik 22 Des 2026: samakan dengan rekap bendahara, jadi 12 rumah yang rutin 85 rb wajib **85 rb** (di rekap, 85 rb
tertulis di kolom Iuran, bukan 75 + sumbangan 10). Sudah diisi di production, berlaku mulai Januari 2027, dan tetap bisa diubah
pengurus. Masih menunggu Pak RT: rumah kosong dan rumah tanpa catatan bayar tetap ditagih atau tidak.

Arah halaman admin iuran di website (masih contoh, **belum disetujui untuk dibangun**; bila dibangun perlu ADR baru karena login
web sekarang terbatas pada Artikel dan Dokumentasi): khusus bendahara, warna biru yang berbeda dari website publik, sedikit
kata, lega; tutup buku per tahun; ekspor berupa **Excel** yang memakai susunan rekap bendahara, bukan CSV polos, karena CSV
tidak menyimpan warna, rumus, dan sel gabungan. Impor buku lama membatasi iuran sebesar tarif, sehingga Januari–September
12 rumah 85 rb tercatat 75 rb di aplikasi; ekspor wajib memakai berkas bendahara sebagai cetakan dan hanya mengisi bulan yang
dicatat di aplikasi, atau kelebihan lama diimpor lebih dulu.

### ADR64 — Tab Iuran di area pengurus website (23 Des 2026)

Konteks: bendahara mencatat ratusan pembayaran tiap bulan; di HP satu rumah satu form terlalu lambat. Pemilik menyetujui contoh
v3 dan meminta langsung dibangun di dalam admin yang sudah ada, berwarna biru, sedikit kata, khusus iuran.

Keputusan:

1. Login web diperluas ke **satu** tab baru, `/pengurus/iuran`. Artikel, Dokumentasi, dan Profil tidak berubah. Menu tampil setelah
   sesi terbukti pengurus; hak tetap diperiksa API pada setiap permintaan. Halaman web sendiri tidak memuat data.
2. Tiga bagian: **Catat** (satu bulan, per blok, banyak rumah sekali simpan), **Excel**, **Tutup buku**. Data warga lain, kas selain
   saldo awal, dan persetujuan akun tetap di aplikasi.
3. Penerimaan banyak rumah adalah satu transaksi: semua masuk atau tidak sama sekali. Tiap rumah tetap punya nomor bukti sendiri dan
   dibatalkan dengan pembalikan. Sisa yang dilihat bendahara ikut dikirim; bila berubah, server menolak (409) dan data dimuat ulang.
4. Uang lebih: yang pas menutup tunggakan = melunasi tunggakan tertua; sisa kecil di atasnya (di bawah satu bulan iuran) = sumbangan.
   Selain itu bendahara memilih tunggakan, sumbangan, atau titipan (mengikuti ADR63 butir 4), termasuk lebih sebesar satu bulan iuran
   ke atas: bisa jadi bayar di muka, bisa jadi kelebihan satu nol.
5. **Excel** dibuat di browser dengan susunan rekap bendahara. "Isi Excel saya" memakai berkasnya sebagai cetakan: hanya kotak kosong
   yang diisi, angka lama tidak pernah ditimpa, perbedaan ditampilkan. Berkas dan nama di dalamnya tidak dikirim ke server.
   Merah di lembar itu mengikuti rekap bendahara; layar lain tidak memakai merah.
6. **Tutup buku** per tahun, mulai 1 Januari tahun berikutnya. Uang tunai + rekening dicocokkan dengan saldo buku; selisih wajib diberi
   catatan. Setelah ditutup, database menolak uang bertanggal tahun itu; tunggakan lama tetap bisa dibayar dengan tanggal baru. Buka
   lagi memakai alasan dan tercatat di audit.
7. Tanpa API (pratinjau Vercel, CI) tab memakai rumah fiktif di memori browser, berguna untuk latihan pengurus.
8. Draf yang belum disimpan ada di `sessionStorage` tab itu saja: ID rumah dan nominal, tanpa nama; hilang saat tab ditutup atau keluar.
   Draf menyimpan keadaan tagihan saat ditulis; bila tagihannya berubah (mis. koneksi putus setelah tersimpan) draf dibuang dan
   rumahnya disebut, supaya uang tidak tercatat dua kali.

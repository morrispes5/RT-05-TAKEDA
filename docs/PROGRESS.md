# Progress — RT05 TAKEDA

## Tab Iuran di area pengurus (ADR64) — Rabu 23 Desember 2026

Permintaan pemilik 23 Des ("langsung aja bikinin webnya", "tambahin lagi iuran", "langsung aja pakai bisnet"). Branch
`codex/m18-admin-iuran-web`.

- **API:** `GET /admin/dues-book`, `POST /admin/dues-payments/batch`, `POST /admin/dues-payments/batch-reverse`,
  `POST /admin/year-closings`, `POST /admin/year-closings/{id}/reopen`; tabel `tutup_buku` + trigger pengunci tahun
  (migrasi `2026_12_23_000100_m18_tutup_buku`).
- **Website:** `resources/js/iuran/`, `resources/css/iuran.css`, `pengurus-iuran.blade.php`, menu bersama
  `partials/pengurus-nav.blade.php`. Pratinjau statis memakai rumah fiktif.
- **Uji browser** (API lokal, 188 rumah fiktif, dikerjakan bersama agent Sonnet): 15 temuan, semuanya diperbaiki dan diulang. Terpenting:
  cicilan bisa tercatat dua kali bila koneksi putus lalu halaman dimuat ulang; Transfer diabaikan untuk draf dari Excel; lebih besar
  diam-diam menjadi sumbangan. Aksesibilitas (axe AA) bersih di 360–1920 px.
- **CI image API:** ekstensi Redis dikunci ke 6.3.0 karena 6.4.0 (baru rilis) belum bisa dipasang `install-php-extensions`
  (`php_phpser_api.h` tidak ada). Hosting production tidak memakai image ini.
- **Belum diuji:** Firefox/Safari, layar sentuh sungguhan, dua pengurus mencatat bersamaan di dua komputer.
- **Belum dipasang di production.** Deploy butuh: titik pulih Neon, migrasi di atas saja (`--path`; migrasi ADR61 punya jadwal
  sendiri), grant tabel baru untuk role runtime, buang cache rute API dan cache web, lalu login cPanel oleh pemilik.

## Iuran wajib per rumah (ADR63) — Selasa 22 Desember 2026

Permintaan Pak RT lewat pemilik; rilis atas perintah "Gas rilis" dan "lu rilis aja" (22 Des).

- **PR #135** merge ke `main` = `c209a21`, 22 Des 12.14 WIB, dengan penjaga SHA kepala; semua pemeriksaan CI hijau.
- **Pemeriksaan hosting sebelum deploy** (setelah insiden ransomware Biznet 14 Des): struktur 76 folder dibandingkan dengan Git
  `0e4c487`; ukuran semua berkas aplikasi cocok, isi 55 berkas penting (rute, konfigurasi, bootstrap, middleware, keuangan)
  dan `index.php`/`index-api.php`/`.htaccess` identik. Yang berubah sejak 17 Nov hanya env dan cache konfigurasi dari
  rotasi rahasia 16 Des. `vendor/` tidak dibandingkan.
- **Deploy server 12.19–12.20 WIB:** titik pulih Neon `cadangan-sebelum-deploy-pr135-20261222` (`br-autumn-wave-b3mruqs0`);
  3 berkas (`FlexibleDues.php`, `FlexibleFinanceController.php`, `routes/api.php`) terpasang, sha256 = `main`. Berkas lama di
  `~/rt05/rollback-pr135/`. Tanpa migrasi dan tanpa perubahan env.
- **Cache rute:** hosting menyimpan `api/bootstrap/cache/routes-v7.php` sejak 9 Nov, sehingga rute baru 404. Berkas itu dipindah ke
  folder rollback; API kini membaca `routes/api.php` langsung. **Setiap deploy yang mengubah rute wajib melakukan ini**
  atau menjalankan `route:cache`.
- **Cek setelah deploy:** `/api/v1/admin/dues-obligations` 401 tanpa login (sebelumnya 404) di kedua domain; `/health/ready`,
  `/up`, `/api/v1/`, `/` 200; rute tak dikenal tetap 404; tidak ada log error baru; pelanggaran keuangan 0; 8 tarif khusus
  aktif tidak berubah. Layar dengan akun pengurus belum dicoba.
- **Rollback:** salin balik isi `~/rt05/rollback-pr135/` ke `~/rt05/api/` (`__` = `/`, `routes-v7.php` ke `bootstrap/cache/`).
- **APK 1034 (1.0.0):** run #34 (id 50979125249, `prod`, dari `c209a21`); environment `release` disetujui agent atas perintah rilis
  pemilik; artifact `rt05-takeda-prod-release-34` (id 17515325264, kedaluwarsa 22 Mar 2027). arm64-v8a versionCode 3034
  (23.211.332 B, sha256 `56316678…1ad7`), armeabi-v7a 2034 (21.078.800 B, `a293330f…1763`); sertifikat = kunci rilis tetap;
  `libapp.so` hanya memuat `https://rt05takeda.com`. **Tayang 12.28 WIB** di `/unduh`; unduhan publik kedua APK cocok dan
  `/aplikasi` menampilkan 1034. Catatan di `versi.json` dirapikan satu baris karena build membuang tanda `>`, jadi hash
  `versi.json` berbeda dari artifact. Rollback: `~/rt05/rollback-apk-1034/versi-1033.json`. APK di Drive masih 1033.

- **Iuran wajib 85 rb untuk 12 rumah (22 Des, atas perintah pemilik):** titik pulih Neon `cadangan-sebelum-iuran-85rb-20261222`
  (`br-withered-frost-b3krtifi`). Dicoba dulu di branch itu, lalu production: 12 tarif khusus 85.000 berlaku 1 Jan 2027 + 12
  catatan audit; total 20 rumah bertarif khusus dan 8 yang lama tidak berubah. Kode rumah dicocokkan dengan rekap bendahara
  lewat sidik jari, tanpa menulis alamat di Git. Belum ada tagihan 2027 saat diubah. Tagihan Januari dicek setelah 1 Jan 00.10 WIB.

Rincian perubahan:

- **Server:** `GET /admin/dues-obligations`; `setHouseRate` menggantikan versi aktif bulan yang sama. Tanpa migrasi.
- **Mobile:** layar `dues_obligations.dart` (Lainnya → Iuran wajib); form nominal memilih bulan depan dan punya alasan cepat;
  bawaan kurang = tunggakan, lebih = sumbangan, dengan penjaga bila bulan lain masih menunggak.
- **Tes lama diperbaiki:** `FinanceTest::test_my_dues_separates_arrears…` gagal khusus Desember 2026 (dua bulan lalu = Oktober,
  tarifnya sudah dibuat migrasi). Bukan akibat perubahan ini, tetapi akan membuat CI merah.
- **Bukti lokal (Postgres 17):** rest-api 487 lulus, 3 dilewati, 0 gagal (tiga bagian paralel). Flutter 390/390, `flutter analyze` bersih, Pint, `redocly lint`, `check-repo` lulus.
- **Belum:** uji di HP nyata; jawaban Pak RT soal rumah 85 rb dan rumah yang tidak pernah membayar.
- APK lama tetap jalan, tetapi bawaannya masih "lunas sesuai kemampuan" sampai pengurus memperbarui ke 1034.

## M16 — Backup harian Neon melalui GitHub Actions (12 Desember 2026)

- **22 Des 2026, diperbaiki:** backup terjadwal gagal 15–22 Des ("pg_dump gagal"; terakhir sukses 14 Des) sementara sandi role
  `rt05_backup` diganti 15–16 Des setelah insiden Biznet dan secret `DATABASE_URL` environment `neon-backup` masih dari 12 Des.
  Pemilik menjalankan penggantian sandi di Neon; secret diperbarui 12.33 WIB tanpa nilainya terlihat agent. Run manual
  50981974530 sukses, artifact 434.494 B (14 Des: 432.945 B). Salinan ke Google Drive ditunda pemilik. **Mengganti sandi
  `rt05_backup` harus selalu diikuti memperbarui secret ini.**
- **23 Des 2026, uji pemulihan LULUS** (atas perintah pemilik "Boleh, uji"). Run terjadwal 51199381966 (22 Des 23.36 UTC)
  sukses; artifact `rt05-neon-51199381966-1` (435.662 B) dibuka dengan kunci privat pemilik di PC. Arsip `pg_dump` custom 1.16
  (server 17.12, 435 entri) dipulihkan ke database sementara di project Neon cadangan: 9,4 detik, tanpa error.
  Isi 52 tabel (5.059 baris) sidik jarinya identik dengan production; 106 foreign key, 149 indeks, 39 trigger, 11 fungsi,
  4 view, dan nilai sequence juga sama. Production hanya dibaca. Database uji dan berkas unduhan sudah dihapus.
- **Belum tercakup backup ini:** foto (termasuk 11 foto artikel) dan `.env` di hosting; salinan di luar GitHub (artifact hanya 14 hari).
- `backup-harian.yml` menggantikan jadwal VPS untuk dump produksi pukul 02.00 WIB dan mendukung pemicu manual.
  `infra/scripts/pg-dump-custom.sh` dipakai bersama dengan `backup-drill.sh` untuk format custom PostgreSQL 17.
- Dump dienkripsi dengan age sebelum diunggah sebagai artifact 14 hari pada repo publik. URL koneksi berasal dari
  secret environment `neon-backup`, yang dibatasi ke `main`. Rincian operator ada di [Deployment](DEPLOYMENT.md#backup).
- `node infra/scripts/check-repo.mjs`, `git diff --check`, sintaks Bash, dan CI PR #134 lulus.
- [Run manual production](https://github.com/morrispes5/RT-05-TAKEDA/actions/runs/48937331992) lulus pada 12 Desember
  2026. GitHub mencatat satu artifact `rt05-neon-48937331992-1` dengan retensi 14 hari. Checksum ZIP cocok dan isinya
  satu berkas `rt05.dump.age` dengan header age v1. `pg_restore --list` membaca arsip custom sebelum enkripsi.
  Eksekusi terjadwal dan pemulihannya terverifikasi 23 Des (lihat atas).

## Review keamanan + bug backend, pengaman hapus permanen (ADR61) — Senin 16 November 2026

Perintah pemilik (pagi): cari bug dan celah keamanan, jangan ubah yang memang disengaja, dan tambahkan "soft delete" agar
data yang terhapus bisa dikembalikan. Dikerjakan pagi di atas `main` `0658eb0` (tarball API GitHub, tanpa `git fetch`).
Siang, atas perintah pemilik "lgsg aja benerin dan lgsg aja push ke main", patch dipasang ulang di atas `main` `af05228`
(pohon `rest-api/` identik dengan `0658eb0`, jadi patch kode terpasang tanpa konflik) dan dijadikan PR
`codex/m16-review-keamanan`. Skill `/security-review` tidak bisa dijalankan (membutuhkan `origin/HEAD` di folder induk),
jadi review dilakukan manual berkas demi berkas.

- **Dibaca:** seluruh rute dan middleware API, auth/sesi/CSRF/token registrasi, pengaduan + foto, aspirasi, usulan +
  dokumen, bukti iuran, konten + media, tombol panik, ekspor CSV, serializer `Present`, retensi/arsip, jadwal, entry point
  shared hosting, keluaran Blade website (`{!! !!}`, JSON-LD), manifest dan penyimpanan token mobile. Domain keuangan M18
  dan `mobile/lib` tidak dibaca ulang baris demi baris (sudah direview 14 Nov).
- **Hasil keamanan:** tidak ditemukan celah akses (IDOR), bocor identitas pelapor anonim, unggahan berbahaya, XSS, SQL
  injection, atau rahasia di repo. Otorisasi diperiksa ulang per request dan dikunci di domain.
- **Bug diperbaiki:** filter query daftar tidak divalidasi → 500. Dari akun warga: `GET /agendas?bulan=abc` (Carbon
  melempar) dan `GET /complaints?kategori_id=abc` (Postgres menolak UUID). Dari pengurus: `rumah_id`, `periode[]`, `q[]`,
  `status[]`, `jenis[]`, `entity_type[]` pada daftar tagihan, pembayaran, kas, rumah, keluarga, akun, permohonan, audit,
  rekap. Kini 422.
- **Soft delete:** sudah ada di aplikasi (arsip bertanggal + pulihkan untuk akun, rumah, keluarga, warga, konten,
  laporan; BR18/ADR34). Ditambah pengaman database: trigger `rt05_larang_hapus` menolak DELETE/TRUNCATE pada 19 tabel
  data inti (ADR61), dengan izin eksplisit per transaksi untuk pembersihan yang disengaja.
- **Tidak diubah (disengaja):** anonimisasi arsip setelah 12 bulan (ADR43), hapus foto pengaduan oleh pemilik (ADR32),
  token 6 digit + klaim rumah kosong hasil impor (ADR53/58), kas agregat untuk warga (M18), `main` tanpa proteksi (ADR60).
- **Berkas:** 6 controller (`Reports`, `Community`, `Finance`, `FlexibleFinance`, `Admin/Residents`, `Admin/Operations`),
  migrasi baru `2026_11_16_000100_larang_hapus_permanen_data_inti` + blok pasang-ulang di migrasi M07, tes baru
  `M16ReviewKeamananTest` (4 tes), `TestCase::hapusPermanen()` dipakai `FinanceTest`, `M11ConcurrencyTest`,
  `M07MigrationTest`, `SharedRuntimeTest`, `CommittedData`; docs DECISIONS/DATABASE/BUSINESS_RULES/openapi/HANDOFF.
- **Tes pagi (Postgres 17 lokal, role `rt05_app`, basis `0658eb0`):** tes filter warga gagal pada kode lama (500) dan
  lulus setelah perbaikan; `php artisan test` **489 tes: 486 lulus, 3 dilewati, 0 gagal**; `vendor/bin/pint --test` lulus.
  Siang tes lokal tidak diulang (kode backend sama); CI PR yang menjalankannya lagi. `node infra/scripts/check-repo.mjs`
  pada snapshot `af05228` + patch: hasil di badan PR.
- **Belum (production tidak disentuh):** deploy 6 controller ke hosting dan **menjalankan migrasi di Neon production**.
  Keduanya butuh rencana sendiri, branch Neon cadangan, jam sepi, login cPanel oleh pemilik, dan izin eksplisit pemilik.
  Sampai itu dilakukan, production masih `a3e5209` + berkas PR #125/#127 dan filter tak sah masih 500 di sana.
  Staging mati. Tes mobile/website tidak dijalankan (tidak ada perubahan di sana).
- **Dicatat, tidak dikerjakan:** batas laju per IP di shared hosting bergantung pada IP klien asli yang dilihat PHP (sisa
  ADR60 Fase 5, cek Raw Access cPanel).

## Rilis APK 1033 (sentuhan Beranda) — Senin 16 November 2026 pagi

Perintah pemilik: "udh masuk belom aplikasi 1033 dan pr nya? kalo udh lgsg aja dah merge abis itu build seperti biasa",
lalu "Ya, pasang". PR dibuat sesi Claude lain; `main` dibaca lewat `gh api`, tanpa `git fetch`/`git push` (ADR45).

- **PR #130** (`codex/m16-sentuhan-beranda`, commit `fde6507`) merge ke `main` = `2219fa8`, 16 Nov 09.12 WIB, dengan
  penjaga SHA kepala. Ditinjau agent sebelum merge: tidak ada perubahan server/API/kontrak; hanya `mobile/` (Dart, aset
  `pubspec.yaml`, 10 SVG) dan docs; tidak ada tombol bayar; ucapan hanya untuk tagihan yang benar-benar dibayar; kesepuluh
  SVG diperiksa (tanpa `<script>`, `href`, atau `data:`; satu-satunya `http://` adalah deklarasi `xmlns`); `flutter_svg`
  sudah menjadi dependensi.
- **CI PR #130:** verify (analyze + 382 tes), hygiene, plan, dan Vercel hijau saat merge; dua job APK debug (dev dan
  staging) masih berjalan saat merge dan kemudian selesai **sukses**.
- **Build rilis:** run #33 (id 43790805095, `mobile-release.yml`, flavor `prod`) dari `main` `2219fa8`. Environment
  `release` disetujui agent lewat `pending_deployments` atas perintah pemilik ("build seperti biasa"), 09.13 WIB; selesai
  09.20 WIB. Artifact `rt05-takeda-prod-release-33` (id 14192562309, kedaluwarsa 14 Feb 2027): **APK 1033 (1.0.0)**,
  arm64-v8a versionCode 3033 (23.145.796 B, sha256 `cf65b257…950e`), armeabi-v7a 2033 (21.046.032 B, sha256
  `28553096…428a`). Diverifikasi sebelum dipasang: sha256 sama dengan berkas `.sha256` dan `versi.json`; `apksigner` (v2)
  kedua ABI bersertifikat `dba8bc3f…e4069a` = `RT05_RELEASE_CERT_SHA256`; versionCode dan nama paket sesuai. Catatan rilis
  (3 baris) ada di `versi.json`.
- **Dipasang ke production atas perintah pemilik ("Ya, pasang"), 16 Nov 09.32 WIB** (hanya berkas statis di
  `public_html/unduh/`; tanpa deploy kode, database, atau env): dua APK + `.sha256` dulu (potongan 7 MB lewat Chrome; hash
  gabungan dicek di browser sebelum dikirim dan ukuran di server dicek sesudahnya). Unduhan publik dari `rt05takeda.com`
  dicek **sebelum** `versi.json` diganti (hash kedua APK = artifact). Terakhir `versi.json` 1033 (770 B, sha256
  `7f18a915…ad9a`, sama dengan berkas artifact). `/aplikasi` menampilkan 1033 dan hanya tautan 1033.
  - **Rollback:** `~/rt05/rollback-apk-1033/versi-1032.json` (986 B, hash sama dengan `versi.json` produksi sebelumnya) →
    salin menjadi `public_html/unduh/versi.json`; APK 1030–1032 masih ada di `/unduh`.
- **Drive** (±09.33 WIB): berkas link-tetap (ID `1G3YAst…`) ditimpa di tempat dengan arm64-v8a 1033 dan diganti nama menjadi
  `rt05-takeda-prod-1033-arm64-v8a.apk`; hash di Drive = artifact. Drive hanya berisi arm64; HP 32-bit memakai `/unduh`.
- **Catatan proses:** dua Chrome tersambung ke ekstensi (Browser 1 = profil pemilik dengan isi-otomatis login; Browser 2
  bukan). Login di tab pemilik sendiri tidak memberi agent token `/cpsess…/`; yang berhasil: pemilik mengklik Log in di
  tab "cPanel Login" milik grup Claude. `file_upload` maksimum ±10,4 MB per panggilan (satu potongan per panggilan).
  `rclone` memperingatkan bahwa `client_id` Drive bawaan akan dihentikan selama 2026.
- **Keterbatasan / belum:** tampilan baru (salam, ucapan, ilustrasi) hanya terbukti lewat tes widget; belum dilihat di
  emulator atau HP nyata (strip ucapan menambah tinggi kartu Iuran: cek 320 px dan teks besar). Pop-up "Versi baru tersedia —
  build 1033" di HP berbuild lama belum dilihat. Dua berkas server dari #128 tetap belum dideploy (production `a3e5209`).
- **Berkas docs:** `PROGRESS.md`, `HANDOFF.md`, `RUNBOOK_PRODUCTION.md` (3a). `node infra/scripts/check-repo.mjs` pada
  snapshot `main` `2219fa8` + ketiga berkas ini: **OK, 1164 berkas dilacak** (tanpa file terlarang, pola secret, atau tautan
  relatif rusak). Perubahan hanya dokumentasi: tes mobile/backend tidak dijalankan ulang.

## Sentuhan kecil Beranda + ucapan terima kasih iuran (mobile) — Senin 16 November 2026

Permintaan pemilik: aplikasi terasa kurang "hidup"; tambahkan sentuhan kecil **di atas tampilan yang sudah berjalan**
(bukan desain ulang), termasuk kartu ucapan terima kasih bergambar saat iuran lunas dengan kalimat yang berbeda-beda.
Basis `main` `206bee8` (tarball API GitHub, tanpa `git fetch`). Hanya `mobile/`; server, website, dan kontrak API tidak
berubah.

- **Beranda warga:** salam mengikuti jam WIB (pagi/siang/sore/malam) menggantikan "Selamat datang,"; kartu salam diberi
  hiasan latar samar (matahari + atap rumah, atau bulan + jendela menyala saat malam); "Belum ada agenda." dan "Belum ada
  pengumuman." ditemani ilustrasi kecil. Urutan kartu, warna, tombol, dan logo gapura tetap.
- **Iuran lunas:** kartu "Iuran bulan ini" di Beranda dan tab Iuran menampilkan strip ucapan terima kasih bergambar; di
  tab Iuran ditambah baris periode + nominal yang dibayar. Enam ucapan bergilir per periode. Tidak tampil untuk bulan yang
  diputihkan/diringankan penuh (lunas tanpa uang diterima).
- **Aset:** `mobile/assets/ilustrasi/` (10 SVG): 6 ilustrasi terima kasih dibuat lewat Google Stitch (Gemini 3.8 Flash)
  mengikuti gaya dan palet avatar keluarga, lalu diperiksa (tanpa teks, style, gradient, filter); 4 lainnya (2 hiasan
  kartu salam, 2 keadaan kosong) digambar agent. Semua hiasan dikecualikan dari pembaca layar.
- **Berkas:** `lib/features/warga/home_touches.dart` (baru), `warga_pages.dart`, `pubspec.yaml`,
  `test/m16_home_touches_test.dart` (6 tes baru: salam per jam, giliran ucapan, aturan pemutihan, keamanan aset SVG,
  tampilan strip, layar 320 px skala teks 2.0).
- **Tes:** `flutter analyze` 0 isu; `dart format` diterapkan; `flutter test` **382 lulus, 0 gagal** (376 lama + 6 baru).
- **Belum:** tanggal pembayaran pada kartu ucapan (server belum mengirimnya ke akun warga; perlu perubahan API);
  tampilan di HP nyata/emulator belum dilihat (hanya tes widget); APK 1033 sudah dibuat dan dirilis (bagian di atas).

## Rilis APK 1032 + uji emulator pra-rilis — Sabtu 14 November 2026 malam

Perintah pemilik: "Ya, merge + 1032", "setuju run 32 dan uji simulator", "Kamu yang setujui" (agent menyetujui run rilis
lewat API) dan "pasang aja langsung APK 1032 biar ntar warga bisa langsung auto update". `main` dibaca lewat `gh api`,
tanpa `git fetch`/`git push` (ADR45).

- **PR #128** (`codex/m16-review-mobile`) merge ke `main` = `0658eb0`, 14 Nov 19.36 WIB; 8 check hijau termasuk Mobile
  verification. Merge tidak membangun APK (`mobile-release.yml` hanya `workflow_dispatch`).
- **Uji emulator sebelum rilis** memakai APK debug `dev` dari artifact CI PR #128 (`rt05-takeda-debug-dev`, hash cocok):
  - Lingkungan: AVD sementara `rt05_uji_tmp` (AVD pemilik hanya punya ±450 MB bebas; APK debug 168 MB gagal
    `INSUFFICIENT_STORAGE`) dan API lokal dari salinan scratch repo (Postgres lokal 54329, `php artisan migrate
    --database=pgsql_migrations`, `rt05:demo-seed`, `php artisan serve --port 8077`; emulator ke `10.0.2.2:8077`). Hanya
    data demo sintetis. AVD sementara, Postgres, API, APK uji, salinan scratch, dan kata sandi demo dihapus sesudahnya; AVD
    pemilik tidak disentuh.
  - Hasil: **semua skenario yang bisa diuji lulus.**

    | Skenario | Hasil |
    | --- | --- |
    | Pengaturan tombol panik diubah 4 kali berturut-turut (kode lama: 409 pada kali kedua) | Lulus, label bergantian tanpa error |
    | Bukti bayar: keluar tanpa menyimpan pembayaran | Lulus, "Tandai selesai" tidak ditawarkan, status tetap `diajukan` |
    | Bukti bayar: simpan pembayaran lalu tandai selesai | Lulus, tawaran muncul setelah pembayaran tercatat, status `selesai` |
    | Keluar akun dengan ketukan ganda cepat | Lulus, kembali ke login tanpa error |
    | Daftar "Akun di HP ini" setelah keluar | Lulus, akun yang sudah keluar tidak tertinggal |
    | API mati | Lulus, pesan "Tidak dapat terhubung ke server. Periksa koneksi internet." |
    | Respons HTML berstatus 200 (seperti captive portal) | Lulus, pesan "Respons server tidak dikenali…" |

  - **Belum diuji di emulator** (hanya tes otomatis): unduhan pembaruan ganda, foto pengaduan yang hilang dari HP,
    `ref`/`setState` setelah halaman ditutup, `BAD_RESPONSE` di jalur login sungguhan.
  - **Pengamatan belum terkonfirmasi sebagai bug:** layar Kebijakan Privasi muncul lagi setelah mulai ulang pertama
    (tidak pada mulai ulang kedua); daftar bukti bayar sekali tidak memuat bukti yang baru dibuat dalam sesi berjalan
    sampai aplikasi dimulai ulang.
- **Build rilis:** workflow *Mobile release APK* run #32 (id 43595674669), flavor `prod`, dari `main` `0658eb0`.
  Environment `release` disetujui agent lewat `pending_deployments` atas perintah pemilik (22.06 WIB); selesai 22.14 WIB.
  Artifact `rt05-takeda-prod-release-32` (id 14119597874, kedaluwarsa 12 Feb 2027): **APK 1032 (1.0.0)**, arm64-v8a
  versionCode 3032 (23.138.333 B, sha256 `ef9340d7…b545`), armeabi-v7a 2032 (21.038.569 B, sha256 `942afbec…244d`).
  Diverifikasi sebelum dipasang: sha256 sama dengan berkas `.sha256`; `apksigner` (v2) kedua ABI bersertifikat
  `dba8bc3f…e4069a` = variabel `RT05_RELEASE_CERT_SHA256` (kunci rilis tetap, ADR31); versionCode dan nama paket sesuai.
- **Dipasang ke production atas perintah pemilik, 14 Nov ±23.50 WIB** (hanya berkas statis di `public_html/unduh/`;
  tanpa deploy kode, database, atau env): dua APK + `.sha256`, lalu `versi.json` (build 1032, 986 B, sha256
  `c651ecbf…1597`, sama dengan berkas artifact) paling akhir. Jalur salin-dari-VPS sudah tidak ada, jadi lewat cPanel di
  Chrome pemilik (pemilik login ulang saat sesi kedaluwarsa; agent tidak mengetik sandi); caranya di RUNBOOK_PRODUCTION
  bagian 3a. Unduhan publik dari `rt05takeda.com/unduh/`: sha256 kedua APK = artifact; `/aplikasi` menampilkan 1032.
  Catatan rilis di `versi.json`: tombol panik bisa diubah berulang; "Tandai selesai" hanya setelah pembayaran tercatat; pesan
  jelas bila koneksi/Wi-Fi bermasalah; akun yang sudah keluar tidak muncul lagi di daftar akun; pesan bila foto pengaduan
  hilang dari HP; perbaikan kecil lain.
  - **Rollback:** `~/rt05/rollback-apk-1032/versi-1031.json` → salin menjadi `public_html/unduh/versi.json`; APK 1030 dan
    1031 masih ada di `/unduh`.
- **Drive** (±23.51 WIB): berkas link-tetap (ID `1G3YAst…`) ditimpa di tempat dengan arm64-v8a 1032 (ID tetap) dan diganti
  nama menjadi `rt05-takeda-prod-1032-arm64-v8a.apk`. Sebelumnya masih berisi APK staging 1028 (2 Nov) yang basi sejak
  staging dimatikan. Drive hanya berisi arm64; HP 32-bit memakai `/unduh`. Hash di Drive = artifact.
- **Keterbatasan / belum:** tidak ada uji di HP nyata dan tidak ada uji APK `prod` di emulator (langsung ke data warga
  asli, jadi tanpa login). Pop-up "Versi baru tersedia — build 1032" di HP berbuild lama belum dilihat. Dua berkas server
  dari #128 (`SharedTick`, `SharedSchedule`) belum dideploy ke production (aturan production: izin + cadangan + cek
  sha256); production tetap `a3e5209`. Salinan lokal APK dan potongan unggahan sudah dihapus.
- **Berkas docs:** `PROGRESS.md`, `HANDOFF.md`, `RUNBOOK_PRODUCTION.md` (bagian 3a), `TESTING.md` (uji emulator pra-rilis).
  `node infra/scripts/check-repo.mjs` pada snapshot `main` `0658eb0` + keempat berkas ini: **OK, 1152 berkas dilacak** (tanpa
  file terlarang, pola secret, atau tautan relatif rusak). Perubahan hanya dokumentasi: tes mobile/backend tidak dijalankan ulang.

## Review bug mobile + /simplify — Sabtu 14 November 2026 sore

Perintah pemilik: "/simplify dulu cari bug, aku gak mau ada bug apapun di mobile, review kode kamu sendiri". Basis `main`
`61d6bf4` (tarball API GitHub, tanpa `git fetch`), branch `codex/m16-review-mobile`. Review: 4 sudut /simplify atas diff
PR #125 + #127, 3 review bug untuk seluruh `mobile/lib` (19,6 ribu baris); tiap temuan dicek ulang di kode sebelum diubah.

- **Diperbaiki (mobile):**
  - `emergencies.dart`: kunci idempotency pengaturan tombol panik `final` → toggle kedua di layar yang sama ditolak server
    409 IDEMPOTENCY_KEY_REUSED. Kunci kini diganti setiap perubahan selesai (berhasil/ditolak); retry hasil-tak-diketahui
    tetap memakai kunci sama.
  - `dues_confirmations.dart` + `RecordPaymentPage`: jalur keuangan lama menawarkan "Tandai selesai" walau pengurus kembali
    tanpa menyimpan pembayaran. Kini hanya setelah pencatatan berhasil (`pop(true)`).
  - `api.dart`: respons 2xx bukan envelope JSON (halaman HTML tantangan anti-bot hosting, captive portal) → `ApiException
    BAD_RESPONSE` dengan pesan, bukan TypeError diam; mutasi 204 tetap `null`; field error non-list tidak melempar.
    `auth_pages.dart` `_finishAuth` memeriksa token/akun.
  - `account_store.dart`: `upsert`/`remove` diantrekan (baca-ubah-tulis satu JSON); sebelumnya penyimpanan profil yang
    tertunda bisa menimpa logout. `session.dart`: error simpan profil tidak lagi jadi error async tak tertangani.
  - Pengaman kecil: "Tidak setuju, keluar" (kunci sibuk + pesan bila gagal), dialog pembaruan (ketukan ganda tidak memulai
    dua unduhan; error selain PlatformException tidak menahan dialog), kirim pengaduan saat foto cache sudah dihapus Android
    (pesan, bukan diam), `ref`/`setState` setelah halaman ditutup (`warga_pages` pemulihan draf, `content_admin`, nomor
    bendahara).
- **Diperbaiki (/simplify server):** `SharedTick` menghitung `sweepDue()` sekali dan meneruskannya ke
  `SharedSchedule::runDue(bool $sweep)` (gerbang malam tidak lagi dibaca dua kali); satu `forget` ganda di tes dibuang.
- **Temuan reviewer yang ditolak setelah dicek:** "error kompilasi" `app_about.dart`/`activity_proposals.dart`
  (`flutter analyze` `main` bersih); rotasi kunci saat form pembayaran/kas diubah (justru bisa membuat posting ganda; server
  sudah menolak isi beda dengan 409); cache `/health/ready` di DB (profil shared memakai cache `file`); `expire()` tidak
  menghapus akun saat sesi baru mulai (disengaja, mencegah menghapus login baru akun yang sama).
- **Dicatat untuk evaluasi:** Idempotency-Key untuk pengaduan/bukti bayar/agenda/pengumuman/anggota/rumah (butuh server);
  daftar pembayaran terbaru, bukti menunggu, permohonan berhenti di 50 baris; `readLock()` per controller; header keamanan
  API dan website masih dua salinan (dua aplikasi Laravel terpisah).
- **Tes:** 6 tes baru (`test/m16_review_fixes_test.dart` 4, `m19_emergencies_test.dart` 1,
  `m15b_dues_confirmation_test.dart` 1); 5 di antaranya gagal pada kode lama (yang ke-6 menjaga 204 tetap `null`), semua
  lulus setelah perbaikan.
  `flutter analyze` 0 isu, `dart format` 0 berubah, `flutter test` **376 lulus**; backend `php artisan test`
  SharedHosting/Health/M16 47 lulus, seluruh suite **482 lulus, 3 dilewati, 0 gagal**; `node infra/scripts/check-repo.mjs` OK.
- **Lanjutan:** APK 1032 sudah dirilis (bagian "Rilis APK 1032" di atas); deploy dua berkas server belum, mengikuti aturan
  production.

## Deploy Fase 3 + Fase 6 + SEO + runbook cadangan — Sabtu 14 November 2026 siang

Perintah pemilik: "gass nomer 1–7 … serah terima nanti, yang penting Biznet sudah dibeli dan dibayar".

- **PR #127 merge → `main` `a3e5209`, deploy 11.08–11.09 WIB** (pemilik: tidak perlu menunggu sepi). Titik pulih Neon
  `cadangan-sebelum-deploy-pr127-20261114` (`br-wild-hill-b3htg7i7`); 7 berkas di hosting dicek = versi `489ffc9`, dicadangkan
  bersama `public_html/.htaccess`, cache config web, dan env web ke `~/rt05/rollback-pr127/`. Dipasang berurutan
  (SecurityHeaders → bootstrap/app.php → SharedHosting → SharedSchedule → SharedTick → HealthController → config web),
  sha256 7/7 cocok; cache config web dihapus (TTL 300 dtk berlaku); `.htaccess` baru cocok.
  Dari IP VPS: header API `nosniff`, `DENY`, `no-referrer`, HSTS ada, `X-Powered-By` hilang; `http://` → 301 `https://` di
  kedua domain, `/.well-known/acme-challenge/*` tidak dialihkan (404); `/`, `/aplikasi`, `/up`, `/health/ready`,
  `/api/v1/`, `/unduh/versi.json`, `takeda.morriz.tech/api/v1/` 200. Log API/web hari ini tanpa error baru.
- **Fase 6 (atas izin pemilik):** role `rt05_cek_hosting` (kedaluwarsa 8 Nov, 0 objek) dan endpoint baca-saja
  `latihan-restore-m16-9` dihapus; production tinggal endpoint `ep-snowy-union-b33dixmf`; `/health/ready` tetap 200.
  Branch cadangan lama belum dihapus (menunggu backup harian terbukti).
- **M16.10 SEO:** env web `RT05_SEARCH_INDEXING=true` (env dicadangkan, izin 0600 tetap) → `robots.txt` mengizinkan
  kecuali `/pengurus` dan `/api/`, `sitemap.xml` 16 URL, `/pengurus` tetap `noindex`, canonical kedua domain →
  `rt05takeda.com`. Search Console (akun Google RT): properti Domain `rt05takeda.com`, TXT `google-site-verification`
  ditambah di Zone Editor cPanel (SPF tidak berubah) → **terverifikasi**; sitemap dikirim → **Sukses, 16 halaman**.
- **Fase 2:** RUNBOOK_PRODUCTION bagian 8 ditulis ulang untuk pindah ke Neon cadangan tanpa Docker/VPS (mode baca-saja
  lewat `.htaccess`, sinkron lewat workflow backup, tukar 4 baris env, `rt05:neon-bridge stop`, smoke). Latihan
  pindah-kembali menunggu backup harian hijau 3 hari.
- **PR #123 ditutup** (alarm cepat profil VPS; production kini shared dan VPS RT05 mati). Enam aturan production dari PR
  itu dipindah ke HANDOFF dan diperbarui untuk cara deploy hosting.
- Username akun hosting dihapus dari docs (diganti `<akun>`).

## ADR60 Fase 3 PR + bersih-bersih SSD — Sabtu 14 November 2026 siang

- **PR #127** `codex/m16-pengerasan` (dari main `489ffc9`): profil shared 22.00–05.59 WIB sapuan `shared-tick` tiap 60 menit +
  tugas terjadwal ikut sapuan (Neon tidak lagi dibangunkan tiap 10–15 menit malam hari); `/health/ready` cache 60 dtk di
  shared; middleware `SecurityHeaders` API (nosniff, DENY, no-referrer, HSTS lewat HTTPS, tanpa `X-Powered-By`); TTL konten
  website 60→300 dtk; redirect HTTPS `.htaccess` rilis aktif (kecuali `/.well-known/`); actions `mobile-release.yml` dikunci SHA.
  Lokal: 485 tes lulus, 4.984 assertion; Pint + `check-repo.mjs` OK. **Belum merge/deploy** (izin pemilik).
- SSD PC pemilik: 52,6 → 68,4 GB bebas (cache npm/`_npx` tak terpakai, Gradle, sisa updater VS Code/7-Zip di Temp,
  scratchpad sesi; atas izin pemilik 3 arsip `.rar` game yang sudah diekstrak di Downloads). Docker Desktop PC tetap rusak.

## Deploy PR #125 (kunci baca keuangan bersama) ke hosting — Sabtu 14 November 2026 pagi

Perintah pemilik: "Ya, malam ini" lalu "sekarang aja gpp, nggak usah nunggu sepi" (deploy 09.48 WIB).

- PR #125 merge → `main` `489ffc9` (CI hijau). Kode server hosting `d4b5407` = `main` sebelumnya (compare: tidak ada beda
  `rest-api/`, `website/`, `infra/shared`), jadi deploy = 6 berkas `rest-api/app` dari PR #125 (tes tidak ikut rilis).
- Sebelum deploy: branch Neon `cadangan-sebelum-deploy-pr125-20261114` (`br-curly-credit-b31feec6`, tanpa compute, LSN
  0/73C0560); hash 6 berkas di hosting = versi `d4b5407` (tanpa perubahan manual); salinan berkas lama + `api/.env`
  (0600) di `~/rt05/rollback-pr125/`.
- Deploy lewat cPanel UAPI `Fileman/save_file_content` (sesi cPanel di Chrome pemilik), isi diambil dari
  `raw.githubusercontent.com/.../489ffc9/` dan sha256 dicek sebelum simpan, `FlexibleDues.php` lebih dulu. Percobaan
  pertama memakai multipart → browser mengubah LF jadi CRLF (berkas tetap valid PHP, aktif ±30 dtk); diulang dengan
  `application/x-www-form-urlencoded` → **6/6 berkas sha256 sama dengan main** (02.48.37–02.48.42 UTC).
  `~/rt05/RELEASE.json` → commit `489ffc9` (base `d4b5407`). Tanpa perubahan env, migrasi, atau cache.
- Setelah deploy (dari IP VPS, GET berjeda): `/up` 200, `/health/ready` 200, `/api/v1/` 200, `/` 200,
  `/api/v1/dues/my` + `/api/v1/cash/summary` 401 tanpa token. Rollback: salin balik `~/rt05/rollback-pr125/*`.
- **Temuan log API 10 Nov (sebelum deploy, sudah selesai sendiri):** 36 request aplikasi HTTP 500 pada 23.18–23.24 WIB
  (query pertama `personal_access_tokens`: "server closed the connection unexpectedly" lewat jembatan Neon), plus 3 error
  koneksi dari cron (02.34 dan 05.33 WIB 11 Nov). Log 11–14 Nov bersih. Penyebab pasti belum terbukti (riwayat operasi
  Neon MCP tidak menjangkau tanggal itu); dugaan gangguan sisi Neon/jembatan. Perlu pantauan; usul evaluasi: aplikasi
  mengulang otomatis GET yang gagal 5xx sekali.
- **Temuan kuota Neon:** operasi Neon 13–14 Nov malam menunjukkan compute **start/suspend tiap 10–15 menit** tanpa
  pemakai (start di detik ±02 = jendela 15 menit `rt05:shared-tick` yang membuka database). Itu ±30–40% waktu aktif
  hanya dari cron (cocok dengan audit 10 Nov: compute menyala ±39%). Usul evaluasi: jendela DB `shared-tick` hanya bila
  ada penanda kerja / tiap 60 menit di malam hari, untuk menghemat CU-jam sebelum warga bertambah.

## M16 cek production, kapasitas 400 rumah, uji tombol, M16.9 — Selasa 10 November 2026 sore

Perintah pemilik: "selesaikan milestone 16 semuanya… pastikan production nggak ada bug… RAM 1 GB… simulasi user 400…
semua tombol sebagai user". Bukti lengkap: [evidence/m16/KAPASITAS_400_20261110.md](evidence/m16/KAPASITAS_400_20261110.md).

- **Production (baca saja):** log API hosting tanpa error sejak 7 Nov (LOG_LEVEL warning → setiap 500 tercatat); log web
  hanya 2× `site_content.api_unavailable` (9 Nov 18.47, 10 Nov 10.30 WIB; website menyajikan last-good). Smoke GET 35
  URL di `rt05takeda.com` dan `takeda.morriz.tech`: semua sesuai (halaman, 5 artikel + 3 album 200, API publik 200, 19
  endpoint privat 401). `sitemap.xml` 404 dan robots `Disallow: /` **disengaja** (`RT05_SEARCH_INDEXING` false, M16.10).
  Push dari hosting terbukti: pengaduan asli 10 Nov ±13 WIB `push_status=terkirim`. cPanel LVE: CPU 1 inti, RAM 1 GB,
  20 EP; pemakaian hari ini ≤21 MB, EP ≤0,08, **0 fault**.
- **Kapasitas 400 rumah (lokal):** `M16CapacityTest` — query setiap layar warga sama di 10 dan 400 rumah, memori
  ≤7,8 MB/request, alarm panik ke 399 HP dan pengumuman ke 400 HP selesai dalam 1 job `SendPush` (±4 dtk).
  **Bug ditemukan:** `/dues/my` dan `/cash/summary` memakai kunci keuangan eksklusif → layar Iuran satu RT antre satu per
  satu. Diperbaiki dengan kunci bersama (`FlexibleDues::readLock`), plus `rt05:demo-seed` yang rusak sejak M15b/M18.
  **PR #125** (`codex/m16-kapasitas-400`, CI hijau; lokal 479 tes lulus (478 + demo seed)) — **belum merge/deploy** (butuh izin pemilik).
- **Risiko kapasitas (keputusan pemilik):** (1) kuota Neon Free 100 CU-jam/bulan bisa habis bila 400 warga aktif
  (perkiraan 120–150 CU-jam); (2) anti-bot hosting memblokir IP rumah pemilik (`403` "One moment, please…") setelah
  ±150 permintaan cepat dari PC operator, **masih 403 ±40 menit kemudian** — HP di Wi-Fi rumah ikut gagal; usul tiket
  Biznet untuk mengecualikan `/api/`, `/unduh/`, `/up`. Jangan uji beban production dari satu IP.
- **Uji tombol warga di emulator** (APK debug dev `bc8c964` dari CI → API lokal, AVD Pixel_7a): pendaftaran, privasi,
  Beranda, notifikasi, iuran + bukti transfer foto, pengaduan + foto + anonim + perbaikan, aspirasi, agenda, ajukan
  kegiatan, akun/keluarga, ganti kata sandi, keluar/masuk, multi-akun, tombol panik (nyala, jenis, batal), lupa kata
  sandi — **lulus**. Anonimitas benar dari sisi warga lain. Kosmetik untuk evaluasi: tombol "Detail" kartu Iuran di tengah;
  teks Lupa kata sandi masih teknis.
- **M16.9 latihan restore (jalur Neon) lulus:** compute baca-saja `ep-odd-art-b31gbtxb` dipasang di branch titik pulih
  `cadangan-sebelum-pindah-hosting-20261109` (9 Nov 13.36 WIB) dan langsung terbaca (±1 menit). Isi cocok dengan production:
  akun 14, rumah 188, keluarga 12, warga 20, tagihan 2.066 / Rp151.925.000, pembayaran 0, kas 0, konten 13, migrasi 37;
  selisih hanya aktivitas setelah titik pulih (pengaduan 2→3, notifikasi 82→83, audit 328→331).
  **Belum: dump terenkripsi offsite ke Drive (ADR38).** Docker Desktop PC rusak (socket `dockerInference` dan
  `docker-secrets-engine/engine.sock` tidak bisa diakses sistem; folder lama dipindah ke `*.lama-20261110`, masih
  gagal; masalah sama 7 Sep). Unduhan biner resmi PostgreSQL 17.10 (EDB) untuk `pg_dump` **ditolak pemeriksa keamanan**
  ("kode dari luar") → dihapus. Pilihan untuk pemilik: (a) izinkan biner `pg_dump` di PC, atau (b) backup harian GitHub
  Actions (`pg_dump` role baca → gpg → Drive `rclone` scope `drive.file`) dengan secret di repo. rclone mengingatkan
  client_id bersama akan dimatikan 2026 → perlu client_id sendiri.

## M16 pindah production VPS → Biznet `rt05takeda.com` — Senin 9 November 2026 siang

- Perintah pemilik ±13.30 WIB: "untuk milestone 16 ini lulus seperti tahapan yang udh di PLANING, VPS gw udh ga ada
  hubungannya lagi … pindahin data nya semuanya ke Biznet … jangan sampe warga kehilangan data". Fakta: VPS dan hosting
  memakai **Neon production yang sama**, jadi data tidak perlu disalin. Yang hanya ada di VPS: media unggahan (volume
  `api-storage` **0 berkas**), APK (sudah ada juga di `rt05takeda.com/unduh`), Redis (antrean, outbox pending 0), dan
  setelan rahasia env. Hitungan 13.30 WIB (tanpa data warga): 14 akun (13 warga, 1 pengurus), 188 rumah, 16 perangkat
  push, 2 pengaduan, 7 kejadian darurat, 0 pembayaran.
- 13.36 WIB titik pulih: branch Neon `cadangan-sebelum-pindah-hosting-20261109` (`br-square-meadow-b3yburfy`, tanpa
  compute, dari `production` LSN 0/38CFD28).
- Paket shared run 42574153373 dari main `d4b5407` (kode sama dengan VPS `5358e68` + docs): `rt05-shared-d4b5407.zip`
  24.211.547 B, sha256 `588d83b9e3a2d9345a4c521a721d96f8a4d2885b25219d5e0d979b4c1bcc797f`. Diunggah 3 potongan ke
  `~/rt05-upload` lewat UAPI; installer sementara `public_html/pd-*.php` + `ar-*.php` (token acak, tanpa token 404;
  **HAPUS setelah pindah selesai**) menyambung, mencocokkan sha256, membuang cache bootstrap lama, mengekstrak.
  `.env` tidak ikut paket. 13.46 WIB `RELEASE.json` = `d4b5407`; website/health/API publik 200.
- Env API hosting (cadangan `.env.bak-sebelum-pindah-20261109064642`): `APP_KEY` = `API_APP_KEY` VPS, SMTP Resend
  (sama dengan VPS, pengirim `takeda@mail.morriztech.cloud`), `FCM_CREDENTIALS_BASE64`, `RT05_PANIC_ENABLED=true`,
  `RT05_PANIC_AUDIENCE=all`. Nilai dialirkan `ssh biznet … | curl` langsung ke installer, tidak tercetak. Sidik
  sha256 `APP_KEY` hosting = VPS (`3494225b…`). Env web: `RT05_PANIC_ENABLED=true` (halaman privasi kini memuat
  teks tombol panik, sama dengan VPS).
- Bukti dari hosting (bootstrap Laravel lewat installer): **16/16 token push terdekripsi, 0 gagal**; NIK/KK tersimpan 0;
  akun 14, rumah 188, outbox pending 0; panic `[true,"all"]`, mail smtp, FCM ada, profil shared. `config/route/view
  cache` API+web dibangun ulang, `migrate:status --pending` kosong.
- Cron sekali jalan lewat cPanel **ditolak pengaman otomatis** (perubahan persisten) → artisan sekali jalan memakai
  installer sementara. Cron `rt05:shared-tick` belum dipasang lagi (hanya satu penjadwal: VPS sampai cutover).
- APK 1031 (PR #124): status panik dimuat ulang saat resume; ruang bawah Ringkasan pengurus. Dibangun dengan
  `RT05_PROD_BASE_URL=https://rt05takeda.com` setelah izin merge.
- 14.02 WIB PR #124 merge (`bc8c964`) atas perintah pemilik ("lanjut bertahap aja sampe milestone 16 kelar"); variabel
  repo `RT05_PROD_BASE_URL` → `https://rt05takeda.com`; workflow Mobile release APK run 42576772225 (#31) lulus:
  **APK 1031** (1.0.0, 9 Nov 14.08 WIB), arm64 `5bc8483d…56c9`, armeabi-v7a `752fd84f…2a37`; `libapp.so` kedua ABI hanya
  memuat `https://rt05takeda.com`. Berkas + `.sha256` dipasang di volume VPS `rt05-production_apk-downloads` dan
  `rt05takeda.com/unduh` (hosting menyalin dari VPS dengan cek sha256), `versi.json` 1031 dipasang terakhir di keduanya
  (cadangan versi 1030 `/root/.rt05/versi-1030.json.bak`); `/aplikasi` kedua domain menampilkan 1031.
- Emulator (APK 1030, akun warga): pop-up **"Versi baru tersedia — build 1031"** dengan catatan rilis tampil saat aplikasi
  dibuka. Pemasangan tidak diuji di emulator (ABI x86_64 terpasang versionCode 3030 > arm64 2031); HP nyata arm64 2030 →
  2031 / armeabi 1030 → 1031 naik normal. Token login tidak terikat alamat server (`rt05_token`), jadi warga tetap masuk.
- Tidak ada log akses API di VPS/DB (`last_used_at` token tidak diisi) → tidak bisa menghitung warga yang masih 1030.
  Karena itu VPS hanya boleh dimatikan setelah jembatan `takeda.morriz.tech` → hosting (alias cPanel + A record ke
  `103.58.102.39` + AutoSSL); API tidak membatasi Host, jadi alias cukup.
- Jembatan `takeda.morriz.tech` (pemilik setuju "Ya, buat jembatan"): domain ditambahkan di cPanel sebagai addon
  (vhost sendiri, subdomain `takeda-morriz.rt05takeda.com`, document root `public_html` = sama dengan rt05takeda.com,
  IP 103.58.102.39). `.htaccess` hosting tidak punya pengalihan berbasis Host. Uji `curl --resolve` HTTP ke hosting:
  `/up` 200, `/api/v1/` = info API sama, `/aplikasi` 200, `/unduh/versi.json` build 1031 (URL berkas relatif → benar
  di dua host), `.sha256` 200. **HTTPS belum**: tanpa sertifikat, IP bersama itu menyajikan vhost bawaan pelanggan lain
  → DNS tidak boleh dipindah sebelum AutoSSL bisa jalan. Menyalin sertifikat VPS (disimpan Traefik Coolify) ke cPanel
  ditolak pemeriksa keamanan; tidak dicoba jalan lain. AutoSSL cPanel butuh DNS sudah mengarah ke hosting, jadi ada jeda
  TLS beberapa menit setelah A record diganti (TTL `takeda` sudah 300 dtk). Tidak ada data hilang selama jeda: APK 1030
  hanya gagal tersambung lalu mencoba lagi.
- **Selasa 10 Nov ±10.01 WIB jembatan aktif.** Pemilik login hPanel di Chrome, agent mengganti A record `takeda` (bukan
  `takeda-staging`, tetap 139.190.105.219) ke `103.58.102.39`, TTL 300. NS hermes/artemis, 8.8.8.8, 1.1.1.1 langsung
  mengembalikan IP baru. `SSL/start_autossl_check` → sertifikat Let's Encrypt `takeda.morriz.tech` terpasang 10.02.41 WIB
  (jeda TLS ±1 menit). HTTPS tanpa `--resolve`: `/up`, `/api/v1/`, `/`, `/aplikasi`, `/unduh/versi.json` (build 1031)
  200 dari 103.58.102.39, verifikasi TLS 0; APK arm64 1031 23.138.333 B. Cek hitungan hosting 10.03 WIB: 16/16 token
  push terdekripsi, akun 14, rumah 188, outbox_pending 0, panik true/all, profil shared. APK 1030 di HP nyata belum diuji.
- **Cutover penjadwal 10 Nov siang.** VPS `queue:monitor`: redis default/notifications/media/exports 0 pending/delayed/
  reserved, 0 failed. Atas izin pemilik ("Ya, hentikan") `docker stop rt05-production-scheduler-1` (restart policy
  `unless-stopped` → tetap mati setelah reboot). Pemilik meminta agent mengisi cron → cPanel `Cron::add_line`
  (linekey 26761769) tiap menit: `cd /home/<akun>/rt05/api && /opt/alt/php84/usr/bin/php artisan rt05:shared-tick
  >/dev/null 2>>/home/<akun>/rt05/shared-tick.err`; cron jembatan Neon (78948247) tetap. Cek 13.41 WIB:
  `heartbeat shared-tick` umur 54 dtk, jobs 0, failed_jobs 0, outbox_pending 0, token push 15/15 terdekripsi
  (satu perangkat lepas wajar), akun 14, rumah 188. **Penjadwal tunggal kini hosting.**
- **VPS RT05 production dimatikan 10 Nov siang** atas perintah pemilik ("matikan vps tapi khusus untuk takeda aja"):
  `queue:monitor` 4 antrean redis 0 lalu `docker stop` 8 container `rt05-production-*` (gateway, web, api, worker
  default/media/exports, redis, redis-cache; scheduler sudah mati). Restart policy `unless-stopped` → tetap mati saat
  reboot. Volume `rt05-production_api-storage`, `_apk-downloads`, `_redis-data` dan env `/root/.rt05` **disimpan**
  (bisa `docker start` lagi bila darurat). Coolify dan 11 container lain di VPS tidak disentuh, tetap Up. Staging RT05
  memang sudah mati. Sesudahnya `takeda.morriz.tech` dan `rt05takeda.com` (`/up`, `/api/v1/`, `/`, `/unduh/versi.json`)
  200 dari 103.58.102.39. **RT05 production kini sepenuhnya di hosting Biznet + Neon.**
- **Installer sementara dihapus 10 Nov siang** (perintah pemilik "Ya, hapus"): `public_html/pd-552d0c8ef631.php`,
  `public_html/ar-552d0c8ef631.php`, `~/rt05/verif.php` lewat cPanel `Fileman::fileop unlink`; `~/rt05-upload` sudah tidak
  ada. Keduanya kini 404; `/up`, `/api/v1/`, `/`, `/aplikasi`, `/unduh/versi.json` di kedua domain 200. Cadangan
  `.env.bak-sebelum-pindah-*` (0600, di luar public_html) dibiarkan sebagai titik pulih.
- Belum (M16): M16.9 backup terenkripsi + latihan restore tanpa VPS (Neon Free: PITR 6 jam, belum ada jadwal snapshot);
  M16.10 SEO/GSC, sitemap, SOP, serah terima, pemantauan 14 hari; uji HP nyata update 1030 → 1031.

## Soft launch 8 Nov di VPS `takeda.morriz.tech` + Neon production (ADR57) — 7 November 2026 malam

- Keputusan pemilik ±18.00 WIB (ADR57): soft launch memakai VPS Biznet pemilik, alamat `https://takeda.morriz.tech`,
  database Neon production, staging dimatikan sementara (volume/DB staging dan akun admin M6 dipertahankan).
- 18.11 WIB `/root/.rt05/.env.production` (600) dibuat dari env staging lewat skrip stdin (sandi tidak dicetak): Neon
  production `rt05_app` pooled `verify-full`, `APP_KEY`/Redis baru, SMTP Resend + FCM staging, `RT05_FINANCE_V2=true`,
  panik nonaktif. 18.13 WIB `docker compose -p rt05-staging stop` (0 container staging berjalan), deploy
  `infra/scripts/deploy-production-vps.sh 785e806` dimulai (log `/root/rt05-prod-785e806.log`).
- Cek impor dari PC ke Neon production (tanpa tulis; koneksi diverifikasi: db `rt05_takeda`, host
  `ep-snowy-union-b33dixmf-pooler`, 0 rumah, 0 akun, 1 tarif): 187 rumah, 8 tarif khusus, 1.717 tagihan, 1.337 bulan
  lunas buku lama (Rp98.065.000), 380 bulan diputihkan (Rp28.235.000), tunggakan di HP Rp0, sidik jari `48ea004a…`
  (sama dengan pratinjau staging 3 Nov).
- APK prod run 42367259701 GAGAL `url-empty` (variabel repo `RT05_PROD_BASE_URL` kosong; skrip rilis menolak default).
  Variabel diisi `https://takeda.morriz.tech`, run ulang **42367884497 lulus**: APK **1030** (1.0.0, 7 Nov 18.28 WIB),
  sertifikat rilis terverifikasi di CI; sha256 arm64 `1322f28f…dddc6c`, armeabi-v7a `336ecd52…05bd1f`.
- 18.35 WIB deploy **lulus** (`Selesai production SHA 785e806`): health ready, heartbeat worker-default/media/exports/
  scheduler, tanpa port host, container lain tidak restart. Dari luar: `/health/ready` 200 `database ok`, `/` dan
  `/artikel` 200, `/api/v1/dues/my` (Accept JSON) 401 `UNAUTHENTICATED`; SSL Let's Encrypt s/d 5 Feb 2027.
  (Tanpa header Accept JSON API memberi 500 `Route [login] not defined` — bukan jalur aplikasi; dicatat untuk dirapikan.)
- APK 1030 dipasang di volume `rt05-production_apk-downloads` (`versi.json` terakhir); unduhan publik kedua ABI sha256
  cocok, `/aplikasi` menampilkan 1030.
- Admin pertama `rt05:pengurus buat takedatamankedaung@gmail.com --no-interaction` (sandi acak tidak ditampilkan);
  `ResetPasswordNotification` DONE di worker-default (SMTP Resend). Pemilik mengatur sandi lewat email.
- Impor terapkan (`--pengurus` admin itu, sidik `48ea004a…`): 187 rumah baru, 1.337 bulan lunas buku lama;
  `rt05:rekonsiliasi-keuangan` 0 masalah, saldo Rp0 (saldo awal kas resmi belum diisi bendahara).
  `rt05:tagihan-generate` catch-up: **348 tagihan baru**. Per bulan: Okt 169 belum bayar + 18 lunas (bayar di muka),
  Nov 179 belum bayar + 8 lunas, Des 8 lunas. Pengurus dapat mencatat Oktober–November di HP.
- 18.45–19.00 WIB uji pemilik "testing website + data production": `rt05takeda.com` 10 halaman 200 (<0,1 dtk), foto
  200; `robots.txt` `Disallow: /` + `noindex` (disengaja sampai M16.10, pencarian web belum menemukan domain). Neon
  production: akun 1 (admin, 0 akun uji), rumah 187 (kode Excel), tagihan 2.065, keringanan 380, pengaduan/aspirasi/
  agenda/pengumuman/notifikasi 0, konten 13. API publik kedua domain sama (5 artikel); `ketua_whatsapp` null (diisi
  admin di aplikasi; nomor tidak di Git). Login akun tak dikenal → 422 "Email atau kata sandi salah".
- Atas izin pemilik ("Ya, pasang di sana"): `public_html/unduh/` dibuat; APK 1030 kedua ABI + `.sha256` disalin dari
  `takeda.morriz.tech/unduh` lewat UAPI Fileman, `versi.json` terakhir. Unduhan `rt05takeda.com` sha256 cocok, MIME
  `application/vnd.android.package-archive`; `/aplikasi` menampilkan 1.0.0 build 1030 (7 Nov 18.28 WIB).
- **Bug laporan warga 7 Nov ±20.00 WIB: "unduh dari /aplikasi error unavailable".** Penyebab: tombol cadangan
  `RT05_APK_PAGE` menaut ke `https://takeda-staging.morriz.tech/aplikasi#unduh`, padahal staging dimatikan 18.13 WIB
  (ADR57) → **503 Service Unavailable**. Kena di pratinjau Vercel `rt05takeda.vercel.app/aplikasi` (diekspor dengan
  tautan staging) dan di `rt05takeda.com/aplikasi` sebelum `versi.json` dipasang. Jam 20.05 WIB `rt05takeda.com/aplikasi`
  sudah tautan langsung `/unduh/*.apk` (200, 23.138.333 byte unduh penuh dengan UA Android). Perbaikan: `SiteContent::apkPage()`
  hanya menerima `https://rt05takeda.com/aplikasi#unduh`, `export-preview.php` memakai alamat itu, preview diekspor
  ulang; tes regresi menolak tautan staging (`M16SearchAndAppTest`). Staging tidak lagi boleh jadi tujuan unduh warga.
- 20.05 WIB cek VPS: 9 service production Up/healthy, worker restart 1× per jam (`--max-time=3600`, exit 0, normal),
  RAM tersedia 750 MiB, disk 26%; beban CPU dari `coolify` (73%, layanan lain, tidak disentuh). Akun admin belum login
  (0 token) dan tautan reset 18.37 WIB **sudah kedaluwarsa** (60 menit) → pemilik ketuk "Lupa kata sandi" lagi di HP.
- PR #116 merged (main `77c8f9d`, izin pemilik "Ya, merge"); `rt05takeda.vercel.app/aplikasi` kini menaut ke
  `https://rt05takeda.com/aplikasi#unduh`.
- **Bug token registrasi (21.35 WIB):** token aktif dibuat shared hosting 7 Nov 11.20 WIB dengan `APP_KEY` shared, sedangkan
  VPS memakai `APP_KEY` baru. `kode_terenkripsi` (Crypt) dan `kode_digest` (HMAC `app.key`) keduanya bergantung pada
  kunci → di VPS admin gagal melihat token dan kode warga selalu ditolak. Perbaikan: `rt05:token-rotate --no-interaction`
  di VPS (nilai tidak dicetak): 1 token aktif, dekripsi OK, `verify()` cocok, berlaku s.d. 15 Nov 2026. Data lain yang
  dienkripsi `APP_KEY` (`warga.nik`, `keluarga.nomor_kk`, `perangkat_push.fcm_token`) masih 0 baris saat dicek.
  **Saat pindah balik ke shared (ADR57 butir 5): salin `API_APP_KEY` VPS ke `APP_KEY` shared** — kalau tidak, NIK/KK/
  token push yang diisi selama soft launch tidak terbaca dan token registrasi harus dirotasi ulang.
- **22.11 WIB uji pemilik: registrasi akun ibu (bukan kepala di rekap) membuat rumah ganda `D5-21-2`.** Rekap Excel
  mencatat D5 No. 21 di "Mawar 12", pendaftar mengetik "Mawar 10"; pencocokan lama memakai blok+jalan+nomor persis →
  rumah baru bertagihan Nov ganda. Keputusan pemilik (ADR58): cocokkan blok + nomor, jalan isian warga dipakai, rumah di
  luar data RT tanpa tagihan (tidak ditolak). Cek data: blok + nomor unik di 187 rumah (D1–D7, D5 melintasi Mawar 9/10/12).
  Kode: `Address::unit()`, `Registration::houseFor()/unitHouses()`; tes `M16RegistrationUnitMatchTest` (5) + fixture warga
  menyalakan tagihan seperti pengurus. Lokal: **473 tes, 470 lulus, 3 skip**, Pint lulus.
- 22.35 WIB koreksi data production (keputusan pemilik "Pindahkan ke D5-21", jalan "Mawar 10"), satu transaksi lewat
  domain: penyesuaian tagihan Nov `D5-21-2` −Rp75.000, `Occupancies::move` ke `D5-21`, `D5-21-2` diarsipkan
  (`alamat_key` dilepas), `D5-21` jalan → Mawar 10, `permohonan_akun.rumah_id` → `D5-21`. `rt05:rekonsiliasi-keuangan`
  0 masalah, saldo Rp0. Akun ibu kini melihat `D5-21`: 9 bulan lunas (Jan–Sep), Okt + Nov belum bayar.
- PR #118 merged (main `cb9e9f1`, izin pemilik); CI API verification/Infra/Repository hijau. 23.00 WIB deploy VPS
  `deploy-production-vps.sh cb9e9f1` **lulus** (health ready, heartbeat 4 komponen, tanpa port host); `Address::unit`
  aktif di container api.
- 23.05–23.15 WIB uji mobile (permintaan pemilik "pastikan tidak ada error, termasuk UI/UX"): emulator Pixel_8a, APK
  prod 1030 dari `rt05takeda.com/unduh` (sha256 cocok, versionCode 3030, data aplikasi lama di emulator dibersihkan
  `pm clear`). Layar login, daftar akun utama (blok/nomor + pilihan Mawar 8–14), daftar akun tambahan, lupa sandi tampil
  sesuai desain. **Login tidak diuji di emulator**: agent tidak boleh mengetik sandi asli ke production dan pemilik
  tidak di depan PC. Gantinya uji baca in-process di container production (tanpa sandi, isi respons tidak dicetak):
  102 panggilan GET sebagai akun warga dan admin — semua layar warga 200 (`/dues/my` 245 ms), semua layar admin 200
  (`dashboard`, `houses`, `families`, `dues-recap`, `finance-reports`, `registration-token`, dll.), warga ditolak 403 di
  27 endpoint admin. 5 non-200 sesuai rancangan: `emergencies` 403 `PANIC_UNAVAILABLE` (tombol darurat disembunyikan
  saat `tersedia=false`), `dues/transparency` 403 untuk warga (ADR35), `household`/`dues/my` 404 untuk admin (tab admin
  tidak memanggilnya). Pratinjau catat bayar `D5-21` (Okt Rp75.000, Okt+Nov Rp150.000, lebih Rp100.000) 200, di-rollback,
  0 tulisan. Catatan UX untuk APK berikutnya: teks "Lupa kata sandi" terlalu teknis bagi warga.
- 8 Nov 01.15–01.25 WIB pemilik di depan PC, login sendiri di emulator (agent mengisi email, pemilik mengetik sandi).
  **Warga (akun ibu) lulus**: Beranda (D5-21 Mawar 10, Nov Rp75.000 belum, tunggakan 1 bulan), Layanan, Agenda, Iuran
  (Jan–Sep lunas, Okt–Nov belum), Akun, form Buat pengaduan — tanpa error. Tombol panik tidak tampil (disengaja,
  `RT05_PANIC_ENABLED=false`, ADR57). Catatan UX: kartu Iuran memisahkan "Tunggakan 1 bulan Rp75.000" (lewat jatuh
  tempo) dari "Tunggakan Rp150.000" di kartu tahunan (termasuk bulan berjalan) — membingungkan, untuk APK berikutnya.
- **Bug admin: Ringkasan layar abu-abu.** Logcat: `type 'List<dynamic>' is not a subtype of type 'Map?'` di
  `pengurus_pages.dart:81`. Penyebab: `GET /admin/dashboard` memberi `pengaduan`/`aspirasi` = `[]` bila belum ada data
  (koleksi `pluck` kosong → array JSON); staging selalu berisi data sehingga tidak terlihat. Perbaikan server (tanpa APK
  baru): `(object) ...->all()` → selalu `{}`; tes `AuditDashboardTest` regresi. Pindai semua respons GET production: nilai
  `[]` lain hanya daftar (alokasi, riwayat, mutasi) dan tidak di-cast `Map` di mobile. Tambalan langsung ke container
  ditolak pengaman → lewat PR + deploy.
- PR #120 merged (main `5358e68`, izin pemilik "Ya, merge + deploy"); deploy VPS `rt05-deploy-production.sh 5358e68`
  **lulus** (build image dari nol ±35 menit karena cache layer hilang; health ready 200, heartbeat, `>>> Selesai`).
  Emulator (admin tetap login): Ringkasan tampil — saldo kas, iuran November 8 lunas/179 belum, 187 rumah aktif,
  0 permohonan/pengaduan/aspirasi, tombol Catat iuran/Usulan/Token — tanpa exception Flutter di logcat. Catatan: layar
  yang sudah abu-abu sebelum deploy tetap abu-abu sampai aplikasi ditutup-buka; pengurus yang sempat melihatnya cukup
  menutup lalu membuka aplikasi lagi.
- 08.33 WIB **tombol panik dibuka di server** atas perintah pemilik (ADR59): `RT05_PANIC_ENABLED=true`,
  `RT05_PANIC_AUDIENCE=all`, cadangan env, container dibuat ulang; health ready 200, semua container healthy,
  `config('panic.enabled')=true`, versi privasi wajib `2026-10-27`, `/kebijakan-privasi` VPS memuat teks tombol panik.
  Sebelumnya: push-check FCM ok; simulasi alur panik penuh in-process (rollback) 15 panggilan sesuai rancangan, 0 tulisan,
  0 push. Saklar `darurat.fitur` masih `aktif=false`: `configure` sebagai admin ditolak `PRIVACY_CONSENT_REQUIRED`
  (benar) — pengurus menyetujui privasi baru di aplikasi lalu menyalakan di Lainnya. M19 tetap belum passed (HP nyata).
- Cron cPanel `rt05:shared-tick` dihapus atas izin pemilik ("Ya hapus cron nya tapi nanti adain lagi") ±18.35 WIB;
  tinggal cron `rt05:neon-bridge run`. **Pasang lagi setelah soft launch** persis:
  `* * * * * cd /home/<akun>/rt05/api && /opt/alt/php84/usr/bin/php artisan rt05:shared-tick >> /home/<akun>/rt05/cron.log 2>&1`

## M16.5 email + push production (berjalan) — 7 November 2026 siang

- Izin pemilik (chat 7 Nov ±13.35 WIB): "Ya, lanjut M16.5". Keputusan teknis [ADR56](DECISIONS.md): email lewat
  **SMTP Resend 587** (terbukti terbuka dari hosting 6 Nov, 465 ditolak; jalur sama dengan staging ADR20), tanpa paket
  `resend/resend-php`. Push FCM tetap Laravel HTTP: dengan `curl_exec` diblokir Guzzle otomatis memakai stream
  (`allow_url_fopen`), sama seperti website mengambil konten API di production.
- Branch `codex/m16-email-resend`: `rt05:mail-test {email}` (kirim satu email langsung, menolak transport log, alamat
  disamarkan di output) dan `rt05:push-check` (OAuth service account + `validate_only` ke token sintetis, tanpa
  perangkat; 400/404 = lulus). `FcmGateway::probe()`. Tes `tests/Feature/M16OperatorChecksTest.php` (4).
  `infra/shared/api.env.example`: blok SMTP Resend. `php -l` lulus; `node infra/scripts/check-repo.mjs` lulus; tes
  PHP dijalankan di CI (vendor lokal sengaja tidak dipasang, SSD pemilik sempit).
- 7 Nov ±13.47 WIB: domain `rt05takeda.com` ditambahkan di Resend akun pemilik (region Tokyo, return-path `send`,
  tracking mati). ±14.10 WIB atas izin pemilik ("sekarang lanjutkan"): Zone Editor UAPI `mass_edit_zone` menambah TXT
  `resend._domainkey` (DKIM), CNAME `rsend` → `rsend-apne1.forge.rmta.net`, CNAME `send` → `send.forge.rmta.net` (TTL
  3600); nslookup ke `ns1.neohosting.id` menjawab ketiganya. `_dmarc` sudah ada dari cPanel (`p=none`), tidak diubah.
  MX "receiving" Resend sengaja tidak dipasang (email masuk domain tetap di hosting). Resend: "DNS verified".
  Catatan ADR54 butir 6: Resend masih akun pribadi pemilik; pindah ke akun email RT sebelum serah terima.
- Belum: API key
  di `.env` hosting (diisi pemilik), service account FCM production (`~/rt05/private/`, diisi pemilik), uji inbox nyata.

## M16.4 pasang di cPanel (berjalan) — 6 November 2026 malam

- Izin pemilik (chat 6 Nov ±20.25 WIB): zip di GitHub, installer di hosting, PHP 8.4 + SSL, cron setelah uji serah
  terima. Rilis publik GitHub ditolak pengaman otomatis → zip diunggah langsung ke hosting dalam 3 potongan.
- **SSL sudah aktif** (Let's Encrypt `rt05takeda.com` + `*.rt05takeda.com`, berlaku s/d 3 Feb 2027); AutoSSL tidak perlu.
- **PHP Selector: native 8.2 → 8.4** (8.4.27 LiteSpeed, ekstensi wajib aktif termasuk pdo_pgsql/intl/gd/zip/pcntl;
  opcache aktif). Catatan: `upload_max_filesize=2M`, `post_max_size=8M`, `memory_limit=128M`, `max_execution_time=30`
  → foto >2 MB akan ditolak; naikkan di PHP Selector → Options (belum). Mengganti versi PHP memulai ulang proses akun
  (jembatan uji dinyalakan ulang cron 20.25 WIB).
- **`disable_functions` PHP 8.4 = exec, passthru, shell_exec, system, proc_open, popen, curl_exec, curl_multi_exec,
  parse_ini_file, show_source** (web dan CLI). Serah terima jembatan 20.50:02 WIB tercatat `pengganti_gagal`; cron
  menyalakan ulang 20.51:02 (jeda 60 dtk). Perbaikan: ADR55 butir 11 (`pcntl_fork`/`pcntl_exec`, cron
  `rt05:neon-bridge run`), tes Linux baru `test_cron_run_command_becomes_the_bridge_without_exec`.
- Paket: workflow Shared release package run 42227696403 dari main `7f0a5a2` → `rt05-shared-7f0a5a2.zip` 24,2 MB, sha256
  `91fbae707f8ba608364e0ac60e0f3fca794658ee19329b38cf9ca4bada21960a` (percobaan pertama gagal: checkout butuh SHA
  penuh). Diunggah ke `~/rt05-upload/` (3 potongan ≤9 MB, salinan PC dihapus), installer sementara
  `public_html/ins-*.php` (token acak; tanpa token 404): sambung → sha256 cocok → ekstrak (`rt05/RELEASE.json` commit
  `7f0a5a2`) → `.env` API/web dibuat (APP_KEY acak di hosting, izin 0600, `MAIL_MAILER=log` sampai M16.5,
  `RT05_SEARCH_INDEXING=false` sampai M16.10, panik mati).
- Uji luar (PC rumah) 20.50 WIB: `/` 200 (0,94 dtk pertama, lalu ±0,07 dtk), `/profil` 200, `/up` 200,
  `/health/live` 200, `/sanctum/csrf-cookie` 204, `/.env` 403, `/health/ready` 503 (sandi DB belum diisi).
- 21.20 WIB: PR #111 merge (`5c94fbf`), paket `rt05-shared-5c94fbf.zip` (run 42233201817, sha256
  `52bdcb1a9f1fa0fd240808ef8d9e9d0ac81e8576981eb1b7b5c79ebe5022dfc3`) terpasang lewat installer (`.env` tidak diubah).
  Cron uji dihapus; cron production tiap menit dipasang: `rt05:neon-bridge run` (stderr ke `~/rt05-pg/bridge.err`) dan
  `rt05:shared-tick >> ~/rt05/cron.log`.
- **Temuan kritis 21.25 WIB:** `cron.log` menulis setiap tugas terjadwal "DONE" dalam 1–65 ms. Probe PHP CLI (cron
  sekali jalan, lalu dihapus): `disable_functions` sama dengan web, `proc_open=0 exec=0 pcntl_exec=1 posix_setsid=1`
  (`/opt/alt/php84/etc/php.ini`). `schedule:run` tidak bisa menjalankan command → perbaikan ADR55 butir 12
  (`SharedSchedule`, tes `test_due_shared_task_runs_inside_the_tick_process_without_scheduler` dan
  `test_failed_shared_task_is_retried_next_tick`). Setelah deploy: kosongkan penanda slot palsu di cache file
  (`rt05:shared:slot:*`/`ran:*`) supaya tugas hari ini benar-benar jalan.
- **Serah terima pcntl terbukti di hosting:** jembatan dari cron `rt05:neon-bridge run` mulai 21.43:03 WIB
  (PID 2281392); 22.08:03 WIB `serah terima umur=1500s aktif=0` (tanpa `pengganti_gagal`), pengganti PID 2342354
  `mulai` di detik yang sama, proses lama `keluar setelah serah terima`. Tanpa jeda socket dan tanpa menunggu cron.
- 22.40 WIB: PR #112 merge (`6ddd45e`), paket `rt05-shared-6ddd45e.zip` (run 42244993399, sha256
  `4108ecc11549e74fb4eab64bcad329a81224698b1ee84b51a98d80e8fb86cc34`) terpasang. Cron `rt05:shared-tick` **dinonaktifkan
  sementara** (dihapus dari crontab) sampai `DB_PASSWORD` diisi, agar 7 tugas terjadwal tidak gagal tiap menit dan
  membangunkan Neon; cron `rt05:neon-bridge run` tetap aktif. Setelah sandi diisi: pasang lagi cron shared-tick,
  `cache:clear` sekali (penanda slot dari "DONE" palsu), lalu finalize lewat cron sekali jalan.
- **7 Nov 11.10–11.25 WIB — database production tersambung.** Jembatan bertahan semalaman (serah terima pcntl tiap
  25 menit tanpa restart cron). Setelah pemilik mengisi `DB_PASSWORD`: `password authentication failed for user
  'rt05_app'` di `laravel.log` (5,5 MB semalam). Sidik jari sha256 sandi di `.env` = berkas PC (sama); login langsung
  dari PC berhasil. **Akar: `RT05_NEON_HOST` tanpa segmen `.c-4.`** (`ep-…-pooler.ap-southeast-1.aws.neon.tech`):
  lewat jembatan di PC host itu ditolak, host `ep-…-pooler.c-4.ap-southeast-1.aws.neon.tech` lulus. `.env` hosting
  diperbaiki lewat skrip sementara (tanpa membaca isinya), jembatan lama dihentikan (`posix_kill`), cron menyalakan yang
  baru 11.19 WIB → **`/health/ready` = ready, database ok**. Installer + `api.env.example` diperbaiki (host persis dari
  konsol).
- Cron `rt05:shared-tick` dipasang lagi; cron sekali jalan (lalu dihapus): `cache:clear`, `config:cache`,
  `route:cache`, `view:cache` API + web, `rt05:db-smoke --connection=pgsql` di production: `rt05_app`, `sslmode
  disable` (TLS di jembatan), tulis+baca ok, 0 baris tersisa, **DDL denied**. Tick 11.20 WIB menjalankan
  tagihan-generate, pengingat-agenda, token-rotate, rekonsiliasi-keuangan, anonimkan-arsip, bersihkan-ekspor **exit=0**
  (in-process, ADR55 butir 12).
- Smoke luar 11.25 WIB: `/`, `/profil`, `/aplikasi`, `/up`, `/health/live`, `/health/ready`, `/reset-password` 200,
  `/sanctum/csrf-cookie` 204, `/api/v1/public/contacts` 200 (dari DB production), `/.env` 403. **`/artikel` 500**:
  `Undefined array key 0` di `artikel.blade.php` karena tabel konten production kosong (`rt05:konten-impor` belum;
  API.md: wajib setelah migrasi di tiap environment). Menjalankan impor lewat cron ditolak pengaman → izin pemilik.
- **7 Nov 11.40–11.55 WIB — beres-beres (izin pemilik "beresin yang belom beres").** `rt05:konten-impor` di
  production lewat cron sekali jalan: **13 konten baru**, lalu `config:cache` API/web + `cache:clear` web →
  `/artikel` 200 (5 artikel), `/dokumentasi`, `/fasilitas`, `/kontak`, `/pengurus`, `/artikel/cara-mencuci-tangan` 200.
  `sitemap.xml` 404 dan `robots.txt` `Disallow: /` disengaja (`RT05_SEARCH_INDEXING=false` sampai M16.10).
  Log: `LOG_STACK=daily`, `LOG_DAILY_DAYS=14` di `.env` API/web; `laravel.log` lama (API 5,6 MB) dihapus. Dihapus:
  `~/neon-ws-bridge.php`, `~/rt05-pg/canary.log`, `cli-probe.txt`, semua skrip sementara `public_html/*-<hex>.php`
  (installer, status, perawatan). `public_html` kini: `.well-known`, `auth-assets`, `build`, `cgi-bin`, `images`,
  `.htaccess`, `error_log` (403 dari hosting), `favicon.ico`, `index.php`, `index-api.php`. PHP Selector Options:
  `upload_max_filesize` 2M → **8M**, `post_max_size` 8M → **16M** (aplikasi tetap membatasi foto 4 MB);
  `disable_functions` sengaja tidak diubah. Setelah itu `/health/ready` tetap ready. Cron aktif: `rt05:neon-bridge run`
  dan `rt05:shared-tick` (tiap menit).
- **Status M16.4: lulus** untuk web + API + database + cron di `https://rt05takeda.com` (commit `6ddd45e`). Sisa M16:
  M16.5 email Resend (domain + SPF/DKIM, `MAIL_MAILER` masih `log`) dan uji FCM tanpa `curl_exec`; M16.6 admin pertama;
  M16.7 APK prod + uji HP nyata (Imunify); M16.8 data asli; M16.9 backup; M16.10 SEO + beta.

## ADR55 butir 10: jembatan serah terima sebelum batas umur 30 menit — 6 November 2026 malam

- Keputusan pemilik (chat 6 Nov): restart rapi sebelum 30 menit. `rest-api/bin/neon-ws-bridge.php`: di umur
  `RT05_BRIDGE_MAX_AGE` (default 1500 dtk) jembatan menutup listener + socket, melepas `bridge.lock`, menyalakan
  pengganti (`nohup bash` tutup fd > 2, `setsid`, `PHP_BINARY`), mencatat `serah terima umur=…s aktif=N`, melayani koneksi
  yang sedang berjalan ≤60 dtk, lalu `keluar setelah serah terima`. `stream_select` memakai sisa umur sebagai batas
  waktu. `NeonBridge` meneruskan `rt05.neon_bridge.max_age_seconds` (env `RT05_BRIDGE_MAX_AGE`).
- Tes baru `test_bridge_hands_over_to_successor_before_max_age_without_gap` (Linux; batas umur 3 dtk): pengganti
  mengambil alih, proses lama keluar sendiri, log serah terima tercatat. Di PC Windows tes Linux dilewati; pint + 6 tes
  lain lulus. Bukti Linux = CI PR ini. Uji di hosting setelah M16.4 (cron `rt05:shared-tick`).

## M16.3 paket rilis shared + batas umur proses 30 menit — 6 November 2026 malam

- **Jembatan dari cron juga mati di umur ±31 menit**: PID 1896846 mulai 19.02:01 WIB (cron), cron menyalakan pengganti
  PID 1970795 pukul 19.33:02. Ringkasan tiga uji: web 22–36 mnt, web 28,5–30,5 mnt, cron ≤31 mnt; induk lsphp
  1780220 juga hilang di umur ±30 mnt; kenari `sleep` ikut mati. **Koreksi kesimpulan ADR55 butir 9:** yang cocok adalah
  **batas umur ±30 menit untuk setiap proses akun** (dari web maupun cron), bukan daur ulang lsphp. Cron uji tetap jalan
  untuk memastikan periodenya (dugaan berikut ±20.03 WIB). Keputusan arsitektur (ADR55 butir 6) ada di pemilik; usulan
  agent: jembatan berhenti sendiri dengan rapi sebelum 30 menit dan langsung menyalakan pengganti, sehingga koneksi aktif
  tidak terputus paksa.
- **M16.3 paket rilis (kode):** `infra/shared/build-release.sh`, `infra/shared/release-zip.php` (pack + check),
  `infra/shared/release/{index.php,index-api.php,.htaccess}`, workflow `.github/workflows/shared-release.yml`
  (manual + PR yang menyentuh berkas paket). Rincian isi dan hasil uji lokal di SHARED_HOSTING "Paket rilis".
- Uji lokal: build 10 menit di PC (composer + npm di Windows), zip 24 MB lulus `check`, uji rute lewat `php -S` lulus
  (lihat SHARED_HOSTING). Folder uji + zip lokal dihapus (production dibangun di CI).

## M16.2 Neon production dimigrasi — 6 November 2026 19.24 WIB

- Project `rt05-takeda-production` (`jolly-voice-55175426`), branch `production`, endpoint `ep-snowy-union-b33dixmf`.
  Pengaman agent menolak agent membuat role Neon production, jadi **pemilik** membuat role `rt05_owner` (migrator,
  anggota `neon_superuser` seperti staging) dan database `rt05_takeda` (owner `rt05_owner`) di konsol Neon.
- Pemilik menjalankan `~/.rt05/m16-migrasi-prod.sh` (di luar Git) dari PC: connection string `rt05_owner` dibaca dari
  clipboard (tidak ditampilkan, clipboard dikosongkan), role runtime `rt05_app` dibuat lewat SQL
  (`NOSUPERUSER NOCREATEDB NOCREATEROLE`, sandi acak 48 hex hanya di `~/.rt05/prod/rt05_app.pw` milik pemilik untuk env
  hosting M16.4), lalu `migrate --database=pgsql_migrations --force`, `rt05:db-grant-runtime-role rt05_app`, dan
  `rt05:db-smoke` kedua koneksi. TLS `verify-full` dengan CA bundle Git (`~/.rt05/prod/ca-bundle.crt`; path berspasi
  `C:/Program Files/...` ditolak libpq).
- Kode: snapshot `main` 8a5cfeb + PR #108 (tidak ada perubahan `rest-api/` sejak staging `33a25f8`).
- Hasil: semua migrasi DONE; smoke runtime `rt05_app` pooled: `verify-full`, tulis+baca dalam transaksi ok, 0 baris
  tersisa, **DDL denied**; smoke migrator direct ok. Verifikasi SQL (Neon MCP, baca saja): **37 migrasi** (terakhir
  `2026_10_31_000100_m18_metode_pemutihan`) dan **56 tabel**, sama dengan staging `pratinjau-data-asli-2`; `rt05_app`
  bukan superuser, tanpa CREATEROLE/CREATEDB, tanpa keanggotaan role, tanpa CREATE di schema `public`.
- Insiden kecil: tempelan pertama connection string masuk ke prompt PowerShell (bukan skrip), sehingga sandi
  `rt05_owner` tampil di terminal dan terbaca agent. Baris riwayat PSReadLine dihapus; pemilik diminta **Reset
  password** `rt05_owner` di Neon. Skrip diubah membaca clipboard.
- Belum: data asli (M16.8); role uji `rt05_cek_hosting` masih ada (kedaluwarsa 9 Nov; DROP menunggu konfirmasi pemilik).

## M16.1c jembatan Neon di Laravel + uji IP rumah + ketahanan — 6 November 2026 malam

- **IP rumah lolos Imunify360** (6 Nov 18.05 WIB, WARP `Disconnected`, IP MyRepublic `158.140.180.88`): `curl` biasa,
  `Accept: application/json`, dan User-Agent `Dart/3.5 (dart:io)` ke `https://rt05takeda.com/` → HTTP 200 tanpa
  tantangan; path tak ada → 404 biasa. Jadi yang ditantang memang IP VPN/WARP, bukan semua klien non-browser. Catatan:
  `public_html` masih menampilkan autoindex ("Index of /") — tutup dengan `Options -Indexes` saat M16.4.
- **Jembatan uji pertama mati tanpa log.** PID 1683954 (mulai 17.33 WIB) masih hidup 17.55, tetapi saat dicek 18.09 WIB
  sudah tidak ada; `bridge.log` hanya baris `mulai`, socket basi tertinggal, tidak ada proses akun lain, crontab kosong,
  `ulimit` waktu CPU unlimited / maks proses 1400. Umur 22–36 menit. Penyebab belum diketahui (dugaan: pembunuh proses
  latar hosting; bukan galat PHP yang tercatat karena stderr waktu itu ke /dev/null).
- Uji ulang 18.11 WIB lewat skrip sementara `public_html/dg-*.php` (sudah dihapus): jembatan PID 1780931 di bawah bash
  pembungkus yang mencatat stderr ke `~/rt05-pg/bridge.err` dan `keluar kode=…` ke `bridge.log`, plus proses kenari
  `setsid -w sleep 864000` (log `~/rt05-pg/canary.log`) untuk membedakan "semua proses lama dibunuh" vs "hanya PHP".
  Status dibaca dengan `public_html/st-*.php` (read-only; hapus setelah uji). Hasil berkala dicatat di bawah.
  - 18.26 WIB: hidup, umur 859 dtk, RSS 32,8 MB. 18.32 WIB: hidup, umur 1245 dtk.
  - **18.42 WIB: mati lagi** (hidup 18.36 umur 1466 dtk; mati antara 18.40 dan 18.42 → umur ±28–30 menit). Jembatan,
    bash pembungkusnya (tidak sempat menulis `keluar kode`), dan kenari `sleep` + bash-nya **hilang bersamaan**;
    `bridge.err` kosong. Pada saat yang sama induk **lsphp akun berganti** (lsphp baru mulai 18.42:24; lsphp lama
    1780220 adalah induk saat jembatan dinyalakan). cgroup proses: `memory:/lve1602`, `devices:/system.slice/lshttpd.service`.
  - **Kesimpulan sementara:** hosting membunuh seluruh proses yang lahir dari pohon lsphp saat induk lsphp akun didaur
    ulang (idle/umur ±30 menit), bukan karena PHP crash atau batas memori. `setsid` tidak cukup karena proses tetap di
    cgroup LiteSpeed. Uji pertama cocok: tidak ada request web setelah 17.55 → lsphp idle dan ditutup.
  - Dampak pada desain: penyalaan dari request web (lahir di bawah lsphp) hanya cadangan; jalur utama harus **cron**
    (`rt05:shared-tick` tiap menit, proses lahir dari crond, di luar pohon lsphp). Belum terbukti: apakah proses yang
    dinyalakan cron bertahan lebih lama. Uji butuh cron di hosting production → **menunggu izin eksplisit pemilik**.
    Tanpa itu pun watchdog tiap menit membatasi gangguan ±1 menit per kematian; request yang sedang berjalan saat
    pembunuhan gagal sekali.
  - **Uji cron dimulai 19.02 WIB** (izin pemilik 6 Nov): cron cPanel tiap menit (linekey 3865576208) menjalankan
    `~/neon-ws-bridge.php` langsung dengan env jembatan (`RT05_NEON_HOST` endpoint production pooled, socket/lock/log di
    `~/rt05-pg/`, stderr ke `bridge.err`); flock membuat tick saat jembatan hidup langsung keluar, jadi setiap baris
    `mulai` baru = jembatan sempat mati. Jembatan pertama dari cron: PID 1896846 mulai 19.02:01 WIB. **Cron uji ini
    dihapus/diganti `rt05:shared-tick` saat M16.4**; skrip status `public_html/st-*.php` dihapus setelah uji.
- **Integrasi Laravel (branch `codex/m16-jembatan-neon`):**
  - `infra/shared/neon-ws-bridge.php` → `rest-api/bin/neon-ws-bridge.php` (ikut paket rilis API); PID ditulis ke
    `bridge.lock` yang tetap di-flock selama hidup.
  - `App\Support\Database\NeonBridge`: hidup = ada pemegang flock **dan** socket ada (tidak membuka koneksi ke Neon,
    jadi watchdog tidak membangunkan compute); penyalaan `env … nohup bash -c 'tutup fd>2; exec setsid php bin/…'`;
    folder 0700; tunggu socket ≤3 dtk (`RT05_BRIDGE_START_WAIT_MS`).
  - `BridgedPostgresConnector` di binding `db.connector.pgsql`: menyalakan jembatan sebelum koneksi pertama, hanya bila
    host koneksi = folder jembatan. VPS/CI/migrasi dari PC tidak berubah.
  - `rt05:shared-tick` memanggil `ensureRunning()` di awal (watchdog tiap menit). Operator:
    `php artisan rt05:neon-bridge status|start|stop`.
  - `TlsPolicy`: `sslmode=disable` diterima hanya untuk folder jembatan + `RT05_NEON_HOST` `*.neon.tech` + skrip ada;
    koneksi TCP tetap wajib verify-full.
  - Env baru (`config/rt05.php` `neon_bridge`, contoh di `infra/shared/api.env.example`): `RT05_NEON_BRIDGE`,
    `RT05_NEON_HOST`, `RT05_BRIDGE_DIR`, `RT05_BRIDGE_PHP` (hosting: `/opt/alt/php84/usr/bin/php`), `RT05_BRIDGE_SCRIPT`,
    `RT05_BRIDGE_CAFILE`, `RT05_BRIDGE_MAX`, `RT05_BRIDGE_START_WAIT_MS`.
  - Tes `tests/Unit/NeonBridgeTest.php` (7): bawaan mati; hanya melayani folder jembatan; hidup butuh kunci + socket;
    TlsPolicy; konektor memanggil jembatan sebelum PDO dan tidak untuk TCP; status command; **penyalaan jembatan asli,
    tidak dobel, stop lalu nyala lagi** (Linux saja — dilewati di Windows, jalan di CI).
  - Bukti lokal (PC, PHP 8.4.13, Postgres 17 sementara 54329): `php artisan test` **459 lulus, 1 dilewati** (tes Linux
    di atas), 4815 asersi; `pint --test` lulus. Docs: ADR55 butir 4/8, SHARED_HOSTING preflight #3 + bagian jembatan.
- Belum: CI branch, deploy ke hosting (M16.3/M16.4), uji jembatan dari Laravel di hosting sungguhan.

## M16.1b jalur Neon lewat WebSocket 443 + temuan Imunify360 — 6 November 2026

- **Tiket T744194 dijawab Biznet: ditolak** (email support 6 Nov 10.23 WIB, dibaca agent di Gmail akun RT): NEO Web
  Hosting adalah shared hosting; membuka port hanya lewat NEO Dedicated Hosting atau VPS NEO Lite (unmanaged). Tiket
  ditutup Biznet 13.47 WIB karena tidak ada balasan. Total pembayaran hosting 5 Nov: Rp442.890 (invoice 737106, Paid).
- Uji dari PC (user palsu, tanpa kredensial): Neon port 443 **bukan** PostgreSQL biasa (SSLRequest: "invalid response to
  SSL negotiation"; TLS langsung ALPN `postgresql`: alert "no application protocol"). Tetapi **`wss://<endpoint>/v2`
  (WebSocket, port 443) menerima protokol PostgreSQL penuh** — balasan `R` auth 3 lalu `28P01 password authentication
  failed`. Ini jalur driver serverless resmi Neon.
- Opsi yang ditimbang dan keputusan pemilik (chat 6 Nov):
  - relay TCP 3306 di VPS Biznet pribadi pemilik ke Neon 5432: **ditolak** — production bergantung pada VPS pribadi yang
    bisa berhenti langganan;
  - API production di VPS (ADR54 butir 5): **ditolak** — alasan sama; VPS staging juga sesak (2 GB RAM, 1 CPU, load ±4);
  - VM gratis Oracle Cloud untuk relay: **ditolak** pemilik;
  - pindah ke MySQL di hosting: **ditolak** pemilik (tidak mau pindah database). Estimasi agent: ±21 berkas
    `DB::statement`, 19 berkas CHECK constraint, `jsonb`, `gen_random_uuid`, advisory lock — kerja berhari-hari + uji
    ulang keuangan;
  - Neon HTTP API langsung dari Laravel: tidak cocok (transaksi interaktif + `lockForUpdate` di domain keuangan);
  - **dipilih untuk diuji: jembatan PHP di hosting** `infra/shared/neon-ws-bridge.php` (ADR55, diusulkan).
- Uji jembatan di PC (`tcp://127.0.0.1`, role uji `rt05_cek_hosting` di Neon production, sandi baru hanya di memori
  proses/browser, berlaku sampai 9 Nov 00.00 WIB): kueri, transaksi, prepared statement, hasil 96 KB lulus.
- Uji di hosting lewat Chrome (skrip sementara `public_html/cek3-*.php`, jembatan di home, socket
  `~/rt05-pg/.s.PGSQL.5432`, folder 0700):
  - lingkungan: `disable_functions` kosong; `exec`/`proc_open`/`pcntl_fork` ada; PHP CLI `/opt/alt/php84/usr/bin/php`
    (web masih 8.2.35 LiteSpeed); unix socket bisa; `ulimit` waktu CPU unlimited, maks proses 1400;
  - PDO `pgsql:host=~/rt05-pg;sslmode=disable` lewat jembatan: **LULUS** — connect 104–123 ms, kueri+transaksi ±150 ms,
    `select 1` ±48 ms per round trip, hasil 96 KB utuh; 6 request paralel: 3 OK, 3 ditolak Neon "too many connections
    for role" (batas koneksi role uji, bukan jembatan);
  - jembatan bisa dinyalakan **dari request PHP web tanpa cron** (`nohup bash -c` + `setsid`) asal fd warisan lsphp (>2)
    ditutup dulu — tanpa itu respons HTTP tertahan sampai proses anak mati (terjadi pada percobaan pertama);
  - RSS proses ±33–41 MB.
- **Cron uji tidak dipasang:** pemasangan cron di hosting production ditolak pengaman otomatis agent; cron dipasang saat
  M16.4 dengan izin eksplisit (watchdog jembatan ikut `rt05:shared-tick` tiap menit).
- Penutupan sesi 6 Nov ±18.00 WIB: jembatan uji masih hidup 22 menit setelah mulai (RSS 40,8 MB stabil); skrip status
  sementara dihapus lagi dari `public_html`; `check-repo.mjs` pada snapshot main 128acc1 OK (1127 berkas). Helper
  `infra/shared/neon-ws-bridge-status.php` ditambahkan untuk cek berikutnya. Urutan lanjut: HANDOFF "LANJUTKAN DARI SINI".
- **Imunify360 bot-protection (openresty di depan hosting) — koreksi: bukan blokir total.** Dari PC agent, semua klien
  non-browser (curl, User-Agent Dart, Googlebot) mendapat halaman tantangan "One moment, please..." (HTTP 200 HTML) dan
  `Accept: application/json` mendapat 403 `Access denied by Imunify360 bot-protection. IPs used for automation should
  be whitelisted`. Tetapi dari IP VPS Biznet staging, curl dan User-Agent Dart (Accept `*/*` maupun JSON) **lolos tanpa
  tantangan** (404 biasa, aplikasi belum dipasang). IP publik PC agent `104.28.x.x` adalah rentang egress Cloudflare
  WARP/VPN, jadi yang ditandai adalah reputasi IP, bukan semua aplikasi. Keputusan pemilik 6 Nov: **tiket Imunify tidak
  dikirim** (hindari tiket yang akan ditolak). Risiko sisa: HP warga yang memakai VPN/WARP atau IP CGNAT bereputasi buruk
  bisa ditolak API; buktikan di HP nyata dengan data seluler dan Wi-Fi rumah saat M16.7, dan APK sebaiknya menampilkan
  pesan jelas bila respons bukan JSON. Panel Imunify360 akun pengguna hanya berisi pemindai malware.
- Status setelah uji: skrip `cek3-*.php` **dihapus** dari `public_html` (isi tinggal `.well-known`, `cgi-bin`). Proses
  jembatan uji **sengaja dibiarkan hidup** sejak 6 Nov 17.33 WIB untuk uji ketahanan (5 menit pertama: hidup, RSS stabil
  ±41 MB); berkasnya `~/neon-ws-bridge.php` dan `~/rt05-pg/` (socket, `bridge.lock`, `bridge.log`). Sesi berikut: cek
  apakah PID masih hidup (unggah skrip status sementara), lalu matikan dan hapus bila uji selesai. Role uji kedaluwarsa
  9 Nov 00.00 WIB.

## M16.1 cek hosting: port 5432 keluar diblokir — 6 November 2026

- Nameserver registrar `rt05takeda.com` diganti agent atas izin pemilik dari `satu/dua.neodns.id` (zona kosong) ke
  `ns1/ns2.neohosting.id` (zona cPanel) pada 5 Nov ~20.26 WIB. Registry `.com`, Google, Cloudflare, Quad9, dan OpenDNS
  menjawab A `103.58.102.39`. SSL masih self-signed (AutoSSL belum dijalankan).
- `cek-hosting.php` + `rt05-cek.ini` (role Neon uji `rt05_cek_hosting`, CONNECT saja, berlaku sampai 8 Nov) dibuka lewat
  Chrome karena hosting memasang tantangan anti-bot untuk curl. Bukti: `docs/evidence/m16/cek-hosting-20261106.txt`.
- LULUS: `pdo_pgsql`, GD JPEG/PNG/WebP, intl, mbstring, fileinfo, openssl, curl, zip, bcmath, `finish_request`
  (LiteSpeed), home di luar `public_html` dapat ditulis, HTTPS keluar FCM 443 dan Resend API 443, SMTP Resend 587,
  CA bundle `/etc/pki/tls/certs/ca-bundle.crt`.
- GAGAL: **TCP keluar ke port 5432 ditolak firewall hosting** (errno 111 dalam 1–2 ms, juga ke portquiz.net:5432; IPv6
  memberi errno 101). Port 443 dan 3306 keluar terbuka; 6543 dan 8080 ditolak. Akibatnya PDO ke Neon gagal (kode 7).
  PHP default 8.2.35, perlu dipilih 8.3/8.4 di PHP Selector. SMTPS 465 ditolak (587 cukup). cPanel tidak menyediakan
  PostgreSQL lokal (UAPI Postgresql: "This server does not support this functionality").
- Pembersihan: kedua skrip cek dan `rt05-cek.ini` dihapus dari hosting (`public_html` hanya `cgi-bin`), salinan lokal
  dihapus. Role `rt05_cek_hosting` belum di-DROP; kedaluwarsa sendiri 8 Nov dan bisa dipakai uji ulang setelah ganti sandi.
- Sesuai ADR54 butir 5, M16.2 dan seterusnya **berhenti** sampai pemilik memilih: (a) tiket ke Biznet minta membuka
  TCP keluar 5432 (lalu uji ulang M16.1), atau (b) API production di VPS, website tetap di hosting.
- Pemilik memilih (a). Agent membuat tiket portal Biznet **T744194** (6 Nov 09.52 WIB, NEO Web Hosting Personal,
  severity Medium) dari akun RT: minta TCP keluar 5432 dibuka per port, plus opsi lain bila tidak bisa. Status: Open.

## M16 production dimulai: hosting dan domain — 5 November 2026

- Hosting dibeli pemilik: Biznet NEO Web Hosting Personal Large + `rt05takeda.com`, status **Active** (dibaca agent dari
  portal Biznet lewat Claude in Chrome, profil "Takeda"), 5 Nov 2026 – 5 Nov 2027, perpanjangan Rp612.000/thn. Belum ada
  berkas atau konfigurasi di hosting; cPanel belum dibuka agent.
- Keputusan ADR54: domain production `rt05takeda.com` (K1), Neon production sementara di akun pribadi pemilik, staging
  tetap di VPS Biznet, empat tahap rilis. Pecahan langkah M16.1–M16.10 di M16_PLAN bagian 8.
- Belum terbukti: koneksi hosting → Neon 5432 (M16.1), Neon project production, paket rilis shared (skrip build belum
  ada di repo), Resend untuk domain baru. Blocker data: saldo kas resmi + tanggal dari bendahara (M16.8).
- Perubahan hanya dokumentasi: `docs/DECISIONS.md` (ADR54), `docs/M16_PLAN.md` (K1 + bagian 8), `docs/HANDOFF.md`,
  `docs/DEPLOYMENT.md` (target domain), `docs/PROGRESS.md`.

## Staging Biznet dan impor pratinjau dengan pemutihan — 3 November 2026

Koreksi: deploy `33a25f8` dan `/unduh` APK 1028 tanggal 2 Nov terpasang di VPS Hostinger lama, bukan di Biznet yang
dilayani DNS sejak 1 Nov. Staging Biznet saat itu masih `b324a18`, APK 1027, branch `pratinjau-data-asli` lama.
- Env staging Biznet diarahkan ke branch `pratinjau-data-asli-2` (`ep-proud-hill-b3jn0edf`), cadangan
  `.env.staging.bak-20261103-pratinjau1` (mode 600). Skrip deploy sha256 `aa50ca1a…` sama dengan `33a25f8`.
- Deploy pertama GAGAL di migrasi (`Network is unreachable` ke alamat IPv6 Neon saja, load ~20, 1 vCPU). Cek ulang:
  DNS di jaringan `rt05-staging_default` mengembalikan IPv4. Deploy kedua lulus: health ready, heartbeat worker/scheduler,
  semua service image `33a25f8` dengan endpoint `ep-proud-hill`. Dari luar: `/health/ready` 200, `/api/v1/dues/my` 401.
- APK 1028 dari artefak run 28 (sha256 cocok `13dd655b…`/`add209a9…`) + `versi.json` build 1028 terpasang di volume
  `rt05-staging_apk-downloads`; unduhan publik arm64 sha cocok.
- Impor dari PC (Excel tetap di PC; kredensial DB hanya di memori proses; `DB_SSLMODE=verify-full` dengan CA bundle):
  cek lalu terapkan sidik jari `48ea004a…`. 187 rumah (186 baru), 8 tarif khusus, 1.717 tagihan, 1.337 bulan lunas
  buku lama (Rp98.065.000), 380 bulan diputihkan (Rp28.235.000), tunggakan di HP Rp0, sel transfer 0 (Excel tanpa warna).
  `rt05:rekonsiliasi-keuangan`: 0 masalah, saldo Rp2.180.000 (kas data uji staging, saldo resmi belum diisi).
  Neon: `keringanan_iuran` pemutihan 380.
- Belum: uji APK 1028 di HP; tagihan Oktober–November rumah hasil impor belum ada (impor sampai September).

## Main, staging, dan APK 1028 — 2 November 2026

Pemilik: langsung ke `main`; database tetap staging sampai M16 ditutup.
- `main` fast-forward `5f1c223` → `00d9196` (ganti akun PR #107, temuan emulator, ADR53) → `33a25f8`.
- CI main `00d9196`: API 6 gagal karena tes memakai bulan tetap sementara jam CI sudah November (M11 riwayat 12 bulan,
  M12 arsip rumah, 4 tes M18 konkurensi). Diperbaiki di `33a25f8` (waktu dipasang sebelum pendaftaran; mulai_tagih
  Oktober untuk proses paralel). Lokal penuh 453/453, Pint lulus; CI `33a25f8` API/Infra/Repository hijau.
- Staging immutable `33a25f8`: migrasi `2026_10_31_000100_m18_metode_pemutihan` DONE, semua container healthy,
  `/health/ready` database ok, `/api/v1/dues/my` tanpa token 401.
- Branch Neon `pratinjau-data-asli-2` dibuat dari staging; env staging diarahkan ke situ. Impor ulang `--putihkan`
  **belum** (kredensial DB staging tidak boleh disalin agent ke PC; menunggu pemilik menjalankan skrip lokal).
- APK 1028 (run 28, `33a25f8`): sha256 arm64 `13dd655b…`, armeabi-v7a `add209a9…`, sertifikat `DB:A8:BC:3F…`.
  Tersaji `/unduh` (baca ulang sha cocok) dan Drive ID tetap `1G3YAstTNabAD_Eo44QinoRdM9ZYfiixr`. Belum diuji di HP.

## Keuangan asli sampai September 2026: pemutihan, bayar sesuai kemampuan, tunai/transfer — 31 Oktober 2026

Branch `codex/m18-pemutihan-metode` (di atas `codex/m19-temuan-emulator`). Keputusan pemilik ADR53.
- Server: migrasi `2026_10_31_000100_m18_metode_pemutihan` (kolom `metode`, `keringanan_iuran.jenis`, view saldo +3 kolom
  di akhir). `perlakuan_kurang=sukarela`, `metode` di catat/koreksi; persetujuan bukti transfer = transfer. Label
  "Diputihkan"/"Lunas". Impor `--putihkan` dan pembacaan warna sel transfer (XML styles, OpenSpout tidak membaca gaya).
- **Bug ditemukan & diperbaiki:** pendaftaran akun utama menolak semua alamat yang rumahnya sudah ada. Setelah impor 187
  rumah, tidak ada warga yang bisa mendaftar. Sekarang rumah belum berpenghuni ditempati pendaftar pertama (ADR53 butir 4).
- HP: form catat uang bawaan "Lunas, bayar sesuai kemampuan", pilihan Tunai/Transfer; tab Iuran warga per tahun
  (`dues_year.dart`: 12 bulan, tanda TF, "Diputihkan").
- Cek impor Excel asli di PC (tanpa tulis, `--sampai=2026-09 --putihkan`): 187 rumah, 1.717 tagihan, 1.337 bulan lunas
  buku lama (Rp98.065.000), 380 bulan diputihkan (Rp28.235.000), tunggakan tampil di HP Rp0, sel transfer 0.
- Tes: backend `phpunit` penuh 453/453 (tes M06 lama "rumah tanpa keluarga ditolak" diganti perilaku ADR53), Pint
  lulus; Flutter 370/370, analyze/format bersih. Belum: deploy staging, impor ulang pratinjau, uji HP.

## Temuan uji emulator APK 1027 — 31 Oktober 2026

Branch `codex/m19-temuan-emulator` (di atas PR #107). Dari 4 temuan uji emulator 30 Okt:
- Detail darurat yang masih menyala dimuat ulang tiap 15 detik selama halaman terbuka (berhenti setelah status berubah,
  tidak mengganggu formulir pengurus yang sedang dikirim).
- Kalimat status pengiriman pemberitahuan hanya untuk pelapor dan pengurus: `GET /emergencies/{id}` menambah
  `milik_saya` (OpenAPI diperbarui). Penerima alarm tidak lagi melihat "Layanan notifikasi menerima pengiriman".
- Menu Tombol Panik warga menampilkan "Penyalahgunaan tercatat di akun Anda: N dari 3" (cocok dengan teks notifikasi).
- `setState` yang mengembalikan Future di detail/alarm darurat (assert debug) diganti blok.
- **Ditunda:** teks Kebijakan Privasi Tombol Panik ("memilih jenis darurat, lalu mengonfirmasi"). Mengubahnya berarti
  versi privasi baru: semua akun setuju ulang dan alarm (`privasi_versi === PANIC_VERSION`) terhenti sampai setuju.
  Dikerjakan bersama pembukaan production (semua akun production setuju dari awal).
- Pint website: `tests/Feature/PublicWebsiteTest.php` dan `SiteContentApiTest.php` (komentar Natanael 30 Okt langsung
  di `main`) dirapikan sehingga cek website hijau lagi.
- Tes: Flutter 366/366, analyze/format bersih; backend M19 22/22, Pint lulus.

## Ganti akun di HP (dua rumah) — 31 Oktober 2026

Branch `feature/mobile-switch-account` (Natanael, 30 Okt 13.27 WIB, fondasi). Dilanjutkan di branch yang sama.
Pemilik memilih cara ini untuk dua rumah (31 Okt malam); digabung ke `main` setelah audit dan CI hijau.

Satu orang dapat menyimpan lebih dari satu akun di HP (misalnya dua rumah). Iuran, keluarga, dan laporan tidak digabung.
- Akun yang sudah masuk ikut masuk daftar saat sesi dipulihkan, jadi akun kedua bisa ditambah tanpa keluar dulu.
- Pindah akun memakai token tersimpan dan baru mengganti sesi setelah `GET /auth/me` berhasil. Token mati dihapus dan akun yang sedang dipakai tetap.
- Keluar hanya melepas akun itu. Akun lain tetap di halaman masuk dan bisa dipilih tanpa mengetik sandi lagi.
- Halaman Akun, menunggu persetujuan, dan persetujuan privasi menampilkan daftar. Tambah akun menutup halaman masuk setelah berhasil.
- Tab shell dikunci dengan id akun; halaman yang menumpuk di atas shell ditutup saat akun berganti.
- Tes: `flutter test` di `mobile/` lulus (362 tes, termasuk `test/account_switch_test.dart` dan `test/family_flow_test.dart`). `node infra/scripts/check-repo.mjs` OK. Belum ada uji di HP nyata.
- **Audit Claude 31 Okt (ADR51):** (1) bug data tertukar: provider autoDispose yang langsung ditonton tab akun baru
  menyimpan data rumah sebelumnya. Diperbaiki dengan `accountApi(ref)` di 42 provider data; tes regresi gagal tanpa
  perbaikan (A-01 tetap tampil setelah pindah ke B) dan lulus sesudahnya. (2) Pindah akun yang gagal tidak lagi menaikkan
  epoch sesi aktif (logout/401 sesi yang sedang dipakai tidak terbuang). (3) Teks daftar akun menjelaskan notifikasi
  masuk ke akun yang sedang dipakai. (4) `dart format` dan lint `prefer_initializing_formals` dibereskan.
  Hasil lokal: `flutter test` **363/363**, `flutter analyze` bersih, `dart format --set-exit-if-changed` bersih.

## Pemulihan perubahan 28 Oktober (Natanael) — 29 Oktober 2026

Instruksi pemilik: rapikan semua perubahan 51 commit Natanael (28 Okt 07.10–08.31 UTC), riwayat dan kontributor tetap
ada (perbaikan lewat commit baru, tanpa rewrite/force-push).
- Net nol (diubah lalu dikembalikan sendiri): `MainActivity.kt` (±19.000 baris churn), ikon launcher, `bootstrap/providers.php`.
- Dikembalikan ke versi sebelum 28 Okt: `ResetPasswordNotification.php` (komentar keamanan dan teks email M06) beserta
  `M06PasswordResetTest`, `website/config/auth.php` (komentar AI), `website/scripts/package-frontend.ps1` (format saja),
  `app.css` (±40 rb karakter; menu HP, Area Pengurus, artikel, fasilitas), `home.blade.php`, `aplikasi.blade.php`.
- `profil.blade.php` dan `content-preview.css` = versi sebelum 28 Okt + perubahan sah Raihan (ADR47, alamat + peta,
  gaya footer). Teks Profil PR #102 tetap. Preview statis diekspor ulang dari sumber (bukan edit manual).
- Bukti lokal: Pint PASS; `npm run test:preview` PASS (24 rute × 360/390/768/1024/1440 tanpa overflow, a11y, gambar,
  hero, CMS); website `php artisan test` 40/42 (2 sisanya membaca `../rest-api` dan `../mobile` yang tidak ada di folder uji
  terpisah; dijalankan di CI).

## M19 — alarm berdering seperti panggilan (ADR50) — 29 Oktober 2026

Permintaan pemilik setelah merge PR #103: semua warga dan pengurus menerima "telepon berkelanjutan" saat Tombol Panik.
- Server: push `darurat` data-only (`alarm=1`, prioritas tinggi, TTL sisa umur alarm); pembatalan pelapor membawa
  `alarm_selesai`. Tes M19/M10/SharedRuntime diperbarui (40/40).
- Android: `EmergencyAlarm` (kanal `rt05_darurat_v2`, FLAG_INSISTENT, batas 10 menit, tag per kejadian),
  `EmergencyAlarmReceiver` (aktif walau aplikasi tertutup), `EmergencyAlarmActivity` (layar penuh di atas layar kunci,
  teks generik), izin `USE_FULL_SCREEN_INTENT`. Flutter: kartu "Izinkan alarm darurat", tanpa dering ganda di depan layar.
- Bukti lokal: backend 450/451 lalu satu-satunya gagal (`M13ContentTest`, salinan `profil.json` API tidak ikut PR #102) diperbaiki
  dan lulus 7/7; Flutter **354/354**, `flutter analyze` bersih, Pint PASS. Tes website `AirBersihLinkTest` (merah sejak CSS
  diformat ulang 28 Okt) kini menerima CSS multi-baris. Kompilasi Kotlin dibuktikan oleh build APK di CI.
- Belum: uji HP nyata (Android 13/14/15, HP terkunci, aplikasi ditutup, mode hemat baterai) oleh tim.

## M18 lanjutan — impor rekap iuran bendahara "buku lama" (ADR49) — 29 Oktober 2026

Instruksi pemilik: data Excel bendahara (rekap iuran 2024–2026 + laporan keuangan 2024) dipakai untuk M18, dikerjakan di
branch PR #103 (bersama M19R) agar merge bersama, dengan review mandiri keuangan. Rencana:
[M18_IMPOR_BUKU_LAMA.md](M18_IMPOR_BUKU_LAMA.md). Fitur inti M18 sudah passed 26 Okt; ini jalur data awal.

- DB `2026_10_30_000100_m18_impor_buku_lama`: `impor_keuangan` (satu per tahun, immutable) dan `pelunasan_buku_lama`
  (satu aktif per tagihan, batal sekali beralasan, ikut kunci/validasi invarian M18). View `rt05_tagihan_saldo` menambah
  `terbayar_buku_lama`, `buku_lama_id`; sisa ikut dikurangi. Kas tidak disentuh: uangnya masuk lewat saldo awal resmi.
- Domain `OldBook` + perintah `rt05:impor-buku-lama` (cek tanpa tulis → terapkan dengan `--sidik-jari` hasil cek).
  Baca hanya kolom alamat dan angka; NIK/KK/nama tidak disalin. Baris TOTAL Excel dipakai sebagai cek silang per bulan.
  Nominal yang bukan mayoritas mutlak tarif umum → perlu keputusan (tarif khusus/tarif umum), tidak ditebak. Penjaga:
  flag v2, pengurus aktif, impor ulang, batas melewati bulan berjalan, tarif umum berubah di tengah tahun, bentrok
  pelunasan/koreksi existing (rollback penuh), rumah di luar rekap yang akan tertagih mundur.
- Generator tagihan: `generateForHouses` + lewati rumah yang sudah punya tagihan periode itu dan muat tarif rumah per
  kelompok (catch-up dari Januari tetap 2 query per bulan bila tidak ada yang dibuat).
- API: `POST /admin/old-book-settlements/{id}/cancel`; tagihan menambah `terbayar_buku_lama`, `buku_lama_id`, label
  "Lunas (buku lama)". OpenAPI/API/ERD/BUSINESS_RULES diperbarui. Mobile pengurus: rincian "dari buku lama" dan menu
  **Batalkan catatan buku lama**.
- Review mandiri menemukan dan memperbaiki sebelum rilis: (1) penanda `versi_keuangan` di mobile tidak mencakup alamat
  baru sehingga pembatalan akan ditolak server (tes widget mengunci body); (2) batas impor di masa depan memunculkan
  tunggakan belum jatuh tempo; (3) baris TOTAL Excel terbaca sebagai rumah tidak lengkap; (4) nilai TOTAL >Rp10 juta.
- `M06PasswordResetTest` disesuaikan dengan teks email 28 Okt (subjek "Reset Kata Sandi - RT05 TAKEDA", kode tebal
  `**kode**` tetap utuh untuk disalin); Pint `ResetPasswordNotification` dirapikan sehingga CI API tidak merah lagi.
- Uji cek (tanpa tulis) pada Excel asli di PC pemilik: 187 rumah, TOTAL per bulan cocok, 1.886 tagihan, lunas buku lama
  Rp98.065.000, sisa Rp43.385.000, kelebihan Rp1.055.000, **21 rumah perlu keputusan tarif**. Hasil hanya angka/kode;
  laporan tinjauan disimpan lokal di folder Unduhan pemilik, tidak di Git.
- Bukti: Postgres 17 lokal: backend penuh **451/451 (4.741 assertion)** termasuk `M18OldBookImportTest` 13 tes; Pint PASS; `flutter analyze` bersih, `flutter test` **353/353**; `check-repo` OK (1.118 berkas).
- Belum: keputusan bendahara (tarif 21 rumah, "LUNAS DK", tidak mampu, rumah kosong), tanggal batas + saldo kas resmi,
  uji terapkan pada branch Neon salinan production, lalu terapkan di production (izin pemilik). Tutup Buku belum dikerjakan.

## M19R — revisi Tombol Panik (ADR48) — 29 Oktober 2026

Branch `cursor1530` (bukan `main`). Brief pemilik: FAB kanan bawah, halaman ketentuan bergaya privasi, geser
untuk menyalakan, jenis opsional setelah alarm, batal pelapor, toggle pengurus pindah ke Lainnya.

- ADR48 + BUSINESS_RULES/M19_PLAN/ROADMAP/API/ERD/OpenAPI.
- Backend: `jenis` nullable, `versi_ketentuan` 2026-10-29 (2026-10-27 tetap diterima), POST `/emergencies/{id}/jenis`
  dan `/cancel`, status `dibatalkan_pelapor`, judul notifikasi `DARURAT di RT 05` tanpa nama di payload push.
- Mobile: FAB di Beranda/Ringkasan, slider + sentinel, layar alarm merah, riwayat otomatis, `EmergencyAdminSettings`
  di Lainnya pengurus.
- Mockup Stitch proyek `1565323018345407688` (Beranda+FAB, ketentuan+slider, alarm menyala, riwayat) dipakai sebagai
  referensi visual. Beranda aplikasi tetap layout RT05 yang sudah diterima; Stitch tidak mengganti home.
- Belum passed: uji HP nyata (M19R-12). PHP dan Flutter tidak di PATH mesin ini, jadi tes otomatis belum dijalankan di sini.

**Audit Claude Code (29 Okt malam) sebelum merge.** Perbaikan di atas commit `7813990`:

- Notifikasi pembatalan memakai jenis `darurat`, sehingga `PushDelivery` melewatinya (alarm tidak lagi aktif) dan
  push pembatalan tidak pernah sampai ke HP. Selain itu, ref `kejadian_darurat` membunyikan sirine di HP yang sedang
  membuka aplikasi. Sekarang `sistem` tanpa ref; tes M19 memastikan jenis dan ref ini.
- FAB dan riwayat Beranda tampil walau gerbang rilis server `RT05_PANIC_ENABLED` mati. Akibatnya semua warga melihat
  FAB abu-abu, dan Beranda menampilkan galat 403 `PANIC_UNAVAILABLE`. Riwayat yang ada di atas kartu Iuran juga
  menggagalkan 6 tes alur Beranda. Sekarang keduanya hanya tampil bila `tersedia`; FAB abu-abu tetap untuk fitur yang
  dimatikan pengurus atau akun yang diblokir. Ada tes baru untuk server tanpa gerbang.
- Ringkasan pengurus kehilangan akses ke alarm aktif (`EmergencyEntry` dihapus). Riwayat darurat kini dipasang
  kembali di Ringkasan pengurus.
- Lint `TickerMode.of` deprecated dan import tak terpakai di tes diperbaiki. `brand_test` di `main` sudah merah
  sejak `app.css` diformat ulang (28 Okt, `--navy: #123e65`); tes kini menerima spasi.
- Bukti lokal: `flutter analyze` bersih; `flutter test` 352/352; `php artisan test --filter=M19` 22/22 (206 assertion)
  di Postgres 17 lokal; suite backend penuh
  436/438. Dua yang gagal ada di `M06PasswordResetTest` (subjek dan kode salin di email reset). Keduanya sudah merah di
  `main` sejak `f75a756` (28 Okt, ubah notifikasi reset), di luar M19R, dan dibiarkan untuk keputusan pemilik.

## Website: tautan Maps footer + alamat Profil (ADR47) — 29 Oktober 2026

Instruksi pemilik: klik "Taman Kedaung, Ciputat" di footer membuka Google Maps
`https://maps.app.goo.gl/jzVGMiRRp8nV5otd7`; alamat Perum Taman Kedaung, kelurahan/kecamatan/kota 15445, dan 7 gang
(Mawar 8–14 termasuk 12A/13) ditampilkan di website.

- Footer: teks Ciputat tetap (ADR38), sekarang tautan Maps (`x-tautan-maps`, `SiteContent::mapsUrl()`).
- Profil: blok "Alamat lingkungan" setelah panorama (bukan CMS `tentang`).
- Kontak: baris Lingkungan + kode pos + tautan Maps; daftar gang tidak diulang.
- CSS footer dikembalikan ke `content-preview.css` agar tautan lokasi tidak menyerupai item menu; override
  `a.footer-place` juga ditambah ke CSS hasil build preview (PHP tidak tersedia di mesin ini, `vite build` tidak dijalankan).
- Preview HTML diselaraskan dengan Blade (Vercel menyajikan `website/preview/`). Tes PHP tidak dijalankan (PHP tidak di PATH).
  `node infra/scripts/check-repo.mjs` dijalankan setelah perubahan.

## Berikutnya — 27 Oktober 2026 sore

Uji HP nyata M19 dengan APK 1025: [UJI_HP_M19.md](UJI_HP_M19.md). APK berikutnya menggabungkan revisi uji HP dengan
pembaruan dari dalam aplikasi (ADR46, branch `codex/m19-update-dalam-aplikasi`). Setelah pemilik membeli Biznet: cek koneksi
`infra/shared/cek-hosting.php` (RUNBOOK_PRODUCTION 1a), lalu M16. Ringkasan serah terima: HANDOFF bagian 0.

## Pembaruan APK dari dalam aplikasi (ADR46) — 27 Oktober 2026 malam: **kode + tes lokal; menunggu CI dan rilis bersama revisi uji HP**

Permintaan pemilik: tombol versi baru yang langsung memasang APK, seperti Claude Code/Codex. Branch
`codex/m19-update-dalam-aplikasi` (worktree terpisah; checkout utama tidak disentuh).

- Android (`MainActivity.kt`, kanal `rt05/update`): ABI HP, folder `cache/pembaruan`, izin "sumber ini"
  (`REQUEST_INSTALL_PACKAGES`), cek SHA-256 + nama paket + versionCode lebih tinggi, lalu `PackageInstaller`
  (konfirmasi Install tetap dari Android). APK yang sudah terpasang/lebih lama dihapus dari cache saat aplikasi dibuka.
- Flutter: `core/app_update_platform.dart`, `Api.downloadPublic`, `features/warga/app_about.dart` (model berkas
  `versi.json`, dialog unduh/izin/pasang/gagal, tombol **Perbarui sekarang**), pop-up sekali per aplikasi dibuka di
  `app/shell.dart` (hanya bila shell paling atas). Tanpa dukungan platform/berkas sah → tautan halaman unduh resmi.
- Tes: `test/m19_app_update_test.dart` (10 kasus: ABI 64/32-bit, SHA-256 diteruskan, izin lalu Pasang tanpa unduh
  ulang, HASH → unduh ulang, unduhan gagal, dibatalkan, berkas tidak sah diabaikan, pop-up sekali / tidak muncul bila
  terbaru). `pumpApp` menerima override tambahan.
- Perintah (dari `mobile/`): `dart format --set-exit-if-changed lib test` 103/0, `flutter analyze` bersih,
  `flutter test` **351/351**. Dari root: `node infra/scripts/check-repo.mjs` OK, `git diff --check` bersih.
- Belum terbukti: kompilasi Kotlin (CI `mobile.yml` build debug), dan alur unduh-pasang di HP nyata. Uji HP butuh dua
  build berurutan yang sama-sama memuat fitur ini (mis. 1026 dipasang manual, lalu 1027 lewat tombol). Emulator tidak
  dipakai atas permintaan pemilik. Rilis APK digabung dengan revisi uji HP M19.

## Audit M17–M19 sebelum M16 — 27 Oktober 2026 (Claude)

Diminta pemilik setelah sesi GPT menyelesaikan M17–M19. Ringkasan dan tabel lengkap:
[AUDIT_2026-10-27.md](evidence/m19/AUDIT_2026-10-27.md). Baseline `7d3187c` hijau (backend 431, Flutter 339, website 41).
Branch `codex/m19-audit-perbaikan` memperbaiki: flag M18/M19 + cron 1 menit di template/runbook production shared,
panik memakai **minimal** versi privasi (bukan sama persis), pelapor tidak menerima alarm sendiri, pembatalan penanda
penyalahgunaan append-only (migrasi `2026_10_28_000100`), jenis darurat wajib dipilih, validasi ledger sekali per
kelompok perubahan + indeks (migrasi `2026_10_28_000200`; tes skala 16.404 ms → 33 ms), tes alarm mode shared
30 penerima. Validasi: backend **435/435**, Flutter **341/341**, analyze/format/Pint/check-repo PASS.
M19 tetap in_progress: gate HP nyata belum. Tiga keputusan pemilik baru di HANDOFF bagian 6.
Lanjutan (PR #96, staging `613466b`): dashboard tanpa rumah arsip, jarak label panik. **APK 1025** dirilis Selasa 27 Okt
13.38 WIB (`/unduh`) dan 13.39 WIB (Drive, ID tetap); 1024 tidak disebar. Uji HP nyata M19 memakai 1025.

## M19 — Tombol panik — 27 Oktober 2026: **in_progress (staging terbatas; menunggu HP nyata)**

**Gate rilis 27 Oktober:** PR #92 merged menjadi `e9c5f5e`; CI source 10/10, staging immutable berhasil,
backup terenkripsi sebelum migrasi berhasil direstore (19 tabel/view cocok) dan salinan privat Drive terverifikasi.
Fitur staging aktif **restricted untuk dua akun sintetis**, bukan warga asli; rekonsiliasi tetap nol masalah.
APK signed 1022 berhasil dibangun dan upgrade emulator tanpa uninstall, tetapi **dibatalkan sebelum distribusi**:
emulator menemukan tanggal footer privasi masih 26 Oktober meski isi/kontrak sudah 27 Oktober.
Footer diperbaiki dan ditambah tes widget yang memeriksa tanggal serta payload persetujuan versi 27 Oktober.
PR #93 merged `8d356e44` setelah CI 7/7; tree identik source `873074a5`. Flutter **339/339**,
format 101/0 dan analyze bersih. Staging diperbarui ke SHA tersebut; runtime-smoke dan enam layanan PASS,
rekonsiliasi tetap **0 masalah / Rp2.180.000**. Workflow signed run `40448591468` / nomor 23 success:
**1023 (3023/2023) dirilis Selasa 27 Okt, `/unduh` 11.37.23 WIB, Drive 11.37.38 WIB (ID tetap)**.
Kedua ABI HTTPS dan unduh balik Drive byte/hash cocok artifact; sertifikat rilis tetap. Upgrade in-place,
consent tanggal benar, Home kedua peran, pin launcher, FCM foreground/background dan tap detail teruji di emulator.
Dua laporan sintetis selesai, retry satu rekaman, penalti nol, fitur restricted dipulihkan. Gejala tampilan hitam/beku
pada renderer lama dicatat; buka ulang, intent/shortcut dan notifikasi ulang lulus. Restart AVD tanpa wipe dengan
renderer software memulihkan sesi pengurus, Home dan pergantian akun normal; akar penyebab belum dipastikan.
Uji HP nyata wajib mengulang login/resume/tap serta bunyi/getar; **M19 belum passed**.
Backup pasca-migrasi direstore, **20 tabel/view cocok**,
salinan terenkripsi Drive privat terverifikasi. Bukti rilis: [RELEASE_1023.md](evidence/m19/RELEASE_1023.md).

### Riwayat implementasi lokal (sebelum rilis)

**Rilis uji diminta pemilik:** lanjut publikasi build terbaru ke unduh/Drive untuk uji HP. API GitHub dipakai tanpa
transport Git ke origin; staging hanya jalur immutable yang sudah ada, dengan penerima sintetis. Beranda pengurus
ditambah akses cepat panik, pilihan pin shortcut ke layar utama HP ditambahkan. Flutter **337/337**, analyze bersih,
format 101/0 dan build debug ulang PASS. APK bertanda tangan/deploy/distribusi belum diklaim sebelum verifikasi.
Penyempurnaan akses Home: tombol pengurus dipisahkan dari dashboard keuangan agar tetap tersedia saat dashboard
gagal; regresi baru lulus. Flutter terbaru **338/338**, analyze bersih. Source PR #92 memakai SHA identik lokal
melalui API, tanpa Git fetch/pull/push ke origin.

**Eksekusi diotorisasi pemilik:** “okee gass lgsg aja eksekusi”. Branch `codex/m19-tombol-panik` di worktree
`m17-verifikasi-1018`; tanpa fetch/pull/push/PR/deploy remote, checkout awal/MyRepublic tetap utuh.
DB/domain/API/kontrak, idempotensi/lock/trigger, pembatasan laju, penanganan/penyalahgunaan dan kendali fitur,
outbox/inbox/FCM, privasi 27 Oktober, alur mobile tiga langkah + shortcut/kanal Android telah ditulis.
Default deployment **nonaktif**, audience restricted kosong; tidak ada broadcast ke warga asli.

Regresi awal menemukan dan memperbaiki status bawaan respons baru, fungsi trigger saat migration tes ulang,
serta CHECK notifikasi yang harus mempertahankan bukti iuran M15b tanpa tagihan. Guard role segar dan cache
idempotensi ID saja mencegah catatan pengurus/identitas lama terbuka. Status provider dipisahkan dari bukti HP.
Hasil/gate akhir sesi: [LOCAL_IMPLEMENTATION.md](evidence/m19/LOCAL_IMPLEMENTATION.md).
Tes lokal final: backend **431/431, 4.518 assertions**, Flutter **335/335**, website **41/41, 549 assertions**;
analyze/Pint/format 101/0, OpenAPI dan kontrak Compose PASS. Build Android lokal dicatat di bukti.
M19 belum passed: belum staging, APK rilis, uji alarm HP nyata atau UAT. Rilis terakhir tetap APK 1021.

### Riwayat perencanaan 27 Oktober

Pemilik mengoreksi prioritas: **M17 → M18 → M19 → M16 → M20** (ADR45), tombol panik sebelum M16.
Ketentuan Claude sudah ada di ADR43 butir 8 dan ROADMAP M19. Rencana rinci baru:
[M19_PLAN.md](M19_PLAN.md), memisahkan ketentuan yang diputuskan, rancangan teknis, rincian terbuka dan matriks uji.
ROADMAP, HANDOFF, COORDINATION dan skill init diselaraskan. Sesi memakai branch lokal
`codex/m19-rencana-panik` di worktree `m17-verifikasi-1018`; checkout awal/MyRepublic tidak disentuh.
Instruksi terbaru: jangan fetch/pull/push atau mengakses remote `origin` otomatis; lanjut dari dokumentasi lokal.

Belum ada kode, migrasi, perubahan API, deploy, APK atau tes runtime M19. Alarm di HP nyata tetap gate;
angka tes M18 di bawah adalah riwayat baseline. Validasi dokumentasi: `node infra/scripts/check-repo.mjs`
**PASS (1.079 berkas)** dan `git diff --check` **PASS**. Perubahan sesi ini hanya tujuh berkas dokumentasi;
tidak ada fetch/pull/push, PR atau merge remote setelah instruksi kerja lokal.
Berikutnya inspeksi kode auth/privasi/inbox/outbox/FCM dan rincian teknis M19 sesuai plan; gate M16 tetap berlaku.

## M18 — Keuangan fleksibel — 26 Oktober 2026: **passed (staging sintetis + emulator)**

**Rilis QA 27 Okt selesai:** PR #90 merged `b6e1c4b`, CI source 9/9; staging deploy immutable SHA yang sama,
runtime-smoke PASS, v2 tetap aktif, rekonsiliasi akhir 0 masalah. APK **1021/1.0.0**, versionCode **3021/2021**,
workflow 40324263431 sukses **Senin 26 Okt 19.48.25 WIB**; Drive ID tetap diperbarui **Selasa 27 Okt 00.07.29 WIB**,
`/unduh` kedua ABI+metadata terakhir **00.12.04 WIB**. Hash artifact/HTTP/Drive cocok; sertifikat tetap sama.
Upgrade emulator 1020→1021 tanpa uninstall mempertahankan sesi/data/firstInstallTime; bukti cicilan Rp25.000
dan copy pembalikan baru benar. Satu transaksi uji dibalik, satu rumah/dua akun diarsipkan, kas kembali baseline.
Backup/restore 19 tabel/view cocok 11 detik dan encrypted offsite privat. Uji baca 20 pengguna: **895/895 expected,
0 unexpected, P95 710 ms**, gate lulus. Emulator/PG lokal berhenti.
Bukti/batas: [RELEASE_1021.md](evidence/m18/RELEASE_1021.md). Production/HP nyata/UAT mitra tetap gate M16.

**Perbaikan QA 26 Okt**, branch `codex/m18-perbaikan-qa`: QA-S1–S3 dan QA-F1–F3 diperbaiki pada kode lokal.
Backend **413/413, 4.359 assertions**, Flutter **326/326**, website **40/40, 538 assertions**; Pint/analyze/format 98/0,
OpenAPI/check-repo/diff-check PASS. Guard token/akun/epoch melindungi dokumen dan navigasi push/inbox;
consent tetap menahan layanan, pending tetap menerima push persetujuan. Recovery/login/reset memiliki budget IP
agregat dan kerja hash pembanding; cicilan memakai sisa. Tidak ada migrasi/perubahan ledger.
Bukti dan batas: [QA_FIXES.md](evidence/m18/QA_FIXES.md). Belum deploy/APK baru; staging/APK 1020 tetap versi sebelumnya.
PostgreSQL lokal dihentikan; pekerjaan MyRepublic pada checkout asli tetap utuh.

**Audit QA ulang 26 Okt (kode `1955d69`, `codex/m18-qa-audit`):** backend **406/406, 4.316 assertions**,
website **40/40, 538 assertions**, Flutter **308/308**, analyze/Pint/format/check-repo PASS; dependency runtime
tanpa advisory. Uji baca staging 20 pengguna: **899/899 expected**, 0 unexpected, **p95 656 ms**; 43 respons 404
adalah fixture admin tanpa rumah yang eksplisit diharapkan. Issue #47 masih terbuka, bukti teknis diperbarui.
**Lima bug baru direproduksi dengan tujuh PoC:** security medium budget recovery dan dokumen sesi lama,
security low hash-work akun, serta P2 nominal bukti cicilan dan push melewati consent privasi.
Tidak ditemukan high/critical atau uang hilang/ganda pada cakupan audit; manual parsial (141 file unik dibaca penuh).
Rincian: [QA_REVIEW.md](evidence/m18/QA_REVIEW.md). Implementasi belum diperbaiki;
**tangani sebelum gate production M16**. Passed staging/emulator di bawah bukan clearance production.
Audit tidak melakukan merge/deploy/rilis APK; PostgreSQL lokal dihentikan setelah uji.

**Penutupan 26 Okt:** kode implementasi main dan staging `afe4ebb` (PR #88 merged, CI 9/9 PASS), v2 aktif hanya staging;
PR #87 laporan merged `6b44763`, CI 9/9 PASS. Backend **406/406, 4.316 assertions**, Flutter **308/308**,
analyze bersih, format **96/0**, Pint PASS. Backup/restore/offsite pra-migrasi, kompatibilitas flag off, migrasi 2/2,
aktivasi seluruh service dan skenario uang HTTP staging lulus. Kas delapan penuh + dua Rp50.000 = Rp700.000;
titipan tidak menambah kas kedua, koreksi append-only, request bersamaan/idempotensi/stale preview aman,
JSON/CSV/XLSX 14 sheet cocok dan rekonsiliasi **0 masalah**. Bukti: [STAGING_ACCEPTANCE.md](evidence/m18/STAGING_ACCEPTANCE.md).
APK **1020** dari `afe4ebb` lulus workflow rilis, sertifikat sama dengan 1018 dan upgrade in-place **3018 → 3020**
tanpa uninstall mempertahankan sesi/avatar/data. Privasi 26 Okt disetujui dari teks lokal baru. Pengurus mencatat
Rp50.000 + keringanan Rp25.000 dan Rp100.000 dengan titipan Rp25.000; pemeriksaan API independen cocok, warga
melihat hasil rumah sendiri. Excel disimpan melalui Android dan dibaca ulang: 14 sheet/angka sama dengan API.
Seluruh transaksi sintetis dibalik, 14 rumah/akun uji diarsipkan; kas kembali **Rp2.180.000** dan rekonsiliasi akhir **0 masalah**.
Backup setelah v2 + restore terisolasi memeriksa **19 tabel/view**, cocok semua (12 detik), salinan terenkripsi offsite.
Emulator dan PostgreSQL lokal dihentikan; AVD/data tidak dihapus. Kedua APK dan metadata terakhir disebar di `/unduh`
**Senin 26 Okt 14.28 WIB** dan Drive **14.28 WIB**, ID file tetap. Ini satu build M18 yang disebar; 1019 dibatalkan.
Jangan rollback M17 atau menonaktifkan v2 setelah transaksi v2. Production dan UAT HP nyata belum diklaim.
Saat penutupan M18, berikutnya direncanakan M16/UAT mitra dan pindah VPS staging 2 Nov; **prioritas terbaru ADR45 mendahulukan M19**.
Catatan implementasi bertahap di bawah adalah riwayat pada tahap masing-masing.

Prasyarat M17 ditutup lewat [PR #81](https://github.com/morrispes5/RT-05-TAKEDA/pull/81), merge `0f3b251`,
CI penutupan 3/3 sukses (hygiene, Vercel, komentar preview); tes aplikasi tercatat pada bukti M17 di bawah.
Branch `codex/m18-rencana-keuangan`: [M18_PLAN.md](M18_PLAN.md) + ADR44 disetujui; PR #82 merged `f8135e6`.
Pemilik sudah memilih titipan **dipakai manual oleh pengurus**. Rencana memetakan kode/trigger/rekonsiliasi yang ada,
perubahan ledger dan API, pembalikan sumber titipan yang sudah dipakai, privasi, laporan/XLSX, migrasi dan rollback,
serta skenario uang wajib. Default bagian 9 diterima lewat persetujuan rencana.

Validasi perencanaan: sumber backend/migrasi/kontrak/Flutter dan composer dibaca langsung. Dry-run Composer pada
salinan konfigurasi sementara memilih OpenSpout **4.32.0** (1 paket baru, 0 update/removal), PHP **8.4.13** dengan
ext-dom/fileinfo/filter/libxml/xmlreader/zip tersedia. Tidak memasang dependency ke repo; ini bukan tes XLSX/M18.
`node infra/scripts/check-repo.mjs` dan `git diff --check` dijalankan untuk perubahan dokumen.
**25 Okt: pemilik menyetujui lanjut implementasi M18 dengan pengujian luas.** ADR44 menjadi diputuskan. Berikutnya PR DB/domain; belum ada deploy/APK M18.

**Checkpoint implementasi DB/domain (dilanjutkan 26 Okt):** worktree `m17-verifikasi-1018`, branch `codex/m18-db-domain` dari main `f8135e6` (PR #82 rencana disetujui/merged).
Migration ledger + `FlexibleDues` mencakup pembayaran parsial, keringanan, sumbangan/titipan manual, snapshot tarif khusus, koreksi/pembalikan, fingerprint saldo, lock transaksi, dan rekonsiliasi.
Flag v2 tetap nonaktif; belum endpoint/mobile/aktivasi staging. ERD diperbarui; kontrak HTTP belum berubah.
Pengujian awal: 14 tes M18 / 88 assertions lulus, termasuk tiga proses independen untuk retry idempoten dan fingerprint basi.
Full suite pertama menemukan kegagalan cleanup deferred trigger dan scope rollback M07, sudah diperbaiki; subset regresi 21/21 lulus.
Tes lengkap ulang: `php artisan test` **374/374, 3.913 assertions**, PostgreSQL lokal port 54329. Pint PASS.
Tambahan akhir canonical payload idempotensi dan preflight migrasi diuji ulang terarah sebelum commit.
Belum klaim M18 passed atau siap production. Kontrak HTTP belum berubah; production tidak disentuh.

**Checkpoint API 26 Okt:** PR #83 fondasi ledger merged `209e44e` setelah CI 5/5 PASS (API verification termasuk drill Redis, build, hygiene, Vercel).
Branch `codex/m18-api-keuangan` menambah preview/fingerprint, API pembayaran fleksibel, persetujuan bukti atomik,
tarif rumah/umum dan koreksinya, titipan/keringanan/penyesuaian/kas dengan pembalikan+pengganti, serta rekap sisa.
Semua mutasi keuangan v2 mensyaratkan versi client 2 dan idempotensi; flag tetap false. OpenAPI/API diperbarui.
Suite penuh sebelum proteksi tambahan pengajuan: **386/386, 4.034 assertions**; Pint PASS; OpenAPI lint tanpa warning.
Setelah proteksi nominal asli bukti/tautan pembayaran: subset **42/42, 720 assertions**. Tes skenario rapat tarif khusus dan
dua rumah keringanan/kurang bayar ditambah; suite lengkap akhir **389/389, 4.053 assertions**.
Tambahan informasi versi alur keuangan pada profil akun dan tes penolakan tautan bukti lintas rumah:
subset akhir **23/23, 590 assertions**; Pint, lint OpenAPI tanpa warning, check-repo dan diff-check PASS.
Rincian/batas bukti: [BACKEND_API.md](evidence/m18/BACKEND_API.md).
PR #84 API dibuat. Pemeriksaan alur mobile menemukan kebutuhan preview koreksi sebelum implementasi UI:
preview kini menerima referensi pembayaran/pemakaian asal dan menampilkan sisa setelah pembalikan secara query,
tanpa menulis ledger; fingerprint tetap keadaan saat ini. Subset koreksi/API/kontrak **16/16, 500 assertions** PASS.
Integrasi mobile menambah riwayat per rumah dan penggunaan titipan pada response yang sama, serta eager-loading saldo
agar rekap tidak membuat query per rumah. Snapshot ringkasan rumah dikunci selama dibaca. Tes 10 rumah membatasi query
rekap maksimal 15 dan memastikan riwayat rumah lain tidak terbuka; subset API/kontrak **17/17, 509 assertions** PASS.
Rincian penerimaan kini mencakup bulan yang seluruh sisanya dilunasi keringanan, agar koreksi berikutnya tidak kehilangan
bulan tersebut. Tes dua periode dengan pembayaran Rp50.000 + keringanan: subset API/kontrak **18/18, 515 assertions** PASS.
PR #84 API merged `ee18f55`, CI 5/5 PASS pada head `672f447`.

**Mobile pengurus 26 Okt**, branch `codex/m18-mobile-pengurus`: alur aktif mengikuti versi_keuangan dari profil server.
Form penerimaan/approval bukti/koreksi memakai preview, pilihan selisih, alasan, key tetap dan body terkunci saat hasil jaringan belum diketahui.
Layar keuangan rumah memuat tarif khusus/kembali umum, titipan manual dan riwayat, keringanan/penyesuaian serta koreksi/pembalikan;
detail penerimaan dan koreksi kas manual terhubung dari tab Keuangan. Alur M17 tetap tersedia saat flag nonaktif.
Tes Flutter awal **298/298**; tiga tes pengelolaan tambahan lulus. `flutter analyze --no-pub` bersih;
`dart format --output=none --set-exit-if-changed lib test` **91 file, 0 berubah**. Suite akhir **301/301 PASS** (konkurensi 2).
Belum bukti integrasi staging/emulator M18, belum APK. Privasi/transparansi warga dan laporan/XLSX berikutnya.

**Transparansi/privasi 26 Okt**, branch `codex/m18-transparansi-privasi`: PR #85 mobile pengurus merged `c68a7a1`, CI 7/7 PASS
termasuk build APK debug dev/staging (bukan rilis yang disebar). GET `/cash/summary` memberi allowlist agregat bulanan,
saldo awal/modal/masuk/keluar/koreksi/akhir tanpa identitas; kas warga memerlukan persetujuan teks M18.
Privasi 26 Okt aktif bersama flag v2; APK membawa teks 25/26 dan menolak versi asing. Server memvalidasi versi_teks,
bukan menerima nomor versi terbaru tanpa teks. Website/preview dan dokumen kebijakan diperbarui.
Validasi: backend **396/396, 4.136 assertions**; Flutter **306/306**; analyze bersih, format 93/0; website **40/40, 538 assertions**,
build:preview 24 rute dan Pint PASS; OpenAPI lint tanpa warning, check-repo/diff-check PASS. Flag masih false; belum deploy/APK M18.
Berikutnya laporan/CSV/XLSX satu layanan, kemudian verifikasi staging/emulator dan satu rilis M18.

**Laporan/Excel 26 Okt**, branch `codex/m18-laporan-excel`: PR #86 merged `1464239` setelah CI 10/10 PASS.
`FinanceReports`/`CashSummary` menjadi sumber JSON, CSV dan workbook; 14 sheet memakai OpenSpout **4.32.0**
(1 dependency gratis, audit tanpa advisory). CSV detail lama v2 memakai nominal efektif/sisa serta kas bertanda.
File XLSX privat, no-store, audit, dihapus setelah respons; jaring cleanup berkas UUID kedaluwarsa 24 jam.
Tes lintas tahun, koreksi/pemakaian titipan lintas bulan, rumah arsip, bulan kosong, formula injection, 14 sheet,
kesamaan total JSON/CSV/XLSX dan penghapusan berkas lulus. Gangguan cache/queue tidak membatalkan uang yang committed.
Suite backend akhir **405/405, 4.302 assertions**. Uji skala **300 rumah × 12 bulan = 3.600 tagihan** lulus;
validasi deferred lokal 14.657 ms terarah / 48.326 ms saat suite penuh, laporan tahunan **7 query**.
Ini pengukuran lokal sintetis, bukan latensi staging. Flutter akhir **307/307**, termasuk laporan/unduh XLSX dan
layar 320 skala 2; analyze bersih, format **95/0**. Pint dan audit Composer PASS.
Pemeriksaan deployment menemukan flag belum diteruskan Compose; ditambahkan ke env API bersama (worker/scheduler
mewarisi) dengan default false. Image memasang ekstensi XLSX eksplisit dan CI menulis workbook tanpa database.
Sisa gate: staging immutable + aktivasi flag terkendali, rekonsiliasi nol, emulator warga/pengurus, upgrade dan satu APK M18.
PR #87 laporan merged `6b44763`, CI 9/9 PASS. Backup staging terenkripsi dan restore drill terisolasi cocok pada
26 Okt (10 detik, 12 tabel pembanding); rekonsiliasi baseline nol. Deploy immutable `6b44763` dimulai dengan flag false.
Penelusuran integrasi menemukan ringkasan kas pengurus lama mengelompokkan pembalikan sebagai masuk/keluar baru.
Branch `codex/m18-konsistensi-kas` menyamakan agregat v2 dengan laporan/warga serta menampilkan modal dan koreksi
terpisah. Subset backend 4/4 (63 assertions), Flutter 5/5 lulus. Suite akhir **406/406, 4.316 assertions**;
Flutter **308/308**, analyze bersih, format **96/0**, Pint PASS. Deploy `6b44763` selesai, migrasi 2/2 berhasil,
heartbeat empat komponen sehat, volume dan container layanan lain terjaga. Flag masih false.
Build kandidat 1019 dibatalkan, tidak disebar; kandidat final mengikuti CI setelah perbaikan. Bukti lokal: [REPORTS.md](evidence/m18/REPORTS.md).

## M17 — Penyesuaian hasil rapat RT 24 Okt (ADR43) — 25 Oktober 2026: **passed**

**Penutupan 25 Oktober 2026 (Codex):** pemilik menerima uji emulator sebagai gate M17 (bukan klaim uji HP nyata).
Verifikasi ulang baseline `cd4a21f`: backend **358/358, 3.801 assertion**, Pint PASS; website **40/40, 538 assertion**;
Flutter **293 PASS**, analyze bersih, format 86 file/0 perubahan. Staging publik **4/4 PASS**. APK 1018 checksum cocok;
reinstall in-place pada Pixel_8a mempertahankan sesi, avatar tersimpan setelah restart, umur tampil, persetujuan privasi
25 Oktober berhasil, kontak Ketua cocok dengan referensi privat, tombol super admin terlihat tanpa mengubah peran.
Bukti dan keterbatasan: [VERIFICATION_1018.md](evidence/m17/VERIFICATION_1018.md). Emulator/Postgres sementara dihentikan;
penghapusan pgdata ditolak alat sehingga folder sementara tetap lokal. Tidak ada deploy/APK baru/production.
Pekerjaan dokumentasi di worktree `codex/m17-verifikasi-1018`; perubahan MyRepublic checkout awal tidak ikut.
Berikutnya **M18: rencana + usulan ADR44 dahulu**, persetujuan pemilik sebelum migrasi.

Branch `codex/m17-penyesuaian-rapat`. Isi (tanpa nomor telepon di Git; nomor diisi lewat aplikasi/API):

- **Kontak resmi Ketua RT:** pengaturan `ketua_whatsapp` di samping `bendahara_whatsapp`. `PUT /admin/settings/contacts`
  menerima salah satu/kedua kolom (yang tidak dikirim tidak berubah; payload kosong 422), audit hanya nama kolom.
  `GET /public/contacts` (tanpa login, cache 60 dtk) hanya mengirim nomor Ketua. Website halaman Kontak menampilkan
  "Ketua RT Agus Ferdiansyah · 08xx-xxxx-xxx" (tautan wa.me) bila terisi, selain itu "Belum diumumkan". Mobile pengurus:
  Lainnya → Kontak website → *Nomor WhatsApp Ketua RT*.
- **Bendahara:** profil website menampilkan "Wirawan" (`profil.json` website + seeder konten identik).
- **Super admin (ADR43 #8):** `RT05_SUPER_ADMIN_EMAIL` (bawaan akun RT resmi). `Akun::isSuperAdmin()` = pengurus aktif +
  email itu; payload akun memuat `super_admin`. `POST /admin/accounts/{id}/role` {peran, alasan}: selain super admin 403
  `SUPER_ADMIN_REQUIRED`, akun sendiri 422, akun tidak aktif tidak bisa dinaikkan, pengurus aktif terakhir dijaga
  (advisory lock). Sesi akun tujuan diakhiri, audit + notifikasi sistem. Mobile: tombol *Jadikan pengurus* / *Turunkan jadi
  warga* di Riwayat akun, hanya untuk super admin.
- **Jalan Mawar 8–14:** `Address::street()` membakukan "jl. mawar8" → "Mawar 8" saat disimpan (mutator `Rumah::jalan`);
  kunci alamat menyamakan "mawar8" dan "Mawar 8". Mobile: pilihan cepat Mawar 8–14 di semua kolom Jalan.
- **Masa simpan 12 bulan (ADR43 #7):** kolom `dianonimkan_at` (warga/keluarga/akun, aditif). `rt05:anonimkan-arsip`
  harian (VPS 02.15 WIB; profil shared lewat slot harian ≥02.00): warga arsip/pindah/meninggal >12 bulan → nama
  "Warga dianonimkan", WhatsApp/NIK/tanggal lahir kosong; keluarga arsip → nomor KK kosong; akun arsip → nama/email/sandi
  diganti. Catatan iuran/kas/audit tetap. Arsip yang sudah dianonimkan tidak bisa dipulihkan (409 `ANONYMIZED`).
- **Kebijakan Privasi v3 (`2026-10-25`):** menyebut Ketua RT sebagai pengelola + WhatsApp di halaman Kontak, dan anonimisasi
  12 bulan. Teks aplikasi, website `privasi.json`, dan `docs/PRIVACY_NOTICE.md` identik; warga diminta setuju ulang.
- **Temuan uji APK 1015:** umur anggota kini tampil juga di daftar keluarga warga (menu Akun).

Validasi lokal (25 Okt): rest-api `php artisan test` 356/356 (5 tes baru `M17MeetingTest`; regex milestone kontrak OpenAPI
diperluas ke M17–M20) + Pint bersih; website `php artisan test` 40/40, `npm.cmd run build:preview` 24 rute; Flutter
`flutter analyze` bersih, `flutter test` 291 lulus (7 baru `m17_meeting_test.dart`); `check-repo.mjs` OK.

PR #77 merged (`9507c4d`), CI 10/10 hijau; staging dideploy `9507c4d` (skrip immutable, health ready). Staging diisi lewat
API (akun pengurus sintetis): nomor Ketua RT + bendahara dari dokumen rapat pemilik (salinan privat `~/.rt05/m17-kontak.json`,
tidak di Git) dan profil terbit bendahara "Wirawan"; `/kontak` dan `/profil` staging menampilkan keduanya. Build APK 1016
(run 40174095835) **tidak disebar** karena permintaan avatar datang sebelum rilis; rilis berikutnya 1017.

- **Foto profil keluarga (permintaan pemilik 25 Okt, PR lanjutan):** 15 avatar SVG bertema keluarga (ayah, ibu, ayah berpeci,
  ibu berhijab, kakek, nenek, nenek berhijab, kakak laki-laki/perempuan/berhijab, adik laki-laki/perempuan, bayi, pasangan,
  keluarga) dibuat `mobile/tool/avatars.py` → `mobile/assets/avatars/`. Bukan foto galeri (tanpa unggahan wajah warga).
  Kolom `keluarga.avatar` (aditif, CHECK daftar kode), `PUT /household/avatar` {avatar|null} khusus akun utama, tidak menaikkan
  versi keluarga, teraudit; `avatar` ikut di GET /household dan daftar keluarga pengurus. Mobile: avatar di papan rumah menu
  Akun, ketuk → lembar 15 pilihan (atau hapus). Validasi: rest-api 358/358 (2 tes baru, termasuk kode = berkas aset), Flutter
  293 lulus, analyzer bersih. PR #78 merged (`d601c43`), staging dideploy `d601c43`.

**Uji emulator APK 1017 (staging `d601c43`, 25 Okt ±15.40 WIB, Pixel_8a headless):** super admin masuk → Kebijakan Privasi
versi 25 Okt diminta setuju ulang (teks Ketua RT benar) → Lainnya: menu *Nomor WhatsApp Ketua RT* menampilkan nomor tersimpan,
simpan berhasil → Riwayat akun "Tambahan Sintetis M06": *Jadikan pengurus* lalu *Turunkan jadi warga* berhasil, audit
`akun.peran_pengurus`/`akun.peran_warga` + alasan tercatat → Rumah baru dan formulir daftar akun tambahan: 7 chip Mawar,
ketuk Mawar 10 mengisi kolom → warga utama sintetis: umur anggota tampil ("Anak · 7 tahun"), avatar papan rumah → lembar 15
avatar → pilih *Keluarga* tersimpan. Temuan yang langsung diperbaiki (PR lanjutan): kartu profil Akun masih inisial (kini
memakai avatar keluarga bila dipilih) dan teks lama "Peran tidak diubah dari aplikasi" di daftar akun pengurus. APK 1017
**tidak disebar**; rilis ke HP = 1018 (PR #79, `8f8a1f1`): build 25 Okt 16.09 WIB, `/unduh` + `versi.json` staging 16.10, Drive
16.11 (file ID tetap); dipasang ulang di emulator, avatar tampil di kartu profil dan papan rumah. Catatan rilis yang diketik
dengan `\n` di form dispatch tidak terpecah → `versi.json` 1018 dipecah manual dan skrip build kini juga memecah `\n` teks
(self-test baru). Keterbatasan: nama jalan lama yang sudah tersimpan tidak diubah otomatis (pembakuan
berlaku saat rumah disimpan/diubah).

## M16 — Rilis ke warga (milestone terakhir) — 22 Oktober 2026: **in_progress (Fase A)**

Rencana [M16_PLAN.md](M16_PLAN.md) (gate G1–G13). ADR37: verifikasi developer Android ditunda (opsi terakhir), bukan gate.
Branch `codex/m16-fase-a` (di atas `codex/m16-rencana`). Fase A dikerjakan agent tanpa production:

- **Website siap Google:** `RT05_SEARCH_INDEXING` (hanya production) mengatur `X-Robots-Tag`/meta robots, `robots.txt` dinamis
  (staging/preview `Disallow: /`; production menutup `/pengurus` + `Sitemap:`), `sitemap.xml` (halaman publik, artikel,
  album), canonical/`og:url`/`og:image` dari `APP_URL` (bukan header Host), `og:site_name`, JSON-LD `WebSite` + `Organization`
  (nama "RT05 TAKEDA" + nama lain) dan `Article`. `public/robots.txt` statis dihapus; ekspor preview menulis robots.txt noindex.
- **Halaman `/aplikasi`:** membaca `versi.json` (path atau URL, `RT05_APK_META`), memvalidasi ABI, tautan `/unduh/…apk` atau
  HTTPS, ukuran, dan SHA-256. Tanpa rilis → "Aplikasi sedang disiapkan". Panduan pasang, izin aplikasi, cara memastikan berkas
  asli. **`/kebijakan-privasi`** publik dari `resources/data/privasi.json`, dites identik dengan teks aplikasi dan versi server.
  Tautan di footer dan halaman Kontak.
- **Mobile:** versi `1.0.0` (pubspec, dites sama dengan `AppConfig.appVersion`), `APP_BUILD` dari CI rilis, kartu *Tentang
  aplikasi* di menu Akun (warga dan pengurus): versi, pengelola, tautan halaman unduh resmi, dan pemberitahuan versi baru dari
  `/unduh/versi.json` tanpa token.
- **Workflow rilis:** `versi.json` dibuat dari APK yang sama (input `catatan`), domain prod dari variable `RT05_PROD_BASE_URL`.
  Compose staging: web membaca `versi.json` dari volume unduhan (read-only), `RT05_SEARCH_INDEXING=false`.
- **Sisa M15 #5:** `rt05:media-recover`/`rt05:push-recover` memperpanjang IdleGuard selama masih ada foto diproses atau push
  belum terproses (≤1 jam), sehingga pemulihan tidak menunggu pengaman per jam.
- **Issue #47:** sumber 404 terjelaskan: akun pengurus sintetis tanpa rumah → `GET /household` dan `GET /dues/my` 404
  `HOUSEHOLD_NOT_LINKED` (≈6,3% teoretis; 49/848 = 5,8% teramati), ditulis eksplisit di `EXPECT`. Ulang uji beban 20 pengguna
  60 dtk ke staging `51fced8` dari PC pemilik lewat WARP (22 Okt ±09.30 WIB): **0 respons tak terduga**, tetapi **gate P95
  gagal** (P95 total 1677 ms; per endpoint 967–2252 ms; TTFB `/health/live` ±0,2 dtk lewat WARP). Bukti
  [load-20u-staging-2026-10-22.json](evidence/m16/load-20u-staging-2026-10-22.json). Lebih lambat dari M15 (781 ms, 19 Okt);
  penyebab belum diselidiki. Gate performa diukur ulang di host production dari jaringan luar.
- **Dokumen:** [RUNBOOK_PRODUCTION.md](RUNBOOK_PRODUCTION.md) (pertanyaan Biznet siap kirim, setup shared, rilis APK, Search
  Console, backup/restore, rollback), draf [SOP_PENGURUS.md](SOP_PENGURUS.md), `infra/shared/web.env.example`, catatan MIME APK
  di `public-htaccess.example`.

Validasi lokal: website `php artisan test` 28/28 (7 tes baru M16), `npm.cmd run build:preview` 24 rute, `test:preview` 24 rute
tanpa error browser; rest-api `php artisan test` 342/342 (Postgres lokal 54329); Flutter `flutter analyze` bersih, `flutter
test` 272 lulus (5 baru); `check-mobile-build-config.mjs --self-test` OK; `m15-evidence-lib.test.mjs` OK;
`check-m03-compose.mjs` OK; `check-repo.mjs` OK. Belum: deploy staging, APK baru, uji di HP.

Blocked pada pemilik: K1 domain, K4 kontak/masa simpan privasi, K5 admin pertama, K6 jawaban Biznet + pembelian, tujuan
backup offsite, akun pemantau uptime.

### Rilis APK 1015 — statistik usia warga (24 Okt 2026)

PR #74 merge `9f0fdf9`, staging di-deploy (migrasi `2026_10_24_000100_warga_tanggal_lahir` DONE, selesai tanpa GAGAL), APK
**1015** (1.0.0) dibangun 15.54 WIB (run 40079348721), tersaji di `/unduh` + `versi.json` 15.55 WIB, link Drive tetap 15.56 WIB
(SHA-256 arm64 `699ce78e…`). Uji agent di emulator dengan staging asli (akun sintetis):
- Warga: setelah masuk muncul Kebijakan Privasi versi 24 Oktober 2026 (teks tanggal lahir terlihat), setuju lalu lanjut; Tambah
  anggota "Anak Uji Statistik" dengan kalender (10 Oktober 2019 → "7 tahun"), tersimpan dan terbaca lagi dari server.
- Pengurus: privasi disetujui ulang; Warga → tab ke-4 **Statistik usia**: total 43 warga aktif, 42 belum diisi, Anak-anak 1
  ("7 th • Anak-anak • Rumah UJIM06-1"); ketuk membuka form Anggota dengan tanggal lahir; Per rumah menampilkan isi tiap rumah.
- Catatan untuk rilis berikutnya (dikumpulkan, belum dirilis): daftar keluarga milik warga belum menampilkan umur di baris
  anggota (layar pengurus sudah).

### Fitur tambahan RT — statistik usia warga (24 Okt 2026, ADR42, branch `codex/m16-statistik-usia`)

- **Backend:** `warga.tanggal_lahir`, `AgeGroups`, validasi di `/household/members*` dan `/admin/families/{id}/members`,
  `/admin/residents/{id}`; `GET /admin/age-stats` (kelompok, rentang `min`/`max`, `belum_diisi`, per rumah); Member memuat
  `tanggal_lahir`, `umur`, `kelompok_usia`; Kebijakan Privasi versi `2026-10-24`. OpenAPI diperbarui.
- **Mobile:** `BirthDateField` (kalender, bisa dikosongkan) di anggota keluarga warga, tambah anggota pengurus, dan ubah warga
  pengurus; umur di baris anggota; tab Warga → **Statistik usia** (chip per kelompok, rentang bebas, per warga/per rumah,
  ketuk untuk ubah). Teks privasi aplikasi dan website disamakan.
- **Tes:** rest-api `M16AgeStatsTest` (3: batas ulang tahun, isi/kosongkan + tolak tanggal masa depan, statistik + saringan
  60–65 + 403 warga) → 351/351; Flutter `m16_age_stats_test` (5) + perbaikan 2 tes lama yang perlu `scrollToTop` karena
  formulir lebih panjang; website 39/39.

### M16 — deploy notifikasi bukti transfer + uji APK 1014 Air Bersih (24 Okt 2026)

PR #68 (notifikasi bukti transfer, migrasi `2026_10_22_000300`) di-deploy bersama `main` `1f23045` setelah sesi "Fase 6
eksekusi" selesai (deploy immutable 24 Okt ±14.15–14.25 WIB, selesai). APK 1014 diunggah ke link Drive tetap 14.25 WIB.
Uji agent:
- **Emulator, APK 1014 di atas 1013:** pengurus → Lainnya → kartu "Air Bersih KSM" (logo, tanpa panah) → Chrome membuka
  `airbersih-ksm-claude.vercel.app/masuk`; kartu Tentang aplikasi "Versi 1.0.0 (build 1014)". Warga (akun sintetis): lima tab
  digulir, 0 kemunculan Air Bersih/KSM, tanpa tab Lainnya.
- **Web live** `website/scripts/air-bersih-live.mjs` 4/4 PASS: tersembunyi sebelum login, tampil setelah login pengurus, tab baru
  ke halaman masuk Air Bersih KSM. Halaman publik tidak memuat tautan.
- **Notifikasi bukti transfer live:** bukti dari akun warga sintetis → event selesai, inbox 3 pengurus (push 1 terkirim, 2
  dilewati karena tanpa HP); pengurus menolak bukti uji → warga menerima "Bukti pembayaran diperiksa" dalam 31 dtk.

### M16 — database cadangan Neon project kedua (22 Okt 2026, ADR39)

Supabase penuh (2 project aktif) → pemilik memilih Neon project kedua `rt05-takeda-cadangan`. Sinkron staging → cadangan dan uji
aplikasi di cadangan lulus ([bukti](evidence/m16/STANDBY_NEON.md)). Belum: latihan pindah + kembali di staging, jadwal sinkron.

### M16 — rilis 1013 dan uji beban ulang (22 Okt 2026)

PR #66 merge `b1d080d` 10.4x WIB, staging deploy (0 GAGAL), APK **1013** (1.0.0) dibangun 10.57 WIB, tersaji 10.58 WIB
bersama `versi.json`. Uji beban 20 pengguna 60 dtk dari PC pemilik lewat WARP setelah perbaikan performa
([bukti](evidence/m16/load-20u-staging-2026-10-22-setelah-perbaikan.json)): 862 request, **0 tak terduga**, P50 332 ms,
**P95 total 884 ms** (sebelumnya 1677 ms); web `/` 156 ms, `/artikel` 215 ms, `/dokumentasi` 816 ms. Gate per endpoint masih
gagal untuk 5 endpoint API (P95 1160–1416 ms): sisa biaya membuka koneksi baru ke Neon (±184 ms) + jalur WARP. Ukur ulang
dari jaringan luar di host production; opsi berikutnya bila perlu: kurangi query per layar atau koneksi pooled lebih dekat.

### M16 — backup Drive + sisa audit (22 Okt 2026, branch `codex/m16-performa`)

- **Latihan backup + restore lulus** ([BACKUP_DRILL.md](evidence/m16/BACKUP_DRILL.md)): `infra/scripts/backup-drill.sh` di VPS,
  12 tabel utama cocok (baris + total rupiah), total 9 dtk, berkas terenkripsi AES256 di Drive pemilik
  `RT05 TAKEDA - Backup/staging/`. Kunci enkripsi di berkas catatan lokal pemilik.
- **Sisa audit (ADR38 butir 8):** trigger kunci tagihan/pembayaran/alokasi, CSP CMS, hapus salinan foto cache di aplikasi.
- Tes: rest-api `M16AuditFixesTest` +1 (kunci database + pembalikan resmi tetap jalan), website `SecurityHeadersTest` +1
  (30/30), Flutter `m16_picked_files_test` (273 lulus).

### M16 — performa staging (22 Okt 2026, branch `codex/m16-performa`)

Diagnosis dari VPS (tanpa jalur WARP): halaman web 30–40 ms saat cache segar; `/` pertama setelah cache habis 780 ms;
`/api/v1/public/articles` 250–390 ms; koneksi baru ke Neon `ap-southeast-1` 184 ms, query 18 ms. FrankenPHP bawaan 4 thread.
Perbaikan dan keputusan: ADR38 butir 7. Tes website 29/29 (+1 `test_expired_cache_serves_last_good_and_refreshes_after_the_response`),
preview tidak berubah. Uji beban ulang setelah deploy dicatat di bawah.

### M16 — perbaikan audit keamanan + keputusan pemilik (22 Okt 2026, branch `codex/m16-perbaikan-audit`)

ADR38. Kode: token registrasi diganti otomatis setelah 30 salah tebak lintas IP (migrasi aditif
`2026_10_22_000100_token_registrasi_percobaan_gagal`), pengurus diberi tahu (`token.dirotasi_otomatis`, `akun.registrasi_utama`);
ekspor CSV Kas/Pembayaran per bulan (`OperationsController::export`); `/health/ready` cache 10 dtk; binding SQL disamarkan di
pesan error. Tes baru: `M16AuditFixesTest` (2), `HealthTest` (+2), `M15UatFinanceTest` (+1). Admin staging email RT dibuat
(kata sandi di berkas catatan lokal pemilik). Belum: SSH VPS, setelan GitHub, rotasi kredensial (menunggu izin pemilik).


### M16 — pratinjau Vercel menaut ke halaman unduh staging (24 Okt 2026)

Pemilik: `https://rt05takeda.vercel.app/aplikasi` tetap pratinjau dan tidak menyimpan APK; tombol unduh di situ membuka
`https://takeda-staging.morriz.tech/aplikasi#unduh`. Staging yang punya `versi.json` tetap menampilkan tombol berkas
langsung (64-bit dan 32-bit), bukan tautan ke dirinya sendiri. `RT05_APK_PAGE` hanya diisi saat ekspor pratinjau, dan
hanya URL staging itu yang diterima. Validasi lokal: website `php artisan test` 39/39 (3 tes baru di `M16SearchAndAppTest`),
`npm run build:preview` 24 rute (hanya `preview/aplikasi.html` berubah), `test:preview` PASS (24 rute, 0 error browser),
`check-repo.mjs` OK. Klik tombol pratinjau di Chromium sampai ke staging dan menampilkan build 1014. PR #72 digabung ke `main`
`36d6bdc` pada 24 Okt 14.43 WIB. Deploy production Vercel tidak ikut dari commit penggabungan bot, jadi
commit ini memicu ulang.

### M16 — menu Air Bersih KSM khusus pengurus (24 Okt 2026, ADR41, branch `codex/m16-menu-air-bersih`)

Instruksi pemilik: Air Bersih KSM tetap aplikasi terpisah (login sendiri, akun hanya untuk Ketua RT); RT05 cukup punya menu
berlogo yang mengalihkan pengurus ke sana; warga tidak boleh melihatnya. Mobile: kartu "Air Bersih KSM" dengan logo KSM Banyu
Bening, tanpa ikon panah. Web: menu sidebar berlogo hanya di mode server dan baru tampil setelah sesi terbukti pengurus;
pratinjau statis tanpa login tidak lagi memuat tautan. Tanpa perubahan API/database. Validasi lokal: website `php artisan test`
36/36 (`AirBersihLinkTest` 6 tes), `build:preview` 24 rute, `test:preview` PASS; mobile `dart format` 0 berubah, `flutter analyze`
bersih, `flutter test` 279 lulus (`m16_air_bersih_link_test.dart` 6 tes: logo, tanpa panah, aplikasi utuh warga = tidak ada
menu, pengurus = ada); `check-repo` OK. PR #70 merge `e74f2e0` (CI 9/9). Staging di-deploy 24 Okt ±13.18–13.24 WIB (immutable,
tanpa GAGAL); uji live Chromium 7/7 PASS (tamu & warga: menu tersembunyi; halaman publik tanpa menu; pengurus: menu + logo
termuat, klik membuka https://airbersih-ksm-claude.vercel.app/masuk). APK **1014** (run 40069668317) selesai 13.25 WIB,
`sha256sum -c` OK, sertifikat = `RT05_RELEASE_CERT_SHA256`, tersaji di `/unduh` + `versi.json` 13.27 WIB; `/aplikasi` menampilkan
1014 dan tetap noindex.

### M16 — tautan Air Bersih KSM (23 Okt 2026, ADR40, branch `codex/m16-tautan-air-bersih`)

Instruksi pemilik: Air Bersih KSM (repo terpisah, tagihan air KSM) adalah calon fitur pengurus RT05; sementara hanya tautan.
Area Pengurus web (`/pengurus` sidebar, tab baru, `AIR_BERSIH_KSM_URL`) dan aplikasi mobile (pengurus → Lainnya → "Air bersih
KSM") menautkan https://airbersih-ksm-claude.vercel.app. Tidak ada perubahan API/database. Validasi lokal: website
`php artisan test` 33/33 (3 tes baru `AirBersihLinkTest`), `npm.cmd run build:preview` 24 rute (hanya 8 halaman pengurus
berubah), `test:preview` PASS; mobile `dart format` 0 berubah, `flutter analyze` bersih, `flutter test` 276 lulus (3 tes baru
`m16_air_bersih_link_test.dart`). Belum: merge, deploy staging, APK baru (butuh persetujuan pemilik).

## M15 ditutup — 22 Oktober 2026: **passed** atas keputusan pemilik (ADR36)

Bukti UAT: uji tim putaran 1–3, demo ke Ketua RT 20 Okt 20.00 WIB, uji agent di emulator (APK 1010/1011). Nilai kemudahan per
peserta tidak dicatat dan tidak dikarang. Sisa gate (verifikasi developer Android, kontak/masa simpan privasi, latihan DB
cadangan, uji hosting Biznet, TalkBack, pemulihan otomatis foto/push, issue #47) dipindah ke M16. M16 dibuka saat pemilik
siap; mulai dari preflight hosting Biznet dan verifikasi developer Android.

## M15b — Permintaan Pak RT (rapat 20 Oktober 2026) — 21 Oktober 2026: **passed 22 Oktober 2026 (APK 1011)**

Branch `codex/m15b-permintaan-rt` dari `main` 8b14ac2. Milestone usulan M15b (fitur baru setelah UAT, di antara M15 dan M16;
penempatan disampaikan ke pemilik). Keputusan dan perubahan aturan lama: [DECISIONS.md ADR35](DECISIONS.md). Kerja bantu
memakai subagent Haiku atas izin pemilik (pemetaan kode, riset lokasi, editor profil CMS web, UI iuran); rancangan, review,
dan pengujian oleh agent utama.

| Permintaan | Perubahan | Bukti |
| --- | --- | --- |
| Website "Profil RT" → "Profil RT05" + cerita Taman Kedaung yang bisa diedit | Menu/judul Profil RT05; `/profil` membaca `/api/v1/public/site-profile` (cadangan `resources/data/profil.json`); kolom `tentang` + migrasi data `2026_10_21_000200`; editor `/pengurus/profil` di CMS web (subagent, direview) dan aplikasi | `website/tests/Feature/ProfileRt05Test.php` 5 tes; `M15bRequestsTest` (profil, migrasi); M13 cek salinan `profil.json` |
| Pengurus RT bisa diedit dan ditambah | Daftar pengurus dari API, 1–12 orang, tambah/hapus di CMS web | idem |
| Transparansi iuran disembunyikan | Kartu dihapus dari aplikasi warga; `GET /dues/transparency` khusus pengurus (403 warga) | `FinanceTest` diperbarui; `dues_privacy_test` |
| Bukti transfer atau WhatsApp bendahara | `konfirmasi_iuran` + `POST /dues/confirmations`; pengurus memeriksa (selesai/tolak) tanpa mengubah status tagihan; nomor bendahara di `system_settings`, editable pengurus | `M15bRequestsTest` (bukti, kuota 5/hari, foto hanya pemilik/pengurus); `m15b_dues_confirmation_test` 9 tes |
| Tombol WhatsApp per warga (wa.me) | `core/whatsapp.dart`; ikon di anggota keluarga layar pengurus bila nomor terisi; manifest `queries` https | `m15b_privacy_identity_test` |
| Form NIK dan KK opsional | `warga.nik`, `keluarga.nomor_kk` terenkripsi, API tersamar; layar "Data kependudukan" untuk akun utama dan pengurus | `M15bRequestsTest` (enkripsi, tersamar, akses); `m15b_privacy_identity_test` |
| Kebijakan Privasi setelah masuk + lengkapi data | `akun.privasi_versi`, `POST /auth/privacy-consent`, gerbang router; teks di aplikasi dan `docs/PRIVACY_NOTICE.md`; kartu "Lengkapi data keluarga" di beranda | `M15bRequestsTest`; `m15b_privacy_identity_test` |

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17 lokal 54329, cluster dibuat ulang 21 Okt karena data lama rusak) | **340/340, 3555 assertion** |
| `php vendor/bin/pint --dirty` | lulus |
| `flutter analyze lib test` | bersih |
| `flutter test` | **262 lulus** |
| website: `php artisan test`, `npm.cmd run build:preview`, `npm.cmd run test:preview` | 21/21; 22 rute diekspor; lulus |

Belum dibuktikan: deploy staging, uji live CMS profil, uji HP nyata (kamera bukti transfer, membuka WhatsApp), dan isi nomor
bendahara uji di staging (diisi lewat aplikasi setelah deploy, tidak di Git). Belum diputuskan pemilik: kontak resmi dan masa
simpan di Kebijakan Privasi; impor NIK/KK dari Excel RT (tidak dibuat). Tombol WhatsApp memakai ikon buatan (lingkaran hijau +
telepon), bukan logo resmi WhatsApp.

**Uji emulator APK 1010 (21–22 Okt, agent mengendalikan emulator Pixel_8a lewat adb, akun sintetis staging).** PR #60 merge
`2f781d7` 21 Okt 20.32 WIB, staging di-deploy (0 GAGAL), APK 1010 dibangun 20.40 WIB (run 39608984801; arm64 3010, armeabi-v7a
2010, sertifikat kunci tetap) dan disajikan di `/unduh` 20.45 WIB. Nomor bendahara uji pemilik diisi lewat API staging (tidak di
Git). Lulus: gerbang Kebijakan Privasi (tombol aktif setelah dicentang), kartu Lengkapi data menyesuaikan, NIK/KK tersimpan dan
tersamar, transparansi hilang dari warga, tombol WhatsApp bendahara membuka `wa.me` ke nomor uji, kirim bukti dari galeri
(nominal terisi otomatis, tagihan tetap "Belum dibayar"), pengurus melihat bukti dan fotonya, Catat pembayaran lalu Tandai
selesai, pengaturan nomor bendahara. Website `/profil` staging memakai Profil RT05. Editor Profil RT05 CMS web staging
`website/scripts/cms-profile-live.mjs`: **9/9 PASS** (pengurus uji tampil di `/profil` 10 dtk, dihapus lagi 15 dtk).

Temuan dari uji itu, diperbaiki di branch `codex/m15b-perbaikan-uji` (APK 1011): (1) detail rumah pengurus kini punya tombol
WhatsApp per anggota, Data kependudukan, dan Kelola anggota (sebelumnya hanya di Daftar keluarga); (2) izin notifikasi Android
baru diminta setelah Kebijakan Privasi disetujui; (3) tombol cepat warga "Kas RT" menjadi "Iuran"; (4) Catat pembayaran dari
bukti langsung mencentang bulan yang diklaim (hanya yang belum lunas); (5) nomor bendahara tampil `0877-7228-3010`; (6) label
anggota tidak lagi "kepala keluarga" dobel. Tes: `m15b_fixes_1011_test` 5 tes; `flutter test` **267 lulus**, analyze bersih.

**Rilis dan uji ulang APK 1011 (22 Okt).** PR #61 merge `f392612` 06.01 WIB (CI 9/9 setelah perbaikan `dart format` dan ulang job
website yang gagal karena sertifikat CDN Playwright), staging di-deploy (0 GAGAL), APK **1011** dibangun 06.08 WIB (run 39690611853;
arm64 3011, armeabi-v7a 2011, sertifikat kunci tetap) dan disajikan di `/unduh` 06.09 WIB. Uji ulang di emulator dengan akun
sintetis, semua lulus: nomor bendahara tampil `0877-7228-3010`; detail rumah pengurus punya Data kependudukan dan Kelola anggota,
label tidak dobel; pengurus mengisi WhatsApp warga lalu ikon WhatsApp muncul dan membuka `wa.me` ke nomor itu; setelah data
aplikasi direset, Kebijakan Privasi tampil tanpa dialog izin dan izin notifikasi baru muncul setelah setuju; tombol cepat warga
"Iuran"; bukti dari akun tambahan, lalu Catat pembayaran langsung mencentang Oktober. Untuk uji ulang, pembayaran uji
IUR-2026-000013 (rumah sintetis UJIM06-1) dibalik lewat fitur koreksi resmi lalu dicatat ulang; WhatsApp kepala sintetis diisi
nomor sintetis 0812 0000 1111.

## M15 — UAT tim putaran 3 (20 Oktober 2026 malam): pulihkan arsip, tombol Kembali, akun tambahan — **merge `9d9cf07`, staging di-deploy, APK 1009 dirilis**

Branch `codex/m15-restore-archive` dari `main` 57964c0. Sumber: laporan UAT tim pemilik pada APK 1008 (arsip tidak bisa dikembalikan di web dan
mobile; Kembali langsung menutup aplikasi; jam selesai usulan terisi otomatis; validasi akun tambahan). Keputusan dan batasannya ada di
[DECISIONS.md ADR34](DECISIONS.md). PR [#58](https://github.com/morrispes5/RT-05-TAKEDA/pull/58) merge 20 Okt ±19.54 WIB (CI 10/10), staging `9d9cf07` di-deploy ±19.57–19.59 WIB (migrasi aditif ikut), APK **1009** dibangun 20.03 WIB (run 39426206006, sertifikat = kunci tetap; arm64 versionCode 3009, armeabi-v7a 2009) dan disajikan di `/unduh` staging ±20.07 WIB. Belum ada uji HP.

| Temuan UAT | Perbaikan | Bukti |
| --- | --- | --- |
| Arsip satu arah: Artikel/Dokumentasi (web dan mobile), Rumah, Keluarga, Akun | `POST .../restore` untuk konten (kembali **draf**), rumah (tagihan tetap nonaktif), akun (kembali **nonaktif**), keluarga (bersama anggota yang ikut diarsipkan). Tombol Pulihkan di aplikasi pengurus dan CMS web. Hunian dan tautan akun tidak dibuka otomatis | `M15RestoreArchiveTest` 6 tes; `m15_restore_archive_test` 7 tes + 1 tes konten di `m13_content_admin_test`; OpenAPI +6 rute |
| "Diterbitkan lagi tidak bisa" (konten arsip) | Pulihkan lalu Terbitkan; slug tetap milik konten itu | Alur pulihkan → edit → terbit di `M15RestoreArchiveTest` |
| Kembali tidak meminta konfirmasi keluar; dari tab Kas harus ke dashboard dulu | `PopScope` di `HomeShell`: tab lain → tab pertama; tab pertama → dialog "Keluar dari aplikasi?" → `SystemNavigator.pop` | `m15_back_navigation_test` (warga dan pengurus) |
| Jam selesai usulan otomatis +2 jam | Jam selesai tidak pernah terisi sendiri; ganti jam mulai mengosongkannya bila tidak lagi valid | 2 tes baru + alur valid di `activity_proposal_flow_test` |
| Akun tambahan: wajib nama, hubungan, **nama kepala keluarga**; alamat opsional | Kolom `permohonan_akun.nama_kepala_diajukan` (migrasi aditif `2026_10_21_000100`); rumah dicocokkan diam-diam dari alamat lengkap bila ada, selain itu dari nama kepala yang tepat satu rumah aktif; ganda/tidak ada → pengurus memilih rumah saat menyetujui | `M15AdditionalAccountTest` 5 tes; tes form di `auth_access_test` dan `m15_uat_round2_test` |

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17 lokal 54329) | **332/332, 3432 assertion** (termasuk `OpenApiContractTest`) |
| `flutter analyze lib test` | bersih |
| `flutter test` | **243 lulus** |
| `npm.cmd run build:preview`, `npm.cmd run test:preview`, `php artisan test` (website) | ekspor 21 rute; test:preview lulus; website 16/16 |
| `node infra/scripts/check-repo.mjs` | lulus |

Bukti live: `website/scripts/cms-ui-live.mjs` (diperluas C16–C20: Pulihkan → draf, tidak langsung tampil di website, arsipkan lagi) dijalankan ke staging `9d9cf07`: **21/21 PASS**.

Belum dikerjakan atau belum dibuktikan: (1) Pulihkan rumah/keluarga/akun, akun tambahan tanpa alamat, dan pencocokan rumah dari kepala keluarga hanya diuji lewat tes otomatis, **belum lewat API/aplikasi di staging**; `staging-runtime-smoke.sh` dan cek Vercel pasca-PR belum dijalankan; (2) semua perubahan mobile belum diuji di HP nyata; (3) aturan minimal 10 karakter
pada ringkasan, pembuka, dan isi bagian artikel (juga deskripsi album) tidak diubah: itu validasi M13 yang tetap berlaku; (4) pemulihan akun/keluarga
sengaja tidak membuka kembali hunian, tautan akun, atau tagihan; pengurus melakukannya eksplisit.

## M15 — Perbaikan temuan QA #46, #47, #48 — 19 Oktober 2026: **perbaikan lokal, menunggu CI/review**

Branch `codex/m15-qa-fixes` dari `main` 85b2ed6. Ketiga temuan Codex ([#46](https://github.com/morrispes5/RT-05-TAKEDA/issues/46),
[#47](https://github.com/morrispes5/RT-05-TAKEDA/issues/47), [#48](https://github.com/morrispes5/RT-05-TAKEDA/issues/48))
dikonfirmasi dari kode, direproduksi lewat tes yang gagal pada kode lama, lalu diperbaiki. Belum di-deploy, belum diuji di HP
nyata atau staging.

| Issue | Status | Perbaikan | Bukti |
| --- | --- | --- | --- |
| #46 IdleGuard menunda pemulihan outbox | terkonfirmasi, diperbaiki | `rt05:outbox-dispatch` memperpanjang guard selama masih ada event belum selesai (`completed_at`/`failed_at` kosong), bukan hanya bila ada yang diklaim. Query hanya jalan saat guard aktif atau sweep per jam, jadi idle tetap tanpa database. | `M15IdleGuardTest::test_pending_outbox_work_keeps_dispatcher_awake...` gagal pada kode lama (menit 10: dispatcher tidak dipantau padahal backoff 15 menit), lulus setelah perbaikan |
| #47 Bukti performa | terkonfirmasi, diperbaiki skripnya | Status yang diharapkan eksplisit per peran/endpoint (bawaan 200); P95 hanya dari respons sukses; exit 1 bila ada respons di luar harapan, P95 endpoint >1 dtk, atau notifikasi gagal dibuat/tidak sampai/>60 dtk. Logika di `m15-evidence-lib.mjs`, diuji `m15-evidence-lib.test.mjs` dan masuk CI infra. | 7 tes offline untuk 200/401/403/404/429/500/jaringan, P95, dan skenario notifikasi |
| #48 Draf pengaduan terhapus | terkonfirmasi, diperbaiki | Draf dihapus setelah berhasil dipasang ke formulir. Bila halaman ditutup saat menunggu, foto kamera yang sudah terbaca (API sekali konsumsi) disimpan kembali ke draf. | `m15_report_draft_test` kasus baru gagal pada kode lama, lulus setelah perbaikan |

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17 lokal, DB terpisah `rt05_qa_test`) | **311/311, 3203 assertion** |
| `php vendor/bin/pint --test` | lulus |
| `node --test infra/scripts/m15-evidence-lib.test.mjs` | 7/7 |
| `flutter analyze`, `dart format --set-exit-if-changed lib test`, `flutter test` | bersih, 0 changed, **220 lulus** |

Batasan jujur: (1) **404 di bukti performa belum dijelaskan.** Berkas JSON lama tidak menyimpan status per endpoint; skrip kini
mencatatnya, dan ulang uji beban di staging akan GAGAL sampai penyebab 404 (dugaan: akun `admin` tanpa rumah di fixture)
diperiksa lalu dicatat di `EXPECT` atau fixture diperbaiki. Bukti `load-20u-*.json` lama tidak diubah. (2) Wiring exit code skrip
beban/latensi hanya diuji lewat fungsi penilai dan `node --check`, belum lewat run live terhadap staging. (3) `rt05:media-recover`
dan `rt05:push-recover` memakai guard yang sama dan masih menunggu sweep per jam bila job foto/push hilang saat idle; di luar
lingkup #46 (outbox), tercatat sebagai tindak lanjut.

## M15 — Integrasi, UAT, keamanan, kandidat rilis — 19 Oktober 2026: **passed 22 Oktober 2026 (ADR36)**

Branch `codex/m15-uat-release`. Keputusan: ADR31.

Selesai di sesi ini (lokal; staging/APK menyusul):
- APK rilis kunci tetap: `.github/workflows/mobile-release.yml`, `infra/scripts/check-mobile-build-config.mjs`
  (`--build-release`, `--verify-cert`, self-test diperluas), `mobile/android/app/build.gradle.kts` (signingConfig dari
  `key.properties`). Kunci dibuat 19 Okt atas persetujuan pemilik; secret environment `release` + variable
  `RT05_RELEASE_CERT_SHA256` terpasang; cadangan hanya di folder Drive pribadi pemilik (izin: owner saja, hash diverifikasi
  setelah unduh ulang); salinan lokal dihapus.
- Pemulihan draf pengaduan saat Android menutup aplikasi ketika kamera terbuka (ditunda dari M08):
  `mobile/lib/features/warga/report_draft.dart`, `warga_pages.dart`; tes `mobile/test/m15_report_draft_test.dart` (3).
- Keamanan: `composer audit` rest-api/website 0 advisory; `npm audit` website 0; secret scanning GitHub 0 alert terbuka;
  pemindaian riwayat Git untuk pola kredensial (Neon, private key, token GitHub, APP_KEY) 0 temuan. Repo publik;
  Dependabot nonaktif (rekomendasi untuk pemilik). Header live staging: tidak ada HSTS dan proteksi framing pada website →
  middleware `website/app/Http/Middleware/SecurityHeaders.php` + `SecurityHeadersTest`.
- Performa staging (`infra/scripts/m15-load-check.mjs`, akun sintetis, sebelum perubahan M15): 20 pengguna × 60 dtk,
  837 request, 0 error, P95 total 928 ms, P50 416 ms; per endpoint API P95 774–1160 ms; halaman website P95 107–143 ms.
  Satu pengguna: P50 API ±370 ms. Penyebab diukur di container API: koneksi Neon 130–440 ms, query ±60 ms (pooled = direct).
  Perbaikan: `config/sanctum.php` `last_used_at` dimatikan; `M15PerformanceBudgetTest` menjaga jumlah query per layar.
- Validasi lokal: rest-api `php artisan test` 307 tes / 3143 assertion; website 15 tes / 290 assertion, pint lulus;
  mobile `flutter analyze` bersih, `flutter test` 219 lulus, `dart format` bersih.

- Kuota Neon (high, operasional): project `rt05-takeda` dipakai branch staging + production; staging aktif ±95% waktu
  (48 CU-jam / 8,4 hari; kuota Free 100 CU-jam/bulan per project → habis ±28 Okt). Penyebab: sweep scheduler VPS tiap
  menit/10 menit + healthcheck website `/`. Perbaikan: `rest-api/app/Support/IdleGuard.php`, `routes/console.php`,
  `app/Support/Outbox.php`, `infra/docker/web.Dockerfile` (`/up`); tes `M15IdleGuardTest`. rest-api 309 tes / 3151.
- Workflow rilis: ekspresi `${{ 1000 + github.run_number }}` ditolak GitHub (tanpa aritmatika) → dihitung di shell.
  Run 39190119952 (branch `codex/m15-release-fix`): analyze, 219 tes, build, verifikasi v2 + sertifikat lulus;
  `rt05-takeda-staging-1004.apk` 63,8 MB, SHA-256 diverifikasi ulang di PC, sertifikat `dba8bc3f…069a`, package
  `tech.morriz.takeda`, versionCode 1004, tidak debuggable, `allowBackup=false`.
- Uji beban setelah deploy `6c7f864` (last_used_at mati): 844 request, 0 error, P95 total 781 ms (sebelumnya 928),
  semua endpoint API P95 702–989 ms (<1 dtk).

- Insiden staging (high, diperbaiki): setelah deploy `0717e51` outbox macet karena mutex `withoutOverlapping()` 24 jam
  tertinggal dari scheduler yang dihentikan di tengah run. `infra/scripts/m15-notify-latency.mjs` dari kondisi idle:
  notifikasi tidak muncul dalam 120 dtk (FAIL, 03:25 UTC). Dipulihkan `schedule:clear-cache`; perbaikan mutex pendek
  (ADR31 butir 7) + tes `M15IdleGuardTest` (mutex kedaluwarsa 5 menit). rest-api 310 tes / 3170.

- Staging `244a73c` (PR #45): notifikasi dari idle 6,3 dtk, aktif 44,4 dtk, ±2 menit pasca-deploy 50,1 dtk (≤60 ✓).
  Neon API: compute staging `idle`, `suspended_at` 04.15.02 UTC (±5 menit setelah aktivitas terakhir) — kuota aman.
  APK rilis per ABI (run 39191579464): arm64 22,4 MB terkirim ke pemilik, sertifikat = kunci rilis.
  Axe WCAG 2.1 A/AA staging 7 halaman (termasuk login CMS) desktop + 360 px: 0 pelanggaran; keyboard OK.
  Bukti: [docs/evidence/m15/REPORT.md](evidence/m15/REPORT.md).

- UAT tim pemilik 19 Okt malam (4 penguji, data staging; audit: 4 pengaduan, 2 pembayaran, 1 kas, usulan, agenda,
  registrasi; 0 error 5xx; rekonsiliasi cocok). Keluhan → hasil: (a) foto pengaduan tidak bisa diedit = batasan ADR21,
  diubah ADR32 (tambah/hapus selama diajukan); (b) kas admin layar putih = APK M10 lama memanggil `/cash/summary`
  (dipindah ADR26), APK M15 lulus `m15_finance_uat_test`; (c) batas unggah per akun semua profil (5 pengaduan, 25 foto/
  hari, 5 MB); (d) form usulan: crash jam selesai sebelum jam mulai dan usulan bertanggal lewat (regresi gagal pada kode
  lama, lulus setelah perbaikan). Branch `codex/m15-uat-fixes`, PR #51. rest-api 314 tes / 3211; mobile 226 tes.

- UAT putaran 2 (20 Okt, laporan tim poin B–F lulus; temuan → ADR33): ekspor CSV pembayaran/kas/rekap di aplikasi;
  tagihan rumah/warga baru langsung dibuat; *Mulai tagih* pakai pemilih bulan; blok wajib (rumah baru, akun utama);
  revisi permohonan akun tambahan (`perlu_revisi`); PDF/TXT usulan maks. 1 MB; CMS *Lihat arsip* + cache 15 dtk.
  Probe tanpa mutasi: seluruh payload editor CMS (8 konten) valid (409, bukan 422). Branch `codex/m15-uat-fixes-2`.
  rest-api 320 tes / 3255; mobile 229; website 15 + `test:preview` exit 0. Insiden: `artisan migrate --env=testing`
  tanpa `.env.testing` memakai `rest-api/.env` → migrasi aditif `2026_10_20_000100` ikut diterapkan ke Neon branch
  **dev** (bukan production/staging; tanpa ubah data); dicatat agar tidak terulang.
  PR #52 merge `71dc523`; staging `71dc523` Selesai 0 GAGAL (migrasi `perlu_revisi` jalan); APK rilis 1007
  (run 39361652243, versionCode 3007, sertifikat kunci rilis, SHA-256 `8186ac54…db4d`) diunggah sebagai versi baru di
  link Drive tim yang sama.

- Uji web 20 Okt (permintaan pemilik; [bukti](evidence/m15/web-20okt/README.md)): Vercel sama persis dengan `preview/`
  (21/21) dan `check-preview.mjs` terhadap Vercel PASS (105 kasus responsif, 45 a11y, editor demo, hero); staging API CMS
  21/21; UI CMS staging `website/scripts/cms-ui-live.mjs` 16/16 (edit artikel terbit → Terbitkan → tampil ±15 dtk;
  Arsipkan → *Lihat arsip*). Temuan E menunggu konfirmasi maksud pemilik.

- Rilis staging 1008 (20 Okt, [bukti](evidence/m15/release-1008/README.md)): temuan E dikonfirmasi dari data staging
  (foto sampul asli tersimpan dan terbit, website tetap SVG) → PR #55 merge 14.22 WIB (ADR33 butir 7); PR #50 (#46, #48,
  sebagian #47) digabung dengan `main`, lokal rest-api 321/321 + Flutter 230, merge `4376b44` 14.30; deploy staging
  14.30–14.32 0 GAGAL; APK 1008 (versionCode 3008) selesai 14.38, diunggah ke link Drive tim yang sama 14.42.
  Live: UI CMS 17/17 (termasuk foto sampul tampil), API CMS 21/21, Vercel 21/21, notifikasi 55,3 dtk. APK 1007 tidak
  sempat diuji tim (aktivitas terakhir 20 Okt 00.45 memakai 1006); uji tim berikutnya memakai 1008.

- **Serah terima sesi: [HANDOFF.md](HANDOFF.md)** — sisa gate M15, bug terbuka (#46–#48, PR #50 belum merge), pertanyaan
  untuk pemilik, runbook deploy/APK/Drive, dan jebakan lingkungan.

Belum: pemasangan APK rilis di HP pemilik (perlu uninstall APK debug sekali), uji Android nyata (kamera ditutup paksa, koneksi lambat, push), ulang uji beban setelah deploy + ukur Neon
dingin, UAT mitra (peserta nyata, tidak dikarang), privacy notice final (kontak/retensi dari pemilik/mitra), verifikasi
developer Android (identitas pemilik), aksesibilitas manual, latihan pindah PostgreSQL cadangan (ADR29, belum
diimplementasi).

## M14 — Website membaca API konten + CMS web nyata — 19 Oktober 2026: **passed** (lokal, CI, staging `08f2a1e`)

Branch `codex/m14-website-api`. Keputusan: ADR30.

File: `website/app/Support/SiteContent.php` (API → fresh 60 dtk → penanda gagal 30 dtk → last-good → JSON baked),
`website/resources/js/content-api.js` (repository HTTP + sesi cookie/CSRF), `website/resources/js/cms-preview.js`
(mode server: login, Simpan draf, Terbitkan, Arsipkan, pesan berhasil/gagal, 409), `website/resources/views/pengurus.blade.php`
(`data-cms-mode`), `website/scripts/export-preview.php` (boot kernel sebelum daftar path), `infra/compose.production.yml`
(`RT05_CONTENT_API` web → `http://api`), `rest-api/app/Http/Controllers/ContentController.php` (pratinjau foto statis 302),
tes `rest-api/tests/Feature/M14CmsWebTest.php`, `website/tests/Feature/{SiteContentApiTest,CmsServerModeTest}.php`.

Validasi lokal 19 Oktober 2026 (Postgres 17 lokal, bukan Neon):
- `php artisan test` rest-api: 306 tes / 3118 assertion lulus; `vendor/bin/pint --test` lulus (rest-api dan website).
- `php artisan test` website: 14 tes / 256 assertion lulus. `npm.cmd run build:preview` + `npm.cmd run test:preview` exit 0 (CMS demo, hero, a11y, tanpa error browser); preview tetap `data-cms-mode="demo"`.
- `npx @redocly/cli@2 lint docs/openapi.yaml` valid; `node infra/scripts/check-repo.mjs` OK; `git diff --check` bersih.
- E2E browser lokal (API + website + gateway satu origin di 127.0.0.1, DB lokal terpisah `rt05_m14e2e`, akun sintetis):
  belum login → dialihkan ke `/pengurus/masuk`; akun warga ditolak pesan generik; pengurus masuk; daftar dari API;
  artikel baru → Simpan draf (URL beralih ke ID server) → `/artikel` dan `/api/v1/public/articles/{slug}` 404 (draf terisolasi)
  → Terbitkan → halaman publik website menampilkan isi; album + unggah foto → muat ulang editor (foto dari server) → Terbitkan →
  halaman album + `/api/v1/public/media/{id}` 200 image/jpeg; foto statis album impor tampil lewat 302; Arsipkan → hilang dari daftar;
  perubahan dari perangkat lain → Simpan draf 409 dengan pesan, isian tetap; label "Terbit, ada perubahan belum terbit";
  API dimatikan → `/artikel` dan detail tetap 200 dari last-good, CMS menampilkan pesan server bermasalah; Keluar → `auth/me` 401.

CI PR #41 6/6 lulus, merge `08f2a1e`. Staging 19 Oktober 2026 ([LIVE_RESULTS](evidence/m14/LIVE_RESULTS.md)):
deploy immutable `08f2a1e` Selesai 0 GAGAL, 9 container sehat, web `RT05_CONTENT_API=http://api`;
`infra/scripts/m14-stage-check.mjs` **21/21 PASS** (sesi cookie + CSRF seperti browser: warga ditolak, tanpa CSRF 419,
origin asing 401, draf terisolasi, unggah foto, terbit → tampil di website browser lain ≤60 dtk, 409, arsip hilang,
keluar 401); drill `docker stop` api ±70 dtk → halaman website 200 ±40 ms dari last-good, API kembali healthy.

Gate ROADMAP M14: auth/CSRF/role deny ✓; draft isolation ✓; live server upload/publish ✓; API outage fallback ✓;
baseline navigasi/desain website (14 tes + `test:preview`) ✓. Keterbatasan: bukan production/UAT warga (M15),
shared hosting belum diuji, login UI staging dengan kata sandi tidak diketik agent (alur UI diperagakan pada stack lokal).

## Diagnosis jaringan MyRepublic — 18 Oktober 2026: **penyebab jalur dipersempit; perbaikan permanen belum**

Perluasan keluhan pemilik: portofolio PC `morriztech.cloud` juga gagal, bukan
hanya HP. Domain mengarah ke IP VPS RT05 yang sama, tanpa AAAA. Uji IPv4
Check-Host baru sekitar 23.58 WIB dari Jakarta/Singapura/Jerman: portofolio
3/3 HTTP 200 dan RT05 `/health/live` 3/3 HTTP 200, semuanya ke `187.77.113.136`.
PC rumah tetap IPv4 timeout; portofolio dipaksa IPv6 HTTP 200. Diagnosis kuat
ke jalur koneksi rumah ↔ Hostinger, lokasi operator penyebab belum pasti.
Percobaan WireGuard tidak berhasil; override dihapus, WARP kembali MASQUE
Connected/healthy. Pemilik meminta diagnosis ISP diutamakan, Cloudflare cadangan.

Pemeriksaan langsung dari PC pemilik dan SSH/panel Hostinger baca-saja:
WARP PC aktif, IPv4 ke staging timeout (juga tanpa WARP dengan DNS dilewati),
IPv6 melalui WARP `/health/live` dan `/health/ready` HTTP 200. Kontrol internet
umum IPv4 HTTP 200; DNS A/AAAA benar. Delapan container ber-healthcheck sehat,
gateway berjalan, HTTPS VPS sendiri IPv4/IPv6 normal. UFW inactive, tidak ada
aturan tambahan DOCKER-USER; panel Hostinger menunjukkan 0 firewall rule.
WARP diputus sementara untuk isolasi jaringan lalu dipulihkan dan diverifikasi
Connected/healthy serta `warp=on`. Bukan bukti lokasi persis gangguan di ISP/transit.

Pemilik menyatakan Wi-Fi rumah MyRepublic gagal, internet kafe berjalan, WARP
belum terpasang di HP. Uji WARP HP dan pemulihan jalur ISP masih menunggu hasil;
tidak mengklaim aplikasi HP sudah pulih. Tidak ada perubahan konfigurasi hosting,
DNS, database, atau kode aplikasi. Bukti, perintah, draf laporan ISP dan kandidat
proxy Cloudflare: [NETWORK_MYREPUBLIC.md](evidence/m14/NETWORK_MYREPUBLIC.md).
File perubahan hanya laporan tersebut dan PROGRESS; validasi dokumentasi
`node infra/scripts/check-repo.mjs` OK (895 berkas), `git diff --check` bersih.
M14 website tetap tahap aktif; diagnosis ini tidak menaikkan gate M14/M15/M16.
Catatan ini tertinggal tanpa commit di checkout lokal sejak 18 Okt; dimasukkan ke `main` apa adanya pada 27 Okt 2026
(branch `codex/m14-catatan-myrepublic`) sebagai riwayat. Staging kini diakses lewat WARP + AAAA (HANDOFF bagian 8).

## ADR29 — PostgreSQL cadangan aktif-pasif — 18 Oktober 2026: **keputusan dicatat; implementasi belum**

Pemilik meminta evaluasi deployment shared hosting untuk 100–200 pengguna dan anggaran ≤Rp500.000/tahun. Hasil evaluasi: storage
(<1 GB foto/tahun, DB <100 MB/tahun) dan RAM bukan hambatan. Risiko utama adalah kuota compute Neon Free (100 CU-hours; habis →
compute disuspend sampai bulan berikutnya). Sweep `rt05:shared-tick` tiap 900 detik membangunkan Neon walau idle (perkiraan ≈60
CU-hours/bulan), dan trafik siang bisa menambah sekitar 120. Pemilik memutuskan (P20): tetap PostgreSQL, tambah satu PostgreSQL gratis
di penyedia lain sebagai cadangan, risiko yang sepadan diterima, dan perawatan diserahkan ke agent. Dari lima opsi PostgreSQL yang punya
plugin di Claude (Supabase, Neon kedua, PlanetScale, Railway, Render), pemilik memilih **Supabase Free** karena gratis dan tanpa kuota jam
compute. Jeda 7 hari dimitigasi sinkron berkala + pemantau harian. Desain di ADR29 (DECISIONS.md).

| Berkas | Perubahan |
| --- | --- |
| docs/DECISIONS.md | P20, ADR29 |
| docs/SHARED_HOSTING.md | ringkasan ADR29, preflight #8, gate "Cadangan DB" |
| docs/ROADMAP.md | M15 latihan pindah/kembali, M16 cadangan aktif-pasif |

Belum: provision penyedia standby, kode pindah/kembali/sinkron/pemantau kuota, pengurangan sweep idle, tes, dan latihan staging.
Status cadangan DB: **blocked** sampai PoC penyedia dan tes pindah/kembali lulus. Hanya dokumen yang berubah; tidak ada akun dibuat,
deploy, atau DDL.

## M13 — Konten publik backend dan pengelolaan mobile — 17 Oktober 2026: **passed** (lokal, CI, staging `88c7302`)

Sebelumnya seluruh endpoint konten berstatus planned. Dibangun di branch `codex/m13-public-content` (ADR28).

| Gate ROADMAP M13 | Bukti |
| --- | --- |
| Impor ganda aman | `rt05:konten-impor` dua kali: 13 lalu 0 baru; suntingan pengurus tidak ditimpa |
| Draf tidak bocor | Draf/edit draf tidak muncul di daftar/detail publik; isi draf rahasia tidak ada di respons publik |
| Terbit hanya media siap | Media tidak ada → 422 MEDIA_NOT_READY; foto unggahan publik 404 sampai terbit dan lagi setelah arsip |
| Edit bersamaan 409 | Versi basi → 409 VERSION_CONFLICT (simpan dan terbit) |
| Snapshot stabil | Publik tetap versi terbit sampai diterbitkan ulang |
| Redirect slug | Slug lama 301 ke slug baru; slug lama tidak bisa dipakai konten lain; kembali ke slug lama sendiri boleh |
| Fakta diterima tetap | artikel/album salinan byte-identik website; deskripsi fasilitas kata per kata dari Blade; sekretaris/bendahara "Nama belum dipublikasikan"; album 17 Agustus tanpa tahun; urutan fasilitas sama |

Mobile pengurus: Lainnya → Konten website (Artikel/Album/Fasilitas/Profil) dengan editor draf, unggah foto + teks
alternatif, terbit/arsip berkonfirmasi, profil simpan = terbit. Tes menemukan tab "Profil" di luar layar 360 dp → tab
dibagi rata dengan skala label dibatasi 1,3×.

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara) | **303/303** (+7 `M13ContentTest`; uji kontrak planned disesuaikan karena konten kini implemented) |
| `vendor/bin/pint`; Redocly lint | bersih; valid tanpa peringatan |
| `flutter analyze`; `dart format --set-exit-if-changed`; `flutter test` | bersih; 0 changed; **216 lulus** (+9 `m13_content_admin_test`) |

PR #37 merged `aa72ce1` (CI 9/9). **Deploy staging blocked** 17–18 Oktober karena **jalur jaringan ISP PC pemilik**
ke rentang IP Hostinger (VPS `187.77.113.136` dan konsol `dci.hostingervps.com` 153.92.14.35) putus: dari PC SSH/HTTPS/
ping time out, traceroute berhenti setelah hop ISP `103.75.97.250`. **VPS sehat**: check-host.net Jakarta, Singapura,
Jerman → `/health/ready` 200 dan port 22 terbuka; panel Hostinger CPU 14%, memori 23%, tanpa event DDoS. Agen sempat
menyimpulkan proxy mati (alat cek eksternal agen juga ditolak oleh situs Hostinger lain yang sehat, jadi tidak valid) lalu
me-reboot VPS dari panel atas instruksi pemilik (18 Oktober 11.52 UTC). Reboot ternyata tidak perlu; semua layanan kembali
200. Skrip deploy M13 belum pernah dimulai. Setelah jalur pulih (atau lewat jaringan lain): deploy `aa72ce1`,
`php artisan rt05:konten-impor`, `node infra/scripts/m13-stage-check.mjs`.

**Pemulihan 18 Oktober:** akses PC lewat Cloudflare WARP + IPv6 VPS (alias `rt05-vps-v6`). Deploy `88c7302` 0 GAGAL, impor 13 lalu 0, cek live **14/14 PASS** ([LIVE_RESULTS.md](evidence/m13/LIVE_RESULTS.md)).

Belum (M14): website membaca API ini (saat ini website masih Blade/JSON statis), CMS web, konsumsi outbox untuk
invalidasi cache.

## M12 — Pembayaran offline, kas, koreksi, ekspor — 17 Oktober 2026: **passed** (lokal, CI, staging `337a8bb`)

Dibuka atas instruksi pemilik setelah M11. Kode pembayaran/kas/pembalikan sudah ada sejak jalur layanan-inti; M12
mengaudit terhadap gate ROADMAP dan TESTING FIN-1..18, lalu melengkapi (branch `codex/m12-payments-cash`, ADR27).

| Gate ROADMAP M12 / TESTING | Bukti |
| --- | --- |
| Seluruh FIN critical | FIN-1..8, 11, 13–15, 18 (FinanceTest, AsyncOutboxTest); FIN-9/10 dan pembalikan bersamaan (M12ConcurrencyTest); FIN-12 (AsyncOutboxTest antrean mati setelah commit); FIN-16/17 (M12FinanceTest) |
| Independent concurrency | 3 proses PHP terpisah: dua pengurus membayar tagihan sama dengan kunci berbeda → 1×201, 2×409 `CHARGE_ALREADY_PAID`; 3 pembatalan bersamaan → 1 sukses, 2×409, satu baris pembalikan |
| Timeout replay | 3 proses dengan Idempotency-Key sama bersamaan → satu posting, semua respons sukses memakai nomor bukti yang sama, satu reservasi |
| Partial/overpay ditolak | FinanceTest (tanpa tulisan sebagian) |
| Queue/provider gagal setelah commit | AsyncOutboxTest + M10 (push gagal tidak menyentuh event) |
| Reversal sekali | FinanceTest + konkurensi + rekonsiliasi bersih |
| CSV aman dan batas akses | Formula diberi prefiks; total ekspor kas = saldo ledger; warga 403 untuk tiga ekspor; jenis tak dikenal 404; `no-store`; audit `ekspor.csv` |

Ditambahkan: `rt05:rekonsiliasi-keuangan` + jadwal harian (VPS/shared); konfirmasi saldo negatif (422 → kirim ulang
dengan flag, BUSINESS_RULES); `dapat_dibalik` di daftar kas. Mobile pengurus: tombol **Batalkan** pembayaran yang
terlihat (sebelumnya tekan lama tersembunyi), kas manual bisa **Balik**, alasan minimal 5 karakter, konfirmasi bahaya,
dialog hasil, `showApiError`; Catat kas dengan dialog saldo negatif.

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara) | **296/296, 2917 assertion** (+5 `M12FinanceTest`, +3 `M12ConcurrencyTest`) |
| `vendor/bin/pint`; Redocly lint | bersih; valid |
| `flutter analyze`; `dart format --set-exit-if-changed`; `flutter test` | bersih; 0 changed; **207 lulus** (+8 `m12_finance_admin_test`) |

PR #35 merged `337a8bb`, deploy staging 0 GAGAL; rekonsiliasi data uji staging **0 ketidakcocokan** (saldo 605.000); cek live **7/7 PASS** ([LIVE_RESULTS.md](evidence/m12/LIVE_RESULTS.md)).
Keterbatasan: ekspor besar lewat worker/unduhan privat kedaluwarsa ditunda (skala RT kecil, ADR27). Warga tidak melihat
kas (ADR26). Uji HP pengurus untuk alur keuangan multi-bulan masuk UAT M15.

## M11 — Tarif, tagihan, tunggakan — 17 Oktober 2026: **passed** (lokal, CI, staging `0713226`)

Dibuka atas instruksi pemilik setelah M10 ditutup. Kode tarif/tagihan/catch-up sudah ada sejak jalur layanan-inti;
M11 mengaudit terhadap gate ROADMAP lalu melengkapi kekurangan (branch `codex/m11-dues`).

| Gate ROADMAP M11 | Bukti |
| --- | --- |
| Generator rerun/concurrent unique | `M11ConcurrencyTest`: 4 proses PHP terpisah (barrier advisory lock) membuat tagihan periode sama → total tepat 1 per rumah, rerun 0; UNIQUE(rumah_id, periode) + insertOrIgnore |
| Tarif lama stabil | Snapshot `nominal_tagihan`; tarif baru tidak boleh untuk periode yang sudah ditagih (422); FinanceTest + M11DuesTest |
| Tidak menagih sebelum mulai | `mulai_tagih` + `tagihan_aktif`; FinanceTest |
| Riwayat 12 bulan | `M11DuesTest`: 15 bulan lintas tarif 70.000→75.000; `?bulan=3` tetap 12 |
| Transparansi kode rumah tanpa PII | FinanceTest; rekap pengurus juga tanpa nama/email |
| Warna + label | StatusChip lunas hijau/belum merah dengan label teks dan ikon; tes skala 2,0 |
| Jadwal bulanan dan slot pengingat | VPS `dailyAt 00:10` + catch-up; shared jatuh tempo per tanggal WIB (M10); pengingat iuran dedup per tagihan+tanggal |

Ditambahkan: `GET /admin/dues-recap` (rekap bulanan per kode rumah, tunggakan bulan sebelumnya, tanggal bayar);
**bug diperbaiki**: tarif kedua untuk bulan yang sama sebelumnya 500 (unique violation) → 409 `RATE_PERIOD_EXISTS`,
termasuk simpan bersamaan. Mobile pengurus: Keuangan → **Rekap** (navigasi bulan, angka server, tombol "Buat tagihan
yang belum ada" dengan konfirmasi/alert) menggantikan tab Transparansi pengurus; Lainnya → **Tarif iuran** (tarif
berlaku, riwayat, form tarif baru bulan depan s.d. 24 bulan, bulan terpakai tidak bisa dipilih, konfirmasi, dialog hasil,
error server di field).

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara) | **288/288, 2834 assertion** (+3 `M11DuesTest`, +1 `M11ConcurrencyTest`) |
| `vendor/bin/pint`; Redocly lint | bersih; valid |
| `flutter analyze`; `dart format --set-exit-if-changed`; `flutter test` | bersih; 0 changed; **199 lulus** (+7 `m11_dues_admin_test`) |

PR #33 merged `0713226`, deploy staging 0 GAGAL, cek live hanya-baca **7/7 PASS** ([LIVE_RESULTS.md](evidence/m11/LIVE_RESULTS.md)).
Tidak termasuk (ROADMAP): mencatat uang nyata (M12). Tidak membuat tarif sintetis di staging karena tarif tidak bisa
dihapus dari riwayat.

## Revisi iuran/kas — 17 Oktober 2026 (branch `codex/m10-kas-pengurus`, ADR26)

Instruksi pemilik saat uji HP M10: kas RT tidak boleh terlihat warga; tab Iuran warga menampilkan iuran sendiri lebih
dulu; transparansi warga tetap ada (permintaan Ketua RT) tetapi tersembunyi secara bawaan dan dibuka atas pilihan.
Server: `GET /cash/summary` → `GET /admin/cash/summary` (pengurus; warga 403, path lama 404). Mobile: tab Iuran warga
tanpa sub-tab Kas, transparansi tidak diminta ke API sebelum warga menekan "Lihat transparansi iuran" dan
mengonfirmasi; bisa disembunyikan lagi. Tes skala teks 2,0 menemukan **bug lama**: label status di riwayat tagihan dan
transparansi meluber di layar 320–360 dp (ListTile) → diganti tata letak Wrap.

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara) | **284/284, 2778 assertion** (+1 akses kas pengurus-only) |
| `vendor/bin/pint`; `flutter analyze`; `dart format --set-exit-if-changed` | bersih |
| `flutter test` | **192 lulus** (+4 `dues_privacy_test`: urutan, tanpa kas, transparansi tidak dimuat sebelum diminta, batal/sembunyikan, skala 2,0 di 360/320) |

Uji HP M10 (staging `a86a497`, HP pemilik, akun warga sintetis): lihat penutupan M10 di bawah. Saat uji juga ditambahkan
panduan "Agar notifikasi tidak terlewat" (baterai/mulai otomatis) di Pengaturan notifikasi.

## Penutupan M10 — 17 Oktober 2026: **passed** (staging sintetis)

Project Firebase `rt05-takeda` dibuat di akun pemilik (Spark, Analytics mati, 2-Step Verification diaktifkan pemilik).
Nilai klien di GitHub repository variables, service account di env privat staging (base64, mode 600). PR #30, PR #31
(compose meneruskan `FCM_CREDENTIALS_BASE64`; pola `.gitignore` kunci Firebase diperbaiki), deploy staging `a86a497`
(0 GAGAL, `push_configured=true`). Uji di HP Android pemilik: [ANDROID_RESULTS.md](evidence/m10/ANDROID_RESULTS.md).

| Gate ROADMAP M10 | Bukti |
| --- | --- |
| HP foreground/background/terminated | HP nyata: alert; notifikasi → ketuk → detail; ditutup ±40 dtk → ketuk → detail |
| Permission denial | HP nyata: "Diblokir" + panduan, layanan dan inbox tetap |
| Stale/unauthorized deep link aman | API 404 + widget "tidak lagi tersedia" + validasi data push |
| Timezone | Tes lokal (zona wajib, UTC, ICS, Calendar, tanggal bayar WIB) |
| Reminder dedup/changed/downtime | Tes lokal |
| Provider gagal tidak menghapus event | Tes lokal (404/503/tanpa kredensial); staging: 11 akun tanpa HP "dilewati", event selesai |

Keterbatasan: satu HP, bukan UAT/production; profil shared belum di host nyata (M03/M04 blocked); APK debug diblokir
Play Protect → rilis warga tanpa Play Store mensyaratkan kunci rilis tetap dan verifikasi developer Android (M15/M16);
sebagian merek Android menahan push setelah aplikasi digeser (panduan di aplikasi). Pengumuman uji diarsipkan.

## M10 — Agenda, pengumuman, inbox, push — 17 Oktober 2026 (branch `codex/m10-community-push`)

Instruksi pemilik 17 Oktober: mulai M10 dan **jangan mengandalkan VPS**; target shared hosting, VPS opsi terakhir,
"buat fleksibel". Status **in_progress**: kode, tes lokal, dan kontrak selesai; FCM nyata dan uji HP **blocked**
menunggu project Firebase pemilik. Keputusan teknis: [ADR25](DECISIONS.md).

Yang dibangun:

- Push FCM HTTP v1 tanpa paket/daemon (Laravel HTTP + ext-openssl), jalur sama di shared (antrean database setelah
  response + tick cron) dan VPS (Redis + worker). Tanpa kredensial: inbox saja, `push_status=dilewati`.
- Job `SendPush` setelah inbox commit: preferensi per jenis, akun aktif dengan sesi mobile berlaku, batch 50 dan
  paralel 20, token UNREGISTERED dihapus, 429/5xx release dengan backoff, gagal tidak menyentuh event/inbox,
  `rt05:push-recover`.
- `PUT/DELETE /devices/{id}` (implemented): token terenkripsi, terikat token Sanctum (logout menghapus), pindah
  akun tanpa duplikat, akun menunggu boleh mendaftar.
- Pengingat H-1: jendela 24 jam, catch-up setelah downtime, dedup kunci baris, dilewati bila sudah diberi tahu,
  pengingat basi tidak membuat inbox. `agenda.diubah` untuk perubahan waktu/lokasi.
- Zona waktu: waktu agenda wajib berzona; **bug ditemukan dan diperbaiki**: (1) `Present::ts` memberi jam WIB
  berlabel `Z` pada respons create/update (model belum dimuat ulang); (2) tanggal bayar/kas `before_or_equal:today`
  memakai tanggal UTC sehingga pukul 00.00–07.00 WIB pembayaran bertanggal hari ini ditolak (tes Finance gagal saat
  dijalankan 06.12 WIB). Keduanya punya tes regresi.
- Jadwal shared catch-up: task dicek tiap tick dan jalan bila jatuh tempo (cache file, tanpa query saat idle);
  sebelumnya `hourly`/`dailyAt` terlewat bila cron 15 menit terlambat.
- `rt05:siaran-sistem` untuk notifikasi kebijakan/pembaruan aplikasi.
- Mobile: `firebase_messaging` opsional lewat `--dart-define`; izin Android 13; foreground alert; ketukan
  background/terminated → inbox → detail via API; tautan basi/tidak berhak "tidak lagi tersedia"; Pengaturan
  notifikasi (status izin + preferensi); inbox membuka agenda/pengumuman/iuran; pengurus Agenda & pengumuman
  (buat/ubah/arsipkan, waktu selesai, konfirmasi, dialog hasil, error per field). CI menerima variabel
  `FIREBASE_*` tervalidasi.

| Perintah | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara, bukan Neon) | **283/283, 2768 assertion** (+13 `M10CommunityPushTest`, +1 Finance zona waktu, +1 shared inbox+push setelah response) |
| `vendor/bin/pint`; `npx @redocly/cli@2 lint docs/openapi.yaml` | bersih; valid |
| `flutter analyze`; `dart format --set-exit-if-changed lib test`; `flutter test` | No issues; 0 changed; **188 lulus** (+12 `m10_notifications_test`) |
| `node infra/scripts/check-mobile-build-config.mjs --self-test`; `node infra/scripts/check-repo.mjs` | OK; OK |

Gate ROADMAP M10:

| Gate | Status |
| --- | --- |
| Timezone | Tes lokal: tanpa zona 422, `+07:00` disimpan/ditampilkan benar, ICS UTC, Google Calendar `ctz=Asia/Jakarta`, tanggal bayar WIB |
| Reminder dedup / changed agenda / downtime | Tes lokal lulus (lihat di atas) |
| Provider gagal tidak menghapus event | Tes lokal (404/503/tanpa kredensial) lulus |
| Permission denial | Widget test (layanan tetap, panduan); HP nyata belum |
| Stale/unauthorized deep link aman | Tes API 404 + widget "tidak lagi tersedia" + validasi data push; HP nyata belum |
| Shared inbox ≤60 detik | `SharedRuntimeTest`: inbox+push selesai di `terminate` tanpa cron; host shared nyata belum |
| HP foreground/background/terminated, FCM nyata | **blocked**: butuh project Firebase pemilik |

Blocker (tidak ditebak): project Firebase Spark (gratis) dengan app Android `tech.morriz.takeda`; nilai klien
`FIREBASE_*` sebagai GitHub repository variables; service account JSON di env privat server (bukan Git). Uji HP
memakai HP pemilik via adb (bukan emulator, atas permintaan hemat RAM). Belum di-deploy ke staging.

## Usulan kegiatan warga — 16 Oktober 2026 (PR #27, merged dan staging)

Instruksi pemilik 16 Oktober: warga mengajukan kegiatan (contoh "Badminton bersama di lapangan RT 05") lewat form
dengan dokumen pendukung; pengurus menyetujui; **persetujuan langsung menjadi agenda resmi dan semua warga aktif
menerima notifikasi**; setiap tombol aksi wajib punya alert sukses/gagal yang jelas. Requirement:
[USULAN_KEGIATAN.md](USULAN_KEGIATAN.md) (BR23, ADR24 direvisi). Bukan penutupan M10; FCM tetap belum ada.

Perubahan dari draf Cursor 15 Oktober: form bertambah jenis, perkiraan peserta, kebutuhan dari RT, dan pernyataan
penanggung jawab; batas waktu (≥24 jam, ≤12 jam durasi); persetujuan langsung membuat agenda (endpoint `schedule`
dihapus); tolak persetujuan untuk tanggal lewat; lampiran TXT; tautan unduh bertanda tangan 5 menit; peringatan
jadwal bentrok untuk pengurus; notifikasi perbaikan ke pengurus; standar alert seluruh aplikasi (`showMessage`
berjenis, `showApiError`, `confirm`, `showResultDialog`); dropdown jenis meluber 23 px di 360 dp diperbaiki.

| Perintah (branch `cursor/usulan-kegiatan-90bf`, di-rebase ke main `54a6500` yang sudah memuat M09) | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara, bukan Neon) | **268/268, 2636 assertion** (260 main + 8 `ActivityProposalTest`) |
| `vendor/bin/pint --test`; `npx @redocly/cli@2 lint docs/openapi.yaml` | passed; valid |
| `flutter analyze`; `dart format --set-exit-if-changed lib test`; `flutter test` | No issues; 0 changed; **176 lulus** (termasuk 8 tes alur usulan/alert dan 4 tes aturan form) |
| `node infra/scripts/check-repo.mjs` | OK (842 berkas) |

PR #24 (M09) merged `54a6500`; **PR #27 merged `ed6fc53`** (16 Oktober). Staging di-deploy `ed6fc53` (migration
additive `jobs` dan tabel usulan DONE, 0 GAGAL, 9 container sehat). Uji API live sintetis
`infra/scripts/usulan-stage-acceptance.mjs`: **24 kasus, 50 assertion PASS**, notifikasi 42 dtk
([LIVE_RESULTS.md](evidence/usulan/LIVE_RESULTS.md)). Belum: uji Android nyata (ditunda atas permintaan pemilik
agar hemat RAM) dan push FCM (M10). Nama git global pemilik diperbaiki menjadi `morrispes5`.

## Penyesuaian shared hosting — 15 Oktober 2026

Status tambahan M03/M04: **in_progress**, live **blocked**. Branch `codex/m03-shared-hosting-profile` dari `840cf09`. M07/M08 tetap passed pada baseline VPS. Dokumen branch PR24 menyatakan M09 gate staging passed, tetapi PR masih terpisah; tidak mengubah penerimaan main atau merge PR tersebut.

Koreksi antrean dan email reset (branch `cursor/shared-job-mail-90bf`, masih profil shared): job database termasuk email reset didaftarkan ke pengurasan setelah response, jadi tidak menunggu cron 15 menit. Heartbeat `shared-tick` tetap ditulis hanya setelah tick selesai; umur sehat bila env kosong adalah 900+300 detik. Tanpa `pcntl`, `--timeout` dipasang 0 dan `--max-time` tetap antar-job; yang dipasang adalah batas SMTP/soket/`statement_timeout`/CPU 20 detik, bukan penghentian paksa. Tes `SharedRuntimeTest` memakai `Kernel::handle` lalu `terminate` tanpa `rt05:shared-tick` dan tanpa sleep.

| Perintah | Hasil |
| --- | --- |
| `php vendor/bin/pint --dirty` (rest-api) | lulus |
| `php artisan test` (Postgres lokal `rt05_test` 127.0.0.1:5432, bukan Neon) | **245/245, 2311 assertion** |
| `node infra/scripts/check-repo.mjs` | OK (804 berkas) |

Bukan bukti hosting, inbox SMTP, atau Neon produksi.

Lingkup: ADR23, penyesuaian roadmap/PRD/runbook, queue PostgreSQL additive, tick cron yang hemat DB, konfigurasi media profil shared, dan tes regresi terfokus. Default VPS tetap. Bukti pemeriksaan dan blocker dicatat di [SHARED_HOSTING.md](SHARED_HOSTING.md). Belum menjalankan deploy/DDL pada Neon, mengubah DNS, membeli hosting, mengirim email, atau memasukkan data warga nyata.

Penyesuaian susulan (konteks diskusi hosting 14–15 Oktober): jalur utama profil shared adalah kerja setelah response, cron 15 menit hanya jaring, foto ditranskode di proses yang sama, dan kuota harian 5 pengaduan / 25 foto diberlakukan. Neon Free yang dicek ulang adalah 1 GB/project (bukan 0,5 GB). R2 tetap opsional karena aktivasi meminta metode pembayaran. Paket Resend HTTP belum dipasang. Hosting tetap belum dibeli dan belum diuji. `php artisan test` lokal **242/242, 2272 assertion**; `pint --test` lulus. Bukan bukti live.

Updated: 13 Oktober 2026 (malam WIB, M09).

## Penutupan M09 — 13 Oktober 2026

M09 (aspirasi) **passed** untuk staging sintetis (gate teknis) atas instruksi pemilik untuk lanjut ke M09
dan menyelaraskannya dengan PRD, dokumen `.md`, dan capstone. PR #24, source `617e179`. Rincian di
[evidence/m09/REPORT.md](evidence/m09/REPORT.md).

| Perintah / pemeriksaan | Hasil |
| --- | --- |
| `php artisan test` (Postgres 17.10 sementara, bukan Neon) | **245/245, 2414 assertion** (15 tes M09 baru) |
| `vendor/bin/pint --test`; `npx @redocly/cli@2 lint docs/openapi.yaml` | passed; valid |
| `flutter analyze`; `dart format --set-exit-if-changed lib test`; `flutter test` | No issues; 0 changed; **164 lulus** (7 tes M09 baru) |
| `node infra/scripts/check-repo.mjs` | OK (800 berkas) |
| CI head `617e179` | seluruh check SUCCESS; APK dev gagal sekali (`sdkmanager` runner), lulus pada rerun job yang sama |
| Rollout staging `617e179` (SSH, hanya project `rt05-staging`) | `Selesai`, 0 GAGAL, "Nothing to migrate", 9 container sehat, ready |
| `infra/scripts/m09-stage-acceptance.mjs --execute` (`Sintetis M09 F21B1E`) | **48 kasus, 138 assertion**; [ringkasan](evidence/m09/m09-live-summary-617e179.json) |
| Android emulator Pixel 8a, APK CI `38415151167` | SHA-256 `56a45751…0305` cocok; [ANDROID_RESULTS.md](evidence/m09/ANDROID_RESULTS.md) |

Rebase 16 Oktober 2026: riwayat Git ditulis ulang pada 15 Oktober (identitas commit), sehingga SHA
`617e179`/`ccebb9b` di atas kini bernama `148b2d6`/`719c70a` dengan isi yang sama. PR #24 di-rebase ke `main`
baru (profil shared hosting PR #25/#28). Hasil lokal setelah rebase: backend **260/260, 2492 assertion**
(245 main + 15 M09), Flutter **164**, Pint/analyzer/format/Redocly/check-repo lulus.

Cacat yang ditemukan lalu ditutup: respons aspirasi tanpa `archived_at` (pengurus tidak melihat banner arsip),
filter `status` tidak valid diterima, OpenAPI aspirasi generik, teks layar bernada pengaduan, judul terpecah
pada skala teks 2,0 (temuan M08). Selisih capstone (anonimitas aspirasi, tiga status, kolom `versi`) dicatat di
CAPSTONE_ALIGNMENT.md dan ADR22. Konfirmasi hanya sesudah commit dibuktikan juga di Android saat offline
(tanpa konfirmasi palsu, isian tetap, tanpa duplikat).

Keterbatasan: Google Doc native M09 belum dikerjakan (menunggu konfirmasi pemilik; bukan gate ROADMAP);
preferensi notifikasi per jenis dan push FCM menunggu M10; pemulihan draf kamera/proses ke M15; bukan
production, perangkat fisik, atau UAT mitra; insiden credential historis tetap terbuka untuk M16.
M10 tidak dibuka.

## Penutupan M08 — 13 Oktober 2026

M08 **passed** untuk staging sintetis atas instruksi pemilik (verifikasi ulang,
uji emulator, bagian Drive, lalu commit dan merge PR #23). Source runtime
`6b6987c`; head PR `a3d80e5` hanya mengubah script uji live. Bukti baru
dikumpulkan pada hari yang sama; rincian di
[evidence/m08/REPORT.md](evidence/m08/REPORT.md).

| Perintah / pemeriksaan | Hasil |
| --- | --- |
| `php artisan test` (rest-api, Postgres 17.10 sementara di scratchpad, bukan Neon) | **230/230, 2233 assertion** |
| `vendor/bin/pint --test`; `npx @redocly/cli@2 lint docs/openapi.yaml` | passed; valid |
| `flutter analyze`; `dart format --set-exit-if-changed lib test`; `flutter test` | No issues; 0 changed; **157 lulus** |
| `node infra/scripts/check-repo.mjs` | OK (776 berkas) |
| `gh pr checks 23` pada head `a3d80e5` | seluruh CI SUCCESS (API, Infra, Mobile verify + APK dev/staging, Repo, Vercel) |
| SSH baca-saja ke staging | semua image `rt05-*:6b6987c…`, container sehat, `/health/ready` ready |
| `infra/scripts/m08-stage-acceptance.mjs --execute` (run `Sintetis M08 615CCB`) | **42/42 kasus, 130 assertion**; foto siap 4 dtk. [Ringkasan](evidence/m08/m08-live-summary-rerun-615CCB.json) |
| Android emulator Pixel 8a, APK staging CI run `38398695961` | SHA-256 `f78f3140…5967` cocok `.sha256`; alur lengkap lulus ([ANDROID_RESULTS.md](evidence/m08/ANDROID_RESULTS.md) putaran 2) |
| Drive native | Bagian M08 disisipkan ke panduan dan laporan existing, dibaca ulang; lihat [DRIVE_DRAFT.md](evidence/m08/DRIVE_DRAFT.md) |

Kecocokan PRD (FR07, FR08, FR21, BR08) dan anonimitas: tabel di REPORT.md.
Drill worker-media diulang (hanya container `rt05-staging-worker-media-1`
dihentikan 13:42:21 UTC dan dijalankan lagi 13:43:23 UTC); foto `diproses`
lalu `siap`. Emulator dijalankan headless dengan RAM 2 GiB dan GPU host
karena RAM bebas PC hanya sekitar 1,8 GB; kamera tidak dimatikan Android
pada putaran ini.

Keterbatasan yang tetap: foto tidak dapat ditambah setelah laporan dibuat
(ADR21); pemulihan draf bila Android menutup aplikasi saat kamera terbuka
ditunda ke M15 (keputusan pemilik); judul panjang pada skala teks 2,0 terpecah
di tengah kata (teks tidak terpotong); push FCM menunggu M10; bukan production
atau UAT mitra; insiden credential historis tetap terbuka untuk M16. Data uji
sintetis tertinggal di staging (laporan putaran ini, beberapa diarsipkan).
Staging tidak di-deploy ulang. M09 tidak dibuka.

## Pembukaan M08 — 14 Oktober 2026 (instruksi pemilik)

*Catatan: status di bagian ini adalah checkpoint; hasil akhirnya ada pada
Penutupan M08 di atas.*

Instruksi pemilik terbaru ("biarkan Claude cooking") menggantikan catatan
sebelumnya untuk berhenti sesudah M07. Codex menyerahkan M08 ke Claude lewat
handoff terminal langsung (bukan dispatch Orca; capability M07 lama dicabut).
Branch `codex/m08-complaints-media` dari `80d8180`. Lingkup hanya M08; M09
tidak dibuka otomatis.

Checkpoint 13 Oktober (UTC): source `6b6987c` (PR #23). Lokal backend
**230/230, 2233 assertion**, Flutter **157**; seluruh CI SUCCESS pada
`d790ec2` dan `6b6987c`. Staging di-deploy additive (migrasi foto M08), API
live **42/42, 130 assertion**, drill worker-media berhenti/jalan, Android
(izin kamera tolak/izin, galeri, foto diproses→siap, 409 draf tetap, anonim,
pengurus, arsip, inbox). Penerimaan menemukan bug label notifikasi status
yang terlambat; diperbaiki dan dibuktikan ulang. **Drive native BLOCKED**:
connector Google Docs tidak tersedia; draf di evidence/m08/DRIVE_DRAFT.md,
Doc existing tidak diubah. Status tetap in_progress sampai coordinator/
pemilik menerima dan bagian Drive selesai. Rincian
[evidence/m08/REPORT.md](evidence/m08/REPORT.md). M09 tidak dibuka.

## Penutupan M07 — 13 Oktober 2026

Coordinator menerima **M07 passed**, sesudah M06 passed/PR21 merged.
Source dan image staging `979634fb7ae847f6c743f0ae7e11ec575b1fe722`:
220 tes backend/2125 assertion, 152 tes Flutter, seluruh sembilan CI SUCCESS.
Migrasi additive/backfill idempotent diterima; API live **77/77 kasus,
327/327 assertion**. APK checksum cocok; Android nyata membuktikan tambah
anggota, 409 mempertahankan isian/resubmit sekali, tambahan read-only,
pending terbatas, serta pengurus membuat keluarga/hunian. Tampilan error
diterima pada320dp/skala2. [Laporan lengkap](evidence/m07/REPORT.md).

Native Drive existing dibaca kembali: **31 gambar/4 tabel**, PDF37halaman;
laporan native5halaman. Lima diagram M07 dan lima layar Android ditambahkan;
halaman bukti konflik/pending dan laporan akhir dirender tanpa terpotong.
Kartu rumah perlu muat ulang sesudah membuat keluarga dan badge notifikasi
terpotong pada skala2 dicatat sebagai keterbatasan kecil. Penerimaan ini
untuk staging sintetis/emulator, bukan production atau UAT mitra.

Semua dispatch worker root selesai/dilepas; terminal Grok user_takeover dan
Claude external_terminal dipertahankan. Mailbox Orca kosong. Bukti akhir
dicommit terpisah; source rest-api/mobile/website sama dengan runtime yang
diterima. PR22 diselesaikan setelah CI head bukti lulus. Tidak membuka M08.

## Checkpoint historis M07 — 13 Oktober 2026

Checkpoint source final: backend **220/220, 2125 assertion** sesudah koreksi
akses bersamaan/backfill; Flutter **152 tes**, analyzer/formatter lulus dengan
capability household terbaru dan teks error benar-benar diperiksa pada320px/
skala2. Worker source selesai; CI/staging/Android tetap gate berikutnya.
Pemilik menyoroti penggunaan limit; root membatasi sisa kerja ke CI/deploy/
demonstrasi, tanpa review baru. Pilihan inbox Gmail utama dikonfirmasi pemilik
05:45UTC dan tidak mengulang uji M06 yang sudah lulus.

Source dipush `979634fb7ae847f6c743f0ae7e11ec575b1fe722`, PR #22 draft.
API CI38353725706, infra38353725776, mobile verify dan hygiene SUCCESS;
dua debugAPK masih dibangun saat checkpoint. Claude source/helper terminal
direuse ke `task_3201aad6b734`/`ctx_3781b7e77d8d` untuk rollout SHA dan
77kasus live melalui API sintetis. Rollout API dapat berjalan sesudah cek
API/infra/mobile-verify hijau sambil APK dibangun; uji perangkat menunggu
artefak staging SUCCESS dan checksum cocok. Tidak memakai production.
Release Grok final `ctx_979b8b302587` mengembalikan retained/user_takeover;
root mempertahankan terminal pengguna dan tidak menutupnya. Diagram Drive
native26gambar/4tabel, PDF32halaman; userflow/ERD dirender tanpa terpotong.

Checkpoint live: seluruh9CI termasuk dev/stagingAPK SUCCESS. Artefak staging
run38353725721 cocok SHA256 `6210638aadaa6bcb791ad414d9fa4849e02135f684c250bb1c731eee8d322297`.
Rollout979634f selesai06:12UTC, migration additive DONE, runtime DML rollback0/
DDL ditolak, direct job terisolasi, heartbeat4/4, env/volume/unrelated tetap.
Backfill ulang0/0 idempotent. Live API06:14:12–06:15:10 **77/77,327/327 PASS**
melalui HTTP nyata; tidak ada429 atau resume. Pengisian tagihan periode berjalan
menyentuh rumah staging aktif yang semuanya sintetis; M06 fixture tidak diubah.
Terminal Claude direuse ke Android `task_767258d6330a`/`ctx_999485d251a5`.
APK173MB terpasang setelah hanya aplikasi RT05 uji lama dicopot, cache Android
trim, lalu emulator owned Pixel8a menggunakan1536MiB. Tidak wipe userdata/
instal ulang aplikasi lain; size960x2133/density480=320dp, aplikasi STAGING.
Android merupakan gate terakhir sebelum penerimaan M07 coordinator.

- M06 ditutup pada commit `8eae8fc`, seluruh CI SUCCESS; PR #21 merged ke
  main `bc57b4fa5f5d52f500fa3a81ece8b37c083c5e63`. Branch aktif
  `codex/m07-resident-data` berasal dari main tersebut. Staging tetap M06
  `26a0b7e` sampai source M07 direview, dicommit dan CI lulus.
- Claude `task_7fddc750520f` / `ctx_e158a2b66bd5` menyelesaikan schema
  membership/link additive, backfill tanggal lama NULL, transaksi pendataan,
  kontrak API/OpenAPI/ERD. Laporan lokal: 212 tes / 2075 assertion PostgreSQL,
  Pint dan Redocly lulus. Worker selesai dan dilepas; review akses bersamaan
  diteruskan melalui `task_80f00e321932`. Belum bukti live M07.
- Grok tahap pertama 137 tes/analyzer lulus, tetapi beberapa aksi pengurus belum
  terpasang. Ownership terminal dialihkan ke `task_e7f9aa4f88e7` /
  `ctx_a5d09cdb5e3e` untuk melengkapi seluruh aksi, pagination, dan menjaga
  isian saat konflik versi. Root memegang Git/CI/deploy dan penerimaan perangkat.
- Follow-up Grok melengkapi aksi pengurus/pagination (146 tes/analyzer lulus),
  worker dilepas. Review root masih menemukan capability dari profil sesi
  yang dapat basi dan tes teks hanya memeriksa konfigurasi; task final
  `task_6d3d210196a6`/`ctx_979b8b302587` memperbaiki hak dari household terbaru
  dan memeriksa RenderParagraph/error pada320px/skala2 sebelum source freeze.
- Kimi menyelesaikan koreksi SMTP melalui task final `task_c22deef1be1a` /
  `ctx_68e40a169e90`; worker_done valid diterima dan terminal dilepas. Dua laporan
  dari dispatch sebelumnya ditolak karena capability dicabut, bukan gate baru.
  Panduan native Drive dibaca kembali: 21 gambar (11 diagram, 10 layar nyata),
  4 tabel. Diagram reset dan bukti browser/Android diperbarui dalam file existing;
  laporan native juga mendapat checkpoint M06 passed/M07 aktif. PDF dirender
  untuk memeriksa dua bukti baru; PDF akhir26halaman, halaman25/26 terbaca,
  halaman kosong akhir dibuang. DOCX historis
  tidak diklaim tersinkronisasi dengan native Doc.
- Kimi M07 provider403/limit5jam sebelum menulis output; terminal failed dilepas.
  Draft cadangan Claude `task_5a7d5ffb93eb`/`ctx_821e42a4cd20` menghasilkan
  5 PNG+prosa. Root meminta diagram pendamping dengan huruf minimal44px untuk
  halaman native425pt (detail teknis ukuran penuh tetap ditautkan), melalui
  reuse terminal `task_4eba058596a5`/`ctx_a7d0690c2d67`. Draft bukan gate live.
- Google Stitch edit mengembalikan koreksi teks/DOM pada referensi existing
  `e267c2b12d8b4021861da1cda87716e8`, tetapi screenshot/HTML unduhan masih
  menampilkan artefak lama saat diperiksa. Asumsi pending-primary/JWT/logo
  buatan tidak diterapkan; Grok mendapat aturan yang benar dan menjaga brand
  Flutter existing. Rancangan tidak menggantikan penerimaan aplikasi.

Kontrak [M07](evidence/m07/CONTRACT.md), hasil [Claude](evidence/m07/CLAUDE_RESULT.md)
dan [Grok](evidence/m07/GROK_RESULT.md). Gate pada checkpoint ini masih
menunggu live; hasil akhirnya **passed** sesuai penutupan di atas.

## Penutupan M06 — 13 Oktober 2026

- Coordinator menerima **M06 passed** pada runtime26a0b7e, byte aplikasi sama
  dengan HEAD2dfe4ba yang seluruh CI-nya SUCCESS: API184/1679, Flutter117/
  duaAPK, infra. Bukti52alur akun/17mekanika reset dan Android sebelumnya tetap.
- Key Resend khusus RT05 dibatasi Sending/domain terverifikasi. Claude mengubah
  hanya MAIL_* staging dan recreate API/worker-default pada tag yang sama,
  tanpa build/migration. DB/APP_KEY/Redis, ID service lain dan volume tetap.
  Recycle alami worker media/exports per jam bukan restart tambahan oleh task.
- Inbox lama tidak dapat diakses dari sesi tersedia; coordinator memakai Gmail
  pemilik yang terhubung sebagai default uji yang diumumkan setelah kesempatan
  memilih. Fixture/akun lama dipertahankan privat. Kontak resmi RT tidak berubah.
- **INBOX A02:53:25UTC**, tautan email asli/Chrome reset sukses; verifier A4/4:
  bearer lama401, sandi lama422, sandi baru200, kode ulang422. Fragment hilang.
- Android meminta kode03:09:56.910UTC; **INBOX B03:10:10UTC**, reset03:20:24.104,
  login Beranda03:22:55.348. Verifier B **4/4 PASS03:29:00.769UTC**. B awal dari
  helper digantikan; tidak dihitung sebagai reset akhir. Empat job DONE, nol
  FAIL/exception/pola kode atau fragment pada log yang diperiksa.
- Claude task_e6babca81a7e/ctx_0ec47366d23f dan Grok task_86000e8c6e85/
  ctx_13987cde954b completed; release mempertahankan terminal existing. Wait
  background Claude sempat dihentikan karena RAM PC kritis; root melanjutkan
  verify B langsung. Ini bukan kepastian penyebab penutupan CLI sesi sebelumnya.
- [INBOX_ACCEPTANCE.md](evidence/m06/INBOX_ACCEPTANCE.md) dan laporan/screenshots
  aman menjadi bukti penutupan. M07 boleh dimulai sesudah checkpoint tersimpan;
  belum terimplementasi. Insiden credential historis tetap open untuk M16.

## Pemulihan sesi12 Oktober malam — M06 lalu M07

- Pemilik meminta Claude Code backend/database, Grok mobile/build/infra,
  Codex koordinasi/Chrome, Kimi dokumentasi manusia di Drive. Otorisasi akun
  existing GitHub/Vercel/Drive/VPS Hostinger tercatat sebagai P19. Run Orca
  `run_d783036e0906`; tidak mengulang provisioning fondasi atau mereset data.
- Preflight konsol root srv2030339: Linux6.8.0-139, disk /opt tersedia79G,
  MemAvailable5454MB, env staging mode600, service existing sehat. Script
  immutable SHA256 `ad80d976f8b04f3a9d6969d9e8f70995c55b645170202cdcea7a340bbd75a096`
  sesuai source. Job2130943 menghasilkan footer **Selesai staging
  SHA26a0b7e22cfe96941266cb9c194072512eca707e** sekitar20.21WIB.
  Log privat `/root/rt05-m06-26a0b7e-deploy.log`; tidak memasukkan env ke Git.
  Smoke runtime kemudian **PASS** melalui SSH: marker
  `01a1305b-6267-72eb-970d-0023e9912c44` published→completed dengan attempts1
  sesudah restart Redis/worker-default; sentinel AOF bertahan, empat heartbeat
  sehat, DML pooled/direct rollback0, DDL runtime ditolak, volume dan container
  lain tetap. Hash script smoke
  `d74df7482c514c61812bd8153ba05ed5dbccce266d888b1f722f1997134aa93f`
  sesuai source. Hasil akun Claude/Grok dicatat pada checkpoint akhir di bawah.
- Key SSH publik existing ditambahkan idempotent lewat konsol root ke
  authorized_keys mode600; entry existing dipertahankan. Probe SSH strict
  host-key/BatchMode keluar0, hostname srv2030339 dan UID0. Tidak memindahkan
  password root atau menulis DB/SMTP secret store. Bootstrap sintetis dan
  penerimaan staging dialihkan ke Claude melalui akses SSH tersebut.
- Kimi menyusun panduan manusia16bagian,4tabel,6diagram dan6screenshot nyata.
  Folder Drive existing diverifikasi memiliki parent Tugas dan Project dalam
  `[Kamis] PG194 - Capstone Project`. Panduan native:
  https://docs.google.com/document/d/18yoO1-BY7-ylFyujpkDrpp_NkPQOwq-9-mTRPK_-KlM/edit
  Readback16heading/4tabel/12inlineImages; ekspor PDF16halaman. Pemeriksaan
  halaman4/6/8/14 menunjukkan diagram/layar terbaca; seluruh gambar di dalam
  batas halaman. Laporan existing ditambah checkpoint dan tautan panduan,
  tanpa mengubah dokumen akademik asli. Artefak sumber pada
  `docs/evidence/m06/drive/RT05-TAKEDA-Dokumentasi-Akses-M06.docx`.
- Stitch menghasilkan referensi M07 lalu koreksi aturan pada layar
  `e267c2b12d8b4021861da1cda87716e8` (MOBILE780×3256). Referensi belum menjadi
  bukti aplikasi M07; asumsi KK/SQLite dari keluaran awal tidak diterapkan.
- Claude rerun PostgreSQL lokal184tes/1679assertion dan Pint passed. Root
  `node infra/scripts/check-repo.mjs`653berkas dan diff-check lulus sebelum
  tambahan artefak berikutnya; pemeriksaan akhir dicatat sesudah semua worker.
  SMTP pengirim belum tersedia; pilihan pengirim ditanyakan sambil pekerjaan
  lain dilanjutkan. M06 belum passed; implementasi M07 tetap menunggu gate.
- Penerimaan backend live Claude:52/52alur akun,17/17mekanika reset dengan
  token buatan server (bukan inbox). Probe tambahan29/30 awal terkena pacing
  limiter; rerun terisolasi memenuhi respons yang diharapkan. OpenAPI kini
  menjelaskan kuota bersama mobile-login/web-login5permintaan/menit/IP+email,
  sesuai source dan uji live. Tidak ada perubahan implementasi backend.
- Android Grok membuktikan registrasi utama aktif/keluarga belum diverifikasi,
  tambahan pending, logout/login dan sesi offline→retry PID sama. Follow-up
  terbatas membuktikan ganti sandi/logout-all. Drill runtime Grok yang terpisah juga
  PASS dengan event `01a1305e-6dbe-71f3-bec4-ff4af89c01c9`; tidak menggabungkan
  event itu dengan event root atau menganggap dua drill sebagai satu event.
- Pengirim existing Resend di project lain diperiksa read-only untuk metadata,
  credential tetap di memori server dan tidak disalin/dipakai mengirim RT05:
  GET `/domains` HTTP401. Tidak membuat key atau mengubah env/service proyek
  lain. Pilihan akun Google Chrome tidak cocok dengan inbox uji privat.
  Dibutuhkan login akun pengirim yang tepat atau credential SMTP RT05 valid;
  helper inbox privat siap, tetapi belum dijalankan. Ini blocker akses/input
  nyata, terpisah dari insiden rotasi DB/APP_KEY historis yang tetap tidak diubah.
- Kimi menyelesaikan panduan utama dan koreksi atribusi sebelum quota403.
  Suplemen5diagram UML/sequence/ERD dikerjakan Claude, bukan diklaim karya Kimi.
  Review root meminta label kardinalitas M07 di luar kotak dan akses keluarga
  tambahan hanya setelah approval sebelum suplemen dipublikasikan.
- Suplemen tersebut sudah dipublikasikan ke native Doc yang sama, ditambah
  dua screenshot Android terautentikasi. Readback19inlineImages; ekspor23halaman
  sebelum direktori tautan PNG ukuran penuh ditambahkan. Root memeriksa halaman
  17/19/20/21/22: gambar/caption dan penjelasan berada dalam halaman. Lima PNG
  ukuran penuh terverifikasi MIME/parents pada folder existing; narasi plain
  Google Docs dibersihkan dari penanda Markdown/karakter rusak. Tidak menambah
  folder atau mengubah sharing/dokumen akademik asli.
- Checkpoint akhir: native panduan **24halaman/19gambar inline/4tabel** sesudah
  direktori tautan PNG ukuran penuh. Ekspor PDF terakhir menunjukkan nol gambar
  di luar halaman; halaman diagram, screenshot dan direktori diperiksa visual.
  Google Doc adalah versi terbaru; DOCX Kimi tetap sumber checkpoint sebelumnya.
- Android terakhir membuktikan sandi lama ditolak, sandi baru berhasil, bearer
  dicabut menghasilkan Sesi berakhir tanpa data akun, dan logout-all kembali
  ke form kosong. Sandi akun perangkat sintetis dipulihkan dan dibuktikan login.
  Login fixture bersama ditolak sekali dan tidak diulang; pemeriksaan memakai
  akun perangkat yang sudah terdaftar. Font1,0/jaringan pulih, emulator tetap.
- Prompt bootstrap milik sesi ini yang tertinggal dibersihkan: cmdline lengkap
  PID2138345 dicocokkan dengan perintah bootstrap sintetis sendiri, lalu SIGTERM
  hanya proses tersebut. Admin valid sudah dibuat lewat stdin SSH oleh Claude;
  tidak menghentikan service atau proses milik pekerjaan lain.
- Semua worker penerimaan/dokumentasi selesai. Tugas suplemen Kimi gagal quota
  provider403 dan dialihkan ke Claude tanpa pembelian/bypass. Gate M06 sekarang
  **blocked** pada input pengirim valid/inbox nyata, bukan izin VPS. M07 tetap
  planned. Langkah berikut: login pengirim atau konfigurasi SMTP RT05 valid,
  recreate API/worker-default sesuai runbook, lalu buktikan inbox browser dan
  Android sebelum membuka implementasi M07. Jangan mengulang rollout/drill PASS.
- Validasi penutupan bukti: `node infra/scripts/check-repo.mjs` PASS682berkas;
  `git diff --check` PASS; Redocly2 lint OpenAPI exit0. Perubahan sesi pemulihan
  hanya README/dokumentasi/deskripsi OpenAPI/artefak diagram dan screenshot;
  source rest-api/mobile/infra/website/workflow identik26a0b7e yang diuji.
  Laporan Drive existing menerima checkpoint akhir dan readback verified;
  PR21 tetap draft karena gate inbox belum lulus. Tidak mengklaim deploy kode
  baru hanya dari commit dokumentasi berikutnya.

## Status

Paket konteks diimpor pada M01. API/mobile dan staging telah dibangun pada sesi
berikutnya; hasil dan keterbatasan ada di checkpoint di bawah. Status gate tidak
ditentukan hanya oleh tersedianya kode.

| Milestone | Status | Bukti/ketergantungan |
| --- | --- | --- |
| M00 | accepted_baseline | Handoff repo menyatakan desain accepted; M01 rerun QA baseline pada 34e9b21 dan dari website/ (lihat M01) |
| M01 | passed | PR #10 merged (02d92a1); production alias rt05takeda.vercel.app 19/19 HTML + 26 aset cocok setelah merge |
| M02 | passed | PR #11 merged (321db0d) |
| M03 | passed | PR #15, kode 0d678bb: API CI 88 tes/727 assertion, recovery worker/Redis nyata dan build infra SUCCESS; review final Kimi PASS; docs/evidence/m03/CI_RESULTS.md |
| M04 | passed | Gate fungsional sebelumnya12b4642; patch isolasi credential6a8d4f8 diterapkan12 Oktober: runtime tanpa migrator, DML/DDLdenied, direct job rollback0, heartbeat dan volume/unrelated preserved. Insiden rotasi tetap open; production belum siap. Checkpoint keamanan di bawah. |
| M05 | passed | PR17, source13de24e: 77 tes/analyzer/dua APK CI SUCCESS, checksum cocok; emulator health HTTPS, offline/retry proses sama, ikon dan skala teks1,3/2,0; review final Kimi PASS. docs/evidence/m05/LIVE_RESULTS.md |
| M06 | passed | Staging26a0b7e; API52alur/17mekanika reset; Android akun/sesi; SMTP nyata, INBOX A/browser dan B/Android, verifier4/4 masing-masing. Penutupan13Oktober; INBOX_ACCEPTANCE |
| M07 | passed | Source979634f; 220tes/2125assertion, Flutter152, 9CI SUCCESS, deploy additive/backfill, API live77/327, Android nyata dan native Drive; evidence/m07/REPORT.md |
| M08 | passed | Source6b6987c (head PR a3d80e5): lokal230/2233, Flutter157, seluruh CI SUCCESS, staging live42/130 (rerun 13 Oktober), Android emulator nyata (putaran 2), bagian Drive native disisipkan dan dibaca ulang. Penerimaan staging sintetis; bukan production/UAT. evidence/m08/REPORT.md |
| M09 | passed | Source617e179 (PR #24): lokal245/2414, Flutter164, seluruh CI SUCCESS, staging live48/138, Android emulator nyata; Drive native belum. Penerimaan staging sintetis; bukan production/UAT. evidence/m09/REPORT.md |
| M10 | passed | Staging `a86a497` + HP Android pemilik: push foreground/background/terminated, izin ditolak; lokal 284/2778, Flutter 192; FCM `rt05-takeda`. Penerimaan staging sintetis; bukan production/UAT. evidence/m10/ANDROID_RESULTS.md |
| M11 | passed | 17 Oktober: audit gate + rekap bulanan pengurus, tarif admin mobile, generator bersamaan teruji, bug tarif ganda 500→409; lokal 288/2834, Flutter 199. Bagian "M11" teratas |
| M12 | passed | 17 Oktober: FIN critical + konkurensi antarproses + timeout replay + rekonsiliasi harian + konfirmasi saldo negatif + aksi pembalikan mobile; lokal 296/2917, Flutter 207. Bagian "M12" teratas |
| M13 | passed | 17–18 Oktober, staging `88c7302` live 14/14: API konten publik (draf/terbit/arsip, snapshot, slug redirect, media, impor katalog) + Konten website di mobile pengurus; lokal 303, Flutter 216. Bagian "M13" teratas |
| M14 | passed | Website membaca API + CMS web nyata (ADR30); staging `08f2a1e` 21/21 + drill API mati |
| M15 | **passed** (22 Okt, ADR36) | UAT tim putaran 1–3 + demo Ketua RT + uji emulator agent; APK 1011 `f392612`; sisa gate dipindah ke M16 |
| M15b | **passed** (22 Okt) | Permintaan Pak RT (ADR35): APK 1011, staging `f392612`, uji emulator + live CMS |
| M16 | in_progress | Fase A (22 Okt): SEO + `/aplikasi` + `/kebijakan-privasi`, versi 1.0.0, #47 dijelaskan; ADR37 tanpa verifikasi developer; production menunggu domain (awal Nov, ADR43) |
| M17 | in_progress (25 Okt) | Penyesuaian hasil rapat RT 24 Okt (ADR43): kontak resmi, bendahara, super admin, jalan Mawar 8–14, masa simpan. Bagian "M17" teratas |
| M18 | planned | Keuangan fleksibel (kritis): tarif khusus, nominal bebas, keringanan/kurang bayar, sumbangan/titipan, kas transparan, Excel tahunan |
| M19 | planned | Tombol panik uji coba: 3 langkah, semua warga + pengurus, tidak anonim, 3 penyalahgunaan → nonaktif |
| M20 | planned | iPhone lewat PWA (tanpa Apple Developer berbayar) |

M00 memakai label accepted_baseline khusus, bukan status passed hasil tes baru. M01–M16 menggunakan planned/in_progress/passed/blocked.

Catatan M10–M12: kode awal dari jalur layanan-inti sudah berada di `main`, dan
status `in_progress` di atas adalah catatan lama dari jalur itu. Belum ada
gate penerimaan (live, Android, dokumentasi) yang dijalankan untuk ketiganya.
M10–M13 dibuka dan ditutup 17 Oktober (bagian atas berkas ini).

## Riwayat pembukaan M06 (checkpoint 12 Oktober)

**M06 — registrasi dan akses akun**, dibuka oleh instruksi pemilik12 Oktober
melalui rencana M06–M07. Baseline `fb6e59f`; branch `codex/m06-account-access`.
M03/M04/M05 passed berdasarkan bukti existing. M07 belum dibuka untuk
implementasi baru sampai gate M06 lengkap. Rencana/kontrak dan matriks di
[CONTRACT.md](evidence/m06/CONTRACT.md) dan
[REQUIREMENTS.md](evidence/m06/REQUIREMENTS.md). Run Orca `run_f3422d73e850`:
Claude backend `task_3cdd792156f2`/`ctx_684922fbe969`, Grok Flutter
`task_3873a1c7e6bc`/`ctx_0b094886b9fe`; Codex integrasi/website/dokumen/CI.
Keputusan utama langsung aktif dengan keluarga belum_verifikasi dikonfirmasi
oleh rencana pemilik; capstone asli dipertahankan, selisih dilaporkan.

Checkpoint awal:
- PRD repo dan `PRD (2).md` induk identik SHA256
  `63c5888fa6005d3fbe893ddef66f7172a16800621dc21045bd3652a97d17fbac`.
- Folder laporan Drive dibuat pada Capstone/Tugas dan Project:
  https://drive.google.com/drive/folders/1_WweESw5u0iHaDlw6LUfFAuUgOzAstpj.
  Empat contact sheet diunggah; readback final dan laporan menyusul.
-40 foto ditinjau visual; satu duplikat persis; enam foto menjadi turunan
  WebP tanpa metadata. Dua album tambahan, album17Agustus bertambah dua foto;
  semua tanggal/tahun kosong. [ALBUM_REVIEW.md](evidence/m06/ALBUM_REVIEW.md).
- Website `npm.cmd run build:preview`:21 rute; `npm.cmd run test:preview`:
  105 kasus responsif,45 Axe +3 editor,37 link, nol error browser; interaksi,
  IndexedDB isolation/recovery dan slideshow3detik PASS. `php artisan test
  --compact`:9 tes/173 assertions passed. Ini QA lokal, bukan deploy online.
- OpenAPI M06 payload/auth envelopes diperinci; `npx.cmd --yes @redocly/cli@2
  lint docs/openapi.yaml` exit0. Gateway cookie/CSRF/reset dan session/mail
  env disiapkan; belum dibuktikan di server.
- SMTP host belum terlihat pada env lokal/staging yang diperiksa (hanya key
  dan status konfigurasi, tanpa mencetak nilai). Lokasi konfigurasi dan inbox
  uji ditanyakan; reset external belum passed. Insiden DB/APP_KEY tetap open;
  production dan data warga nyata tidak dibuka.

Checkpoint lanjutan12 Oktober:
- Album PR20 merged `9dd047f` setelah checks konten sukses. Deploy Git Vercel
  gagal mengambil informasi Git; snapshot statis committed `e472f7a` diterbitkan
  ke project existing. Alias publik terverifikasi **21/21HTML,32aset, mobile
  PASS,404rute asing,nol error** pada07:42UTC. [ALBUM_LIVE.json](evidence/m06/ALBUM_LIVE.json).
- Backend handoff pertama:162tes/1275assertions PostgreSQL17.10 lokal terisolasi,
  HTTP terpisah dan concurrency proses nyata; Pint passed. Flutter handoff
  pertama:analyze clean,98tes passed. Build lokal terhenti mengunduh NDK;
  APK/emulator dan CI tahap ini belum terbukti. [CLAUDE_RESULT.md](evidence/m06/CLAUDE_RESULT.md),
  [GROK_RESULT.md](evidence/m06/GROK_RESULT.md).
- Root meminta tindak lanjut sebelum review silang: guard mailer log di semua
  env, batas72byte UTF8 dan NUL sebelum bcrypt, status tambahan ditolak tetap
  terbatas, barrier rotasi deterministik, brand form reset, dan respons logout
  lama tidak menghapus sesi mobile baru. Task Claude `task_fb43b380b205`, Grok
  `task_f2c4204621e6`; hasil akhir/CI dicatat sesudah worker_done.
- Gateway `/auth-assets/*`, cookie API terpisah, mail scheme/from dan deploy
  immutable branch M06 disiapkan; Redocly valid, check-repo pass, kontrak infra
  pass, isolasi database self-test2positif+19negatif pass. Konsol Hostinger
  dapat dibuka; inspeksi read-only masih menunjukkan stack sehat SHA `6a8d4f8`.
  Belum ada rollout M06 atau klaim integration live baru.
- Folder Drive berisi15artefak yang di-readback: laporan/matriks/review/UI,
  enamPNGdiagram/sumberZIP,empatcontactsheet. Laporan final akan diperbarui
  pada fileID sama. Stitch listing masih40layar existing sesudah timeout;
  tidak ada layar baru terbukti.

Handoff final kode sebelum CI: Claude follow-up **171tes/1461assertions**
passed, Pint passed; race deterministik5run berurutan dan uji mutasi menemukan
regresi yang disengaja. Form reset Playwright lokal320–1280px tanpa overflow,
kedua font termuat, Axe0violation. Grok follow-up **107tes** passed/analyze
clean; epoch logout/401/storage/password response dan Unicode/NUL diuji.
[CLAUDE_FIXES.md](evidence/m06/CLAUDE_FIXES.md),
[GROK_FIXES.md](evidence/m06/GROK_FIXES.md). Ini belum membuktikan CI/Linux,
APK, staging baru atau inbox. SMTP staging dicek langsung dengan output hanya
nama key/status: mailer bukan smtp; HOST/PORT/USERNAME/PASSWORD tidak ada.
Konfigurasi pengirim belum tersedia; acceptance reset tetap blocked.

Checkpoint review12Oktober:
- Source `8d0b3df` CI seluruhnya SUCCESS: API171/1461, Flutter107/analyze/format
  dan kedua APK dev/staging, infra serta hygiene. [CI_RESULTS.md](evidence/m06/CI_RESULTS.md).
- Review silang Claude mobile/Grok backend selesai pada source tersebut.
  Grok memperbaiki bearer/epoch logout yang dipatok saat request dibuat,
  menahan kembali selama registrasi, dan judul/alasan permohonan ditolak;
  analyze clean dan114tes lokal passed. [GROK_REVIEW_FIXES.md](evidence/m06/GROK_REVIEW_FIXES.md).
- Claude menutup bootstrap fail-fast, kecocokan password lama persis, exception
  antrean sesudah commit dan limiter reset terpisah;179tes/1577assertions lokal
  passed. [CLAUDE_REVIEW_FIXES.md](evidence/m06/CLAUDE_REVIEW_FIXES.md).
  Review root menemukan race inisialisasi RateLimiter di implementasi reservasi
  token yang baru; follow-up terbatas `task_f684bcfbae8b`/`ctx_660bb74c1bce`
  menangani fresh/zero counter sebelum freeze kode final. Belum dianggap passed.
  Hasil suite sesudah koreksi184tes/1679assertions dan Pint pass; uji mutasi
  mendeteksi5reservasi lolos pada batas3 dalam versi vendor. CI baru menyusul.
- Pemilik menegaskan pengirim email belum pernah disiapkan. Asumsi SMTP existing
  pada rencana dicabut. Penerima uji sudah disimpan privat, bukan di Git.
  [SMTP_OPERATOR.md](evidence/m06/SMTP_OPERATOR.md) menyediakan langkah konkret.
  M06 belum passed dan implementasi baru M07 tetap terkunci.
- Folder Drive sekarang16artefak termasuk Google Doc native pada folder yang
  sama; isi/parents dan58paragraf readback verified. Final CI/live/screenshots
  akan diperbarui pada fileID yang sama.

Checkpoint source koreksi `15885cbf2d08b3e0f2b66b32899e9e6857ff63d1`:
- API CI38228867337 SUCCESS184tes/1679assertions, OpenAPI/Pint, Redis recovery
  dan role runtime/direct smoke; infra38228867353 dan hygiene38228867368 SUCCESS.
  Mobile38228867355 SUCCESS114tes/analyze/format dan kedua APK.
- Review delta Claude mobile/Grok backend selesai pada byte source yang sama;
  temuan sebelumnya tertutup. [CLAUDE_MOBILE_DELTA_REVIEW.md](evidence/m06/CLAUDE_MOBILE_DELTA_REVIEW.md),
  [GROK_BACKEND_DELTA_REVIEW.md](evidence/m06/GROK_BACKEND_DELTA_REVIEW.md).
- APK staging checksum cocok dan terpasang di emulator guest sintetis;
  fingerprint ada di CI_RESULTS. Layar masuk/validasi, daftar utama/tambahan,
  forgot generik untuk example.invalid dan form reset diperiksa. Form kosong
  tidak submit. Skala1,3/2,0 dapat scroll, tetapi error aturan password pada2,0
  terpotong; koreksi UI dibuka ke Grok `task_b2f9f3619c32`/`ctx_f84669a0ef50`.
  Tidak menganggap uji tampilan final passed sebelum APK koreksi diperiksa.
- Sesi konsol Hostinger sebelumnya kedaluwarsa; Chrome kini login Hostinger.
  Pemilik diminta membuka ulang Konsol VPS. Deploy script belum dieksekusi;
  health existing200/ready09:21UTC bukan bukti M06 terpasang. Bootstrap dan
  skrip browser/API sintetis siap privat, belum dijalankan ke staging.

Koreksi visual lanjutan: helper aturan password bersama dipakai daftar/reset/
ganti sandi; label pendek dan error16baris mengatasi ellipsis. Grok115tes awal
lalu116tes sesudah ganti sandi, analyze clean; tes320px/skala2,0 memeriksa
RenderParagraph utuh untuk aturan minimum dan pesan72byte. [GROK_EMULATOR_UI_FIX.md](evidence/m06/GROK_EMULATOR_UI_FIX.md).
CI/APK baru dan pemeriksaan emulator koreksi tetap menunggu. Guest offline/retry
source15885cb passed dengan PID sama; jaringan/font dikembalikan.
Koreksi terakhir: pengulangan reset terbukti terpotong pada 320px dan skala 2,0,
lalu `errorMaxLines: 16` dipasang pada error layar masuk, daftar, lupa sandi,
dan ganti sandi. Analyze bersih dan 117 tes lulus. Laporan
[GROK_EMULATOR_UI_FIX.md](evidence/m06/GROK_EMULATOR_UI_FIX.md) dan
[CLAUDE_PASSWORD_UI_REVIEW.md](evidence/m06/CLAUDE_PASSWORD_UI_REVIEW.md).
CI `7d42d56` lulus untuk repositori, API, infra, dan kedua APK. Di emulator,
skala 2,0, pesan pengulangan reset tampil utuh. [LIVE_RESULTS.md](evidence/m06/LIVE_RESULTS.md).
M06 belum passed. M07 tetap terkunci.
[LIVE_RESULTS.md](evidence/m06/LIVE_RESULTS.md) memisahkan bukti yang tersedia
dari gate registrasi/login/approval/keluarga dan sesi yang masih blocked.

### Checkpoint sebelumnya

**Penutupan patch keamanan fondasi M04**, PR18 merged8e2d8a5,
staging6a8d4f8 terverifikasi12 Oktober. Dokumen bukti pada branch
`codex/m04-security-evidence`; tidak membuka M06+.
Instruksi12 Oktober: prioritaskan insiden DB/APP_KEY dan isolasi migrator sebelum
data warga nyata. Gate M05 lulus source13de24e dan review final Kimi; PR17
sudah merged `ba3528d` pada11 Oktober12:02:22UTC. Seluruh delapan checks pada
head da42063 sukses, termasuk Mobile38137327953 (77 tes).
M04 sebelumnya merged `3a8be79`; rollout keamanan berikutnya menjalankan6a8d4f8.
Pemilik meminta pengerjaan bertahap dengan empat agent (P16), bukan membuka
seluruh roadmap serentak. [COORDINATION.md](COORDINATION.md) mencatat ownership,
gate, pemulihan setelah limit/listrik mati, dan urutan berikutnya.

PR #14 digabung pada 11 Oktober 2026 setelah lima cek SUCCESS dan review patch;
merge commit `c644b84`. `main` kini memuat routing/aset HTTPS yang sudah dipakai
staging. Tidak ada redeploy server dari aksi merge ini.

### M02 — Laravel API dan Neon foundation

- Status: passed (10 Oktober 2026), dengan catatan Postgres lokal di PC pemilik belum tersedia (lihat limitations).
- Branch/commit/PR: `codex/m02-api-neon-foundation` dari main 02d92a1; PR https://github.com/morrispes5/RT-05-TAKEDA/pull/11.
- Scope dan FR/BR: fondasi untuk FR18 (audit), FR23 (health), DATABASE.md/API.md/SECURITY.md konvensi; tidak ada fitur warga.
- Dependency verified: M01 merged; live preview cocok setelah merge (`check-live`: 19/19 HTML, 26 aset, HP PASS, 0 error).
- Runtime: Laravel 13.35.0 (sama dengan website), PHP 8.4.13 + pdo_pgsql/pgsql/intl/sodium (diaktifkan di php.ini lokal; backup `php.ini.bak-rt05-m02`), libpq 16.9, Postgres 17 (CI dan Neon 17.11).
- File berubah: `rest-api/` (skeleton Laravel dipangkas: tanpa frontend/Vite, users default, sessions/cache/jobs tables, rute storage otomatis), `docs/openapi.yaml`, `redocly.yaml`, `.github/workflows/api.yml`, `infra/compose.local.yml`, `infra/sql/grant-runtime-role.sql`, `infra/docker/postgres/init/01-rt05-roles.sql`, `infra/scripts/check-repo.mjs` (DSN lokal & SQL sumber diizinkan), `.gitignore`, docs DECISIONS (ADR13–16), DATABASE, ERD, README, infra/README, PROGRESS.
- Endpoint: `GET /health/live`, `GET /health/ready`, `GET /api/v1` (implemented). 102 operasi lain `x-status: planned` per milestone dan menghasilkan 404 JSON.
- Migration: failed_jobs, audit_logs (append-only trigger), outbox_events, idempotency_requests, system_settings.
- Environment/data: Neon project `rt05-takeda` (raspy-sky-23605923, aws-ap-southeast-1, PG17, gratis) dibuat dengan persetujuan pemilik; branch `production` (kosong) dan `dev` (br-crimson-art-b31mz59n). Data hanya sintetis/rollback; tidak ada data warga.
- Commands dan actual results:

  | Command | Hasil |
  | --- | --- |
  | CI `api.yml` (Postgres 17 service, role dari init SQL): `php artisan test` | 33 passed (370 assertions), 0 risky |
  | CI `rt05:db-smoke --connection=pgsql` / `pgsql_migrations` | rt05_app: tulis+baca ok, sisa 0, DDL denied; rt05_migrator: ok |
  | CI `npx @redocly/cli lint docs/openapi.yaml` | valid, 0 warning (operation-4xx-response off, ADR di redocly.yaml) |
  | Neon dev `composer migrate` (direct, rt05_owner) | 5 migration DONE |
  | Neon dev `rt05:db-grant-runtime-role rt05_app` | hak DML diterapkan |
  | Neon dev `rt05:db-smoke` (pooled, rt05_app) | server 17.11, endpoint pooled, sslmode verify-full, tulis+baca ok, sisa 0, DDL denied |
  | Neon dev `rt05:db-smoke --connection=pgsql_migrations` (direct) | ok, sisa 0 |
  | `APP_ENV=staging rt05:db-smoke` | exit 0 dengan verify-full; dengan URL `sslmode=require` exit 1 "sslmode harus verify-full" |
  | TLS negatif ke Neon | CA palsu: "certificate verify failed"; sslmode=disable: ditolak Neon "connection is insecure" |
  | `php artisan serve` → Neon dev | /health/live 200 ok; /health/ready 200 database ok; /api/v1 200 + request_id; /api/v1/auth/register 404 NOT_FOUND; Cache-Control no-store; body tanpa host/role |
  | Role check | rt05_app anggota neon_superuser: 0 |
  | `node infra/scripts/check-repo.mjs` | OK; uji negatif DSN Neon berpassword tertangkap |

- Evidence path: log CI PR #11 (API verification), tabel di atas.
- Acceptance gates passed: migration Postgres CI + Neon dev direct sukses; runtime pooled read/write sintetis terverifikasi; SSL verify-full terbukti (positif + negatif); client publik tidak menerima DSN (tes no-leak health/error); health/error schema diuji terhadap OpenAPI; role minimal (DDL denied, bukan superuser).
- Acceptance gates blocked/failed: tidak ada untuk gate ROADMAP. Catatan: Postgres lokal pada PC pemilik belum berjalan (Docker Desktop butuh WSL2 yang belum terpasang); tes Postgres dijalankan di CI.
- Security/finance/privacy implications: role runtime tanpa DDL; audit append-only; error tanpa stack trace/host; rute `storage/{path}` bawaan dimatikan; tes menolak database selain *_test lokal sehingga tidak menyentuh Neon.
- External mutation performed dan dasar otorisasi: merge PR #10 (instruksi "oke merge"); pembuatan project Neon rt05-takeda + branch dev + role rt05_app + migration fondasi di branch dev (persetujuan eksplisit di pertanyaan sesi M02); push branch + PR #11. Tidak ada perubahan Vercel/DNS/VPS. Branch production Neon tidak disentuh.
- Known limitations:
  - Tidak ada Postgres di PC pemilik sampai WSL2/Docker atau Postgres portabel disiapkan.
  - `sslrootcert=system` tidak didukung PHP Windows; dev memakai salinan CA bundle Git di `%USERPROFILE%\.rt05\ca-bundle.crt` (path tanpa spasi). Bundle salinan tidak otomatis ter-update.
  - `pg_prepared_statements` via pooler menampilkan statement milik pooler; tes nol-prepared hanya berarti pada koneksi direct.
  - Password Neon ada di `rest-api/.env` lokal (di-gitignore). Credential owner pernah tampil di keluaran tool agent saat diambil; pertimbangkan reset password rt05_owner branch dev setelah sesi.
  - FK actor_id ke users menunggu M06. Redis/queue/session menunggu M03.
- ADR/doc updates: ADR13–ADR16; DATABASE.md, ERD.md (implementasi M02), rest-api/README, infra/README, README root, openapi.yaml.
- Next milestone: M03 (Redis queue/cache, worker, scheduler, outbox dispatcher). Prasyarat lokal Redis juga butuh Docker/WSL atau Redis di CI.

### M01 — Monorepo foundation

- Status: passed (10 Oktober 2026). Gate lokal, CI GitHub, dan preview Vercel PR terbukti. PR belum di-merge; setelah merge, Root Directory Vercel diubah pemilik (docs/website/VERCEL_ROOT.md).
- Branch/commit/PR: `codex/m01-monorepo-foundation` dari `main` 34e9b212a3948a52e5f705a561691fac10103ae9. Commit: 30e3903 (rename murni 219 file, 100% identik), 8b36540 (adaptasi monorepo), 350390a (perbaikan script paket), 1ccc932 (progress), commit penutupan ini. PR: https://github.com/morrispes5/RT-05-TAKEDA/pull/10.
- Tanggal: 10 Oktober 2026.
- Scope dan FR/BR: FR01 (rute/layout baseline), BR01/BR02 dipertahankan; tidak ada fitur baru.
- Dependency verified: M00. `git status` bersih di `main`; tag `web-frontend-approved-2026-10-10` = HEAD; branch remote `claude/hopeful-ptolemy-acq64b` tidak memuat commit tambahan; tidak ada perubahan pengguna yang belum di-commit. Repo publik, `main` tanpa branch protection.
- Runtime: PHP 8.4.13, Composer 2.8.12, Node 22.16.0, npm 10.9.2, Git 2.54, gh 2.97, Docker 29.6.1 (daemon tidak berjalan saat inspeksi). Flutter/Dart tidak ditemukan. Android SDK (platforms 34–36.1, build-tools 36.x), emulator + AVD Pixel_7a/Pixel_8a, JBR Android Studio tersedia; `java` di PATH = 1.8, `JAVA_HOME` kosong.
- File berubah:
  - Dipindah: source/preview/scripts/tests/config/lockfile → `website/`; dokumen/bukti/screenshot frontend → `docs/website/`; `.github/workflows/frontend.yml` → `website.yml`.
  - Baru: `docs/*.md` (18 dokumen paket), `docs/website/VERCEL_ROOT.md`, `docs/evidence/m01/`, `.github/workflows/repo.yml`, `infra/scripts/check-repo.mjs`, `infra/README.md`, `mobile/README.md`, `rest-api/README.md`, `vercel.json` root (jembatan), `.gitignore` root.
  - Diubah: `README.md`/`AGENTS.md` root (gabungan paket + AGENTS frontend), `website/README.md`, `website/scripts/package-frontend.ps1`, `docs/FRONTEND.md` (koreksi commit/tree), `docs/SOURCES.md` (tautan tag), `docs/DECISIONS.md` (P13, P14, ADR11, ADR12), tautan internal `docs/website/*`.
  - Tetap di root: `.claude/`, `.editorconfig`, `.gitattributes`.
- Endpoint/migration/config baru: tidak ada endpoint/migration. Config: workflow `website.yml` (working-directory `website`, path filter `website/**`), `repo.yml`.
- Environment/data: lokal Windows; tanpa database; tanpa data warga.
- Commands dan actual results:

  | Command (cwd) | Hasil |
  | --- | --- |
  | Baseline di root, commit 34e9b21: `npm.cmd run build:preview`, `git status -- preview` | 19 rute diekspor; `preview/` tanpa diff |
  | Baseline: `php artisan test`, `php vendor/bin/pint --test` | 9 tes/155 assertions passed; Pint passed |
  | `node scripts/check-live.mjs https://rt05takeda.vercel.app` (sebelum migrasi) | 19/19 HTML exact, 26 aset cocok, 404 untuk rute tak dikenal, HP PASS, 0 error browser |
  | `curl -I` live | 200, `X-Robots-Tag: noindex`, `/pengurus/konten` 307 → `/pengurus` |
  | `website/`: `npm.cmd run build:preview` | 19 rute; 67 blob `website/preview/` identik dengan blob `preview/` baseline |
  | `website/`: `php artisan test`; Pint | 9/155 passed; passed |
  | `website/`: `php artisan route:list` | Rute tetap `/`, `/profil`, `/fasilitas`, `/dokumentasi/{slug}`, `/artikel/{slug}`, `/kontak`, `/pengurus/*`; tidak ada prefix `/website` |
  | `website/`: `npm.cmd run test:preview` (Playwright Chromium) | 95 kasus responsif, 41 Axe, 33 tautan internal, 0 error browser; interaksi, editor (artikel/album/persistensi/isolasi/recovery/text safety/reset, 0 network write), slideshow 3 detik semua PASS |
  | `website/`: `npm.cmd audit` | 0 vulnerabilities |
  | Clone bersih branch: `node infra/scripts/check-repo.mjs`, composer/npm install, build, test, Pint, `git diff --exit-code -- preview` | Semua lulus; preview clean |
  | Clone bersih: `scripts/package-frontend.ps1` | 201/201 file `website/` cocok blob Git; ZIP berawalan `web/`, tanpa `docs/`/`mobile/` |
  | Uji negatif `check-repo.mjs` (DSN berpassword, `.git` bersarang, tautan rusak) | Exit 1, ketiganya tertangkap; dibersihkan |
  | Parse YAML `.github/workflows/*.yml` (paket `yaml` di scratchpad) | Valid; `website.yml` 13 step working-directory `website`; `repo.yml` 3 step |
  | `git log --follow -- website/README.md` | History berlanjut ke commit sebelum migrasi |
  | `git push -u origin codex/m01-monorepo-foundation`; `gh pr create` | PR #10 dibuat, mergeable/clean |
  | GitHub Actions run 38045547706 (Repository checks / hygiene) | pass |
  | GitHub Actions run 38045547743 (Website verification / verify) | pass: 19 rute, 95 responsif, 41 Axe, 0 error browser |
  | Vercel deployment PR (dpl_7TmjL5n7RZkFdBiQF2uchf558nEQ), Root Directory belum diubah | Ready; dilayani lewat jembatan `vercel.json` root |
  | Fetch + SHA-256 seluruh 67 file preview PR dari Chrome pemilik (preview dilindungi SSO Vercel) | 66 exact; `/` cocok setelah membuang script toolbar Vercel Live yang disisipkan Vercel; 404 untuk rute tak dikenal; `/pengurus/konten` redirect; `X-Robots-Tag: noindex` |

- Evidence path: `docs/evidence/m01/local-qa.json`, `docs/evidence/m01/live-web-before-migration.json`, `docs/evidence/m01/pr10-ci-and-preview.json`.
- Acceptance gates passed: struktur normal tanpa `.git` bersarang; routes/desain unchanged; preview export sesuai source; test web relevan lulus; workflow valid (dijalankan di GitHub Actions); credential tidak ikut (check-repo); dokumen/prompt dipasang; PROGRESS memuat commit baseline; konfigurasi Vercel eksternal yang belum diubah dicatat terpisah (VERCEL_ROOT.md).
- Acceptance gates blocked/pending: tidak ada untuk M01. Tindak lanjut di luar gate: merge PR #10, ubah Root Directory Vercel, hapus jembatan `vercel.json` root.
- Security/finance/privacy implications: tidak ada data warga/credential. `.gitignore` root menolak `.env*`, kunci, signing, dump.
- External mutation performed dan dasar otorisasi: push branch `codex/m01-monorepo-foundation` dan pembuatan PR #10 atas instruksi langsung pemilik ("push aja terus bikin PR nya"). Tidak ada merge, perubahan setelan Vercel, DNS, atau VPS. Baca saja: GitHub API, Vercel API, HTTP GET preview, fetch preview PR melalui Chrome pemilik.
- Known limitations:
  - Proyek Vercel preview tidak terlihat dari connector agent pada team `morriz`; Root Directory aktual belum dibaca. Jembatan `vercel.json` root menjaga preview sampai pemilik mengubahnya (docs/website/VERCEL_ROOT.md).
  - Commit 30e3903 sendiri berisi workflow dengan path lama; branch dinilai sebagai satu PR.
  - Preview PR Vercel memakai Deployment Protection; `scripts/check-live.mjs` dari luar mendapat 302 SSO. Verifikasi preview PR memakai sesi Chrome pemilik. Alias production `rt05takeda.vercel.app` publik dan tetap dapat diperiksa dengan `check-live`.
  - Connector Vercel agent tidak berizin membaca deployment proyek `morrizshkki/rt05takeda` (403).
  - Flutter SDK belum terpasang (prasyarat M05).
- ADR/doc updates: ADR11, ADR12, P13, P14; koreksi FRONTEND.md (34e9b21 adalah commit, tree 37510826bfedb447ea572f0b72cd5577f7bd0270).
- Next milestone: M02 (Laravel API + Neon dev). Tutup M01 setelah push/PR: CI hijau dan preview Vercel PR cocok dengan `check-live`.

## Template laporan milestone

### MNN — Nama

- Status:
- Branch/commit/PR:
- Tanggal:
- Scope dan FR/BR:
- Dependency verified:
- File berubah:
- Endpoint/migration/config baru:
- Environment/data:
- Commands:
- Actual results:
- Evidence path:
- Acceptance gates passed:
- Acceptance gates blocked/failed:
- Security/finance/privacy implications:
- External mutation performed dan dasar otorisasi:
- Known limitations:
- ADR/doc updates:
- Next milestone:

### Sesi 3 (10 Oktober 2026) — layanan inti, mobile, artefak deploy

- Instruksi pemilik: kerjakan semampunya lintas milestone (izin VPS/Docker/PC), hemat SSD, desain mobile boleh kolaborasi Google Stitch. Dicatat sebagai P15.
- Branch `codex/m06-m12-layanan-inti`, PR https://github.com/morrispes5/RT-05-TAKEDA/pull/12 (belum merge).
- Logbook #1–#4, Tugas 03/04, ERD v1.1 (31 tabel) dibaca dari Google Drive. Tabel domain mengikuti nama ERD v1.1 (ADR17 rencana): akun, token_registrasi, permohonan_akun, rumah, pemilik_rumah, keluarga, warga, penghunian, kategori/pengaduan/foto/riwayat, aspirasi/riwayat, agenda, pengumuman, notifikasi, preferensi, tarif/tagihan/pembayaran/alokasi iuran, transaksi_kas/riwayat. Penyesuaian v1: rupiah bigint, outbox/idempotency/audit_logs.
- API: 82 route implemented (OpenAPI 1.0.0-m12, 33 planned: konten publik CMS M13/M14, media terpisah, device push, app-version).
- Bukti:
  - CI API (Postgres 17, role runtime): 71 tes lulus termasuk identitas, keuangan (snapshot tarif, multi-bulan, parsial ditolak, idempotency replay/409, alokasi ganda ditolak DB, pembalikan sekali, koreksi atomik, ledger immutable), layanan (anonimitas feed/detail/riwayat/notifikasi, edit pemilik, versi 409, foto re-encode & spoof 415, outbox dedup).
  - Smoke HTTP lokal → Neon dev: 24/24 lulus (login, keluarga, iuran Rp75.000, transparansi tanpa PII, saldo kas 530.000, anonim, 403 warga, akun menunggu, token no-store, AMOUNT_MISMATCH, replay, 409, pembalikan, inbox, Google Calendar).
  - CI Infra images: compose valid, image API + website build, smoke gateway (/health/live, /api/v1, /profil, 404 JSON) lulus.
  - Mobile: `flutter analyze` bersih, `flutter test` 13 lulus (lokal); CI build APK debug berjalan.
- Bug nyata ditemukan & diperbaiki: catch-up tagihan melewatkan bulan berjalan (konversi Asia/Jakarta→UTC); timestamptz(0) membulatkan ke atas sehingga outbox tertahan; FK self-reference sebelum PK; Sanctum provider tidak terdaftar karena --no-scripts.
- Lingkungan PC: Flutter di C:\Users\USER\dev\flutter (1,4 GB, Android saja). WSL/Docker lokal sengaja TIDAK dipasang (hemat SSD); tes Postgres/Redis/Docker di GitHub CI. Emulator Pixel_8a dinyalakan.
- Neon dev di-reset (migrate:fresh, branch dev sintetis) dan di-seed `rt05:demo-seed`; password akun demo hanya ada di `/tmp/demo-seed.txt` lokal (Git Bash), tidak di repo.
- VPS: Hostinger KVM 2 srv2030339.hstgr.cloud 187.77.113.136, Ubuntu 24.04 + Coolify. SSH dari agent ditolak pengaman otomatis; port 8000 (panel Coolify) tidak terjangkau dari luar. DNS morriz.tech: @ → 2.57.91.91, www CNAME; record `takeda` BELUM dibuat (sesi terhenti karena batas pemakaian).
- Blocked/tersisa: DNS takeda + takeda-staging; deploy Coolify (butuh URL/akses panel Coolify; credential production dimasukkan pemilik sendiri ke Coolify); branch Neon production role rt05_app; SMTP; FCM; signing key rilis; website CMS ke API (M13/M14); UAT.

### Sesi 4 (10 Oktober 2026) — emulator, DNS, siap deploy

- PR #12 merged (00cd078) setelah API, Infra images, Mobile, Repository checks hijau.
- Emulator Pixel_8a: APK CI terpasang; login warga demo → beranda (iuran Oktober Belum dibayar), iuran (Agustus/September Lunas), layanan (pengaduan anonim "Identitas disembunyikan"), akun/keluarga; login pengurus → ringkasan (saldo Rp530.000, 3 rumah, 1 permohonan) → catat iuran Oktober A-1 → saldo Rp605.000, rekap 1 lunas/2 belum. Bukti: docs/evidence/mobile/01–08.
- DNS: A takeda dan takeda-staging → 187.77.113.136 dibuat lewat hPanel (izin pemilik); resolusi 8.8.8.8 terverifikasi; HTTPS ke host menjawab 503 dari proxy Coolify (belum ada aplikasi).
- Neon: branch staging (dari dev, data demo) dibuat; role rt05_app di branch production dibuat via SQL (bukan neon_superuser). Env server ditulis ke infra/env/.env.staging dan .env.production (gitignored, tidak dicetak).
- Deploy: infra/compose.vps.yml + infra/scripts/deploy-vps.sh (ADR18). Menunggu pemilik menjalankan script di Konsol web Hostinger (agent tidak menjalankan perintah shell di server).
- Keterbatasan: staging memakai password rt05_app yang sama dengan dev (ALTER ROLE ditolak di branch turunan); push FCM, SMTP, CMS website→API (M13/M14), signing key rilis, UAT belum.

### Sesi 5 (11 Oktober 2026) — deploy staging lewat Konsol web

- Otorisasi langsung pemilik: jalankan instruksi deploy staging dari Claude melalui Chrome dan beri kabar setelah selesai. Target hanya `takeda-staging.morriz.tech` / project `rt05-staging`.
- Baseline source server/lokal: `53a8b10c9156fa6dcbd57d623863efb238f39d64`. Perbaikan lokal disimpan pada branch `codex/m04-staging-routing`; server menjalankan baseline tersebut dengan patch empat file yang sama. Patch belum berada pada `origin/main`.
- Build pertama lima image berhasil (~311 detik), deploy script exit 0. Migrasi: `Nothing to migrate`; hak DML role runtime diterapkan. Env server berada di `/root/.rt05/.env.staging`, mode 600; direktori mode 700.
- Dua masalah live ditemukan dan diperbaiki: label Traefik berbentuk mapping tidak menginterpolasi nama label sehingga HTTPS menjawab 503; chain proxy tidak mempertahankan HTTPS sehingga URL aset HTTP diblokir browser. Label kini memakai list `key=value`; gateway mempercayai proxy privat; website menerima `TRUSTED_PROXIES` dan APP_ENV staging.
- File implementasi: `infra/compose.vps.yml`, `infra/compose.production.yml`, `infra/docker/gateway.Caddyfile`, `website/bootstrap/app.php`. Hanya gateway/web staging dibuat ulang setelah perbaikan; tidak ada operasi mutasi pada container layanan lain, DNS, firewall, atau production.
- Verifikasi 07:31 WIB: HTTPS valid tanpa bypass; `/health/live`, `/health/ready`, `/`, `/profil`, `/api/v1` semuanya HTTP 200; ready mengembalikan database ok. Browser Chrome memuat CSS/JS/gambar HTTPS dan navigasi profil berhasil. API/web/Redis healthy; worker/scheduler Up; enam container staging restart count 0.
- Lokal: `php artisan test --compact` lulus 9 tes/155 assertion; pemeriksaan repo dan `git diff --check` lulus. Caddy validation, Compose config, build web ulang (~11 detik) berhasil.
- Insiden rahasia: setelah env ditempel dengan terminal echo off, pembacaan AX browser masih mencatat nilai textarea dalam keluaran alat. Tidak ada nilainya pada source atau evidence tersimpan; clipboard dibersihkan. Rotasi password role database dan APP_KEY staging diperlukan sebagai tindak lanjut; password runtime dev yang sama perlu ditangani bersama. Rotasi belum dilakukan.
- Handoff lengkap: [docs/evidence/m04/STAGING_DEPLOY_2026-10-11.md](evidence/m04/STAGING_DEPLOY_2026-10-11.md). Jangan menjalankan ulang script yang melakukan reset ke `origin/main` sebelum patch disatukan ke main, karena akan mengembalikan dua bug deploy.
- Batas hasil: deploy/smoke staging selesai; gate M04 menyeluruh (Neon write, job/heartbeat, restart persistence) dan M15/M16 belum dinilai ulang pada sesi ini.

### Sesi 6 (11 Oktober 2026) — verifikasi staging, APK staging, temuan rahasia

- Verifikasi dari PC: `/health/ready` 200 (database ok), `/health/live`, `/api/v1`, `/`, `/profil` 200; `POST /api/v1/auth/mobile-login` tanpa body → 422, `GET /api/v1/auth/me` tanpa token → 401. `https://takeda.morriz.tech` masih sertifikat default Traefik (production belum di-deploy).
- Patch routing sesi 5 dibawa ke main lewat PR #14 (branch `codex/m04-staging-routing`).
- APK debug dengan `API_BASE_URL=https://takeda-staging.morriz.tech` dibangun via workflow_dispatch (run 38099378306, sukses), dipasang ke emulator Pixel_8a; layar login tampil. Bukti: docs/evidence/mobile/09-login-staging.png. Login ke staging belum diuji agent (credential ke host non-lokal diketik pemilik sendiri). Catatan: kunci debug CI berbeda per run, jadi APK lama harus di-uninstall sebelum memasang yang baru.
- Temuan: password `rt05_owner` di `.env.staging` identik dengan `.env.production` (role disalin saat branch Neon dibuat), sehingga insiden sesi 5 juga mengenai credential owner production. Rotasi oleh agent ditolak pengaman (penulisan secret store); **blocked → pemilik**: reset password `rt05_owner` di branch production (dan staging/dev) serta buat APP_KEY production baru sebelum deploy production. Langkah ada di docs/DEPLOYMENT.md (Rotasi credential).

## Checkpoint sesi

### Sesi 7 (11 Oktober 2026) — koordinasi dan pemulihan M03 setelah listrik mati

- Instruksi terbaru: Codex mengelola Claude Code, Grok, dan Kimi dengan ownership
  file terpisah, satu milestone beserta gate sebelum maju; target sampai M05
  bertahap, semua perbedaan planning/Drive capstone dilaporkan. Pemilik menyediakan
  Chrome Hostinger dan mengizinkan terminal/emulator serta akses deployment.
  Otorisasi dicatat di DECISIONS dan COORDINATION; tidak meminta ulang akses.
- Run Orca `run_2d500f79d407` dipulihkan dan coordinator diikat ulang pada runtime
  setelah listrik mati. Sesi Claude yang sudah dipulihkan pemilik dipakai kembali;
  tidak mereset konteks, provisioning, database, atau pekerjaan pengguna.
- PR #14 diverifikasi lima cek SUCCESS, ditinjau, lalu merged dengan HEAD
  `8a723f9` ke merge commit `c644b84`. Branch `codex/m03-async-recovery`
  dibuat dari baseline itu. Server tidak berubah akibat merge lokal/GitHub.
- Pembagian: Claude `rest-api/` (dispatcher, job, failure parking, heartbeat dan
  tes); Grok `infra/` serta workflow API/infra (Redis terpisah, worker, recovery
  drill); Kimi laporan penerimaan independen; Codex Git, kontrak, dokumen dan
  verifikasi gabungan. Tidak ada agent lain mengubah Git pada tahap ini.
- Audit awal Kimi menemukan dispatcher sinkron tanpa Redis job, satu Redis
  untuk antrean/cache, serta bukti restart yang belum ada. Backend dan infra
  diserahkan dengan worker_done diterima. Laporan di `docs/evidence/m03/`.
- Kontrak: `ProcessOutboxEvent` membawa UUID, inbox/completion atomik di Postgres;
  lease/stale replay; event gagal diparkir lewat `failed_at` dan retry per UUID.
  Config queue `retry_after=180`, `after_commit=true`; connection queue/cache
  terpisah; probe internal `rt05:heartbeat-check`. ERD/ASYNC_JOBS diperbarui;
  tidak ada endpoint HTTP baru sehingga kontrak OpenAPI tidak berubah.
- Validasi yang sudah dijalankan: `node infra/scripts/check-repo.mjs` lulus
  (470 berkas pada checkpoint integrasi); `git diff --check` lulus;
  `website/: php artisan test --compact` lulus 9 tes/155 assertion.
  Website tidak diubah pada branch M03, sehingga tidak ada ekspor preview baru.
- Backend lokal: Pint passed; `RT05_SKIP_TEST_MIGRATIONS=1 php vendor/bin/phpunit
  tests/Feature/HeartbeatTest.php tests/Unit` passed 10 tes/50 assertion tanpa
  koneksi database. Tes Postgres/Redis penuh menunggu CI; angka ini bukan
  kelulusan gate recovery.
- Infra statis `check-m03-compose.mjs` dan `bash -n` lulus. Sesudah handoff,
  Codex memperbaiki kepemilikan PID worker/scheduler dengan exec PHP, memeriksa
  inbox kosong/outbox committed sebelum SIGKILL, menunggu dua delivery drain,
  mengikuti AOF everysec, dan menambah path filter CI skrip recovery.
- Dokumen capstone Tugas 03/04 dibaca melalui Google Drive; sumber dicatat di
  SOURCES; Logbook 1/2/3 dan brainstorm turut dibandingkan. Semua selisih yang
  teridentifikasi dicatat di CAPSTONE_ALIGNMENT.md, termasuk flow approval
  registrasi utama dan tipe nominal. Chrome Hostinger dapat diinspeksi melalui computer-use; emulator
  Pixel_8a dinyalakan, `adb shell getprop sys.boot_completed` mengembalikan 1.
  Belum ada login emulator atau redeploy staging pada checkpoint ini.
- CI aktual kode `0d678bb` pada PR #15: API run 38112554974 SUCCESS,
  88 tes/727 assertion; kill setelah commit, duplikat, AOF everysec restart,
  queue-loss replay (attempts=2/inbox=1), heartbeat worker/scheduler,
  runtime/migrator smoke rollback=0 dan OpenAPI. Infra run 38112554907
  SUCCESS: Compose, build API/web, gateway smoke. Hygiene/Vercel keduanya
  SUCCESS. Bukti rinci: `docs/evidence/m03/CI_RESULTS.md`.
- Review final Kimi memeriksa log CI langsung dan menutup B01–B05/N01–N04;
  seluruh gate M03 PASS. Docker/WSL lokal tetap tidak dipasang sesuai ADR19;
  CI sintetis ini bukan bukti deployment VPS baru. Tidak menjalankan tes Neon.
- Kimi aktif mengaudit meskipun composed startup Orca keliru menandai
  `agent_prompt_stalled`; laporan tersimpan. Coordinator memulihkan tracking
  tanpa menggandakan atau merestart agent yang masih bekerja. Review final
  dikirim sebagai prompt biasa dan task dipulihkan manual berdasarkan laporan
  tersimpan; tidak mengklaim worker_done diterima dari capability yang dicabut.
- Langkah berikutnya: merge penutupan M03, kemudian staging M04 karena gate
  M03 telah terbukti. Insiden credential
  sesi 5–6 tetap open; production/UAT/signing/SMTP/FCM bukan hasil tahap ini.

### Sesi 8 (11 Oktober 2026) — M04 setelah M03 lulus

- PR #15 merged `27a3e5b` sesudah lima cek SUCCESS pada `ea4179e`;
  kode/API/infra diuji ulang, review final Kimi PASS. Branch M04:
  `codex/m04-staging-recovery`, dari main yang sudah memuat M03.
- Claude menyerahkan probe CLI `rt05:staging-smoke`: APP_ENV staging dan
  flag konfirmasi wajib sebelum akses DB; satu event sintetis tanpa penerima,
  akun, inbox atau keuangan. Guard *_test CI lama tidak dilonggarkan.
- PR #16 pada `75dee91`: lima check SUCCESS. API run 38113599864 lulus
  93 tes/766 assertion (lima StagingSmokeTest); infra 38113599888 dan hygiene
  38113599875 SUCCESS. Bukti `docs/evidence/m04/CI_RESULTS.md`; ini belum
  mencakup skrip rollout infra berikutnya maupun operasi live VPS.
- Grok menyiapkan rollout SHA tetap dan checkout release terpisah; Kimi
  memeriksa batas tindakan, schema/privasi, credential dan bukti live.
- Preflight nyata Chrome Hostinger ada di `docs/evidence/m04/PREFLIGHT.md`.
  Server mempunyai empat patch routing lama belum di-commit; dipertahankan.
  Available RAM 5614 MiB dan disk 80G; Docker 29.8.2/Compose 5.6.0.
  Coolify/aplikasi lain berjalan; tidak disentuh.
- Dua password Redis staging belum ada. AUTH tetap wajib; provisioning
  khusus staging harus menjaga credential/APP_KEY/DSN yang sudah ada.
  Tidak merotasi credential production yang sebelumnya ditolak pengaman.
- Setelah handoff Grok, Codex menutup temuan integrasi: same-SHA enam service,
  snapshot volume/mount dan unrelated ID/StartedAt, compatibility rollback,
  timeout probe, serta marker pending yang harus selesai dengan attempts
  sama setelah Redis AOF restart. Helper Python hanya mengisi dua key Redis
  staging kosong/hilang secara atomik pada env existing privat; tanpa output
  nilai atau perubahan DSN/APP_KEY. `bash -n`, empat pure synthetic tests,
  check-m03-compose, check-repo dan diff-check lokal lulus; belum dijalankan
  terhadap file env/server nyata. Reviewer pengganti Claude memeriksa kode.
- Gate live M04 masih pending: rollout baru, Neon read/write sintetis,
  heartbeat empat komponen, restart/persistence dan pemeriksaan service lain.
  M05 belum dibuka untuk implementasi baru sebelum bukti remote M04.
- Audit baca-saja kesiapan M05 oleh Claude ada di
  `docs/evidence/m05/READINESS_REVIEW.md`; belum implementasi baru atau gate
  mobile. M05 dapat dibuktikan dengan health request nyata; login layanan
  M06 dan UAT fitur berikutnya bukan prasyarat fondasi M05.
- Kimi menyelesaikan checkpoint kode backend, tetapi dispatch review infra
  berikutnya berhenti karena provider 403 batas penggunaan 5 jam. Task
  `task_9689bdf377b5` ditandai blocked lewat pemulihan coordinator, tanpa
  memalsukan worker_done. Sesi tidak ditutup/diganti atau diulang saat limit.
  Review independen integrasi infra dialihkan kepada Claude.

### Penutupan operasi M04 (11 Oktober, sesudah sesi/kuota dipulihkan)

- Instruksi terbaru pemilik: bila Kimi limit, alihkan tugas ke Grok, pertahankan
  sesi Kimi. Review acceptance final M04 memakai Grok, Dispatch baru
  `ctx_457c94ed8b6a`; kepemilikan file review saja. Codex tetap pemilik Git/VPS.
- Provisioning hanya dua key Redis staging kosong melalui helper yang blob
  SHA256-nya cocok; file env root mode 600/direktori 700, credential lain
  dipertahankan, tidak ada nilai dicetak. Ini sudah dieksekusi, bukan pending.
- Rollout pertama62 menemukan kesalahan nyata opsi `compose run --no-build`;
  berhenti sebelum migrasi/API. Dipulihkan dari image62 tanpa edit worktree:
  migrasi failed_at applied, grant runtime DML, up stack hanya project sendiri.
  Perbaikan opsi `run --rm --no-deps --pull never` dan guard CI di12b4642.
- Lima cek PR #16 pada12b sukses: API38115505380 (93 tes/766 assertion),
  infra38115505350, hygiene38115505386, Vercel dan Preview Comments.
- Rollout otomatis final12b benar-benar selesai di Hostinger. Current-sha12b,
  previous62; enam service image SHA sama dan worker/scheduler ID sama API.
  Source legacy dengan empat patch routing belum commit tetap dipertahankan.
- Runtime smoke final12b PASS: Neon staging pooled rt05_app verify-full
  read/write rollback0 DDLdenied, direct owner rollback0; event published1
  tetap tersimpan sesudah Redis antrean AOF restart dan completed1/inbox0.
  Empat heartbeat sehat; tiga volume name/CreatedAt dan 13 unrelated ID/StartedAt
  sama. Diff baseline unrelated dari sebelum operasi62 ke12 comparison=0.
- GET luar VPS TLS valid: live/ready/API root dan empat rute website200;
  ready databaseok; tanpa token auth/me401; rute tidak ada404. Profil Agus,
  aset beranda/profil tidak memakai HTTP. API /profil belum M13 (404 expected).
- Neon connector mengonfirmasi staging terpisah dari dev/production; pencarian
  substring host yang diizinkan pada env cocok dengan compute staging, tanpa DSN.
  Bukti lengkap `docs/evidence/m04/LIVE_RESULTS.md`. Review Grok final menerima
  gate fungsional pada `docs/evidence/m04/GROK_ACCEPTANCE_REVIEW.md`.
- Gate fungsional M04 terpenuhi. Rotasi credential DB/APP_KEY insiden lama
  belum selesai karena pengaman otomatis sebelumnya menolak (secret store);
  tidak dicoba lewat jalur lain. Tidak mengklaim keamanan production/M16.
  M05 dibuka setelah review, pembukuan dan merge PR16; hanya fondasi mobile.

### Checkpoint M05 — implementasi dan review awal

- Branch `codex/m05-mobile-foundation`, rencana dipush pada `0309f3e` setelah PR16 merged. Scope hanya fondasi M05; layanan bisnis historis M06+ belum diterima oleh gate baru.
- Claude memiliki `mobile/**`: config, health, secure session, go_router, brand/font terbundel, lokalisasi dan tes skala teks. Overflow tata letak lama ditemukan lewat widget test dan sedang diperbaiki; tidak ada perubahan aturan bisnis.
- Grok menyerahkan workflow/guard CI awal dan laporan `docs/evidence/m05/GROK_CI_RESULT.md`. Review Codex menemukan perbedaan penerimaan slash akhir/port dengan Dart; follow-up Grok aktif untuk menyamakan kontrak. Belum ada run GitHub atau APK baru.
- Pemilik memperkirakan kuota Kimi tersedia lagi. Sesi sama mulai merespons audit, tetapi dua `worker-start` diberi `agent_prompt_stalled` oleh Orca; laporan completion konteks M04 lama ditolak `inactive_dispatch`. Ini bukan bukti gate baru. Sesi dipertahankan dan scope diarahkan ke audit rencana M05 saja; Grok tetap melanjutkan pekerjaan utamanya.
- `docs/MOBILE.md` menjelaskan struktur fondasi aktual, konfigurasi origin/HTTPS, health publik sebagai gate M05, dan pilihan kecil label navigasi maksimum skala1,3 (isi layar mengikuti skala sistem). Gate analyze/test baru, artifact CI, health emulator, offline/retry dan review final masih pending.
- `node infra/scripts/check-repo.mjs` (516 berkas pada pemeriksaan Codex) serta `git diff --check` lulus pada checkpoint dokumentasi; angka dapat bertambah saat worker menulis. Tidak menjalankan Gradle/APK lokal, tes/factory Neon, atau redeploy VPS.

Integrasi setelah handoff: Claude menyelesaikan75 tes, Grok menyerahkan guard
yang telah dikoreksi. Codex menambahkan validasi port/bentuk mentah URL dan dua
tes config, flag Android `allowBackup=false`, serta self-test guard CI Node22.
Hasil lokal Codex: `flutter analyze` No issues found; `flutter test`77/77;
format25 file0changed; self-test guard, `check-repo`520 file dan diff-check lulus.
Completion audit rencana Kimi akhirnya diterima pada ctx_820928d88366
(worker-show completed/succeeded); retry duplikat ditolak, tidak dihitung ulang.
Tiga butir rencana implisit dibuat eksplisit. CI/APK dan emulator tetap pending;
scope fitur/business/API/ERD tidak berubah, sehingga kontrak API/schema tidak
perlu diubah untuk fondasi ini.

### Remediasi credential12 Oktober — source dan staging isolasi PASS, rotasi OPEN

- Insiden historis DB/APP_KEY tetap open dan menghalangi data warga nyata/
  production. Pemisahan role DDL semestinya ditutup pada fondasi staging,
  tidak ditunda ke M16. Tidak mencoba ulang atau mengakali penolakan otomatis
  penulisan secret store; operator harus memberikan bukti rotasi nonsecret.
- Baseline ba3528d: reproduksi `docker compose --env-file` example eksplisit
  dan env sintetis, production+VPS `config --format json` menunjukkan key
  DATABASE_URL_UNPOOLED pada API, tiga worker, scheduler dan migrate.
  Nilai env/DSN asli tidak dibaca/dicetak dan tidak ada koneksi DB.
- Patch: key direct hanya `migrate.environment`; PHP tidak mendaftarkan
  pgsql_migrations bila URL direct tidak tersedia; TLS hanya melewati koneksi
  migrasi yang tidak tersedia, runtime tetap strict; smoke/grant menolak
  sebelum DB call. Direct smoke lewat job migrate sementara. Deploy/rollback
  memeriksa graph Compose efektif, release lama tanpa isolasi ditolak.
- Root .dockerignore menutup jalur COPY env/cache/storage privat pada semua
  stage. CI BuildKit menguji canary env/cache sintetis beserta kontrol sumber,
  logo dan contoh env yang harus tetap tersedia. Tidak mengganti website/mobile,
  aturan bisnis, schema atau kontrak HTTP/OpenAPI/ERD.
- File: infra/compose.production.yml; check_database_isolation.py;
  check-build-context.sh; deploy-vps.sh/deploy-staging-immutable.sh;
  staging-runtime-smoke.sh; .github/workflows/infra.yml; config/database.php,
  TlsPolicy, DatabaseSmoke/GrantRuntimeRole; DatabaseIsolationTest,
  TlsPolicyTest dan HealthTest; SECURITY/DATABASE/DEPLOYMENT/PROGRESS.
- Validasi lokal: Compose5.2.0 production+VPS resolved graph PASS setelah patch;
  guard --self-test PASS19 kasus bocor/misconfig dan dua kontrol valid; phpunit filter
  DatabaseIsolationTest|TlsPolicyTest PASS11 tes48 assertion. Bootstrap tetap
  menolak host nonlokal/database selain *_test; RT05_SKIP_TEST_MIGRATIONS=1
  hanya untuk focused tests tanpa DB. Tidak melakukan factory/tes Neon.
- PHP syntax empat file PASS, Bash syntax empat script PASS, Pint PASS,
  check-m03-compose PASS, check-repo538 berkas dan diff-check PASS.
  Docker CLI tersedia tetapi daemon lokal tidak jalan; tidak menghidupkan/
  memasang Docker/WSL atau mengklaim BuildKit lokal. Full API/BuildKit/image
  verifikasi menunggu CI. Investigator independen selesai; reviewer kandidat
  menemukan bypass query username/password terhadap parser Laravel. Root
  mengonfirmasi sumber dan menolak override credential, termasuk percent/
  array/NUL dan username JSON encoded; opsi TLS/channel_binding tetap valid.
  Tidak ada temuan konkret lain pada satu siklus review. Folder pengguna
  .agents/ tetap untracked.
- Pada checkpoint ini VPS masih deployment yang terakhir diverifikasi12b4642;
  source patch belum di-deploy. Status kode dan operasi live harus dipisahkan.
  Runbook rotasi kini menjaga env atomik, inventaris data terenkripsi/revokasi
  sesi, dan bukti penolakan credential lama; tidak menghapus env terlebih dulu.
- [PR18](https://github.com/morrispes5/RT-05-TAKEDA/pull/18), source2b8dbce:
  seluruh lima checks SUCCESS. [API38190853171](https://github.com/morrispes5/RT-05-TAKEDA/actions/runs/38190853171)
  PASS100 tes785 assertion, Pint, worker/Redis recovery, runtime DML/DDLdenied,
  direct migration smoke dan OpenAPI. [Infra38190853238](https://github.com/morrispes5/RT-05-TAKEDA/actions/runs/38190853238)
  PASS2m31s: BuildKit lima canary env/cache tidak ikut COPY, source/logo/examples
  tetap tersedia; kedua graph Compose resolved dan guard19 kasus PASS;
  kedua image terbangun dan HTTP image smoke PASS. Hygiene38190853200 dan
  Vercel/Preview Comments PASS. Runtime migration/grant/bootstrap sintetis
  tetap berfungsi; caller direct smoke pindah ke job, bukan container API.
  Ini bukti kode/build, belum bukti patch diterapkan atau credential dirotasi
  di VPS. Dokumen commit berikutnya tidak mengubah source yang diuji.
- Head penutupan6a8d4f8 identik source2b8 untuk kode/workflow. Semua lima
  checks terbaru SUCCESS: API38191265964 (100 tes), Infra38191265941,
  Hygiene38191265944, Vercel dan Preview Comments. PR18 merged
  `8e2d8a5393273d90ce0c2446c23e8ff9b97cb71e` pada01:19:33UTC.
- **Rollout staging aktual PASS**: hostname srv2030339 via konsol Hostinger
  yang diotorisasi. Helper blob6a8 SHA256
  e39ec37008ad630bfc46be5b3dbac94393ca94eb9e7857c04db026b3fd655f28 cocok
  dengan Git; umask077, job556073 mulai01:24:34UTC dan selesai exit0.
  Log privat `/root/rt05-security-6a8d4f8-deploy.log`. Footer menyatakan
  Selesai staging SHA6a8d4f8; graph isolasi PASS sebelum build/rollout.
  Lima runtime memakai image API yang sama; ID image
  b93025ee869d0d2eea010c597ffe57b93c2752caafcf38c5db34f1ea452deb76.
- Bukti runtime sesudah recreate: `docker exec ... printenv
  DATABASE_URL_UNPOOLED >/dev/null` pada api, worker-default, worker-media,
  worker-exports dan scheduler semuanya exit1 (key absent); tidak mencetak
  nilai. API direct smoke ditolak dengan pesan koneksi migrasi tidak tersedia,
  exit2, sebelum akses DB. DML smoke API: PG17.11/rt05_app, pooled,
  verify-full, tulis+baca ok, rollback0 dan DDLdenied.
- Kontrol operator: `compose run --rm --no-deps --pull never migrate php
  artisan rt05:db-smoke --connection=pgsql_migrations` pada tag6a8:
  rt05_owner/direct, verify-full, tulis+baca ok dan rollback0. DDL tidak
  diprobe pada job owner. Docker ps -aq filter project/service migrate kosong
  sesudah job --rm, tidak meninggalkan container DDL. Tidak menjalankan
  migration/factory/seed destruktif.
- Heartbeat aktual default1s/media2s/exports1s/scheduler59s. Pipeline
  assert_staging_images/volumes/unrelated lulus sebelum footer selesai.
  Redis-data CreatedAt2026-10-11T00:26:59Z, api-storage00:27:01Z,
  apk-downloads00:27:19Z dipertahankan. Pohon legacy empat patch tetap ada;
  service lain, DNS, port80/443 dan firewall tidak diubah.
- Probe HTTPS luar VPS: live/ready/APIv1/profil200; ready databaseok.
  Tidak merotasi DB/APP_KEY, tidak mengubah env privat existing, tidak deploy
  production atau memasukkan data warga. R08 selesai untuk source/staging;
  R07 tetap OPEN sampai bukti rotasi/revokasi nonsecret dari operator tersedia.
  Rollback ke12b yang masih membagikan migrator ditolak oleh guard; riwayat/
  image lama tidak dihapus dan tidak disebut target rollback aman.

### M05 — bukti source final dan emulator, gate PASS

- Source `13de24e230b44dd78b382260013108b5daf1d84a`, PR17. Seluruh delapan
  checks SUCCESS: Mobile38135976078 (format25 file0changed, analyzer bersih,
  77 tes dan APK dev/staging), Infra38135976074, Hygiene38135976098,
  Vercel dan Preview Comments. [CI_RESULTS.md](evidence/m05/CI_RESULTS.md).
- `gh run download`, `Get-FileHash`/scan ZIP Python, `aapt2 dump badging/xmltree`
  dan `adb install`: dua checksum cocok, aset SVG identik website, delapan
  TTF, nol pola DSN/credential yang diperiksa; allowBackup=false dan cleartext
  debug hanya host lokal. Instalasi staging Success setelah hanya paket uji
  lama kosong dihapus karena signing debug berbeda.
- Emulator Pixel_8a: startup staging health HTTPS nyata PASS, airplane/Wi-Fi/data
  offline menampilkan error; jaringan dipulihkan dan Coba lagi pada PID yang
  sama kembali health ok. UUID response tercatat di UI/logcat. Skala Android
  1,3/2,0 terbaca, scroll tombol tetap dapat dijangkau, ikon native resmi;
  tidak ada exception/overflow/crash. [LIVE_RESULTS.md](evidence/m05/LIVE_RESULTS.md)
  dan tujuh screenshot aman tanpa akun/data warga. Pengaturan emulator restored.
- Drill runtime memakai guest; preservasi token/race dibuktikan 14 session
  tests dalam77 CI, bukan autentikasi akun nyata. Tidak mengklaim korelasi
  UUID access log VPS, UAT, APK signed, SMTP/FCM atau gate M06+.
- Claude review CI PASS dan Grok review sumber mobile PASS. Kimi sesi sama
  membaca tujuh screenshot dan bukti aktual, verdict akhir PASS pada
  `task_84918b406e92` / `ctx_94fad7e0330f`. Worker_done `msg_7b7c8f755a8a`
  seq156 diterima, completed/succeeded; receipt awal agent_prompt_stalled
  tidak membuktikan limit. Sesi retained user_requested sebelum ack delivery.
  Tidak membuat retry duplikat. [KIMI_ACCEPTANCE_REVIEW.md](evidence/m05/KIMI_ACCEPTANCE_REVIEW.md).
- `check-repo`532 berkas dan `git diff --check` PASS pada checkpoint bukti.
  Perbedaan kosmetik banner STAGING dengan jam status bar dicatat di
  CAPSTONE_ALIGNMENT; source frozen, tidak ada perubahan schema/API atau deploy.
- Root menerima gate M05 berdasarkan bukti aktual dan review independen.
  Commit berikutnya hanya dokumentasi/screenshot aman; source mobile/workflow
  identik source13de24e. Sebelum merge PR17, check terbaru harus SUCCESS.
  Target sampai M05 terpenuhi secara fungsional; pekerjaan baru M06 tidak
  dibuka. Tahap berikutnya nanti: rekonsiliasi flow approval Drive/aturan bisnis
  dan gate identitas M06, dengan insiden credential historis tetap open.

10 Oktober 2026 (M01): checkout lokal pemilik berada di `Documents/RT X TAKEDA/RT-05-TAKEDA/`; folder induk `RT X TAKEDA/` berisi paket MD asli (tidak di-commit). PR #10 merged. Sesi M02: branch `codex/m02-api-neon-foundation`, PR #11. Neon dev sudah dimigrasi (5 migration fondasi). `rest-api/.env` lokal menunjuk Neon dev. php.ini lokal: pdo_pgsql/pgsql/intl/sodium diaktifkan. Tidak ada migration, image, atau job. Input belum tersedia: credential Neon, akses VPS/DNS (ditawarkan pemilik via Chrome untuk M04), SMTP, FCM, signing key, Flutter SDK.

Catat Git status, perubahan pengguna yang belum commit, migration yang sudah applied,
image/tag deploy, jobs pending, dan credential input missing tanpa menuliskan nilainya.

Jangan mengulangi provisioning/migration/deploy yang sudah berhasil hanya karena sesi baru.
Selesaikan perubahan pengguna dengan hati-hati; tidak reset/force-push.

## Bug/risiko

| ID | Severity | Domain | Repro/bukti | Milestone | Status |
| --- | --- | --- | --- | --- | --- |
| R01 | medium | website/release | `package-frontend.ps1` setelah dipindah ke `website/` menghasilkan ZIP kosong yang lolos verifikasi (filesVerified 0), lalu CRLF pada arsip subtree | M01 | fixed (350390a), diverifikasi 201/201 |
| R02 | low | docs | FRONTEND.md/SOURCES.md menyebut 34e9b21 sebagai Git tree; sebenarnya commit | M01 | fixed |
| R03 | medium | deploy preview | Root Directory Vercel belum diubah; tanpa jembatan root, merge akan memutus preview | M01 | mitigated (ADR12), menunggu pemilik |
| R04 | medium | mobile | Flutter SDK dahulu belum terpasang | M05 | resolved: Flutter3.47.7/Dart3.13.5; analyze77 tests/dua APK CI dan emulator staging lulus11 Oktober |
| R05 | high | database | pdo_pgsql named prepares + pooler Neon → transaksi gugur 25P02 pada tulis pertama | M02 | fixed (ADR14), terverifikasi di Neon pooled |
| R06 | medium | dev env | Docker Desktop tidak jalan: WSL2 belum terpasang (Windows Home) | M02/M03 | accepted limitation ADR19: build Docker/Postgres/Redis di CI, runtime staging di VPS; tidak perlu instalasi Docker/WSL lokal untuk gate ini |
| R07 | high | security | Credential DB dan APP_KEY historis terpapar; role/password diwariskan antar branch | M02/M04 | open: rotasi/revokasi semua lingkungan terdampak dan audit belum terbukti; data nyata/production blocked |
| R08 | high | security | DATABASE_URL_UNPOOLED diwariskan ke lima runtime; COPY dapat memasukkan env/cache sebelum penghapusan layer | M04 | fixed: PR18 merged, full CI100 tests/BuildKit PASS, staging6a8d4f8 runtime key absent/direct denied/DML preserved terverifikasi12 Oktober; R07 tetap open |

## Bukti historis frontend

Lihat docs/website/FRONTEND_HANDOFF.md setelah M01. Angka tes di handoff adalah bukti commit terdahulu, bukan otomatis hasil untuk HEAD yang baru.

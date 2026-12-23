# Serah terima sesi — RT05 TAKEDA

Dokumen hidup untuk agent AI dan manusia yang melanjutkan pekerjaan. Isinya status saat ini, sisa pekerjaan, bug terbuka,
pertanyaan untuk pemilik, dan cara kerja operasional yang tidak terlihat dari kode. **Perbarui bagian 2–6 setiap kali
menutup sesi.** Sumber kebenaran status tetap [PROGRESS.md](PROGRESS.md); keputusan ada di [DECISIONS.md](DECISIONS.md).

Terakhir diperbarui: **Jumat 6 November 2026 ±18.00 WIB** (**baca "LANJUTKAN DARI SINI" dulu**; 5432 ditolak Biznet; jembatan WebSocket ADR55 lulus uji awal; Imunify360 hanya menantang IP VPN/WARP; staging tetap `33a25f8`, APK 1028). **Baca bagian 0 dulu.**

**6 Nov 2026 (sore) — jalur baru: jembatan WebSocket (ADR55).** Biznet menolak membuka 5432 (T744194: hanya VPS).
Neon menerima PostgreSQL lewat `wss://.../v2` port 443; jembatan `infra/shared/neon-ws-bridge.php` lulus uji di hosting
(PDO lewat unix socket, connect ±110 ms). Pemilik menolak relay/API di VPS pribadi, Oracle, dan pindah MySQL. Sisa
sebelum M16.2: uji ketahanan proses latar, integrasi watchdog/penyalaan di Laravel, dan cek **Imunify360 bot-protection**
di HP nyata (dari PC agent via Cloudflare WARP ditantang/403; dari IP VPS lolos). Tiket Imunify sengaja belum
dikirim (keputusan pemilik). Tiket T744194 sudah ditutup Biznet. Detail di PROGRESS 6 Nov.

**6 Nov 2026 — M16.1 GAGAL, production berhenti menunggu pemilik.** Nameserver `rt05takeda.com` sudah ke
`ns1/ns2.neohosting.id` (domain resolve ke hosting). Cek hosting lulus untuk ekstensi PHP, `finish_request`, FCM, dan
Resend 587/443, tetapi **firewall hosting menolak TCP keluar port 5432** ke mana pun (443/3306 terbuka), jadi Laravel
tidak bisa ke Neon. Hosting tidak punya PostgreSQL lokal. Jangan lanjut M16.2+ sebelum pemilik memilih: tiket Biznet
buka port 5432 keluar, atau API production di VPS (ADR54 butir 5). Berkas cek sudah dihapus dari hosting. PHP default
8.2 harus diganti ke 8.3/8.4 sebelum install. **Tiket Biznet T744194** (6 Nov 09.52, buka 5432 keluar) sedang Open;
balasan dibaca di portal Support. Setelah dibuka, uji ulang M16.1 (role uji perlu sandi baru atau role baru). Chrome menyimpan NXDOMAIN lama setelah ganti nameserver; restart Chrome
bila domain "tidak ditemukan" padahal DNS publik sudah benar.

**5 Nov 2026 — production resmi dimulai (ADR54).** Pemilik membeli Biznet NEO Web Hosting Personal Large + domain
**`rt05takeda.com`** (Active 5 Nov 2026 – 5 Nov 2027, perpanjangan portal Rp612.000/thn) dengan akun Biznet email khusus
RT. Neon production **sementara di akun Neon pribadi pemilik** (project baru, belum dibuat). Staging **tidak dipindah**
(VPS Biznet `takeda-staging.morriz.tech`). Urutan rilis: Lokal → Vercel preview → Staging → Production. Langkah M16.1–M16.10
ada di [M16_PLAN.md](M16_PLAN.md) bagian 8; berikutnya **M16.1 cek koneksi hosting → Neon 5432**. Akses browser: Claude
in Chrome terpasang di profil Chrome "Takeda" (portal Biznet sudah login); login cPanel dilakukan pemilik, agent tidak
mengetik kata sandi. Invoice MorrizTech INV/MZT/2026/11/001 (Rp499.000) sudah dikirim ke RT.

**3 Nov 2026 — koreksi lokasi staging dan impor pratinjau.** Deploy dan APK 1028 tanggal 2 Nov ternyata terpasang
di **VPS Hostinger lama** (alias `rt05-vps-v6`), padahal sejak 1 Nov DNS `takeda-staging.morriz.tech` sudah menunjuk ke
**Biznet `139.190.105.219`** (`ssh biznet`, user `morriztech` + `sudo -n`). Hostinger kini tidak terjangkau (masa
sewa habis 3 Nov); **jangan pakai `rt05-vps-v6` lagi.** Hari ini di Biznet:
env staging diarahkan ke `ep-proud-hill-b3jn0edf` (cadangan `/root/.rt05/.env.staging.bak-20261103-pratinjau1`),
deploy immutable `33a25f8` (percobaan pertama gagal di migrasi: saat load ~20 container hanya mendapat alamat IPv6
Neon, sedangkan Biznet tanpa IPv6; diulang dan lulus), APK 1028 + `versi.json` dipasang di `/unduh`. Impor
`--sampai=2026-09 --putihkan` dari PC ke `pratinjau-data-asli-2` selesai: 187 rumah, 380 bulan diputihkan, tunggakan di HP
Rp0, rekonsiliasi 0 masalah. Production tetap belum disentuh.

**2 Nov 2026 (pemilik: "lgsg ke main … database dll masih staging sampe kita tutup milestone 16"):** main
fast-forward ke `00d9196` (PR #107 ganti akun + temuan emulator + ADR53), lalu `33a25f8` (tes iuran tidak lagi
bergantung bulan berjalan; CI main merah sejak 1 Nov karena itu). Staging immutable **`33a25f8`**, migrasi
`2026_10_31_000100` jalan, `/health/ready` ok. APK **1028** (Senin 2 Nov 20.11 WIB) di `/unduh` + Drive ID tetap,
sertifikat rilis cocok. **Semua database tetap staging sampai M16 ditutup**; production belum disentuh.
Staging kini memakai branch Neon baru **`pratinjau-data-asli-2`** (`br-patient-feather-b36im3vt`, endpoint
`ep-proud-hill-b3jn0edf`, dari branch staging; cadangan env `/root/.rt05/.env.staging.bak-20261102`). Branch lama
`pratinjau-data-asli` (`ep-flat-sunset`) dibiarkan, belum dihapus. **Impor ulang `--putihkan` belum jalan:** menyalin
kredensial DB staging ke PC ditolak pengaman otomatis agent; skrip siap di scratchpad `priv/impor-pratinjau.sh` untuk
dijalankan pemilik (kredensial hanya di memori proses). Sebelum impor, branch baru berisi data uji staging tanpa 187 rumah.

**31 Okt 2026:** fitur ganti akun (satu orang, lebih dari satu akun, misalnya dua rumah) dilanjutkan di branch
`feature/mobile-switch-account` (PR #107). Pemilik memilihnya untuk dua rumah (ADR51); diaudit Claude dan digabung ke `main` setelah CI hijau.
Data tiap akun tetap terpisah. Rincian di PROGRESS bagian atas.

**31 Okt 2026 malam (ADR53):** pemilik memutuskan pemutihan bulan buku lama yang tidak dibayar, bayar di bawah tarif
tetap lunas (tanpa tunggakan), dan pencatatan tunai/transfer. Sudah di `main` (2 Nov). Impor production
memakai `--sampai=2026-09 --putihkan`; saldo awal kas resmi tetap diisi bendahara sekali (belum ada angkanya).
Bug pendaftaran ke rumah hasil impor diperbaiki (ADR53 butir 4). Pratinjau staging (ADR52) perlu impor ulang setelah deploy.

## LANJUTKAN DARI SINI — tab Iuran di website (Rabu 23 Des 2026, ADR64)

Halaman `/pengurus/iuran` (Catat, Excel, Tutup buku) dan API-nya ada di branch `codex/m18-admin-iuran-web`. Status merge dan deploy
ada di PROGRESS paling atas. Cara coba tanpa data asli: pratinjau statis (Vercel) atau website lokal tanpa `RT05_CONTENT_API`.

Urutan deploy ke hosting: (1) titik pulih Neon; (2) migrasi `2026_12_23_000100_m18_tutup_buku` saja, lalu grant tabel baru ke role
runtime dan catat di tabel `migrations`; (3) salin berkas lama ke `~/rt05/rollback-…/`; (4) pasang berkas API, lalu website dan
`public_html/build`; (5) singkirkan `bootstrap/cache/routes-v7.php` di **api dan web**; (6) cek 401 tanpa login, lalu pengurus
mencoba dengan akun sendiri. Jangan mencatat pembayaran uji di production.

Setelah itu: pemilik/Pak RT mengisi saldo awal kas; Mas Wira mencatat Oktober–Desember; tutup buku 2026 bisa mulai 1 Januari 2027.

## Iuran wajib per rumah (Selasa 22 Des 2026, ADR63)

**Sudah rilis 22 Des:** PR #135 di `main` `c209a21`, server production 12.19 WIB (3 berkas, tanpa migrasi), APK **1034** tayang
12.28 WIB. Bukti dan rollback di PROGRESS paling atas. Cache rute API di hosting sudah disingkirkan: deploy berikutnya yang
mengubah rute harus mengeceknya lagi (SHARED_HOSTING). Belum dicoba dengan akun pengurus di HP nyata. Nominal khusus Januari 2027 harus diisi sebelum tagihan dibuat 1 Januari 00.10 WIB; sesudahnya
baru berlaku Februari atau lewat *Koreksi tagihan*. **12 rumah rutin 85 rb sudah diisi 22 Des** (berlaku Januari 2027; bukti di
PROGRESS). Menunggu Pak RT: 32 rumah tanpa catatan bayar Januari–September 2026 (8 di antaranya kosong). Halaman
admin iuran di website sudah dibangun (ADR64). Serah terima direncanakan 10 Januari 2027.

**Backup harian terbukti (23 Des):** run terjadwal sukses dan pemulihannya lulus dengan isi identik (PROGRESS, bagian backup).
Sisa: pemilik menyalin kunci `age` ke Drive pribadi; salinan backup di luar GitHub; foto dan `.env` hosting belum dibackup.

## Sentuhan kecil mobile (Senin 16 Nov 2026)

Rincian di PROGRESS paling atas. Aturan pemilik untuk pekerjaan tampilan: **jangan desain ulang layar**; pakai komponen dan
tata letak yang berjalan lalu tambahkan sentuhan kecil. Google Stitch hanya untuk komponen SVG kecil bergaya avatar keluarga
(`mobile/assets/avatars/`), bukan mockup layar. Ilustrasi baru masuk `mobile/assets/ilustrasi/` dan wajib lolos
`test/m16_home_touches_test.dart` (tanpa `<text>`, `<style>`, gradient, filter; tidak ada berkas yatim). Ucapan terima kasih
iuran hanya untuk tagihan lunas yang benar-benar dibayar (`layakUcapan`), bukan pemutihan. Sisa: tanggal bayar di kartu
ucapan butuh field baru di `GET /dues/my`; cek tampilan di HP. APK 1033 sudah dirilis (bagian "Rilis APK 1033" di bawah).

## Review keamanan + pengaman hapus permanen (Senin 16 Nov 2026, ADR61)

Rincian di PROGRESS paling atas. Kode ada di PR `codex/m16-review-keamanan` (basis `main` `af05228`); salinan patch di
PC pemilik, folder rt05-ops-draf/review-keamanan-16nov/. **Production belum disentuh.** Urutan lanjut setelah merge:
(1) rencana deploy + izin pemilik, jam sepi; (2) branch Neon cadangan; (3) deploy 6 controller ke hosting mengikuti aturan
production (boleh sejendela dengan `SharedTick`/`SharedSchedule` dari PR #128); (4) migrasi `2026_11_16_000100` di Neon
production lewat role migrasi; cek `SELECT count(*) FROM information_schema.triggers WHERE trigger_name LIKE
'%larang_hapus'` = 19. Sesudah itu DELETE manual pada data inti ditolak; pembersihan yang disetujui pemilik memakai
`SET LOCAL rt05.izinkan_hapus = 'ya'` dalam satu transaksi. Controller boleh dideploy tanpa migrasi (tidak saling
bergantung); migrasi tanpa controller juga aman karena aplikasi tidak pernah menghapus tabel itu.

## ATURAN — production berisi data warga asli (sejak soft launch Minggu 8 Nov 2026; diperbarui 14 Nov untuk hosting)

Pemilik 8 Nov: "harus hati-hati jika menyentuh production". Mengikat:

1. **Tidak ada hot-patch.** Perubahan kode hanya PR → CI hijau → izin merge eksplisit pemilik → deploy berkas dari commit
   `main` itu ke hosting (UAPI `Fileman/save_file_content` body urlencoded, sha256 tiap berkas dicek setelah simpan,
   `~/rt05/RELEASE.json` diperbarui). Migrasi butuh rencana + izin terpisah.
2. **Cadangan sebelum tiap deploy/perubahan env**: branch Neon dari production (titik pulih) + salinan berkas lama dan env
   ke `~/rt05/rollback-<alasan>/` (env 0600). Kabari pemilik jam mulai/selesai; jam sepi kecuali pemilik bilang lain.
3. **Jangan uji yang menulis data** di production: tanpa seed/factory/akun uji. Logika diuji lokal (Postgres sintetis,
   mis. `M16CapacityTest`) atau in-process dalam transaksi yang di-rollback.
4. **Alarm panik berbunyi di HP semua warga** (audience `all`): tanpa alarm uji kecuali izin pemilik per kejadian.
5. Perbaikan data warga hanya atas permintaan pengurus lewat fitur aplikasi (koreksi keuangan = pembalikan). Tanpa
   UPDATE/DELETE SQL langsung; data warga tidak dicetak ke log/chat.
6. **Jangan uji beban/smoke beruntun dari PC** ke production: anti-bot Biznet memblokir IP rumah pemilik (10 Nov).

## Rilis APK 1033 (Senin 16 Nov 2026 pagi)

APK **1033** (1.0.0, prod; arm64 versionCode 3033, armeabi-v7a 2033; dari `main` `2219fa8`, build selesai 09.20 WIB) tayang
di `rt05takeda.com/unduh` pada **09.32 WIB** dan di Drive (ID tetap, arm64 saja, ±09.33 WIB). Isinya sentuhan kecil Beranda
(bagian "Sentuhan kecil mobile" di atas): salam sesuai jam, ucapan terima kasih iuran lunas, ilustrasi keadaan kosong.
Bukti dan hash ada di PROGRESS paling atas.

- **Rollback:** salin `~/rt05/rollback-apk-1033/versi-1032.json` menjadi `public_html/unduh/versi.json` (APK 1030–1032
  masih ada di folder itu).
- Cara pasang (cPanel lewat Chrome pemilik): [RUNBOOK_PRODUCTION.md](RUNBOOK_PRODUCTION.md) bagian 3a. Pemilik mengklik
  **Log in** di tab "cPanel Login" milik grup Claude supaya token sesi jatuh ke tab agent.
- **Sisa:** lihat tampilan baru di HP nyata/emulator (320 px, teks besar) dan uji update 1030–1032 → 1033 (data seluler +
  Wi-Fi); tanggal bayar di kartu ucapan butuh field baru di `GET /dues/my`; dua berkas server dari #128 menunggu deploy
  (production `a3e5209`); pengamatan emulator 1032 (Kebijakan Privasi muncul lagi setelah mulai ulang pertama, daftar bukti
  bayar basi sampai mulai ulang) belum terkonfirmasi; **akses Drive lewat `rclone` memakai `client_id` bawaan yang
  dijadwalkan dihentikan selama 2026**: buat `client_id` sendiri sebelum tiba-tiba gagal.

## Rilis APK 1032 (Sabtu 14 Nov 2026 malam)

APK **1032** (1.0.0, prod; arm64 versionCode 3032, armeabi-v7a 2032; dari `main` `0658eb0`, build selesai 22.14 WIB) tayang
di `rt05takeda.com/unduh` pada **23.50 WIB** dan di Drive (ID tetap, arm64 saja, ±23.51 WIB). Isinya perbaikan review mobile
(bagian di bawah). Bukti dan hash ada di PROGRESS paling atas.

- Warga yang masih di 1030/1031 mendapat pop-up "Versi baru tersedia" di menu Akun. **Rollback:** salin
  `~/rt05/rollback-apk-1032/versi-1031.json` menjadi `public_html/unduh/versi.json` (APK 1030/1031 masih ada di folder itu).
- Uji emulator sebelum rilis lulus (APK `dev` + API lokal sintetis). Alur dan jebakannya: [TESTING.md](TESTING.md), "Uji
  emulator pra-rilis mobile". **Pakai alur itu untuk rilis mobile berikutnya.**
- Memasang APK ke `rt05takeda.com` tanpa VPS (cPanel lewat Chrome pemilik, APK dipotong 7 MB): [RUNBOOK_PRODUCTION.md](RUNBOOK_PRODUCTION.md) bagian 3a.
- **Sisa:** uji HP nyata update 1030/1031 → 1032 (data seluler + Wi-Fi); dua berkas server dari #128 menunggu deploy
  berikutnya (production tetap `a3e5209`); dua pengamatan emulator belum terkonfirmasi — Kebijakan Privasi muncul lagi
  setelah mulai ulang pertama, dan daftar bukti bayar tidak memuat bukti baru dalam sesi berjalan sampai aplikasi dimulai ulang.

## Review bug mobile + /simplify (Sabtu 14 Nov 2026 sore)

Perintah pemilik sebelum pindah sesi: "/simplify, cari bug, aku gak mau ada bug apapun di mobile, review kode kamu sendiri".
Branch `codex/m16-review-mobile` (rincian PROGRESS). Diperbaiki + dikunci tes regresi (5 tes gagal di kode lama, lulus
setelah perbaikan): kunci idempotency pengaturan tombol panik tidak pernah diganti (toggle kedua 409); bukti bayar jalur
keuangan lama bisa ditandai "selesai" walau pencatatan dibatalkan; respons HTML 200 (tantangan anti-bot/captive portal)
membuat layar diam tanpa pesan; daftar akun di HP bisa menulis ulang akun yang sudah keluar; parser field error. Juga
pengaman kecil (tombol "Tidak setuju, keluar", unduhan pembaruan ganda, foto pengaduan hilang dari cache, `ref`/`setState`
setelah halaman ditutup). Server: keputusan sapuan malam dihitung sekali di `SharedTick`.

**Rilis:** PR #128 merge (`0658eb0`) dan perbaikan mobile sudah di APK 1032 (bagian di atas); perubahan server kecil belum
dideploy dan ikut deploy berikutnya (aturan production: PR → CI → izin merge → deploy berkas + cek sha256).

**Dicatat untuk tahap evaluasi (tidak diubah, perlu keputusan/server):** Idempotency-Key untuk buat pengaduan, bukti
bayar, agenda, pengumuman, anggota, dan rumah (retry setelah timeout bisa membuat data ganda; server baru mendukung kunci
di keuangan + darurat); daftar pembayaran terbaru/bukti menunggu/permohonan berhenti di 50 baris tanpa halaman berikutnya;
`readLock()` keuangan dipanggil per controller (bisa disatukan di satu titik baca domain).

## LANJUTKAN DARI SINI — setelah deploy Fase 3 (Sabtu 14 Nov 2026 siang)

Production `a3e5209` (PR #125 + #127) di hosting; SEO aktif; runbook cadangan tanpa Docker (RUNBOOK bagian 8). Sisa:

1. **Pemilik:** tiket Biznet anti-bot (`/api/`, `/unduh/`, `/health/`, `/up`); aktifkan backup harian repo privat operasi
   (role baca-saja, kunci `age`, OAuth Drive, secret) → agent cek run pertama + latihan restore dari Drive; reset sandi
   `rt05_owner`; salinan `APP_KEY` di Drive; 2FA semua akun; uji HP nyata 1030 → 1031 (data seluler + Wi-Fi).
2. **Agent setelah backup hijau 3 hari:** latihan pindah-kembali ke Neon cadangan (RUNBOOK 8, jam sepi, izin), lalu hapus
   branch Neon cadangan lama (`cadangan-sebelum-pindah-hosting-20261109`, `cadangan-audit-20261110`,
   `cadangan-sebelum-deploy-pr125/127-20261114`) atas izin.
3. **Pemantauan sampai 22–24 Nov** (soft launch 8 Nov + 14 hari): tiap 2–3 hari cek log API/web hosting, LVE fault cPanel,
   operasi/CU-jam Neon (harapan: compute malam bangun ±1×/jam setelah Fase 3), Search Console (halaman terindeks), heartbeat
   `shared-tick`. Maksimal belasan GET berjeda dari luar.
4. **Fase 4 email/DNS** (izin per perubahan): pengirim `noreply@rt05takeda.com`, DMARC bertahap, CAA.
5. **M16 tersisa dari pengurus:** saldo kas resmi bendahara (M16.8), pilot 5–10 rumah.
6. **Serah terima ditunda** (keputusan pemilik 14 Nov): yang penting hosting Biznet sudah dibeli dan dibayar —
   NEO Web Hosting Personal Large `rt05takeda.com`, 5 Nov 2026 – 5 Nov 2027, perpanjangan Rp612.000/tahun. Akun
   Neon/Resend/Firebase ke akun RT dijadwalkan nanti.
7. Setelah M16 lengkap → tahap evaluasi (revisi kecil + fitur): tombol "Detail" kartu Iuran, teks Lupa kata sandi,
   aplikasi mengulang otomatis GET 5xx, tombol panik menutupi tombol terakhir sebelum digulir.

## LANJUTKAN DARI SINI — sisa M16 setelah pindah (Selasa 10 Nov 2026 sore)

Production 100% di hosting `rt05takeda.com` (+ `takeda.morriz.tech`), cron `rt05:shared-tick` + jembatan Neon; VPS RT05
mati. 10 Nov: production bersih (log, smoke, LVE 0 fault), kapasitas 400 rumah diuji lokal, uji tombol warga lulus,
latihan restore jalur Neon lulus (PROGRESS 10 Nov + `evidence/m16/KAPASITAS_400_20261110.md`). Menunggu pemilik:
1. ~~PR #125~~ **sudah merge (`489ffc9`) dan terdeploy 14 Nov 09.48 WIB** (6 berkas, sha256 = main; cadangan
   `~/rt05/rollback-pr125/`, branch Neon `cadangan-sebelum-deploy-pr125-20261114`). Deploy berkas tunggal tanpa installer:
   UAPI `Fileman/save_file_content` dengan body **urlencoded** (multipart mengubah LF→CRLF), cek sha256 setelah simpan.
   Fase 3 ADR60 = **PR #127** (CI dulu, lalu merge + deploy atas izin; website config berubah → hapus/bangun ulang
   cache config web; `.htaccess` public_html ikut diganti). Pantau: compute Neon bangun tiap 10–15 menit karena `shared-tick`.
2. ~~Backup offsite ADR38~~: berjalan lewat `backup-harian.yml` (artefak terenkripsi `age`), pemulihan lulus 23 Des 2026.
3. Tiket Biznet anti-bot (`/api/` dikecualikan) — IP rumah pemilik masih 403 pada 10 Nov sore.
4. Kuota Neon Free untuk 400 warga (pantau mingguan; paket berbayar atau cadangan ADR39).
5. M16.10: `RT05_SEARCH_INDEXING=true` + GSC (TXT DNS cPanel) + sitemap; pantau 14 hari (soft launch 8 Nov → 22 Nov);
   SOP + serah terima. Pilot rumah dan saldo kas resmi bendahara tetap dari pengurus.

## LANJUTKAN DARI SINI — pindah ke `rt05takeda.com` (Senin 9 Nov 2026 siang)

Hosting `rt05takeda.com` sudah menjalankan kode `d4b5407` (= VPS) dengan `APP_KEY`, email, push, dan panik sama dengan
VPS; data di Neon production yang sama (titik pulih branch `cadangan-sebelum-pindah-hosting-20261109`). APK 1030 warga
masih ke `takeda.morriz.tech` (VPS). APK 1031 (ke rt05takeda.com) sudah tayang. `takeda.morriz.tech` sudah jadi addon
domain cPanel; **sejak 10 Nov 10.01 WIB A record `takeda` → `103.58.102.39` + AutoSSL (lulus), semua lalu lintas aplikasi
ke hosting.** Sejak 10 Nov siang scheduler VPS dihentikan dan cron `rt05:shared-tick` (tiap menit) berjalan di cPanel → **penjadwal
tunggal = hosting**. Container `rt05-production-*` di VPS **dimatikan** (volume + `/root/.rt05` disimpan, layanan lain VPS tetap jalan). Installer sementara `pd-*.php`/`ar-*.php`/`verif.php`
sudah dihapus 10 Nov. Sisa M16: M16.9 (backup + latihan restore tanpa VPS) dan M16.10. Urutan sisa: cutover penjadwal (stop scheduler VPS, tunggu antrean Redis kosong, pasang cron
`rt05:shared-tick`) → hentikan VPS → hapus `public_html/pd-*.php` dan `ar-*.php`. **Hanya satu penjadwal aktif.**

## LANJUTKAN DARI SINI — soft launch Minggu 8 Nov 2026 di VPS (ditulis Sabtu 7 Nov ±18.45 WIB, ADR57)

**Production sementara = VPS Biznet pemilik `https://takeda.morriz.tech`** (compose `rt05-production`, `5358e68` sejak 8 Nov pagi (sebelumnya `cb9e9f1`), env
`/root/.rt05/.env.production`), database **Neon production**. APK **1030** di `/aplikasi`. Admin pertama
`takedatamankedaung@gmail.com` (sandi diatur pemilik lewat email). 187 rumah diimpor s.d. September; tagihan Okt–Nov
ada. **Staging dimatikan** (`docker compose -p rt05-staging stop`; volume + Neon staging + akun admin M6 dipertahankan,
jangan dihapus). `rt05takeda.com` (shared) tetap website publik, Neon sama; cron `rt05:shared-tick` cPanel **dihapus
sementara** (baris persisnya di PROGRESS). **Tombol panik dibuka di server 8 Nov 08.33 WIB (ADR59)**; saklar pengurus dinyalakan pengurus di aplikasi setelah setuju privasi baru. Belum: saldo awal kas bendahara, uji HP nyata APK 1030, PR #114 (M16.5).
Setelah soft launch (ADR57 butir 5): APK `rt05takeda.com`, salin media volume `rt05-production_api-storage`, hentikan
tumpukan VPS, pasang lagi cron shared-tick, nyalakan staging (`deploy-staging-immutable.sh` / `docker compose start`).

**7 Nov ±20.10 WIB:** APK 1030 juga di `rt05takeda.com/unduh` (alamat resmi untuk warga: `rt05takeda.com/aplikasi`).
Bug "unavailable" = tautan pratinjau ke staging yang mati (503); diperbaiki ke `rt05takeda.com/aplikasi#unduh`
(lihat PROGRESS). Tautan reset sandi admin 18.37 kedaluwarsa → ketuk "Lupa kata sandi" lagi di aplikasi.
Token registrasi dirotasi di VPS 21.35 WIB (token buatan shared tak terbaca dengan `APP_KEY` VPS). **Pindah balik ke
shared: pakai `APP_KEY` yang sama dengan VPS** (`API_APP_KEY` di `/root/.rt05/.env.production`), jangan kunci baru.

## Status Sabtu 7 Nov 2026 ±12.00 WIB (shared hosting; sebelum ADR57)

**Production hidup:** `https://rt05takeda.com` (Biznet NEO Web Hosting, cPanel `<akun>`, PHP Selector 8.4.27,
SSL Let's Encrypt s/d 3 Feb 2027) menjalankan `main` `6ddd45e`: website + API + Neon production
(`jolly-voice-55175426`, db `rt05_takeda`, role runtime `rt05_app`) lewat jembatan WebSocket ADR55. `/health/ready`
ready; 13 konten publik diimpor; data warga BELUM ada (M16.8). Rincian di PROGRESS "M16.4".

Fakta hosting yang wajib diingat (ADR55 butir 8–12):
- Proses akun dibunuh di umur ±30 menit → jembatan serah terima sendiri tiap 25 menit (`pcntl`), terbukti semalam.
- `exec/proc_open/popen/shell_exec/curl_exec` diblokir (web **dan** CLI) → jembatan dinyalakan cron
  `rt05:neon-bridge run`; tugas terjadwal lewat `App\Support\SharedSchedule` di dalam `rt05:shared-tick` (bukan
  `schedule:run`).
- `RT05_NEON_HOST` harus PERSIS dari konsol Neon (dengan `.c-4.`), kalau tidak login ditolak.
- Tanpa SSH: perintah artisan dijalankan lewat cron sekali jalan (tulis output ke `~/rt05/*.log`, lalu hapus cron).
  Pasang rilis: workflow **Shared release package** → artifact zip → unggah ≤10 MB per potongan ke `~/rt05-upload/`
  → `infra/shared/install-release.php` sementara di `public_html` (nama + token acak) → hapus. `.env` tidak tersentuh.
- Setelah mengubah `.env`: `config:cache` lewat cron sekali jalan. Perubahan PHP Selector memulai ulang proses akun.
- Cron aktif: `cd ~/rt05/api && /opt/alt/php84/usr/bin/php artisan rt05:neon-bridge run` dan `... rt05:shared-tick
  >> ~/rt05/cron.log`. Log Laravel harian 14 hari. `cron.log` belum dirotasi (pantau ukurannya).
- Dari PC agent tanpa WARP, curl ke rt05takeda.com lolos Imunify360.

Urutan berikut: **M16.5** email (akun Resend pemilik, domain `rt05takeda.com`, SPF/DKIM di Zone Editor atas izin,
`MAIL_MAILER` masih `log`) + uji push FCM di hosting (HTTP lewat stream karena `curl_exec` diblokir) → **M16.6** admin
pertama (`rt05:pengurus buat` lewat cron sekali jalan; kata sandi tidak boleh lewat agent) → **M16.7** APK prod
`RT05_PROD_BASE_URL=https://rt05takeda.com` + uji HP nyata (data seluler + Wi-Fi) → M16.8 data asli (saldo kas
bendahara) → M16.9 backup → M16.10 SEO + beta. Sandi `rt05_owner` sempat tampil di terminal 6 Nov: pastikan pemilik
sudah Reset password. Role uji `rt05_cek_hosting` kedaluwarsa 9 Nov (DROP atas konfirmasi pemilik).

## (Lama) LANJUTKAN DARI SINI — sesi berikut (ditulis Jumat 6 Nov 2026 ±18.00 WIB)

**Update 6 Nov ±18.40 WIB (sesi Claude berikut):** butir 1 selesai — IP rumah tanpa WARP **lolos** Imunify360 (200
JSON/Dart). Butir 2: jembatan uji pertama **mati tanpa log** (umur 22–36 menit); uji ulang PID 1780931 sejak 18.11 WIB
dengan stderr + kode keluar + proses kenari `sleep` (rincian dan hasil berkala di PROGRESS "M16.1c"). Skrip status
read-only `public_html/st-*.php` masih terpasang untuk pemantauan — **hapus setelah uji**. Butir 3: kode integrasi
dibuat di branch `codex/m16-jembatan-neon` (jembatan pindah ke `rest-api/bin/`, `NeonBridge`, konektor pgsql,
watchdog `rt05:shared-tick`, `rt05:neon-bridge`); 459 tes lokal lulus. M16.2 (migrasi Neon production) belum.

Kondisi pasti saat sesi ditutup (semua sudah di `main`; checkout lokal `RT-05-TAKEDA` masih di branch lama
`codex/m17-rilis-1018` dengan perubahan pengguna — **jangan diedit/di-reset**; baca main lewat `gh api`, publish ke main
lewat Git Data API seperti commit `e04b9a2`/`128acc1`, push/merge hanya atas perintah pemilik, ADR45):

- `node infra/scripts/check-repo.mjs` pada snapshot `main` 128acc1: **OK, 1127 berkas**. `php -l` jembatan: OK.
- Production: hosting Biznet `rt05takeda.com` aktif; database dipilih **Neon production lewat jembatan WebSocket**
  (ADR55). Biznet menolak buka port 5432 (T744194, ditutup Biznet). Pemilik menolak relay/API di VPS pribadi, Oracle,
  dan pindah MySQL — jangan tawarkan ulang tanpa fakta baru.
- **Proses jembatan uji masih hidup di hosting** (PID 1683954, mulai 17.33 WIB; cek 17.55 WIB: hidup, RSS 40,8 MB).
  Berkas: `~/neon-ws-bridge.php`, `~/rt05-pg/` (socket, `bridge.lock`, `bridge.log`). `public_html` bersih (hanya
  `.well-known`, `cgi-bin`). Cek hidup: unggah sementara `infra/shared/neon-ws-bridge-status.php` (setelah deploy: `php artisan rt05:neon-bridge status` lewat cron/terminal) ke `public_html`
  dengan nama acak, buka di Chrome, lalu hapus.
- Role uji Neon `rt05_cek_hosting` (project `jolly-voice-55175426`, CONNECT saja, batas koneksi kecil) kedaluwarsa
  9 Nov 00.00 WIB. Sandinya tidak disimpan di mana pun; bila perlu uji lagi, ganti sandi lewat SQL. DROP role setelah
  uji selesai (minta konfirmasi pemilik dulu, tindakan destruktif Neon).
- Imunify360 bot-protection: dari PC agent (Cloudflare WARP `104.28.x.x`) curl/JSON ditantang atau 403; dari IP VPS
  lolos. Pemilik akan mematikan WARP. Tiket Imunify **tidak** dikirim (pemilik: jangan buat tiket yang ujungnya ditolak).

Urutan kerja berikut:

1. Minta pemilik memastikan WARP mati, lalu dari PC: `curl -s -H "Accept: application/json" https://rt05takeda.com/` —
   catat apakah IP rumah lolos (bukti untuk risiko HP warga).
2. Cek proses jembatan uji (ketahanan ≥ beberapa jam). Catat hasil di PROGRESS. Bila mati: lihat `bridge.log`, catat
   umur proses; jangan langsung ganti arsitektur — laporkan ke pemilik.
3. Integrasi jembatan ke Laravel API (kode, belum ada): watchdog di `rt05:shared-tick` + penyalaan saat request bila
   socket tidak ada (tutup fd >2 sebelum `setsid`, lihat PROGRESS 6 Nov), env di `infra/shared/api.env.example`
   (`DB_HOST=/home/<akun>/rt05-pg`, `DB_PORT=5432`, `DB_SSLMODE=disable`, `RT05_NEON_HOST`), tes, dan update
   SHARED_HOSTING preflight #3. Kerjakan di branch `codex/m16-jembatan-neon` + PR.
4. M16.2: migrasi Neon production dari PC (PC bisa langsung 5432), role migrator/runtime, `grant-runtime-role`.
5. M16.3 skrip paket rilis shared (belum ada) → M16.4 install cPanel: PHP Selector 8.4 untuk web (sekarang 8.2.35),
   `~/rt05` di luar `public_html`, AutoSSL, cron tiap menit `rt05:shared-tick` (pemasangan cron production butuh izin
   eksplisit pemilik — pengaman agent menolak tanpa izin) → M16.5 Resend+FCM → M16.6 admin pertama → M16.7 APK prod +
   uji HP nyata (data seluler + Wi-Fi rumah, cek Imunify).
6. Masih menunggu pemilik/bendahara: saldo kas resmi + tanggalnya (M16.8).

Akses: cPanel dan portal/Gmail RT dibuka di Chrome pemilik (login oleh pemilik; agent tidak mengetik sandi). Tab cPanel
latar sering membeku — buat tab baru dan biarkan tantangan "One moment, please..." selesai ±20 detik. Upload: isi
`input[type=file]` halaman upload File Manager (otomatis terunggah ke folder di URL), hapus via API2 Fileman `fileop`
`op=unlink`.

## 0. MULAI DI SINI — status Selasa 27 Oktober 2026 sore (Claude)

Bagian ini mengungguli catatan lebih lama di bawah bila bertentangan.

**Rilis 29 Okt 21.37 WIB:** APK **1027** di `/unduh` + Drive (ID tetap). Staging immutable **`3384bf9`** (rekonsiliasi 0
masalah, saldo uji Rp2.180.000). **Panik staging dibuka untuk semua akun** (`RT05_PANIC_AUDIENCE=all`; cadangan env lama
`/root/.rt05/.env.staging.bak-20261029-adr50`). **Pemulihan 28 Okt (29 Okt malam):** perubahan Natanael di website/email reset dikembalikan ke versi yang diterima
(lihat PROGRESS); perubahan Raihan (ADR47) dan teks Profil PR #102 dipertahankan; preview diekspor ulang. Data iuran asli hanya untuk production.

**Sesi 29 Oktober 2026 malam (lanjutan):** PR #103 dan #102 di-merge atas perintah pemilik. ADR50: alarm darurat
berdering terus seperti panggilan (data-only FCM + `EmergencyAlarmReceiver` + layar alarm penuh + kartu izin di Beranda).
Belum diuji di HP nyata (pemilik melarang emulator di PC; tim yang menguji). APK lama tidak berdering saat aplikasi tertutup.

**Sesi 29 Oktober 2026 malam (M18 lanjutan, ADR49, branch `codex/m19r-audit` / PR #103):** pemilik memberi Excel
rekap iuran bendahara (2024–2026 + laporan keuangan 2024; berisi NIK/KK/nama, **jangan masuk Git**). Dibuat impor
"lunas di buku lama" tanpa kas: `php artisan rt05:impor-buku-lama` (cek → terapkan dengan `--sidik-jari`), pembatalan
per bulan di aplikasi. Uji cek Excel asli: 187 rumah, TOTAL cocok, **21 rumah perlu keputusan tarif** (55/35/50/25/85 rb).
PR #103 sekarang berisi M19R + impor ini; merge hanya atas perintah pemilik. Langkah production di
[M18_IMPOR_BUKU_LAMA.md](M18_IMPOR_BUKU_LAMA.md) bagian 5. Pertanyaan bendahara: arti 85 rb (iuran+sumbangan atau tarif),
alasan 55/50/35/25 rb, "LUNAS DK", rumah tidak mampu/kosong (tagih atau tidak), tanggal batas, saldo kas resmi per tanggal
itu (laporan Excel hanya sampai Okt 2024). Okt 2026 di Excel masih berjalan: pilih `--sampai=2026-09` atau tunggu Okt final.

**Sesi 29 Oktober 2026 sore (M19R, branch `cursor1530`):** revisi Tombol Panik sesuai brief M19R/ADR48. Jangan merge
ke `main` sebelum ditinjau. FAB hanya Beranda; ketentuan + slider; jenis opsional; batal pelapor; toggle di Lainnya.
Pertanyaan terbuka pemilik: arti "semua keluarga"; FAB semua tab vs Beranda; ikon sirine vs SOS.
Audit Claude Code 29 Okt malam: 3 bug diperbaiki (push pembatalan, FAB/riwayat tanpa gerbang rilis, Ringkasan
pengurus tanpa alarm aktif). Lihat PROGRESS bagian M19R.

**Sesi 29 Oktober 2026 (website, ADR47):** footer "Taman Kedaung, Ciputat" membuka peta Google
`https://maps.app.goo.gl/jzVGMiRRp8nV5otd7`. Alamat Perum Taman Kedaung, 15445, dan 7 gang (termasuk Mawar 12A/13)
ada di `/profil`; `/kontak` hanya alamat + tautan peta. Commit ke `main` atas permintaan pemilik (akun hansrehan12).
PHP tidak ada di PATH mesin ini: tes Laravel dan `build:preview` tidak dijalankan; preview HTML diubah selaras Blade.

**Posisi:** M17 passed, M18 passed (staging + emulator), **M19 tombol panik selesai dikode + diaudit, tinggal uji HP
nyata**. Urutan berikutnya (ADR45): **uji HP M19 → tutup M19 → M16 production (Biznet) → M20 iPhone PWA**.

| Hal | Nilai |
| --- | --- |
| `main` / staging | `main` memuat PR #95–#98; staging immutable **`613466b`** (health ready, rekonsiliasi 0 masalah, saldo Rp2.180.000) |
| APK terbaru | **1025 / 1.0.0** (3025/2025), Selasa 27 Okt: `/unduh` 13.38 WIB, Drive 13.39 WIB, ID tetap `1G3YAstTNabAD_Eo44QinoRdM9ZYfiixr`. 1024 tidak disebar |
| Tes terakhir | backend 436/436, Flutter 341/341, website 41/41, analyze/format/Pint/check-repo PASS |
| Audit | [evidence/m19/AUDIT_2026-10-27.md](evidence/m19/AUDIT_2026-10-27.md) — temuan + perbaikan M17–M19 |
| Tombol panik staging | Aktif **restricted** dua akun uji (`uji.m19.warga@`, `uji.m19.pengurus@contoh.test`; sandi di Desktop pemilik `RT05-akun-uji-M19-1023.txt`) |
| Hosting production | Pemilik memutuskan beli **Biznet NEO Web Hosting Personal Large** (promo Rp399 rb, kode `PROMONWHLARGE`). Biznet tidak menjamin port 5432 tertulis; langkah pertama setelah beli = `infra/shared/cek-hosting.php` (RUNBOOK_PRODUCTION 1a). Domain resmi belum diputuskan |
| Neon | Staging di project `raspy-sky-23605923` branch `br-holy-bread-b300uftg`; pemakaian ±68/100 CU-jam bulan ini (reset 1 Nov) — hindari uji berat sampai 1 Nov. Production wajib project Neon terpisah |

**Tugas sesi berikutnya (urut):**
1. **Uji HP nyata M19** bersama pemilik: [UJI_HP_M19.md](UJI_HP_M19.md). HP asli pemilik = penerima (akun warga uji);
   pengirim = HP kedua atau emulator yang dijalankan agent (akun pengurus uji). Catat hasil ke `docs/evidence/m19/`.
2. Tanyakan keputusan A–C (bagian 6) setelah pemilik mencoba bunyi alarm. Kerjakan perubahan bila diminta, rilis satu APK.
3. Tutup M19 di PROGRESS/HANDOFF bila baris kritis lulus. Bersihkan laporan uji di staging (selesai, tanpa penalti).
4. **Saat pemilik bilang "udah beli" Biznet:** buat role Neon uji sementara (hanya CONNECT, buat lewat SQL, bukan API —
   role API menjadi neon_superuser), tulis `rt05-cek.ini` ke Desktop pemilik, pandu unggah + jalankan
   `cek-hosting.php`, hapus role setelah hasil diterima. Gagal koneksi Neon → production pindah ke VPS.
5. Lalu M16 sesuai [M16_PLAN.md](M16_PLAN.md) + [RUNBOOK_PRODUCTION.md](RUNBOOK_PRODUCTION.md) (flag `RT05_FINANCE_V2=true`,
   panik nonaktif sampai M19 passed, cron tiap 1 menit, project Neon production baru, data asli hanya di production).

**Sesi Claude 27 Okt malam:** pemilik menguji APK 1025 di HP sendiri (**jangan pakai emulator di PC**), revisi menyusul.
Fitur **pembaruan APK dari dalam aplikasi** (ADR46) dikode di `codex/m19-update-dalam-aplikasi`, Flutter 351/351; rilis
digabung dengan revisi uji HP dalam satu APK. Warga ≤1025 unduh ulang manual sekali. PR #100 (catatan MyRepublic 18 Okt
yang tertinggal) menunggu merge oleh pemilik. Merge PR dan menutup PR #26 ditolak pemeriksa izin agent.

**Pekerjaan GitHub yang menunggu pemilik** (ditolak pemeriksa izin agent): tutup issue #47 (sudah beres di kode),
tutup PR draft #26 (basi), tambahkan ringkasan jawaban Biznet di issue #57.

**Catatan proses:** sesi Claude 27 Okt memakai `git push`/`gh pr`/merge ke origin untuk PR #77–#98 (perintah pemilik
"lu aja yang beresin"). ADR45 sebelumnya meminta tanpa transport Git ke origin; **tanyakan pemilik** bila ragu sebelum push.
Commit tanpa trailer Co-Authored-By (`-c user.name=morrispes5 -c user.email=morrispes5@gmail.com`). Pemilik ingin setiap
APK yang disebar dicatat lengkap (build, hari, tanggal, jam WIB, link, isi) dan Drive + `/unduh` diperbarui; perbaikan
dikumpulkan, jangan satu APK per bug.

## 1. Cara mulai sesi baru

1. Ikuti skill init (`.cursor/skills/init/SKILL.md`): `git status -sb`, baca AGENTS → README → PRD →
   BUSINESS_RULES → ARCHITECTURE → ROADMAP → PROGRESS → COORDINATION → **dokumen ini**.
2. **Instruksi pemilik 27 Okt (ADR45): jangan fetch/pull/push atau mengakses remote `origin` otomatis.**
   Rilis uji kemudian diotorisasi: API GitHub untuk kode/PR/CI dan jalur staging Hostinger lama boleh dipakai (ADR45).
   Tetap tanpa transport Git ke origin di PC; jangan memicu permintaan kata sandi atau mengubah autentikasi.
   Checkout bisa dipakai bersama (lihat bagian 9); jangan menimpa perubahan sesi lain.
3. Pemilik berkomunikasi dalam Bahasa Indonesia santai. Jawab dalam Bahasa Indonesia, ringkas, tanpa jargon berlebihan.
4. Kerjakan satu milestone yang dibuka pemilik. **M17 passed (25 Okt, gate emulator diterima pemilik)**; **M18 passed staging sintetis/emulator, APK 1021 perbaikan QA**; berikutnya **M19 tombol panik sebelum M16** (ADR45). Baca [M19_PLAN.md](M19_PLAN.md). Catatan permintaan pemilik juga ada di `../CATATAN_PERMINTAAN_PAK_RT.md` (folder induk, di luar repo).

## 2. Snapshot status (27 Okt 2026)

**Checkpoint M19 terbaru:** PR #92 (source `7c05f89e`, CI 10/10) dan #93 (source `873074a5`, CI 7/7) merged.
Staging kini **`8d356e44abd9cd959022e729313665394e80f078`**, runtime-smoke PASS; panic aktif **restricted**,
dua akun sintetis saja. API/3 worker/scheduler/web konsisten, finance v2 tetap aktif, rekonsiliasi nol masalah,
saldo Rp2.180.000. Backup sebelum/pasca migrasi direstore (19 lalu 20 tabel/view cocok), salinan terenkripsi
Drive privat terverifikasi. Kandidat 1022 dibatalkan sebelum distribusi karena label tanggal privasi; footer diperbaiki,
Flutter terbaru **339/339**, analyze/format bersih. Signed 1023 run `40448591468` success, build selesai 11.21.11 WIB;
**`/unduh` 11.37.23, Drive 11.37.38 WIB (Selasa 27 Okt)**. Kedua ABI HTTPS dan binary Drive cocok ukuran/hash;
sertifikat tetap. Upgrade in-place, consent, Home dua peran, pin launcher, FCM foreground/background dan tap detail teruji.
Dua laporan uji selesai tanpa penalti; fitur restricted aktif, bukan broadcast warga asli. Gejala renderer lama dicatat,
pengulangan software tanpa wipe normal. Akun uji dipertahankan untuk pemilik; device emulator sudah logout (0 perangkat),
consent hanya dua akun sintetis direset agar HP membaca 27 Oktober lagi. Emulator/PG berhenti, pgdata tidak dihapus.
Bukti/gate diperbarui di [RELEASE_1023.md](evidence/m19/RELEASE_1023.md); M19 tetap in_progress sampai bukti HP nyata.
Kredensial hanya di direktori privat operator dan catatan Desktop, bukan Git.

Snapshot rilis publik sebelumnya (1021):

Rilis M18 sebelumnya: [RELEASE_1021.md](evidence/m18/RELEASE_1021.md). PR #90 merged `b6e1c4b` dari source `ab108b6`,
CI 9/9; staging memakai SHA merge dan APK 1021 sudah di Drive ID tetap serta unduh resmi. Backend 413/413,
Flutter 326/326, website 40/40, kontrak/lint/hygiene lulus. Upgrade 1020 tanpa uninstall, cicilan dan dialog diuji
di emulator; saldo uji pulih, rekonsiliasi nol. Uji baca 20 pengguna: 895/895 expected, P95 710 ms.
Emulator/PG lokal berhenti. Bukti kode: [QA_FIXES.md](evidence/m18/QA_FIXES.md).
Prioritas terbaru: **M19 uji HP nyata**; rencana [M19_PLAN.md](M19_PLAN.md), bukti lokal historis
[LOCAL_IMPLEMENTATION.md](evidence/m19/LOCAL_IMPLEMENTATION.md), bukti rilis [RELEASE_1023.md](evidence/m19/RELEASE_1023.md).
Kode tetap default false; staging override restricted dua akun sintetis. Jangan memperluas audience otomatis.
Tes M19: backend **431/431 (4.518 assertions)**, Flutter terbaru **339/339**, website **41/41 (549 assertions)**;
analyze/format 101/0, Pint, OpenAPI dan pemeriksaan Compose PASS. Bukan bukti bunyi/getar HP nyata.

Audit sebelum patch pada `codex/m18-qa-audit`: [QA_REVIEW.md](evidence/m18/QA_REVIEW.md).
Backend 406, website 40, Flutter 308 PASS; tujuh PoC mereproduksi lima bug. Dua security medium, satu security low,
dua fungsional P2; tangani sebelum production. Tidak ada implementasi/merge/deploy/APK baru pada audit.
Cakupan manual parsial, 141 file unik dibaca penuh; bukan klaim semua 1.069 file dibaca per baris.

| Hal | Nilai |
| --- | --- |
| Milestone | M00–M15/M15b passed; **M17 passed**; **M18 passed (staging sintetis + emulator)**; **M19 in_progress (staging/APK 1023 tersedia, menunggu HP nyata), didahulukan sebelum M16** |
| Kode implementasi M18 terbaru | `b6e1c4b` merge PR #90 perbaikan QA, CI source 9/9. Baseline M18 sebelumnya `afe4ebb` PR #88 |
| API M18 merged | `ee18f55` PR #84, CI 5/5 PASS pada head `672f447`. Termasuk staging/APK 1020 |
| Mobile pengurus merged | `c68a7a1` PR #85, CI 7/7 PASS; rilis M18 terpadu 1020 sudah diuji/distribusikan |
| `main` setelah penutupan M17 | `0f3b251` (PR #81 merged, pemeriksaan 3/3 sukses); baseline aplikasi `cd4a21f`, tree identik `c91192f` |
| Staging | Immutable `8d356e44`, v2 aktif; M19 restricted dua akun uji, privasi 27 Okt. Runtime-smoke/enam layanan PASS; rekonsiliasi nol/Rp2.180.000. Jangan rollback kode M17/flag v2 off setelah transaksi v2 |
| Website Vercel | Preview statis dari `website/preview/`; `/aplikasi` menaut ke halaman unduh staging. Tidak diuji ulang sesi ini |
| APK uji tim | **1023 / 1.0.0**, kode `8d356e44`, Selasa 27 Okt build 11.21.11; `/unduh` 11.37.23 dan Drive 11.37.38 WIB. Kedua ABI HTTPS dan binary Drive hash cocok, ID tetap |
| Link APK | https://drive.google.com/file/d/1G3YAstTNabAD_Eo44QinoRdM9ZYfiixr/view (ID tetap). https://takeda-staging.morriz.tech/aplikasi |
| Bukti M17 | [VERIFICATION_1018.md](evidence/m17/VERIFICATION_1018.md): backend 358, website 40, Flutter 293, staging dan emulator lulus. Bukan bukti HP nyata |
| PR lain | #26 `cursor/cloud-agent-notes-0d43` masih terbuka pada pemeriksaan sesi ini; tidak disentuh |
| Gate M16 | Lihat PROGRESS M16 dan bagian 4. Penutupan M17 tidak menutup UAT mitra/perangkat/production |

Penerimaan awal M18: [STAGING_ACCEPTANCE.md](evidence/m18/STAGING_ACCEPTANCE.md). Backend **406/406 (4.316 assertions)**,
Flutter **308/308**, analyze bersih, format **96/0**, Pint PASS. Skenario uang, kebocoran, konkurensi dan
JSON/CSV/XLSX lulus di staging; upgrade 1018 → 1020 mempertahankan sesi/avatar. Pengurus/warga dan penyimpanan Excel
Android diuji. Semua transaksi sintetis dibalik, 14 rumah/akun uji diarsipkan, kas kembali baseline, rekonsiliasi akhir nol.
Backup pasca-v2/restore terisolasi **19 tabel/view cocok** dan salinan terenkripsi offsite. Emulator dan PostgreSQL lokal berhenti.
UAT HP nyata/mitra dan production M16 tetap terbuka. Skrip/state/kredensial uji hanya di direktori privat operator
`.rt05/m18-stage-check` dan `/root/.rt05/m18` staging; tidak di Git.
Perbaikan QA memakai `.rt05/m18-qa-release` dan `/root/.rt05/qa1021`, juga privat. Backup pra-patch/restore
19 tabel/view cocok dan encrypted offsite; satu transaksi QA dibalik, satu rumah/dua akun uji diarsipkan.

## 2a. Riwayat rilis APK uji tim (link Drive tetap sama, tiap build = versi baru file yang sama)

M18 selesai bertahap melalui PR #82 rencana, #83 DB/domain, #84 API, #85 mobile pengurus, #86 transparansi/privasi,
#87 laporan/Excel dan #88 konsistensi kas. Rincian tes tiap tahap di PROGRESS serta bukti `evidence/m18/`.
APK 1019 dibatalkan/tidak disebar; hanya build 1020 yang disebar untuk M18. Flag aktif di staging dan tetap default false
pada kode/konfigurasi contoh; production tidak diubah. Jangan rollback kode M17/flag off sesudah transaksi v2.

Pemilik minta tanggal dan jam rilis selalu dicatat agar mudah diingat. Waktu dalam WIB.

| Build | versionCode | Commit | Build selesai | Diunggah ke Drive | Isi utama | Status uji tim |
| --- | --- | --- | --- | --- | --- | --- |
| 1006 | 3006 | `adee683` | 19 Okt ±21.37 | 19 Okt 21.40 | UAT putaran 1 (ADR32): edit foto pengaduan, batas unggah, crash pemilih jam usulan | Diuji tim 19 Okt 21.40–20 Okt 00.45 (19.59–21.40 masih build 1005) |
| 1007 | 3007 | `71dc523` | 20 Okt ±10.03 | 20 Okt 10.11 | UAT putaran 2 (ADR33): ekspor CSV, tagihan langsung, pemilih bulan, Blok wajib, revisi permohonan, PDF ≤1 MB | **Tidak sempat diuji** (digantikan 1008) |
| 1008 | 3008 | `4376b44` | 20 Okt 14.38 | 20 Okt 14.42 | 1007 + draf pengaduan tidak hilang (#48) + outbox tetap dipantau (#46, server) | Diuji sebagian oleh tim (checklist putaran 2 belum lengkap); temuan putaran 3 membuatnya digantikan 1009 |
| 1009 | 3009 (arm64), 2009 (armeabi-v7a) | `9d9cf07` | **20 Okt 20.03** | **20 Okt ±20.07 ke `/unduh` staging** (Drive: belum, menunggu pemilik) | UAT putaran 3 (ADR34): pulihkan arsip (konten, rumah, akun, keluarga), tombol Kembali, jam selesai usulan manual, akun tambahan wajib nama kepala keluarga (alamat opsional) | Menunggu uji tim |
| 1010 | 3010 / 2010 | `2f781d7` | 21 Okt 20.40 | 21 Okt 20.45 ke `/unduh` | M15b (ADR35): Profil RT05, bukti transfer, WhatsApp, NIK/KK, Kebijakan Privasi | Diuji agent di emulator; 6 temuan → 1011 |
| 1011 | 3011 / 2011 | `f392612` | **22 Okt 06.08** | **22 Okt 06.09 ke `/unduh`** (Drive: menunggu pemilik) | 1010 + perbaikan temuan uji emulator | Diuji ulang agent di emulator (lulus); menunggu uji tim |
| 1012 (1.0.0) | 3012 / 2012 | `42fadc9` | **22 Okt 09.51** | **22 Okt 09.54 ke `/unduh` + `versi.json`** | M16 Fase A: halaman unduh resmi, kartu Tentang aplikasi, pemberitahuan versi baru | Menunggu uji pemilik |
| 1013 (1.0.0) | 3013 / 2013 | `b1d080d` | 22 Okt 10.57 | 22 Okt 10.58 ke `/unduh` + `versi.json` | Foto pengaduan/bukti tidak tertinggal di cache HP; server: kunci tagihan/pembayaran, CSP CMS, performa | Menunggu uji pemilik |
| **1014** (1.0.0) | 3014 / 2014 | `e74f2e0` | **24 Okt 13.25** | **24 Okt 13.27 ke `/unduh` + `versi.json`** (Drive: menunggu pemilik) | ADR41: menu Air Bersih KSM berlogo di Lainnya pengurus (warga tidak melihat). Catatan rilis `versi.json` diisi manual (dispatch tanpa input `catatan`); APK, ukuran, SHA-256 tidak berubah, sertifikat = kunci rilis tetap | Menunggu uji pemilik |
| **1015** (1.0.0) | 3015 / 2015 | `9f0fdf9` | **24 Okt 15.54** | **24 Okt 15.55 `/unduh` + `versi.json`; Drive 15.56** | ADR42: tanggal lahir anggota + Statistik usia pengurus; privasi 2026-10-24 (setuju ulang) | Diuji agent di emulator (lulus); menunggu uji pemilik |
| 1016 | — | `9507c4d` | 25 Okt ±14.55 | **Tidak disebar** | M17 tanpa avatar; dibatalkan karena permintaan foto profil keluarga datang sebelum rilis | — |
| 1017 | 3017 / 2017 | `d601c43` | 25 Okt ±15.38 | **Tidak disebar** (hanya emulator) | M17 + avatar; uji emulator menemukan 2 perbaikan kecil → 1018 | Diuji agent di emulator |
| **1018** (1.0.0) | 3018 / 2018 | `8f8a1f1` | **25 Okt 16.09** | **25 Okt 16.10 `/unduh` + `versi.json`; Drive 16.11** | M17 (ADR43): foto profil keluarga 15 avatar, nomor WhatsApp Ketua RT, super admin ubah peran, chip jalan Mawar 8–14, umur di daftar keluarga, privasi 2026-10-25 (setuju ulang). Catatan `versi.json` dipecah manual (lihat perbaikan skrip) | Verifikasi ulang Codex + emulator 25 Okt lulus; **M17 passed**, pemilik menerima gate emulator |
| 1019 | — | `6b44763` | **Dibatalkan** | **Tidak disebar** | Kandidat awal M18, dihentikan untuk menyamakan ringkasan kas pengurus dengan laporan | Bukan rilis tim |
| **1020** (1.0.0) | **3020 / 2020** | `afe4ebb` | **Senin 26 Okt 14.11.44** | **26 Okt 14.28.29 `/unduh` + metadata terakhir; Drive 14.28 WIB, ID tetap** | M18: tarif rumah, parsial/keringanan, sumbangan/titipan manual, bukti terkoreksi, pembalikan, kas warga, laporan Excel 14 sheet, privasi 26 Okt | **Lulus staging + emulator**, upgrade in-place 1018, pengurus/warga/Excel teruji. HP nyata/UAT mitra di M16 |
| **1021** (1.0.0) | **3021 / 2021** | `b6e1c4b` | **Senin 26 Okt 19.48.25** | **Selasa 27 Okt Drive 00.07.29; `/unduh` + metadata terakhir 00.12.04 WIB, ID tetap** | Perbaikan lima temuan QA: auth, dokumen/sesi, push/consent, nominal sisa cicilan; copy pembalikan | **Lulus staging + emulator**, upgrade 1020 tanpa uninstall/sesi hilang; saran25000, hash unduh/Drive cocok; fixture dibalik/arsip, rekonsiliasi nol. HP nyata/UAT mitra di M16 |
| 1022 | 3022 / 2022 | `e9c5f5e` | **Selasa 27 Okt 10.53.47** | **Tidak disebar**, kandidat privat/emulator | M19 awal, footer privasi masih 26 Okt meski isi 27 Okt; dibatalkan sebelum distribusi | Bug tanggal diperbaiki PR #93 |
| **1023** (1.0.0) | **3023 / 2023** | `8d356e44` | **Selasa 27 Okt 11.21.11** | **Selasa 27 Okt `/unduh` + metadata terakhir 11.37.23; Drive 11.37.38 WIB, ID tetap** | M19: Tombol panik di Home warga/pengurus, tiga langkah, pin shortcut/tekan lama ikon, kanal alarm/FCM, penanganan/penyalahgunaan, privasi 27 Okt | **Staging restricted dua akun uji + emulator**; hash/sertifikat/upgrade/consent/Home/pin/FCM/tap terverifikasi. HP nyata belum passed; gejala renderer dan gate dicatat di RELEASE_1023 |
| 1024 | 3024 / 2024 | `4b36e55` | Selasa 27 Okt ±13.07 | **Tidak disebar** (emulator) | Perbaikan audit M19 tahap 1; emulator menemukan dashboard menghitung rumah arsip + label menempel | Diperbaiki PR #96 |
| **1025** (1.0.0) | 3025 / 2025 | `613466b` | **Selasa 27 Okt 13.36** | **Selasa 27 Okt `/unduh` + `versi.json` 13.38; Drive 13.39 WIB, ID tetap** | Audit M17–M19: jenis darurat wajib dipilih, pembatalan penanda penyalahgunaan, pelapor tidak menerima alarm sendiri, dashboard tanpa rumah arsip (server: minimal versi privasi panik, validasi ledger cepat) | Diuji Claude di emulator (upgrade 3023→3025, dashboard 7/10, layar panik); HP nyata M19 belum |
| **1027** (1.0.0) | **3027 / 2027** | `3384bf9` | **Kamis 29 Okt 21.35.25** | **Kamis 29 Okt `/unduh` + `versi.json` 21.37.07; Drive 21.37 WIB, ID tetap `1G3YAst…`** | M19R Tombol Panik (ketentuan + geser, jenis opsional, batal pelapor) + ADR50 alarm berdering seperti panggilan (data-only FCM, layar penuh, kartu izin) + ADR46 pembaruan dari dalam aplikasi + ADR49 Lunas (buku lama). Sertifikat = kunci rilis tetap; SHA-256 arm64 `68b0bb9c…`, v7a `905ac687…`. Pengguna 1025 pasang manual sekali | Menunggu uji HP nyata tim (emulator dilarang pemilik). Run #26 bukan rilis, jadi tidak ada 1026 |
| **1032** (1.0.0) | **3032 / 2032** | `0658eb0` | **Sabtu 14 Nov 22.14** | **Sabtu 14 Nov 23.50 `/unduh` + `versi.json` terakhir; Drive ±23.51 WIB (arm64), ID tetap** | Review mobile (PR #128): tombol panik bisa diubah berulang, "Tandai selesai" hanya setelah pembayaran tercatat, pesan jelas saat koneksi/respons bermasalah, akun yang keluar tidak muncul lagi, pengaman kecil | Diuji agent di emulator (APK `dev`, lulus); belum di HP nyata |
| **1033** (1.0.0) | **3033 / 2033** | `2219fa8` | **Senin 16 Nov 09.20** | **Senin 16 Nov 09.32 `/unduh` + `versi.json` terakhir; Drive ±09.33 WIB (arm64), ID tetap** | Sentuhan Beranda (PR #130): salam sesuai jam + hiasan kartu, ucapan terima kasih bergambar saat iuran lunas, ilustrasi keadaan kosong | Belum dilihat di emulator/HP (hanya tes widget; CI hijau) |
| **1034** (1.0.0) | **3034 / 2034** | `c209a21` | **Selasa 22 Des 12.25** | **Selasa 22 Des 12.28 `/unduh` + `versi.json` terakhir; Drive tidak diperbarui (masih 1033)** | Iuran wajib per rumah (PR #135, ADR63): layar Iuran wajib, kurang = tunggakan, lebih = sumbangan | Belum dilihat di HP nyata (tes widget dan CI hijau); server harus sudah memuat PR #135 |

Build 1028–1031 tidak diulang di tabel ini: lihat PROGRESS (2 Nov, 7 Nov, 9 Nov). Rilis 1030 ke atas hanya lewat `/unduh` rt05takeda.com dan `versi.json`; Drive hanya diperbarui pada 1032 dan 1033.

Perbaikan website (foto sampul artikel, PR #55) tidak butuh APK; sudah aktif di staging sejak deploy 20 Okt 14.32 WIB. Pulihkan arsip di CMS web juga sudah aktif di staging sejak deploy ±19.58 WIB (tanpa APK).

APK 32-bit (`armeabi-v7a`) sudah dibangun sejak 1006 tetapi sebelum 20 Okt malam hanya arm64 yang dibagikan; HP 32-bit milik anggota tim gagal memasang arm64 ("Aplikasi tidak terinstal"). Varian 32-bit 1008 dan 1009 disajikan di `/unduh`; hasil pasang di HP 32-bit baru dilaporkan berhasil mengunduh, bukan hasil uji fitur.

## 3. Yang sudah selesai di M15 (ringkas; rincian di PROGRESS dan [evidence/m15/REPORT.md](evidence/m15/REPORT.md))

Pembaruan sesudah M15: M19 staging restricted dan APK 1023 sudah dirilis untuk uji (27 Okt 11.37 WIB),
Home/shortcut/FCM/tap teruji di emulator. Rincian validasi 431 backend / 339 Flutter / 41 website dan limit:
[RELEASE_1023.md](evidence/m19/RELEASE_1023.md). Riwayat M15 berikut tetap dipertahankan.

- **APK rilis kunci tetap** (ADR31): workflow `Mobile release APK` (dispatch), split per ABI (arm64 ±22 MB), sertifikat
  diverifikasi `apksigner` di CI. Kunci hanya di GitHub environment `release` + Drive pribadi pemilik (tidak ada salinan lokal).
- **Draf pengaduan pulih** saat Android mematikan aplikasi ketika kamera terbuka (dari M08).
- **Keamanan**: audit dependency 0, secret scanning 0, riwayat Git bersih, `SecurityHeaders` website (HSTS, anti-framing).
- **Performa**: 20 pengguna P95 781 ms, 0 error. **Kuota Neon**: IdleGuard + mutex pendek → compute staging bisa tidur.
- **Notifikasi** 6–50 dtk. **axe** WCAG 2.1 A/AA staging 0 pelanggaran.
- **UAT tim putaran 1** (19 Okt malam, 4 penguji) → PR #51 (ADR32): tambah/hapus foto pengaduan selama *diajukan*, batas
  unggah per akun (5 pengaduan + 25 foto/hari, 5 MB/foto), crash pemilih jam usulan, CORS `/unduh/*`.
- **UAT tim putaran 2** (20 Okt pagi; poin B, C, D, F lulus) → PR #52 (ADR33): ekspor CSV Pembayaran/Kas/Rekap di aplikasi,
  tagihan langsung untuk rumah/warga baru, *Mulai tagih* pakai pemilih bulan, Blok wajib, *Minta perbaikan* permohonan akun
  tambahan (`perlu_revisi`), PDF/TXT usulan ≤1 MB, CMS *Lihat arsip* + cache konten 15 dtk.
- **UAT tim putaran 3** (20 Okt malam, APK 1008) → PR #58 (ADR34): arsip tidak lagi satu arah (konten→draf, rumah, akun→nonaktif, keluarga), tombol Kembali (tab lain → dashboard, dashboard → konfirmasi keluar), jam selesai usulan tidak terisi otomatis, akun tambahan wajib nama/hubungan/nama kepala keluarga dengan alamat opsional (rumah dicocokkan otomatis dari kepala yang unik). Tes lokal: rest-api 332/332, Flutter 243, website 16/16; CI PR #58 10/10.
- **Uji web 20 Okt** (bukti [evidence/m15/web-20okt/](evidence/m15/web-20okt/)):
  - Vercel: `node scripts/check-preview.mjs https://rt05takeda.vercel.app` → 21 rute × 5 lebar, 45 cek a11y, 37 tautan,
    editor demo, hero 3 dtk: semua PASS, 0 error browser, 0 request tulis.
  - Staging API CMS: `infra/scripts/m14-stage-check.mjs` 21/21 PASS.
  - Staging UI CMS: `website/scripts/cms-ui-live.mjs` 16/16 PASS (edit artikel terbit → pesan "tekan Terbitkan" → website
    tetap versi lama → Terbitkan → versi baru ±15 dtk → Arsipkan → hilang dari website → muncul di *Lihat arsip*). Setelah PR #58 skrip
    diperluas (C16–C20: Pulihkan → draf, tidak langsung tampil di website, arsipkan lagi) dan dijalankan ke staging `9d9cf07`: **21/21 PASS**.

## 4. Sisa gate M15 — dipindah ke M16 (ADR36, 22 Okt 2026)

**Gate M19 yang didahulukan:** APK 1023 tersedia, tetapi bunyi/getar, layar terkunci/aplikasi ditutup,
izin/DND, login/pergantian akun dan tap/resume wajib diuji di HP nyata. Checklist di [M19_PLAN.md](M19_PLAN.md)
dan [RELEASE_1023.md](evidence/m19/RELEASE_1023.md). Ini tidak menutup gate M16 di bawah.

Gate ROADMAP M15: semua alur kritis lulus, tidak ada blocker high/critical, target UAT tercatat, provider nyata bekerja,
APK bertanda tangan terpasang. **Jangan menandai passed tanpa bukti nyata. Jangan mengarang hasil UAT/survei.**

| # | Item | Pemilik kerja | Status / langkah |
| --- | --- | --- | --- |
| 1 | Uji tim dengan APK **1009**: putaran 2 (PDF >1 MB ditolak, tagihan rumah baru, pemilih bulan, Ekspor CSV Pembayaran/Kas/Rekap, *Minta perbaikan*, Blok wajib) + putaran 3 (Pulihkan rumah/keluarga/akun/konten di mobile dan CMS web, tombol Kembali, jam selesai usulan manual, daftar akun tambahan tanpa alamat dan persetujuan oleh pengurus, subkeluarga tampil dengan rumah yang sama dengan kepala) | Pemilik + tim | Menunggu. Hasil uji 1008 belum diterima agent kecuali temuan putaran 3 |
| 2 | Catat hasil UAT putaran 1 dan 2 sebagai bukti | Agent (data dari pemilik) | Belum. Format di [UAT_M15.md](UAT_M15.md): CSV tanpa nama di `docs/evidence/m15/uat/` + `UAT_RESULTS.md`. Sejauh ini hanya ringkasan di PROGRESS |
| 3 | PR #50 (issue #46, #48) | Agent | **Selesai 20 Okt**: main digabung ke branch (merge, bukan rebase), lokal rest-api 321/321, Flutter 230, CI hijau, merge `4376b44`, deploy staging, APK 1008. Notifikasi pasca-deploy 55,3 dtk |
| 4 | Issue #47: klasifikasi/gate bukti performa | Agent | **Bukti teknis selesai 26 Okt:** tes 7/7; staging 20 pengguna: 899/899 expected, p95 656 ms, 0 unexpected. 43 respons 404 diharapkan eksplisit untuk admin tanpa rumah. Issue GitHub masih terbuka |
| 5 | `rt05:media-recover` dan `rt05:push-recover` juga menunggu sweep per jam saat idle | Agent | Tindak lanjut dari PR #50 (di luar #46) |
| 6 | Uji HP nyata: kamera ditutup paksa, koneksi lambat, push foreground/background/terminated dengan APK rilis | Pemilik (agent memandu) | Sebagian tersirat di UAT tim; belum ada bukti terstruktur |
| 7 | Verifikasi developer Android (agar sideload tanpa peringatan) | Pemilik (identitas pribadi) | Belum |
| 8 | Privacy notice final ([PRIVACY_NOTICE_DRAFT.md](PRIVACY_NOTICE_DRAFT.md)) | Pemilik/mitra (kontak, masa simpan) | Belum; jangan masukkan data warga asli sebelum final |
| 9 | UAT mitra (peserta nyata, target ≥80% nilai 4–5) | Pemilik | Uji tim pemilik bukan UAT mitra; jumlah/hasil diisi dari sesi nyata |
| 10 | Aksesibilitas manual (TalkBack/pembaca layar) | Agent + HP | Belum |
| 11 | Uji pada profil shared hosting (UAT dan beban) | Agent | ROADMAP M15; belum dijalankan di hosting shared sungguhan |
| 12 | Latihan pindah/kembali ke PostgreSQL cadangan (ADR29, Supabase) | Agent | Belum diimplementasi; sebagian bisa digeser ke M16 dengan persetujuan pemilik |

### 4b. M15b — permintaan Pak RT (ADR35)

PR #60 merge `2f781d7` 21 Okt 20.32 WIB, staging di-deploy, APK 1010 dirilis 20.40 WIB dan diuji agent di emulator (lulus, 6 temuan
kecil diperbaiki di `codex/m15b-perbaikan-uji` untuk APK 1011; rincian di PROGRESS). Isi: Profil RT05 + cerita Taman Kedaung editable (CMS web
`/pengurus/profil` dan aplikasi), transparansi iuran khusus pengurus, bukti transfer + WhatsApp bendahara (nomor diatur
pengurus, nomor uji pemilik diisi lewat aplikasi di staging, tidak di Git), tombol WhatsApp per warga, NIK/KK opsional
terenkripsi, Kebijakan Privasi wajib disetujui setelah masuk, kartu Lengkapi data. Tes lokal: rest-api 340/340, Flutter 262,
website 21/21. Sisa: PR + CI, merge/deploy/APK (butuh persetujuan pemilik), isi nomor bendahara uji di staging, uji HP.

Status 6 item tunda (jawaban pemilik 21 Okt): verifikasi developer Android belum; privacy notice "kayaknya sudah bisa" (teks
ADR35 sudah ada, kontak/masa simpan belum); latihan DB cadangan, uji shared hosting, TalkBack, dan sweep media/push belum bisa.
Pemilik minta dituntun untuk keenamnya setelah M15b selesai. Hosting production: Biznet ±Rp399 rb/tahun RAM 1 GB (jenis paket
belum dikonfirmasi; jalankan preflight `SHARED_HOSTING.md` sebelum membeli).

## 5. Bug dan temuan terbuka

**Audit M17–M19 (27 Okt, Claude):** temuan dan perbaikan di [AUDIT_2026-10-27.md](evidence/m19/AUDIT_2026-10-27.md).
Sisa terbuka: kuota Neon staging (pantau sampai 1 Nov), tiga keputusan pemilik (bagian 6), uji HP nyata M19.

M19: footer privasi 26/27 Okt fixed PR #93, regresi widget dan layar 1023 lulus. Pada renderer emulator lama
`swiftshader_indirect`, pernah tampak hitam saat tap notifikasi dan beku saat pergantian akun. Pengulangan
notifikasi riil/background dan intent/shortcut lulus; restart AVD yang sama dengan `-gpu software -no-snapshot`
memulihkan sesi pengurus, Home, logout/login warga normal. Akar penyebab belum dipastikan; bukan klaim patch aplikasi
atau bukti HP nyata. Ulangi skenario ini di HP. Rincian dan gambar di RELEASE_1023.

M18: seluruh gate uang staging/emulator lulus, tidak ada blocker keuangan yang ditemukan pada cakupan uji.
Audit QA 26 Okt menemukan lima bug baru; laporan QA dan tabel berikut melengkapi hasil penerimaan sebelumnya.
**Status terbaru:** QA-S1–S3/QA-F1–F3 sudah fixed dan dirilis di staging/APK 1021, bukti RELEASE_1021.
Tabel berikut mempertahankan temuan audit asal beserta penutupannya. PostgreSQL tes sudah dihentikan.
M17: checklist 1018 lulus; ANR System UI saat boot emulator pulih tanpa wipe.
PostgreSQL tes sudah berhenti; folder pgdata sementara belum dihapus karena alat menolak pembersihan.
Tabel di bawah memuat temuan historis; status yang lebih baru di PROGRESS M16 mengungguli catatan lama.

| Tingkat | Temuan | Status |
| --- | --- | --- |
| Medium, QA-S1 | Rotasi email melewati budget recovery | Fixed/dirilis staging; request 21 setelah 20 email berbeda ditolak 429/Retry-After |
| Medium, QA-S2 | Dokumen A diluncurkan setelah logout/login B | Fixed/APK 1021; mounted/token/akun/epoch, lima skenario widget dan kontrol normal lulus |
| Low, QA-S3 | Hash-work akun berbeda | Fixed/dirilis staging; kerja pembanding sesuai hasher, bukan klaim timing jaringan identik |
| P2, QA-F1 | Nominal bukti cicilan memakai tagihan penuh | Fixed/APK 1021; emulator membuktikan 75000→25000 sesuai sisa, input manual tetap lulus widget |
| P2, QA-F2 | Push melewati consent | Fixed/APK 1021; antre/recheck sesi, pending tetap menerima push persetujuan pada tes terkontrol |
| Low, QA-F3 | Copy pembatalan M12 tidak akurat untuk cicilan | Fixed/APK 1021; emulator membuktikan saldo tagihan dihitung ulang |
| Selesai teknis, tracking terbuka | #47 klasifikasi/gate performa | Audit 26 Okt: tes 7/7, staging 899/899 expected, 0 unexpected, p95 656 ms. 404 admin tanpa rumah dijelaskan; issue belum ditutup |
| Info | Aturan minimal 10 karakter (ringkasan, pembuka, isi bagian artikel; deskripsi album) | Validasi M13, **tidak diubah** di PR #58. Pemilik menyebutnya saat melaporkan arsip; belum jelas apakah ingin dilonggarkan |
| Selesai, perlu uji tim | UAT E: "gambar artikel tidak bisa diganti, tetap SVG" | Penyebab dikonfirmasi dari data staging: artikel tim (terbit 19 Okt 22.43 WIB) punya foto sampul asli, tetapi website selalu menggambar SVG. Diperbaiki PR #55 (ADR33 butir 7): sampul asli tampil di kartu, artikel pilihan, halaman baca; tanpa sampul tetap SVG. Live staging `cms-ui-live.mjs` 17/17 termasuk C05b |
| Operasional | Staging tidak terjangkau lewat IPv4 dari sebagian ISP (MyRepublic rumah pemilik) | Solusi sementara: WARP + record AAAA. Proxy Cloudflare perlu izin pemilik (M16). Bukti: `docs/evidence/m14/NETWORK_MYREPUBLIC.md` (dari sesi paralel, belum di-commit) |
| Operasional | Kuota Neon Free 100 CU-jam/bulan per project (staging + production + dev satu project) | Diperbaiki IdleGuard; pantau `active_time_seconds` lewat Neon MCP `list_branches` |
| Low | Vercel hanya memuat konten hasil ekspor terakhir; artikel yang diterbitkan lewat CMS staging tidak otomatis muncul di Vercel | By design (preview statis). Opsi ekspor berkala → tanya pemilik (M16) |
| Low | Dependabot alerts nonaktif di repo publik | Rekomendasi ke pemilik |
| Info | APK lama masih tersaji di `https://takeda-staging.morriz.tech/unduh/` (volume `rt05-staging_apk-downloads`) | Boleh dibersihkan setelah tim memasang 1007 (tanya dulu) |
| Info | Insiden credential historis (rotasi) | Ditutup di M16 |

Temuan yang **bukan bug** (jangan dikerjakan ulang): kas admin layar putih = APK M10 lama memanggil `/cash/summary`
(dipindah ADR26). Aspirasi tetap teks saja tanpa foto (keputusan pemilik 19 Okt). Login pengurus "gagal" saat UAT
ternyata pulih sendiri (throttle/salah ketik).

## 6. Pertanyaan terbuka untuk pemilik

**Keputusan 25 Okt sudah dijawab:** emulator cukup untuk gate M17; titipan M18 digunakan atas pilihan pengurus
(tidak otomatis, tidak menambah kas kedua). [M18_PLAN.md](M18_PLAN.md) + ADR44 beserta default bagian 9
disetujui pemilik 25 Okt dan sudah diimplementasikan/diuji. Tidak ada pertanyaan bisnis M18 yang harus dijawab ulang.
Daftar berikut adalah histori gate M15/M16, bukan permintaan mengulang jawaban M17.
Audit QA 26 Okt tidak menambah pertanyaan bisnis; perbaikan teknis berikutnya ada di laporan QA.
Pemilik sudah mengotorisasi perbaikan; tidak perlu meminta ulang persetujuan patch yang sama.

Rilis M19 sudah diotorisasi dan dilaksanakan tanpa transport Git ke origin di PC; jangan menanyakan ulang distribusi
1023. Dua akun HP uji dan catatan kuota ada di Desktop privat `RT05-akun-uji-M19-1023.txt`. Belum ada pertanyaan bisnis
baru; yang diperlukan berikutnya bukti HP nyata, bukan pengulangan persetujuan implementasi.

**Keputusan baru dari audit 27 Okt (tombol panik):**
A. Warga yang belum membuka aplikasi versi baru (belum menyetujui privasi panik) **tidak menerima alarm**. Diterima
   apa adanya, atau perlu pengingat/hitungan "warga siap menerima alarm" untuk pengurus?
B. Isi push darurat sengaja umum (tanpa jenis/rumah di layar kunci). Tetap begitu, atau tampilkan jenis kejadian?
C. Bunyi alarm Android satu kali seperti notifikasi alarm. Cukup, atau dibuat berulang sampai ditekan (insistent)?
   Putuskan setelah mencoba di HP nyata.

1. ~~Temuan E~~ — dijawab 20 Okt: foto asli tidak menggantikan SVG; sudah diperbaiki (PR #55).
2. Hasil uji tim dengan APK **1009** (dan sisa 1008): poin mana berhasil/gagal? (Untuk dicatat sebagai bukti, bukan dikarang.)
3. Privacy notice: nomor/email kontak dan masa simpan data yang dipakai?
4. Kapan verifikasi developer Android dengan identitas pemilik?
5. UAT mitra: siapa/berapa peserta dan kapan? (Atau pemilik memutuskan uji tim cukup — catat sebagai keputusan.)
6. ~~Merge PR #50 + APK 1008~~ — disetujui 20 Okt ("asalkan kasih tau tanggal dan waktu perilisan"); selesai, lihat bagian 2a.
7. Boleh mengaktifkan proxy Cloudflare untuk `takeda-staging` (atasi IPv4 ISP)? (Menyentuh DNS → perlu izin.)
8. Vercel perlu ekspor konten berkala dari API agar artikel baru ikut tampil saat VPS mati?
9. Boleh menghapus APK lama di `/unduh` staging? Aktifkan Dependabot?
10. Latihan PostgreSQL cadangan (ADR29) tetap di M15 atau digeser ke M16?
11. **Selesai:** APK terbaru **1023** sudah di Drive ID tetap dan `/unduh`; connector binary-update dan unduh balik hash cocok. Jangan tanyakan ulang distribusi lama.
12. Aturan minimal 10 karakter pada isi artikel/album: dipertahankan atau dilonggarkan (angka berapa)?
14. Kebijakan Privasi: kontak resmi (nomor/email), masa simpan data setelah warga pindah, batas waktu tanggapan?
15. Impor NIK/KK dari Excel RT: perlu? (Belum dibuat; butuh keputusan dan dasar persetujuan warga.)
16. Setuju penempatan M15b (fitur baru) sebelum M16? Tombol WhatsApp memakai ikon buatan, perlu logo resmi?
13. Apakah ada kasus dua keluarga dalam satu rumah? Sistem hanya mengenal satu keluarga utama aktif per rumah; subkeluarga/akun tambahan memakai rumah keluarga kepala yang sama.

## 7. Arsitektur lingkungan (urutan pemilik: lokal → Vercel → VPS)

| Lapisan | Isi | Bila VPS mati |
| --- | --- | --- |
| Lokal (PC pemilik) | tes, build, preview | tidak terpengaruh |
| Vercel `rt05takeda.vercel.app` | ekspor statis `website/preview/` (cabang `main`), CMS **mode demo** (simpan di browser saja, `data-cms-mode="demo"`), `noindex` | **tetap jalan** untuk website publik |
| VPS staging `takeda-staging.morriz.tech` | gateway Caddy + web Laravel (CMS mode server) + rest-api + worker + scheduler + Redis; database Neon branch staging | login CMS, terbit artikel, dan aplikasi mobile berhenti sampai VPS hidup |
| Target jangka panjang | shared hosting (`RT05_DEPLOYMENT_PROFILE=shared`), VPS hanya opsi terakhir | — |

Setiap fitur wajib jalan di profil `shared` (antrean database, cron `rt05:shared-tick`, tanpa Redis/daemon) dan profil VPS.

## 8. Runbook operasional

**Akses staging dari PC pemilik.** IPv4 rumah ke Hostinger putus; pakai Cloudflare WARP (`warp-cli --accept-tos connect`) + IPv6
VPS `2a02:4780:59:7d0b::1`. SSH: alias `rt05-vps-v6` di `~/.ssh/config`. Skrip Node live: `node --require
"C:/Users/USER/.rt05/v6-lookup.cjs" <skrip>`. Chromium Playwright: `RT05_RESOLVE_V6=2a02:4780:59:7d0b::1`. Git Bash: pakai
`MSYS_NO_PATHCONV=1` bila argumen diawali `/`. Hanya sentuh project Docker `rt05-staging`; ada project lain pemilik di VPS
(mis. `morriz-commerce-*`) — jangan disentuh. Jangan polling SSH lebih sering dari 60 dtk.

**Deploy staging (immutable).** `git show <SHA>:infra/scripts/deploy-staging-immutable.sh > <scratch>` → `scp` ke VPS (bukan
pipa SSH; pipa menghasilkan file kosong) → cocokkan SHA-256 (`aa50ca1a629ba5a7…`) → `(setsid nohup bash <skrip> <SHA> >
/root/rt05-<label>.log &)` → pantau `^>>> Selesai|GAGAL`. Bila outbox macet setelah deploy: `php artisan schedule:clear-cache`.

**Rilis APK.** `gh workflow run mobile-release.yml` (environment `release`, dispatch dari `main`). versionCode = `1000 + run`
(+1000 untuk armeabi-v7a, +2000 untuk arm64). Unduh artifact, `sha256sum -c`, cek sertifikat = `RT05_RELEASE_CERT_SHA256`.
APK rilis tidak bisa menimpa APK debug (uninstall sekali). Kunci rilis: **jangan buat baru, jangan simpan lokal** — cadangan
di Drive pribadi pemilik.

**Distribusi APK ke tim lewat link Drive yang sama.** Salin APK ke volume staging (`docker volume inspect -f
'{{.Mountpoint}}' rt05-staging_apk-downloads`, `install -m 0644`) sehingga tersaji di `/unduh/<nama>.apk` (CORS terbuka).
Folder APK Drive `13Or_D8v5TrIPP0XUM_GjDn2ACYFHkkpO`, file ID tetap `1G3YAstTNabAD_Eo44QinoRdM9ZYfiixr`.
Rclone dapat `copyto` ke nama lama lalu `moveto` nama baru agar ID tetap. Pada 27 Okt rclone ditolak kuota proyek
shared-client; fallback connector Drive **`update_file(file_uri=<path APK lokal>, name=...)` sudah mendukung
penggantian binary pada ID yang sama**. Baca metadata dulu, jangan membuat file APK baru. Verifikasi ID/parent/ukuran,
lalu `fetch(download_raw_file=true, include_base64=false)` untuk readback SHA-256; jangan mencetak URL unduhan bertoken.
Connector `upload_file` dipakai untuk berkas baru seperti backup terenkripsi, hanya ke folder backup **privat**.
Jangan mengubah sharing, klien OAuth, kuota cloud atau konfigurasi akun untuk mengatasi rate limit dalam tugas rilis.

**Tes lokal.**
- rest-api: `php artisan test` (phpunit.xml → Postgres lokal 127.0.0.1:54329, DB `rt05_test`; Postgres 17 portabel dijalankan
  di background). **Jangan pernah `--env=testing`**: tidak ada `.env.testing`, sehingga Laravel memakai `rest-api/.env` =
  Neon branch dev (insiden 20 Okt).
- mobile: Flutter di `C:\Users\USER\dev\flutter\bin\flutter.bat` (tidak di PATH). Dialog `BusyButton` di widget test perlu
  `pump` bertahap, bukan `pumpAndSettle`. PC RAM terbatas: utamakan tes widget + build APK di CI; emulator hanya bila diminta.
- website (dari `website/`): `php artisan test`, `npm.cmd run build:preview`, `npm.cmd run test:preview`; live:
  `node scripts/check-live.mjs <url>`, `node scripts/check-preview.mjs <url>`, `node scripts/a11y-live.mjs`,
  `scripts/cms-ui-live.mjs`.
- Semua perubahan: `node infra/scripts/check-repo.mjs` dan `git diff --check`.

**Cek live staging** (akun sintetis dari fixture `~/.rt05/`, di luar Git): `infra/scripts/m14-stage-check.mjs` (CMS API),
`m15-load-check.mjs`, `m15-notify-latency.mjs`, `usulan-stage-acceptance.mjs`, `m13-stage-check.mjs`.

## 9. Aturan kerja pemilik dan jebakan

- **27 Okt, ADR45:** jangan fetch/pull/push atau mengakses remote `origin` otomatis. Kerja dari dokumentasi lokal;
  jangan mengubah credential helper/URL remote atau meminta kata sandi. Akses remote menunggu instruksi baru pemilik.

- Commit sebagai `morrispes5 <morrispes5@gmail.com>`, **tanpa trailer Co-Authored-By dan tanpa footer PR** (instruksi pemilik).
  Branch `codex/mNN-topik`; jangan force-push; repo tidak memakai auto-merge.
- Folder induk `RT X TAKEDA` juga repo Git milik pemilik (RT-05-TAKEDA sebagai gitlink). Jangan commit di induk.
- Checkout dapat dipakai bersama sesi paralel. Per 20 Okt ada perubahan sesi lain yang **belum di-commit**: tambahan
  bagian "Diagnosis jaringan MyRepublic" di `docs/PROGRESS.md`, file `docs/evidence/m14/NETWORK_MYREPUBLIC.md`, dan folder
  `.agents/`. Jangan menimpa atau ikut men-stage; untuk PROGRESS, stage versi `HEAD` + perubahan sendiri
  (`git hash-object -w` + `git update-index --cacheinfo`).
- Jangan menebak kredensial/kontak; jangan mengetik kata sandi asli pemilik di situs mana pun. Kredensial uji ada di
  `~/.rt05/` (privat).
- Jangan mengubah DNS, firewall, port, atau production tanpa izin eksplisit untuk tindakan itu.
- Pemilik tidak ingin bergantung pada VPS; tawarkan dulu sebelum deploy ke VPS di luar staging rutin.
- WebFetch eksternal sering ditolak situs Hostinger; jangan dijadikan bukti host mati (pakai check-host.net).
- Screenshot Chrome pemilik bisa macet bila jendela tertutup/minimize; uji fungsional pakai Playwright lokal. Untuk klik
  menu Drive tanpa screenshot, pakai `find` (ref elemen) lalu klik ref.
- Worktree untuk tes: jangan junction/symlink `vendor` dari checkout lain (autoload memuat kelas checkout lain → hasil tes
  palsu). Di worktree: `composer install`, `cp .env.example .env && php artisan key:generate` (sama seperti CI).
- Branch yang sedang dipakai worktree lain (mis. `C:/Users/USER/Documents/RT05-worktrees/m15-qa-fixes` milik sesi Codex) jangan
  di-checkout ulang; buat branch lokal lain lalu push ke remote branch yang sama (fast-forward, tanpa force).
- Aktivitas uji tim dibaca dari `audit_logs` Neon branch staging (`br-holy-bread-b300uftg`) lewat Neon MCP `run_sql` (SELECT saja).
- Pemilik ingin **tanggal dan jam rilis APK** selalu disampaikan dan dicatat (bagian 2a).

## 10. Langkah berikutnya yang disarankan

**Baca ADR45 (27 Okt) dan ADR43 butir 8.** Pemilik memprioritaskan tombol panik:
**M17 → M18 → M19 → M16 → M20**. M19 sudah di staging restricted dan APK 1023; belum penerimaan HP nyata.
Rencana di [M19_PLAN.md](M19_PLAN.md), bukti/limit di [RELEASE_1023.md](evidence/m19/RELEASE_1023.md).
Jadwal ADR43: pindah VPS staging 2 Nov (`RUNBOOK_PRODUCTION.md` bagian 7), target beta 8 Nov dan rilis penuh
paling lambat awal 2027 tetap rencana yang perlu dinilai terhadap hasil M19. Data asli hanya di production;
perubahan urutan tidak menghapus gate M16. Perbaikan APK kecil dikumpulkan per rilis (jangan rilis APK tiap bug).

**M17 passed (25 Okt)** dengan penerimaan emulator oleh pemilik. **M18 passed (26 Okt)** untuk staging sintetis
+ emulator; bukti lengkap di [STAGING_ACCEPTANCE.md](evidence/m18/STAGING_ACCEPTANCE.md), APK 1020 sudah di
Drive ID tetap dan unduh resmi (14.28 WIB). Titipan manual, keringanan bukan uang masuk, koreksi append-only;
flag v2 hanya staging. Jangan mengulang rencana/migrasi M18 atau rollback ke kode M17.

QA-S1–S3/QA-F1–F3 fixed dan dirilis sebagai APK 1021; staging dan emulator lulus, fixture dibalik/diarsipkan.
Berikutnya **M19**: uji dua HP memakai dua akun sintetis, ulangi shortcut, login, tap/resume dan alarm sesuai matriks.
API GitHub dan jalur staging lama diotorisasi untuk rilis 1023 (ADR45); tetap tanpa transport Git origin di PC.
Tidak ada persetujuan untuk broadcast warga asli, perubahan production atau perubahan autentikasi Git.
Alarm layar kunci/aplikasi ditutup wajib dibuktikan di HP nyata. Jangan menganggap hasil emulator sebagai HP nyata
atau izin deploy production. UAT mitra dan daftar gate M16 di PROGRESS tetap berlaku sesudah M19.

## 11. Air Bersih KSM — aplikasi terpisah, menu khusus pengurus (ADR41, 24 Okt 2026; menggantikan ADR40)

- **Keputusan terbaru (ADR41):** tidak digabung, tidak ada API/login bersama. RT05 hanya punya menu "Air Bersih KSM" berlogo
  KSM Banyu Bening (tanpa panah) untuk **pengurus saja** (web: tampil setelah sesi pengurus terbukti; mobile: Lainnya pengurus).
  Pengurus login lagi di aplikasi air bersih; akunnya hanya untuk Ketua RT. Butir di bawah yang menyebut "subfitur/penggabungan"
  sudah tidak berlaku.

### Catatan lama (ADR40, 23 Okt 2026)

- **Apa:** aplikasi tagihan air KSM Banyu Bening (catat meter, tagihan air, pembayaran) untuk pengurus. Repo terpisah
  `morrispes5/air-bersih-ksm-claude` (lokal `C:UsersUSERDocumentsAIR BERSIH KSM CLAUDE`), SvelteKit + WoWSQL, live di
  https://airbersih-ksm-claude.vercel.app. Dikerjakan sesi Claude Code lain milik pemilik; dokumen kanonik `docs/PRD.md` di
  repo itu dan catatan lokal `catatan-lokal/HANDOFF.md` (tidak di Git).
- **Kedudukan:** pemilik menetapkan Air Bersih KSM sebagai **subfitur RT05 di bagian pengurus**, bukan aplikasi terpisah
  selamanya. Penggabungan kode menunggu diskusi pemilik dengan tim capstone; jangan memulainya tanpa milestone/ADR baru.
- **Sekarang:** hanya tautan (web sidebar `/pengurus` dan mobile Lainnya). Jangan menambah tabel/endpoint air bersih di
  `rest-api` dan jangan menyambung ke database WoWSQL-nya.
- **Koordinasi antar sesi:** perubahan di RT05 yang menyangkut air bersih dicatat di ADR40 + bagian ini; sesi Air Bersih KSM
  mencatat sisi lainnya di PRD Fase 6 repo itu.

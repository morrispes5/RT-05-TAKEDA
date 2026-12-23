# Kontrak REST API v1

Base path production: https://takeda.morriz.tech/api/v1.
Desain ini digunakan untuk membuat docs/openapi.yaml di M02. Implementasi endpoint dilakukan sesuai milestone; daftar ini bukan klaim endpoint sudah tersedia.

## Konvensi

### M19 — tombol panik (lokal, belum staging/APK rilis)

GET `/emergencies/status`: deployment tersedia, fitur aktif, versi pengaturan, hitungan penyalahgunaan akun sendiri,
versi ketentuan dan penanda uji terbatas. GET `/emergencies` berhalaman dan GET `/emergencies/{id}` memerlukan
akun aktif dan teks privasi **2026-10-27**; deployment flag tetap wajib. Warga melihat kejadian 24 jam terakhir
sejak akun dibuat serta riwayat sendiri; pengurus melihat seluruh riwayat. Audience restricted membatasi warga
lain ke allowlist sintetis. Catatan pengurus/penilaian penyalahgunaan tidak dikirim ke warga.

POST `/emergencies`: `konfirmasi: true`, `versi_ketentuan: 2026-10-29` (APK lama 2026-10-27 masih diterima), `jenis`
opsional, header UUID Idempotency-Key. Pelapor/rumah selalu ditentukan server. Satu laporan aktif per akun; niat ulang
mengembalikan laporan itu tanpa fanout baru, jenis berbeda pada laporan yang sudah berjenis 409. POST
`/emergencies/{id}/jenis` pelapor mengisi chip setelah alarm. POST `/emergencies/{id}/cancel` pelapor membatalkan
alarm aktif (`dibatalkan_pelapor`, bukan penyalahgunaan); penerima mendapat notifikasi biasa `sistem` tanpa ref, bukan
alarm kedua. Batas DB awal 3 laporan per akun/jam dan 10 global/menit
menghasilkan 429; laporan aktif/retry tidak menghabiskan budget lagi. Hitungan tiga penyalahgunaan menghasilkan 403.

POST `/admin/emergencies/{id}/resolve`: `versi`, `status: selesai|palsu`, `penyalahgunaan` boolean eksplisit,
`alasan` 3–1000 karakter. Penyalahgunaan hanya pada status palsu; terminal sekali, versi basi 409. POST
`/admin/emergencies/settings`: `versi`, `aktif` boolean. Keduanya pengurus aktif + Idempotency-Key. Cache hasil
kirim/penanganan hanya ID mutasi; replay memuat detail terkini melalui policy, tanpa menyimpan nama/alamat lama.
Semua respons M19 no-store. Mematikan fitur tidak menghapus laporan atau menarik push yang sudah diterima provider.

Flag `RT05_PANIC_ENABLED=false` default. Audience default restricted dengan allowlist kosong (belum dapat diaktifkan).
API, workers dan website harus memakai flag konsisten. Push hanya teks generik, ref UUID, kanal `rt05_darurat_v1`,
tanpa nama/alamat di layar kunci; detail identitas melalui API. Inbox/outbox bukan bukti seluruh HP menerima alarm.

### M18 — endpoint keuangan fleksibel (flag nonaktif sampai rilis lengkap)

`RT05_FINANCE_V2=false` mempertahankan kontrak pencatatan M12. Saat aktif, mutasi keuangan pengurus wajib
`versi_keuangan: 2` dan `Idempotency-Key` UUID; APK lama mendapat `FINANCE_CLIENT_UPDATE_REQUIRED`.
Endpoint baru mengembalikan 404 saat flag nonaktif. Akses tetap pengurus aktif; data rumah lain tidak dibuka ke warga.

Sebelum penerimaan, POST `/admin/dues-payments/preview` dengan rumah_id, periode, nominal dan versi_keuangan.
Respons memberi alokasi tertua, kurang/lebih, sisa, saldo titipan dan fingerprint. Kirim fingerprint itu ke POST
`/admin/dues-payments`; kurang wajib memilih sukarela (lunas sesuai kemampuan, alasan opsional)/kurang_bayar/keringanan,
lebih wajib sumbangan/titipan; `metode` tunai/transfer opsional (ADR53). Tagihan memuat `keringanan_sukarela`,
`keringanan_pemutihan` (label Diputihkan), dan `buku_lama_metode`.
Keringanan dan koreksi nominal bukti wajib alasan. Fingerprint basi menghasilkan 409, tanpa pencatatan uang.
Untuk koreksi, preview boleh membawa koreksi_pembayaran_id atau koreksi_penggunaan_id (saling eksklusif), dari rumah sama.
Alokasi/kurang/lebih memakai sisa setelah pembalikan asal; sisa tetap keadaan sekarang dan sisa_setelah_pembalikan memberi
nilai hipotetis. Fingerprint selalu ledger sekarang, tidak membuat pembalikan maupun audit sementara.

POST `/admin/dues-confirmations/{id}/approve` mengunci bukti lalu membuat pembayaran, kas, tautan pembayaran,
audit/outbox dan status selesai secara atomik. Nominal pengajuan tidak berubah. Endpoint `/process` pada v2 hanya penolakan;
status selesai historis tanpa pembayaran tetap historis, tidak dibuatkan transaksi otomatis.

Iuran wajib semua rumah aktif: GET `/admin/dues-obligations` (ADR63): tarif umum, lalu per rumah mode umum/khusus, nominal
bulan berjalan, alasan, dan perubahan berikutnya.
Buku setahun (ADR64): GET `/admin/dues-book?tahun=&ekspor=1` memuat semua rumah aktif dengan 12 bulan, pembayaran, kas, dan tutup
buku. `ekspor=1` mencatat unduhan Excel di audit. POST `/admin/dues-payments/batch` mencatat banyak rumah dalam satu transaksi; tiap
baris membawa `sisa` yang dilihat pengurus (beda → 409 `FINANCE_PREVIEW_STALE`) dan `lebih` bila ada kelebihan yang perlu dipilih.
POST `/admin/dues-payments/batch-reverse` membatalkan beberapa sekaligus. POST `/admin/year-closings` menutup tahun yang sudah lewat;
uang bertanggal tahun tertutup ditolak 409 `BOOK_YEAR_CLOSED` sampai POST `/admin/year-closings/{id}/reopen` dengan alasan.
Tarif rumah: GET/POST `/admin/houses/{id}/dues-rates`; nominal null berarti kembali tarif umum. POST untuk bulan yang sudah
punya versi aktif menggantikan versi itu; riwayat lama tetap tersimpan.
Tarif/pembayaran/penggunaan titipan/keringanan/penyesuaian/kas memiliki aksi koreksi beralasan yang membalik asal
dan membuat pengganti atomik. Rute dan schema permintaan lengkap di `openapi.yaml`.
Pemakaian titipan melalui `/admin/deposit-usages` tidak menambah kas; koreksi sumber ditolak jika titipan masih dipakai.
Keringanan mandiri melalui `/admin/dues-charges/{id}/reliefs`, koreksi snapshot efektif melalui `/adjustments`.

Respons tagihan v2 menambah nominal_snapshot, nominal_efektif, terbayar, terbayar_titipan, keringanan, sisa,
status_pelunasan dan riwayat alokasi. Enum status lama tetap belum_bayar/lunas. Tunggakan dihitung dari sisa.
Ringkasan kas warga dan laporan/XLSX tersedia saat flag v2 aktif. `/admin/cash/summary` v2 memakai agregat bulanan
yang sama: modal awal dan pembalikan bertanda (`koreksi`) terpisah dari pemasukan/pengeluaran baru; saldo dan mutasi
tetap tersedia. Header private/no-store, snapshot diambil dengan lock keuangan. Respons M17 dipertahankan saat flag off.
Ringkasan rumah v2 juga memuat riwayat_keringanan dan riwayat_penyesuaian yang dibatasi rumah tersebut.
ADR49 (impor rekap bendahara): tagihan v2 menambah `terbayar_buku_lama` (sudah termasuk di `terbayar`) dan
`buku_lama_id`; label "Lunas (buku lama)" bila lunas hanya dari rekap. Pengurus membatalkan satu pelunasan buku lama
yang salah melalui `POST /admin/old-book-settlements/{id}/cancel` (alasan, `versi_keuangan` 2, Idempotency-Key); kas
tidak berubah, tagihan terbuka kembali, sudah dibatalkan → 404 `OLD_BOOK_NOT_FOUND`. Impor sendiri lewat perintah
`php artisan rt05:impor-buku-lama` (tanpa HTTP), lihat [M18_IMPOR_BUKU_LAMA.md](M18_IMPOR_BUKU_LAMA.md).
Saldo/riwayat titipan pengurus memuat penggunaan beserta periode, nominal, pembatalan dan referensi pengganti.
Rekap memuat saldo dari view secara batch; pembacaan ringkasan rumah/titipan tidak mencampur beberapa keadaan transaksi.

### Bentuk umum

M18 menambah GET `/cash/summary?periode=YYYY-MM` untuk akun aktif yang telah menyetujui privasi terbaru.
Payload hanya periode, saldo_awal, modal_awal, pemasukan, pengeluaran, koreksi dan saldo_akhir; tidak ada nama/kode rumah,
catatan, bukti atau transaksi individual. Header private/no-store. Pembalikan tetap masuk pada bulan postingnya.
Persetujuan `/auth/privacy-consent` versi M18 wajib menyertakan versi_teks lokal yang cocok dengan teks yang ditampilkan;
APK yang belum membawa teks tersebut harus diperbarui, tidak boleh sekadar menyalin versi dari profil server.

Laporan pengurus M18: GET `/admin/finance-reports?tahun=YYYY` menghasilkan 12 bulan dan total tahun;
`?periode=YYYY-MM` menghasilkan satu bulan (kedua parameter saling eksklusif). Tahun kalender 2000–2100.
Arus kas mengikuti tanggal posting; pembalikan tidak menghapus penerimaan bulan asal. Posisi pelunasan adalah keadaan
saat laporan dibuat, disertai timestamp. Saldo awal, modal awal, penerimaan, pengeluaran dan koreksi terpisah.
GET `/admin/exports/keuangan.csv?tahun=YYYY` dan `/admin/exports/keuangan.xlsx?tahun=YYYY` memakai snapshot laporan yang sama.
XLSX berisi Rekap Tahun, Rumah x Bulan dan 12 sheet bulan. Angka rupiah integer, teks pengguna string eksplisit,
tanpa formula; privat/no-store, diaudit, berkas sementara dihapus setelah dikirim.
CSV iuran v2 menambah snapshot/efektif/terbayar/titipan/keringanan/sisa; CSV kas memakai ledger bertanda dan komponen penerimaan.

JSON UTF-8, snake_case, UUID, timestamp ISO-8601 UTC, period YYYY-MM, amount_rupiah integer. List default 20, max 100, pagination dengan meta dan links. Filter/sort allowlist; jangan menerima SQL/field arbitrary.

```json
{
  "data": {"id": "uuid", "status": "submitted"},
  "meta": {"request_id": "uuid"}
}
```

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Periksa isian.",
    "fields": {"periods": ["Pilih periode yang belum lunas."]},
    "request_id": "uuid"
  }
}
```

200 baca/update; 201 create; 202 job/permohonan async; 204 logout/arsip tanpa body; 401 tidak login; 403 akun/role ditolak; 404 resource tidak tersedia/di luar scope; 409 conflict/version/idempotency; 413 file terlalu besar; 415 tipe tidak didukung; 422 validasi; 429 limiter; 503 dependency sementara gagal. 419 browser CSRF diubah menjadi error JSON CSRF_EXPIRED.

403 bukan respons untuk membocorkan ID keluarga lain yang ada; policy private resource dapat menghasilkan 404. Jangan return stack trace.

## Autentikasi

| Method/path | Akses | Isi |
| --- | --- | --- |
| POST /auth/register | Public terbatas | email/password/password_confirmation/registration_token/house/family |
| POST /auth/additional-register | Public terbatas | email/password/token dan referensi rumah; membuat akun pending |
| POST /auth/mobile-login | Public terbatas | email/password/device_name; bearer token dan expires_at |
| POST /auth/web-login | Public terbatas+CSRF | Session API untuk admin CMS |
| GET /auth/me | Auth | role/status/current link; sanitized |
| POST /auth/logout | Auth+CSRF untuk cookie | Revoke current token atau session |
| POST /auth/logout-all | Auth | Password confirmation; revoke semua token/sesi |
| POST /auth/forgot-password | Public terbatas | Generic response; queued email |
| POST /auth/reset-password | Public terbatas | Reset token/email/password; revoke existing sessions/tokens |
| PATCH /auth/password | Auth | Current password + new; revoke token lain |
| GET /auth/additional-account-status | Pending/auth | Hanya permohonan sendiri |

GET /sanctum/csrf-cookie adalah route API gateway di luar /api/v1. CMS memanggilnya sebelum web-login/mutation dan mengirim X-XSRF-TOKEN. Native mobile hanya bearer; role/policy tetap diperiksa.

M06: CMS membaca cookie `rt05_api_xsrf` untuk header tersebut, terpisah dari
cookie `XSRF-TOKEN` shell website yang memakai kunci berbeda. Cookie session
`rt05_api_session` HttpOnly/Secure/SameSite=Lax, idle120menit. Semua mutation
cookie memerlukan token CSRF, termasuk request same-origin. `akun.versi_sesi`
memastikan pencabutan reset/logout-all/status/role berlaku terhadap browser.
Login web mengembalikan `data` akun tanpa bearer; endpoint/path mobile existing
dan nama field Indonesia ADR17 dipertahankan pada OpenAPI M06.

Email reset diantrekan after_commit. Tautan HTTPS `/reset-password` memakai
fragment token/email (dibaca JS, tidak masuk request/access log) dan menampilkan
kode yang bisa disalin ke Android. Respons forgot202 generik tidak membuktikan
email tiba; delivery nyata tetap gate. Reset berlaku60menit dan satu kali pakai.

Password baru minimal8 karakter Unicode dengan huruf dan angka, maksimal72byte
UTF-8 dan tanpa NUL, sesuai schema NewPassword dan PasswordPolicy sebelum bcrypt.
Konfirmasi password saat logout-all/ganti memakai kecocokan persis, termasuk
batas72byte dan larangan NUL; password lama tidak dipaksa memenuhi aturan
kekuatan password baru. Gangguan antrean/email tidak membatalkan transaksi akun
yang telah berhasil; forgot tetap memberi respons generik.
Penolakan tambahan mencabut token lama. Akun tetap jenis tambahan/status menunggu
dan permohonan ditolak; login ulang hanya membuka profil/status/alasan sendiri
serta logout. Akun nonaktif/diarsipkan tetap tidak dapat login.

Default limiter v1: login mobile/CMS berbagi 5/menit per IP+normalized email dan budget agregat 60/menit per IP;
register 5/10 menit per IP; token failure 10/jam per IP; forgot 3/15 menit per IP+email dan agregat 20/15 menit per IP;
reset 10/15 menit per IP+email dan agregat 60/15 menit per IP, dengan penghitung terpisah dari forgot.
Budget agregat dikonfigurasi lewat `RT05_LOGIN_IP_PER_MINUTE`, `RT05_FORGOT_IP_PER_15_MINUTES`,
`RT05_RESET_IP_PER_15_MINUTES` (minimum efektif 1). Perhatikan NAT bersama. Jalur akun tidak dikenal,
password tak didukung, token missing/expired dan recovery recent tetap melakukan kerja hash pembanding
dengan driver/cost konfigurasi, tanpa mengubah respons generik; ini bukan jaminan waktu respons jaringan identik.

Kuota kegagalan token memesan slot sebelum verifikasi dan mengembalikannya
bila token benar atau kegagalan disebabkan hal lain. Penghitung dan expiry
diubah di bawah lock pada store limiter bersama; di staging Redis cache
menyimpan penghitung dan Redis queue noeviction menyimpan lock. Lock sibuk
ditolak429; release yang tidak memperoleh lock tetap memakai slot sampai
jendela berakhir. File cache lokal tidak menjadi koordinasi beberapa host.

## Rumah dan keluarga

| Endpoint | Perilaku |
| --- | --- |
| GET /household | Keluarga/rumah dari tautan akun aktif; `dapat_ubah` |
| PATCH /household | Akun utama; `versi` wajib; audit |
| POST/PATCH /household/members | Akun utama mengelola anggota sendiri; `versi` wajib |
| DELETE /household/members/{id} | Tutup keanggotaan + arsip warga, tidak hard-delete histori; `versi` wajib |
| GET/POST /admin/houses, GET/PATCH /admin/houses/{id} | Daftar/kelola rumah; koreksi alamat/tagihan dengan alasan, `rumah.versi`; kode_rumah tetap |
| POST /admin/houses/{id}/archive | Arsip dengan alasan; hunian aktif diakhiri, tagihan/kas tetap |
| GET/POST /admin/families, GET/PATCH /admin/families/{id} | Daftar/tambah/detail histori/ganti kepala (versi) |
| POST /admin/families/{id}/verify, /archive, /members, /primary-account | Verifikasi, arsip (tanpa hunian/akun aktif), tambah anggota, pindah akun utama |
| GET/PATCH /admin/residents/{id}, POST …/end, …/move | Administrasi anggota; pindah keluarga ikut memindah tautan akun sebagai tambahan |
| GET /admin/accounts, GET/PATCH /admin/accounts/{id} | Data/status akun; tidak menerima peran (pengganti rancangan `/admin/users`) |
| POST /admin/accounts/{id}/archive | Arsip final, tutup tautan, revoke bearer+sesi |
| POST /admin/occupancies, /{id}/end, /{id}/move | Mulai/akhiri/pindah hunian atomik; tagihan tetap di rumah |
| GET /admin/additional-account-requests | Review permohonan |
| POST /admin/additional-account-requests/{id}/approve atau /reject | Approve membuat keanggotaan+tautan bukan-utama (opsional `warga_id` existing); reject+alasan |
| GET /admin/registration-token | Admin-only, Cache-Control no-store |
| POST /admin/registration-token/rotate | Manual rotation dan revoke token lama |

Alamat/keluarga tidak searchable oleh anonymous/pending user. Semua update household menerapkan optimistic version.

M07 (kontrak lengkap: docs/evidence/m07/CONTRACT.md): akses keluarga dari `tautan_akun`
aktif. Akun utama ubah; akun tambahan disetujui baca saja (403 `PRIMARY_ACCOUNT_REQUIRED`);
menunggu/ditolak 403 untuk household dan feed; tanpa tautan 404 `HOUSEHOLD_NOT_LINKED`;
anggota keluarga lain 404; versi basi 409 `VERSION_CONFLICT`. Hak aktor diperiksa ulang di domain
setelah keluarga dikunci (bukan dari relasi yang dimuat controller): akun utama yang dicabut
bersamaan 403 `PRIMARY_ACCOUNT_REQUIRED`, akun yang dinonaktifkan/diarsipkan 403 `FORBIDDEN`,
tautan yang berpindah keluarga 409 `CONFLICT`; deadlock/serialization yang lolos 409 `CONFLICT`.
Kode 409 domain: `HOUSE_OCCUPIED`,
`FAMILY_ALREADY_OCCUPYING`, `OCCUPANCY_ENDED`, `HOUSE_ARCHIVED`, `FAMILY_ARCHIVED`, `FAMILY_OCCUPYING`,
`FAMILY_HAS_ACCOUNTS`, `HEAD_OF_FAMILY`, `RESIDENT_HAS_ACCOUNT`, `ACCOUNT_ARCHIVED`, `REQUEST_PENDING`,
`ALREADY_ARCHIVED`, `HOUSE_EXISTS`; 422: `DATE_OVERLAP`, `DATE_IN_FUTURE`, `SAME_HOUSE`, `SAME_FAMILY`,
`ALREADY_PRIMARY`, `ALREADY_HEAD`, `ACCOUNT_NOT_ACTIVE`, `ADMIN_ARCHIVE_OPERATOR_ONLY`, `MEMBER_PROTECTED`.

## Pengaduan dan aspirasi

| Endpoint | Perilaku |
| --- | --- |
| GET/POST /complaints | Feed tersanitasi / create milik actor |
| GET/PATCH /complaints/{id} | Baca role-aware / owner edit saat submitted |
| POST /complaints/{id}/photos, DELETE /complaints/{id}/photos/{photoId}?versi= | UAT M15: pelapor menambah/menghapus foto selama diajukan (total ≤5, versi naik) |
| GET /complaints/{id}/history | Histori yang aman |
| GET/POST /aspirations | Feed / create terpisah |
| GET/PATCH /aspirations/{id} | Baca / owner edit saat submitted |
| GET /aspirations/{id}/history | Histori |
| POST /admin/complaints/{id}/status | status, note, expected_version |
| POST /admin/aspirations/{id}/status | status, note, expected_version |
| POST /admin/complaints/{id}/archive | Alasan+audit |
| POST /admin/aspirations/{id}/archive | Alasan+audit |

Create memakai category allowlist, title ≤150, body ≤5000, anonymous_to_residents boolean, media_ids maksimal 5. Media harus owned by actor, ready, dan purpose benar. submitted create boleh menunggu processing foto bila server membuat attachment placeholder, tetapi foto gagal tidak boleh menjadi URL public.

**Implementasi M08 (ADR21).** Pengaduan dibuat dengan multipart `kategori_id`, `judul`, `deskripsi`,
`sembunyikan_identitas`, dan `foto[]` maks. 5; tidak ada `media_ids` dari client sehingga referensi
media milik akun/parent lain tidak dapat dikirim. Server memeriksa ukuran (VPS >12 MB 422/413; shared >4 MiB 413),
magic bytes JPG/PNG/WebP yang harus sama dengan tipe header gambar (spoof/SVG/HTML/GIF 415) dan
VPS ≤50 MP / shared ≤6 MP (413). Profil shared juga menolak 429 `DAILY_QUOTA` bila akun sudah
membuat 5 pengaduan atau unggahan itu melewati 25 foto pada hari yang sama (WIB). Berkas mentah
privat bernama acak disimpan dengan status `diproses`. Setelah commit, `ProcessComplaintPhoto`
mentranskode ke JPEG ≤1600 px tanpa EXIF/GPS: pada VPS lewat antrean `media`, pada profil shared
di proses yang sama setelah response terkirim. Hasil `siap` atau `gagal`
(`UNREADABLE`, `PROCESSING_FAILED`, `PROCESSING_STALLED`).
Antrean gagal tidak membatalkan laporan; `rt05:media-recover` mengirim ulang. Respons `foto[]`
memuat `status` dan `url` hanya bila `siap`; warga lain hanya menerima foto siap. Unduhan
`/complaints/{id}/photos/{photoId}` menuntut foto milik laporan pada path dan status siap.

Kode domain: pemilik edit `versi` basi 409 `VERSION_CONFLICT`, bukan pemilik/bukan diajukan 403
`COMPLAINT_LOCKED`; admin transisi invalid 422 `INVALID_STATUS_TRANSITION`, buka ulang tanpa
alasan 422 `REOPEN_REASON_REQUIRED`, laporan arsip 409 `ALREADY_ARCHIVED` (status maupun arsip
ulang). Riwayat bagi warga lain menulis pelapor anonim sebagai "Warga", termasuk pelapor pengurus.

**Implementasi M09 (ADR22).** Aspirasi (kritik, saran, usulan) adalah domain terpisah: tabel `aspirasi` dan
`riwayat_aspirasi`, status `diajukan → ditinjau → selesai` (buka ulang `selesai → ditinjau` wajib
catatan). `POST /aspirations` menerima JSON `judul` (≤150), `isi` (≤5000), `sembunyikan_identitas`; tidak ada
kategori dan tidak ada foto. Aspirasi, riwayat awal, audit, dan outbox ditulis dalam satu transaksi, sehingga
201 hanya sesudah commit dan notifikasi pengurus tidak pernah mendahului data. Feed
`GET /aspirations` menerima `status` (`diajukan|ditinjau|selesai`; nilai lain 422), `milik_saya=1`, `page`,
`per_page` (1–100, bawaan 20) dan, hanya untuk pengurus, `arsip=1`; urutan terbaru dahulu. Warga lain
menerima `pengirim: null` untuk aspirasi anonim pada detail, feed, riwayat, dan notifikasi; riwayat
menulis pengirim anonim sebagai "Warga" bahkan bila pengirimnya pengurus. Respons selalu memuat
`archived_at` (terisi hanya untuk pengurus). Kode domain: pemilik edit `versi` basi 409 `VERSION_CONFLICT`,
bukan pemilik/bukan diajukan 403 `ASPIRATION_LOCKED`; admin transisi invalid 422
`INVALID_STATUS_TRANSITION`, buka ulang tanpa alasan 422 `REOPEN_REASON_REQUIRED`, arsip 409
`ALREADY_ARCHIVED`. Filter `status` pada `GET /complaints` kini juga ditolak 422 bila bukan
`diajukan|diproses|selesai`.

## Usulan kegiatan

Requirement lengkap: [USULAN_KEGIATAN.md](USULAN_KEGIATAN.md). Warga aktif mengajukan kegiatan (bukan aspirasi dan bukan agenda). Pengurus meninjau. **Persetujuan langsung menyalin usulan sekali menjadi satu baris `agenda`** dalam transaksi yang sama, dan outbox `agenda.dibuat` memberi tahu semua warga aktif. `GET /agendas` tetap satu-satunya jadwal resmi; usulan tidak ikut di daftar itu. Suntingan agenda kemudian tidak menulis ulang usulan.

| Endpoint | Perilaku |
| --- | --- |
| GET /activity-proposals | Warga: milik sendiri. Pengurus: semua. Filter `status` opsional (nilai lain 422) |
| POST /activity-proposals | Multipart `jenis`, `nama`, `deskripsi`, `lokasi`, `mulai_at`, `selesai_at`, `perkiraan_peserta` opsional, `kebutuhan` opsional, `pernyataan`, `dokumen[]` opsional |
| GET /activity-proposals/{id} | Pengusul atau pengurus; warga lain 404. Pengurus juga menerima `agenda_bentrok` |
| PATCH /activity-proposals/{id} | Pengusul, hanya `diajukan` atau `perlu_revisi`, wajib `versi`. Dari `perlu_revisi` kembali ke `diajukan` dan pengurus diberi tahu |
| GET /activity-proposals/{id}/history | Riwayat keputusan |
| GET /activity-proposals/{id}/documents/{documentId} | Unduhan privat (token) `attachment`, `nosniff`, `no-store` |
| POST /activity-proposals/{id}/documents/{documentId}/link | Tautan relatif bertanda tangan 5 menit untuk membuka dokumen di browser |
| GET /activity-proposals/documents/{documentId}/download | Unduhan lewat tautan bertanda tangan; salah/kedaluwarsa 403 `INVALID_SIGNATURE` |
| POST /admin/activity-proposals/{id}/status | `ditinjau`, `perlu_revisi`, `disetujui`, `ditolak` plus `expected_version`; `disetujui` membuat agenda |

Aturan form: `jenis` salah satu `olahraga|kerja_bakti|keagamaan|sosial|rapat|lainnya`; nama 5–160; deskripsi 20–5000; lokasi 3–200; mulai paling cepat 24 jam dan paling lambat satu tahun; selesai wajib, setelah mulai, maksimal 12 jam; peserta 1–1000; kebutuhan ≤1000; `pernyataan` harus diterima. Pelanggaran 422 dengan pesan per field.

Status: `diajukan` → `ditinjau` | `perlu_revisi` | `disetujui` | `ditolak`; dari `ditinjau` ke `perlu_revisi` | `disetujui` | `ditolak`. Catatan wajib untuk `perlu_revisi` dan `ditolak` (`DECISION_NOTE_REQUIRED` 422). Persetujuan untuk waktu yang sudah lewat 422 `PROPOSAL_DATE_PASSED`. Versi basi `VERSION_CONFLICT` 409. Usulan yang sudah menjadi agenda tidak dapat diubah statusnya (`PROPOSAL_SCHEDULED` 409). Bukan pengusul atau status terkunci `PROPOSAL_LOCKED` 403. Akun menunggu 403.

Dokumen maksimal 3, masing-masing 8 MB, menurut isi berkas: PDF (`%PDF-`), JPG/PNG/WebP (diubah menjadi JPEG ≤1600 px tanpa EXIF), atau TXT (ekstensi `.txt`, UTF-8 valid tanpa byte kontrol dan tanpa markup, maks. 1 MB). Lainnya 415 `UNSUPPORTED_MEDIA_TYPE`, terlalu banyak 422 `TOO_MANY_DOCUMENTS`, terlalu besar 413 `PAYLOAD_TOO_LARGE`. DOCX tidak diterima pada v1. Kunci penyimpanan `usulan/dokumen/{uuid}` pada disk privat; nama berkas asli dan identitas pengusul tidak masuk ke kunci atau URL. Dokumen tidak menempel pada agenda.

Perbaikan yang menambah berkas memakai `POST` dengan `_method=PATCH` karena PHP tidak mengisi unggahan pada metode PATCH. Tanpa berkas baru, klien mengirim JSON PATCH.

Notifikasi outbox: `usulan.diajukan` dan `usulan.diperbaiki` ke pengurus; `usulan.status_berubah` ke pengusul (persetujuan bertuliskan "disetujui dan masuk agenda"); `agenda.dibuat` ke semua warga aktif saat disetujui. Inbox tetap disimpan bila push gagal.

## Agenda, pengumuman, notifikasi

GET /agendas, /agendas/{id}, /agendas/{id}/calendar (link/ICS); GET /announcements dan detail; GET /notifications; PATCH /notifications/{id}/read; POST /notifications/read-all; PUT/DELETE /devices/{device_identifier}; PATCH /notification-preferences.

Admin: POST /admin/agendas, PUT /admin/agendas/{id}, POST /admin/agendas/{id}/archive; sama untuk /admin/announcements.

M10 (implementasi 17 Oktober 2026):

- Waktu agenda wajib ISO 8601 dengan zona eksplisit (`Z` atau `+07:00`); tanpa zona 422. Mulai harus di masa depan saat dibuat atau saat waktunya dipindah; selesai harus setelah mulai. Disimpan UTC, respons selalu UTC `...Z`, aplikasi menampilkan WIB.
- Agenda baru → `agenda.dibuat`; waktu/lokasi berubah → `agenda.diubah` ("Jadwal agenda berubah") dan pengingat H-1 dijadwalkan ulang; ubah deskripsi saja tanpa notifikasi. Agenda/pengumuman terarsip 404 (tautan notifikasi basi aman).
- `PUT /devices/{device_identifier}` body `{fcm_token, platform: android}` → 200 `{device_identifier, platform, last_seen_at}`; token tidak pernah dikembalikan. Hanya sesi bearer aplikasi (`MOBILE_SESSION_REQUIRED` 403 untuk sesi cookie), akun aktif atau menunggu, 30/menit. Baris terikat token Sanctum: logout/revoke menghapusnya. Token sama di HP lain dipindah. `DELETE` idempotent 204.
- Push FCM dikirim setelah inbox commit; data push hanya `notifikasi_id`, `jenis`, `ref_type`, `ref_id`. Preferensi mematikan push per jenis (pengumuman, agenda, pengaduan, aspirasi, iuran); inbox tetap. Status usulan dan sistem selalu di-push.
- `rt05:siaran-sistem {kebijakan|pembaruan_aplikasi} --judul --isi` (operator) → notifikasi `sistem` ke akun aktif.

## Iuran dan kas

| Endpoint | Perilaku |
| --- | --- |
| GET /dues/my | Tagihan/histori rumah akun |
| GET /dues/transparency | Kode rumah, period, amount/status; **khusus pengurus** (ADR35, warga 403) |
| GET/POST /dues/confirmations, GET /dues/confirmations/{id}/photo | Bukti transfer milik warga (ADR35); foto hanya pemilik/pengurus |
| GET /admin/dues-confirmations, POST /admin/dues-confirmations/{id}/process | Pengurus memeriksa bukti: selesai/ditolak (catatan wajib saat tolak) |
| GET /settings/contacts, PUT /admin/settings/contacts | Nomor WhatsApp bendahara (format wa.me) |
| POST /auth/privacy-consent | Setujui Kebijakan Privasi versi terbaru |
| GET /admin/cash/summary | Khusus pengurus (ADR26): saldo, pemasukan/pengeluaran bulan ini, 30 mutasi terakhir. Warga 403 |
| GET/POST /admin/dues-rates | Tarif efektif; alasan wajib. Periode yang sudah punya tagihan 422 `RATE_PERIOD_HAS_CHARGES`; periode yang sudah punya tarif 409 `RATE_PERIOD_EXISTS` (termasuk simpan bersamaan) |
| POST /admin/dues/generate | Generate/catch-up periode idempotent |
| GET /admin/dues-charges | Filter house/period/status |
| GET /admin/dues-recap?periode=YYYY-MM | M11: rekap bulanan pengurus (default bulan berjalan WIB): lunas/belum (rumah + nominal), tunggakan bulan sebelumnya, per kode rumah dengan tanggal bayar dan jumlah bulan tunggakan; tanpa nama/kontak |
| POST /admin/dues-payments | Pencatatan offline sinkron |
| GET /admin/dues-payments/{id} | Detail allocations dan audit yang diizinkan |
| POST /admin/dues-payments/{id}/reverse | Reason; buka charge; reversal ledger. Pembatalan bersamaan: tepat satu sukses, lainnya 409 `PAYMENT_ALREADY_REVERSED` |
| POST /admin/dues-payments/{id}/correct | Reverse+replacement atomik |
| GET/POST /admin/cash-transactions | Manual nondues income/expense/opening. Baris memuat `dapat_dibalik`. Hasil negatif → 422 `NEGATIVE_BALANCE_CONFIRMATION_REQUIRED` sampai dikirim ulang dengan `konfirmasi_saldo_negatif: true` (ADR27) |
| POST /admin/cash-transactions/{id}/reverse | Satu reversal dengan alasan |

Mutation finance wajib Idempotency-Key. Key UUID unik per niat transaksi. Key sama/payload sama replay respons asal; key sama/payload lain 409. Retry setelah timeout memakai key lama, bukan membuat key baru.

```json
{
  "house_id": "uuid",
  "periods": ["2026-10", "2026-11"],
  "amount_rupiah": 150000,
  "paid_on": "2026-10-10",
  "note": "Pembayaran diterima offline"
}
```

Server menentukan total dari charge snapshot; nominal contoh hanya benar jika kedua periode bertarif Rp75.000. Tidak menerima client-paid-status atau client-balance.

## Konten

M13 (ADR28). Publik tanpa akun, hanya snapshot terbit: `GET /public/articles`, `/public/articles/{slug}`, `/public/albums`, `/public/albums/{slug}`, `/public/facilities`, `/public/facilities/{slug}`, `/public/site-profile`, `/public/media/{id}` (foto unggahan hanya bila dirujuk konten terbit). Slug lama → 301 `Location` + `data.redirect_slug`. Draf/arsip 404. `Cache-Control: public, max-age=60`, ETag.

Pengurus: `GET/POST /admin/{articles|albums|facilities}`, `GET/PUT /admin/{type}/{id}` (`{slug, draf, versi}`), `POST /admin/{type}/{id}/publish` dan `/archive` (`{versi}`), `GET/PUT /admin/site-profile` (PUT = simpan + terbit, versi wajib), `POST /admin/content-media` (multipart `foto`), `GET /admin/content-media/{id}/file` (pratinjau; foto statis website → 302 ke `/images/…`, M14). Kode: VERSION_CONFLICT, SLUG_TAKEN, MEDIA_NOT_READY, CONTENT_ARCHIVED, UNSUPPORTED_MEDIA_TYPE (415). Payload draf per jenis divalidasi server; respons admin memuat `ada_perubahan_belum_terbit`.

Impor baseline: `php artisan rt05:konten-impor` (idempotent) setelah migrasi M13 di setiap environment.

M14 (ADR30): CMS web memakai endpoint pengurus yang sama lewat sesi cookie `web-login` + `X-XSRF-TOKEN`, bukan bearer. Website membaca `/public/articles|albums` dari server (env `RT05_CONTENT_API`) dengan cache fresh 60 dtk dan last-good.

## Media

POST /media dengan multipart file/purpose/parent_id opsional, auth wajib. JPG/PNG/WebP, ≤12 MB/file, ≤50 megapiksel; magic bytes diverifikasi. Return 202 asset ID/state. GET /media/{id}/status. GET /media/{id}/download dengan auth/policy. DELETE /media/{id} mengarsipkan asset yang boleh dilepas.

Jangan menerima SVG/HTML upload warga, remote URL fetch arbitrary, atau path disk dari client. Public URL hanya untuk published assets; signed private URL jika dipakai berumur pendek dan tetap tidak dibagikan di feed publik.

## Operasi

GET /admin/dashboard; GET /admin/audit-logs; POST /admin/exports; GET /admin/exports/{id}; GET /admin/exports/{id}/download; GET /app-version public dengan minimum_supported_version/download URL yang benar.

Liveness di /health/live tidak memanggil Neon. Readiness /health/ready memeriksa dependency dengan timeout dan data aman. Status detail worker/queue/outbox hanya internal/admin operasi.

## OpenAPI dan contract tests

M02 menghasilkan OpenAPI 3.1 dengan schemas, security schemes, examples, enums dan endpoint foundation. Endpoint milestone mendatang boleh ditandai planned, tidak didaftarkan seolah ready. CI memvalidasi spec serta respons nyata milestone aktif.

Semua endpoint yang ditambahkan/diganti harus mempunyai policy test, validasi, error shape, pagination, dan contoh. Mobile tidak boleh menebak field dari screenshot.

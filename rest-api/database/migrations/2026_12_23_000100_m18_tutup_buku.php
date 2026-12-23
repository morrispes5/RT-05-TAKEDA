<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * ADR64: tutup buku tahunan. Satu catatan aktif per tahun: saldo buku dibanding uang nyata (tunai + rekening).
 *
 * Selama aktif, database menolak kas, pembayaran, pembatalan pembayaran, dan pemakaian titipan bertanggal tahun itu atau
 * sebelumnya, dari jalur mana pun (web, mobile, SQL). Tunggakan tahun itu tetap bisa dibayar tahun berikutnya karena uangnya
 * masuk kas tahun berikutnya. Membuka lagi = membatalkan catatan dengan alasan; riwayatnya tidak hilang.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TABLE tutup_buku (
                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                tahun smallint NOT NULL CHECK(tahun BETWEEN 2020 AND 2100),
                saldo_buku bigint NOT NULL,
                uang_tunai bigint NOT NULL CHECK(uang_tunai>=0),
                uang_rekening bigint NOT NULL CHECK(uang_rekening>=0),
                catatan text CHECK(catatan IS NULL OR length(trim(catatan)) BETWEEN 5 AND 300),
                ditutup_oleh_id uuid NOT NULL REFERENCES akun(id), created_at timestamptz NOT NULL DEFAULT now(),
                dibatalkan_at timestamptz, dibatalkan_oleh_id uuid REFERENCES akun(id), alasan_pembatalan text,
                CONSTRAINT tutup_buku_selisih_dijelaskan CHECK (uang_tunai+uang_rekening=saldo_buku OR catatan IS NOT NULL),
                CONSTRAINT tutup_buku_pembatalan_lengkap CHECK (
                    (dibatalkan_at IS NULL AND dibatalkan_oleh_id IS NULL AND alasan_pembatalan IS NULL) OR
                    (dibatalkan_at IS NOT NULL AND dibatalkan_oleh_id IS NOT NULL AND length(trim(alasan_pembatalan)) BETWEEN 5 AND 300))
            );
            CREATE UNIQUE INDEX tutup_buku_aktif ON tutup_buku(tahun) WHERE dibatalkan_at IS NULL;
            CREATE TRIGGER tutup_buku_immutable BEFORE UPDATE OR DELETE ON tutup_buku
                FOR EACH ROW EXECUTE FUNCTION rt05_batal_saja();
            CREATE TRIGGER tutup_buku_lock BEFORE INSERT OR UPDATE OR DELETE ON tutup_buku
                FOR EACH STATEMENT EXECUTE FUNCTION rt05_keuangan_lock();

            -- RT001 dipetakan API menjadi 409 BOOK_YEAR_CLOSED. TG_ARGV[0] = kolom tanggal pada tabel itu.
            CREATE OR REPLACE FUNCTION rt05_tahun_ditutup() RETURNS trigger LANGUAGE plpgsql AS $fn$
            BEGIN
                IF EXISTS(SELECT 1 FROM tutup_buku WHERE dibatalkan_at IS NULL
                    AND tahun >= extract(year FROM (to_jsonb(NEW)->>TG_ARGV[0])::date)) THEN
                    RAISE EXCEPTION 'Buku tahun ini sudah ditutup' USING ERRCODE='RT001';
                END IF;
                RETURN NEW;
            END $fn$;
            CREATE TRIGGER transaksi_kas_tahun_ditutup BEFORE INSERT ON transaksi_kas
                FOR EACH ROW EXECUTE FUNCTION rt05_tahun_ditutup('tanggal');
            CREATE TRIGGER pembayaran_iuran_tahun_ditutup BEFORE INSERT OR UPDATE ON pembayaran_iuran
                FOR EACH ROW EXECUTE FUNCTION rt05_tahun_ditutup('tanggal_bayar');
            CREATE TRIGGER penggunaan_titipan_tahun_ditutup BEFORE INSERT OR UPDATE ON penggunaan_titipan
                FOR EACH ROW EXECUTE FUNCTION rt05_tahun_ditutup('tanggal');
            SQL);
    }

    public function down(): void
    {
        throw new RuntimeException('Ledger keuangan tidak dihapus lewat rollback. Gunakan perbaikan maju atau runbook restore terverifikasi.');
    }
};

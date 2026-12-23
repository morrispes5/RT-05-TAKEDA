<?php

namespace App\Domain\Finance;

use App\Exceptions\DomainConflict;
use App\Http\Responses\Present;
use App\Models\Akun;
use App\Support\Audit;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** ADR64: tutup buku tahunan. Penguncian tahunnya sendiri ditegakkan trigger database (rt05_tahun_ditutup). */
final class YearClosing
{
    public static function active(int $year): ?array
    {
        $row = DB::table('tutup_buku as t')->join('akun as a', 'a.id', '=', 't.ditutup_oleh_id')->where('t.tahun', $year)->whereNull('t.dibatalkan_at')->first(['t.*', 'a.nama']);

        return $row ? ['id' => $row->id, 'tahun' => (int) $row->tahun, 'saldo_buku' => (int) $row->saldo_buku, 'uang_tunai' => (int) $row->uang_tunai,
            'uang_rekening' => (int) $row->uang_rekening, 'selisih' => (int) $row->uang_tunai + (int) $row->uang_rekening - (int) $row->saldo_buku, 'catatan' => $row->catatan,
            'ditutup_at' => Present::ts(Carbon::parse($row->created_at)), 'ditutup_oleh' => $row->nama] : null;
    }

    /** $expected = saldo buku yang dilihat pengurus; bila sudah berubah, angka yang dicocokkan juga basi. */
    public static function close(Akun $actor, int $year, int $expected, int $cash, int $bank, ?string $note): array
    {
        return DB::transaction(function () use ($actor, $year, $expected, $cash, $bank, $note) {
            FlexibleDues::lock();
            if ($year >= (int) now('Asia/Jakarta')->format('Y')) {
                throw new DomainConflict('YEAR_NOT_OVER', "Buku $year bisa ditutup mulai 1 Januari ".($year + 1).'.', 422);
            }
            if (self::active($year)) {
                throw new DomainConflict('BOOK_YEAR_CLOSED', "Buku $year sudah ditutup.");
            }
            $balance = (int) DB::table('transaksi_kas')->where('tanggal', '<', sprintf('%04d-01-01', $year + 1))->sum('nominal');
            if ($balance !== $expected) {
                throw new DomainConflict('FINANCE_PREVIEW_STALE', 'Saldo buku berubah. Muat ulang lalu cocokkan lagi.');
            }
            if ($cash + $bank !== $balance && mb_strlen(trim($note ?? '')) < 5) {
                throw new DomainConflict('CLOSING_NOTE_REQUIRED', 'Tulis catatan untuk selisihnya.', 422);
            }
            $id = (string) Str::uuid();
            DB::table('tutup_buku')->insert(['id' => $id, 'tahun' => $year, 'saldo_buku' => $balance, 'uang_tunai' => $cash, 'uang_rekening' => $bank,
                'catatan' => $note, 'ditutup_oleh_id' => $actor->id]);
            Audit::record($actor, 'tutup_buku.ditutup', 'tutup_buku', $id, ['tahun' => $year, 'saldo_buku' => $balance, 'selisih' => $cash + $bank - $balance]);

            return self::active($year);
        });
    }

    public static function reopen(Akun $actor, string $id, string $reason): int
    {
        return DB::transaction(function () use ($actor, $id, $reason) {
            FlexibleDues::lock();
            $row = DB::table('tutup_buku')->where('id', $id)->whereNull('dibatalkan_at')->first();
            if (! $row) {
                throw new DomainConflict('CLOSING_NOT_FOUND', 'Tutup buku tidak ditemukan atau sudah dibuka.', 404);
            }
            DB::table('tutup_buku')->where('id', $id)->update(['dibatalkan_at' => now(), 'dibatalkan_oleh_id' => $actor->id, 'alasan_pembatalan' => $reason]);
            Audit::record($actor, 'tutup_buku.dibuka', 'tutup_buku', $id, ['tahun' => (int) $row->tahun, 'alasan' => $reason]);

            return (int) $row->tahun;
        });
    }
}

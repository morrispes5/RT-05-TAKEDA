<?php

namespace App\Domain\Finance;

use App\Exceptions\DomainConflict;
use App\Models\Akun;
use App\Models\Rumah;
use App\Support\Audit;
use App\Support\Outbox;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * ADR64: penerimaan banyak rumah dalam satu simpan. Hasil per rumah sama dengan FlexibleDues::record (bukti, alokasi, kas,
 * riwayat, audit, outbox); bedanya semua baris satu tabel ditulis satu INSERT. Satu rumah gagal → semuanya batal.
 */
final class DuesBatch
{
    /**
     * @param  list<array{rumah_id:string, periode:list<string>, nominal:int, sisa:int, lebih?:?string}>  $items  sisa = yang dilihat pengurus
     * @return list<array{id:string, rumah_id:string, nomor_bukti:string}>
     */
    public static function record(Akun $actor, array $items, string $date, string $method): array
    {
        return DB::transaction(function () use ($actor, $items, $date, $method) {
            FlexibleDues::lock();
            $ids = array_column($items, 'rumah_id');
            $codes = Rumah::whereIn('id', $ids)->pluck('kode_rumah', 'id');
            $charges = DB::table('rt05_tagihan_saldo')->whereIn('rumah_id', $ids)->orderBy('periode')->get()->groupBy('rumah_id');
            $month = now('Asia/Jakarta')->format('Y-m');
            $rows = ['pembayaran_iuran' => [], 'alokasi_pembayaran' => [], 'mutasi_titipan' => [], 'transaksi_kas' => [], 'riwayat_transaksi_kas' => []];
            $touched = $result = $audits = $events = [];
            $numbers = array_column(DB::select("SELECT nextval('pembayaran_nomor_seq') AS n FROM generate_series(1, ?)", [count($items)]), 'n');

            foreach ($items as $i => $item) {
                $house = $item['rumah_id'];
                $code = $codes[$house] ?? throw new DomainConflict('HOUSE_NOT_FOUND', 'Rumah tidak ditemukan.', 404);
                [$chosen, $others] = ($charges[$house] ?? collect())->partition(fn ($t) => in_array(substr($t->periode, 0, 7), $item['periode'], true));
                if ($chosen->count() !== count($item['periode'])) {
                    throw new DomainConflict('CHARGE_NOT_FOUND', "$code: bulan itu belum punya tagihan.", 422);
                }
                $due = (int) $chosen->sum('sisa');
                if ($due !== $item['sisa']) {
                    throw new DomainConflict('FINANCE_PREVIEW_STALE', "$code sudah berubah. Muat ulang lalu periksa lagi.");
                }
                $amount = $item['nominal'];
                $extra = max(0, $amount - $due);
                $excess = $item['lebih'] ?? null;
                // ADR63: uang lebih tidak boleh diam-diam jadi sumbangan selama rumah itu masih menunggak bulan lain.
                if ($extra > 0 && $excess === null && $others->contains(fn ($t) => (int) $t->sisa > 0 && substr($t->periode, 0, 7) <= $month)) {
                    throw new DomainConflict('EXCESS_CHOICE_REQUIRED', "$code masih punya tunggakan. Pilih untuk apa uang lebihnya.", 422);
                }
                $payment = (string) Str::uuid();
                $cash = (string) Str::uuid();
                $number = sprintf('IUR-%s-%06d', now('Asia/Jakarta')->format('Y'), $numbers[$i]);
                $rows['pembayaran_iuran'][] = ['id' => $payment, 'rumah_id' => $house, 'diterima_oleh_id' => $actor->id, 'nomor_bukti' => $number,
                    'tanggal_bayar' => $date, 'total_bayar' => $amount, 'status' => 'tercatat', 'nominal_sumbangan' => $excess === 'titipan' ? 0 : $extra,
                    'nominal_titipan' => $excess === 'titipan' ? $extra : 0, 'versi_keuangan' => 2, 'metode' => $method];
                $left = $amount;
                foreach ($chosen as $charge) {
                    if (($allocated = min($left, (int) $charge->sisa)) > 0) {
                        $rows['alokasi_pembayaran'][] = ['id' => (string) Str::uuid(), 'tagihan_id' => $charge->id, 'pembayaran_id' => $payment, 'nominal_alokasi' => $allocated];
                        $touched[] = $charge->id;
                        $left -= $allocated;
                    }
                }
                if ($extra > 0 && $excess === 'titipan') {
                    $lot = (string) Str::uuid();
                    $rows['mutasi_titipan'][] = ['id' => $lot, 'lot_id' => $lot, 'rumah_id' => $house, 'pembayaran_id' => $payment, 'jenis' => 'masuk',
                        'nominal' => $extra, 'arah' => 1, 'dicatat_oleh_id' => $actor->id];
                }
                $rows['transaksi_kas'][] = ['id' => $cash, 'jenis' => 'pemasukan', 'sumber' => 'iuran', 'kategori' => 'Penerimaan iuran', 'nominal' => $amount,
                    'tanggal' => $date, 'keterangan' => 'Penerimaan '.$number, 'pembayaran_id' => $payment, 'dicatat_oleh_id' => $actor->id];
                $rows['riwayat_transaksi_kas'][] = ['id' => (string) Str::uuid(), 'transaksi_kas_id' => $cash, 'diubah_oleh_id' => $actor->id, 'aksi' => 'dicatat',
                    'sesudah' => json_encode(['nominal' => $amount]), 'alasan' => 'Penerimaan offline M18'];
                $audits[$payment] = ['total' => $amount];
                $events[$payment] = ['rumah_id' => $house, 'periode' => $item['periode']];
                $result[] = ['id' => $payment, 'rumah_id' => $house, 'nomor_bukti' => $number];
            }

            foreach (array_filter($rows) as $table => $values) {
                DB::table($table)->insert($values);
            }
            self::sync($touched);
            Audit::recordMany($actor, 'pembayaran_iuran.dicatat', 'pembayaran_iuran', $audits);
            Outbox::recordMany('iuran.pembayaran_dicatat', 'pembayaran_iuran', $events);

            return $result;
        });
    }

    /** Membatalkan beberapa bukti sekaligus (Urungkan). Bukti bertitipan atau berkeringanan memakai jalur satuan yang lengkap. */
    public static function reverse(Akun $actor, array $ids, string $reason): int
    {
        return DB::transaction(function () use ($actor, $ids, $reason) {
            FlexibleDues::lock();
            $payments = DB::table('pembayaran_iuran')->whereIn('id', $ids)->where('status', 'tercatat')->get()->keyBy('id');
            if ($payments->count() !== count($ids)) {
                throw new DomainConflict('PAYMENT_NOT_REVERSIBLE', 'Pembayaran tidak ditemukan atau sudah dibatalkan.');
            }
            $special = DB::table('keringanan_iuran')->whereIn('pembayaran_id', $ids)->whereNull('dibatalkan_at')->pluck('pembayaran_id')
                ->merge($payments->where('nominal_titipan', '>', 0)->pluck('id'))->unique();
            foreach ($special as $id) {
                FlexibleDues::reverse($actor, $id, $reason);
            }
            $plain = $payments->except($special->all());
            if ($plain->isEmpty()) {
                return count($ids);
            }

            $plainIds = $plain->keys()->all();
            $active = DB::table('alokasi_pembayaran')->whereIn('pembayaran_id', $plainIds)->whereNull('dibatalkan_at');
            $charges = (clone $active)->pluck('tagihan_id')->all();
            $active->update(['dibatalkan_at' => now()]);
            $reversals = $history = [];
            foreach (DB::table('transaksi_kas')->whereIn('pembayaran_id', $plainIds)->get() as $cash) {
                $id = (string) Str::uuid();
                $reversals[] = ['id' => $id, 'jenis' => 'pembalikan', 'sumber' => 'iuran', 'kategori' => $cash->kategori, 'nominal' => -$cash->nominal,
                    'tanggal' => now('Asia/Jakarta')->toDateString(), 'keterangan' => 'Pembalikan '.$plain[$cash->pembayaran_id]->nomor_bukti.': '.$reason,
                    'membalik_id' => $cash->id, 'dicatat_oleh_id' => $actor->id];
                $history[] = ['id' => (string) Str::uuid(), 'transaksi_kas_id' => $id, 'diubah_oleh_id' => $actor->id, 'aksi' => 'dibalik',
                    'sebelum' => json_encode(['transaksi_kas_id' => $cash->id, 'nominal' => (int) $cash->nominal]),
                    'sesudah' => json_encode(['nominal' => -$cash->nominal]), 'alasan' => $reason];
            }
            DB::table('transaksi_kas')->insert($reversals);
            DB::table('riwayat_transaksi_kas')->insert($history);
            DB::table('pembayaran_iuran')->whereIn('id', $plainIds)->update(['status' => 'dibatalkan', 'dibatalkan_oleh_id' => $actor->id,
                'dibatalkan_at' => now(), 'alasan_pembatalan' => $reason]);
            self::sync($charges);
            Audit::recordMany($actor, 'pembayaran_iuran.dibalik', 'pembayaran_iuran', array_fill_keys($plainIds, ['alasan' => $reason]));
            Outbox::recordMany('iuran.pembayaran_dibalik', 'pembayaran_iuran', $plain->map(fn ($p) => ['rumah_id' => $p->rumah_id])->all());

            return count($ids);
        });
    }

    /** Sama dengan FlexibleDues::sync (lunas ⇔ sisa 0), satu UPDATE untuk semua tagihan. */
    private static function sync(array $ids): void
    {
        if ($ids !== []) {
            DB::update("UPDATE tagihan_iuran t SET status = CASE WHEN s.sisa = 0 THEN 'lunas' ELSE 'belum_bayar' END FROM rt05_tagihan_saldo s
                WHERE s.id = t.id AND t.id IN (".implode(',', array_fill(0, count($ids), '?')).')', $ids);
        }
    }
}

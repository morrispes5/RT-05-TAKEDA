<?php

namespace App\Domain\Finance;

use App\Models\TarifIuran;
use Illuminate\Support\Facades\DB;

/**
 * ADR64: buku iuran satu tahun untuk tab Iuran pengurus di web. Semua rumah × 12 bulan dalam sedikit query, karena hosting
 * mencapai database lewat jembatan. Hanya membaca; angka pelunasan memakai sumber yang sama dengan laporan (FinanceReports).
 */
final class DuesBook
{
    public static function year(int $year): array
    {
        return DB::transaction(function () use ($year) {
            FlexibleDues::readLock();
            $today = now('Asia/Jakarta')->toDateString();
            $month = substr($today, 0, 7).'-01';
            $start = sprintf('%04d-01-01', $year);
            $end = sprintf('%04d-01-01', $year + 1);

            $charges = DB::table('rt05_tagihan_saldo')->where(fn ($q) => $q->where('periode', '>=', $start)->where('periode', '<', $end))
                ->orWhere(fn ($q) => $q->where('sisa', '>', 0)->where('periode', '<=', $month))->orderBy('periode')->get()->groupBy('rumah_id');
            $payments = self::payments($start, $end);
            $slots = self::slots($payments, $year);
            $deposits = DB::table('rt05_titipan_saldo')->where('saldo', '>', 0)->selectRaw('rumah_id, sum(saldo) AS saldo')->groupBy('rumah_id')->pluck('saldo', 'rumah_id');
            $common = Dues::rateFor(Dues::period(substr($month, 0, 7)))->nominal;
            $next = TarifIuran::whereNull('dibatalkan_at')->where('mulai_periode', '>', $month)->orderBy('mulai_periode')->first();
            $rates = DB::table('tarif_rumah')->whereNull('dibatalkan_at')->orderBy('mulai_periode')->get(['rumah_id', 'mode', 'nominal', 'mulai_periode'])->groupBy('rumah_id');

            $houses = self::houses()->filter(fn ($r) => $r->archived_at === null || ($charges[$r->id] ?? collect())->contains(fn ($t) => $t->periode >= $start && $t->periode < $end))
                ->map(function ($r) use ($charges, $slots, $deposits, $common, $rates, $month, $start, $end) {
                    $own = $charges[$r->id] ?? collect();
                    $versions = $rates[$r->id] ?? collect();
                    $active = $versions->where('mulai_periode', '<=', $month)->last();
                    $later = $versions->where('mulai_periode', '>', $month)->first();
                    $special = $active?->mode === 'khusus';
                    $months = array_fill(0, 12, null);
                    foreach ($own as $t) {
                        if ($t->periode >= $start && $t->periode < $end) {
                            $m = (int) substr($t->periode, 5, 2) - 1;
                            $months[$m] = self::cell($t, $slots[$r->id][$m] ?? []);
                        }
                    }

                    return ['id' => $r->id, 'kode' => $r->kode_rumah, 'blok' => $r->blok, 'nomor' => $r->nomor, 'jalan' => $r->jalan, 'versi' => (int) $r->versi,
                        'kepala' => $r->kepala, 'avatar' => $r->avatar, 'tagihan_aktif' => (bool) $r->tagihan_aktif, 'arsip' => $r->archived_at !== null,
                        'wajib' => $special ? (int) $active->nominal : $common, 'khusus' => $special,
                        'berikutnya' => $later ? ['nominal' => $later->nominal === null ? null : (int) $later->nominal, 'mulai_periode' => substr($later->mulai_periode, 0, 7)] : null,
                        'titipan' => (int) ($deposits[$r->id] ?? 0), 'bulan' => $months,
                        'tunggakan' => $own->filter(fn ($t) => (int) $t->sisa > 0 && $t->periode <= $month)
                            ->map(fn ($t) => ['periode' => substr($t->periode, 0, 7), 'sisa' => (int) $t->sisa])->values()->all()];
                })->sortBy('kode', SORT_NATURAL)->values()->all();

            return ['tahun' => $year, 'bulan_berjalan' => substr($month, 0, 7), 'hari_ini' => $today,
                'tahun_awal' => (int) substr((string) (DB::table('tagihan_iuran')->min('periode') ?? $month), 0, 4),
                'tarif_umum' => $common, 'tarif_umum_berikutnya' => $next ? ['nominal' => $next->nominal, 'mulai_periode' => $next->mulai_periode->format('Y-m')] : null,
                'rumah' => $houses, 'pembayaran' => $payments->map(fn ($p) => self::payment($p))->values()->all(),
                'kas' => self::cash($start, $end), 'tutup_buku' => YearClosing::active($year), 'bisa_ditutup' => $year < (int) substr($today, 0, 4)];
        });
    }

    /** Rumah beserta kepala keluarga penghuni aktif (kosong bila warga belum terdaftar). */
    private static function houses()
    {
        return DB::table('rumah as r')->leftJoin('penghunian as p', fn ($j) => $j->on('p.rumah_id', '=', 'r.id')->whereNull('p.selesai_tanggal'))
            ->leftJoin('keluarga as k', 'k.id', '=', 'p.keluarga_id')
            ->get(['r.id', 'r.kode_rumah', 'r.blok', 'r.nomor', 'r.jalan', 'r.versi', 'r.tagihan_aktif', 'r.archived_at', 'k.avatar',
                DB::raw('(SELECT w.nama FROM keanggotaan_keluarga a JOIN warga w ON w.id=a.warga_id WHERE a.keluarga_id=k.id AND a.selesai_at IS NULL AND w.is_kepala LIMIT 1) AS kepala')]);
    }

    /** Pembayaran tercatat yang uangnya masuk tahun ini atau melunasi bulan tahun ini. */
    private static function payments(string $start, string $end)
    {
        $rows = DB::table('pembayaran_iuran as p')->where('p.status', 'tercatat')
            ->leftJoin('alokasi_pembayaran as a', fn ($j) => $j->on('a.pembayaran_id', '=', 'p.id')->whereNull('a.dibatalkan_at'))
            ->leftJoin('tagihan_iuran as t', 't.id', '=', 'a.tagihan_id')
            ->groupBy('p.id')->orderBy('p.tanggal_bayar')->orderBy('p.nomor_bukti')
            ->havingRaw('(p.tanggal_bayar >= ? AND p.tanggal_bayar < ?) OR bool_or(t.periode >= ? AND t.periode < ?)', [$start, $end, $start, $end])
            ->get(['p.*', DB::raw("coalesce(json_agg(to_char(t.periode,'YYYY-MM') ORDER BY t.periode) FILTER (WHERE t.id IS NOT NULL), '[]') AS daftar_periode")]);

        return $rows->each(fn ($p) => $p->periode = json_decode($p->daftar_periode, true));
    }

    private static function payment(object $p): array
    {
        return ['id' => $p->id, 'rumah_id' => $p->rumah_id, 'nomor_bukti' => $p->nomor_bukti, 'tanggal_bayar' => $p->tanggal_bayar, 'total_bayar' => (int) $p->total_bayar,
            'metode' => $p->metode, 'nominal_sumbangan' => (int) $p->nominal_sumbangan, 'nominal_titipan' => (int) $p->nominal_titipan, 'periode' => $p->periode];
    }

    /**
     * Pembayaran per rumah per bulan. Sumbangan menempel pada bulan terakhir yang dilunasi pembayaran itu; sumbangan tanpa
     * bulan (rumah sudah lunas) ditaruh di bulan uangnya diterima.
     */
    private static function slots($payments, int $year): array
    {
        $slots = [];
        foreach ($payments as $p) {
            $periods = $p->periode ?: [substr($p->tanggal_bayar, 0, 7)];
            foreach ($periods as $i => $period) {
                if ((int) substr($period, 0, 4) === $year) {
                    $slots[$p->rumah_id][(int) substr($period, 5, 2) - 1][] = ['id' => $p->id, 'metode' => $p->metode,
                        'sumbangan' => $i === array_key_last($periods) ? (int) $p->nominal_sumbangan : 0];
                }
            }
        }

        return $slots;
    }

    private static function cell(object $t, array $payments): array
    {
        return ['wajib' => (int) $t->nominal_efektif, 'terbayar' => FinanceReports::paid($t), 'sumbangan' => array_sum(array_column($payments, 'sumbangan')),
            'keringanan' => (int) $t->keringanan, 'sisa' => (int) $t->sisa, 'buku_lama' => (int) $t->terbayar_buku_lama > 0 && $payments === [],
            'metode' => end($payments)['metode'] ?? $t->buku_lama_metode, 'pembayaran' => array_column($payments, 'id')];
    }

    private static function cash(string $start, string $end): array
    {
        $opening = (int) DB::table('transaksi_kas')->where('tanggal', '<', $start)->sum('nominal');
        $entries = DB::table('transaksi_kas')->where('tanggal', '>=', $start)->where('tanggal', '<', $end)->selectRaw('jenis, sum(nominal) AS nominal')
            ->groupBy('jenis')->get()->map(fn ($k) => ['jenis' => $k->jenis, 'nominal' => (int) $k->nominal])->all();
        $summary = CashSummary::fromEntries(substr($start, 0, 7), $opening, $entries);
        unset($summary['periode']);

        return ['ada_modal_awal' => $summary['modal_awal'] !== 0 || DB::table('transaksi_kas')->where('jenis', 'saldo_awal')->exists()] + $summary;
    }
}

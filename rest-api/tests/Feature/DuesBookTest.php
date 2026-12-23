<?php

namespace Tests\Feature;

use App\Domain\Finance\Dues;
use App\Domain\Finance\DuesBatch;
use App\Domain\Finance\FlexibleDues;
use App\Domain\Finance\Reconciliation;
use App\Models\Akun;
use App\Models\Rumah;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Support\Fixtures;
use Tests\Support\OpenApi;
use Tests\TestCase;

/** ADR64: buku iuran setahun, catat banyak rumah sekaligus, urungkan, dan tutup buku. */
class DuesBookTest extends TestCase
{
    use DatabaseTransactions, Fixtures;

    private Akun $admin;

    /** @return list<string> id rumah; tagihan November dan Desember 2026 sudah terbit */
    private function rumahContoh(int $count = 3): array
    {
        config(['finance.v2' => true]);
        $this->travelTo(now()->setDate(2026, 11, 5)->setTime(5, 0));
        $houses = [];
        for ($i = 1; $i <= $count; $i++) {
            $houses[] = $this->warga((string) $i)->rumah()->id;
        }
        $this->travelTo(now()->setDate(2026, 12, 23));
        Dues::catchUp();
        $this->as($this->admin = $this->pengurus());

        return $houses;
    }

    private function item(string $house, int $amount, array $periods = ['2026-12'], int $due = 75000, ?string $excess = null): array
    {
        return ['rumah_id' => $house, 'periode' => $periods, 'nominal' => $amount, 'sisa' => $due, 'lebih' => $excess];
    }

    private function simpan(array $items, array $extra = [], ?string $key = null): TestResponse
    {
        return $this->postJson('/api/v1/admin/dues-payments/batch', $extra + ['versi_keuangan' => 2, 'tanggal_bayar' => '2026-12-23', 'metode' => 'tunai', 'pembayaran' => $items],
            ['Idempotency-Key' => $key ?? (string) Str::uuid()]);
    }

    private function mutasi(string $path, array $data): TestResponse
    {
        return $this->postJson('/api/v1/admin/'.$path, $data + ['versi_keuangan' => 2], ['Idempotency-Key' => (string) Str::uuid()]);
    }

    private function buku(int $year = 2026): array
    {
        $response = $this->getJson('/api/v1/admin/dues-book?tahun='.$year)->assertOk();
        $this->assertSame([], OpenApi::errors($response->json(), 'DuesBookEnvelope'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        return $response->json('data');
    }

    private function rumah(array $book, string $id): array
    {
        return collect($book['rumah'])->firstWhere('id', $id);
    }

    public function test_year_book_shows_every_house_with_its_months_and_arrears(): void
    {
        [$a, $b] = $this->rumahContoh();
        $this->mutasi("houses/$b/dues-rates", ['mulai_periode' => '2027-01', 'nominal' => 85000, 'alasan' => 'Iuran wajib Rp85.000'])->assertCreated();
        $book = $this->buku();

        $this->assertCount(3, $book['rumah']);
        $first = $this->rumah($book, $a);
        $this->assertSame(['Z-1', 'Z', '1', 'Uji Kepala 1', 75000, false], [$first['kode'], $first['blok'], $first['nomor'], $first['kepala'], $first['wajib'], $first['khusus']]);
        $this->assertNull($first['bulan'][9]);
        $this->assertSame(['wajib' => 75000, 'terbayar' => 0, 'sumbangan' => 0, 'keringanan' => 0, 'sisa' => 75000, 'buku_lama' => false, 'metode' => null, 'pembayaran' => []], $first['bulan'][11]);
        $this->assertSame([['periode' => '2026-11', 'sisa' => 75000], ['periode' => '2026-12', 'sisa' => 75000]], $first['tunggakan']);
        $this->assertSame(['nominal' => 85000, 'mulai_periode' => '2027-01'], $this->rumah($book, $b)['berikutnya']);
        $this->assertSame(['2026-12', '2026-12-23', 2026, false, null], [$book['bulan_berjalan'], $book['hari_ini'], $book['tahun_awal'], $book['bisa_ditutup'], $book['tutup_buku']]);

        // Tahun berikutnya belum bertagihan, tetapi tunggakan tahun ini tetap terlihat.
        $next = $this->rumah($this->buku(2027), $a);
        $this->assertSame(array_fill(0, 12, null), $next['bulan']);
        $this->assertCount(2, $next['tunggakan']);
    }

    public function test_many_houses_are_recorded_at_once_and_match_the_single_path(): void
    {
        [$a, $b, $c] = $this->rumahContoh();
        $payload = [$this->item($a, 75000), $this->item($b, 50000), $this->item($c, 200000, ['2026-11', '2026-12'], 150000)];
        $this->assertSame([], OpenApi::errors(['versi_keuangan' => 2, 'tanggal_bayar' => '2026-12-23', 'metode' => 'transfer', 'pembayaran' => $payload], 'DuesBatchInput'));
        $key = (string) Str::uuid();
        $first = $this->simpan($payload, ['metode' => 'transfer'], $key)->assertCreated()->assertJsonCount(3, 'data.pembayaran');
        $this->assertSame([], OpenApi::errors($first->json(), 'DuesBatchEnvelope'));
        $this->simpan($payload, ['metode' => 'transfer'], $key)->assertCreated()->assertHeader('Idempotent-Replayed', 'true');

        $this->assertSame(3, DB::table('pembayaran_iuran')->count(), 'Klik dua kali tidak mencatat dua kali');
        $this->assertSame(325000, Dues::balance());
        $this->assertSame(0, Reconciliation::run()['total_masalah']);
        foreach (['transaksi_kas' => 3, 'riwayat_transaksi_kas' => 3] as $table => $count) {
            $this->assertSame($count, DB::table($table)->count(), $table);
        }
        $this->assertSame(3, DB::table('audit_logs')->where('action', 'pembayaran_iuran.dicatat')->where('actor_id', $this->admin->id)->count());
        $this->assertEqualsCanonicalizing([['rumah_id' => $a, 'periode' => ['2026-12']], ['rumah_id' => $b, 'periode' => ['2026-12']], ['rumah_id' => $c, 'periode' => ['2026-11', '2026-12']]],
            DB::table('outbox_events')->where('type', 'iuran.pembayaran_dicatat')->pluck('safe_payload')->map(fn ($p) => json_decode($p, true))->map(fn ($p) => ['rumah_id' => $p['rumah_id'], 'periode' => $p['periode']])->all());

        $book = $this->buku();
        $this->assertSame([75000, 0, 'transfer'], [($d = $this->rumah($book, $a)['bulan'][11])['terbayar'], $d['sisa'], $d['metode']]);
        $this->assertSame([50000, 25000, 0], [($d = $this->rumah($book, $b)['bulan'][11])['terbayar'], $d['sisa'], $d['keringanan']], 'Kurang = tunggakan (ADR63)');
        $this->assertSame([0, 50000], [$this->rumah($book, $c)['bulan'][10]['sumbangan'], $this->rumah($book, $c)['bulan'][11]['sumbangan']]);
        $this->assertSame([], $this->rumah($book, $c)['tunggakan']);
        $this->assertSame(325000, $book['kas']['pemasukan']);
        $this->assertSame(['2026-11', '2026-12'], collect($book['pembayaran'])->firstWhere('rumah_id', $c)['periode']);
    }

    public function test_excess_needs_a_choice_while_the_house_still_has_arrears(): void
    {
        [$a, $b] = $this->rumahContoh(2);
        $this->simpan([$this->item($b, 75000), $this->item($a, 100000)])->assertStatus(422)->assertJsonPath('error.code', 'EXCESS_CHOICE_REQUIRED');
        $this->assertSame(0, DB::table('pembayaran_iuran')->count(), 'Satu rumah gagal, semuanya batal');
        $this->simpan([$this->item($a, 100000, excess: 'titipan')])->assertCreated();
        $this->simpan([$this->item($b, 100000, excess: 'sumbangan')])->assertCreated();
        $book = $this->buku();
        $this->assertSame([25000, 0], [$this->rumah($book, $a)['titipan'], $this->rumah($book, $b)['titipan']]);
        $this->assertSame(25000, $this->rumah($book, $b)['bulan'][11]['sumbangan']);
        $this->assertSame(0, Reconciliation::run()['total_masalah']);
    }

    public function test_stale_or_invalid_rows_are_rejected_without_writing(): void
    {
        [$a, $b] = $this->rumahContoh(2);
        $this->simpan([$this->item($a, 75000)])->assertCreated();
        $this->simpan([$this->item($b, 75000), $this->item($a, 75000)])->assertStatus(409)->assertJsonPath('error.code', 'FINANCE_PREVIEW_STALE');
        $this->simpan([$this->item($b, 75000, ['2027-01'])])->assertStatus(422)->assertJsonPath('error.code', 'CHARGE_NOT_FOUND');
        $this->simpan([$this->item((string) Str::uuid(), 75000)])->assertNotFound();
        $this->simpan([$this->item($b, 75000), $this->item($b, 75000)])->assertStatus(422);
        $this->simpan([$this->item($b, 0)])->assertStatus(422);
        $this->simpan([$this->item($b, 75000)], ['tanggal_bayar' => '2026-12-24'])->assertStatus(422);
        $this->simpan([$this->item($b, 75000)], ['versi_keuangan' => 1])->assertStatus(422)->assertJsonPath('error.code', 'FINANCE_CLIENT_UPDATE_REQUIRED');
        $this->assertSame(1, DB::table('pembayaran_iuran')->count());
    }

    public function test_undo_reverses_the_whole_batch_including_deposits(): void
    {
        [$a, $b, $c] = $this->rumahContoh();
        $ids = collect($this->simpan([$this->item($a, 75000), $this->item($b, 100000, excess: 'titipan'), $this->item($c, 50000)])->json('data.pembayaran'))->pluck('id')->all();
        $this->mutasi('dues-payments/batch-reverse', ['pembayaran_id' => $ids, 'alasan' => 'Salah input'])->assertOk()->assertJsonPath('data.dibatalkan', 3);

        $this->assertSame(0, Dues::balance());
        $this->assertSame(0, Reconciliation::run()['total_masalah']);
        $this->assertSame(3, DB::table('pembayaran_iuran')->where('status', 'dibatalkan')->where('alasan_pembatalan', 'Salah input')->count());
        $this->assertSame(3, DB::table('transaksi_kas')->where('jenis', 'pembalikan')->count());
        $book = $this->buku();
        $this->assertSame([[], 0], [$book['pembayaran'], $this->rumah($book, $b)['titipan']]);
        $this->assertSame(75000, $this->rumah($book, $c)['bulan'][11]['sisa']);
        $this->mutasi('dues-payments/batch-reverse', ['pembayaran_id' => $ids, 'alasan' => 'Salah input'])->assertStatus(409);
    }

    public function test_a_full_block_is_saved_with_a_constant_number_of_queries(): void
    {
        $houses = $this->rumahContoh(12);
        $count = function (array $ids): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            DuesBatch::record($this->admin, array_map(fn ($id) => $this->item($id, 75000) + ['lebih' => null], $ids), '2026-12-23', 'tunai');
            DB::disableQueryLog();

            return count(DB::getQueryLog());
        };
        $this->assertSame($count(array_slice($houses, 0, 2)), $count(array_slice($houses, 2)), 'Jumlah query tidak boleh ikut jumlah rumah');
    }

    public function test_only_active_admins_may_open_or_write_the_book(): void
    {
        $this->rumahContoh(1);
        $resident = Akun::where('email', 'uji1@contoh.test')->firstOrFail();
        $this->as($resident);
        $this->getJson('/api/v1/admin/dues-book')->assertForbidden();
        $this->simpan([])->assertForbidden();
        $this->mutasi('dues-payments/batch-reverse', [])->assertForbidden();
        $this->mutasi('year-closings', [])->assertForbidden();
        $this->mutasi('year-closings/'.Str::uuid().'/reopen', [])->assertForbidden();
        config(['finance.v2' => false]);
        $this->as($this->admin)->getJson('/api/v1/admin/dues-book')->assertNotFound();
    }

    public function test_export_leaves_an_audit_trail(): void
    {
        $this->rumahContoh(1);
        $this->getJson('/api/v1/admin/dues-book?tahun=2026')->assertOk();
        $this->assertSame(0, DB::table('audit_logs')->where('action', 'ekspor.xlsx')->count());
        $this->getJson('/api/v1/admin/dues-book?tahun=2026&ekspor=1')->assertOk();
        $this->assertSame(1, DB::table('audit_logs')->where('action', 'ekspor.xlsx')->where('entity_type', 'iuran')->count());
    }

    public function test_closed_year_is_locked_until_reopened_but_arrears_stay_payable(): void
    {
        [$a, $b] = $this->rumahContoh(2);
        $payment = $this->simpan([$this->item($a, 75000)])->json('data.pembayaran.0.id');
        $close = ['tahun' => 2026, 'saldo_buku' => 75000, 'uang_tunai' => 25000, 'uang_rekening' => 50000];
        $this->mutasi('year-closings', $close)->assertStatus(422)->assertJsonPath('error.code', 'YEAR_NOT_OVER');

        $this->travelTo(now()->setDate(2027, 1, 10));
        $this->assertTrue($this->buku()['bisa_ditutup']);
        $this->mutasi('year-closings', ['saldo_buku' => 70000] + $close)->assertStatus(409)->assertJsonPath('error.code', 'FINANCE_PREVIEW_STALE');
        $this->mutasi('year-closings', ['uang_tunai' => 20000] + $close)->assertStatus(422)->assertJsonPath('error.code', 'CLOSING_NOTE_REQUIRED');
        $closed = $this->mutasi('year-closings', ['uang_tunai' => 20000, 'catatan' => 'Kurang Rp5.000, sedang dicari'] + $close)->assertCreated()->assertJsonPath('data.selisih', -5000);
        $this->assertSame([], OpenApi::errors($closed->json(), 'YearClosingEnvelope'));
        $this->mutasi('year-closings', $close)->assertStatus(409)->assertJsonPath('error.code', 'BOOK_YEAR_CLOSED');
        $this->assertSame($closed->json('data.id'), $this->buku()['tutup_buku']['id']);

        // Uang bertanggal 2026 dan pembatalan bukti 2026 ditolak dari jalur mana pun, termasuk endpoint yang dipakai mobile.
        $this->simpan([$this->item($b, 75000)], ['tanggal_bayar' => '2026-12-31'])->assertStatus(409)->assertJsonPath('error.code', 'BOOK_YEAR_CLOSED');
        $this->mutasi("dues-payments/$payment/reverse", ['alasan' => 'Salah input'])->assertStatus(409)->assertJsonPath('error.code', 'BOOK_YEAR_CLOSED');
        $this->mutasi('dues-payments/batch-reverse', ['pembayaran_id' => [$payment], 'alasan' => 'Salah input'])->assertStatus(409);
        $this->mutasi('cash-transactions', ['jenis' => 'pemasukan', 'nominal' => 1000, 'tanggal' => '2025-12-31', 'kategori' => 'Lain', 'keterangan' => 'Uji tahun lama'])->assertStatus(409);

        // Tunggakan Desember 2026 yang dibayar Januari 2027 masuk kas 2027.
        $this->simpan([$this->item($b, 75000)], ['tanggal_bayar' => '2027-01-10'])->assertCreated();
        $this->assertSame([75000, 0], [$this->buku()['kas']['saldo_akhir'], $this->rumah($this->buku(), $b)['bulan'][11]['sisa']]);

        $this->mutasi('year-closings/'.$closed->json('data.id').'/reopen', ['alasan' => 'Ada yang terlewat'])->assertOk()->assertJsonPath('data.tahun', 2026);
        $this->mutasi("dues-payments/$payment/reverse", ['alasan' => 'Salah input'])->assertOk();
        $this->mutasi('year-closings/'.$closed->json('data.id').'/reopen', ['alasan' => 'Ada yang terlewat'])->assertNotFound();
        $this->assertSame(0, Reconciliation::run()['total_masalah']);
    }

    public function test_archived_house_only_appears_in_years_it_was_billed(): void
    {
        [$a] = $this->rumahContoh(2);
        Rumah::whereKey($a)->update(['archived_at' => now()]);
        $this->assertTrue($this->rumah($this->buku(), $a)['arsip']);
        $this->assertCount(1, $this->buku(2027)['rumah']);
    }

    public function test_deposit_use_shows_as_paid_without_adding_cash(): void
    {
        [$a] = $this->rumahContoh(1);
        $this->simpan([$this->item($a, 150000, ['2026-11'], excess: 'titipan')])->assertCreated();
        FlexibleDues::useDeposit($this->admin, $a, ['2026-12'], 75000, '2026-12-23', FlexibleDues::preview($a, ['2026-12'])['fingerprint']);
        $house = $this->rumah($book = $this->buku(), $a);
        $this->assertSame([75000, 0, false], [$house['bulan'][11]['terbayar'], $house['titipan'], $house['bulan'][11]['buku_lama']]);
        $this->assertSame(150000, $book['kas']['saldo_akhir']);
    }
}

<?php

namespace App\Http\Controllers;

use App\Domain\Finance\DuesBatch;
use App\Domain\Finance\DuesBook;
use App\Domain\Finance\YearClosing;
use App\Http\Responses\Api;
use App\Support\Audit;
use App\Support\Idempotency;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** ADR64: tab Iuran pengurus di web (/pengurus/iuran). Koreksi satuan tetap memakai endpoint M18 yang sudah ada. */
class DuesBookController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        FlexibleFinanceController::enabled();
        $data = $request->validate(['tahun' => ['sometimes', 'integer', 'between:2020,2100'], 'ekspor' => ['sometimes', 'boolean']]);
        $year = (int) ($data['tahun'] ?? now('Asia/Jakarta')->format('Y'));
        $book = DuesBook::year($year);
        // Berkas Excel dibuat di browser dari data ini; jejak ekspornya tetap tercatat seperti ekspor server.
        if ($data['ekspor'] ?? false) {
            Audit::record($request->user(), 'ekspor.xlsx', 'iuran', null, ['tahun' => $year]);
        }

        return Api::data($book)->header('Cache-Control', 'private, no-store');
    }

    public function store(Request $request): JsonResponse
    {
        FlexibleFinanceController::client($request);
        $d = $request->validate([
            'tanggal_bayar' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.now('Asia/Jakarta')->toDateString()],
            'metode' => ['required', 'in:tunai,transfer'],
            'pembayaran' => ['required', 'array', 'list', 'min:1', 'max:250'],
            'pembayaran.*.rumah_id' => ['required', 'uuid', 'distinct:ignore_case'],
            'pembayaran.*.periode' => ['required', 'array', 'list', 'min:1', 'max:24'],
            'pembayaran.*.periode.*' => ['required', 'date_format:Y-m'],
            'pembayaran.*.nominal' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'pembayaran.*.sisa' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'pembayaran.*.lebih' => ['nullable', 'in:sumbangan,titipan'],
        ]);
        $items = array_map(fn ($p) => ['rumah_id' => strtolower($p['rumah_id']), 'periode' => array_values(array_unique($p['periode'])),
            'nominal' => (int) $p['nominal'], 'sisa' => (int) $p['sisa'], 'lebih' => $p['lebih'] ?? null], $d['pembayaran']);

        return Idempotency::run($request, $request->user(), 'dues-payments.batch', $d, fn () => Api::data([
            'pembayaran' => DuesBatch::record($request->user(), $items, $d['tanggal_bayar'], $d['metode']),
        ], 201));
    }

    public function reverse(Request $request): JsonResponse
    {
        FlexibleFinanceController::client($request);
        $d = $request->validate(['pembayaran_id' => ['required', 'array', 'list', 'min:1', 'max:250'], 'pembayaran_id.*' => ['required', 'uuid', 'distinct:ignore_case'],
            'alasan' => ['required', 'string', 'min:5', 'max:300']]);

        return Idempotency::run($request, $request->user(), 'dues-payments.batch-reverse', $d, fn () => Api::data([
            'dibatalkan' => DuesBatch::reverse($request->user(), array_map(strtolower(...), $d['pembayaran_id']), $d['alasan']),
        ]));
    }

    public function close(Request $request): JsonResponse
    {
        FlexibleFinanceController::client($request);
        $d = $request->validate(['tahun' => ['required', 'integer', 'between:2020,2100'], 'saldo_buku' => ['required', 'integer'],
            'uang_tunai' => ['required', 'integer', 'min:0', 'max:100000000000'], 'uang_rekening' => ['required', 'integer', 'min:0', 'max:100000000000'],
            'catatan' => ['nullable', 'string', 'min:5', 'max:300']]);

        return Idempotency::run($request, $request->user(), 'year-closings.store', $d, fn () => Api::data(YearClosing::close(
            $request->user(), (int) $d['tahun'], (int) $d['saldo_buku'], (int) $d['uang_tunai'], (int) $d['uang_rekening'], $d['catatan'] ?? null), 201));
    }

    public function reopen(Request $request, string $id): JsonResponse
    {
        FlexibleFinanceController::client($request);
        $d = $request->validate(['alasan' => ['required', 'string', 'min:5', 'max:300']]);

        return Idempotency::run($request, $request->user(), 'year-closings.reopen', $d + ['id' => $id], fn () => Api::data([
            'tahun' => YearClosing::reopen($request->user(), $id, $d['alasan']), 'dibuka' => true]));
    }
}

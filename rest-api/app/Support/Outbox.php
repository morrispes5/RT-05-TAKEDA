<?php

namespace App\Support;

use App\Models\OutboxEvent;
use Illuminate\Support\Facades\DB;

/**
 * Transactional outbox: event ditulis dalam transaksi domain; dispatcher (rt05:outbox-dispatch)
 * memprosesnya setelah commit. Payload hanya ID/jenis, tanpa PII atau identitas pelapor anonim.
 */
final class Outbox
{
    public static function record(string $type, string $aggregateType, ?string $aggregateId, array $payload = []): OutboxEvent
    {
        $event = OutboxEvent::create([
            'type' => $type,
            'aggregate_type' => $aggregateType,
            'aggregate_id' => $aggregateId,
            'safe_payload' => $payload,
        ]);
        self::wakeAfterCommit();

        return $event;
    }

    /** @param  array<string, array>  $payloads  aggregate_id → safe_payload */
    public static function recordMany(string $type, string $aggregateType, array $payloads): void
    {
        OutboxEvent::insert(array_map(fn ($id, $payload) => ['type' => $type, 'aggregate_type' => $aggregateType, 'aggregate_id' => $id,
            'safe_payload' => json_encode((object) $payload, JSON_THROW_ON_ERROR)], array_keys($payloads), $payloads));
        self::wakeAfterCommit();
    }

    private static function wakeAfterCommit(): void
    {
        if (SharedHosting::enabled()) {
            DB::afterCommit(function () {
                SharedHosting::wake();
                SharedHosting::drainAfterResponse();
            });
        } else {
            // Profil VPS: sweep outbox tiap menit hanya saat ada event baru (IdleGuard, ADR31).
            DB::afterCommit(fn () => IdleGuard::touch());
        }
    }
}

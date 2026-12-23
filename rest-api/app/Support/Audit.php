<?php

namespace App\Support;

use App\Http\Middleware\AssignRequestId;
use App\Models\Akun;
use App\Models\AuditLog;

/**
 * Jejak audit append-only (audit_logs). Dipanggil di dalam transaksi domain yang sama.
 * safe_diff hanya memuat field ringkas; tidak pernah password, token, atau form keluarga lengkap.
 */
final class Audit
{
    public static function record(?Akun $actor, string $action, string $entityType, ?string $entityId, array $safeDiff = []): void
    {
        AuditLog::create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'safe_diff' => $safeDiff,
            'request_id' => self::requestId(),
        ]);
    }

    /**
     * Banyak entitas, satu INSERT: hosting mencapai Neon lewat jembatan, jadi satu query per baris terasa lambat.
     *
     * @param  array<string, array>  $diffs  entity_id → safe_diff
     */
    public static function recordMany(Akun $actor, string $action, string $entityType, array $diffs): void
    {
        $requestId = self::requestId();
        AuditLog::insert(array_map(fn ($id, $diff) => ['actor_id' => $actor->id, 'action' => $action, 'entity_type' => $entityType,
            'entity_id' => $id, 'safe_diff' => json_encode((object) $diff, JSON_THROW_ON_ERROR), 'request_id' => $requestId], array_keys($diffs), $diffs));
    }

    private static function requestId(): ?string
    {
        return app()->runningInConsole() && ! app()->runningUnitTests() ? null : AssignRequestId::current();
    }
}

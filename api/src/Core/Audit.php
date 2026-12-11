<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Append-only audit trail.
 */
final class Audit
{
    public static function log(string $action, string $detail = '', ?string $username = null): void
    {
        try {
            if ($username === null) {
                $user = Auth::userOrNull();
                $username = $user['username'] ?? 'SYSTEM';
            }
            Db::exec(
                'INSERT INTO audit_log (log_date, username, action, detail, ip, user_agent) VALUES (NOW(), ?, ?, ?, ?, ?)',
                [
                    mb_substr((string)$username, 0, 50),
                    mb_substr($action, 0, 40),
                    mb_substr($detail, 0, 500),
                    Http::clientIp(),
                    Http::userAgent(),
                ]
            );
        } catch (\Throwable $e) {
            // Auditing must never break the business operation.
            error_log('[ot-api] audit failed: ' . $e->getMessage());
        }
    }
}

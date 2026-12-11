<?php
declare(strict_types=1);

namespace OT\Core;

use PDO;
use PDOException;

/**
 * Thin PDO wrapper. One connection per request.
 */
final class Db
{
    private static ?PDO $pdo = null;

    /** @param array<string,mixed> $cfg */
    public static function init(array $cfg): void
    {
        $host = (string)($cfg['host'] ?? '127.0.0.1');
        $port = (int)($cfg['port'] ?? 3306);
        $name = (string)($cfg['name'] ?? '');
        $charset = (string)($cfg['charset'] ?? 'utf8mb4');
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $host, $port, $name, $charset);

        try {
            self::$pdo = new PDO($dsn, (string)($cfg['user'] ?? ''), (string)($cfg['pass'] ?? ''), [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::ATTR_STRINGIFY_FETCHES  => false,
            ]);
        } catch (PDOException $e) {
            throw new ApiException('db_unavailable', '未能連接資料庫，請檢查 api/config.php 的設定。', 503, [
                'detail' => $e->getMessage(),
            ]);
        }

        // Keep MySQL NOW()/CURRENT_TIMESTAMP aligned with the PHP timezone
        // (InfinityFree and many shared hosts default to UTC).
        try {
            $offset = date('P');
            self::$pdo->exec("SET time_zone = '{$offset}'");
        } catch (\Throwable $e) {
            error_log('[ot-api] could not set MySQL time zone: ' . $e->getMessage());
        }
    }

    public static function pdo(): PDO
    {
        if (self::$pdo === null) {
            throw new ApiException('db_not_initialised', '資料庫未初始化。', 500);
        }
        return self::$pdo;
    }

    /**
     * @param array<int|string,mixed> $params
     * @return array<string,mixed>|null
     */
    public static function one(string $sql, array $params = []): ?array
    {
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @param array<int|string,mixed> $params
     * @return array<int,array<string,mixed>>
     */
    public static function all(string $sql, array $params = []): array
    {
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * @param array<int|string,mixed> $params
     * @return mixed
     */
    public static function scalar(string $sql, array $params = [])
    {
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        $value = $stmt->fetchColumn();
        return $value === false ? null : $value;
    }

    /**
     * @param array<int|string,mixed> $params
     */
    public static function exec(string $sql, array $params = []): int
    {
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        return $stmt->rowCount();
    }

    public static function lastId(): int
    {
        return (int)self::pdo()->lastInsertId();
    }

    /**
     * Run a closure inside a transaction; rolls back on any exception.
     *
     * @return mixed
     */
    public static function transaction(callable $fn)
    {
        $pdo = self::pdo();
        $pdo->beginTransaction();
        try {
            $result = $fn();
            $pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

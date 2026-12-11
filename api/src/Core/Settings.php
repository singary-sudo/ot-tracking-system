<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * System configuration stored in the config table.
 */
final class Settings
{
    /** @var array<string,string>|null */
    private static ?array $cache = null;

    /** @return array<string,string> */
    private static function load(): array
    {
        if (self::$cache !== null) {
            return self::$cache;
        }
        if (!self::tableExists()) {
            return self::$cache = [];
        }
        $rows = Db::all('SELECT config_key, config_value FROM config');
        $out = [];
        foreach ($rows as $row) {
            $out[(string)$row['config_key']] = (string)$row['config_value'];
        }
        return self::$cache = $out;
    }

    private static function tableExists(): bool
    {
        try {
            return (bool)Db::scalar("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'config'");
        } catch (\Throwable $e) {
            return false;
        }
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        $all = self::load();
        return array_key_exists($key, $all) ? $all[$key] : $default;
    }

    public static function set(string $key, string $value, string $description = ''): void
    {
        Db::exec(
            'INSERT INTO config (config_key, config_value, description) VALUES (?, ?, ?) ' .
            'ON DUPLICATE KEY UPDATE config_value = VALUES(config_value), description = VALUES(description)',
            [$key, $value, $description]
        );
        if (self::$cache === null) {
            self::$cache = [];
        }
        self::$cache[$key] = $value;
    }

    public static function minPasswordLength(): int
    {
        $value = (int)(self::get('MinPasswordLength', '8') ?? '8');
        return max(6, $value);
    }

    /**
     * @return array<string,mixed>
     */
    public static function publicSettings(): array
    {
        return [
            'orgName'           => self::get('OrgName', '部門名稱'),
            'orgSection'        => self::get('OrgSection', ''),
            'reportTitle'       => self::get('ReportTitle', '超時工作補假紀錄及結餘表'),
            'minPasswordLength' => self::minPasswordLength(),
            'normalFrom'        => self::get('NormalFrom', '09:00'),
            'normalTo'          => self::get('NormalTo', '17:00'),
            'appVersion'        => self::get('AppVersion', '2.0.0'),
            'sessionDateFormat' => self::get('SessionDateFormat', 'yyyy-mm-dd'),
        ];
    }

    public static function verifyAdminPassword(string $plain): bool
    {
        $hash = (string)(self::get('OpeningBalancePwdHash', '') ?? '');
        if ($hash === '') {
            return false;
        }
        $algo = (string)(self::get('OpeningBalancePwdAlgo', Password::ALGO_LEGACY) ?? Password::ALGO_LEGACY);
        if ($algo === Password::ALGO_LEGACY) {
            return Password::verifyLegacy($plain, (string)(self::get('OpeningBalancePwdSalt', '') ?? ''), $hash);
        }
        return password_verify($plain, $hash);
    }

    public static function setAdminPassword(string $plain): void
    {
        self::set('OpeningBalancePwdHash', Password::hash($plain), 'Administrative password for opening-balance entry');
        self::set('OpeningBalancePwdSalt', '', 'Unused for bcrypt hashes');
        self::set('OpeningBalancePwdAlgo', Password::ALGO_MODERN, 'legacy_sha256 or bcrypt');
    }
}

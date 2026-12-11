<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Request value coercion and validation helpers.
 */
final class Input
{
    /**
     * @param array<string,mixed> $data
     */
    public static function str(array $data, string $key, string $default = '', int $maxLength = 500): string
    {
        $value = $data[$key] ?? $default;
        if (is_array($value) || is_object($value)) {
            throw new ApiException('invalid_input', '欄位格式不正確：' . $key, 422);
        }
        $value = trim((string)$value);
        if (mb_strlen($value) > $maxLength) {
            throw new ApiException('invalid_input', '欄位內容過長：' . $key, 422);
        }
        return $value;
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function int(array $data, string $key, int $default = 0): int
    {
        $value = $data[$key] ?? $default;
        if ($value === '' || $value === null) {
            return $default;
        }
        if (!is_numeric($value)) {
            throw new ApiException('invalid_input', '欄位必須是數字：' . $key, 422);
        }
        return (int)$value;
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function float(array $data, string $key, float $default = 0.0): float
    {
        $value = $data[$key] ?? $default;
        if ($value === '' || $value === null) {
            return $default;
        }
        if (!is_numeric($value)) {
            throw new ApiException('invalid_input', '欄位必須是數字：' . $key, 422);
        }
        return (float)$value;
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function bool(array $data, string $key, bool $default = false): bool
    {
        if (!array_key_exists($key, $data)) {
            return $default;
        }
        $value = $data[$key];
        if (is_bool($value)) {
            return $value;
        }
        if (is_numeric($value)) {
            return (int)$value === 1;
        }
        return in_array(strtolower((string)$value), ['true', 'yes', 'on', '1'], true);
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function date(array $data, string $key, ?string $default = null): string
    {
        $value = trim((string)($data[$key] ?? ''));
        if ($value === '') {
            if ($default !== null) {
                return $default;
            }
            throw new ApiException('invalid_date', '請輸入日期。', 422);
        }
        $dt = \DateTime::createFromFormat('Y-m-d', $value);
        if ($dt === false || $dt->format('Y-m-d') !== $value) {
            throw new ApiException('invalid_date', '日期格式必須為 YYYY-MM-DD。', 422);
        }
        return $value;
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function year(array $data, string $key = 'year', ?int $default = null): ?int
    {
        $value = $data[$key] ?? null;
        if ($value === null || $value === '' || (int)$value === 0) {
            return $default;
        }
        $year = (int)$value;
        if ($year < 2000 || $year > 2100) {
            throw new ApiException('invalid_input', '年份超出合理範圍（2000–2100）。', 422);
        }
        return $year;
    }

    /**
     * @param array<string,mixed> $data
     */
    public static function month(array $data, string $key = 'month', ?int $default = null): ?int
    {
        $value = $data[$key] ?? null;
        if ($value === null || $value === '' || (int)$value === 0) {
            return $default;
        }
        $month = (int)$value;
        if ($month < 1 || $month > 12) {
            throw new ApiException('invalid_input', '月份必須為 1–12。', 422);
        }
        return $month;
    }

    public static function hours(string $raw, bool $allowNegative = false, float $max = 10000.0): float
    {
        $value = trim($raw);
        if ($value === '' || !is_numeric($value)) {
            throw new ApiException('invalid_hours', '請輸入有效的時數。', 422);
        }
        $hours = (float)$value;
        if (abs($hours) > $max) {
            throw new ApiException('invalid_hours', '時數超出合理範圍（最多 10,000 小時）。', 422);
        }
        if (!$allowNegative && $hours <= 0) {
            throw new ApiException('invalid_hours', '時數必須大於零。', 422);
        }
        if ($allowNegative && $hours == 0.0) {
            return 0.0;
        }
        return round($hours, 2);
    }

    /**
     * @param array<int,string> $allowed
     */
    public static function oneOf(string $value, array $allowed, string $field): string
    {
        if (!in_array($value, $allowed, true)) {
            throw new ApiException('invalid_input', '欄位值不正確：' . $field, 422);
        }
        return $value;
    }

    /**
     * @param array<string,mixed> $data
     * @return array{0:int,1:int}
     */
    public static function page(array $data): array
    {
        $page = max(1, (int)($data['page'] ?? 1));
        $pageSize = (int)($data['pageSize'] ?? 100);
        $pageSize = min(500, max(10, $pageSize));
        return [$page, $pageSize];
    }
}

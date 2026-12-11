<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Balance arithmetic.
 *
 * Balance = opening balance + total EARN - total USE.
 * OPENING_BAL rows are dated 1900-01-01, so any period includes them.
 */
final class Calc
{
    public const OPENING_DATE = '1900-01-01';

    public static function openingBalance(int $userId): float
    {
        return round((float)Db::scalar(
            "SELECT COALESCE(SUM(hours), 0) FROM transactions WHERE user_id = ? AND trans_type = 'OPENING_BAL'",
            [$userId]
        ), 2);
    }

    public static function balanceBefore(int $userId, string $date): float
    {
        return round((float)Db::scalar(
            "SELECT COALESCE(SUM(CASE WHEN trans_type = 'USE' THEN -hours ELSE hours END), 0)
               FROM transactions WHERE user_id = ? AND trans_date < ?",
            [$userId, $date]
        ), 2);
    }

    public static function balanceUpTo(int $userId, string $date): float
    {
        return round((float)Db::scalar(
            "SELECT COALESCE(SUM(CASE WHEN trans_type = 'USE' THEN -hours ELSE hours END), 0)
               FROM transactions WHERE user_id = ? AND trans_date <= ?",
            [$userId, $date]
        ), 2);
    }

    public static function currentBalance(int $userId): float
    {
        return round((float)Db::scalar(
            "SELECT COALESCE(SUM(CASE WHEN trans_type = 'USE' THEN -hours ELSE hours END), 0)
               FROM transactions WHERE user_id = ?",
            [$userId]
        ), 2);
    }

    public static function sumByType(int $userId, string $type, string $from, string $to): float
    {
        return round((float)Db::scalar(
            'SELECT COALESCE(SUM(hours), 0) FROM transactions
              WHERE user_id = ? AND trans_type = ? AND trans_date >= ? AND trans_date <= ?',
            [$userId, $type, $from, $to]
        ), 2);
    }

    /**
     * Signed balance immediately before a particular transaction row
     * (same day, lower id comes first).
     */
    public static function balanceBeforeTransaction(int $userId, string $date, int $transId): float
    {
        return round((float)Db::scalar(
            "SELECT COALESCE(SUM(CASE WHEN trans_type = 'USE' THEN -hours ELSE hours END), 0)
               FROM transactions
              WHERE user_id = ? AND (trans_date < ? OR (trans_date = ? AND id < ?))",
            [$userId, $date, $date, $transId]
        ), 2);
    }

    /**
     * @return array{opening:float,earned:float,used:float,balance:float}
     */
    public static function totals(int $userId): array
    {
        $row = Db::one(
            "SELECT
               COALESCE(SUM(CASE WHEN trans_type = 'OPENING_BAL' THEN hours ELSE 0 END), 0) AS opening,
               COALESCE(SUM(CASE WHEN trans_type = 'EARN' THEN hours ELSE 0 END), 0)        AS earned,
               COALESCE(SUM(CASE WHEN trans_type = 'USE'  THEN hours ELSE 0 END), 0)        AS used
             FROM transactions WHERE user_id = ?",
            [$userId]
        ) ?? ['opening' => 0, 'earned' => 0, 'used' => 0];

        $opening = round((float)$row['opening'], 2);
        $earned = round((float)$row['earned'], 2);
        $used = round((float)$row['used'], 2);

        return [
            'opening' => $opening,
            'earned'  => $earned,
            'used'    => $used,
            'balance' => round($opening + $earned - $used, 2),
        ];
    }

    /**
     * Lifetime totals for every account (active first).
     *
     * @return array<int,array<string,mixed>>
     */
    public static function allBalances(bool $activeOnly = true): array
    {
        $where = $activeOnly ? 'WHERE u.is_active = 1' : '';
        $rows = Db::all(
            "SELECT u.id, u.username, u.full_name, u.role, u.post, u.section, u.office_phone, u.is_active,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'OPENING_BAL' THEN t.hours ELSE 0 END), 0) AS opening_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'EARN' THEN t.hours ELSE 0 END), 0)        AS earned_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'USE'  THEN t.hours ELSE 0 END), 0)        AS used_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'USE'  THEN -t.hours ELSE t.hours END), 0) AS balance_hours
               FROM users u
               LEFT JOIN transactions t ON t.user_id = u.id
               {$where}
              GROUP BY u.id, u.username, u.full_name, u.role, u.post, u.section, u.office_phone, u.is_active
              ORDER BY u.is_active DESC, u.full_name"
        );

        foreach ($rows as &$row) {
            $row['opening_hours'] = round((float)$row['opening_hours'], 2);
            $row['earned_hours'] = round((float)$row['earned_hours'], 2);
            $row['used_hours'] = round((float)$row['used_hours'], 2);
            $row['balance_hours'] = round((float)$row['balance_hours'], 2);
        }
        unset($row);

        return $rows;
    }

    /**
     * Period totals for every active employee.
     *
     * @return array<int,array<string,mixed>>
     */
    public static function periodSummary(string $start, string $end): array
    {
        $start = self::date($start);
        $end = self::date($end);

        $rows = Db::all(
            "SELECT u.id, u.username, u.full_name, u.role, u.post, u.section,
                    (SELECT COALESCE(SUM(CASE WHEN x.trans_type = 'USE' THEN -x.hours ELSE x.hours END), 0)
                       FROM transactions x WHERE x.user_id = u.id AND x.trans_date < '{$start}') AS opening_hours,
                    (SELECT COALESCE(SUM(x.hours), 0) FROM transactions x
                      WHERE x.user_id = u.id AND x.trans_type = 'EARN'
                        AND x.trans_date >= '{$start}' AND x.trans_date <= '{$end}') AS earned_hours,
                    (SELECT COALESCE(SUM(x.hours), 0) FROM transactions x
                      WHERE x.user_id = u.id AND x.trans_type = 'USE'
                        AND x.trans_date >= '{$start}' AND x.trans_date <= '{$end}') AS used_hours
               FROM users u
              WHERE u.is_active = 1
              ORDER BY u.full_name"
        );

        foreach ($rows as &$row) {
            foreach (['opening_hours', 'earned_hours', 'used_hours'] as $key) {
                $row[$key] = round((float)$row[$key], 2);
            }
            $row['closing_hours'] = round($row['opening_hours'] + $row['earned_hours'] - $row['used_hours'], 2);
        }
        unset($row);

        return $rows;
    }

    /**
     * Month-by-month earned/used/closing for one employee.
     *
     * @return array<int,array<string,mixed>>
     */
    public static function yearRows(int $userId, int $year): array
    {
        $rows = [];
        for ($month = 1; $month <= 12; $month++) {
            $start = sprintf('%04d-%02d-01', $year, $month);
            $end = date('Y-m-t', strtotime($start));
            $rows[] = [
                'month'         => $month,
                'start'         => $start,
                'end'           => $end,
                'earned_hours'  => self::sumByType($userId, 'EARN', $start, $end),
                'used_hours'    => self::sumByType($userId, 'USE', $start, $end),
                'closing_hours' => self::balanceUpTo($userId, $end),
            ];
        }
        return $rows;
    }

    /**
     * @param mixed $value
     */
    private static function date($value): string
    {
        $value = (string)$value;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            throw new ApiException('invalid_date', '日期格式不正確。', 422);
        }
        return $value;
    }
}

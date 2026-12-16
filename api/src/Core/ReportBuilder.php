<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Builds the data model behind the five printable documents.
 */
final class ReportBuilder
{
    private const MONTHS = [
        1 => '一月', 2 => '二月', 3 => '三月', 4 => '四月', 5 => '五月', 6 => '六月',
        7 => '七月', 8 => '八月', 9 => '九月', 10 => '十月', 11 => '十一月', 12 => '十二月',
    ];

    public static function roleLabel(string $role): string
    {
        switch ($role) {
            case Auth::ROLE_MGR:
                return '經理 (Mgr)';
            case Auth::ROLE_SENIOR:
                return '高級主任 (Senior Officer)';
            case Auth::ROLE_OFFICER:
                return '主任 (Officer)';
            case Auth::ROLE_CLERK:
                return '文員 (Clerk)';
            default:
                return $role;
        }
    }

    public static function monthLabel(int $month): string
    {
        return self::MONTHS[$month] ?? sprintf('%02d', $month);
    }

    public static function periodLabel(int $year, int $month): string
    {
        if ($month >= 1 && $month <= 12) {
            return sprintf('%04d', $year) . ' 年 ' . self::monthLabel($month) . '（' . sprintf('%02d', $month) . ' 月）';
        }
        return sprintf('%04d', $year) . ' 年度';
    }

    /**
     * Monthly OT / time-off statement with signature block.
     *
     * @return array<string,mixed>
     */
    public static function monthly(int $userId, int $year, int $month): array
    {
        $user = self::user($userId);
        $start = sprintf('%04d-%02d-01', $year, $month);
        $end = date('Y-m-t', strtotime($start));

        $opening = Calc::balanceBefore($userId, $start);
        $earned = Calc::sumByType($userId, 'EARN', $start, $end);
        $used = Calc::sumByType($userId, 'USE', $start, $end);
        $closing = Calc::balanceUpTo($userId, $end);

        $rows = Db::all(
            "SELECT id, trans_date, trans_type, hours, remarks, source_doc
               FROM transactions
              WHERE user_id = ? AND trans_type <> 'OPENING_BAL'
                AND trans_date >= ? AND trans_date <= ?
              ORDER BY trans_date, id",
            [$userId, $start, $end]
        );

        $lines = [];
        foreach ($rows as $row) {
            $hours = (float)$row['hours'];
            $isUse = (string)$row['trans_type'] === 'USE';
            $lines[] = [
                'id'        => (int)$row['id'],
                'date'      => date('d/m/Y', strtotime((string)$row['trans_date'])),
                'type'      => (string)$row['trans_type'],
                'typeText'  => $isUse ? '補假使用 (-) Use' : '超時工作 (+) Earn',
                'hours'     => $hours,
                'signed'    => round($isUse ? -$hours : $hours, 2),
                'remarks'   => (string)$row['remarks'],
                'sourceDoc' => (string)$row['source_doc'],
            ];
        }
        if ($lines === []) {
            $lines[] = [
                'id'        => 0,
                'date'      => '',
                'type'      => '',
                'typeText'  => '',
                'hours'     => 0,
                'signed'    => 0,
                'remarks'   => '（本期沒有交易紀錄 No transactions in this period）',
                'sourceDoc' => '',
            ];
        }

        return array_merge(self::header(), [
            'kind'          => 'monthly',
            'title'         => (string)Settings::get('ReportTitle', '超時工作補假紀錄及結餘表'),
            'periodLabel'   => self::periodLabel($year, $month),
            'year'          => $year,
            'month'         => $month,
            'start'         => $start,
            'end'           => $end,
            'employeeLine'  => self::employeeLine($user),
            'cards'         => [
                'opening' => $opening,
                'earned'  => $earned,
                'used'    => $used,
                'closing' => $closing,
            ],
            'lines'         => $lines,
            'summary'       => '本期合計： 超時工作 ' . self::hours($earned) . ' 小時　補假 ' .
                               self::hours($used) . ' 小時　　期末結餘：' . self::hours($closing) . ' 小時',
            'signatures'    => self::signatures(),
        ]);
    }

    /**
     * Twelve-month statement for one employee.
     *
     * @return array<string,mixed>
     */
    public static function yearly(int $userId, int $year): array
    {
        $user = self::user($userId);
        $start = sprintf('%04d-01-01', $year);
        $end = sprintf('%04d-12-31', $year);

        $opening = Calc::balanceBefore($userId, $start);
        $earnedTotal = 0.0;
        $usedTotal = 0.0;
        $rows = [];
        for ($m = 1; $m <= 12; $m++) {
            $mStart = sprintf('%04d-%02d-01', $year, $m);
            $mEnd = date('Y-m-t', strtotime($mStart));
            $earned = Calc::sumByType($userId, 'EARN', $mStart, $mEnd);
            $used = Calc::sumByType($userId, 'USE', $mStart, $mEnd);
            $closing = Calc::balanceUpTo($userId, $mEnd);
            $earnedTotal += $earned;
            $usedTotal += $used;
            $rows[] = [
                'month'        => $m,
                'label'        => self::monthLabel($m),
                'start'        => $mStart,
                'end'          => $mEnd,
                'earnedHours'  => $earned,
                'usedHours'    => $used,
                'closingHours' => $closing,
            ];
        }
        $earnedTotal = round($earnedTotal, 2);
        $usedTotal = round($usedTotal, 2);
        $closing = Calc::balanceUpTo($userId, $end);

        return array_merge(self::header(), [
            'kind'         => 'yearly',
            'title'        => '年度超時工作補假結餘表',
            'periodLabel'  => self::periodLabel($year, 0),
            'year'         => $year,
            'start'        => $start,
            'end'          => $end,
            'employeeLine' => self::employeeLine($user),
            'cards'        => [
                'opening' => $opening,
                'earned'  => $earnedTotal,
                'used'    => $usedTotal,
                'closing' => $closing,
            ],
            'rows'         => $rows,
            'totals'       => [
                'earned'  => $earnedTotal,
                'used'    => $usedTotal,
                'closing' => $closing,
            ],
            'summary'      => '全年合計： 超時工作 ' . self::hours($earnedTotal) . ' 小時　補假 ' .
                              self::hours($usedTotal) . ' 小時　　年終結餘：' . self::hours($closing) . ' 小時',
            'signatures'   => self::signatures(),
        ]);
    }

    /**
     * All employees' opening / earned / used / current balance.
     *
     * @return array<string,mixed>
     */
    public static function balanceList(): array
    {
        $rows = Calc::allBalances(false);
        $total = 0.0;
        $items = [];
        foreach ($rows as $row) {
            $total += (float)$row['balance_hours'];
            $items[] = [
                'userId'       => (int)$row['id'],
                'username'     => (string)$row['username'],
                'fullName'     => (string)$row['full_name'],
                'post'         => (string)$row['post'],
                'section'      => (string)$row['section'],
                'role'         => (string)$row['role'],
                'roleText'     => self::roleLabel((string)$row['role']),
                'isActive'     => (int)$row['is_active'] === 1,
                'openingHours' => (float)$row['opening_hours'],
                'earnedHours'  => (float)$row['earned_hours'],
                'usedHours'    => (float)$row['used_hours'],
                'balanceHours' => (float)$row['balance_hours'],
            ];
        }

        return array_merge(self::header(), [
            'kind'       => 'balance',
            'title'      => '各職員超時補假結餘總表',
            'rows'       => $items,
            'total'      => round($total, 2),
            'signatures' => [self::signature(3)],
        ]);
    }

    /**
     * Application for overtime work (Section A data + signature blocks).
     *
     * @return array<string,mixed>
     */
    public static function otApplication(int $transId): array
    {
        $tx = self::transaction($transId);
        $user = self::user((int)$tx['user_id']);
        $hours = (float)$tx['hours'];
        $date = (string)$tx['trans_date'];
        $userId = (int)$tx['user_id'];

        $balanceBefore = Calc::balanceBeforeTransaction($userId, $date, $transId);
        $isUse = (string)$tx['trans_type'] === 'USE';
        $balanceAfter = round($balanceBefore + ($isUse ? -$hours : $hours), 2);
        $monthStart = date('Y-m-01', strtotime($date));
        $monthOt = Calc::sumByType($userId, 'EARN', $monthStart, $date);

        $normalFrom = (string)(Settings::get('NormalFrom', '09:00') ?? '09:00');
        $normalTo = (string)(Settings::get('NormalTo', '17:00') ?? '17:00');
        $from = self::clock($normalFrom);
        $to = self::addHours($from, $hours);
        $weekday = (int)date('N', strtotime($date));

        $sourceDoc = trim((string)$tx['source_doc']);
        $orderNo = $sourceDoc !== '' ? $sourceDoc : sprintf('%06d', $transId);

        return array_merge(self::header(), [
            'kind'          => 'ot-application',
            'transId'       => $transId,
            'expectedType'  => 'EARN',
            'actualType'    => (string)$tx['trans_type'],
            'typeWarning'   => $isUse ? '所選紀錄是補假使用（USE），OT 申請表通常用於超時工作（EARN）。' : null,
            'employee'      => [
                'id'       => $userId,
                'name'     => (string)$user['full_name'],
                'post'     => (string)$user['post'],
                'section'  => (string)$user['section'],
                'phone'    => (string)$user['office_phone'],
                'namePost' => (string)$user['full_name'] . '  /  ' . (string)$user['post'],
            ],
            'date'          => $date,
            'dateText'      => date('d/m/Y', strtotime($date)),
            'hours'         => $hours,
            'nature'        => (string)$tx['remarks'],
            'orderNo'       => $orderNo,
            'monthOt'       => $monthOt,
            'balanceBefore' => $balanceBefore,
            'balanceAfter'  => $balanceAfter,
            'normalFrom'    => $from,
            'normalTo'      => self::clock($normalTo),
            'from'          => $from,
            'to'            => $to,
            'weekdaySlot'   => $weekday <= 5 ? 'from ' . $from . ' to ' . $to : '',
            'saturdaySlot'  => $weekday === 6 ? 'from ' . $from . ' to ' . $to : '',
            'sundaySlot'    => $weekday === 7 ? 'from ' . $from . ' to ' . $to : '',
            'todayText'     => date('Y-m-d'),
        ]);
    }

    /**
     * Application for time-off-in-lieu (TOIL).
     *
     * @return array<string,mixed>
     */
    public static function toil(int $transId): array
    {
        $tx = self::transaction($transId);
        $user = self::user((int)$tx['user_id']);
        $hours = (float)$tx['hours'];
        $date = (string)$tx['trans_date'];
        $userId = (int)$tx['user_id'];

        $balanceBefore = Calc::balanceBeforeTransaction($userId, $date, $transId);
        $isUse = (string)$tx['trans_type'] === 'USE';
        $balanceAfter = round($balanceBefore + ($isUse ? -$hours : $hours), 2);

        $normalFrom = self::clock((string)(Settings::get('NormalFrom', '09:00') ?? '09:00'));
        $normalTo = self::clock((string)(Settings::get('NormalTo', '17:00') ?? '17:00'));
        $from = $normalFrom;
        $to = self::addHours($from, $hours);

        $sourceDoc = trim((string)$tx['source_doc']);
        $orderNo = $sourceDoc !== '' ? $sourceDoc : sprintf('%06d', $transId);

        return array_merge(self::header(), [
            'kind'          => 'toil',
            'transId'       => $transId,
            'expectedType'  => 'USE',
            'actualType'    => (string)$tx['trans_type'],
            'typeWarning'   => $isUse ? null : '所選紀錄是超時工作（EARN），補假申請表通常用於補假使用（USE）。',
            'employee'      => [
                'id'      => $userId,
                'name'    => (string)$user['full_name'],
                'post'    => (string)$user['post'],
                'section' => (string)$user['section'],
                'phone'   => (string)$user['office_phone'],
            ],
            'orderNo'       => $orderNo,
            'date'          => $date,
            'dateText'      => date('d/m/Y', strtotime($date)),
            'printDateText' => date('d/m/Y'),
            'hours'         => $hours,
            'from'          => $from,
            'to'            => $to,
            'normalFrom'    => $normalFrom,
            'normalTo'      => $normalTo,
            'balanceBefore' => $balanceBefore,
            'balanceAfter'  => $balanceAfter,
            'remarks'       => (string)$tx['remarks'],
        ]);
    }

    // -----------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------

    /**
     * @return array<string,mixed>
     */
    private static function header(): array
    {
        $user = Auth::userOrNull();
        $name = $user === null ? '—' : (string)$user['full_name'];
        $username = $user === null ? '—' : (string)$user['username'];

        return [
            'orgName'    => (string)Settings::get('OrgName', '部門名稱'),
            'orgSection' => (string)Settings::get('OrgSection', ''),
            'printedBy'  => $name . '（' . $username . '）',
            'printedOn'  => '列印日期 Printed：' . date('Y-m-d H:i') . '　列印者 Printed by：' . $name . '（' . $username . '）',
            'printedAt'  => date('c'),
        ];
    }

    /**
     * @param array<string,mixed> $user
     */
    private static function employeeLine(array $user): string
    {
        return '姓名：' . (string)$user['full_name']
            . '　職位編號：' . (string)$user['post']
            . '　部門：' . (string)$user['section']
            . '　角色：' . self::roleLabel((string)$user['role']);
    }

    /**
     * @return array<int,string>
     */
    private static function signatures(): array
    {
        return [
            self::signature(1),
            self::signature(2),
            self::signature(3),
        ];
    }

    private static function signature(int $slot): string
    {
        switch ($slot) {
            case 1:
                return '職員簽署  Staff Signature';
            case 2:
                return '覆核  Verified by (Senior Officer)';
            case 3:
                return '批准  Approved by (Manager)';
            default:
                return '';
        }
    }

    /**
     * @return array<string,mixed>
     */
    private static function user(int $userId): array
    {
        $user = Db::one('SELECT * FROM users WHERE id = ?', [$userId]);
        if ($user === null) {
            throw new ApiException('unknown_user', '找不到該職員。', 404);
        }
        return $user;
    }

    /**
     * @return array<string,mixed>
     */
    private static function transaction(int $transId): array
    {
        $tx = Db::one('SELECT * FROM transactions WHERE id = ?', [$transId]);
        if ($tx === null) {
            throw new ApiException('not_found', '找不到該交易紀錄。', 404);
        }
        return $tx;
    }

    public static function hours(float $value): string
    {
        return number_format($value, 2, '.', '');
    }

    private static function clock(string $value): string
    {
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $value, $m) !== 1) {
            return '09:00';
        }
        $hour = min(23, max(0, (int)$m[1]));
        $minute = min(59, max(0, (int)$m[2]));
        return sprintf('%02d:%02d', $hour, $minute);
    }

    private static function addHours(string $clock, float $hours): string
    {
        [$h, $m] = array_map('intval', explode(':', $clock));
        $total = (int)round($h * 60 + $m + $hours * 60);
        $total %= 1440;
        if ($total < 0) {
            $total += 1440;
        }
        return sprintf('%02d:%02d', intdiv($total, 60), $total % 60);
    }
}

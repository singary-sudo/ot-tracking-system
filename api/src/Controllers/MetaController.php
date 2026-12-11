<?php
declare(strict_types=1);

namespace OT\Controllers;

use OT\Core\Auth;
use OT\Core\Calc;
use OT\Core\Db;
use OT\Core\Http;
use OT\Core\Input;
use OT\Core\Settings;

final class MetaController
{
    public function health(): void
    {
        $dbOk = true;
        $dbError = null;
        try {
            Db::scalar('SELECT 1');
        } catch (\Throwable $e) {
            $dbOk = false;
            $dbError = $e->getMessage();
        }

        Http::json([
            'ok'         => $dbOk,
            'service'    => 'ot-tracking-api',
            'version'    => Settings::get('AppVersion', '2.0.0'),
            'php'        => PHP_VERSION,
            'database'   => $dbOk ? 'connected' : 'unavailable',
            'dbError'    => $dbOk ? null : $dbError,
            'serverTime' => date('c'),
            'timezone'   => date_default_timezone_get(),
        ], $dbOk ? 200 : 503);
    }

    public function bootstrap(): void
    {
        $user = Auth::requireUser();
        $role = (string)$user['role'];
        $canViewAll = Auth::canViewAll($role);

        $years = [];
        $rows = Db::all(
            "SELECT DISTINCT YEAR(trans_date) AS y FROM transactions
              WHERE trans_date > '1901-01-01' ORDER BY y DESC"
        );
        foreach ($rows as $row) {
            $years[] = (int)$row['y'];
        }
        $currentYear = (int)date('Y');
        if (!in_array($currentYear, $years, true)) {
            $years[] = $currentYear;
        }
        rsort($years);

        if ($canViewAll) {
            $employees = Db::all(
                'SELECT id, username, full_name, role, post, section FROM users WHERE is_active = 1 ORDER BY full_name'
            );
        } else {
            $employees = [[
                'id'        => (int)$user['id'],
                'username'  => (string)$user['username'],
                'full_name' => (string)$user['full_name'],
                'role'      => $role,
                'post'      => (string)$user['post'],
                'section'   => (string)$user['section'],
            ]];
        }

        Http::json([
            'ok'         => true,
            'user'       => Auth::publicUser($user),
            'settings'   => Settings::publicSettings(),
            'canViewAll' => $canViewAll,
            'isManager'  => $role === Auth::ROLE_MGR,
            'employees'  => array_map(static function (array $row): array {
                return [
                    'id'       => (int)$row['id'],
                    'username' => (string)$row['username'],
                    'fullName' => (string)$row['full_name'],
                    'role'     => (string)$row['role'],
                    'post'     => (string)$row['post'],
                    'section'  => (string)$row['section'],
                ];
            }, $employees),
            'years'            => $years,
            'roles'            => Auth::ROLES,
            'adminPasswordSet' => (Settings::get('OpeningBalancePwdHash', '') ?? '') !== '',
        ]);
    }

    public function me(): void
    {
        $user = Auth::requireUser();
        $totals = Calc::totals((int)$user['id']);
        Http::json([
            'ok'     => true,
            'user'   => Auth::publicUser($user),
            'totals' => $totals,
        ]);
    }

    public function balances(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        if ($canViewAll) {
            $rows = Calc::allBalances(false);
        } else {
            $rows = Calc::allBalances(false);
            $rows = array_values(array_filter($rows, static function (array $row) use ($user): bool {
                return (int)$row['id'] === (int)$user['id'];
            }));
        }

        $total = 0.0;
        foreach ($rows as $row) {
            if ((int)$row['is_active'] === 1) {
                $total += (float)$row['balance_hours'];
            }
        }

        Http::json([
            'ok'        => true,
            'canViewAll'=> $canViewAll,
            'rows'      => array_map([self::class, 'mapBalanceRow'], $rows),
            'total'     => round($total, 2),
            'asOf'      => date('Y-m-d H:i'),
        ]);
    }

    public function monthlySummary(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        $year = Input::year($_GET);
        $month = Input::month($_GET);
        if ($year === null || $month === null) {
            throw new \OT\Core\ApiException('invalid_period', '請選擇年份及月份。', 422);
        }
        $targetId = Input::int($_GET, 'userId', 0);
        if (!$canViewAll) {
            $targetId = (int)$user['id'];
        }
        $this->assertUserAllowed($user, $canViewAll, $targetId);

        $start = sprintf('%04d-%02d-01', $year, $month);
        $end = date('Y-m-t', strtotime($start));
        $rows = Calc::periodSummary($start, $end);
        if ($targetId > 0) {
            $rows = array_values(array_filter($rows, static function (array $row) use ($targetId): bool {
                return (int)$row['id'] === $targetId;
            }));
        }

        Http::json([
            'ok'     => true,
            'period' => ['year' => $year, 'month' => $month, 'start' => $start, 'end' => $end],
            'rows'   => $this->mapSummaryRows($rows),
            'totals' => $this->sumRows($rows),
        ]);
    }

    public function yearlySummary(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        $year = Input::year($_GET);
        if ($year === null) {
            throw new \OT\Core\ApiException('invalid_period', '請選擇年份。', 422);
        }
        $targetId = Input::int($_GET, 'userId', 0);
        if (!$canViewAll) {
            $targetId = (int)$user['id'];
        }
        $this->assertUserAllowed($user, $canViewAll, $targetId);

        $start = sprintf('%04d-01-01', $year);
        $end = sprintf('%04d-12-31', $year);
        $rows = Calc::periodSummary($start, $end);
        if ($targetId > 0) {
            $rows = array_values(array_filter($rows, static function (array $row) use ($targetId): bool {
                return (int)$row['id'] === $targetId;
            }));
        }

        Http::json([
            'ok'     => true,
            'period' => ['year' => $year, 'start' => $start, 'end' => $end],
            'rows'   => $this->mapSummaryRows($rows),
            'totals' => $this->sumRows($rows),
        ]);
    }

    /**
     * @param array<string,mixed> $user
     */
    private function assertUserAllowed(array $user, bool $canViewAll, int $targetId): void
    {
        if ($targetId > 0 && !$canViewAll && $targetId !== (int)$user['id']) {
            throw new \OT\Core\ApiException('forbidden', '你只可以查閱自己的紀錄。', 403);
        }
    }

    /**
     * @param array<int,array<string,mixed>> $rows
     * @return array<int,array<string,mixed>>
     */
    private function mapSummaryRows(array $rows): array
    {
        return array_map(static function (array $row): array {
            return [
                'userId'       => (int)$row['id'],
                'username'     => (string)$row['username'],
                'fullName'     => (string)$row['full_name'],
                'role'         => (string)$row['role'],
                'post'         => (string)$row['post'],
                'section'      => (string)$row['section'],
                'openingHours' => (float)$row['opening_hours'],
                'earnedHours'  => (float)$row['earned_hours'],
                'usedHours'    => (float)$row['used_hours'],
                'closingHours' => (float)$row['closing_hours'],
            ];
        }, $rows);
    }

    /**
     * @param array<int,array<string,mixed>> $rows
     * @return array<string,float>
     */
    private function sumRows(array $rows): array
    {
        $totals = ['opening' => 0.0, 'earned' => 0.0, 'used' => 0.0, 'closing' => 0.0];
        foreach ($rows as $row) {
            $totals['opening'] += (float)$row['opening_hours'];
            $totals['earned'] += (float)$row['earned_hours'];
            $totals['used'] += (float)$row['used_hours'];
            $totals['closing'] += (float)$row['closing_hours'];
        }
        foreach ($totals as $key => $value) {
            $totals[$key] = round($value, 2);
        }
        return $totals;
    }

    /**
     * @param array<string,mixed> $row
     * @return array<string,mixed>
     */
    public static function mapBalanceRow(array $row): array
    {
        return [
            'userId'       => (int)$row['id'],
            'username'     => (string)$row['username'],
            'fullName'     => (string)$row['full_name'],
            'role'         => (string)$row['role'],
            'post'         => (string)$row['post'],
            'section'      => (string)$row['section'],
            'officePhone'  => (string)$row['office_phone'],
            'isActive'     => (int)$row['is_active'] === 1,
            'openingHours' => (float)$row['opening_hours'],
            'earnedHours'  => (float)$row['earned_hours'],
            'usedHours'    => (float)$row['used_hours'],
            'balanceHours' => (float)$row['balance_hours'],
        ];
    }
}

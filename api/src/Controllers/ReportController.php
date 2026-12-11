<?php
declare(strict_types=1);

namespace OT\Controllers;

use OT\Core\ApiException;
use OT\Core\Auth;
use OT\Core\Db;
use OT\Core\Http;
use OT\Core\Input;
use OT\Core\ReportBuilder;

final class ReportController
{
    public function monthly(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        $year = Input::year($_GET);
        $month = Input::month($_GET);
        $targetId = Input::int($_GET, 'userId', 0);
        if ($year === null || $month === null) {
            throw new ApiException('invalid_period', '請選擇年份及月份。', 422);
        }
        if (!$canViewAll) {
            $targetId = (int)$user['id'];
        }
        if ($targetId <= 0) {
            throw new ApiException('employee_required', '請先選擇一位職員，再列印個人報表。', 422);
        }

        Http::json([
            'ok'     => true,
            'report' => ReportBuilder::monthly($targetId, $year, $month),
        ]);
    }

    public function yearly(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        $year = Input::year($_GET);
        $targetId = Input::int($_GET, 'userId', 0);
        if ($year === null) {
            throw new ApiException('invalid_period', '請選擇年份。', 422);
        }
        if (!$canViewAll) {
            $targetId = (int)$user['id'];
        }
        if ($targetId <= 0) {
            throw new ApiException('employee_required', '請先選擇一位職員，再列印個人報表。', 422);
        }

        Http::json([
            'ok'     => true,
            'report' => ReportBuilder::yearly($targetId, $year),
        ]);
    }

    public function balanceList(): void
    {
        Auth::requireUser();
        Http::json([
            'ok'     => true,
            'report' => ReportBuilder::balanceList(),
        ]);
    }

    public function otApplication(array $params): void
    {
        $user = Auth::requireUser();
        $transId = (int)($params['id'] ?? 0);
        $this->assertTransactionAllowed($user, $transId);

        Http::json([
            'ok'     => true,
            'report' => ReportBuilder::otApplication($transId),
        ]);
    }

    public function toil(array $params): void
    {
        $user = Auth::requireUser();
        $transId = (int)($params['id'] ?? 0);
        $this->assertTransactionAllowed($user, $transId);

        Http::json([
            'ok'     => true,
            'report' => ReportBuilder::toil($transId),
        ]);
    }

    /**
     * @param array<string,mixed> $user
     */
    private function assertTransactionAllowed(array $user, int $transId): void
    {
        if ($transId <= 0) {
            throw new ApiException('invalid_id', '紀錄編號不正確。', 422);
        }
        if (Auth::canViewAll((string)$user['role'])) {
            return;
        }
        $owner = (int)Db::scalar('SELECT user_id FROM transactions WHERE id = ?', [$transId]);
        if ($owner !== (int)$user['id']) {
            throw new ApiException('forbidden', '你只可以列印自己的申請表。', 403);
        }
    }
}

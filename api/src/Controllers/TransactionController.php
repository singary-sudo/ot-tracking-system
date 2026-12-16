<?php
declare(strict_types=1);

namespace OT\Controllers;

use OT\Core\ApiException;
use OT\Core\Audit;
use OT\Core\Auth;
use OT\Core\Calc;
use OT\Core\Db;
use OT\Core\Http;
use OT\Core\Input;

final class TransactionController
{
    public function index(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);

        $year = Input::year($_GET);
        $month = Input::month($_GET);
        $targetId = Input::int($_GET, 'userId', 0);
        if (!$canViewAll) {
            $targetId = (int)$user['id'];
        } elseif ($targetId < 0) {
            $targetId = 0;
        }

        $type = Input::str($_GET, 'type', '', 20);
        if ($type !== '') {
            Input::oneOf($type, ['EARN', 'USE', 'OPENING_BAL'], 'type');
        }
        $role = Input::str($_GET, 'role', '', 30);
        if ($role !== '') {
            Input::oneOf($role, Auth::ROLES, 'role');
        }
        $search = Input::str($_GET, 'q', '', 100);
        [$page, $pageSize] = Input::page($_GET);

        $where = ['1 = 1'];
        $params = [];

        if ($targetId > 0) {
            $where[] = 't.user_id = ?';
            $params[] = $targetId;
        }
        if ($year !== null) {
            $where[] = 'YEAR(t.trans_date) = ?';
            $params[] = $year;
        }
        if ($month !== null) {
            $where[] = 'MONTH(t.trans_date) = ?';
            $params[] = $month;
        }
        if ($type !== '') {
            $where[] = 't.trans_type = ?';
            $params[] = $type;
        }
        if ($role !== '' && $canViewAll) {
            $where[] = 'u.role = ?';
            $params[] = $role;
        }
        if ($search !== '') {
            $where[] = '(t.remarks LIKE ? OR t.source_doc LIKE ? OR u.full_name LIKE ? OR u.username LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like);
        }

        $whereSql = implode(' AND ', $where);

        $total = (int)Db::scalar(
            "SELECT COUNT(*) FROM transactions t INNER JOIN users u ON u.id = t.user_id WHERE {$whereSql}",
            $params
        );

        $sums = Db::one(
            "SELECT
               COALESCE(SUM(CASE WHEN t.trans_type = 'OPENING_BAL' THEN t.hours ELSE 0 END), 0) AS opening,
               COALESCE(SUM(CASE WHEN t.trans_type = 'EARN' THEN t.hours ELSE 0 END), 0) AS earned,
               COALESCE(SUM(CASE WHEN t.trans_type = 'USE'  THEN t.hours ELSE 0 END), 0) AS used,
               COALESCE(SUM(CASE WHEN t.trans_type = 'USE'  THEN -t.hours ELSE t.hours END), 0) AS net
             FROM transactions t INNER JOIN users u ON u.id = t.user_id
             WHERE {$whereSql}",
            $params
        ) ?? ['opening' => 0, 'earned' => 0, 'used' => 0, 'net' => 0];

        $offset = ($page - 1) * $pageSize;
        $rows = Db::all(
            "SELECT t.id, t.user_id, t.trans_date, t.trans_type, t.hours, t.remarks, t.source_doc,
                    t.created_by, t.created_at, u.full_name, u.username, u.role
               FROM transactions t INNER JOIN users u ON u.id = t.user_id
              WHERE {$whereSql}
              ORDER BY t.trans_date DESC, t.id DESC
              LIMIT {$pageSize} OFFSET {$offset}",
            $params
        );

        Http::json([
            'ok'       => true,
            'items'    => array_map([self::class, 'mapRow'], $rows),
            'page'     => $page,
            'pageSize' => $pageSize,
            'total'    => $total,
            'summary'  => [
                'count'        => $total,
                'openingHours' => round((float)$sums['opening'], 2),
                'earnedHours'  => round((float)$sums['earned'], 2),
                'usedHours'    => round((float)$sums['used'], 2),
                'netHours'     => round((float)$sums['net'], 2),
            ],
        ]);
    }

    public function create(): void
    {
        $user = Auth::requireUser();
        $canViewAll = Auth::canViewAll((string)$user['role']);
        $body = Http::body();

        $targetId = Input::int($body, 'userId', (int)$user['id']);
        if ($targetId <= 0) {
            $targetId = (int)$user['id'];
        }
        if (!$canViewAll && $targetId !== (int)$user['id']) {
            throw new ApiException('forbidden', '你只可以記錄自己的超時工作／補假。', 403);
        }

        $target = Db::one('SELECT id, full_name, is_active FROM users WHERE id = ?', [$targetId]);
        if ($target === null) {
            throw new ApiException('unknown_user', '找不到該職員。', 404);
        }
        if ((int)$target['is_active'] !== 1) {
            throw new ApiException('inactive_user', '該職員的帳戶已停用，不能新增紀錄。', 422);
        }

        $transDate = Input::date($body, 'transDate');
        $transType = Input::str($body, 'transType', '', 20);
        Input::oneOf($transType, ['EARN', 'USE'], 'transType');

        $hours = Input::hours((string)($body['hours'] ?? ''), false, 60.0);
        if (abs($hours * 2 - round($hours * 2)) > 0.00001) {
            throw new ApiException('invalid_hours', '時數必須以 30 分鐘（0.5 小時）為單位。', 422);
        }
        $remarks = Input::str($body, 'remarks', '', 500);
        $sourceDoc = Input::str($body, 'sourceDoc', '', 50);

        $id = Db::transaction(static function () use ($targetId, $transDate, $transType, $hours, $remarks, $sourceDoc, $user): int {
            if ($transType === 'EARN') {
                $monthStart = substr($transDate, 0, 7) . '-01';
                $nextMonth = date('Y-m-d', strtotime($monthStart . ' +1 month'));
                $already = (float) Db::scalar(
                    "SELECT COALESCE(SUM(hours), 0) FROM transactions
                     WHERE user_id = ? AND trans_type = 'EARN' AND trans_date >= ? AND trans_date < ?",
                    [$targetId, $monthStart, $nextMonth]
                );
                if (round($already + $hours, 2) > 60.0) {
                    $remaining = max(0.0, round(60.0 - $already, 2));
                    throw new ApiException(
                        'monthly_ot_cap',
                        '本月超時工作已達 60 小時上限，尚餘 ' . number_format($remaining, 1, '.', '') . ' 小時，不能儲存。經理亦不能超額。',
                        422
                    );
                }
            }
            Db::exec(
                'INSERT INTO transactions (user_id, trans_date, trans_type, hours, remarks, source_doc, created_by, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
                [$targetId, $transDate, $transType, $hours, $remarks, $sourceDoc, (string)$user['username']]
            );
            $newId = Db::lastId();
            Audit::log(
                'OT_' . $transType,
                'UserID=' . $targetId . '; hours=' . number_format($hours, 2, '.', '') . '; date=' . $transDate,
                (string)$user['username']
            );
            return $newId;
        });

        $row = Db::one(
            'SELECT t.*, u.full_name, u.username, u.role FROM transactions t INNER JOIN users u ON u.id = t.user_id WHERE t.id = ?',
            [$id]
        );

        Http::json([
            'ok'          => true,
            'item'        => $row === null ? null : self::mapRow($row),
            'balance'     => Calc::currentBalance($targetId),
            'suggestForm' => $transType === 'EARN' ? 'ot-application' : 'toil',
            'message'     => '已儲存：' . ($transType === 'EARN' ? '超時工作 (+)' : '補假使用 (-)') . ' ' . $hours . ' 小時。',
        ], 201);
    }

    public function delete(array $params): void
    {
        $user = Auth::requireManager();
        $id = (int)($params['id'] ?? 0);
        if ($id <= 0) {
            throw new ApiException('invalid_id', '紀錄編號不正確。', 422);
        }

        $row = Db::one('SELECT id, user_id, trans_type, hours, trans_date FROM transactions WHERE id = ?', [$id]);
        if ($row === null) {
            throw new ApiException('not_found', '找不到該紀錄。', 404);
        }
        if ((string)$row['trans_type'] === 'OPENING_BAL') {
            throw new ApiException('protected_record', '期初結餘請在「期初結餘」頁面修改，不能直接刪除。', 422);
        }

        Db::exec('DELETE FROM transactions WHERE id = ?', [$id]);
        Audit::log('OT_DELETE', 'TransID=' . $id . '; user=' . $row['user_id'] . '; type=' . $row['trans_type'], (string)$user['username']);

        Http::json([
            'ok'      => true,
            'message' => '紀錄已刪除。',
            'balance' => Calc::currentBalance((int)$row['user_id']),
        ]);
    }

    /**
     * @param array<string,mixed> $row
     * @return array<string,mixed>
     */
    public static function mapRow(array $row): array
    {
        $type = (string)$row['trans_type'];
        $hours = (float)$row['hours'];
        $signed = $type === 'USE' ? -$hours : $hours;

        return [
            'id'         => (int)$row['id'],
            'userId'     => (int)$row['user_id'],
            'fullName'   => (string)($row['full_name'] ?? ''),
            'username'   => (string)($row['username'] ?? ''),
            'role'       => (string)($row['role'] ?? ''),
            'date'       => (string)$row['trans_date'],
            'type'       => $type,
            'typeText'   => self::typeText($type),
            'hours'      => $hours,
            'signed'     => round($signed, 2),
            'remarks'    => (string)$row['remarks'],
            'sourceDoc'  => (string)$row['source_doc'],
            'createdBy'  => (string)$row['created_by'],
            'createdAt'  => (string)$row['created_at'],
        ];
    }

    private static function typeText(string $type): string
    {
        if ($type === 'EARN') {
            return '超時工作 (+) Earn';
        }
        if ($type === 'USE') {
            return '補假使用 (-) Use';
        }
        return '期初結餘 Opening';
    }
}

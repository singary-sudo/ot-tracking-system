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
use OT\Core\Password;
use OT\Core\Settings;

final class AdminController
{
    public function verifyPassword(): void
    {
        $user = Auth::requireUser();
        $body = Http::body();
        $password = (string)($body['password'] ?? '');
        $username = (string)$user['username'];

        $fails = (int)Db::scalar(
            "SELECT COUNT(*) FROM audit_log
              WHERE action = 'ADMIN_PWD_FAIL' AND username = ? AND log_date > (NOW() - INTERVAL 15 MINUTE)",
            [$username]
        );
        if ($fails >= 10) {
            throw new ApiException('too_many_attempts', '管理密碼嘗試次數過多，請 15 分鐘後再試。', 429);
        }

        if ($password === '' || !Settings::verifyAdminPassword($password)) {
            Audit::log('ADMIN_PWD_FAIL', 'opening balance attempt', $username);
            throw new ApiException('invalid_admin_password', '管理密碼不正確，操作已取消。', 401);
        }

        Audit::log('ADMIN_PWD_OK', 'opening balance unlocked', $username);
        Http::json(['ok' => true, 'message' => '管理密碼正確。']);
    }

    public function openingBalances(): void
    {
        $user = Auth::requireUser();
        $adminPassword = Http::header('X-Admin-Password');
        if (!Settings::verifyAdminPassword($adminPassword)) {
            Audit::log('ADMIN_PWD_FAIL', 'opening balance list attempt', (string)$user['username']);
            throw new ApiException('invalid_admin_password', '管理密碼不正確，操作已取消。', 401);
        }

        $rows = Db::all(
            "SELECT id, username, full_name, role, post, section, office_phone
               FROM users WHERE is_active = 1 ORDER BY full_name"
        );

        $items = [];
        foreach ($rows as $row) {
            $items[] = [
                'userId'       => (int)$row['id'],
                'username'     => (string)$row['username'],
                'fullName'     => (string)$row['full_name'],
                'role'         => (string)$row['role'],
                'post'         => (string)$row['post'],
                'section'      => (string)$row['section'],
                'openingHours' => Calc::openingBalance((int)$row['id']),
                'currentHours' => Calc::currentBalance((int)$row['id']),
            ];
        }

        Http::json([
            'ok'    => true,
            'items' => $items,
        ]);
    }

    public function setOpeningBalance(array $params): void
    {
        $user = Auth::requireUser();
        $id = (int)($params['id'] ?? 0);
        $body = Http::body();
        $adminPassword = Http::header('X-Admin-Password');
        if ($adminPassword === '') {
            $adminPassword = (string)($body['adminPassword'] ?? '');
        }

        if (!Settings::verifyAdminPassword($adminPassword)) {
            Audit::log('ADMIN_PWD_FAIL', 'opening balance attempt', (string)$user['username']);
            throw new ApiException('invalid_admin_password', '管理密碼不正確，操作已取消。', 401);
        }

        if ($id <= 0) {
            throw new ApiException('invalid_id', '職員編號不正確。', 422);
        }
        $target = Db::one('SELECT id, full_name FROM users WHERE id = ?', [$id]);
        if ($target === null) {
            throw new ApiException('not_found', '找不到該職員。', 404);
        }

        $hours = Input::hours((string)($body['hours'] ?? ''), true);
        $remarks = Input::str($body, 'remarks', '', 200);
        $oldOpening = Calc::openingBalance($id);

        Db::transaction(static function () use ($id, $hours, $remarks, $user): void {
            Db::exec(
                "DELETE FROM transactions WHERE user_id = ? AND trans_type = 'OPENING_BAL'",
                [$id]
            );
            if (abs($hours) > 0.0001) {
                Db::exec(
                    "INSERT INTO transactions (user_id, trans_date, trans_type, hours, remarks, source_doc, created_by, created_at)
                     VALUES (?, '1900-01-01', 'OPENING_BAL', ?, ?, '', ?, NOW())",
                    [$id, $hours, '期初結餘：' . $remarks, (string)$user['username']]
                );
            }
        });

        Audit::log(
            'OPENING_BAL_SET',
            'UserID=' . $id . '; old=' . number_format($oldOpening, 2, '.', '') .
            '; new=' . number_format($hours, 2, '.', ''),
            (string)$user['username']
        );

        Http::json([
            'ok'           => true,
            'userId'       => $id,
            'openingHours' => Calc::openingBalance($id),
            'currentHours' => Calc::currentBalance($id),
            'message'      => '期初結餘已更新。',
        ]);
    }

    public function getConfig(): void
    {
        Auth::requireManager();
        Http::json([
            'ok'               => true,
            'settings'         => Settings::publicSettings(),
            'adminPasswordSet' => (Settings::get('OpeningBalancePwdHash', '') ?? '') !== '',
        ]);
    }

    public function saveConfig(): void
    {
        $actor = Auth::requireManager();
        $body = Http::body();

        $orgName = Input::str($body, 'orgName', '', 120);
        $orgSection = Input::str($body, 'orgSection', '', 120);
        $reportTitle = Input::str($body, 'reportTitle', '', 120);
        $minLength = Input::int($body, 'minPasswordLength', 8);
        $adminPassword = (string)($body['adminPassword'] ?? '');
        $adminConfirm = (string)($body['adminPasswordConfirm'] ?? $adminPassword);

        if ($orgName === '') {
            throw new ApiException('invalid_input', '請輸入部門名稱。', 422);
        }
        if ($minLength < 6 || $minLength > 32) {
            throw new ApiException('invalid_input', '密碼最短長度必須為 6–32。', 422);
        }

        Settings::set('OrgName', $orgName, 'Department name on report header');
        Settings::set('OrgSection', $orgSection, 'Section on report header');
        Settings::set('ReportTitle', $reportTitle !== '' ? $reportTitle : '超時工作補假紀錄及結餘表', 'Report headline');
        Settings::set('MinPasswordLength', (string)$minLength, 'Minimum password length');

        if ($adminPassword !== '') {
            if (mb_strlen($adminPassword) < 6) {
                throw new ApiException('weak_password', '管理密碼最少 6 個字元。', 422);
            }
            if ($adminPassword !== $adminConfirm) {
                throw new ApiException('password_mismatch', '兩次輸入的管理密碼不一致。', 422);
            }
            Settings::setAdminPassword($adminPassword);
            Audit::log('ADMIN_PWD_SET', 'opening balance password changed', (string)$actor['username']);
        }

        Audit::log('CONFIG_SAVE', 'org=' . $orgName, (string)$actor['username']);

        Http::json([
            'ok'       => true,
            'settings' => Settings::publicSettings(),
            'message'  => $adminPassword !== '' ? '設定已儲存，管理密碼亦已更新。' : '設定已儲存。',
        ]);
    }
}

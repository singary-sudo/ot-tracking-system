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

final class UserController
{
    public function index(): void
    {
        Auth::requireManager();
        Http::json(['ok' => true, 'items' => $this->listUsers()]);
    }

    public function show(array $params): void
    {
        Auth::requireManager();
        $id = (int)($params['id'] ?? 0);
        $user = $this->find($id);
        Http::json(['ok' => true, 'user' => $this->mapUser($user)]);
    }

    public function store(): void
    {
        $actor = Auth::requireManager();
        $body = Http::body();

        $username = Input::str($body, 'username', '', 50);
        $fullName = Input::str($body, 'fullName', '', 100);
        $role = Input::str($body, 'role', Auth::ROLE_OFFICER, 30);
        $post = Input::str($body, 'post', '', 50);
        $section = Input::str($body, 'section', '', 100);
        $phone = Input::str($body, 'officePhone', '', 30);
        $password = (string)($body['password'] ?? '');
        $active = Input::bool($body, 'isActive', true);

        $this->validateIdentity($username, $fullName, $role);
        if ($password === '') {
            throw new ApiException('password_required', '新使用者必須設定密碼。', 422);
        }
        $error = Password::strengthError($password, Settings::minPasswordLength());
        if ($error !== null) {
            throw new ApiException('weak_password', $error, 422);
        }
        if (Db::scalar('SELECT COUNT(*) FROM users WHERE username = ?', [$username]) > 0) {
            throw new ApiException('duplicate_username', '此使用者名稱已被使用。', 409);
        }

        Db::exec(
            'INSERT INTO users (username, full_name, password_hash, password_salt, password_algo, role, post, section, office_phone, is_active, created_at)
             VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, NOW())',
            [
                $username, $fullName, Password::hash($password), Password::ALGO_MODERN,
                $role, $post, $section, $phone, $active ? 1 : 0,
            ]
        );
        $id = Db::lastId();
        Audit::log('USER_ADD', $username . ' / ' . $role, (string)$actor['username']);

        Http::json(['ok' => true, 'user' => $this->mapUser($this->find($id))], 201);
    }

    public function update(array $params): void
    {
        $actor = Auth::requireManager();
        $id = (int)($params['id'] ?? 0);
        $existing = $this->find($id);
        $body = Http::body();

        $username = Input::str($body, 'username', (string)$existing['username'], 50);
        $fullName = Input::str($body, 'fullName', (string)$existing['full_name'], 100);
        $role = Input::str($body, 'role', (string)$existing['role'], 30);
        $post = Input::str($body, 'post', (string)$existing['post'], 50);
        $section = Input::str($body, 'section', (string)$existing['section'], 100);
        $phone = Input::str($body, 'officePhone', (string)$existing['office_phone'], 30);
        $active = Input::bool($body, 'isActive', (int)$existing['is_active'] === 1);
        $password = (string)($body['password'] ?? '');

        $this->validateIdentity($username, $fullName, $role);

        if ($id === (int)$actor['id'] && !$active) {
            throw new ApiException('self_deactivate', '不可以停用自己的帳戶。', 422);
        }
        if ((int)$existing['is_active'] === 1 && !$active && (string)$existing['role'] === Auth::ROLE_MGR) {
            $this->assertAnotherManager($id);
        }
        if ((string)$existing['role'] === Auth::ROLE_MGR && $role !== Auth::ROLE_MGR) {
            $this->assertAnotherManager($id);
        }
        if (Db::scalar('SELECT COUNT(*) FROM users WHERE username = ? AND id <> ?', [$username, $id]) > 0) {
            throw new ApiException('duplicate_username', '此使用者名稱已被使用。', 409);
        }

        $passwordError = null;
        if ($password !== '') {
            $passwordError = Password::strengthError($password, Settings::minPasswordLength());
            if ($passwordError !== null) {
                throw new ApiException('weak_password', $passwordError, 422);
            }
        }

        Db::exec(
            'UPDATE users SET username = ?, full_name = ?, role = ?, post = ?, section = ?, office_phone = ?, is_active = ?, updated_at = NOW()
              WHERE id = ?',
            [$username, $fullName, $role, $post, $section, $phone, $active ? 1 : 0, $id]
        );
        Audit::log('USER_EDIT', $username . ' / ' . $role, (string)$actor['username']);

        if ($password !== '') {
            Db::exec(
                'UPDATE users SET password_hash = ?, password_salt = NULL, password_algo = ?, must_change_pwd = 0 WHERE id = ?',
                [Password::hash($password), Password::ALGO_MODERN, $id]
            );
            Audit::log('USER_PWD_RESET', $username, (string)$actor['username']);
        }

        Http::json(['ok' => true, 'user' => $this->mapUser($this->find($id))]);
    }

    public function toggle(array $params): void
    {
        $actor = Auth::requireManager();
        $id = (int)($params['id'] ?? 0);
        $user = $this->find($id);

        if ($id === (int)$actor['id']) {
            throw new ApiException('self_deactivate', '不可以停用自己的帳戶。', 422);
        }
        $active = (int)$user['is_active'] === 1;
        if ($active && (string)$user['role'] === Auth::ROLE_MGR) {
            $this->assertAnotherManager($id);
        }

        Db::exec('UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?', [$active ? 0 : 1, $id]);
        Audit::log('USER_TOGGLE', 'UserID=' . $id . ' active=' . ($active ? 'false' : 'true'), (string)$actor['username']);

        Http::json([
            'ok'      => true,
            'user'    => $this->mapUser($this->find($id)),
            'message' => $active ? '帳戶已停用。' : '帳戶已啟用。',
        ]);
    }

    public function resetPassword(array $params): void
    {
        $actor = Auth::requireManager();
        $id = (int)($params['id'] ?? 0);
        $user = $this->find($id);
        $body = Http::body();
        $password = (string)($body['newPassword'] ?? '');

        $error = Password::strengthError($password, Settings::minPasswordLength());
        if ($error !== null) {
            throw new ApiException('weak_password', $error, 422);
        }

        Db::exec(
            'UPDATE users SET password_hash = ?, password_salt = NULL, password_algo = ?, must_change_pwd = 1, updated_at = NOW() WHERE id = ?',
            [Password::hash($password), Password::ALGO_MODERN, $id]
        );
        Audit::log('USER_PWD_RESET', (string)$user['username'], (string)$actor['username']);

        Http::json(['ok' => true, 'message' => '密碼已重設，使用者下次登入後應自行更改。']);
    }

    // -----------------------------------------------------------------

    private function validateIdentity(string $username, string $fullName, string $role): void
    {
        if (strlen($username) < 3 || strlen($username) > 50) {
            throw new ApiException('invalid_username', '使用者名稱長度必須為 3–50 個字元。', 422);
        }
        if (preg_match('/^[A-Za-z0-9._-]+$/', $username) !== 1) {
            throw new ApiException('invalid_username', '使用者名稱只可以用英文字母、數字、點、底線及連字號。', 422);
        }
        if ($fullName === '') {
            throw new ApiException('invalid_name', '請輸入姓名。', 422);
        }
        if (!in_array($role, Auth::ROLES, true)) {
            throw new ApiException('invalid_role', '角色不正確。', 422);
        }
    }

    private function assertAnotherManager(int $excludeId): void
    {
        $count = (int)Db::scalar(
            'SELECT COUNT(*) FROM users WHERE role = ? AND is_active = 1 AND id <> ?',
            [Auth::ROLE_MGR, $excludeId]
        );
        if ($count < 1) {
            throw new ApiException('last_manager', '系統必須保留最少一位啟用中的經理。', 422);
        }
    }

    /**
     * @return array<string,mixed>
     */
    private function find(int $id): array
    {
        if ($id <= 0) {
            throw new ApiException('invalid_id', '使用者編號不正確。', 422);
        }
        $user = Db::one('SELECT * FROM users WHERE id = ?', [$id]);
        if ($user === null) {
            throw new ApiException('not_found', '找不到該使用者。', 404);
        }
        return $user;
    }

    /**
     * @return array<int,array<string,mixed>>
     */
    private function listUsers(): array
    {
        $rows = Db::all(
            "SELECT u.id, u.username, u.full_name, u.role, u.post, u.section, u.office_phone,
                    u.is_active, u.must_change_pwd, u.remarks, u.last_login, u.created_at,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'OPENING_BAL' THEN t.hours ELSE 0 END), 0) AS opening_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'EARN' THEN t.hours ELSE 0 END), 0) AS earned_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'USE' THEN t.hours ELSE 0 END), 0) AS used_hours,
                    COALESCE(SUM(CASE WHEN t.trans_type = 'USE' THEN -t.hours ELSE t.hours END), 0) AS balance_hours
               FROM users u
               LEFT JOIN transactions t ON t.user_id = u.id
              GROUP BY u.id, u.username, u.full_name, u.role, u.post, u.section, u.office_phone,
                       u.is_active, u.must_change_pwd, u.remarks, u.last_login, u.created_at
              ORDER BY u.is_active DESC, u.full_name"
        );

        return array_map(function (array $row): array {
            $data = $this->mapUser($row);
            $data['balance'] = [
                'opening' => round((float)$row['opening_hours'], 2),
                'earned'  => round((float)$row['earned_hours'], 2),
                'used'    => round((float)$row['used_hours'], 2),
                'balance' => round((float)$row['balance_hours'], 2),
            ];
            return $data;
        }, $rows);
    }

    /**
     * @param array<string,mixed> $user
     * @return array<string,mixed>
     */
    private function mapUser(array $user): array
    {
        $data = Auth::publicUser($user);
        $data['remarks'] = $user['remarks'] ?? null;
        if (!isset($data['balance'])) {
            $data['balance'] = Calc::totals((int)$user['id']);
        }
        return $data;
    }
}

<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Bearer-token authentication (HS256 JWT, implemented without dependencies).
 */
final class Auth
{
    public const ROLE_MGR = 'Mgr';
    public const ROLE_SENIOR = 'Senior Officer';
    public const ROLE_OFFICER = 'Officer';
    public const ROLE_CLERK = 'Clerk';

    /** @var array<int,string> */
    public const ROLES = [self::ROLE_MGR, self::ROLE_SENIOR, self::ROLE_OFFICER, self::ROLE_CLERK];

    private const RANK = [
        self::ROLE_CLERK    => 1,
        self::ROLE_OFFICER  => 2,
        self::ROLE_SENIOR   => 3,
        self::ROLE_MGR      => 4,
    ];

    private static string $secret = '';
    private static int $ttl = 43200;

    /** @var array<string,mixed>|null */
    private static ?array $current = null;
    private static bool $loaded = false;

    /** @param array<string,mixed> $config */
    public static function init(array $config): void
    {
        self::$secret = (string)($config['jwt_secret'] ?? '');
        self::$ttl = (int)($config['jwt_ttl'] ?? 43200);
        if (strlen(self::$secret) < 16) {
            throw new ApiException('bad_config', 'api/config.php 的 jwt_secret 太短（最少 16 個字元）。', 500);
        }
    }

    public static function rank(string $role): int
    {
        return self::RANK[$role] ?? 0;
    }

    public static function isAtLeast(string $role, string $minimum): bool
    {
        return self::rank($role) >= self::rank($minimum);
    }

    public static function canViewAll(string $role): bool
    {
        return self::isAtLeast($role, self::ROLE_SENIOR);
    }

    /**
     * @return array{token:string,expiresAt:string,user:array<string,mixed>}
     */
    public static function attempt(string $username, string $password): array
    {
        $username = trim($username);
        $ip = Http::clientIp();

        if ($username === '' || $password === '') {
            throw new ApiException('missing_credentials', '請輸入使用者名稱及密碼。', 422);
        }

        self::assertNotThrottled($username, $ip);

        $user = Db::one('SELECT * FROM users WHERE username = ?', [$username]);
        if ($user === null) {
            self::recordAttempt($username, $ip, false);
            Audit::log('LOGIN_FAIL', 'unknown user: ' . mb_substr($username, 0, 50), 'SYSTEM');
            throw new ApiException('invalid_credentials', '使用者名稱或密碼不正確。', 401);
        }

        [$valid, $needsRehash] = Password::verifyUser($user, $password);
        if (!$valid) {
            self::recordAttempt($username, $ip, false);
            Audit::log('LOGIN_FAIL', 'bad password for ' . $user['username'], 'SYSTEM');
            throw new ApiException('invalid_credentials', '使用者名稱或密碼不正確。', 401);
        }

        if ((int)$user['is_active'] !== 1) {
            self::recordAttempt($username, $ip, false);
            Audit::log('LOGIN_FAIL', 'inactive account ' . $user['username'], 'SYSTEM');
            throw new ApiException('account_inactive', '此帳戶已停用，請聯絡經理。', 403);
        }

        if ($needsRehash) {
            Db::exec(
                'UPDATE users SET password_hash = ?, password_salt = NULL, password_algo = ? WHERE id = ?',
                [Password::hash($password), Password::ALGO_MODERN, (int)$user['id']]
            );
        }

        Db::exec('UPDATE users SET last_login = NOW() WHERE id = ?', [(int)$user['id']]);
        Db::exec('DELETE FROM login_attempts WHERE username = ? AND success = 0', [$user['username']]);
        self::recordAttempt($user['username'], $ip, true);
        Audit::log('LOGIN_OK', 'role=' . $user['role'], (string)$user['username']);

        $user['last_login'] = date('Y-m-d H:i:s');

        $token = self::issueToken($user);
        return [
            'token'     => $token,
            'expiresAt' => date('c', time() + self::$ttl),
            'user'      => self::publicUser($user),
        ];
    }

    /**
     * @param array<string,mixed> $user
     */
    public static function issueToken(array $user): string
    {
        $now = time();
        $payload = [
            'sub'  => (int)$user['id'],
            'usr'  => (string)$user['username'],
            'role' => (string)$user['role'],
            'name' => (string)$user['full_name'],
            'iat'  => $now,
            'exp'  => $now + self::$ttl,
            'jti'  => bin2hex(random_bytes(8)),
        ];

        $header = self::b64url(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $body = self::b64url(json_encode($payload, JSON_UNESCAPED_UNICODE));
        $signature = self::b64url(hash_hmac('sha256', $header . '.' . $body, self::$secret, true));

        return $header . '.' . $body . '.' . $signature;
    }

    /**
     * @return array<string,mixed>|null
     */
    public static function decodeToken(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }
        [$header, $body, $signature] = $parts;
        $expected = self::b64url(hash_hmac('sha256', $header . '.' . $body, self::$secret, true));
        if (!hash_equals($expected, $signature)) {
            return null;
        }
        $json = self::b64urlDecode($body);
        $payload = json_decode($json, true);
        if (!is_array($payload)) {
            return null;
        }
        if ((int)($payload['exp'] ?? 0) < time() - 30) {
            return null;
        }
        return $payload;
    }

    /**
     * @return array<string,mixed>|null
     */
    public static function userOrNull(): ?array
    {
        if (self::$loaded) {
            return self::$current;
        }
        self::$loaded = true;

        $token = Http::bearerToken();
        if ($token === '') {
            return self::$current = null;
        }
        $payload = self::decodeToken($token);
        if ($payload === null) {
            return self::$current = null;
        }
        $user = Db::one('SELECT * FROM users WHERE id = ?', [(int)$payload['sub']]);
        if ($user === null || (int)$user['is_active'] !== 1) {
            return self::$current = null;
        }
        return self::$current = $user;
    }

    /**
     * @return array<string,mixed>
     */
    public static function requireUser(): array
    {
        $user = self::userOrNull();
        if ($user === null) {
            throw new ApiException('unauthorised', '請先登入。', 401);
        }
        return $user;
    }

    /**
     * @return array<string,mixed>
     */
    public static function requireViewAll(): array
    {
        $user = self::requireUser();
        if (!self::canViewAll((string)$user['role'])) {
            throw new ApiException('forbidden', '你的角色無權查閱其他職員的紀錄。', 403);
        }
        return $user;
    }

    /**
     * @return array<string,mixed>
     */
    public static function requireManager(): array
    {
        $user = self::requireUser();
        if ((string)$user['role'] !== self::ROLE_MGR) {
            throw new ApiException('forbidden', '此功能只限經理使用。', 403);
        }
        return $user;
    }

    /**
     * @param array<string,mixed> $user
     * @return array<string,mixed>
     */
    public static function publicUser(array $user): array
    {
        return [
            'id'            => (int)$user['id'],
            'username'      => (string)$user['username'],
            'fullName'      => (string)$user['full_name'],
            'role'          => (string)$user['role'],
            'post'          => (string)$user['post'],
            'section'       => (string)$user['section'],
            'officePhone'   => (string)$user['office_phone'],
            'isActive'      => (int)$user['is_active'] === 1,
            'mustChangePwd' => (int)$user['must_change_pwd'] === 1,
            'lastLogin'     => $user['last_login'],
            'createdAt'     => $user['created_at'] ?? null,
        ];
    }

    /**
     * @param array<string,mixed> $user
     */
    public static function changeOwnPassword(array $user, string $oldPassword, string $newPassword): void
    {
        [$valid] = Password::verifyUser($user, $oldPassword);
        if (!$valid) {
            throw new ApiException('invalid_password', '現有密碼不正確。', 422);
        }
        $error = Password::strengthError($newPassword, Settings::minPasswordLength());
        if ($error !== null) {
            throw new ApiException('weak_password', $error, 422);
        }
        Db::exec(
            'UPDATE users SET password_hash = ?, password_salt = NULL, password_algo = ?, must_change_pwd = 0 WHERE id = ?',
            [Password::hash($newPassword), Password::ALGO_MODERN, (int)$user['id']]
        );
        Audit::log('PWD_CHANGE', 'self', (string)$user['username']);
    }

    public static function logout(): void
    {
        $user = self::userOrNull();
        if ($user !== null) {
            Audit::log('LOGOUT', '', (string)$user['username']);
        }
    }

    // -----------------------------------------------------------------
    // Login throttling
    // -----------------------------------------------------------------
    private static function assertNotThrottled(string $username, string $ip): void
    {
        $userFailures = (int)Db::scalar(
            "SELECT COUNT(*) FROM login_attempts
              WHERE username = ? AND success = 0 AND attempted_at > (NOW() - INTERVAL 15 MINUTE)",
            [$username]
        );
        $ipFailures = (int)Db::scalar(
            "SELECT COUNT(*) FROM login_attempts
              WHERE ip = ? AND success = 0 AND attempted_at > (NOW() - INTERVAL 15 MINUTE)",
            [$ip]
        );

        if ($userFailures >= 5 || $ipFailures >= 30) {
            throw new ApiException('too_many_attempts', '登入失敗次數過多，請 15 分鐘後再試。', 429);
        }
    }

    private static function recordAttempt(string $username, string $ip, bool $success): void
    {
        try {
            Db::exec(
                'INSERT INTO login_attempts (username, ip, success, attempted_at) VALUES (?, ?, ?, NOW())',
                [mb_substr($username, 0, 50), $ip, $success ? 1 : 0]
            );
            if (random_int(1, 20) === 1) {
                Db::exec('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 2 DAY)');
            }
        } catch (\Throwable $e) {
            error_log('[ot-api] login attempt log failed: ' . $e->getMessage());
        }
    }

    // -----------------------------------------------------------------
    // Base64url helpers
    // -----------------------------------------------------------------
    private static function b64url(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function b64urlDecode(string $data): string
    {
        $data = strtr($data, '-_', '+/');
        $pad = strlen($data) % 4;
        if ($pad > 0) {
            $data .= str_repeat('=', 4 - $pad);
        }
        $decoded = base64_decode($data, true);
        return $decoded === false ? '' : $decoded;
    }
}

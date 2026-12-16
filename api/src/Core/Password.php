<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Password hashing.
 *
 * New passwords use PHP's password_hash() (bcrypt/argon2 depending on PHP).
 * Legacy SHA-256 passwords use SHA-256 over "salt|password", then 999 rounds
 * of SHA-256 over "previousHash|salt". They are upgraded transparently on
 * the first successful login.
 */
final class Password
{
    public const ALGO_LEGACY = 'legacy_sha256';
    public const ALGO_MODERN = 'bcrypt';
    public const LEGACY_ITERATIONS = 1000;

    public static function hash(string $plain): string
    {
        return password_hash($plain, PASSWORD_DEFAULT);
    }

    public static function verifyLegacy(string $plain, string $salt, string $expectedHash): bool
    {
        if ($salt === '' || $expectedHash === '') {
            return false;
        }
        $hash = hash('sha256', $salt . '|' . $plain);
        for ($i = 2; $i <= self::LEGACY_ITERATIONS; $i++) {
            $hash = hash('sha256', $hash . '|' . $salt);
        }
        return hash_equals(strtolower(trim($expectedHash)), $hash);
    }

    /**
     * @param array<string,mixed> $user
     * @return array{0:bool,1:bool} [valid, needsRehash]
     */
    public static function verifyUser(array $user, string $plain): array
    {
        $algo = (string)($user['password_algo'] ?? self::ALGO_MODERN);
        $stored = (string)($user['password_hash'] ?? '');
        if ($stored === '') {
            return [false, false];
        }

        if ($algo === self::ALGO_LEGACY) {
            $ok = self::verifyLegacy($plain, (string)($user['password_salt'] ?? ''), $stored);
            return [$ok, $ok];
        }

        $ok = password_verify($plain, $stored);
        $needsRehash = $ok && password_needs_rehash($stored, PASSWORD_DEFAULT);
        return [$ok, $needsRehash];
    }

    /**
     * Returns an error message, or null when the password is acceptable.
     */
    public static function strengthError(string $plain, int $minLength): ?string
    {
        $minLength = max(6, $minLength);
        if (mb_strlen($plain) < $minLength) {
            return '密碼長度最少為 ' . $minLength . ' 個字元。';
        }
        if (!preg_match('/[0-9]/', $plain)) {
            return '密碼必須包含最少一個數字。';
        }
        if (!preg_match('/[A-Za-z]/', $plain)) {
            return '密碼必須包含最少一個英文字母。';
        }
        return null;
    }
}

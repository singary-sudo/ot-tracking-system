<?php
declare(strict_types=1);

namespace OT\Controllers;

use OT\Core\ApiException;
use OT\Core\Auth;
use OT\Core\Http;
use OT\Core\Input;

final class AuthController
{
    public function login(): void
    {
        $body = Http::body();
        $username = Input::str($body, 'username', '', 50);
        $password = (string)($body['password'] ?? '');

        $result = Auth::attempt($username, $password);
        Http::json([
            'ok'        => true,
            'token'     => $result['token'],
            'expiresAt' => $result['expiresAt'],
            'user'      => $result['user'],
        ]);
    }

    public function logout(): void
    {
        Auth::requireUser();
        Auth::logout();
        Http::json(['ok' => true]);
    }

    public function changePassword(): void
    {
        $user = Auth::requireUser();
        $body = Http::body();
        $old = (string)($body['oldPassword'] ?? '');
        $new = (string)($body['newPassword'] ?? '');
        $confirm = (string)($body['confirmPassword'] ?? $new);

        if ($new !== $confirm) {
            throw new ApiException('password_mismatch', '兩次輸入的新密碼不一致。', 422);
        }

        Auth::changeOwnPassword($user, $old, $new);
        Http::json(['ok' => true, 'message' => '密碼已更新。']);
    }
}

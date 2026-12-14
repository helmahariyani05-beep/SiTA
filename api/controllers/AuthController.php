<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\AuthService;
use SiTA\Utils\ApiException;
use SiTA\Utils\Request;
use SiTA\Utils\Response;
use SiTA\Utils\Validator;

final class AuthController
{
    public function __construct(
        private readonly AuthService $authService,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function login(): void
    {
        $data = Request::json();
        $password = Validator::loginPassword($data);

        if (array_key_exists('login_type', $data)) {
            $loginType = strtoupper(Validator::requiredString($data, 'login_type', 20));

            if ($loginType === 'MAHASISWA') {
                $nim = Validator::nim($data);
                $sessionData = $this->authService->loginByRole('MAHASISWA', $nim, $password);
            } elseif ($loginType === 'KAPRODI') {
                $nipNidn = Validator::nipNidn($data);
                $sessionData = $this->authService->loginByRole('KAPRODI', $nipNidn, $password);
            } else {
                throw new ApiException(400, 'VALIDATION_ERROR', 'Tipe login harus MAHASISWA atau KAPRODI.');
            }
        } else {
            $username = Validator::loginUsername($data);
            $sessionData = $this->authService->login($username, $password);
        }

        session_regenerate_id(true);

        $_SESSION['user_id'] = (int) $sessionData['id'];
        $_SESSION['username'] = (string) $sessionData['username'];
        $_SESSION['role'] = (string) $sessionData['role'];
        $_SESSION['login_at'] = time();

        Response::success('Login berhasil.', $sessionData);
    }

    public function logout(): void
    {
        $_SESSION = [];

        if (session_status() === PHP_SESSION_ACTIVE) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'] ?: '/',
                'domain' => $params['domain'] ?? '',
                'secure' => (bool) ($params['secure'] ?? false),
                'httponly' => (bool) ($params['httponly'] ?? true),
                'samesite' => $params['samesite'] ?: 'Lax',
            ]);
            session_destroy();
        }

        Response::success('Logout berhasil.');
    }

    public function me(): void
    {
        $user = $this->auth->user();
        $data = $this->authService->getSessionData((int) $user['id']);

        Response::success('Data pengguna berhasil diambil.', $data);
    }
}

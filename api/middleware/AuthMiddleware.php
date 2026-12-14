<?php

declare(strict_types=1);

namespace SiTA\Middleware;

use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\UserRepository;
use SiTA\Utils\ApiException;

final class AuthMiddleware
{
    private ?array $cachedUser = null;

    public function __construct(
        private readonly UserRepository $users,
        private readonly StudentRepository $students
    ) {
    }

    public function user(): array
    {
        if ($this->cachedUser !== null) {
            return $this->cachedUser;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!is_int($userId) && !(is_string($userId) && ctype_digit($userId))) {
            throw new ApiException(401, 'UNAUTHENTICATED', 'Silakan login terlebih dahulu.');
        }

        $user = $this->users->findById((int) $userId);

        if ($user === null || (int) $user['is_active'] !== 1) {
            $this->destroySession();
            throw new ApiException(401, 'UNAUTHENTICATED', 'Sesi pengguna tidak valid.');
        }

        $this->cachedUser = $user;

        // Lepaskan lock session sebelum operasi database agar request paralel
        // dari pengguna yang sama tidak diserialkan oleh file session PHP.
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_write_close();
        }

        return $user;
    }

    public function requireRole(string ...$roles): array
    {
        $user = $this->user();

        if (!in_array((string) $user['role'], $roles, true)) {
            throw new ApiException(403, 'FORBIDDEN', 'Anda tidak memiliki hak akses untuk operasi ini.');
        }

        return $user;
    }

    public function student(): array
    {
        $user = $this->requireRole('MAHASISWA');
        $student = $this->students->findByUserId((int) $user['id']);

        if ($student === null) {
            throw new ApiException(403, 'FORBIDDEN', 'Profil mahasiswa tidak ditemukan.');
        }

        return [
            'user' => $user,
            'student' => $student,
        ];
    }

    private function destroySession(): void
    {
        $_SESSION = [];

        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }
    }
}

<?php

declare(strict_types=1);

namespace SiTA\Services;

use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\UserRepository;
use SiTA\Utils\ApiException;

final class AuthService
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly StudentRepository $students
    ) {
    }

    public function login(string $username, string $password): array
    {
        $user = $this->users->findByUsername($username);

        if ($user === null || !password_verify($password, $user['password_hash'])) {
            throw new ApiException(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
        }

        if ((int) $user['is_active'] !== 1) {
            throw new ApiException(403, 'FORBIDDEN', 'Akun pengguna tidak aktif.');
        }

        return $this->buildSessionData($user);
    }

    public function loginByRole(string $loginType, string $identifier, string $password): array
    {
        if ($loginType === 'MAHASISWA') {
            $studentRow = $this->students->findByNim($identifier);

            if (
                $studentRow === null
                || (string) $studentRow['role'] !== 'MAHASISWA'
                || !password_verify($password, (string) $studentRow['password_hash'])
            ) {
                throw new ApiException(401, 'INVALID_CREDENTIALS', 'NIM atau password salah.');
            }

            if ((int) $studentRow['is_active'] !== 1) {
                throw new ApiException(403, 'FORBIDDEN', 'Akun mahasiswa tidak aktif.');
            }

            return [
                'id' => (int) $studentRow['user_id'],
                'username' => (string) $studentRow['username'],
                'role' => 'MAHASISWA',
                'is_active' => true,
                'student' => $this->normalizeStudent($studentRow),
            ];
        }

        $user = $this->users->findByNipNidn($identifier);

        if (
            $user === null
            || (string) $user['role'] !== 'KAPRODI'
            || !password_verify($password, (string) $user['password_hash'])
        ) {
            throw new ApiException(401, 'INVALID_CREDENTIALS', 'NIP/NIDN Kaprodi atau password salah.');
        }

        if ((int) $user['is_active'] !== 1) {
            throw new ApiException(403, 'FORBIDDEN', 'Akun pengguna tidak aktif.');
        }

        return $this->buildSessionData($user);
    }

    public function getSessionData(int $userId): array
    {
        $user = $this->users->findById($userId);

        if ($user === null || (int) $user['is_active'] !== 1) {
            throw new ApiException(401, 'UNAUTHENTICATED', 'Sesi pengguna tidak valid.');
        }

        return $this->buildSessionData($user);
    }

    private function buildSessionData(array $user): array
    {
        $student = null;

        if ($user['role'] === 'MAHASISWA') {
            $studentRow = $this->students->findByUserId((int) $user['id']);

            if ($studentRow === null) {
                throw new ApiException(403, 'FORBIDDEN', 'Profil mahasiswa tidak ditemukan.');
            }

            $student = $this->normalizeStudent($studentRow);
        }

        $userPhoto = $user['photo_path'] ?? null;

        return [
            'id' => (int) $user['id'],
            'username' => (string) $user['username'],
            'nip_nidn' => $user['nip_nidn'] ?? null,
            'full_name' => $user['full_name'] ?? null,
            'photo' => is_string($userPhoto) && $userPhoto !== '' ? basename($userPhoto) : null,
            'role' => (string) $user['role'],
            'is_active' => (bool) $user['is_active'],
            'student' => $student,
        ];
    }

    private function normalizeStudent(array $student): array
    {
        $photo = $student['photo_path'] ?? null;

        return [
            'id' => (int) $student['id'],
            'user_id' => (int) $student['user_id'],
            'nim' => (string) $student['nim'],
            'name' => (string) $student['name'],
            'study_program' => (string) $student['study_program'],
            'photo' => is_string($photo) && $photo !== '' ? basename($photo) : null,
        ];
    }
}

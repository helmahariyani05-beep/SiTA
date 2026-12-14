<?php

declare(strict_types=1);

namespace SiTA\Services;

use PDOException;
use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\UserRepository;
use SiTA\Utils\ApiException;
use SiTA\Utils\Database;
use SiTA\Utils\DbError;

final class StudentManagementService
{
    public function __construct(
        private readonly Database $database,
        private readonly UserRepository $users,
        private readonly StudentRepository $students
    ) {
    }

    public function list(): array
    {
        return array_map(
            fn (array $student): array => $this->normalizeStudent($student),
            $this->students->listAll()
        );
    }

    public function create(
        string $username,
        string $password,
        string $nim,
        string $name,
        string $studyProgram
    ): array {
        if ($this->users->findByUsername($username) !== null) {
            throw new ApiException(409, 'USERNAME_TAKEN', 'Username sudah digunakan.');
        }

        if ($this->students->existsNim($nim)) {
            throw new ApiException(409, 'NIM_TAKEN', 'NIM sudah digunakan.');
        }

        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        if (!is_string($passwordHash) || $passwordHash === '') {
            throw new ApiException(500, 'INTERNAL_ERROR', 'Password tidak dapat diproses.');
        }

        try {
            [$studentId, $userId] = $this->database->transaction(
                function () use (
                    $username,
                    $passwordHash,
                    $nim,
                    $name,
                    $studyProgram
                ): array {
                    $userId = $this->users->create($username, $passwordHash, 'MAHASISWA');
                    $studentId = $this->students->create($userId, $nim, $name, $studyProgram);

                    return [$studentId, $userId];
                }
            );
        } catch (PDOException $exception) {
            throw $this->mapStudentWriteException($exception, 'create');
        }

        return [
            'id' => $studentId,
            'user_id' => $userId,
            'username' => $username,
            'nim' => $nim,
            'name' => $name,
            'study_program' => $studyProgram,
            'is_active' => true,
        ];
    }

    public function update(int $studentId, string $nim, string $name, string $studyProgram): array
    {
        try {
            $this->database->transaction(function () use ($studentId, $nim, $name, $studyProgram): void {
                $student = $this->students->findById($studentId);

                if ($student === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Mahasiswa tidak ditemukan.');
                }

                if ($this->students->existsNim($nim, $studentId)) {
                    throw new ApiException(409, 'NIM_TAKEN', 'NIM sudah digunakan.');
                }

                $this->students->update($studentId, $nim, $name, $studyProgram);
            });
        } catch (PDOException $exception) {
            throw $this->mapStudentWriteException($exception, 'update');
        }

        $updated = $this->students->findById($studentId);

        if ($updated === null) {
            throw new ApiException(404, 'NOT_FOUND', 'Mahasiswa tidak ditemukan.');
        }

        return $this->normalizeStudent($updated);
    }

    private function mapStudentWriteException(PDOException $exception, string $operation): ApiException
    {
        if (DbError::isDuplicate($exception)) {
            $constraint = DbError::duplicateConstraint($exception);

            if ($constraint === 'uq_students_nim') {
                return new ApiException(409, 'NIM_TAKEN', 'NIM sudah digunakan.');
            }

            if ($constraint === 'uq_users_username') {
                return new ApiException(409, 'USERNAME_TAKEN', 'Username sudah digunakan.');
            }

            if (str_contains($exception->getMessage(), 'students')) {
                return new ApiException(409, 'NIM_TAKEN', 'NIM sudah digunakan.');
            }

            return new ApiException(409, 'USERNAME_TAKEN', 'Username sudah digunakan.');
        }

        if (DbError::isTransactionConflict($exception)) {
            return new ApiException(409, 'TRANSACTION_CONFLICT', 'Transaksi sedang bertabrakan. Silakan coba lagi.');
        }

        if (DbError::isCheckConstraint($exception) || DbError::isForeignKey($exception)) {
            return new ApiException(400, 'VALIDATION_ERROR', 'Data mahasiswa tidak valid.');
        }

        error_log(sprintf('[SiTA] Gagal %s akun mahasiswa: %s', $operation, $exception->getMessage()));

        return new ApiException(500, 'INTERNAL_ERROR', 'Akun mahasiswa gagal diproses.');
    }

    private function normalizeStudent(array $student): array
    {
        $photo = $student['photo_path'] ?? null;

        return [
            'id' => (int) $student['id'],
            'user_id' => (int) $student['user_id'],
            'username' => (string) $student['username'],
            'nim' => (string) $student['nim'],
            'name' => (string) $student['name'],
            'study_program' => (string) $student['study_program'],
            'photo' => is_string($photo) && $photo !== '' ? basename($photo) : null,
            'is_active' => (bool) $student['is_active'],
        ];
    }
}

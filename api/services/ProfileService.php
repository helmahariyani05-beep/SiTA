<?php

declare(strict_types=1);

namespace SiTA\Services;

use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\UserRepository;
use SiTA\Utils\ApiException;

final class ProfileService
{
    private const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

    private const PHOTO_MIME_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function __construct(
        private readonly StudentRepository $students,
        private readonly UserRepository $users
    ) {
    }

    public function get(int $userId): array
    {
        return $this->normalizeStudent($this->requireStudent($userId));
    }

    public function update(int $userId, string $name, string $studyProgram): array
    {
        $student = $this->requireStudent($userId);

        $this->students->updateProfile((int) $student['id'], $name, $studyProgram);

        return $this->get($userId);
    }

    public function uploadPhoto(int $userId, ?array $file): array
    {
        $student = $this->requireStudent($userId);
        $filename = $this->storeUploadedPhoto($file, 'student_' . (int) $student['id']);

        try {
            $this->students->updatePhoto((int) $student['id'], $filename);
        } catch (\Throwable $exception) {
            $this->deletePhotoFile($filename);
            throw $exception;
        }

        $this->deletePhotoFile($student['photo_path'] ?? null);

        return $this->get($userId);
    }

    public function deletePhoto(int $userId): array
    {
        $student = $this->requireStudent($userId);

        $this->students->updatePhoto((int) $student['id'], null);
        $this->deletePhotoFile($student['photo_path'] ?? null);

        return $this->get($userId);
    }

    public function uploadKaprodiPhoto(int $userId, ?array $file): array
    {
        $user = $this->requireKaprodiUser($userId);
        $filename = $this->storeUploadedPhoto($file, 'kaprodi_' . (int) $user['id']);

        try {
            $this->users->updatePhoto((int) $user['id'], $filename);
        } catch (\Throwable $exception) {
            $this->deletePhotoFile($filename);
            throw $exception;
        }

        $this->deletePhotoFile($user['photo_path'] ?? null);

        return $this->normalizeKaprodiUser($this->requireKaprodiUser($userId));
    }

    public function deleteKaprodiPhoto(int $userId): array
    {
        $user = $this->requireKaprodiUser($userId);

        $this->users->updatePhoto((int) $user['id'], null);
        $this->deletePhotoFile($user['photo_path'] ?? null);

        return $this->normalizeKaprodiUser($this->requireKaprodiUser($userId));
    }

    private function storeUploadedPhoto(?array $file, string $prefix): string
    {
        if ($file === null || !is_array($file)) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'File foto wajib diunggah.');
        }

        $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;

        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Ukuran foto maksimal 2 MB.');
        }

        if ($error === UPLOAD_ERR_NO_FILE) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Pilih foto profil terlebih dahulu.');
        }

        if ($error !== UPLOAD_ERR_OK) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Foto profil gagal diunggah.');
        }

        $tmpPath = $file['tmp_name'] ?? '';

        if (!is_string($tmpPath) || $tmpPath === '' || !is_uploaded_file($tmpPath)) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Foto profil tidak valid.');
        }

        $size = (int) ($file['size'] ?? 0);

        if ($size <= 0) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Foto profil tidak valid.');
        }

        if ($size > self::MAX_PHOTO_BYTES) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Ukuran foto maksimal 2 MB.');
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($tmpPath);

        if (!is_string($mime) || !isset(self::PHOTO_MIME_EXTENSIONS[$mime])) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Format foto harus JPG, PNG, atau WEBP.');
        }

        $filename = sprintf(
            '%s_%s.%s',
            $prefix,
            bin2hex(random_bytes(8)),
            self::PHOTO_MIME_EXTENSIONS[$mime]
        );

        $destination = $this->uploadDirectory() . DIRECTORY_SEPARATOR . $filename;

        if (!move_uploaded_file($tmpPath, $destination)) {
            throw new ApiException(500, 'INTERNAL_ERROR', 'Foto profil gagal disimpan.');
        }

        return $filename;
    }

    private function requireKaprodiUser(int $userId): array
    {
        $user = $this->users->findById($userId);

        if ($user === null || (string) $user['role'] !== 'KAPRODI') {
            throw new ApiException(403, 'FORBIDDEN', 'Akun Kaprodi tidak ditemukan.');
        }

        return $user;
    }

    private function normalizeKaprodiUser(array $user): array
    {
        $photo = $user['photo_path'] ?? null;

        return [
            'id' => (int) $user['id'],
            'nip_nidn' => $user['nip_nidn'] ?? null,
            'full_name' => $user['full_name'] ?? 'Oberyn Martell',
            'role' => (string) $user['role'],
            'photo' => is_string($photo) && $photo !== '' ? basename($photo) : null,
        ];
    }

    private function requireStudent(int $userId): array
    {
        $student = $this->students->findByUserId($userId);

        if ($student === null) {
            throw new ApiException(403, 'FORBIDDEN', 'Profil mahasiswa tidak ditemukan.');
        }

        return $student;
    }

    private function uploadDirectory(): string
    {
        $directory = $this->uploadBaseDirectory();

        if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new ApiException(500, 'INTERNAL_ERROR', 'Direktori foto profil tidak dapat dibuat.');
        }

        return $directory;
    }

    private function uploadBaseDirectory(): string
    {
        return dirname(__DIR__, 2) . '/client/assets/uploads/profiles';
    }

    private function deletePhotoFile(?string $photoPath): void
    {
        if (!is_string($photoPath) || $photoPath === '') {
            return;
        }

        $filename = basename($photoPath);

        if ($filename === '' || $filename === '.' || $filename === '..') {
            return;
        }

        $path = $this->uploadBaseDirectory() . DIRECTORY_SEPARATOR . $filename;

        if (is_file($path)) {
            @unlink($path);
        }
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

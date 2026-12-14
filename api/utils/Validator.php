<?php

declare(strict_types=1);

namespace SiTA\Utils;

final class Validator
{
    private const SUBMISSION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

    public static function rejectFields(array $data, array $fields, string $message): void
    {
        foreach ($fields as $field) {
            if (array_key_exists($field, $data)) {
                throw new ApiException(400, 'VALIDATION_ERROR', $message);
            }
        }
    }

    public static function requiredString(
        array $data,
        string $field,
        int $maxLength,
        int $minLength = 1
    ): string {
        $value = $data[$field] ?? null;

        if (!is_string($value) || trim($value) === '') {
            throw new ApiException(400, 'VALIDATION_ERROR', sprintf('Field %s wajib diisi.', $field));
        }

        $value = trim($value);
        $length = self::stringLength($value);

        if ($length < $minLength || $length > $maxLength) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                sprintf('Field %s harus memiliki panjang %d sampai %d karakter.', $field, $minLength, $maxLength)
            );
        }

        return $value;
    }

    public static function optionalString(
        array $data,
        string $field,
        int $maxLength,
        int $minLength = 0
    ): ?string {
        if (!array_key_exists($field, $data) || $data[$field] === null || $data[$field] === '') {
            return null;
        }

        if (!is_string($data[$field])) {
            throw new ApiException(400, 'VALIDATION_ERROR', sprintf('Field %s harus berupa teks.', $field));
        }

        $value = trim($data[$field]);
        $length = self::stringLength($value);

        if ($length < $minLength || $length > $maxLength) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                sprintf('Field %s harus memiliki panjang %d sampai %d karakter.', $field, $minLength, $maxLength)
            );
        }

        return $value;
    }

    public static function username(array $data): string
    {
        $username = self::requiredString($data, 'username', 50, 3);

        if (preg_match('/^[A-Za-z0-9._-]+$/', $username) !== 1) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.'
            );
        }

        return $username;
    }

    public static function loginUsername(array $data): string
    {
        return self::requiredString($data, 'username', 50, 1);
    }

    public static function newPassword(array $data): string
    {
        $password = $data['password'] ?? null;

        if (!is_string($password) || $password === '') {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Field password wajib diisi.');
        }

        $bytes = strlen($password);

        if ($bytes < 8 || $bytes > 72) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Password harus memiliki panjang 8 sampai 72 byte.');
        }

        return $password;
    }

    public static function loginPassword(array $data): string
    {
        $password = $data['password'] ?? null;

        if (!is_string($password) || $password === '') {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Field password wajib diisi.');
        }

        if (strlen($password) > 72) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Password terlalu panjang.');
        }

        return $password;
    }

    public static function nim(array $data): string
    {
        return self::alphanumeric($data, 'nim', 20);
    }

    public static function nidn(array $data): string
    {
        return self::alphanumeric($data, 'nidn', 20);
    }

    public static function nipNidn(array $data): string
    {
        return self::alphanumeric($data, 'nip_nidn', 30);
    }

    public static function requiredInt(
        array $data,
        string $field,
        int $min = PHP_INT_MIN,
        int $max = PHP_INT_MAX
    ): int {
        $value = $data[$field] ?? null;

        if (is_int($value)) {
            $intValue = $value;
        } elseif (is_string($value) && preg_match('/^-?\d+$/', trim($value)) === 1) {
            $intValue = (int) trim($value);
        } else {
            throw new ApiException(400, 'VALIDATION_ERROR', sprintf('Field %s harus berupa bilangan bulat.', $field));
        }

        if ($intValue < $min || $intValue > $max) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                sprintf('Field %s harus bernilai antara %d dan %d.', $field, $min, $max)
            );
        }

        return $intValue;
    }

    public static function optionalBoolean(array $data, string $field, bool $default): bool
    {
        if (!array_key_exists($field, $data) || $data[$field] === null) {
            return $default;
        }

        $value = $data[$field];

        if (is_bool($value)) {
            return $value;
        }

        if ($value === 1 || $value === '1') {
            return true;
        }

        if ($value === 0 || $value === '0') {
            return false;
        }

        throw new ApiException(400, 'VALIDATION_ERROR', sprintf('Field %s harus berupa boolean.', $field));
    }

    public static function routeId(string $value): int
    {
        if (preg_match('/^[1-9][0-9]*$/', $value) !== 1) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'ID pada URL tidak valid.');
        }

        return (int) $value;
    }

    public static function optionalSubmissionStatus(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $status = strtoupper($value);

        if (!in_array($status, self::SUBMISSION_STATUSES, true)) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                'Status harus salah satu dari PENDING, APPROVED, atau REJECTED.'
            );
        }

        return $status;
    }

    private static function alphanumeric(array $data, string $field, int $maxLength): string
    {
        $value = self::requiredString($data, $field, $maxLength, 1);

        if (preg_match('/^[A-Za-z0-9]+$/', $value) !== 1) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                sprintf('Field %s hanya boleh berisi huruf dan angka.', $field)
            );
        }

        return $value;
    }

    private static function stringLength(string $value): int
    {
        return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
    }
}

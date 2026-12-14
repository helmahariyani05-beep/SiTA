<?php

declare(strict_types=1);

namespace SiTA\Utils;

final class Request
{
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    public static function path(): string
    {
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

        if (!is_string($path) || $path === '') {
            $path = '/';
        }

        $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');

        if ($scriptName !== '' && basename($scriptName) === 'index.php') {
            $basePath = rtrim(dirname($scriptName), '/');

            if (str_starts_with($path, $scriptName)) {
                $path = substr($path, strlen($scriptName));
            } elseif ($basePath !== '' && $basePath !== '/' && str_starts_with($path, $basePath)) {
                $path = substr($path, strlen($basePath));
            }
        }

        $path = '/' . trim($path, '/');

        return $path === '/' ? $path : rtrim($path, '/');
    }

    public static function json(): array
    {
        $rawBody = file_get_contents('php://input');

        if ($rawBody === false) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Body request tidak dapat dibaca.');
        }

        $rawBody = trim($rawBody);

        if ($rawBody === '') {
            return [];
        }

        $data = json_decode($rawBody, true);

        if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Body request harus berupa JSON object yang valid.');
        }

        if ($data !== [] && array_is_list($data)) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Body request harus berupa JSON object.');
        }

        return $data;
    }

    public static function query(string $key, ?string $default = null): ?string
    {
        $value = $_GET[$key] ?? null;

        if ($value === null) {
            return $default;
        }

        if (!is_string($value)) {
            throw new ApiException(400, 'VALIDATION_ERROR', sprintf('Parameter query %s tidak valid.', $key));
        }

        return trim($value);
    }
}

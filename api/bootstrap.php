<?php

declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

date_default_timezone_set('Asia/Jakarta');

/**
 * Autoloader sederhana untuk namespace SiTA.
 * Contoh: SiTA\Controllers\AuthController -> api/controllers/AuthController.php
 */
spl_autoload_register(static function (string $class): void {
    $prefix = 'SiTA\\';

    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }

    $relative = substr($class, strlen($prefix));
    $parts = explode('\\', $relative);
    $directoryMap = [
        'Config' => 'config',
        'Controllers' => 'controllers',
        'Middleware' => 'middleware',
        'Repositories' => 'repositories',
        'Services' => 'services',
        'Utils' => 'utils',
    ];

    $topDirectory = $parts[0] ?? '';
    $directory = $directoryMap[$topDirectory] ?? null;

    if ($directory === null) {
        return;
    }

    $file = __DIR__ . '/' . $directory . '/' . implode('/', array_slice($parts, 1)) . '.php';

    if (is_file($file)) {
        require $file;
    }
});

set_exception_handler(static function (Throwable $exception): void {
    if ($exception instanceof \SiTA\Utils\ApiException) {
        \SiTA\Utils\Response::error(
            $exception->getStatusCode(),
            $exception->getErrorCode(),
            $exception->getMessage(),
            $exception->getErrorData()
        );
        return;
    }

    error_log(sprintf(
        '[SiTA] %s: %s in %s:%d',
        $exception::class,
        $exception->getMessage(),
        $exception->getFile(),
        $exception->getLine()
    ));

    \SiTA\Utils\Response::error(
        500,
        'INTERNAL_ERROR',
        'Terjadi kesalahan pada server.'
    );
});

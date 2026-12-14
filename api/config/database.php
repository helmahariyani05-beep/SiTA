<?php

declare(strict_types=1);

$env = static function (string $name, string $default): string {
    $value = getenv($name);

    return $value === false ? $default : $value;
};

return [
    'host' => $env('SITA_DB_HOST', '127.0.0.1'),
    'port' => (int) $env('SITA_DB_PORT', '3306'),
    'database' => $env('SITA_DB_NAME', 'sita'),
    'username' => $env('SITA_DB_USER', 'root'),
    'password' => $env('SITA_DB_PASS', ''),
    'charset' => 'utf8mb4',
];

<?php

declare(strict_types=1);

if (session_status() === PHP_SESSION_ACTIVE) {
    return;
}

$isSecure = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== '' && $_SERVER['HTTPS'] !== 'off';

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.cookie_httponly', '1');
ini_set('session.cookie_samesite', 'Lax');
ini_set('session.cookie_path', '/');

if ($isSecure) {
    ini_set('session.cookie_secure', '1');
}

session_name('SITA_SESSION');
session_start();

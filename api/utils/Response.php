<?php

declare(strict_types=1);

namespace SiTA\Utils;

final class Response
{
    public static function success(string $message, mixed $data = null, int $status = 200): void
    {
        self::send([
            'success' => true,
            'message' => $message,
            'code' => null,
            'data' => $data,
        ], $status);
    }

    public static function error(
        int $status,
        string $code,
        string $message,
        ?array $data = null
    ): void {
        self::send([
            'success' => false,
            'message' => $message,
            'code' => $code,
            'data' => $data,
        ], $status);
    }

    private static function send(array $payload, int $status): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');

        echo json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );
    }
}

<?php

declare(strict_types=1);

namespace SiTA\Utils;

final class Router
{
    /** @var array<int, array{method: string, pattern: string, handler: callable}> */
    private array $routes = [];

    public function add(string $method, string $pattern, callable $handler): void
    {
        $this->routes[] = [
            'method' => strtoupper($method),
            'pattern' => $pattern,
            'handler' => $handler,
        ];
    }

    public function dispatch(string $method, string $path): void
    {
        $allowedMethods = [];

        foreach ($this->routes as $route) {
            $regex = preg_replace(
                '/\{([A-Za-z_][A-Za-z0-9_]*)\}/',
                '(?P<$1>[0-9]+)',
                $route['pattern']
            );

            if ($regex === null || preg_match('#^' . $regex . '$#', $path, $matches) !== 1) {
                continue;
            }

            if ($route['method'] !== $method) {
                $allowedMethods[] = $route['method'];
                continue;
            }

            $params = array_filter(
                $matches,
                static fn (mixed $value, string|int $key): bool => is_string($key),
                ARRAY_FILTER_USE_BOTH
            );

            call_user_func($route['handler'], $params);

            return;
        }

        if ($allowedMethods !== []) {
            $allowedMethods = array_values(array_unique($allowedMethods));
            header('Allow: ' . implode(', ', $allowedMethods));
            throw new ApiException(405, 'METHOD_NOT_ALLOWED', 'Method HTTP tidak didukung untuk endpoint ini.');
        }

        throw new ApiException(404, 'NOT_FOUND', 'Endpoint tidak ditemukan.');
    }
}

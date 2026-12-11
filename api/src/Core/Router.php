<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * Tiny regex router. Patterns use {name} placeholders, e.g. /users/{id}.
 */
final class Router
{
    /**
     * @param array<int,array{0:string,1:string,2:callable}> $routes
     */
    public static function dispatch(array $routes): void
    {
        $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        if ($method === 'HEAD') {
            $method = 'GET';
        }
        $path = Http::path();
        $allowed = [];

        foreach ($routes as $route) {
            [$routeMethod, $pattern, $handler] = $route;
            if (strtoupper($routeMethod) !== $method) {
                continue;
            }
            $regex = '#^' . preg_replace('/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/', '(?P<$1>[^/]+)', $pattern) . '$#';
            if (preg_match($regex, $path, $matches) === 1) {
                $params = [];
                foreach ($matches as $key => $value) {
                    if (is_string($key)) {
                        $params[$key] = rawurldecode($value);
                    }
                }
                try {
                    $handler($params);
                } catch (ApiException $e) {
                    $payload = array_merge([
                        'ok'      => false,
                        'error'   => $e->errorCode(),
                        'message' => $e->getMessage(),
                    ], $e->extra());
                    Http::json($payload, $e->status());
                }
                return;
            }
            $allowed[] = $routeMethod;
        }

        if ($allowed !== []) {
            header('Allow: ' . implode(', ', array_unique($allowed)));
            Http::error('method_not_allowed', '不支援的請求方法。', 405);
        }

        Http::error('not_found', '找不到 API 路徑：' . $path, 404);
    }
}

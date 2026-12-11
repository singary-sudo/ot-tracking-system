<?php
declare(strict_types=1);

namespace OT\Core;

/**
 * JSON request/response helpers and CORS.
 */
final class Http
{
    /** @var array<int,string> */
    private static array $allowedOrigins = [];

    /** @param array<int,string> $allowedOrigins */
    public static function init(array $allowedOrigins): void
    {
        self::$allowedOrigins = $allowedOrigins;
        self::sendCorsHeaders();
    }

    private static function sendCorsHeaders(): void
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $allow = '';

        if (in_array('*', self::$allowedOrigins, true)) {
            $allow = '*';
        } elseif ($origin !== '') {
            foreach (self::$allowedOrigins as $candidate) {
                if (strcasecmp($candidate, $origin) === 0) {
                    $allow = $origin;
                    break;
                }
            }
        }

        if ($allow !== '') {
            header('Access-Control-Allow-Origin: ' . $allow);
            header('Vary: Origin');
            header('Access-Control-Allow-Headers: Authorization, Content-Type, X-Admin-Password, X-Requested-With');
            header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
            header('Access-Control-Max-Age: 86400');
        }

        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
    }

    /**
     * @param mixed $data
     */
    public static function json($data, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
        exit;
    }

    /**
     * @param array<string,mixed> $extra
     */
    public static function error(string $code, string $message, int $status = 400, array $extra = []): void
    {
        $payload = array_merge([
            'ok'      => false,
            'error'   => $code,
            'message' => $message,
        ], $extra);
        self::json($payload, $status);
    }

    /**
     * Decoded JSON body (or form body). Always returns an array.
     *
     * @return array<string,mixed>
     */
    public static function body(): array
    {
        static $cached = null;
        if (is_array($cached)) {
            return $cached;
        }

        $raw = file_get_contents('php://input');
        if ($raw === false) {
            $raw = '';
        }
        $raw = trim($raw);

        if ($raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return $cached = $decoded;
            }
        }

        if (($_SERVER['CONTENT_TYPE'] ?? '') !== '' && stripos((string)$_SERVER['CONTENT_TYPE'], 'application/x-www-form-urlencoded') !== false) {
            return $cached = $_POST;
        }

        return $cached = [];
    }

    /**
     * @param mixed $default
     * @return mixed
     */
    public static function query(string $key, $default = null)
    {
        if (!isset($_GET[$key])) {
            return $default;
        }
        $value = $_GET[$key];
        return is_string($value) ? trim($value) : $value;
    }

    public static function header(string $name): string
    {
        $key = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        if (!empty($_SERVER[$key])) {
            return (string)$_SERVER[$key];
        }
        if (function_exists('getallheaders')) {
            foreach (getallheaders() as $k => $v) {
                if (strcasecmp($k, $name) === 0) {
                    return (string)$v;
                }
            }
        }
        return '';
    }

    public static function bearerToken(): string
    {
        $header = self::header('Authorization');
        if (stripos($header, 'Bearer ') === 0) {
            return trim(substr($header, 7));
        }
        return '';
    }

    public static function clientIp(): string
    {
        return (string)($_SERVER['REMOTE_ADDR'] ?? '');
    }

    public static function userAgent(): string
    {
        return substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
    }

    /**
     * Detect the URL path below the directory that contains index.php.
     */
    public static function path(): string
    {
        if (!empty($_SERVER['PATH_INFO'])) {
            return '/' . trim((string)$_SERVER['PATH_INFO'], '/');
        }

        $uri = parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
        $uri = is_string($uri) ? $uri : '/';
        $script = str_replace('\\', '/', (string)($_SERVER['SCRIPT_NAME'] ?? ''));
        $base = rtrim(str_replace('\\', '/', dirname($script)), '/');

        if ($base !== '' && strncmp($uri, $base, strlen($base)) === 0) {
            $uri = substr($uri, strlen($base));
        }

        $uri = '/' . trim($uri, '/');
        return $uri === '/' ? '/' : rtrim($uri, '/');
    }
}

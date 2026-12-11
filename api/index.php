<?php
declare(strict_types=1);

/**
 * OT Tracking System - PHP/MySQL REST API front controller.
 *
 * Works from any sub-directory (e.g. /demos/ot-tracking/api) on Apache,
 * Nginx + PHP-FPM, or the PHP built-in web server:
 *     php -S 127.0.0.1:8080 router.php
 */

define('OT_API_ROOT', __DIR__);

require __DIR__ . '/src/autoload.php';

use OT\Core\ApiException;
use OT\Core\Auth;
use OT\Core\Db;
use OT\Core\Http;
use OT\Core\Router;

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    Http::json([
        'ok'      => false,
        'error'   => 'not_configured',
        'message' => 'API 未完成設定：請複製 api/config.sample.php 為 api/config.php，或執行 install/index.php。',
    ], 503);
}

/** @var array $config */
$config = require $configFile;

date_default_timezone_set((string)($config['timezone'] ?? 'Asia/Hong_Kong'));

Http::init(isset($config['allowed_origins']) ? (array)$config['allowed_origins'] : []);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    Db::init((array)($config['db'] ?? []));
    Auth::init((array)$config);

    $routes = require __DIR__ . '/src/routes.php';
    Router::dispatch($routes);
} catch (ApiException $e) {
    Http::json(array_merge([
        'ok'      => false,
        'error'   => $e->errorCode(),
        'message' => $e->getMessage(),
    ], $e->extra()), $e->status());
} catch (Throwable $e) {
    $debug = !empty($config['debug']);
    $payload = [
        'ok'      => false,
        'error'   => 'server_error',
        'message' => $debug ? $e->getMessage() : '系統發生錯誤，請稍後再試。',
    ];
    if ($debug) {
        $payload['file'] = $e->getFile() . ':' . $e->getLine();
        $payload['trace'] = explode("\n", $e->getTraceAsString());
    }
    error_log('[ot-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    Http::json($payload, 500);
}

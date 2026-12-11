<?php
/**
 * Router for the PHP built-in web server (local development only):
 *
 *     php -S 127.0.0.1:8080 router.php
 *
 * Serves existing static files and sends every other request to index.php.
 */
$path = parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
$path = is_string($path) ? rawurldecode($path) : '/';

if ($path !== '/' && strpos($path, '..') === false) {
    $file = __DIR__ . $path;
    if (is_file($file) && basename($file) !== 'config.php') {
        return false;
    }
}

require __DIR__ . '/index.php';

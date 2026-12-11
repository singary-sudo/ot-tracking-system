<?php
declare(strict_types=1);

/**
 * Minimal PSR-4 style autoloader for the OT namespace.
 * OT\Core\Db  ->  src/Core/Db.php
 * OT\Controllers\AuthController -> src/Controllers/AuthController.php
 */
spl_autoload_register(static function (string $class): void {
    $prefix = 'OT\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
    $file = __DIR__ . '/' . $relative . '.php';
    if (is_file($file)) {
        require $file;
    }
});

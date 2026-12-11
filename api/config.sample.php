<?php
/**
 * OT Tracking API configuration.
 *
 * Copy this file to config.php and fill in the database credentials.
 * The installer (install/index.php) can generate this file for you.
 */

return [
    'db' => [
        'host'    => '127.0.0.1',
        'port'    => 3306,
        'name'    => 'ot_tracking',
        'user'    => 'ot_user',
        'pass'    => 'change-me',
        'charset' => 'utf8mb4',
    ],

    // Generate a long random string (32+ chars). Changing it signs everybody out.
    'jwt_secret'  => 'CHANGE-ME-TO-A-LONG-RANDOM-STRING-0123456789ABCDEF',
    'jwt_ttl'     => 43200,          // 12 hours, in seconds
    'timezone'    => 'Asia/Hong_Kong',

    // Same-origin deployments do not need this. Use ['*'] to allow any origin.
    'allowed_origins' => [],

    'app_version' => '2.0.0',
    'debug'       => false,
];

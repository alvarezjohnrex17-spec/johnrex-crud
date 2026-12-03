<?php
declare(strict_types=1);

function databaseConnection(): PDO
{
    static $connection = null;

    if ($connection instanceof PDO) {
        return $connection;
    }

    $config = [
        'host' => '127.0.0.1',
        'database' => 'johnrex_crud',
        'username' => 'root',
        'password' => '',
    ];
    $localConfigPath = __DIR__ . '/config.local.php';

    if (is_file($localConfigPath)) {
        $localConfig = require $localConfigPath;
        if (!is_array($localConfig)) {
            throw new RuntimeException('config.local.php must return a database configuration array.');
        }
        $config = array_replace($config, array_intersect_key($localConfig, $config));
    }

    $environmentVariables = [
        'host' => 'DB_HOST',
        'database' => 'DB_NAME',
        'username' => 'DB_USER',
        'password' => 'DB_PASSWORD',
    ];
    foreach ($environmentVariables as $key => $environmentVariable) {
        $value = getenv($environmentVariable);
        if ($value !== false) {
            $config[$key] = $value;
        }
    }

    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=utf8mb4',
        $config['host'],
        $config['database']
    );
    $connection = new PDO($dsn, $config['username'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $connection;
}

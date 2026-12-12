<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

$envPath = __DIR__ . '/.env';
$env = is_file($envPath)
    ? parse_ini_file($envPath, false, INI_SCANNER_RAW)
    : false;

if ($env === false) {
    throw new RuntimeException('Database configuration file .env is missing or invalid.');
}

$environmentValue = static function (string $key, string $fallback) use ($env): string {
    $environmentValue = getenv($key);
    if ($environmentValue !== false && $environmentValue !== '') {
        return $environmentValue;
    }

    return isset($env[$key]) && is_string($env[$key]) ? $env[$key] : $fallback;
};

$databaseHost = $environmentValue('DB_HOST', 'localhost');
$databaseName = $environmentValue('DB_NAME', 'chameza_contact_db');
$databaseUser = $environmentValue('DB_USER', 'root');
$databasePassword = $environmentValue('DB_PASS', '');

$dsn = sprintf(
    'mysql:host=%s;dbname=%s;charset=utf8mb4',
    $databaseHost,
    $databaseName
);

$pdo = new PDO($dsn, $databaseUser, $databasePassword, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);

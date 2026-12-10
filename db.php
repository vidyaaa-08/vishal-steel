<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

$databaseHost = getenv('DB_HOST');
$databaseName = getenv('DB_NAME');
$databaseUser = getenv('DB_USER');
$databasePassword = getenv('DB_PASS');

if ($databaseHost === false) {
    $databaseHost = 'localhost';
}
if ($databaseName === false) {
    $databaseName = 'chameza_contact_db';
}
if ($databaseUser === false) {
    $databaseUser = 'root';
}
if ($databasePassword === false) {
    $databasePassword = '';
}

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

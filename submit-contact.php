<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex,nofollow,noarchive');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

function postedString(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['success' => false, 'message' => 'This endpoint accepts form submissions only.']);
}

$name = postedString('name');
$email = postedString('email');
$phone = preg_replace('/\D+/', '', postedString('phone'));
$company = postedString('company');
$subject = postedString('subject');
$message = postedString('message');
$submissionToken = strtolower(postedString('submission_token'));
$services = $_POST['services'] ?? [];
$allowedServices = [
    'Office Lockers',
    'Storage Compactors',
    'Workstation Tables',
    'Warehouse Racks',
    'Custom Metal Furniture',
    'Ergonomic Office Solutions',
];
$validServices = is_array($services);
if ($validServices) {
    foreach ($services as $service) {
        if (!is_string($service) || !in_array($service, $allowedServices, true)) {
            $validServices = false;
            break;
        }
    }
}

if (
    mb_strlen($name) < 2 || mb_strlen($name) > 150 ||
    filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 254 ||
    strlen($phone) !== 10 ||
    mb_strlen($company) > 150 ||
    mb_strlen($subject) < 3 || mb_strlen($subject) > 200 ||
    mb_strlen($message) < 10 || mb_strlen($message) > 10000 ||
    !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/', $submissionToken) ||
    !$validServices || count($services) === 0
) {
    respond(422, ['success' => false, 'message' => 'Please review your details and try submitting again.']);
}

try {
    require __DIR__ . '/db.php';

    $statement = $pdo->prepare(
        'INSERT INTO enquiries
            (submission_token, name, email, phone, company, subject, services, message)
         VALUES
            (:submission_token, :name, :email, :phone, :company, :subject, :services, :message)'
    );
    $statement->execute([
        ':submission_token' => $submissionToken,
        ':name' => $name,
        ':email' => $email,
        ':phone' => $phone,
        ':company' => $company === '' ? null : $company,
        ':subject' => $subject,
        ':services' => json_encode(array_values($services), JSON_UNESCAPED_UNICODE),
        ':message' => $message,
    ]);

    respond(201, ['success' => true, 'message' => 'Your enquiry has been received.']);
} catch (PDOException $exception) {
    $driverError = $exception->errorInfo[1] ?? null;
    if ($driverError === 1062) {
        respond(200, ['success' => true, 'message' => 'This enquiry has already been received.']);
    }

    error_log('Contact enquiry database insert failed: ' . $exception->getMessage());
    respond(500, ['success' => false, 'message' => 'We could not save your enquiry right now. Please try again later.']);
}

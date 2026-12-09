<?php

declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/phpmailer/Exception.php';
require_once __DIR__ . '/phpmailer/PHPMailer.php';
require_once __DIR__ . '/phpmailer/SMTP.php';

/*
 * Private settings (SMTP login, reCAPTCHA secret, recipients) live in
 * teposcloud-config.php, one folder ABOVE public_html, so they are never served
 * by the web server and never stored in the website repository.
 */
$configFile = null;
$searchDir = __DIR__;
for ($level = 0; $level < 8; $level++) {
    if (basename($searchDir) === 'public_html') {
        $configFile = dirname($searchDir) . '/teposcloud-config.php';
        break;
    }
    $parentDir = dirname($searchDir);
    if ($parentDir === $searchDir) {
        break;
    }
    $searchDir = $parentDir;
}

$config = ($configFile !== null && is_file($configFile)) ? require $configFile : null;
if (!is_array($config) || !isset($config['smtp'], $config['recaptcha'], $config['recipient'])) {
    error_log('submission.php: teposcloud-config.php was not found or is incomplete.');
    respond(500, ['ok' => false, 'message' => 'Sorry, we could not send your request right now. Please call 01254 664 064.']);
}

$smtp = $config['smtp'];
$recaptcha = $config['recaptcha'];
$recipientAddress = (string) $config['recipient']['address'];
$recipientName = (string) $config['recipient']['name'];
$copyAddress = (string) ($config['copy']['address'] ?? '');
$copyName = (string) ($config['copy']['name'] ?? '');

/**
 * Return a JSON response and stop further processing.
 *
 * @param array<string, mixed> $payload
 */
function respond(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Read a scalar JSON value as a trimmed, single-line string.
 *
 * @param array<string, mixed> $input
 */
function inputValue(array $input, string $key): string
{
    $value = $input[$key] ?? '';

    if (!is_string($value)) {
        return '';
    }

    return trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', $value));
}

/**
 * Ask Google to verify a single-use reCAPTCHA v3 token.
 *
 * @return array<string, mixed>
 */
function verifyRecaptchaToken(string $token, string $secretKey): array
{
    if (!function_exists('curl_init')) {
        throw new RuntimeException('The PHP cURL extension is required for reCAPTCHA verification.');
    }

    $curl = curl_init('https://www.google.com/recaptcha/api/siteverify');

    if ($curl === false) {
        throw new RuntimeException('Could not initialise reCAPTCHA verification.');
    }

    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'secret' => $secretKey,
            'response' => $token,
        ], '', '&', PHP_QUERY_RFC3986),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
    ]);

    $response = curl_exec($curl);
    $httpStatus = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    $curlError = curl_error($curl);
    curl_close($curl);

    if ($response === false) {
        throw new RuntimeException('reCAPTCHA verification request failed: ' . $curlError);
    }

    if ($httpStatus !== 200) {
        throw new RuntimeException('reCAPTCHA verification returned HTTP ' . $httpStatus . '.');
    }

    try {
        $result = json_decode($response, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $exception) {
        throw new RuntimeException('reCAPTCHA returned an invalid response.', 0, $exception);
    }

    if (!is_array($result)) {
        throw new RuntimeException('reCAPTCHA returned an unexpected response.');
    }

    return $result;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'message' => 'This endpoint only accepts form submissions.']);
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 12_000) {
    respond(413, ['ok' => false, 'message' => 'The submitted form is too large.']);
}

$rawInput = file_get_contents('php://input');

if ($rawInput === false || strlen($rawInput) > 12_000) {
    respond(413, ['ok' => false, 'message' => 'The submitted form is too large.']);
}

try {
    $input = json_decode($rawInput, true, 512, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    respond(400, ['ok' => false, 'message' => 'The form submission was invalid.']);
}

if (!is_array($input)) {
    respond(400, ['ok' => false, 'message' => 'The form submission was invalid.']);
}

// Silently accept honeypot submissions so automated senders do not retry them.
if (inputValue($input, 'website') !== '') {
    respond(200, ['ok' => true, 'message' => 'Your request has been sent.']);
}

$name = inputValue($input, 'name');
$company = inputValue($input, 'company');
$email = inputValue($input, 'email');
$phone = inputValue($input, 'phone');
$jobTitle = inputValue($input, 'job');
$sites = inputValue($input, 'sites');
$consentGiven = ($input['consent'] ?? false) === true;
$allowedSiteCounts = ['1 site', '2–10 sites', '11–50 sites', '50+ sites', 'International'];
$errors = [];

if ($name === '' || mb_strlen($name) > 100) {
    $errors['name'] = 'Enter your name.';
}

if ($company === '' || mb_strlen($company) > 120) {
    $errors['company'] = 'Enter your company name.';
}

if (filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 254) {
    $errors['email'] = 'Enter a valid business email address.';
}

if (!preg_match('/^[0-9+\s().-]{7,40}$/', $phone)) {
    $errors['phone'] = 'Enter a valid phone number.';
}

if ($jobTitle === '' || mb_strlen($jobTitle) > 100) {
    $errors['job'] = 'Enter your job title.';
}

if (!in_array($sites, $allowedSiteCounts, true)) {
    $errors['sites'] = 'Choose how many sites you operate.';
}

if (!$consentGiven) {
    $errors['consent'] = 'You must agree to the Privacy Policy and Terms.';
}

if ($errors !== []) {
    respond(422, [
        'ok' => false,
        'message' => 'Please check the highlighted fields.',
        'errors' => $errors,
    ]);
}

$recaptchaToken = inputValue($input, 'recaptcha_token');

if ($recaptchaToken === '') {
    respond(403, ['ok' => false, 'message' => 'We could not verify your request. Please refresh the page and try again.']);
}

try {
    if (str_starts_with($recaptcha['secret_key'], 'replace-with-')) {
        throw new RuntimeException('The reCAPTCHA secret key has not been configured.');
    }

    $recaptchaResult = verifyRecaptchaToken($recaptchaToken, $recaptcha['secret_key']);
} catch (Throwable $exception) {
    error_log('TEPOS website reCAPTCHA verification failed: ' . $exception->getMessage());

    respond(503, ['ok' => false, 'message' => 'We could not verify your request right now. Please try again later.']);
}

$recaptchaPassed = ($recaptchaResult['success'] ?? false) === true
    && is_numeric($recaptchaResult['score'] ?? null)
    && (float) $recaptchaResult['score'] >= $recaptcha['minimum_score']
    && ($recaptchaResult['action'] ?? '') === $recaptcha['action']
    && in_array($recaptchaResult['hostname'] ?? '', $recaptcha['allowed_hostnames'], true);

if (!$recaptchaPassed) {
    $auditDetails = [
        'success' => $recaptchaResult['success'] ?? false,
        'score' => $recaptchaResult['score'] ?? null,
        'action' => $recaptchaResult['action'] ?? null,
        'hostname' => $recaptchaResult['hostname'] ?? null,
        'errors' => $recaptchaResult['error-codes'] ?? [],
    ];
    error_log('TEPOS website reCAPTCHA rejected a submission: ' . json_encode($auditDetails));

    respond(403, ['ok' => false, 'message' => 'We could not verify your request. Please refresh the page and try again.']);
}

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$submittedAt = (new DateTimeImmutable('now', new DateTimeZone('Europe/London')))->format('j F Y \a\t H:i');

$htmlBody = sprintf(
    '<h1>New TEPOS demo request</h1>'
    . '<table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">'
    . '<tr><th align="left">Name</th><td>%s</td></tr>'
    . '<tr><th align="left">Company</th><td>%s</td></tr>'
    . '<tr><th align="left">Business email</th><td>%s</td></tr>'
    . '<tr><th align="left">Phone number</th><td>%s</td></tr>'
    . '<tr><th align="left">Job title</th><td>%s</td></tr>'
    . '<tr><th align="left">Number of sites</th><td>%s</td></tr>'
    . '<tr><th align="left">Submitted</th><td>%s</td></tr>'
    . '</table>',
    $escape($name),
    $escape($company),
    $escape($email),
    $escape($phone),
    $escape($jobTitle),
    $escape($sites),
    $submittedAt
);

$textBody = implode(PHP_EOL, [
    'New TEPOS demo request',
    '',
    "Name: {$name}",
    "Company: {$company}",
    "Business email: {$email}",
    "Phone number: {$phone}",
    "Job title: {$jobTitle}",
    "Number of sites: {$sites}",
    "Submitted: {$submittedAt}",
]);

try {
    if ($smtp['host'] === 'smtp.example.com' || str_contains($smtp['password'], 'replace-with-')) {
        throw new RuntimeException('SMTP credentials have not been configured.');
    }

    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $smtp['host'];
    $mail->Port = $smtp['port'];
    $mail->SMTPAuth = true;
    $mail->Username = $smtp['username'];
    $mail->Password = $smtp['password'];
    $mail->SMTPSecure = $smtp['encryption'];
    $mail->CharSet = PHPMailer::CHARSET_UTF8;

    $mail->setFrom($smtp['from_address'], $smtp['from_name']);
    $mail->addAddress($recipientAddress, $recipientName);
    if ($copyAddress !== '') {
        $mail->addCC($copyAddress, $copyName);
    }
    $mail->addReplyTo($email, $name);
    $mail->Subject = 'New TEPOS demo request – ' . $company;
    $mail->isHTML(true);
    $mail->Body = $htmlBody;
    $mail->AltBody = $textBody;
    $mail->send();

    respond(200, ['ok' => true, 'message' => 'Your request has been sent.']);
} catch (Throwable $exception) {
    error_log('TEPOS website demo request failed: ' . $exception->getMessage());

    respond(500, ['ok' => false, 'message' => 'We could not send your request right now. Please try again later.']);
}

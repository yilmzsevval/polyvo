<?php
/*
 * Polyvo waitlist endpoint for shared PHP hosting (cPanel, e.g. Güzel Hosting).
 * Receives a JSON POST from index.html and appends the sign-up to a CSV file
 * stored OUTSIDE the public web folder (one level above public_html), so it
 * cannot be downloaded from the website. Open it from the hosting file manager.
 *
 * Responses: 201 saved, 409 already on the list, 400 invalid, 405 wrong method,
 * 429 too many attempts, 500 storage problem.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $code, string $status): void {
    http_response_code($code);
    echo json_encode(['status' => $status]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    reply(405, 'method_not_allowed');
}

// Data folder: ../polyvo-data (outside public_html). Falls back to ./data,
// which is protected by its own .htaccess, if the parent is not writable.
$dataDir = dirname(__DIR__) . '/polyvo-data';
if (!is_dir($dataDir) && !@mkdir($dataDir, 0700, true)) {
    $dataDir = __DIR__ . '/data';
    if (!is_dir($dataDir) && !@mkdir($dataDir, 0700, true)) {
        reply(500, 'storage_error');
    }
    if (!file_exists($dataDir . '/.htaccess')) {
        @file_put_contents($dataDir . '/.htaccess', "Require all denied\nDeny from all\n");
    }
}
$csvFile = $dataDir . '/waitlist.csv';
$rateFile = $dataDir . '/rate.json';

$raw = file_get_contents('php://input', false, null, 0, 4096);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) {
    reply(400, 'invalid');
}

// Honeypot: bots fill the hidden "website" field. Pretend success.
if (!empty($in['website'])) {
    reply(201, 'ok');
}

$email = strtolower(trim((string)($in['email'] ?? '')));
// Reject values a spreadsheet could treat as a formula (CSV injection).
if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/^[=+\-@\t\r]/', $email)) {
    reply(400, 'invalid');
}

$allowedLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'unsure'];
$allowedNative = ['tr', 'es', 'pt', 'ar', 'zh', 'ja', 'ko', 'hi', 'ru', 'de', 'fr', 'it', 'id', 'vi', 'other'];
$level = in_array($in['level'] ?? '', $allowedLevels, true) ? $in['level'] : '';
$native = in_array($in['native_language'] ?? '', $allowedNative, true) ? $in['native_language'] : '';
$uiLang = in_array($in['ui_lang'] ?? '', ['en', 'tr'], true) ? $in['ui_lang'] : '';
$source = preg_replace('/[^a-z0-9_-]/i', '', substr((string)($in['source'] ?? 'landing'), 0, 64));

// Simple rate limit: at most 10 attempts per IP per hour (IP stored hashed).
$ipKey = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|polyvo');
$now = time();
$rf = @fopen($rateFile, 'c+');
if ($rf && flock($rf, LOCK_EX)) {
    $rates = json_decode(stream_get_contents($rf) ?: '{}', true) ?: [];
    foreach ($rates as $k => $list) {
        $rates[$k] = array_values(array_filter($list, fn($t) => $t > $now - 3600));
        if (!$rates[$k]) unset($rates[$k]);
    }
    $rates[$ipKey][] = $now;
    $tooMany = count($rates[$ipKey]) > 10;
    ftruncate($rf, 0);
    rewind($rf);
    fwrite($rf, json_encode($rates));
    flock($rf, LOCK_UN);
    fclose($rf);
    if ($tooMany) reply(429, 'rate_limited');
}

$fh = @fopen($csvFile, 'c+');
if (!$fh || !flock($fh, LOCK_EX)) {
    reply(500, 'storage_error');
}
$isNew = filesize($csvFile) === 0;
rewind($fh);
while (($row = fgetcsv($fh, 0, ',', '"', '')) !== false) {
    if (isset($row[1]) && $row[1] === $email) {
        flock($fh, LOCK_UN);
        fclose($fh);
        reply(409, 'duplicate');
    }
}
fseek($fh, 0, SEEK_END);
if ($isNew) {
    fputcsv($fh, ['created_at', 'email', 'level', 'native_language', 'ui_lang', 'source'], ',', '"', '');
}
fputcsv($fh, [gmdate('c'), $email, $level, $native, $uiLang, $source], ',', '"', '');
fflush($fh);
flock($fh, LOCK_UN);
fclose($fh);

reply(201, 'ok');

<?php
// Receives the website enquiry form and saves it for the admin panel.
require __DIR__ . '/bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['error' => 'Method not allowed'], 405);

$in = $_POST;
if (!$in) {
    $raw = json_decode((string)file_get_contents('php://input'), true);
    if (is_array($raw)) $in = $raw;
}
// Spam trap: real visitors never fill the hidden "website" field.
if (!empty($in['website'])) json_out(['ok' => true]);

$name = clean((string)($in['name'] ?? ''), 120);
$contact = clean((string)($in['contact'] ?? ''), 160);
$interest = clean((string)($in['interest'] ?? ''), 120);
$code = strtoupper(clean((string)($in['code'] ?? ''), 40));
$message = clean((string)($in['message'] ?? ''), 3000);

$errors = [];
if (mb_strlen($name) < 2) $errors['name'] = 'Please enter your name.';
$digits = preg_replace('/\D/', '', $contact);
if (!filter_var($contact, FILTER_VALIDATE_EMAIL) && strlen((string)$digits) < 8) $errors['contact'] = 'Please enter a valid phone number or email.';
if ($errors) json_out(['ok' => false, 'errors' => $errors], 422);

// Simple flood protection: at most 5 enquiries per 10 minutes from one address.
$ip = client_ip();
$st = db()->prepare("SELECT COUNT(*) FROM enquiries WHERE ip=? AND created_at > datetime('now','localtime','-10 minutes')");
$st->execute([$ip]);
if ((int)$st->fetchColumn() >= 5) json_out(['ok' => false, 'error' => 'Too many enquiries. Please call us instead.'], 429);

db()->prepare('INSERT INTO enquiries(name,contact,interest,code,message,ip) VALUES(?,?,?,?,?,?)')
    ->execute([$name, $contact, $interest, $code, $message, $ip]);

// Optional email alert (set "Notify email" in the admin panel; needs mail() on the host).
$to = setting('notify_email');
if ($to && filter_var($to, FILTER_VALIDATE_EMAIL)) {
    $body = "New enquiry from the Cam Wood website\n\nName: $name\nContact: $contact\nInterested in: $interest\nDesign code: $code\n\n$message\n";
    @mail($to, 'New Cam Wood enquiry: ' . $name, $body, 'Content-Type: text/plain; charset=UTF-8');
}
json_out(['ok' => true]);

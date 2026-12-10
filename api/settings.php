<?php
// Public showroom details shown on the website (address, hours, phone, WhatsApp, email).
require __DIR__ . '/bootstrap.php';
$out = [];
foreach (['address', 'hours', 'phone', 'whatsapp', 'email'] as $k) $out[$k] = setting($k);
json_out($out);

<?php
// Cam Wood backend — shared setup. Uses SQLite (built into PHP) so no database server is needed.
declare(strict_types=1);

const FAMILIES = [
    'membrane' => 'Membrane Doors',
    'texture'  => 'Texture Doors',
    'double'   => 'Double Doors',
    'digital'  => 'Digital Doors',
    'glass'    => 'Glass Doors',
    'window'   => 'Solid Wood Windows',
    'jali'     => 'Jali & Glass Windows',
];
const STATUSES = ['new' => 'New', 'contacted' => 'Contacted', 'closed' => 'Closed'];

define('ROOT', dirname(__DIR__));
define('DATA_DIR', ROOT . '/data');
define('UPLOAD_DIR', ROOT . '/uploads/products');
define('UPLOAD_URL', 'uploads/products');

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    foreach ([DATA_DIR, UPLOAD_DIR] as $d) if (!is_dir($d)) mkdir($d, 0755, true);
    protect_dirs();
    $fresh = !file_exists(DATA_DIR . '/camwood.sqlite');
    $pdo = new PDO('sqlite:' . DATA_DIR . '/camwood.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
    $pdo->exec("CREATE TABLE IF NOT EXISTS products(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        family TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        visible INTEGER NOT NULL DEFAULT 1,
        sort INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))");
    $pdo->exec("CREATE TABLE IF NOT EXISTS enquiries(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, contact TEXT NOT NULL,
        interest TEXT NOT NULL DEFAULT '', code TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
        note TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))");
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '')");
    if ($fresh) seed($pdo);
    return $pdo;
}

// Keep the database and uploads safe on Apache hosts (most shared hosting).
function protect_dirs(): void {
    $deny = "Require all denied\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n";
    if (!file_exists(DATA_DIR . '/.htaccess')) file_put_contents(DATA_DIR . '/.htaccess', $deny);
    $noexec = "<FilesMatch \"\\.(php|phtml|php\\d|phar|cgi|pl|py|sh)$\">\nRequire all denied\n</FilesMatch>\nOptions -Indexes\n";
    $up = dirname(UPLOAD_DIR);
    if (!file_exists($up . '/.htaccess')) file_put_contents($up . '/.htaccess', $noexec);
}

function seed(PDO $pdo): void {
    $defaults = [
        'address' => 'S.14/81-A-4-1-B, Maldahiya, Ground Floor, Front of Singh Medical & Research Centre, Varanasi, Uttar Pradesh – 221002.',
        'hours' => 'Monday – Saturday, 10:00 AM – 9:00 PM',
        'phone' => '9580466287',
        'whatsapp' => '',
        'email' => '',
        'notify_email' => '',
        'admin_hash' => '',
    ];
    $st = $pdo->prepare('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)');
    foreach ($defaults as $k => $v) $st->execute([$k, $v]);
    $file = __DIR__ . '/seed.json';
    if (!file_exists($file)) return;
    $items = json_decode((string)file_get_contents($file), true) ?: [];
    $ins = $pdo->prepare('INSERT OR IGNORE INTO products(code,family,name,description,image,sort) VALUES(?,?,?,?,?,?)');
    $pdo->beginTransaction();
    foreach ($items as $i => [$code, $family]) {
        $ins->execute([$code, $family, '', '', "img/cat/$code.jpg", $i]);
    }
    $pdo->commit();
}

function setting(string $key, string $default = ''): string {
    $st = db()->prepare('SELECT value FROM settings WHERE key=?');
    $st->execute([$key]);
    $v = $st->fetchColumn();
    return $v === false ? $default : (string)$v;
}
function set_setting(string $key, string $value): void {
    db()->prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')->execute([$key, $value]);
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function client_ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64); }
function h(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function clean(string $s, int $max): string {
    $s = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s) ?? '');
    return mb_substr($s, 0, $max);
}

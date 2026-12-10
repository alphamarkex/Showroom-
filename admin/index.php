<?php
// Cam Wood admin panel: enquiries inbox, product manager, showroom settings.
declare(strict_types=1);
require dirname(__DIR__) . '/api/bootstrap.php';

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
session_name('cwadmin');
session_start();
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
$csrf = $_SESSION['csrf'];
$hash = setting('admin_hash');
$authed = !empty($_SESSION['admin']) && $hash !== '';

function go(string $q = '', string $flash = '', string $kind = 'ok'): void {
    if ($flash) $_SESSION['flash'] = [$kind, $flash];
    header('Location: index.php' . ($q ? '?' . $q : ''));
    exit;
}
function save_upload(array $f, string $code): string {
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) throw new RuntimeException('Upload failed. Please try a smaller image (under 8 MB).');
    if ($f['size'] > 8 * 1024 * 1024) throw new RuntimeException('Image is larger than 8 MB.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
    if (!$ext) throw new RuntimeException('Please upload a JPG, PNG or WebP image.');
    $base = preg_replace('/[^A-Za-z0-9-]/', '', $code) . '-' . bin2hex(random_bytes(4));
    // Resize to a sensible web size when the GD extension is available.
    if (function_exists('imagecreatefromstring') && ($src = @imagecreatefromstring((string)file_get_contents($f['tmp_name'])))) {
        $w = imagesx($src); $hgt = imagesy($src); $max = 1400;
        $k = min(1, $max / max($w, $hgt));
        $nw = (int)round($w * $k); $nh = (int)round($hgt * $k);
        $dst = imagecreatetruecolor($nw, $nh);
        imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255));
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $hgt);
        imagejpeg($dst, UPLOAD_DIR . "/$base.jpg", 85);
        imagedestroy($src); imagedestroy($dst);
        return UPLOAD_URL . "/$base.jpg";
    }
    if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . "/$base.$ext")) throw new RuntimeException('Could not save the image. Check that the uploads folder is writable.');
    return UPLOAD_URL . "/$base.$ext";
}
function remove_upload(string $path): void {
    if (str_starts_with($path, UPLOAD_URL . '/')) {
        $file = ROOT . '/' . $path;
        if (is_file($file)) @unlink($file);
    }
}

/* ---------- POST actions ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $a = (string)($_POST['action'] ?? '');
    if (!hash_equals($csrf, (string)($_POST['csrf'] ?? ''))) go('', 'Your session expired. Please try again.', 'err');

    if ($a === 'setup' && $hash === '') {
        $p = (string)($_POST['password'] ?? '');
        if (strlen($p) < 8 || $p !== ($_POST['confirm'] ?? '')) go('', 'Passwords must match and be at least 8 characters.', 'err');
        set_setting('admin_hash', password_hash($p, PASSWORD_DEFAULT));
        session_regenerate_id(true); $_SESSION['admin'] = 1;
        go('', 'Admin password created. Welcome!');
    }
    if ($a === 'login') {
        $fails = $_SESSION['fails'] ?? 0;
        if ($fails >= 5 && time() - ($_SESSION['fail_at'] ?? 0) < 300) go('', 'Too many attempts. Please wait 5 minutes.', 'err');
        if ($hash && password_verify((string)($_POST['password'] ?? ''), $hash)) {
            session_regenerate_id(true); $_SESSION['admin'] = 1; unset($_SESSION['fails']);
            go();
        }
        $_SESSION['fails'] = $fails + 1; $_SESSION['fail_at'] = time(); sleep(1);
        go('', 'Wrong password.', 'err');
    }
    if (!$authed) go();
    if ($a === 'logout') { $_SESSION = []; session_destroy(); header('Location: index.php'); exit; }

    $id = (int)($_POST['id'] ?? 0);
    $back = (string)($_POST['back'] ?? '');
    try {
        switch ($a) {
            case 'enquiry_update':
                $status = array_key_exists($_POST['status'] ?? '', STATUSES) ? $_POST['status'] : 'new';
                db()->prepare('UPDATE enquiries SET status=?, note=? WHERE id=?')->execute([$status, clean((string)($_POST['note'] ?? ''), 2000), $id]);
                go($back, 'Enquiry updated.');
            case 'enquiry_delete':
                db()->prepare('DELETE FROM enquiries WHERE id=?')->execute([$id]);
                go($back, 'Enquiry deleted.');
            case 'product_save':
                $code = strtoupper(clean((string)($_POST['code'] ?? ''), 40));
                $family = (string)($_POST['family'] ?? '');
                if (!preg_match('/^[A-Z0-9][A-Z0-9-]{0,39}$/', $code)) throw new RuntimeException('Code can use letters, numbers and dashes only, for example CW-122.');
                if (!array_key_exists($family, FAMILIES)) throw new RuntimeException('Please choose a category.');
                $dupe = db()->prepare('SELECT id FROM products WHERE code=? AND id<>?');
                $dupe->execute([$code, $id]);
                if ($dupe->fetchColumn()) throw new RuntimeException("Code $code is already used by another product.");
                $fields = [$code, $family, clean((string)($_POST['name'] ?? ''), 120), clean((string)($_POST['description'] ?? ''), 2000), isset($_POST['visible']) ? 1 : 0, (int)($_POST['sort'] ?? 0)];
                $hasFile = ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
                if ($id) {
                    $old = db()->prepare('SELECT image FROM products WHERE id=?'); $old->execute([$id]); $oldImg = (string)$old->fetchColumn();
                    $img = $hasFile ? save_upload($_FILES['image'], $code) : $oldImg;
                    db()->prepare("UPDATE products SET code=?,family=?,name=?,description=?,visible=?,sort=?,image=?,updated_at=datetime('now','localtime') WHERE id=?")->execute([...$fields, $img, $id]);
                    if ($hasFile && $oldImg !== $img) remove_upload($oldImg);
                    go('tab=products', "$code saved.");
                }
                if (!$hasFile) throw new RuntimeException('Please add a photo for the new product.');
                $img = save_upload($_FILES['image'], $code);
                db()->prepare('INSERT INTO products(code,family,name,description,visible,sort,image) VALUES(?,?,?,?,?,?,?)')->execute([...$fields, $img]);
                go('tab=products', "$code added to the catalogue.");
            case 'product_toggle':
                db()->prepare('UPDATE products SET visible=1-visible WHERE id=?')->execute([$id]);
                go($back, 'Visibility changed.');
            case 'product_delete':
                $st = db()->prepare('SELECT code,image FROM products WHERE id=?'); $st->execute([$id]); $p = $st->fetch();
                if ($p) { db()->prepare('DELETE FROM products WHERE id=?')->execute([$id]); remove_upload($p['image']); }
                go($back ?: 'tab=products', ($p['code'] ?? 'Product') . ' removed.');
            case 'settings_save':
                foreach (['address' => 200, 'hours' => 120, 'phone' => 40, 'whatsapp' => 40, 'email' => 120, 'notify_email' => 120] as $k => $max) set_setting($k, clean((string)($_POST[$k] ?? ''), $max));
                go('tab=settings', 'Showroom details saved. The website shows them right away.');
            case 'password_change':
                if (!password_verify((string)($_POST['current'] ?? ''), $hash)) throw new RuntimeException('Current password is wrong.');
                $p = (string)($_POST['password'] ?? '');
                if (strlen($p) < 8 || $p !== ($_POST['confirm'] ?? '')) throw new RuntimeException('New passwords must match and be at least 8 characters.');
                set_setting('admin_hash', password_hash($p, PASSWORD_DEFAULT));
                go('tab=settings', 'Password changed.');
        }
    } catch (RuntimeException $e) {
        $_SESSION['old'] = $_POST;
        go($a === 'product_save' ? 'tab=products&edit=' . ($id ?: 'new') : ($back ?: 'tab=settings'), $e->getMessage(), 'err');
    }
    go();
}

/* ---------- CSV export ---------- */
if ($authed && ($_GET['export'] ?? '') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="camwood-enquiries-' . date('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    fputcsv($out, ['Date', 'Name', 'Phone / email', 'Interested in', 'Design code', 'Message', 'Status', 'Note']);
    foreach (db()->query('SELECT * FROM enquiries ORDER BY id DESC') as $r) {
        $row = [$r['created_at'], $r['name'], $r['contact'], $r['interest'], $r['code'], $r['message'], STATUSES[$r['status']] ?? $r['status'], $r['note']];
        fputcsv($out, array_map(fn($v) => preg_match('/^[=+\-@]/', (string)$v) ? "'" . $v : $v, $row));
    }
    exit;
}

$flash = $_SESSION['flash'] ?? null; unset($_SESSION['flash']);
$old = $_SESSION['old'] ?? []; unset($_SESSION['old']);
$tab = in_array($_GET['tab'] ?? '', ['enquiries', 'products', 'settings'], true) ? $_GET['tab'] : 'enquiries';
$newCount = $authed ? (int)db()->query("SELECT COUNT(*) FROM enquiries WHERE status='new'")->fetchColumn() : 0;
$back = h(http_build_query(array_intersect_key($_GET, array_flip(['tab', 'status', 'q', 'family']))));
$tok = '<input type="hidden" name="csrf" value="' . h($csrf) . '">';
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Cam Wood Admin</title>
<style>
:root{--ink:#0b1820;--side:#0f212b;--line:#e3e7e9;--bg:#f4f6f7;--teal:#13a3b3;--teal2:#0d8494;--red:#c4453a;--mute:#6b7a82}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--teal2)}img{max-width:100%}
.wrap{display:grid;grid-template-columns:230px 1fr;min-height:100vh}
aside{background:var(--side);color:#cfe0e5;padding:22px 16px;position:sticky;top:0;height:100vh}
aside img{width:150px;display:block;margin:0 0 28px 6px}
aside a{display:flex;justify-content:space-between;align-items:center;padding:12px 12px;border-radius:10px;color:#cfe0e5;text-decoration:none;margin-bottom:4px}
aside a.on,aside a:hover{background:#ffffff12;color:#fff}.pill{background:var(--teal);color:#fff;border-radius:20px;font-size:12px;padding:1px 9px}
aside form{margin-top:24px}aside .lo{background:none;border:1px solid #ffffff30;color:#cfe0e5;border-radius:10px;padding:10px 12px;width:100%;cursor:pointer;font:inherit}
aside .site{font-size:13px;color:#8fb3bb;padding:0 12px}
main{padding:28px clamp(16px,3vw,40px);max-width:1200px;width:100%}
h1{font-size:26px;margin:0 0 4px}.sub{color:var(--mute);margin:0 0 22px}
.flash{padding:12px 16px;border-radius:10px;margin-bottom:18px;background:#e2f5f2;color:#0d5a52;border:1px solid #bde6df}.flash.err{background:#fbe9e7;color:#8a2a21;border-color:#f3c7c1}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:18px}
.bar .grow{flex:1;min-width:180px}
input,select,textarea{font:inherit;padding:10px 12px;border:1px solid #cfd6da;border-radius:10px;background:#fff;width:100%;min-height:44px}
textarea{min-height:90px;resize:vertical}input:focus,select:focus,textarea:focus{outline:2px solid #13a3b355;border-color:var(--teal)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 16px;border-radius:10px;border:1px solid var(--teal);background:var(--teal);color:#fff;font:600 14px system-ui,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
.btn.ghost{background:#fff;color:var(--teal2)}.btn.red{background:#fff;border-color:#e6b9b4;color:var(--red)}.btn.sm{min-height:36px;padding:0 12px;font-size:13px}
.chips{display:flex;gap:8px;flex-wrap:wrap}.chips a{padding:7px 14px;border-radius:20px;border:1px solid var(--line);background:#fff;text-decoration:none;color:var(--ink);font-size:14px}.chips a.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin-bottom:14px}
.enq{display:grid;grid-template-columns:1fr 320px;gap:18px}.enq h3{margin:0;font-size:18px}.meta{color:var(--mute);font-size:13px}
.tag{display:inline-block;font-size:12px;padding:2px 10px;border-radius:20px;background:#eef2f3;margin-right:6px}.tag.new{background:#13a3b3;color:#fff}.tag.contacted{background:#f2e7c9;color:#6b5210}.tag.closed{background:#e6e9eb;color:#55636a}
.msg{white-space:pre-wrap;margin:10px 0 0;background:#f7f9f9;border-radius:10px;padding:10px 12px}
.enq form{display:grid;gap:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px}
.pc{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.pc .im{aspect-ratio:1/1.35;background:#eef1f2;display:flex;align-items:center;justify-content:center}.pc img{height:100%;width:100%;object-fit:contain}
.pc .bd{padding:10px 12px;flex:1}.pc b{display:block}.pc .act{display:flex;gap:6px;padding:0 10px 12px;flex-wrap:wrap}
.pc.hid{opacity:.55}
.form2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form2 .full{grid-column:1/-1}
label{display:grid;gap:6px;font-weight:600;font-size:14px}label small{font-weight:400;color:var(--mute)}
.check{display:flex;align-items:center;gap:10px;font-weight:600}.check input{width:20px;height:20px;min-height:0}
.prev{display:flex;gap:16px;align-items:flex-start}.prev img{width:120px;border-radius:10px;border:1px solid var(--line);background:#fff}
.auth{min-height:100vh;display:grid;place-items:center;background:var(--side);padding:20px}.auth .card{width:min(420px,100%);padding:28px}.auth img{width:180px;display:block;margin:0 auto 18px}
.auth form{display:grid;gap:12px}.empty{padding:40px;text-align:center;color:var(--mute)}
@media(max-width:860px){.wrap{grid-template-columns:1fr}aside{position:static;height:auto;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:12px}aside img{width:110px;margin:0 10px 0 4px}aside a{padding:9px 12px;margin:0}aside form{margin:0 0 0 auto}aside .lo{padding:8px 12px}aside .site{display:none}.enq{grid-template-columns:1fr}.form2{grid-template-columns:1fr}}
</style>
</head>
<body>
<?php if (!$authed): ?>
<div class="auth"><div class="card">
  <img src="../img/brand/logo.png" alt="Cam Wood">
  <?php if ($flash): ?><div class="flash <?= $flash[0] === 'err' ? 'err' : '' ?>"><?= h($flash[1]) ?></div><?php endif; ?>
  <?php if ($hash === ''): ?>
    <h1>Create admin password</h1><p class="sub">First-time setup. Choose a password of at least 8 characters.</p>
    <form method="post"><?= $tok ?><input type="hidden" name="action" value="setup">
      <label>Password<input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <label>Confirm password<input type="password" name="confirm" minlength="8" required autocomplete="new-password"></label>
      <button class="btn">Create and sign in</button></form>
  <?php else: ?>
    <h1>Admin sign in</h1><p class="sub">Cam Wood website manager</p>
    <form method="post"><?= $tok ?><input type="hidden" name="action" value="login">
      <label>Password<input type="password" name="password" required autofocus autocomplete="current-password"></label>
      <button class="btn">Sign in</button></form>
  <?php endif; ?>
</div></div>
<?php else: ?>
<div class="wrap">
<aside>
  <img src="../img/brand/logo-light.png" alt="Cam Wood">
  <a href="?tab=enquiries" class="<?= $tab === 'enquiries' ? 'on' : '' ?>">Enquiries <?= $newCount ? '<span class="pill">' . $newCount . '</span>' : '' ?></a>
  <a href="?tab=products" class="<?= $tab === 'products' ? 'on' : '' ?>">Products</a>
  <a href="?tab=settings" class="<?= $tab === 'settings' ? 'on' : '' ?>">Settings</a>
  <p class="site"><a href="../" target="_blank" style="padding:0;color:#8fb3bb">View website ↗</a></p>
  <form method="post"><?= $tok ?><input type="hidden" name="action" value="logout"><button class="lo">Sign out</button></form>
</aside>
<main>
<?php if ($flash): ?><div class="flash <?= $flash[0] === 'err' ? 'err' : '' ?>" role="status"><?= h($flash[1]) ?></div><?php endif; ?>

<?php if ($tab === 'enquiries'):
  $status = array_key_exists($_GET['status'] ?? '', STATUSES) ? $_GET['status'] : '';
  $q = clean((string)($_GET['q'] ?? ''), 80);
  $sql = 'SELECT * FROM enquiries WHERE 1'; $args = [];
  if ($status) { $sql .= ' AND status=?'; $args[] = $status; }
  if ($q !== '') { $sql .= ' AND (name LIKE ? OR contact LIKE ? OR code LIKE ? OR message LIKE ?)'; array_push($args, "%$q%", "%$q%", "%$q%", "%$q%"); }
  $st = db()->prepare($sql . ' ORDER BY id DESC LIMIT 300'); $st->execute($args); $rows = $st->fetchAll();
  $counts = db()->query('SELECT status, COUNT(*) c FROM enquiries GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
?>
  <h1>Enquiries</h1><p class="sub">Messages sent from the website form, newest first.</p>
  <div class="bar">
    <div class="chips"><a href="?tab=enquiries" class="<?= $status === '' ? 'on' : '' ?>">All (<?= array_sum($counts) ?>)</a><?php foreach (STATUSES as $k => $l): ?><a href="?tab=enquiries&status=<?= $k ?>" class="<?= $status === $k ? 'on' : '' ?>"><?= $l ?> (<?= (int)($counts[$k] ?? 0) ?>)</a><?php endforeach; ?></div>
    <form class="grow" method="get"><input type="hidden" name="tab" value="enquiries"><?php if ($status): ?><input type="hidden" name="status" value="<?= h($status) ?>"><?php endif; ?><input type="search" name="q" value="<?= h($q) ?>" placeholder="Search name, phone, code…"></form>
    <a class="btn ghost" href="?export=csv">Download Excel (CSV)</a>
  </div>
  <?php if (!$rows): ?><div class="card empty">No enquiries yet. They will appear here as soon as someone sends the form on the website.</div><?php endif; ?>
  <?php foreach ($rows as $r):
    $tel = preg_replace('/[^\d+]/', '', $r['contact']); $isMail = filter_var($r['contact'], FILTER_VALIDATE_EMAIL); $wa = preg_replace('/\D/', '', $r['contact']); if (strlen($wa) === 10) $wa = '91' . $wa; ?>
  <div class="card enq">
    <div>
      <span class="tag <?= h($r['status']) ?>"><?= h(STATUSES[$r['status']] ?? $r['status']) ?></span><span class="meta"><?= h(date('d M Y, g:i a', strtotime($r['created_at']))) ?></span>
      <h3 style="margin-top:8px"><?= h($r['name']) ?></h3>
      <div><?php if ($isMail): ?><a href="mailto:<?= h($r['contact']) ?>"><?= h($r['contact']) ?></a><?php else: ?><a href="tel:<?= h($tel) ?>"><?= h($r['contact']) ?></a> · <a href="https://wa.me/<?= h($wa) ?>" target="_blank" rel="noopener">WhatsApp</a><?php endif; ?></div>
      <div class="meta" style="margin-top:6px">Interested in <b><?= h($r['interest'] ?: '—') ?></b><?= $r['code'] ? ' · Design <b>' . h($r['code']) . '</b>' : '' ?></div>
      <?php if ($r['message'] !== ''): ?><p class="msg"><?= h($r['message']) ?></p><?php endif; ?>
    </div>
    <div>
      <form method="post"><?= $tok ?><input type="hidden" name="action" value="enquiry_update"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><input type="hidden" name="back" value="<?= $back ?>">
        <select name="status" aria-label="Status"><?php foreach (STATUSES as $k => $l): ?><option value="<?= $k ?>" <?= $r['status'] === $k ? 'selected' : '' ?>><?= $l ?></option><?php endforeach; ?></select>
        <textarea name="note" placeholder="Private note, e.g. quoted ₹, visit booked…" aria-label="Note"><?= h($r['note']) ?></textarea>
        <button class="btn sm">Save</button></form>
      <form method="post" onsubmit="return confirm('Delete this enquiry permanently?')" style="margin-top:8px"><?= $tok ?><input type="hidden" name="action" value="enquiry_delete"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><input type="hidden" name="back" value="<?= $back ?>"><button class="btn red sm">Delete</button></form>
    </div>
  </div>
  <?php endforeach; ?>

<?php elseif ($tab === 'products' && isset($_GET['edit'])):
  $isNew = $_GET['edit'] === 'new';
  $p = ['id' => 0, 'code' => '', 'family' => 'membrane', 'name' => '', 'description' => '', 'image' => '', 'visible' => 1, 'sort' => 0];
  if (!$isNew) { $st = db()->prepare('SELECT * FROM products WHERE id=?'); $st->execute([(int)$_GET['edit']]); $p = $st->fetch() ?: go('tab=products', 'Product not found.', 'err'); }
  if ($old) $p = array_merge($p, array_intersect_key($old, $p), ['visible' => isset($old['visible']) ? 1 : 0]);
?>
  <h1><?= $isNew ? 'Add a product' : 'Edit ' . h($p['code']) ?></h1><p class="sub"><a href="?tab=products">← Back to products</a></p>
  <form class="card form2" method="post" enctype="multipart/form-data"><?= $tok ?>
    <input type="hidden" name="action" value="product_save"><input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
    <label>Design code<input name="code" value="<?= h($p['code']) ?>" required placeholder="e.g. CW-122" pattern="[A-Za-z0-9][A-Za-z0-9\-]{0,39}"></label>
    <label>Category<select name="family"><?php foreach (FAMILIES as $k => $l): ?><option value="<?= $k ?>" <?= $p['family'] === $k ? 'selected' : '' ?>><?= h($l) ?></option><?php endforeach; ?></select></label>
    <label class="full">Product name <small>(optional — shown in the catalogue preview)</small><input name="name" value="<?= h($p['name']) ?>" placeholder="e.g. Royal Teak Membrane Door"></label>
    <label class="full">Details <small>(sizes, finish, price on request…)</small><textarea name="description" rows="4"><?= h($p['description']) ?></textarea></label>
    <div class="full prev">
      <?php if ($p['image']): ?><img src="../<?= h($p['image']) ?>" alt="Current photo"><?php endif; ?>
      <label style="flex:1">Photo <small><?= $isNew ? 'JPG, PNG or WebP, up to 8 MB. A tall photo of the full door works best.' : 'Choose a new file only if you want to replace the photo.' ?></small><input type="file" name="image" accept="image/jpeg,image/png,image/webp" <?= $isNew ? 'required' : '' ?>></label>
    </div>
    <label>Order <small>(lower numbers show first)</small><input type="number" name="sort" value="<?= (int)$p['sort'] ?>"></label>
    <label class="check" style="align-self:end"><input type="checkbox" name="visible" <?= $p['visible'] ? 'checked' : '' ?>> Show on website</label>
    <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn"><?= $isNew ? 'Add product' : 'Save changes' ?></button><a class="btn ghost" href="?tab=products">Cancel</a></div>
  </form>
  <?php if (!$isNew): ?>
  <form method="post" onsubmit="return confirm('Remove <?= h($p['code']) ?> from the website permanently?')"><?= $tok ?><input type="hidden" name="action" value="product_delete"><input type="hidden" name="id" value="<?= (int)$p['id'] ?>"><button class="btn red">Remove this product</button></form>
  <?php endif; ?>

<?php elseif ($tab === 'products'):
  $fam = array_key_exists($_GET['family'] ?? '', FAMILIES) ? $_GET['family'] : '';
  $q = clean((string)($_GET['q'] ?? ''), 60);
  $sql = 'SELECT * FROM products WHERE 1'; $args = [];
  if ($fam) { $sql .= ' AND family=?'; $args[] = $fam; }
  if ($q !== '') { $sql .= ' AND (code LIKE ? OR name LIKE ? OR description LIKE ?)'; array_push($args, "%$q%", "%$q%", "%$q%"); }
  $st = db()->prepare($sql . ' ORDER BY family, sort, code'); $st->execute($args); $rows = $st->fetchAll();
  $fc = db()->query('SELECT family, COUNT(*) FROM products GROUP BY family')->fetchAll(PDO::FETCH_KEY_PAIR);
?>
  <h1>Products</h1><p class="sub">Everything in the website catalogue. Hidden products stay saved but don't show on the site.</p>
  <div class="bar">
    <a class="btn" href="?tab=products&edit=new">+ Add product</a>
    <form class="grow" method="get"><input type="hidden" name="tab" value="products"><?php if ($fam): ?><input type="hidden" name="family" value="<?= h($fam) ?>"><?php endif; ?><input type="search" name="q" value="<?= h($q) ?>" placeholder="Search by code or name…"></form>
  </div>
  <div class="chips" style="margin-bottom:18px"><a href="?tab=products" class="<?= $fam === '' ? 'on' : '' ?>">All (<?= array_sum($fc) ?>)</a><?php foreach (FAMILIES as $k => $l): ?><a href="?tab=products&family=<?= $k ?>" class="<?= $fam === $k ? 'on' : '' ?>"><?= h($l) ?> (<?= (int)($fc[$k] ?? 0) ?>)</a><?php endforeach; ?></div>
  <?php if (!$rows): ?><div class="card empty">No products match.</div><?php endif; ?>
  <div class="grid">
  <?php foreach ($rows as $r): ?>
    <div class="pc <?= $r['visible'] ? '' : 'hid' ?>">
      <a class="im" href="?tab=products&edit=<?= (int)$r['id'] ?>"><img src="../<?= h($r['image']) ?>" alt="<?= h($r['code']) ?>" loading="lazy"></a>
      <div class="bd"><b><?= h($r['code']) ?></b><span class="meta"><?= h(FAMILIES[$r['family']] ?? $r['family']) ?><?= $r['visible'] ? '' : ' · hidden' ?></span><?php if ($r['name']): ?><div style="font-size:13px"><?= h($r['name']) ?></div><?php endif; ?></div>
      <div class="act">
        <a class="btn ghost sm" href="?tab=products&edit=<?= (int)$r['id'] ?>">Edit</a>
        <form method="post"><?= $tok ?><input type="hidden" name="action" value="product_toggle"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><input type="hidden" name="back" value="<?= $back ?>"><button class="btn ghost sm"><?= $r['visible'] ? 'Hide' : 'Show' ?></button></form>
        <form method="post" onsubmit="return confirm('Remove <?= h($r['code']) ?> permanently?')"><?= $tok ?><input type="hidden" name="action" value="product_delete"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><input type="hidden" name="back" value="<?= $back ?>"><button class="btn red sm">Remove</button></form>
      </div>
    </div>
  <?php endforeach; ?>
  </div>

<?php else: ?>
  <h1>Settings</h1><p class="sub">Showroom details shown on the website, and your admin password.</p>
  <form class="card form2" method="post"><?= $tok ?><input type="hidden" name="action" value="settings_save">
    <label class="full">Showroom address<input name="address" value="<?= h(setting('address')) ?>"></label>
    <label>Opening hours<input name="hours" value="<?= h(setting('hours')) ?>"></label>
    <label>Phone<input name="phone" value="<?= h(setting('phone')) ?>"></label>
    <label>WhatsApp number <small>(with country code, e.g. 919876543210)</small><input name="whatsapp" value="<?= h(setting('whatsapp')) ?>"></label>
    <label>Public email<input type="email" name="email" value="<?= h(setting('email')) ?>"></label>
    <label class="full">Email me new enquiries at <small>(optional; needs email sending enabled on your hosting)</small><input type="email" name="notify_email" value="<?= h(setting('notify_email')) ?>"></label>
    <div class="full"><button class="btn">Save details</button></div>
  </form>
  <form class="card form2" method="post"><?= $tok ?><input type="hidden" name="action" value="password_change">
    <h3 class="full" style="margin:0">Change password</h3>
    <label class="full">Current password<input type="password" name="current" required autocomplete="current-password"></label>
    <label>New password<input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
    <label>Confirm new password<input type="password" name="confirm" minlength="8" required autocomplete="new-password"></label>
    <div class="full"><button class="btn">Change password</button></div>
  </form>
<?php endif; ?>
</main>
</div>
<?php endif; ?>
</body>
</html>

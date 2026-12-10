<?php
// Public list of visible products for the website catalogue.
require __DIR__ . '/bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'GET') json_out(['error' => 'Method not allowed'], 405);

$order = "CASE family WHEN 'membrane' THEN 0 WHEN 'texture' THEN 1 WHEN 'double' THEN 2 WHEN 'digital' THEN 3 WHEN 'glass' THEN 4 WHEN 'window' THEN 5 ELSE 6 END";
$rows = db()->query("SELECT code,family,name,description,image FROM products WHERE visible=1 ORDER BY $order, sort, code")->fetchAll();
json_out(['products' => $rows, 'families' => FAMILIES]);

<?php
/*
 * router.php  |  Hanya untuk menjalankan di laptop:
 *     php -S localhost:8000 -t dashboard router.php
 *
 * Meneruskan /olap-penjualan/* ke Tomcat (localhost:8080), sehingga OLAP view satu
 * alamat dengan dashboard. Ini sama dengan reverse proxy nginx di server, dan
 * dibutuhkan oleh iframe di olap.html (tinggi otomatis dan tautan balik ke Analysis).
 * Alamat lain dilayani apa adanya oleh server bawaan PHP.
 */
const TOMCAT = 'http://127.0.0.1:8080';

$uri = $_SERVER['REQUEST_URI'];
if (strpos($uri, '/olap-penjualan/') !== 0) {
    return false;
}

$header = [];
if (!empty($_SERVER['HTTP_COOKIE']))  $header[] = 'Cookie: ' . $_SERVER['HTTP_COOKIE'];
if (!empty($_SERVER['CONTENT_TYPE'])) $header[] = 'Content-Type: ' . $_SERVER['CONTENT_TYPE'];

$ctx = stream_context_create(['http' => [
    'method'          => $_SERVER['REQUEST_METHOD'],
    'header'          => $header,
    'content'         => file_get_contents('php://input'),
    'ignore_errors'   => true,
    'follow_location' => 0,
]]);
$body = @file_get_contents(TOMCAT . $uri, false, $ctx);
if ($body === false) {
    http_response_code(502);
    exit('Tomcat tidak bisa dihubungi di ' . TOMCAT . '. Jalankan Tomcat dulu.');
}

foreach ($http_response_header as $i => $h) {
    if ($i === 0) {
        preg_match('#\s(\d{3})#', $h, $m);
        http_response_code((int) $m[1]);
    } elseif (preg_match('#^(content-type|set-cookie|location|content-disposition):#i', $h)) {
        header(str_replace(TOMCAT, '', $h), false);
    }
}
echo $body;

<?php
/*
 * api.php  |  Backend kecil Dashboard & Analysis — DW Kelompok 1
 * Membaca db_warehouse (MariaDB) dan mengembalikan JSON untuk chart/tabel.
 *
 * Contoh pemakaian:
 *   api.php?q=tahun
 *   api.php?q=kpi&tahun=2013
 *   api.php?q=tren&tahun=2013&kategori=Bikes
 *   api.php?q=produk_top&tahun=2013
 *   api.php?q=wilayah&tahun=2013
 *   api.php?q=margin_kategori&tahun=2013
 *   api.php?q=reseller_top&tahun=2013
 *   api.php?q=kpi&tahun=2013&negara=Australia      (filter negara dari klik chart)
 *   api.php?q=analisis                             (semua angka untuk laman Analysis)
 *   api.php?q=pesanan&tahun=2013&hal=2             (penjelajah pesanan, 20 per halaman)
 *
 * Coba dijalankan:  php -S localhost:8000   (dari folder dashboard/)
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$cfg = require __DIR__ . '/config.php';
try {
    $db = new PDO($cfg['dsn'], $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Koneksi database gagal']); // detail tidak dikirim ke browser
    exit;
}

// ---------- filter dari URL, selalu lewat parameter, tidak pernah ditempel ke SQL ----------
$tahun    = isset($_GET['tahun']) && ctype_digit($_GET['tahun']) ? (int) $_GET['tahun'] : null;
$kategori = isset($_GET['kategori']) && $_GET['kategori'] !== '' ? $_GET['kategori'] : null;
$negara   = isset($_GET['negara'])   && $_GET['negara']   !== '' ? $_GET['negara']   : null;

// Kode negara dari dim_wilayah (kode_negara) dipetakan ke nama yang dipakai di UI.
// "Negara" di cube kita sebenarnya grain wilayah (dim_wilayah), bukan tabel negara terpisah.
const NEGARA_KE_KODE = [
    'United States'  => 'US',
    'Canada'         => 'CA',
    'France'         => 'FR',
    'Germany'        => 'DE',
    'Australia'      => 'AU',
    'United Kingdom' => 'GB',
];

// $negara: nama negara dari klik chart (cross-filter). Dipetakan ke kode_negara,
// lalu dicocokkan lewat subquery ke dim_wilayah, jadi query lain tidak perlu join tambahan.
function filter(?int $tahun, ?string $kategori, ?string $negara = null): array {
    $where = [];
    $param = [];
    if ($tahun !== null) {
        $where[] = 't.tahun = :tahun';
        $param[':tahun'] = $tahun;
    }
    if ($kategori !== null) {
        $where[] = 'p.kategori = :kategori';
        $param[':kategori'] = $kategori;
    }
    if ($negara !== null && isset(NEGARA_KE_KODE[$negara])) {
        $where[] = 'f.wilayah_key IN (SELECT wilayah_key FROM dim_wilayah WHERE kode_negara = :kode_negara)';
        $param[':kode_negara'] = NEGARA_KE_KODE[$negara];
    }
    return ['where' => $where ? ('WHERE ' . implode(' AND ', $where)) : '', 'param' => $param];
}

function ambil(PDO $db, string $sql, array $param = []): array {
    $st = $db->prepare($sql);
    $st->execute($param);
    return $st->fetchAll();
}

// Angka dari MySQL/MariaDB via PDO kadang kembali sebagai teks (DECIMAL). Diubah ke float
// agar perhitungan dan JSON di browser benar (bukan penyambungan string).
function num($rows, array $kolom): array {
    foreach ($rows as &$r) {
        foreach ($kolom as $k) {
            if (isset($r[$k])) $r[$k] = (float) $r[$k];
        }
    }
    return $rows;
}

function namaNegara(string $kode): string {
    $balik = array_flip(NEGARA_KE_KODE);
    return $balik[$kode] ?? $kode;
}

// ---------- daftar tahun untuk filter global (hanya tahun yang benar-benar punya transaksi) ----------
function daftarTahun(PDO $db): array {
    return ambil($db, "
        SELECT DISTINCT t.tahun
        FROM dim_tanggal t
        JOIN fact_penjualan_reseller f ON f.tanggal_pesan_key = t.tanggal_key
        ORDER BY t.tahun
    ");
}

// ---------- daftar kategori produk untuk filter (hanya kategori yang benar-benar ada transaksinya) ----------
function daftarKategori(PDO $db): array {
    return ambil($db, "
        SELECT DISTINCT p.kategori
        FROM dim_produk p
        JOIN fact_penjualan_reseller f ON f.produk_key = p.produk_key
        ORDER BY p.kategori
    ");
}

// ---------- daftar negara untuk filter ----------
function daftarNegara(): array {
    $out = [];
    foreach (array_keys(NEGARA_KE_KODE) as $n) $out[] = ['negara' => $n];
    return $out;
}

// ---------- KPI dengan perbandingan tahun lalu (P-ringkasan) ----------
function kpi(PDO $db, ?int $tahun, ?string $kategori, ?string $negara): array {
    $tahun = $tahun ?? (int) $db->query("SELECT MAX(tahun) m FROM dim_tanggal")->fetch()['m'];
    $f = filter($tahun, $kategori, $negara);
    $row = ambil($db, "
        SELECT COALESCE(SUM(f.nilai_penjualan),0) nilai_penjualan,
               COUNT(DISTINCT f.sales_order_id) jumlah_pesanan,
               COALESCE(SUM(f.laba_kotor_perusahaan),0) laba_kotor,
               COUNT(DISTINCT f.reseller_key) reseller_aktif
        FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$f['where']}
    ", $f['param'])[0];
    $row = num([$row], ['nilai_penjualan', 'jumlah_pesanan', 'laba_kotor', 'reseller_aktif'])[0];
    $row['margin_persen'] = $row['nilai_penjualan'] > 0 ? ($row['laba_kotor'] / $row['nilai_penjualan']) * 100 : null;

    $fLalu = filter($tahun - 1, $kategori, $negara);
    $lalu = ambil($db, "
        SELECT COALESCE(SUM(f.nilai_penjualan),0) nilai_penjualan,
               COUNT(DISTINCT f.sales_order_id) jumlah_pesanan,
               COALESCE(SUM(f.laba_kotor_perusahaan),0) laba_kotor,
               COUNT(DISTINCT f.reseller_key) reseller_aktif
        FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$fLalu['where']}
    ", $fLalu['param'])[0];
    $lalu = num([$lalu], ['nilai_penjualan', 'jumlah_pesanan', 'laba_kotor', 'reseller_aktif'])[0];
    $lalu['margin_persen'] = $lalu['nilai_penjualan'] > 0 ? ($lalu['laba_kotor'] / $lalu['nilai_penjualan']) * 100 : null;

    $delta = function ($now, $prev) {
        if ($prev === null || $prev == 0) return null;
        return (($now - $prev) / $prev) * 100;
    };

    return [
        'tahun' => $tahun,
        'tahun_lalu' => $tahun - 1,
        'nilai_penjualan' => $row['nilai_penjualan'],
        'jumlah_pesanan' => $row['jumlah_pesanan'],
        'margin_persen' => $row['margin_persen'],
        'reseller_aktif' => $row['reseller_aktif'],
        'delta_nilai_penjualan' => $delta($row['nilai_penjualan'], $lalu['nilai_penjualan']),
        'delta_jumlah_pesanan' => $delta($row['jumlah_pesanan'], $lalu['jumlah_pesanan']),
        'delta_margin_poin' => $lalu['margin_persen'] !== null && $row['margin_persen'] !== null
            ? $row['margin_persen'] - $lalu['margin_persen'] : null,
        'delta_reseller_aktif' => $delta($row['reseller_aktif'], $lalu['reseller_aktif']),
    ];
}

// ---------- P1: tren penjualan per bulan per kategori ----------
function tren(PDO $db, ?int $tahun, ?string $negara): array {
    $tahun = $tahun ?? (int) $db->query("SELECT MAX(tahun) m FROM dim_tanggal")->fetch()['m'];
    $f = filter($tahun, null, $negara);
    $rows = ambil($db, "
        SELECT t.bulan, p.kategori, SUM(f.nilai_penjualan) nilai_penjualan
        FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$f['where']}
        AND p.kategori <> 'Tidak diketahui'
        GROUP BY t.bulan, p.kategori
        ORDER BY t.bulan
    ", $f['param']);
    return num($rows, ['bulan', 'nilai_penjualan']);
}

// ---------- P2: 10 produk terlaris ----------
function produkTop(PDO $db, ?int $tahun, ?string $kategori, ?string $negara): array {
    $f = filter($tahun, $kategori, $negara);
    $rows = ambil($db, "
        SELECT p.nama_produk, p.nomor_produk, SUM(f.nilai_penjualan) nilai_penjualan, SUM(f.jumlah_unit) jumlah_unit
        FROM fact_penjualan_reseller f
        JOIN dim_produk p ON f.produk_key = p.produk_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        {$f['where']}
        GROUP BY p.produk_id, p.nama_produk, p.nomor_produk
        ORDER BY nilai_penjualan DESC
        LIMIT 10
    ", $f['param']);
    return num($rows, ['nilai_penjualan', 'jumlah_unit']);
}

// ---------- P3: margin per kategori (dihitung dari total, tidak dirata-rata) ----------
function marginKategori(PDO $db, ?int $tahun, ?string $negara): array {
    $f = filter($tahun, null, $negara);
    $rows = ambil($db, "
        SELECT p.kategori,
               SUM(f.nilai_penjualan) nilai_penjualan,
               SUM(f.laba_kotor_perusahaan) laba_kotor,
               SUM(f.jumlah_unit) jumlah_unit
        FROM fact_penjualan_reseller f
        JOIN dim_produk p ON f.produk_key = p.produk_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        {$f['where']}
        AND p.kategori <> 'Tidak diketahui'
        GROUP BY p.kategori
        ORDER BY nilai_penjualan DESC
    ", $f['param']);
    $rows = num($rows, ['nilai_penjualan', 'laba_kotor', 'jumlah_unit']);
    foreach ($rows as &$r) {
        $r['margin_persen'] = $r['nilai_penjualan'] > 0 ? ($r['laba_kotor'] / $r['nilai_penjualan']) * 100 : null;
    }
    return $rows;
}

// ---------- P4: penjualan per negara (cross-filter) ----------
function wilayahNegara(PDO $db, ?int $tahun, ?string $kategori): array {
    $f = filter($tahun, $kategori, null);
    $rows = ambil($db, "
        SELECT w.kode_negara, SUM(f.nilai_penjualan) nilai_penjualan, COUNT(DISTINCT f.sales_order_id) jumlah_pesanan
        FROM fact_penjualan_reseller f
        JOIN dim_wilayah w ON f.wilayah_key = w.wilayah_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$f['where']}
        AND w.kode_negara <> 'N/A'
        GROUP BY w.kode_negara
        ORDER BY nilai_penjualan DESC
    ", $f['param']);
    $rows = num($rows, ['nilai_penjualan', 'jumlah_pesanan']);
    foreach ($rows as &$r) $r['negara'] = namaNegara($r['kode_negara']);
    return $rows;
}

// ---------- P5: profitabilitas reseller (top 10) ----------
function resellerTop(PDO $db, ?int $tahun, ?string $kategori, ?string $negara): array {
    $f = filter($tahun, $kategori, $negara);
    $rows = ambil($db, "
        SELECT r.nama_reseller, r.tipe_bisnis,
               SUM(f.nilai_penjualan) nilai_penjualan,
               SUM(f.jumlah_unit) jumlah_unit,
               SUM(f.laba_kotor_reseller) laba_kotor
        FROM fact_penjualan_reseller f
        JOIN dim_reseller r ON f.reseller_key = r.reseller_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$f['where']}
        GROUP BY r.reseller_id, r.nama_reseller, r.tipe_bisnis
        ORDER BY nilai_penjualan DESC
        LIMIT 10
    ", $f['param']);
    $rows = num($rows, ['nilai_penjualan', 'jumlah_unit', 'laba_kotor']);
    foreach ($rows as &$r) {
        $r['margin_persen'] = $r['nilai_penjualan'] > 0 ? ($r['laba_kotor'] / $r['nilai_penjualan']) * 100 : null;
    }
    return $rows;
}

// ---------- Promosi: diskon per kategori promo ----------
function promosi(PDO $db, ?int $tahun): array {
    $f = filter($tahun, null, null);
    $rows = ambil($db, "
        SELECT pr.kategori, SUM(f.nilai_penjualan) nilai_penjualan, SUM(f.jumlah_unit) jumlah_unit
        FROM fact_penjualan_reseller f
        JOIN dim_promosi pr ON f.promosi_key = pr.promosi_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        {$f['where']}
        AND pr.kategori <> 'Tidak diketahui'
        GROUP BY pr.kategori
        ORDER BY nilai_penjualan DESC
    ", $f['param']);
    return num($rows, ['nilai_penjualan', 'jumlah_unit']);
}

// ---------- Metode kirim: pesanan per metode ----------
function kirim(PDO $db, ?int $tahun): array {
    $f = filter($tahun, null, null);
    $rows = ambil($db, "
        SELECT mk.nama_metode, COUNT(DISTINCT f.sales_order_id) jumlah_pesanan, SUM(f.nilai_penjualan) nilai_penjualan
        FROM fact_penjualan_reseller f
        JOIN dim_metode_kirim mk ON f.metode_kirim_key = mk.metode_kirim_key
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        {$f['where']}
        AND mk.nama_metode <> 'Tidak diketahui'
        GROUP BY mk.nama_metode
        ORDER BY nilai_penjualan DESC
    ", $f['param']);
    return num($rows, ['jumlah_pesanan', 'nilai_penjualan']);
}

// ---------- Catatan data: kualitas data (baris -1 / SCD) ----------
function kualitas(PDO $db): array {
    $produkScd = ambil($db, "
        SELECT COUNT(*) jml FROM (
            SELECT produk_id FROM dim_produk GROUP BY produk_id HAVING COUNT(*) > 1
        ) x
    ")[0];
    $wilayahUnk = ambil($db, "SELECT COUNT(*) jml FROM fact_penjualan_reseller WHERE wilayah_key = -1")[0];
    $resellerUnk = ambil($db, "SELECT COUNT(*) jml FROM dim_reseller WHERE tipe_bisnis = 'Tidak diketahui'")[0];
    $promosiUnk = ambil($db, "SELECT COUNT(*) jml FROM fact_penjualan_reseller WHERE promosi_key = -1")[0];
    return [
        'produk_versi_scd' => (int) $produkScd['jml'],
        'baris_wilayah_tidak_diketahui' => (int) $wilayahUnk['jml'],
        'reseller_tipe_tidak_diketahui' => (int) $resellerUnk['jml'],
        'baris_promosi_tidak_diketahui' => (int) $promosiUnk['jml'],
    ];
}

// ---------- Penjelajah pesanan: halaman dari server (dipakai app.js lama) ----------
function pesanan(PDO $db, ?int $tahun, ?string $kategori, int $hal): array {
    $per = 20;
    // LIMIT/OFFSET: PDO MySQL menolak jika dikirim sebagai parameter teks.
    // $hal dan $per sudah dipastikan bilangan bulat di PHP, jadi aman ditulis langsung.
    $off = max(0, ($hal - 1)) * $per;
    $f = filter($tahun, $kategori, null);
    $rows = ambil($db, "
        SELECT f.sales_order_number, t.tanggal, p.nama_produk, r.nama_reseller,
               f.jumlah_unit, f.nilai_penjualan
        FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        JOIN dim_reseller r ON f.reseller_key = r.reseller_key
        {$f['where']}
        ORDER BY t.tanggal DESC, f.sales_order_number DESC
        LIMIT $per OFFSET $off
    ", $f['param']);
    $total = ambil($db, "
        SELECT COUNT(*) n FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON f.tanggal_pesan_key = t.tanggal_key
        JOIN dim_produk p ON f.produk_key = p.produk_key
        {$f['where']}
    ", $f['param'])[0]['n'];
    return [
        'halaman' => $hal,
        'per_halaman' => $per,
        'total_baris' => (int) $total,
        'data' => num($rows, ['jumlah_unit', 'nilai_penjualan']),
    ];
}

// =====================================================================
//  Laman Analysis (analysis.html/analysis.js): endpoint gabungan +
//  penjelajah pesanan dengan filter (tahun/kategori/negara/kuartal/cari).
//  Bagian ini dipertahankan dari kontribusi rekan satu kelompok, hanya
//  disesuaikan agar memakai helper ambil()/num() milik file ini.
// =====================================================================
const DARI_ANALISIS = "FROM fact_penjualan_reseller f
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
JOIN dim_produk p ON p.produk_key = f.produk_key";

function filterAnalisis(?int $tahun, ?string $kategori, ?string $negara = null, ?int $kuartal = null): array {
    $where = ['f.tanggal_pesan_key <> -1'];
    $param = [];
    if ($tahun !== null)    { $where[] = 't.tahun = :tahun';       $param[':tahun']    = $tahun; }
    if ($kategori !== null) { $where[] = 'p.kategori = :kategori'; $param[':kategori'] = $kategori; }
    if ($kuartal !== null)  { $where[] = 't.kuartal = :kuartal';   $param[':kuartal']  = $kuartal; }
    if ($negara !== null)   { $where[] = 'f.wilayah_key IN (SELECT wilayah_key FROM dim_wilayah WHERE kode_negara = :negara)'; $param[':negara'] = $negara; }
    return ['WHERE ' . implode(' AND ', $where), $param];
}

// ---------- Endpoint gabungan untuk laman Analysis ----------
function analisis(PDO $db): array {
    $W = 'WHERE f.tanggal_pesan_key <> -1';
    $q = fn(string $sql, array $num) => num(ambil($db, $sql), $num);

    $r = $q("SELECT
        SUM(f.nilai_penjualan)      AS nilai,
        SUM(f.biaya_standar_produk) AS biaya,
        SUM(f.jumlah_unit)          AS unit,
        COUNT(DISTINCT f.sales_order_id) AS pesanan,
        COUNT(DISTINCT CASE WHEN f.reseller_key <> -1 THEN f.reseller_key END) AS reseller_aktif,
        SUM(f.laba_kotor_reseller)  AS laba_reseller,
        SUM(f.harga_jual_standar)   AS harga_jual_standar,
        MIN(t.tanggal) AS awal, MAX(t.tanggal) AS akhir
        " . DARI_ANALISIS . " $W", ['nilai', 'biaya', 'unit', 'pesanan', 'reseller_aktif', 'laba_reseller', 'harga_jual_standar'])[0];
    $r['margin'] = $r['nilai'] ? ($r['nilai'] - $r['biaya']) / $r['nilai'] : null;
    $r['nilai_per_pesanan'] = $r['pesanan'] ? $r['nilai'] / $r['pesanan'] : null;
    $r['laba_perusahaan'] = $r['nilai'] - $r['biaya'];
    $r['laba_reseller'] = $r['laba_reseller'] ?? 0;
    $r['margin_perusahaan'] = $r['nilai'] ? ($r['nilai'] - $r['biaya']) / $r['nilai'] : null;
    $r['margin_reseller'] = $r['nilai'] && $r['harga_jual_standar'] ? $r['laba_reseller'] / $r['harga_jual_standar'] : null;
    $out = ['ringkasan' => $r];

    $out['per_bulan'] = $q("SELECT t.tahun, t.semester, t.kuartal, t.bulan, SUM(f.nilai_penjualan) AS nilai,
        COUNT(DISTINCT f.sales_order_id) AS pesanan
        " . DARI_ANALISIS . " $W GROUP BY t.tahun, t.semester, t.kuartal, t.bulan ORDER BY t.tahun, t.bulan",
        ['tahun', 'semester', 'kuartal', 'bulan', 'nilai', 'pesanan']);
    $th = [];
    foreach ($out['per_bulan'] as $b) {
        $y = (int)$b['tahun'];
        $th[$y] = $th[$y] ?? ['tahun' => $y, 'nilai' => 0, 'pesanan' => 0, 'bulan_ada' => 0, 'bulan_awal' => (int)$b['bulan'], 'bulan_akhir' => 0];
        $th[$y]['nilai'] += $b['nilai']; $th[$y]['pesanan'] += $b['pesanan'];
        $th[$y]['bulan_ada']++; $th[$y]['bulan_akhir'] = (int)$b['bulan'];
    }
    $out['per_tahun'] = array_values($th);

    $penuh = array_values(array_filter($out['per_tahun'], fn($x) => $x['bulan_ada'] == 12));
    if (count($penuh) >= 2) {
        [$a, $b] = array_slice($penuh, -2);
        $out['banding'] = ['tahun_lalu' => $a['tahun'], 'tahun' => $b['tahun'], 'nilai_lalu' => $a['nilai'], 'nilai' => $b['nilai'],
            'naik' => $a['nilai'] ? ($b['nilai'] - $a['nilai']) / $a['nilai'] : null];
    }
    $akhir = end($out['per_tahun']);
    if ($akhir && $akhir['bulan_ada'] < 12) {
        $lalu = array_sum(array_map(fn($x) => $x['nilai'], array_filter($out['per_bulan'],
            fn($x) => $x['tahun'] == $akhir['tahun'] - 1 && $x['bulan'] <= $akhir['bulan_akhir'])));
        $out['ytd'] = ['tahun' => $akhir['tahun'], 'bulan_akhir' => $akhir['bulan_akhir'], 'nilai' => $akhir['nilai'],
            'nilai_lalu' => $lalu, 'naik' => $lalu ? ($akhir['nilai'] - $lalu) / $lalu : null];
    }

    $out['subkategori'] = $q("SELECT p.kategori, p.subkategori, SUM(f.nilai_penjualan) AS nilai,
        SUM(f.biaya_standar_produk) AS biaya, SUM(f.jumlah_unit) AS unit
        " . DARI_ANALISIS . " $W GROUP BY p.kategori, p.subkategori ORDER BY nilai DESC",
        ['nilai', 'biaya', 'unit']);
    $kat = [];
    foreach ($out['subkategori'] as &$s) {
        $s['margin'] = $s['nilai'] && $s['kategori'] !== 'Tidak diketahui' ? ($s['nilai'] - $s['biaya']) / $s['nilai'] : null;
        $s['porsi']  = $r['nilai'] ? $s['nilai'] / $r['nilai'] : null;
        $k = $s['kategori'];
        $kat[$k] = $kat[$k] ?? ['kategori' => $k, 'nilai' => 0, 'biaya' => 0, 'unit' => 0];
        $kat[$k]['nilai'] += $s['nilai']; $kat[$k]['biaya'] += $s['biaya']; $kat[$k]['unit'] += $s['unit'];
    }
    unset($s);
    foreach ($kat as &$k) {
        $k['margin'] = $k['nilai'] && $k['kategori'] !== 'Tidak diketahui' ? ($k['nilai'] - $k['biaya']) / $k['nilai'] : null;
        $k['porsi']  = $k['nilai'] / $r['nilai'];
    }
    unset($k);
    $out['kategori'] = array_values($kat);
    $out['kategori_tahun'] = $q("SELECT p.kategori, t.tahun, SUM(f.nilai_penjualan) AS nilai
        " . DARI_ANALISIS . " $W GROUP BY p.kategori, t.tahun ORDER BY p.kategori, t.tahun",
        ['tahun', 'nilai']);
    $out['kategori_mulai'] = ambil($db, "SELECT p.kategori, MIN(t.tanggal) AS mulai " . DARI_ANALISIS . " $W
        AND f.produk_key <> -1 GROUP BY p.kategori ORDER BY mulai");

    $out['wilayah'] = $q("SELECT w.kode_negara, w.kode_negara AS nama_negara, w.nama_wilayah, w.grup,
        SUM(f.nilai_penjualan) AS nilai,
        COUNT(DISTINCT f.sales_order_id) AS pesanan, COUNT(DISTINCT f.wilayah_key) AS reseller
        " . DARI_ANALISIS . " JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W AND f.wilayah_key <> -1 GROUP BY w.kode_negara, w.nama_wilayah, w.grup ORDER BY nilai DESC",
        ['nilai', 'pesanan', 'reseller']);
    foreach ($out['wilayah'] as &$n) {
        $n['porsi'] = $n['nilai'] / $r['nilai'];
        $n['nilai_per_wilayah'] = $n['nilai'] / max(1, $n['reseller']);
    }
    unset($n);

    $out['reseller'] = $q("SELECT d.nama_reseller, d.tipe_bisnis, w.kode_negara,
        SUM(f.nilai_penjualan) AS nilai, SUM(f.jumlah_unit) AS unit, SUM(f.laba_kotor_reseller) AS laba_kotor
        " . DARI_ANALISIS . "
        JOIN dim_reseller d ON d.reseller_key = f.reseller_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W AND f.reseller_key <> -1 GROUP BY d.reseller_key, d.nama_reseller, d.tipe_bisnis, w.kode_negara ORDER BY nilai DESC",
        ['nilai', 'unit', 'laba_kotor']);
    foreach ($out['reseller'] as &$rs) {
        $rs['margin_reseller'] = $rs['nilai'] ? $rs['laba_kotor'] / $rs['nilai'] : null;
    }
    unset($rs);

    $out['sales_person'] = $q("SELECT s.nama_lengkap, w.nama_wilayah,
        SUM(f.nilai_penjualan) AS nilai, COUNT(DISTINCT f.sales_order_id) AS pesanan
        " . DARI_ANALISIS . "
        JOIN dim_sales_person s ON s.sales_person_key = f.sales_person_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W GROUP BY s.sales_person_id, s.nama_lengkap, w.nama_wilayah ORDER BY nilai DESC",
        ['nilai', 'pesanan']);

    $out['promosi'] = $q("SELECT m.jenis, m.kategori, COUNT(*) AS baris,
        SUM(f.nilai_penjualan) AS nilai, SUM(f.nilai_penjualan * m.persentase_diskon) AS diskon
        " . DARI_ANALISIS . " JOIN dim_promosi m ON m.promosi_key = f.promosi_key
        $W GROUP BY m.jenis, m.kategori ORDER BY diskon DESC", ['baris', 'nilai', 'diskon']);
    foreach ($out['promosi'] as &$p) {
        $p['diskon_persen'] = ($p['nilai'] + $p['diskon']) ? $p['diskon'] / ($p['nilai'] + $p['diskon']) : null;
    }
    unset($p);

    $out['kirim'] = $q("SELECT k.nama_metode AS metode, COUNT(DISTINCT f.sales_order_id) AS pesanan,
        AVG(DATEDIFF(tk.tanggal, tp.tanggal)) AS rata_lama, MAX(DATEDIFF(tk.tanggal, tp.tanggal)) AS maks_lama
        " . DARI_ANALISIS . "
        JOIN dim_metode_kirim k ON k.metode_kirim_key = f.metode_kirim_key
        JOIN dim_tanggal tp ON tp.tanggal_key = f.tanggal_pesan_key
        JOIN dim_tanggal tk ON tk.tanggal_key = f.tanggal_kirim_key
        $W AND f.tanggal_kirim_key <> -1
        GROUP BY k.nama_metode ORDER BY rata_lama", ['pesanan', 'rata_lama', 'maks_lama']);

    $k = $q("SELECT
        COUNT(*) AS baris, SUM(f.nilai_penjualan) AS nilai,
        SUM(CASE WHEN f.tanggal_pesan_key = -1 THEN 1 ELSE 0 END) AS tgl_baris,
        SUM(CASE WHEN f.tanggal_pesan_key = -1 THEN f.nilai_penjualan ELSE 0 END) AS tgl_nilai,
        SUM(CASE WHEN f.produk_key = -1 THEN 1 ELSE 0 END) AS produk_baris,
        SUM(CASE WHEN f.produk_key = -1 THEN f.nilai_penjualan ELSE 0 END) AS produk_nilai,
        SUM(CASE WHEN f.wilayah_key = -1 THEN 1 ELSE 0 END) AS wilayah_baris,
        SUM(CASE WHEN f.wilayah_key = -1 THEN f.nilai_penjualan ELSE 0 END) AS wilayah_nilai
        FROM fact_penjualan_reseller f", ['baris', 'nilai', 'tgl_baris', 'tgl_nilai', 'produk_baris', 'produk_nilai', 'wilayah_baris', 'wilayah_nilai'])[0];
    $k['produk_berversi'] = (int)ambil($db, "SELECT COUNT(*) AS n FROM (SELECT produk_id FROM dim_produk
        WHERE produk_key <> -1 GROUP BY produk_id HAVING COUNT(*) > 1) x")[0]['n'];
    $out['kualitas'] = $k;

    return $out;
}

// ---------- Penjelajah pesanan laman Analysis: filter tahun/kategori/negara/kuartal/cari ----------
function pesananJelajah(PDO $db, ?int $tahun, ?string $kategori, ?string $negara, ?int $kuartal, ?string $cari = null, int $hal = 1): array {
    [$w, $p] = filterAnalisis($tahun, $kategori, $negara, $kuartal);
    if ($cari !== null && $cari !== '') { $w .= ' AND f.sales_order_number LIKE :cari'; $p[':cari'] = '%' . strtoupper(trim($cari)) . '%'; }

    $dari = DARI_ANALISIS . " JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key";

    $per = 20;
    $hal = max(1, $hal);
    $off = ($hal - 1) * $per;

    $total = (int)ambil($db, "SELECT COUNT(DISTINCT f.sales_order_id) AS n $dari $w", $p)[0]['n'];
    $rows  = num(ambil($db, "SELECT
        f.sales_order_number AS nomor_pesanan, MIN(t.tanggal) AS tanggal, MAX(w.nama_wilayah) AS negara,
        COUNT(*) AS baris, SUM(f.jumlah_unit) AS unit, SUM(f.nilai_penjualan) AS nilai
        $dari $w
        GROUP BY f.sales_order_number
        ORDER BY tanggal DESC, f.sales_order_number DESC
        LIMIT $per OFFSET $off", $p), ['baris', 'unit', 'nilai']);

    return ['total' => $total, 'hal' => $hal, 'per_hal' => $per, 'rows' => $rows];
}

// ---------- Daftar query yang boleh ----------
$q = $_GET['q'] ?? '';
switch ($q) {
    case 'tahun':           $out = daftarTahun($db); break;
    case 'kategori_opsi':   $out = daftarKategori($db); break;
    case 'negara_opsi':     $out = daftarNegara(); break;
    case 'kpi':             $out = kpi($db, $tahun, $kategori, $negara); break;
    case 'tren':            $out = tren($db, $tahun, $negara); break;
    case 'produk_top':      $out = produkTop($db, $tahun, $kategori, $negara); break;
    case 'margin_kategori': $out = marginKategori($db, $tahun, $negara); break;
    case 'wilayah':         $out = wilayahNegara($db, $tahun, $kategori); break;
    case 'reseller_top':    $out = resellerTop($db, $tahun, $kategori, $negara); break;
    case 'promosi':         $out = promosi($db, $tahun); break;
    case 'kirim':           $out = kirim($db, $tahun); break;
    case 'kualitas':        $out = kualitas($db); break;
    case 'analisis':        $out = analisis($db); break;
    case 'pesanan':
        // Dipakai laman Analysis (analysis.js): filter tahun/kategori/negara/kuartal/cari.
        $kuartalMentah = $_GET['kuartal'] ?? null;
        $kuartal = in_array($kuartalMentah, ['Q1', 'Q2', 'Q3', 'Q4'], true) ? (int) substr($kuartalMentah, 1) : null;
        $cari = isset($_GET['cari']) ? trim($_GET['cari']) : '';
        $hal  = isset($_GET['hal']) && ctype_digit($_GET['hal']) ? (int) $_GET['hal'] : 1;
        $out = pesananJelajah($db, $tahun, $kategori, $negara, $kuartal, $cari, $hal);
        break;
    default:
        http_response_code(400);
        $out = ['error' => 'Parameter q tidak dikenal'];
}

echo json_encode($out);

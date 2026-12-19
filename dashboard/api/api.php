<?php
/**
 * api.php  |  Backend kecil dashboard Penjualan Reseller
 * Membaca data warehouse dan mengembalikan JSON untuk chart & analysis.
 * Berjalan di MySQL 8 / MariaDB 10.5+ (SQL sama untuk keduanya).
 *
 * Contoh pemakaian:
 *   api.php?q=tahun
 *   api.php?q=kpi&tahun=2013&kategori=Bikes&negara=Australia&kuartal=Q1
 *   api.php&q=tren&tahun=2013&kategori=Bikes
 *   api.php&q=produk_top&tahun=2013
 *   api.php&q=kategori&tahun=2013
 *   api.php&q=negara&tahun=2013
 *   api.php&q=reseller&tahun=2013
 *   api.php&q=analisis
 *   api.php&q=pesanan&tahun=2013&hal=2
 *
 * Coba dijalankan:  php -S localhost:8000   (dari folder dashboard)
 */

// Jangan biarkan error PHP keluar sebagai HTML — selalu kirim JSON
ini_set('display_errors', 0);
error_reporting(0);
set_time_limit(0);
ini_set('memory_limit', '256M');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

$cfg = require __DIR__ . '/config.php';
try {
    $db = new PDO($cfg['dsn'], $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Koneksi database gagal']);
    exit;
}

// ---------- Filter dari URL, selalu lewat parameter, tidak pernah ditempel ke SQL ----------
$tahun    = isset($_GET['tahun'])    && ctype_digit($_GET['tahun'])    ? (int)$_GET['tahun']    : null;
$kategori = isset($_GET['kategori']) && $_GET['kategori'] !== ''       ? $_GET['kategori']       : null;
$negara   = isset($_GET['negara'])   && $_GET['negara']   !== ''       ? $_GET['negara']         : null;
$kuartal  = isset($_GET['kuartal'])  && in_array($_GET['kuartal'], ['Q1','Q2','Q3','Q4'], true)
          ? (int) substr($_GET['kuartal'], 1) : null;

// $negara: negara pelanggan, dari klik di chart negara (cross-filter).
// Memakai subquery, jadi query lain tidak perlu join dim_wilayah.
function filter(?int $tahun, ?string $kategori, ?string $negara = null, ?int $kuartal = null): array {
    $where = ['f.tanggal_pesan_key <> -1'];
    $param = [];
    if ($tahun !== null)    { $where[] = 't.tahun = :tahun';       $param[':tahun']    = $tahun; }
    if ($kategori !== null) { $where[] = 'p.kategori = :kategori'; $param[':kategori'] = $kategori; }
    if ($kuartal !== null)  { $where[] = 't.kuartal = :kuartal';   $param[':kuartal']  = $kuartal; }
    if ($negara !== null)   { $where[] = 'f.wilayah_key IN (SELECT wilayah_key FROM dim_wilayah WHERE kode_negara = :negara)'; $param[':negara'] = $negara; }
    return ['WHERE ' . implode(' AND ', $where), $param];
}

const DARI = "FROM fact_penjualan_reseller f
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
JOIN dim_produk p ON p.produk_key = f.produk_key";

function ambil(PDO $db, string $sql, array $param): array {
    $st = $db->prepare($sql);
    $st->execute($param);
    return $st->fetchAll();
}

// Angka dari MySQL sering datang sebagai teks (DECIMAL). Ubah ke float untuk chart.
function angka(array $rows, array $kolom): array {
    foreach ($rows as &$r) {
        foreach ($kolom as $k) {
            $r[$k] = $r[$k] === null ? null : (float)$r[$k];
        }
    }
    return $rows;
}

// $bulan = [awal, akhir] membatasi bulan, dipakai untuk membandingkan periode yang sama
function kpi(PDO $db, ?int $tahun, ?string $kategori, ?array $bulan = null, ?string $negara = null, ?int $kuartal = null): array {
    [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
    if ($bulan !== null) { $w .= ' AND t.bulan BETWEEN :b1 AND :b2'; $p[':b1'] = $bulan[0]; $p[':b2'] = $bulan[1]; }
    $r = ambil($db, "SELECT
        SUM(f.nilai_penjualan)      AS nilai_penjualan,
        SUM(f.biaya_standar_produk) AS biaya,
        COUNT(DISTINCT f.sales_order_id) AS jumlah_pesanan,
        COUNT(DISTINCT CASE WHEN f.reseller_key <> -1 THEN f.reseller_key END) AS reseller_aktif
        " . DARI . " $w", $p)[0];
    $r = angka([$r], ['nilai_penjualan', 'biaya', 'jumlah_pesanan', 'reseller_aktif'])[0];
    // Margin % dihitung dari total, sama seperti calculated member di cube
    $r['margin_persen'] = $r['nilai_penjualan'] ? ($r['nilai_penjualan'] - $r['biaya']) / $r['nilai_penjualan'] : null;
    $r['laba_perusahaan'] = $r['nilai_penjualan'] - $r['biaya'];
    return $r;
}

// =====================================================================
//  Laman Analysis: satu permintaan mengembalikan semua angka yang dipakai
//  narasi. Bagiannya mengikuti dimensi dan measure di olap/schema.xml.
// =====================================================================
function analisis(PDO $db): array {
    $W = 'WHERE f.tanggal_pesan_key <> -1';
    $q = fn(string $sql, array $num) => angka(ambil($db, $sql, []), $num);

    // Ringkasan (Measures: Nilai Penjualan, Biaya, Jumlah Unit, Jumlah Pesanan, Reseller Aktif)
    $r = $q("SELECT
        SUM(f.nilai_penjualan)      AS nilai,
        SUM(f.biaya_standar_produk) AS biaya,
        SUM(f.jumlah_unit)          AS unit,
        COUNT(DISTINCT f.sales_order_id) AS pesanan,
        COUNT(DISTINCT CASE WHEN f.reseller_key <> -1 THEN f.reseller_key END) AS reseller_aktif,
        SUM(f.laba_kotor_reseller)  AS laba_reseller,
        SUM(f.harga_jual_standar)   AS harga_jual_standar,
        MIN(t.tanggal) AS awal, MAX(t.tanggal) AS akhir
        " . DARI . " $W", ['nilai', 'biaya', 'unit', 'pesanan', 'reseller_aktif', 'laba_reseller', 'harga_jual_standar'])[0];
    $r['margin'] = $r['nilai'] ? ($r['nilai'] - $r['biaya']) / $r['nilai'] : null;
    $r['nilai_per_pesanan'] = $r['pesanan'] ? $r['nilai'] / $r['pesanan'] : null;
    $r['laba_perusahaan'] = $r['nilai'] - $r['biaya'];
    $r['laba_reseller'] = $r['laba_reseller'] ?? 0;
    $r['margin_perusahaan'] = $r['nilai'] ? ($r['nilai'] - $r['biaya']) / $r['nilai'] : null;
    $r['margin_reseller'] = $r['nilai'] && $r['harga_jual_standar'] ? $r['laba_reseller'] / $r['harga_jual_standar'] : null;
    $out = ['ringkasan' => $r];

    // Dimensi Waktu: Tahun > Semester > Kuartal > Bulan
    $out['per_bulan'] = $q("SELECT t.tahun, t.semester, t.kuartal, t.bulan, SUM(f.nilai_penjualan) AS nilai,
        COUNT(DISTINCT f.sales_order_id) AS pesanan
        " . DARI . " $W GROUP BY t.tahun, t.semester, t.kuartal, t.bulan ORDER BY t.tahun, t.bulan",
        ['tahun', 'semester', 'kuartal', 'bulan', 'nilai', 'pesanan']);
    $th = [];
    foreach ($out['per_bulan'] as $b) {
        $y = (int)$b['tahun'];
        $th[$y] = $th[$y] ?? ['tahun' => $y, 'nilai' => 0, 'pesanan' => 0, 'bulan_ada' => 0, 'bulan_awal' => (int)$b['bulan'], 'bulan_akhir' => 0];
        $th[$y]['nilai'] += $b['nilai']; $th[$y]['pesanan'] += $b['pesanan'];
        $th[$y]['bulan_ada']++; $th[$y]['bulan_akhir'] = (int)$b['bulan'];
    }
    $out['per_tahun'] = array_values($th);

    // Perbandingan yang adil: dua tahun penuh terakhir, dan periode sama tahun lalu (YTD)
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

    // Dimensi Produk: Kategori > Subkategori, calculated member Margin %
    $out['subkategori'] = $q("SELECT p.kategori, p.subkategori, SUM(f.nilai_penjualan) AS nilai,
        SUM(f.biaya_standar_produk) AS biaya, SUM(f.jumlah_unit) AS unit
        " . DARI . " $W GROUP BY p.kategori, p.subkategori ORDER BY nilai DESC",
        ['nilai', 'biaya', 'unit']);
    $kat = [];
    foreach ($out['subkategori'] as &$s) {
        // Produk tidak diketahui tidak punya biaya, jadi margin-nya tidak bisa dihitung (bukan 100%)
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
        " . DARI . " $W GROUP BY p.kategori, t.tahun ORDER BY p.kategori, t.tahun",
        ['tahun', 'nilai']);
    $out['kategori_mulai'] = ambil($db, "SELECT p.kategori, MIN(t.tanggal) AS mulai " . DARI . " $W
        AND f.produk_key <> -1 GROUP BY p.kategori ORDER BY mulai", []);

    // Dimensi Wilayah: Negara > Wilayah
    $out['wilayah'] = $q("SELECT w.kode_negara, w.kode_negara AS nama_negara, w.nama_wilayah, w.grup,
        SUM(f.nilai_penjualan) AS nilai,
        COUNT(DISTINCT f.sales_order_id) AS pesanan, COUNT(DISTINCT f.wilayah_key) AS reseller
        " . DARI . " JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W AND f.wilayah_key <> -1 GROUP BY w.kode_negara, w.nama_wilayah, w.grup ORDER BY nilai DESC",
        ['nilai', 'pesanan', 'reseller']);
    foreach ($out['wilayah'] as &$n) {
        $n['porsi'] = $n['nilai'] / $r['nilai'];
        $n['nilai_per_wilayah'] = $n['nilai'] / max(1, $n['reseller']);
    }
    unset($n);

    // Dimensi Reseller (untuk P5 profitabilitas)
    $out['reseller'] = $q("SELECT d.nama_reseller, d.tipe_bisnis, w.kode_negara,
        SUM(f.nilai_penjualan) AS nilai, SUM(f.jumlah_unit) AS unit, SUM(f.laba_kotor_reseller) AS laba_kotor
        " . DARI . "
        JOIN dim_reseller d ON d.reseller_key = f.reseller_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W AND f.reseller_key <> -1 GROUP BY d.reseller_key, d.nama_reseller, d.tipe_bisnis, w.kode_negara ORDER BY nilai DESC",
        ['nilai', 'unit', 'laba_kotor']);
    foreach ($out['reseller'] as &$rs) {
        $rs['margin_reseller'] = $rs['nilai'] ? $rs['laba_kotor'] / $rs['nilai'] : null;
    }
    unset($rs);

    // Dimensi Sales Person (kinerja per wilayah 12 bulan terakhir)
    $out['sales_person'] = $q("SELECT s.nama_lengkap, w.nama_wilayah,
        SUM(f.nilai_penjualan) AS nilai, COUNT(DISTINCT f.sales_order_id) AS pesanan
        " . DARI . "
        JOIN dim_sales_person s ON s.sales_person_key = f.sales_person_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $W GROUP BY s.sales_person_id, s.nama_lengkap, w.nama_wilayah ORDER BY nilai DESC",
        ['nilai', 'pesanan']);

    // Dimensi Promosi dan Metode Kirim
    // Diskon dihitung dari persentase_diskon di dim_promosi (tidak ada kolom nilai_diskon di fakta)
    $out['promosi'] = $q("SELECT m.jenis, m.kategori, COUNT(*) AS baris,
        SUM(f.nilai_penjualan) AS nilai, SUM(f.nilai_penjualan * m.persentase_diskon) AS diskon
        " . DARI . " JOIN dim_promosi m ON m.promosi_key = f.promosi_key
        $W GROUP BY m.jenis, m.kategori ORDER BY diskon DESC", ['baris', 'nilai', 'diskon']);
    foreach ($out['promosi'] as &$p) {
        $p['diskon_persen'] = ($p['nilai'] + $p['diskon']) ? $p['diskon'] / ($p['nilai'] + $p['diskon']) : null;
    }
    unset($p);

    // lama_kirim_hari dihitung dari selisih tanggal_kirim_key - tanggal_pesan_key via dim_tanggal
    $out['kirim'] = $q("SELECT k.nama_metode AS metode, COUNT(DISTINCT f.sales_order_id) AS pesanan,
        AVG(DATEDIFF(tk.tanggal, tp.tanggal)) AS rata_lama, MAX(DATEDIFF(tk.tanggal, tp.tanggal)) AS maks_lama
        " . DARI . "
        JOIN dim_metode_kirim k ON k.metode_kirim_key = f.metode_kirim_key
        JOIN dim_tanggal tp ON tp.tanggal_key = f.tanggal_pesan_key
        JOIN dim_tanggal tk ON tk.tanggal_key = f.tanggal_kirim_key
        $W AND f.tanggal_kirim_key <> -1
        GROUP BY k.nama_metode ORDER BY rata_lama", ['pesanan', 'rata_lama', 'maks_lama']);

    // Catatan data: anggota "Tidak diketahui" dan versi SCD. Di sini baris tanggal -1 ikut dihitung.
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
        WHERE produk_key <> -1 GROUP BY produk_id HAVING COUNT(*) > 1) x", [])[0]['n'];
    $out['kualitas'] = $k;

    return $out;
}

// Penjelajah pesanan. nomor_pesanan adalah degenerate dimension di tabel fakta.
function pesanan(PDO $db, ?int $tahun, ?string $kategori, ?string $negara, ?int $kuartal, ?string $cari = null, int $hal = 1): array {
    [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
    if ($cari !== null && $cari !== '') { $w .= ' AND f.sales_order_number LIKE :cari'; $p[':cari'] = '%' . strtoupper(trim($cari)) . '%'; }

    $dari = DARI . " JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key";

    $per = 20;
    $hal = max(1, (int)$hal);
    $off = ($hal - 1) * $per;   // sudah pasti angka, aman ditulis langsung di LIMIT/OFFSET

    $total = (int)ambil($db, "SELECT COUNT(DISTINCT f.sales_order_id) AS n $dari $w", $p)[0]['n'];
    $rows  = angka(ambil($db, "SELECT
        f.sales_order_number AS nomor_pesanan, MIN(t.tanggal) AS tanggal, MAX(w.nama_wilayah) AS negara,
        COUNT(*) AS baris, SUM(f.jumlah_unit) AS unit, SUM(f.nilai_penjualan) AS nilai
        $dari $w
        GROUP BY f.sales_order_number
        ORDER BY tanggal DESC, f.sales_order_number DESC
        LIMIT $per OFFSET $off", $p), ['baris', 'unit', 'nilai']);

    return ['total' => $total, 'hal' => $hal, 'per_hal' => $per, 'rows' => $rows];
}

// Profitabilitas reseller (untuk tabel P5 di dashboard)
function reseller(PDO $db, ?int $tahun, ?string $kategori, ?string $negara, ?int $kuartal): array {
    [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
    $out = angka(ambil($db, "SELECT d.nama_reseller, d.tipe_bisnis, w.kode_negara,
        SUM(f.nilai_penjualan) AS nilai, SUM(f.jumlah_unit) AS unit, SUM(f.laba_kotor_reseller) AS laba_kotor
        " . DARI . "
        JOIN dim_reseller d ON d.reseller_key = f.reseller_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        $w AND f.reseller_key <> -1
        GROUP BY d.reseller_key, d.nama_reseller, d.tipe_bisnis, w.kode_negara
        ORDER BY nilai DESC
        LIMIT 10", $p), ['nilai', 'unit', 'laba_kotor']);
    foreach ($out as &$r) {
        $r['margin_reseller'] = $r['nilai'] ? $r['laba_kotor'] / $r['nilai'] : null;
    }
    unset($r);
    return $out;
}

// =====================================================================
//  5 Pertanyaan Bisnis (docs/piagam-proyek.md) — bebas dari Filter Global
// =====================================================================
function p1_kuartal(PDO $db): array {
    return angka(ambil($db, "SELECT t.tahun, t.kuartal, p.kategori,
        SUM(f.nilai_penjualan) AS nilai
        " . DARI . "
        WHERE f.tanggal_pesan_key <> -1
        GROUP BY t.tahun, t.kuartal, p.kategori
        ORDER BY t.tahun, t.kuartal, p.kategori", []), ['tahun', 'kuartal', 'nilai']);
}

function p2_reseller_tahun(PDO $db): array {
    return angka(ambil($db, "WITH r AS (
            SELECT t.tahun, d.reseller_id, d.nama_reseller,
                   SUM(f.nilai_penjualan) AS nilai_penjualan,
                   SUM(f.jumlah_unit) AS jumlah_unit,
                   ROW_NUMBER() OVER (PARTITION BY t.tahun ORDER BY SUM(f.nilai_penjualan) DESC) AS peringkat
            FROM fact_penjualan_reseller f
            JOIN dim_reseller d ON d.reseller_key = f.reseller_key
            JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
            WHERE f.tanggal_pesan_key <> -1 AND f.reseller_key <> -1
            GROUP BY t.tahun, d.reseller_id, d.nama_reseller
        )
        SELECT tahun, peringkat, nama_reseller, nilai_penjualan, jumlah_unit
        FROM r
        WHERE peringkat <= 5
        ORDER BY tahun, peringkat", []), ['tahun', 'peringkat', 'nilai_penjualan', 'jumlah_unit']);
}

function p3_sales_12bln(PDO $db): array {
    return angka(ambil($db, "WITH bulan_data AS (
            SELECT DISTINCT t.tahun, t.bulan
            FROM fact_penjualan_reseller f
            JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
            WHERE f.tanggal_pesan_key <> -1
        ),
        bulan12 AS (
            SELECT tahun, bulan FROM bulan_data
            ORDER BY tahun DESC, bulan DESC
            LIMIT 12
        )
        SELECT s.nama_lengkap, w.nama_wilayah,
               SUM(f.nilai_penjualan) AS nilai_penjualan,
               COUNT(DISTINCT f.sales_order_id) AS jumlah_pesanan
        FROM fact_penjualan_reseller f
        JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
        JOIN bulan12 b ON b.tahun = t.tahun AND b.bulan = t.bulan
        JOIN dim_sales_person s ON s.sales_person_key = f.sales_person_key
        JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
        WHERE f.tanggal_pesan_key <> -1
        GROUP BY s.sales_person_id, s.nama_lengkap, w.wilayah_id, w.nama_wilayah
        ORDER BY nilai_penjualan DESC", []), ['nilai_penjualan', 'jumlah_pesanan']);
}

function p4_promosi(PDO $db): array {
    return angka(ambil($db, "SELECT pr.deskripsi, pr.jenis, pr.persentase_diskon,
        SUM(f.nilai_penjualan) AS nilai_penjualan,
        SUM(f.jumlah_unit) AS jumlah_unit,
        COUNT(DISTINCT f.sales_order_id) AS jumlah_pesanan,
        (SUM(f.harga_jual_standar) - SUM(f.nilai_penjualan))
          / NULLIF(SUM(f.harga_jual_standar), 0) AS selisih_harga_reseller
        FROM fact_penjualan_reseller f
        JOIN dim_promosi pr ON pr.promosi_key = f.promosi_key
        WHERE f.tanggal_pesan_key <> -1
        GROUP BY pr.promosi_id, pr.deskripsi, pr.jenis, pr.persentase_diskon
        ORDER BY nilai_penjualan DESC", []), ['persentase_diskon', 'nilai_penjualan', 'jumlah_unit', 'jumlah_pesanan', 'selisih_harga_reseller']);
}

function p5_tren_yoy(PDO $db): array {
    return angka(ambil($db, "WITH bln AS (
            SELECT t.tahun, t.bulan, t.nama_bulan, SUM(f.nilai_penjualan) AS nilai
            FROM fact_penjualan_reseller f
            JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
            WHERE f.tanggal_pesan_key <> -1
            GROUP BY t.tahun, t.bulan, t.nama_bulan
        )
        SELECT a.tahun, a.bulan, a.nama_bulan,
               a.nilai AS nilai_penjualan,
               b.nilai AS penjualan_tahun_lalu,
               a.nilai / NULLIF(b.nilai, 0) - 1 AS pertumbuhan
        FROM bln a
        LEFT JOIN bln b ON b.tahun = a.tahun - 1 AND b.bulan = a.bulan
        ORDER BY a.tahun, a.bulan", []), ['tahun', 'bulan', 'nilai_penjualan', 'penjualan_tahun_lalu', 'pertumbuhan']);
}

// ====== Router ======
$q = $_GET['q'] ?? '';
switch ($q) {
    case 'tahun':
        $out = ambil($db, "SELECT DISTINCT t.tahun " . DARI . " WHERE f.tanggal_pesan_key <> -1 ORDER BY t.tahun", []);
        $out = array_map(fn($r) => (int)$r['tahun'], $out);
        break;

    case 'kpi':
        $out = ['sekarang' => kpi($db, $tahun, $kategori, null, $negara, $kuartal)];
        if ($tahun !== null) {
            // Tahun yang belum penuh dibandingkan dengan bulan yang sama tahun lalu, bukan dengan tahun penuh
            $r = ambil($db, "SELECT MIN(t.bulan) AS b1, MAX(t.bulan) AS b2 " . DARI . "
                WHERE f.tanggal_pesan_key <> -1 AND t.tahun = :tahun", [':tahun' => $tahun])[0];
            $rentang = [(int)$r['b1'], (int)$r['b2']];
            $out['periode'] = ['bulan_awal' => $rentang[0], 'bulan_akhir' => $rentang[1], 'parsial' => $rentang !== [1, 12]];
            $out['tahun_lalu'] = kpi($db, $tahun - 1, $kategori, $rentang, $negara, $kuartal);
        }
        break;

    case 'tren':      // P1: tren penjualan per bulan, satu garis per kategori
        [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
        $out = angka(ambil($db, "SELECT t.tahun, t.bulan, p.kategori, SUM(f.nilai_penjualan) AS nilai
            " . DARI . " $w
            GROUP BY t.tahun, t.bulan, p.kategori
            ORDER BY t.tahun, t.bulan, p.kategori", $p), ['tahun', 'bulan', 'nilai']);
        break;

    case 'produk_top': // P2: 10 produk terlaris
        [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
        $out = angka(ambil($db, "SELECT p.produk_id, p.nama_produk, SUM(f.nilai_penjualan) AS nilai
            " . DARI . " $w
            GROUP BY p.produk_id, p.nama_produk
            ORDER BY nilai DESC
            LIMIT 10", $p), ['nilai']);
        break;

    case 'kategori':  // P3: penjualan, biaya, margin per kategori
        [$w, $p] = filter($tahun, $kategori, $negara, $kuartal);
        $out = angka(ambil($db, "SELECT p.kategori,
            SUM(f.nilai_penjualan) AS nilai,
            SUM(f.biaya_standar_produk) AS biaya
            " . DARI . " $w
            GROUP BY p.kategori
            ORDER BY nilai DESC", $p), ['nilai', 'biaya']);
        foreach ($out as &$r) {
            $r['margin_persen'] = $r['nilai'] && $r['kategori'] !== 'Tidak diketahui' ? ($r['nilai'] - $r['biaya']) / $r['nilai'] : null;
        }
        break;

    case 'negara':    // P4: penjualan per negara pelanggan. Sengaja tanpa filter negara,
                      // agar semua negara tetap tampil dan bisa diklik
        [$w, $p] = filter($tahun, $kategori, null, $kuartal);
        $out = angka(ambil($db, "SELECT w.kode_negara AS negara, SUM(f.nilai_penjualan) AS nilai
            " . DARI . "
            JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
            $w
            GROUP BY w.kode_negara
            ORDER BY nilai DESC", $p), ['nilai']);
        break;

    case 'reseller':  // Profitabilitas reseller (diagram tambahan)
        $out = reseller($db, $tahun, $kategori, $negara, $kuartal);
        break;

    case 'p1_kuartal':
        $out = p1_kuartal($db);
        break;

    case 'p2_reseller_tahun':
        $out = p2_reseller_tahun($db);
        break;

    case 'p3_sales_12bln':
        $out = p3_sales_12bln($db);
        break;

    case 'p4_promosi':
        $out = p4_promosi($db);
        break;

    case 'p5_tren_yoy':
        $out = p5_tren_yoy($db);
        break;

    case 'analisis':
        $out = analisis($db);
        break;

    case 'pesanan':
        $cari = isset($_GET['cari']) ? strtoupper(trim($_GET['cari'])) : '';
        $hal  = isset($_GET['hal']) && ctype_digit($_GET['hal']) ? max(1, (int)$_GET['hal']) : 1;
        $out = pesanan($db, $tahun, $kategori, $negara, $kuartal, $cari, $hal);
        break;

    default:
        http_response_code(400);
        $out = ['error' => 'Parameter q tidak dikenal'];
}

echo json_encode($out);

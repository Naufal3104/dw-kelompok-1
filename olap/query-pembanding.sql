-- query-pembanding.sql | SQL pembanding untuk olap/query.mdx
-- Database: db_warehouse (MariaDB 10.11 / MySQL 8.0). Nomor query sama dengan query.mdx.
USE db_warehouse;

-- Query 1 | P1. Penjualan per kategori per kuartal
SELECT t.tahun, t.semester, t.kuartal, p.kategori,
       SUM(f.nilai_penjualan) AS nilai_penjualan
FROM fact_penjualan_reseller f
JOIN dim_produk  p ON p.produk_key  = f.produk_key
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
GROUP BY t.tahun, t.semester, t.kuartal, p.kategori
ORDER BY t.tahun, t.kuartal, p.kategori;

-- Query 2 | P2. 5 reseller teratas per tahun
WITH r AS (
    SELECT t.tahun, d.reseller_id, d.nama_reseller,
           SUM(f.nilai_penjualan) AS nilai_penjualan,
           SUM(f.jumlah_unit)     AS jumlah_unit,
           ROW_NUMBER() OVER (PARTITION BY t.tahun ORDER BY SUM(f.nilai_penjualan) DESC) AS peringkat
    FROM fact_penjualan_reseller f
    JOIN dim_reseller d ON d.reseller_key = f.reseller_key
    JOIN dim_tanggal  t ON t.tanggal_key  = f.tanggal_pesan_key
    GROUP BY t.tahun, d.reseller_id, d.nama_reseller
)
SELECT tahun, peringkat, nama_reseller, nilai_penjualan, jumlah_unit
FROM r
WHERE peringkat <= 5
ORDER BY tahun, peringkat;

-- Query 3 | P3. Sales person per wilayah, 12 bulan terakhir yang punya data
WITH bulan_data AS (
    SELECT DISTINCT t.tahun, t.bulan
    FROM fact_penjualan_reseller f
    JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
),
bulan12 AS (
    SELECT tahun, bulan FROM bulan_data
    ORDER BY tahun DESC, bulan DESC
    LIMIT 12
)
SELECT s.nama_lengkap, w.nama_wilayah,
       SUM(f.nilai_penjualan)           AS nilai_penjualan,
       COUNT(DISTINCT f.sales_order_id) AS jumlah_pesanan
FROM fact_penjualan_reseller f
JOIN dim_tanggal      t ON t.tanggal_key      = f.tanggal_pesan_key
JOIN bulan12          b ON b.tahun = t.tahun AND b.bulan = t.bulan
JOIN dim_sales_person s ON s.sales_person_key = f.sales_person_key
JOIN dim_wilayah      w ON w.wilayah_key      = f.wilayah_key
GROUP BY s.sales_person_id, s.nama_lengkap, w.wilayah_id, w.nama_wilayah
ORDER BY s.nama_lengkap, w.nama_wilayah;

-- Query 4 | P4. Efektivitas promosi
SELECT pr.deskripsi, pr.persentase_diskon,
       SUM(f.nilai_penjualan)           AS nilai_penjualan,
       SUM(f.jumlah_unit)               AS jumlah_unit,
       COUNT(DISTINCT f.sales_order_id) AS jumlah_pesanan,
       (SUM(f.harga_jual_standar) - SUM(f.nilai_penjualan))
         / NULLIF(SUM(f.harga_jual_standar), 0) AS selisih_harga_reseller
FROM fact_penjualan_reseller f
JOIN dim_promosi pr ON pr.promosi_key = f.promosi_key
GROUP BY pr.promosi_id, pr.deskripsi, pr.persentase_diskon
ORDER BY nilai_penjualan DESC;

-- Query 5 | P5. Penjualan per bulan dibanding bulan yang sama tahun sebelumnya
WITH bln AS (
    SELECT t.tahun, t.bulan, t.nama_bulan, SUM(f.nilai_penjualan) AS nilai
    FROM fact_penjualan_reseller f
    JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
    GROUP BY t.tahun, t.bulan, t.nama_bulan
)
SELECT a.tahun, a.bulan, a.nama_bulan,
       a.nilai AS nilai_penjualan,
       b.nilai AS penjualan_tahun_lalu,
       a.nilai / NULLIF(b.nilai, 0) - 1 AS pertumbuhan
FROM bln a
LEFT JOIN bln b ON b.tahun = a.tahun - 1 AND b.bulan = a.bulan
ORDER BY a.tahun, a.bulan;

-- Query 6 | Laba dan margin per kategori produk
SELECT p.kategori,
       SUM(f.nilai_penjualan)       AS nilai_penjualan,
       SUM(f.laba_kotor_reseller)   AS laba_kotor_reseller,
       SUM(f.laba_kotor_reseller)   / NULLIF(SUM(f.harga_jual_standar), 0) AS margin_reseller,
       SUM(f.laba_kotor_perusahaan) AS laba_kotor_perusahaan,
       SUM(f.laba_kotor_perusahaan) / NULLIF(SUM(f.nilai_penjualan), 0)    AS margin_perusahaan
FROM fact_penjualan_reseller f
JOIN dim_produk p ON p.produk_key = f.produk_key
GROUP BY p.kategori
ORDER BY p.kategori;

-- Query 7 | Rekonsiliasi total
SELECT SUM(nilai_penjualan)           AS nilai_penjualan,
       SUM(jumlah_unit)               AS jumlah_unit,
       COUNT(DISTINCT sales_order_id) AS jumlah_pesanan,
       SUM(nilai_penjualan) / COUNT(DISTINCT sales_order_id) AS rata_rata_nilai_order
FROM fact_penjualan_reseller;

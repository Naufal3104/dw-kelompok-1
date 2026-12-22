SELECT 'Waktu 2013' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key  WHERE f.tanggal_pesan_key<>-1 AND t.tahun=2013
UNION ALL
SELECT 'Bikes 2013' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key JOIN dim_produk p ON p.produk_key=f.produk_key WHERE f.tanggal_pesan_key<>-1 AND t.tahun=2013 AND p.kategori='Bikes'
UNION ALL
SELECT 'Westside Plaza 2013' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key JOIN dim_reseller r ON r.reseller_key=f.reseller_key WHERE f.tanggal_pesan_key<>-1 AND t.tahun=2013 AND r.nama_reseller='Westside Plaza'
UNION ALL
SELECT 'US 2013' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key JOIN dim_wilayah w ON w.wilayah_key=f.wilayah_key WHERE f.tanggal_pesan_key<>-1 AND t.tahun=2013 AND w.kode_negara='US'
UNION ALL
SELECT 'No Discount 2013' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key JOIN dim_promosi m ON m.promosi_key=f.promosi_key WHERE f.tanggal_pesan_key<>-1 AND t.tahun=2013 AND m.jenis='No Discount'
UNION ALL
SELECT 'No Discount seluruh periode' AS kasus, ROUND(SUM(f.nilai_penjualan),2) AS usd, COUNT(DISTINCT f.sales_order_id) AS pesanan FROM fact_penjualan_reseller f JOIN dim_tanggal t ON t.tanggal_key=f.tanggal_pesan_key JOIN dim_promosi m ON m.promosi_key=f.promosi_key WHERE f.tanggal_pesan_key<>-1 AND m.jenis='No Discount';

# Bukti Angka Cocok

Tanggal pengujian: 22 Desember 2026
Situs: https://dw-dashboard.nemesisid.work/ (Dashboard, Analysis, OLAP View)

## Metodologi

- **Dashboard & Analysis**: angka dibaca dari tampilan di browser (screenshot) dan dicocokkan dengan nilai presisi dari `api.php` yang memanggil data yang sama.
- **OLAP View**: dijalankan lewat JPivot di `olap-penjualan/view.jsp` (Tomcat 9) dengan `schema.xml` proyek, memakai query MDX yang disimpan di `docs/bukti-2013/olap-evidence.json`.
- **SQL langsung**: query baca-saja ke `db_warehouse` lewat PDO, file `docs/bukti-2013/pembanding.sql`, hasil di `docs/bukti-2013/hasil-sql.tsv`.
- **Periode**: tahun penuh 2013 (semua kuartal). Baris `tanggal_pesan_key = -1` dikecualikan; dicek berisi 0 baris sehingga tidak ada selisih dari sana.
- **Metrik**: Nilai Penjualan (`SUM(nilai_penjualan)`) dan Jumlah Pesanan (`COUNT(DISTINCT sales_order_id)`).

## Perbandingan per Bagian

| Bagian | Metrik & filter | Dashboard/Analysis | OLAP View | SQL | Selisih | Status | Bukti |
|---|---|---|---|---|---|---|---|
| Waktu | Nilai penjualan, 2013 | Dashboard `$32.89M` (API `32,890,348.75`); Analysis `$32.890.349` | `32,890,348.75` | `32,890,348.75` | 0.00 | Cocok persis | `web-dashboard-2013-all.png`, `web-analysis-2013.png`, `olap-2013-total.png` |
| Waktu | Jumlah pesanan, 2013 | Dashboard `1.598`; Analysis `1.598` | `1,598` | `1,598` | 0 | Cocok persis | idem |
| Produk | Nilai penjualan, 2013, kategori Bikes | Dashboard `$26.06M` (API `26,055,953.24`) | `26,055,953.24` | `26,055,953.24` | 0.00 | Cocok persis | `web-dashboard-2013-bikes.png`, `olap-2013-bikes.png` |
| Produk | Jumlah pesanan, 2013, kategori Bikes | Dashboard `1.297` | `1,297` | `1,297` | 0 | Cocok persis | idem |
| Reseller | Nilai penjualan, 2013, Westside Plaza (peringkat 1 2013) | Dashboard `$418.8K` (API `418,802.50`) | `418,802.50` | `418,802.50` | 0.00 | Cocok persis | `web-westside-2013.png`, `olap-2013-westside-plaza.png` |
| Reseller | Jumlah unit, 2013, Westside Plaza | Dashboard `1.037` | `1,037` | `1,037` (kolom unit SQL) | 0 | Cocok persis | idem |
| Reseller | Jumlah pesanan, 2013, Westside Plaza | tidak ditampilkan di tabel Dashboard | `3` | `3` | 0 | Cocok OLAP ↔ SQL | idem |
| Wilayah | Nilai penjualan, 2013, negara US | Dashboard `$19.98M` (API `19,984,067.16`) | `19,984,067.16` | `19,984,067.16` | 0.00 | Cocok persis | `web-dashboard-2013-us.png`, `olap-2013-us.png` |
| Wilayah | Jumlah pesanan, 2013, negara US | Dashboard `964` | `964` | `964` | 0 | Cocok persis | idem |
| Promosi | Nilai penjualan, 2013, No Discount | Web tidak punya filter tahun untuk P4 (lihat catatan) | `29,685,602.07` | `29,685,602.07` | 0.00 | Cocok OLAP ↔ SQL; bukti web 2013 belum tersedia | `olap-2013-no-discount.png` |
| Promosi | Nilai penjualan, seluruh periode, No Discount | Analysis `$75.065.011` (API `75,065,011.27`) | `75,065,011.27` | `75,065,011.27` | 0.00 | Cocok persis | `web-analysis-promo-all-time.png`, `olap-all-no-discount.png` |

Catatan presisi: KPI Dashboard ditampilkan ringkas (`$32.89M`, `$26.06M`, `$19.98M`, `$418.8K`); nilainya cocok dengan angka penuh pada presisi tampilan. Tabel Analysis menampilkan `$32.890.349` (pembulatan ke atas dari `32,890,348.75`).

## Query SQL Pembanding

```sql
SELECT 'Waktu 2013' AS kasus,
       ROUND(SUM(f.nilai_penjualan), 2) AS usd,
       COUNT(DISTINCT f.sales_order_id) AS pesanan
FROM fact_penjualan_reseller f
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
WHERE f.tanggal_pesan_key <> -1 AND t.tahun = 2013;
```

Kasus lain (Bikes, Westside Plaza, US, No Discount) ada di `docs/bukti-2013/pembanding.sql` dengan pola join dimensi yang sama.

## Perbedaan dan Batasan

- **Baris `tanggal_pesan_key = -1`**: tidak ada data (0 baris, $0), jadi tidak ada selisih. Total semua periode SQL `80,487,703.34` dengan `3,806` pesanan sama dengan jumlah semua tahun.
- **Promosi 2013 di web**: endpoint `p4_promosi` mengabaikan parameter `tahun` (respons dengan dan tanpa `tahun=2013` identik), dan tabel promosi di Analysis menampilkan seluruh periode. Karena itu bukti 2013 untuk Promosi hanya OLAP ↔ SQL. Angka seluruh periode cocok di ketiga sumber.
- **Satuan berbeda di tabel Promosi Analysis**: kolom `BARIS` (`57.637`) adalah jumlah baris fakta, bukan jumlah pesanan (`3.792`) atau unit (`180.697`) di OLAP. Yang dibandingkan adalah Nilai Penjualan.
- **Jumlah pesanan Westside Plaza** tidak ada di tabel Dashboard (kolomnya jumlah unit); pesanan hanya tersedia di OLAP dan SQL.
- Tidak ada selisih yang belum terjelaskan.

## Bukti Pendukung

Semua screenshot dan JSON ada di `docs/bukti-2013/`:
- Web: `web-dashboard-2013-all.png`, `web-dashboard-2013-bikes.png`, `web-dashboard-2013-us.png`, `web-westside-2013.png`, `web-analysis-2013.png`, `web-analysis-promo-all-time.png`, `web-olap-promo-2013.png`
- OLAP: `olap-2013-total.png`, `olap-2013-bikes.png`, `olap-2013-westside-plaza.png`, `olap-2013-us.png`, `olap-2013-no-discount.png`, `olap-all-no-discount.png`
- Data: `web-dashboard.json`, `web-analysis.json`, `web-westside.json`, `web-olap-promo-2013.json`, `olap-evidence.json`, `hasil-sql.tsv`, `pembanding.sql`

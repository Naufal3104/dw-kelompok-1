# DW Kelompok 1 - Penjualan Reseller

Data warehouse untuk analisis penjualan reseller Adventure Works.

## Struktur Proyek

```
├── dashboard/              # Laman web (Dashboard, Analysis, OLAP)
│   ├── api/                # Backend PHP
│   │   ├── config.php      # Konfigurasi database (TIDAK DI-COMMIT)
│   │   └── api.php         # Endpoint API
│   └── assets/             # JS, CSS, library
├── olap/                   # Schema Mondrian + query JPivot
│   ├── WEB-INF/
│   │   ├── web.xml         # Konfigurasi servlet
│   │   ├── lib/            # Library JAR (mondrian, jpivot, mysql-connector)
│   │   └── queries/        # File query JSP per dimensi
│   ├── index.jsp           # Halaman daftar query
│   ├── view.jsp            # Template tampilan pivot
│   ├── schema.xml          # Schema cube Mondrian
│   └── olap.css            # Styling
├── sql/                    # DDL dan ETL
│   ├── ddl.sql             # Skema tabel
│   ├── dim_tanggal_mysql.sql
│   └── etl/                # Script ETL
└── docs/                   # Dokumentasi
```

## Prasyarat

- MySQL 8.0 / MariaDB 10.5+
- PHP 8.0+ dengan ekstensi `pdo_mysql`
- Java 8 (JRE)
- Apache Tomcat 9.x (bukan 10+ karena JPivot pakai `javax.servlet`)

## Langkah Menjalankan

### 1. Setup Database

```bash
# Buat database
mysql -u root -p -e "CREATE DATABASE db_warehouse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Import skema
mysql -u root -p db_warehouse < sql/ddl.sql
mysql -u root -p db_warehouse < sql/dim_tanggal_mysql.sql

# Jalankan ETL (sesuai urutan)
mysql -u root -p db_warehouse < sql/etl/10_kosongkan.sql
mysql -u root -p db_warehouse < sql/etl/20_dim_produk.sql
mysql -u root -p db_warehouse < sql/etl/30_dim_reseller.sql
mysql -u root -p db_warehouse < sql/etl/40_dim_wilayah.sql
mysql -u root -p db_warehouse < sql/etl/50_dim_promosi.sql
mysql -u root -p db_warehouse < sql/etl/60_dim_kirim.sql
mysql -u root -p db_warehouse < sql/etl/70_dim_sales.sql
mysql -u root -p db_warehouse < sql/etl/80_fact_penjualan.sql
```

### 2. Konfigurasi Backend PHP

```bash
cd dashboard/api
cp config.example.php config.php
# Edit config.php dengan kredensial database
```

Buat user database baca-saja (recommended):

```sql
CREATE USER 'dashboard_ro'@'localhost' IDENTIFIED BY 'password_amam_dah';
GRANT SELECT ON db_warehouse.* TO 'dashboard_ro'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Jalankan Dashboard & Analysis

```bash
cd dashboard
php -S localhost:8000
# Buka http://localhost:8000
```

### 4. Setup OLAP View (Tomcat 9)

```bash
# 1. Salin driver MySQL ke Tomcat
cp mysql-connector-j-8.x.jar $CATALINA_HOME/lib/

# 2. Deploy sebagai WAR
# Opsi A: Copy folder olap/ langsung
cp -r olap $CATALINA_HOME/webapps/olap-penjualan

# Opsi B: Buat WAR
cd olap && jar -cvf ../olap-penjualan.war * && cp ../olap-penjualan.war $CATALINA_HOME/webapps/

# 3. Salin library Mondrian + JPivot ke WEB-INF/lib/
# (mondrian.jar, jpivot.jar, jfreechart.jar, dll)

# 4. Konfigurasi koneksi database
cp olap/koneksi.example.properties olap/WEB-INF/classes/koneksi.properties
# Edit koneksi.properties dengan kredensial database

# 5. Jalankan Tomcat
$CATALINA_HOME/bin/startup.sh
# Buka http://localhost:8080/olap-penjualan/
```

### 5. Konfigurasi Path OLAP di Dashboard

Edit `dashboard/olap.html`, sesuaikan path iframe:

```javascript
// Jika Tomcat di port 8080:
iframe.src = 'http://localhost:8080/olap-penjualan/view.jsp?query=' + q;

// Atau pakai reverse proxy (nginx/apache):
iframe.src = '/olap-penjualan/view.jsp?query=' + q;
```

## Query OLAP yang Tersedia

| Query ID | Deskripsi | Bagian Analysis |
|----------|-----------|-----------------|
| `waktu` | Penjualan per tahun, kuartal, bulan | P5 - Waktu |
| `produk` | Penjualan dan margin per kategori | P1 - Produk |
| `produk_tahun` | Penjualan produk per tahun | P1 - Produk |
| `reseller` | Profitabilitas per reseller | P2 - Reseller |
| `sales_person` | Kinerja sales per wilayah | P3 - Sales Person |
| `wilayah` | Penjualan per negara dan region | Wilayah |
| `promosi` | Efektivitas jenis promosi | P4 - Promosi |
| `kirim` | Lama pengiriman per metode | P4 - Pengiriman |

## Bukti Angka Cocok

Untuk memverifikasi angka Dashboard = Analysis = OLAP = SQL:

1. Ambil 3-5 metrik kunci per tahun (Nilai Penjualan, Jumlah Pesanan, Margin %)
2. Catat nilai dari setiap sumber:
   - Dashboard: tampilan KPI
   - Analysis: tabel ringkasan
   - OLAP View: hasil query MDX
   - SQL langsung: query manual ke `db_warehouse`
3. Buat tabel perbandingan di `docs/bukti-angka-cocok.md`
4. Screenshot setiap sumber sebagai bukti visual
5. Jelaskan selisih jika ada (baris tanggal key -1, tahun parsial, SCD)

### SQL Pembanding

```sql
-- Total penjualan per tahun (kecuali baris tanggal -1)
SELECT 
  t.tahun,
  SUM(f.nilai_penjualan) as nilai_penjualan,
  COUNT(DISTINCT f.sales_order_id) as jumlah_pesanan
FROM fact_penjualan_reseller f
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
WHERE f.tanggal_pesan_key <> -1
GROUP BY t.tahun
ORDER BY t.tahun;
```

## Tim

- Dashboard Developer: ...
- Data Modeler: ...
- OLAP Developer: ...
- ETL Developer: ...

## Lisensi

Proyek untuk keperluan akademik - Mata kuliah Data Warehouse.

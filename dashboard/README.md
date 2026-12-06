# DW Kelompok 1 — Data Warehouse & OLAP (Final Project)

Proyek Data Warehouse & OLAP untuk proses bisnis **Penjualan Reseller** (bukan Penjualan Online). Data sumber dari AdventureWorks, target data warehouse `db_warehouse`, dengan star schema v2 (9 tabel). Tiga laman utama: **Dashboard**, **Analysis**, dan **OLAP View** (OLAP ditangguhkan, nanti ditangani rekan).

## Struktur repositori

| Folder | Isi |
|--------|-----|
| `dashboard/` | Source code frontend + backend PHP (index.html, analysis.html, api/, assets/) |
| `dashboard/api/` | Backend PHP: `api.php` (9 endpoint), `config.php` (kredensial, **gitignored**) |
| `dashboard/assets/` | `utils.js`, `app.js` (dashboard), `analysis.js` (analysis), `input.css`, `output.css` |
| `sql/` | DDL DW (`ddl.sql`, `dim_tanggal_mysql.sql`), staging (`00_staging_ddl.sql`), ETL (`etl/`) |
| `olap/` | `schema.xml` (Mondrian cube pekan 13), `query.mdx`, `query-pembanding.sql` |
| `docs/` | Dokumentasi desain, mapping, kamus data, SCD, urutan load, dll. |
| `etl/` | Workflow n8n (ELT) dan docker-compose |
| `laporan/` | Progres mingguan (pekan 10–12) |
| `Dashboard Instruction/` | SPEK dan referensi untuk Claude (CLAUDE.md, materi pekan 14) |

## Teknologi

- **Backend**: PHP 8 + PDO (MySQL/MariaDB), query berparameter (prepared statement), user `kelompok1` (read-only/SELECT only)
- **Frontend**: HTML5 + Vanilla JS, Tailwind CSS 3.4, Chart.js 4.4.1 (CDN)
- **OLAP** (belum diimplementasi, nanti rekan): Mondrian + JPivot di Tomcat 9, schema `olap/schema.xml`

## Prasyarat

- PHP 8+ (untuk backend API)
- Node.js + npm (untuk build Tailwind CLI, opsional jika `output.css` sudah ada)
- Web browser (Chromium/Edge/Firefox/Chrome)
- Akses jaringan ke data warehouse `43.173.10.51:3306` (db `db_warehouse`, user `kelompok1`, pass `wowok`)

> Peringatan: jangan jalankan query berulang ke DB eksternal terlalu sering (rate-limit: jeda 2–3 detik, maks 10–15 query/menit) untuk menghindari blokir dari penyedia VPS.

## 1. Menyiapkan kredensial database (`config.php`)

File `dashboard/api/config.php` berisi kata sandi dan **gitignored** (tidak dikomit). Buat sesuai contoh:

```php
<?php
return [
    'dsn'  => 'mysql:host=43.173.10.51;port=3306;dbname=db_warehouse;charset=utf8mb4',
    'user' => 'kelompok1',
    'pass' => 'wowok',
];
```

Tanpa `config.php`, `api.php` tidak dapat terhubung ke database.

## 2. Menyiapkan data warehouse (sumber data)

Pastikan ETL sudah dijalankan dan data tersedia di `db_warehouse`:

1. Buat tabel DW: `sql/ddl.sql` (9 tabel, idempoten)
2. Isi `dim_tanggal`: `sql/dim_tanggal_mysql.sql` (skrip standar sponsor, jalankan sekali sebelum ETL)
3. Jalankan ETL untuk mengisi dimensi dan fakta (urutan di `docs/urutan-load.md`):
   - `dim_produk` (SCD campuran), dimensi lain (SCD Tipe 1)
   - `fact_penjualan_reseller` (filter: `OnlineOrderFlag = 0`)
4. Verifikasi rekonsiliasi: total `nilai_penjualan` di fakta harus cocok dengan sumber.

## 3. Menjalankan backend API

Dari folder `dashboard/`:

```bash
cd dashboard
php -S localhost:8000
```

Backend akan tersedia di `http://localhost:8000/api/api.php?q=<endpoint>`.

Endpoint yang tersedia:
- `q=tahun` — daftar tahun tersedia
- `q=kpi&tahun=&kategori=&negara=&kuartal=` — 4 KPI + delta vs tahun lalu
- `q=tren&tahun=&kategori=&negara=&kuartal=` — penjualan per bulan per kategori (P1)
- `q=produk_top&tahun=&kategori=&negara=&kuartal=` — 10 produk terlaris (P2)
- `q=kategori&tahun=&kategori=&negara=&kuartal=` — penjualan/biaya/margin per kategori (P3)
- `q=negara&tahun=&kategori=&kuartal=` — penjualan per negara (P4, cross-filter)
- `q=reseller&tahun=&kategori=&negara=&kuartal=` — profitabilitas reseller, top 10 (P5)
- `q=analisis` — semua data Analysis dalam 1 request
- `q=pesanan&tahun=&kategori=&negara=&kuartal=&cari=&hal=` — penjelajah pesanan, pagination 20/hal

Filter global: `tahun` (int), `kategori` (string), `negara` (kode_negara), `kuartal` (Q1–Q4).

Semua filter dikirim lewat prepared statement; browser tidak pernah mengirim teks SQL mentah.

## 4. Menjalankan frontend

Pastikan backend API sudah berjalan (langkah 3), lalu buka browser:

- **Dashboard**: `http://localhost:8000/index.html` — 4 KPI, 5 chart (P1–P5), filter global, cross-filter negara, tabel profitabilitas reseller, export CSV
- **Analysis**: `http://localhost:8000/analysis.html` — 9 section mengikuti dimensi `schema.xml`, narasi `data-v`/`data-expect`, tabel sortable, penjelajah pesanan (pagination server-side)

Navigasi antar tiga laman tersedia di navbar (Dashboard ↔ Analysis ↔ OLAP View). Tautan ke OLAP View ditempatkan tapi `view.jsp` belum diimplementasi (ditangani rekan, nanti).

### Build CSS (opsional, jika mengubah `input.css`)

```bash
cd dashboard
npm install
npm run build   # output: assets/output.css (minified, gitignored)
```

`output.css` sudah ada dan digunakan oleh `index.html` / `analysis.html`.

## 5. Pengujian cepat

```bash
# 1. Pastikan config.php ada di dashboard/api/
# 2. Jalankan backend
cd dashboard
php -S localhost:8000

# 3. Di terminal lain, cek endpoint
curl http://localhost:8000/api/api.php?q=tahun
curl http://localhost:8000/api/api.php?q=kpi&tahun=2013

# 4. Buka browser
#    http://localhost:8000/index.html   (Dashboard)
#    http://localhost:8000/analysis.html (Analysis)
```

## 6. OLAP View (belum diimplementasi)

`view.jsp`, `mondrian.war`, dan Tomcat 9 belum disiapkan di repositori ini. Akan ditangani oleh rekan secara terpisah. Navigasi ke OLAP View sudah ditempatkan di navbar dan Analysis, tetapi tautannya masih menunggu implementasi `view.jsp`.

## 7. Deliverables pekan 14

| No | Deliverable | Status |
|----|-------------|--------|
| 1 | Backend `dashboard/api/` (9 endpoint) | Selesai |
| 2 | Laman Dashboard (koneksi API) | Selesai |
| 3 | Laman Analysis (koneksi API) | Selesai |
| 4 | Laman OLAP View (Tomcat 9) | Belum (rekannya) |
| 5 | Navigasi tiga laman | Sebagian (Dashboard ↔ Analysis) |
| 6 | Bukti angka cocok (Dashboard = Analysis = SQL) | Belum |
| 7 | README + tag `v1.0` | Dalam proses |

## Keamanan

- `config.php` berisi kata sandi dan **masuk `.gitignore`** (tidak dikomit)
- User database `kelompok1` hanya boleh SELECT (read-only)
- Detail error PHP tidak dikirim ke browser (selalu JSON umum)
- Semua filter lewat prepared statement, tidak ada SQL ditempel dari browser

## Kontribusi

Proyek ini dikerjakan secara kelompok untuk mata kuliah Data Warehouse & OLAP. Backend dan frontend dashboard dikerjakan oleh satu anggota; OLAP View ditangani oleh rekan lainnya.

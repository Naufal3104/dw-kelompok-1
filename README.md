# DW Kelompok 1 — Penjualan Reseller Adventure Works

[Dashboard](https://dw-dashboard.nemesisid.work/) · [Analysis](https://dw-dashboard.nemesisid.work/analysis.html) · [OLAP View](https://dw-dashboard.nemesisid.work/olap.html)

Dashboard dan Analysis membaca `db_warehouse` lewat PHP/PDO. OLAP membaca database yang sama lewat cube `Penjualan Reseller` (`olap/schema.xml`), Mondrian dan JPivot. Filter global Dashboard tidak mengubah lima grafik pertanyaan bisnis atau narasi seluruh periode di Analysis.

## 1. Siapkan lingkungan lokal

Gunakan MariaDB 10.11, PHP 8 dengan `pdo_mysql`, Python 3, `unzip`, Java 8 dan Tomcat **9**. Tomcat 10+ memakai `jakarta.servlet`; paket JPivot ini memakai `javax.servlet`. Siapkan paket Mondrian + JPivot dari dosen (`mondrian.zip` atau `.war` dengan `WEB-INF/web.xml` di akar arsip), MySQL Connector/J 8.0.33, serta sumber Adventure Works versi MySQL. Data sumber dan binary Java tidak disertakan. Jalankan perintah dari akar repo.

```sh
git clone https://github.com/Naufal3104/dw-kelompok-1.git
cd dw-kelompok-1
```

Gunakan salinan repo yang memuat `olap/pasang_filter.py`, `olap/koneksi.example.json` dan `router.php`. Bila file tersebut belum ada di GitHub, gunakan salinan proyek terbaru dari tim.

## 2. Siapkan data (lewati jika DW sudah terisi)

**Hanya untuk database latihan baru.** DDL dan langkah kosongkan menghapus data lama. Jangan jalankan ulang pada VPS produksi. Dengan akun admin di mesin lokal:

```sh
mysql -u root -p -e 'CREATE DATABASE db_warehouse CHARACTER SET utf8mb4'
mysql -u root -p db_warehouse < sql/dim_tanggal_mysql.sql
mysql -u root -p db_warehouse < sql/ddl.sql
mysql -u root -p db_warehouse < sql/etl/00_staging_ddl.sql
```

Impor `etl/Kelompok 1 - ELT Penjualan Reseller (versi B).json` ke n8n. Petakan koneksi sumber ke `adventureworks2` dan koneksi tujuan ke DW lokal, bukan ke VPS tim. Gunakan akun **ETL** dengan izin tulis di tujuan, bukan akun web. Jalankan workflow manual sekali; periksa node `10 Kosongkan`, ekstrak/insert per batch, `Dimensi 20-26`, lalu `Fakta 30`. `01_ekstrak_mysql.sql` berisi SELECT untuk node sumber, bukan perintah yang otomatis mengisi staging. Referensi transformasi di `sql/etl/`: `20_dim_produk.sql`, `21_dim_reseller.sql`, `22_dim_sales_person.sql`, `23_dim_wilayah.sql`, `24_dim_promosi.sql`, `25_dim_metode_kirim.sql`, `26_dim_mata_uang.sql`, lalu `30_fact_penjualan_reseller.sql`. Periksa hasil dengan `40_rekonsiliasi.sql` dan [urutan load](docs/urutan-load.md). Alternatif untuk demo: pulihkan backup DW yang sudah terisi dari tim ke database lokal baru.

## 3. Koneksi baca-saja

Buat akun lokal dengan password unik (ganti placeholder sebelum menjalankan SQL):

```sql
CREATE USER 'dashboard_ro'@'localhost' IDENTIFIED BY '<password-lokal>';
GRANT SELECT ON db_warehouse.* TO 'dashboard_ro'@'localhost';
```

```sh
umask 077
cp -n dashboard/api/config.example.php dashboard/api/config.php
cp -n olap/koneksi.example.json olap/koneksi.json
```

Isi host, database, user dan password yang sama di kedua salinan. Jangan commit konfigurasi asli atau JSP query hasil generator. Dashboard dan Tomcat harus bisa membaca konfigurasi masing-masing; jangan atasi izin file dengan `chmod 777`.

## 4. Pasang OLAP di Tomcat lokal baru

Folder `olap/` adalah **tambahan untuk paket dosen**, bukan aplikasi Java lengkap. Gunakan instalasi Tomcat lokal yang belum berjalan dan dimiliki akun latihan. Set `CATALINA_HOME`, `PAKET` dan `JDBC` ke path aktual. Jika `CATALINA_BASE` berbeda, webapp dipasang di sana.

```sh
export CATALINA_HOME=/path/ke/apache-tomcat-9
export PAKET=/path/ke/mondrian.zip
export JDBC=/path/ke/mysql-connector-j-8.0.33.jar
(
  set -eu
  APP="${CATALINA_BASE:-$CATALINA_HOME}/webapps/olap-penjualan"
  mkdir "$APP"  # berhenti jika sudah ada agar aplikasi lama tidak tertimpa
  unzip -q "$PAKET" -d "$APP"
  test -f "$APP/WEB-INF/jpivot/jpivot-tags.tld"
  cp "$JDBC" "$APP/WEB-INF/lib/"
  python3 olap/buat_query.py
  python3 olap/pasang_filter.py "$APP"
  cp olap/index.jsp olap/view.jsp olap/dw-theme.css "$APP/"
  cp olap/WEB-INF/queries/*.jsp olap/WEB-INF/queries/schema.xml "$APP/WEB-INF/queries/"
)
```

Jika blok di atas berhasil, jalankan `"$CATALINA_HOME/bin/startup.sh"`. Buka `http://127.0.0.1:8080/olap-penjualan/index.jsp`. Harus ada delapan kartu, bukan halaman contoh FoodMart. Klik Waktu: hasil yang benar berisi **tabel pivot berisi angka**, bukan sekadar HTTP 200. Jika judul ada tetapi tabel gagal: cek filter `/view.jsp` di `WEB-INF/web.xml`, driver JDBC, kredensial dan log Tomcat. Jangan salin `koneksi.json` ke root aplikasi web.

## 5. Jalankan ketiga laman dalam satu alamat

```sh
php -S 127.0.0.1:8000 -t dashboard router.php
```

Buka `http://127.0.0.1:8000/`. Router lokal meneruskan `/olap-penjualan/` ke Tomcat di port 8080 agar sesi drill dan navigasi iframe tetap satu origin. Di produksi pola yang sama memakai Nginx dan PHP-FPM, bukan server bawaan PHP. Document root hanya `dashboard/`.

**Uji anggota tim:** buka Dashboard dan pilih tahun; buka Analysis → Produk → Query OLAP, drill satu kategori, lalu klik **Lihat narasi di bagian produk**. URL halaman utama harus kembali ke `analysis.html#produk`. Ulangi untuk Waktu, Reseller, Wilayah, dan Promosi. Kartu `produk_tahun`, `sales_person` dan `kirim` kembali ke bagian `produk`, `reseller` dan `promosi` masing-masing. Catat siapa yang menjalankan uji instalasi, mesin, tanggal, dan kendalanya. Pengujian OLAP dengan DW yang sudah terisi tidak menggantikan pengujian ETL dari nol.

## Bukti angka dan pembagian kerja

Gunakan [instruksi rekonsiliasi](docs/instruksi-bukti-angka-cocok.md) atau [prompt audit untuk Gemini](docs/prompt-gemini-bukti.md). Bandingkan tahun, dimensi dan satuan yang sama; untuk jumlah pesanan gunakan `COUNT(DISTINCT sales_order_id)`, bukan jumlah baris barang. SQL pembanding tersedia di `olap/query-pembanding.sql`.

Tim: Flaody Nayaka Zedha Priyambudi (Data Modeler), Jonatan Risa Siswanto (ETL), Raka Hanasta Syahrafi (OLAP), Achmad Naufal Ferdiansyah (Dashboard). Lihat [piagam proyek](docs/piagam-proyek.md) untuk pembagian tanggung jawab.

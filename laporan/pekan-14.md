# Laporan Progres Pekan 14
Kelompok      : 1
Proses bisnis : Penjualan Reseller
Status        : Hijau

## 1. Target dan capaian
| Target pekan ini | Status | Bukti (tautan file, commit, tangkapan layar) |
|------------------|--------|-----------------------------------------------|
| `olap/schema.xml` sesuai tabel desain cube pekan 10 (`docs/desain-cube.md`), tanpa elemen merah di Schema Workbench | ✓ Selesai | [olap/schema.xml](../olap/schema.xml) (`63d40d2`). Schema terhubung ke `db_warehouse` dan semua query MDX berhasil dijalankan |
| Dimensi Waktu didefinisikan di tingkat Schema dan dipakai cube lewat `DimensionUsage` | ✓ Selesai | `Waktu` (FK `tanggal_pesan_key`) dan `Waktu Kirim` (FK `tanggal_kirim_key`) di [olap/schema.xml](../olap/schema.xml) |
| Minimal satu calculated member | ✓ Selesai | 4 calculated member: Margin Reseller %, Margin Perusahaan %, Selisih Harga Reseller %, Rata-rata Nilai Order |
| Bulan urut dengan benar | ✓ Selesai | `ordinalColumn="bulan"` pada level Bulan. Hasil urut Januari–Desember di [bukti_mdx5.JPG](../docs/Bukti%20Olap/bukti_mdx5.JPG) |
| Minimal 5 query MDX di `olap/query.mdx`, setiap query diberi nomor pertanyaan bisnis | ✓ Selesai | [olap/query.mdx](../olap/query.mdx): 7 query. Query 1–5 menjawab P1–P5 dari [docs/piagam-proyek.md](../docs/piagam-proyek.md) |
| Bukti MDX sama dengan SQL untuk setiap query | ✓ Selesai | [olap/query-pembanding.sql](../olap/query-pembanding.sql), tangkapan layar di [docs/Bukti Olap/](../docs/Bukti%20Olap/). |
| Laporan pekan 14 | ✓ Selesai | [laporan/pekan-14.md](pekan-14.md) |

### 1.1 Struktur cube
| Elemen | Isi |
|--------|-----|
| Cube | `Penjualan Reseller` dari `fact_penjualan_reseller` |
| Dimensi bersama | `Waktu` (TimeDimension). Hierarki Kalender: Tahun > Semester > Kuartal > Bulan > Tanggal. Hierarki Mingguan: Tahun > Minggu > Tanggal |
| Dimensi cube | Produk, Reseller, Sales Person, Wilayah, Promosi (2 hierarki), Metode Kirim, Mata Uang |
| Measure | Nilai Penjualan, Jumlah Unit, Harga Satuan (avg), Biaya Standar Produk, Harga Jual Standar, Laba Kotor Reseller, Laba Kotor Perusahaan, Jumlah Pesanan (distinct-count) |
| Keputusan desain | Level Produk memakai `produk_id` sehingga versi SCD tipe 2 digabung menjadi satu anggota. Kuartal dan semester diberi nama `Q1`–`Q4` dan `S1`–`S2` lewat `NameExpression`. Calculated member memakai `IIf(... = 0, NULL, ...)` agar tidak terjadi pembagian dengan nol |

### 1.2 Bukti MDX sama dengan SQL
| No | Pertanyaan bisnis | Bukti MDX | Bukti SQL | Hasil perbandingan |
|----|-------------------|-----------|-----------|--------------------|
| 1 | P1. Produk kategori apa yang penjualannya paling tinggi per kuartal? | [bukti_mdx1](../docs/Bukti%20Olap/bukti_mdx1.JPG) | [Pembanding_1](../docs/Bukti%20Olap/Bukti%20Pembanding_1.JPG) | Sama. Contoh 2011 Q2: Accessories 1.695,69, Bikes 453.231,76, Clothing 2.875,12, Components 31.525,99 |
| 2 | P2. Reseller mana yang memberikan kontribusi penjualan terbesar per tahun? | [bukti_mdx2](../docs/Bukti%20Olap/bukti_mdx2.JPG) | [Pembanding_2](../docs/Bukti%20Olap/Bukti%20Pembanding_2.JPG) | Sama. 20 baris (5 reseller × 4 tahun). Contoh peringkat 1 tahun 2011: Tread Industries 247.960,25 (194 unit) |
| 3 | P3. Bagaimana kinerja sales person per wilayah dalam 12 bulan terakhir? | [bukti_mdx3](../docs/Bukti%20Olap/bukti_mdx3.JPG) | [Pembanding_3](../docs/Bukti%20Olap/Bukti%20Pembanding_3.JPG) | Sama, 30 kombinasi sales person–wilayah. Urutan baris berbeda karena MDX mengikuti urutan anggota dimensi, sedangkan SQL diurutkan menurut nama |
| 4 | P4. Promosi mana yang paling efektif dalam meningkatkan penjualan reseller? | [bukti_mdx4](../docs/Bukti%20Olap/bukti_mdx4.JPG) | [Pembanding_4](../docs/Bukti%20Olap/Bukti%20Pembanding_4.JPG) | Nilai penjualan, persentase diskon, jumlah unit, jumlah pesanan, dan selisih harga sama |
| 5 | P5. Bagaimana tren penjualan reseller per bulan dibandingkan tahun sebelumnya? | [bukti_mdx5](../docs/Bukti%20Olap/bukti_mdx5.JPG) | [Pembanding_5](../docs/Bukti%20Olap/Bukti%20Pembanding_5.JPG) | Sama, 34 bulan berdata. Bulan tanpa data di tahun sebelumnya bernilai NULL di MDX maupun SQL (contoh 2012 Juni) |
| 6 | Laba reseller dan laba perusahaan per kategori produk (desain cube bagian 3) | [bukti_mdx6](../docs/Bukti%20Olap/bukti_mdx6.JPG) | [Pembanding_6](../docs/Bukti%20Olap/Bukti%20Pembanding_6.JPG) | Sama. Contoh Bikes: nilai penjualan 66.333.027,79, margin reseller 41,67%, margin perusahaan −1,49% |
| 7 | Rekonsiliasi total cube dengan tabel fakta | [bukti_mdx7](../docs/Bukti%20Olap/bukti_mdx7.JPG) | [Pembanding_7](../docs/Bukti%20Olap/Bukti%20Pembanding_7.JPG) | Sama: nilai penjualan 80.487.703,34, jumlah unit 214.516, jumlah pesanan 3.806, rata-rata nilai order 21.147,58 |

### 1.3 Temuan dari cube
- Kategori **Bikes** menyumbang 66,3 juta dari total 80,5 juta penjualan (sekitar 82%), tetapi margin perusahaannya negatif (−1,49%). Laba perusahaan berasal dari Components, Clothing, dan Accessories.
- Data penjualan reseller mencakup Mei 2011 sampai kuartal 2 tahun 2014.

## 2. Kendala pengerjaan
| Kendala | Penanganan |
|---------|------------|
| Schema Workbench tidak bisa di-build dari source karena repository Maven Pentaho (`repo.pentaho.com`) meminta login (HTTP 401) | Memakai paket jadi Schema Workbench 3.14 (`psw-ce-3.14.0.0-12.zip`) dari SourceForge |
| Koneksi tipe `MySQL` gagal dengan `ClassNotFoundException: org.gjt.mm.mysql.Driver` | Workbench 3.14 mencari nama class driver lama. Koneksi diganti ke `Generic database` dengan class `com.mysql.cj.jdbc.Driver` |
| Workbench freeze beberapa menit setelah terkoneksi | Driver membaca tabel dari semua database di server. Ditambahkan parameter `nullCatalogMeansCurrent=true` di URL JDBC |

## 3. Kendala tim
**-**

## 4. Keputusan yang butuh persetujuan sponsor
**-**

## 5. Rencana pekan depan
Hasil pekan depan dibawa ke presentasi pekan 15. Tidak ada Steering Review terpisah.

| Target | Penanggung jawab |
|--------|-----------------|
| Backend di `dashboard/api/` yang mengembalikan JSON. Browser hanya memilih query lewat parameter `q`, dan nilai filter dimasukkan lewat prepared statement (PDO) | ETL/ELT Developer |
| User database baca-saja untuk `db_warehouse` (hanya `GRANT SELECT`), diuji ditolak saat `DELETE`. `config.php` masuk `.gitignore` dan disediakan `config.example.php` | ETL/ELT Developer |
| Dashboard di `dashboard/` sesuai wireframe pekan 10 (`Wireframe 1 Ringkasan Penjualan`, `Wireframe 2 Profitabilitas Reseller`), memakai Chart.js dengan versi dikunci di alamat CDN. Pertanyaan bisnis P1–P5 terjawab, dan setiap visual diberi label nomornya | Dashboard Developer |
| Filter global (minimal tahun) yang mengubah semua visual sekaligus. Bar chart mulai dari nol, dan grafik tren menampilkan semua bulan | Dashboard Developer |
| Bukti angka cocok untuk setiap visual: satu angka dari dashboard, hasil SQL pembanding (`olap/query-pembanding.sql`), dan hasil MDX (`olap/query.mdx`) | OLAP Developer |
| Ambil ulang bukti MDX Query 4 setelah `FORMAT_STRING` ditambahkan pada `Persentase Diskon` | OLAP Developer |
| Keputusan yang membuat angka berbeda (baris key `-1`, definisi "12 bulan terakhir", margin dihitung ulang dari total) ditulis di catatan kaki dashboard dan `docs/kamus-data.md` | Data Modeler |
| Dokumen akhir di `docs/` dirapikan: piagam (dengan nomor P1–P5), kamus data, mapping, desain cube, dan permintaan perubahan CR-01 | Data Modeler, Project Manager |
| `README.md` berisi langkah menjalankan proyek dari nol (database sumber, `ddl.sql`, `dim_tanggal`, workflow n8n, schema Mondrian, dashboard), lalu dibuat tag rilis `v1.0` | Project Manager |
| Latihan demo sekali secara lengkap dengan waktu dicatat: pembuka, star schema, ELT n8n dijalankan langsung beserta rekonsiliasi, cube, dashboard, refleksi, dan perbandingan n8n dengan Pentaho (`docs/perbandingan-n8n-vs-pentaho.md`) | Project Manager, semua anggota |

## 6. Kontribusi anggota
| Nama | Peran | Yang dikerjakan pekan ini | Bukti commit |
|------|-------|---------------------------|--------------|
| Ragil Hidayatulloh | Project Manager | Koordinasi tim, penyiapan Schema Workbench dan koneksi ke `db_warehouse`, menyusun `laporan/pekan-14.md` | `laporan pekan 14` |
| Flaody Nayaka Zedha Priyambudi | Data Modeler | - | - |
| Jonatan Risa Siswanto | ETL/ELT Developer | - | - |
| Raka Hanasta Syahrafi | OLAP Developer | Memasukkan `olap/schema.xml`, `olap/query.mdx`, `olap/query-pembanding.sql`, serta bukti hasil MDX dan SQL | `Memasukkan schema olap dan memasukkan bukti mdx serta pembandingnya` |
| Achmad Naufal Ferdiansyah | Dashboard Developer | - | - |

---

## Lampiran

### Link Repositori
`https://github.com/Naufal3104/dw-kelompok-1`

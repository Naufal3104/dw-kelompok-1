# Instruksi Bukti Angka Cocok

Dokumen ini menjelaskan langkah-langkah untuk memverifikasi bahwa angka dari Dashboard, Analysis, OLAP View, dan SQL langsung adalah konsisten.

---

## 1. Persiapan

Pastikan semua komponen sudah berjalan:
- [ ] Dashboard PHP di `http://localhost:8000`
- [ ] OLAP View Tomcat di `http://localhost:8080/olap-penjualan/`
- [ ] Database `db_warehouse` terisi data

---

## 2. Pilih Metrik untuk Diverifikasi

Ambil minimal 3 metrik kunci:

| Metrik | Sumber |
|--------|--------|
| Total Nilai Penjualan 2013 | Dashboard KPI / Analysis tabel / OLAP waktu / SQL |
| Jumlah Pesanan 2013 | Dashboard KPI / Analysis tabel / OLAP waktu / SQL |
| Margin Perusahaan % 2013 | Analysis tabel / OLAP waktu / SQL |
| Total Nilai Penjualan 2012 | Untuk perbandingan YoY |

---

## 3. Catat Angka dari Setiap Sumber

### A. Dashboard

1. Buka `http://localhost:8000/index.html`
2. Screenshot halaman
3. Catat angka dari KPI card:
   - Total Nilai Penjualan: `$_______`
   - Jumlah Pesanan: `_______`

### B. Analysis

1. Buka `http://localhost:8000/analysis.html`
2. Screenshot bagian "Ringkasan Penjualan per Tahun"
3. Catat dari tabel:
   - 2012: Nilai `_______`, Pesanan `_______`
   - 2013: Nilai `_______`, Pesanan `_______`

### C. OLAP View

1. Buka `http://localhost:8080/olap-penjualan/view.jsp?query=waktu`
2. Screenshot tabel pivot
3. Catat angka per tahun:
   - 2012: Nilai `_______`, Pesanan `_______`
   - 2013: Nilai `_______`, Pesanan `_______`

### D. SQL Langsung

Jalankan query pembanding:

```sql
-- Total per tahun (kecuali baris tanggal -1)
SELECT 
  t.tahun,
  ROUND(SUM(f.nilai_penjualan), 2) as nilai_penjualan,
  COUNT(DISTINCT f.sales_order_id) as jumlah_pesanan
FROM fact_penjualan_reseller f
JOIN dim_tanggal t ON t.tanggal_key = f.tanggal_pesan_key
WHERE f.tanggal_pesan_key <> -1
GROUP BY t.tahun
ORDER BY t.tahun;
```

Catat hasil:
- 2012: Nilai `_______`, Pesanan `_______`
- 2013: Nilai `_______`, Pesanan `_______`

---

## 4. Buat Tabel Perbandingan

Buat file `docs/bukti-angka-cocok.md` dengan format:

```markdown
# Bukti Angka Cocok

## Metodologi
- Dashboard & Analysis: dari `api.php` (MySQL)
- OLAP View: dari Mondrian dengan schema.xml
- SQL langsung: query manual ke `db_warehouse`

## Perbandingan Tahun 2012

| Metrik | Dashboard | Analysis | OLAP View | SQL | Cocok? |
|--------|-----------|----------|-----------|-----|--------|
| Nilai Penjualan | $xx.xxx.xxx | $xx.xxx.xxx | $xx.xxx.xxx | $xx.xxx.xxx | ✅/❌ |
| Jumlah Pesanan | x.xxx | x.xxx | x.xxx | x.xxx | ✅/❌ |

## Perbandingan Tahun 2013

| Metrik | Dashboard | Analysis | OLAP View | SQL | Cocok? |
|--------|-----------|----------|-----------|-----|--------|
| Nilai Penjualan | $xx.xxx.xxx | $xx.xxx.xxx | $xx.xxx.xxx | $xx.xxx.xxx | ✅/❌ |
| Jumlah Pesanan | x.xxx | x.xxx | x.xxx | x.xxx | ✅/❌ |

## Catatan Selisih (jika ada)

- Baris `tanggal_pesan_key = -1` dikecualikan dari Dashboard dan Analysis
- OLAP View mungkin menampilkan "Semua Waktu" yang termasuk baris -1
- Selisih: $xxx.xxx (sesuai nilai baris -1)
```

---

## 5. Screenshot sebagai Bukti Visual

Simpan screenshot di `docs/screenshots/`:

```
docs/
├── bukti-angka-cocok.md
└── screenshots/
    ├── dashboard-kpi.png
    ├── analysis-tabel-tahun.png
    ├── olap-view-waktu.png
    └── sql-query-result.png
```

---

## 6. Validasi

Jika ada selisih:

1. **Periksa filter** - apakah baris -1 dikecualikan di semua sumber?
2. **Periksa schema.xml** - apakah definisi measure sama dengan kolom di database?
3. **Periksa kalkulasi** - apakah calculated member (margin %) rumusnya sama?

---

## 7. Query Tambahan untuk Debug

```sql
-- Cek baris tanggal -1
SELECT 
  COUNT(*) as jumlah_baris,
  SUM(nilai_penjualan) as total_nilai
FROM fact_penjualan_reseller
WHERE tanggal_pesan_key = -1;

-- Cek range tanggal
SELECT 
  MIN(tanggal) as tanggal_awal,
  MAX(tanggal) as tanggal_akhir
FROM dim_tanggal;

-- Cek total per negara
SELECT 
  w.nama_negara,
  SUM(f.nilai_penjualan) as total_nilai
FROM fact_penjualan_reseller f
JOIN dim_wilayah w ON w.wilayah_key = f.wilayah_key
WHERE f.tanggal_pesan_key <> -1
GROUP BY w.nama_negara
ORDER BY total_nilai DESC;
```

---

## Checklist Sebelum Submit

- [ ] Semua screenshot sudah diambil
- [ ] Tabel perbandingan sudah diisi
- [ ] Selisih (jika ada) sudah dijelaskan
- [ ] File `docs/bukti-angka-cocok.md` sudah dibuat

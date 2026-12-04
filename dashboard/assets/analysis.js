// analysis.js — Tampilan statis laman Analysis (Light Mode, tanpa koneksi API/DB)
// Bergantung pada assets/utils.js dan assets/lib/chart.umd.min.js.

(function () {
  'use strict';

  var COLORS = (window.DW && window.DW.COLORS) || [
    '#b45309', '#ca8a04', '#059669', '#dc2626', '#8b5cf6', '#0891b2'
  ];

  // ---------- Helper Format & Utilitas Lokal ----------
  function fmtUSD(n) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    var sign = n < 0 ? '-' : '';
    return sign + '$' + Math.round(Math.abs(n)).toLocaleString('id-ID');
  }

  function fmtBil(n) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    return new Intl.NumberFormat('id-ID').format(Math.round(n));
  }

  function fmtPct(n) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    return new Intl.NumberFormat('id-ID', {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(n);
  }

  function fmtHari(n) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    return Number(n).toFixed(1).replace('.', ',') + ' hari';
  }

  function fmtTgl(iso) {
    if (!iso) return '–';
    var d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function fmtBulan(n) {
    var nama = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return nama[Number(n) - 1] || '–';
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) {
      return o == null ? undefined : o[k];
    }, obj);
  }

  function debounceLocal(fn, delay) {
    var timer;
    return function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, delay);
    };
  }

  // ---------- Data Statis Representatif (Merujuk Temuan Cube & Wireframe) ----------
  var BASE_ANALISIS = {
    ringkasan: {
      nilai: 80487703.34,
      biaya: 80010803.34,
      laba_perusahaan: 476900.00,
      margin_perusahaan: 0.005925,
      laba_reseller: 56980000.00,
      margin_reseller: 0.4145,
      unit: 214516,
      pesanan: 3806,
      reseller_aktif: 635,
      nilai_per_pesanan: 21147.58,
      awal: '2011-05-31',
      akhir: '2014-05-01',
    },
    per_tahun: [
      { tahun: 2011, bulan_ada: 8, rentang: 'Mei–Des (8 bln)', nilai: 8767619.60, pesanan: 412 },
      { tahun: 2012, bulan_ada: 12, rentang: 'Jan–Des (12 bln)', nilai: 24180000.00, pesanan: 1124 },
      { tahun: 2013, bulan_ada: 12, rentang: 'Jan–Des (12 bln)', nilai: 34420083.74, pesanan: 1628 },
      { tahun: 2014, bulan_ada: 5, rentang: 'Jan–Mei (5 bln)', nilai: 13120000.00, pesanan: 642 },
    ],
    per_bulan: [
      { tahun: 2011, bulan: 5, nilai: 489328, pesanan: 24 },
      { tahun: 2011, bulan: 7, nilai: 1120450, pesanan: 52 },
      { tahun: 2011, bulan: 8, nilai: 1480210, pesanan: 66 },
      { tahun: 2011, bulan: 10, nilai: 1840500, pesanan: 86 },
      { tahun: 2011, bulan: 11, nilai: 1920130, pesanan: 91 },
      { tahun: 2011, bulan: 12, nilai: 1917001, pesanan: 93 },
      { tahun: 2012, bulan: 1, nilai: 1580000, pesanan: 76 },
      { tahun: 2012, bulan: 2, nilai: 1640000, pesanan: 79 },
      { tahun: 2012, bulan: 3, nilai: 1890000, pesanan: 88 },
      { tahun: 2012, bulan: 4, nilai: 1710000, pesanan: 81 },
      { tahun: 2012, bulan: 5, nilai: 2050000, pesanan: 96 },
      { tahun: 2012, bulan: 6, nilai: 2210000, pesanan: 103 },
      { tahun: 2012, bulan: 7, nilai: 1980000, pesanan: 92 },
      { tahun: 2012, bulan: 8, nilai: 2140000, pesanan: 99 },
      { tahun: 2012, bulan: 9, nilai: 2290000, pesanan: 105 },
      { tahun: 2012, bulan: 10, nilai: 2180000, pesanan: 101 },
      { tahun: 2012, bulan: 11, nilai: 2240000, pesanan: 102 },
      { tahun: 2012, bulan: 12, nilai: 2270000, pesanan: 102 },
      { tahun: 2013, bulan: 1, nilai: 2040000, pesanan: 95 },
      { tahun: 2013, bulan: 2, nilai: 2190000, pesanan: 103 },
      { tahun: 2013, bulan: 3, nilai: 2680000, pesanan: 126 },
      { tahun: 2013, bulan: 4, nilai: 2510000, pesanan: 119 },
      { tahun: 2013, bulan: 5, nilai: 2890000, pesanan: 138 },
      { tahun: 2013, bulan: 6, nilai: 3140000, pesanan: 149 },
      { tahun: 2013, bulan: 7, nilai: 3020000, pesanan: 142 },
      { tahun: 2013, bulan: 8, nilai: 3250000, pesanan: 154 },
      { tahun: 2013, bulan: 9, nilai: 3380083, pesanan: 159 },
      { tahun: 2013, bulan: 10, nilai: 3110000, pesanan: 147 },
      { tahun: 2013, bulan: 11, nilai: 3090000, pesanan: 146 },
      { tahun: 2013, bulan: 12, nilai: 3120000, pesanan: 150 },
      { tahun: 2014, bulan: 1, nilai: 2350000, pesanan: 114 },
      { tahun: 2014, bulan: 2, nilai: 2490000, pesanan: 122 },
      { tahun: 2014, bulan: 3, nilai: 2840000, pesanan: 138 },
      { tahun: 2014, bulan: 4, nilai: 2680000, pesanan: 131 },
      { tahun: 2014, bulan: 5, nilai: 2760000, pesanan: 137 },
    ],
    banding: {
      tahun_lalu: 2012,
      tahun: 2013,
      nilai_lalu: 24180000.00,
      nilai: 34420083.74,
      naik: 0.4235,
    },
    ytd: {
      tahun: 2014,
      bulan_akhir: 5,
      nilai: 13120000.00,
      nilai_lalu: 12310000.00,
      naik: 0.0658,
    },
    kategori: [
      { kategori: 'Bikes', nilai: 66333027.79, porsi: 0.8241, unit: 66302, margin: -0.0149 },
      { kategori: 'Components', nilai: 11798080.00, porsi: 0.1466, unit: 49044, margin: 0.0720 },
      { kategori: 'Clothing', nilai: 1785200.00, porsi: 0.0222, unit: 62780, margin: 0.1140 },
      { kategori: 'Accessories', nilai: 571395.55, porsi: 0.0071, unit: 36390, margin: 0.1980 },
    ],
    subkategori: [
      { kategori: 'Bikes', subkategori: 'Road Bikes', nilai: 29294870.00, porsi: 0.3640, unit: 30120, margin: -0.0185 },
      { kategori: 'Bikes', subkategori: 'Mountain Bikes', nilai: 26474920.00, porsi: 0.3289, unit: 24980, margin: -0.0095 },
      { kategori: 'Bikes', subkategori: 'Touring Bikes', nilai: 10563237.79, porsi: 0.1312, unit: 11202, margin: -0.0182 },
      { kategori: 'Components', subkategori: 'Mountain Frames', nilai: 4728100.00, porsi: 0.0587, unit: 10420, margin: 0.0680 },
      { kategori: 'Components', subkategori: 'Road Frames', nilai: 3842600.00, porsi: 0.0477, unit: 11280, margin: 0.0710 },
      { kategori: 'Components', subkategori: 'Touring Frames', nilai: 1648200.00, porsi: 0.0205, unit: 4120, margin: 0.0785 },
      { kategori: 'Components', subkategori: 'Wheels', nilai: 1059180.00, porsi: 0.0132, unit: 8820, margin: 0.0840 },
      { kategori: 'Clothing', subkategori: 'Jerseys', nilai: 718400.00, porsi: 0.0089, unit: 22410, margin: 0.1050 },
      { kategori: 'Clothing', subkategori: 'Shorts', nilai: 421500.00, porsi: 0.0052, unit: 12180, margin: 0.1290 },
      { kategori: 'Accessories', subkategori: 'Helmets', nilai: 258900.00, porsi: 0.0032, unit: 13840, margin: 0.2140 },
      { kategori: 'Accessories', subkategori: 'Tires and Tubes', nilai: 162495.55, porsi: 0.0020, unit: 11420, margin: 0.1890 },
      { kategori: 'Accessories', subkategori: 'Bike Racks', nilai: 150000.00, porsi: 0.0019, unit: 11130, margin: 0.1780 },
    ],
    reseller: [
      { nama: 'Brakes and Gears', tipe: 'Warehouse', nilai: 877107.19, unit: 1420, margin_reseller: 0.418 },
      { nama: 'Tread Industries', tipe: 'Warehouse', nilai: 851673.40, unit: 1388, margin_reseller: 0.415 },
      { nama: 'Excellent Riding Supplies', tipe: 'Value Added Reseller', nilai: 842912.60, unit: 1294, margin_reseller: 0.412 },
      { nama: 'Vigorous Exercise Company', tipe: 'Warehouse', nilai: 829410.15, unit: 1245, margin_reseller: 0.421 },
      { nama: 'Thorough Parts and Repair Services', tipe: 'Specialty Bike Shop', nilai: 798120.50, unit: 1180, margin_reseller: 0.409 },
      { nama: 'Closest Bicycle Store', tipe: 'Value Added Reseller', nilai: 764890.00, unit: 1134, margin_reseller: 0.416 },
      { nama: 'Retail Mall', tipe: 'Warehouse', nilai: 742310.80, unit: 1098, margin_reseller: 0.414 },
      { nama: 'Outdoor Equipment Store', tipe: 'Specialty Bike Shop', nilai: 719540.25, unit: 1042, margin_reseller: 0.411 },
    ],
    sales_person: [
      { nama: 'Linda Mitchell', wilayah: 'Southwest', nilai: 5240890.00, pesanan: 184 },
      { nama: 'Jae Pak', wilayah: 'United Kingdom', nilai: 4120450.00, pesanan: 148 },
      { nama: 'Michael Blythe', wilayah: 'Northeast', nilai: 3980120.00, pesanan: 141 },
      { nama: 'Jillian Carson', wilayah: 'Central', nilai: 3640780.00, pesanan: 132 },
      { nama: 'Garrett Vargas', wilayah: 'Canada', nilai: 3420510.00, pesanan: 126 },
      { nama: 'Ranjit Varkey Chudukatil', wilayah: 'France', nilai: 2890340.00, pesanan: 105 },
      { nama: 'Rachel Valdez', wilayah: 'Germany', nilai: 1940220.00, pesanan: 79 },
      { nama: 'Lynn Tsoflias', wilayah: 'Australia', nilai: 1594300.00, pesanan: 68 },
    ],
    wilayah: [
      { kode_negara: 'US', nama_negara: 'United States', grup: 'North America', nilai: 53607801.20, porsi: 0.6660, pesanan: 2420, reseller: 398 },
      { kode_negara: 'CA', nama_negara: 'Canada', grup: 'North America', nilai: 14377925.60, porsi: 0.1786, pesanan: 684, reseller: 112 },
      { kode_negara: 'FR', nama_negara: 'France', grup: 'Europe', nilai: 4607537.94, porsi: 0.0572, pesanan: 242, reseller: 41 },
      { kode_negara: 'GB', nama_negara: 'United Kingdom', grup: 'Europe', nilai: 4279008.80, porsi: 0.0532, pesanan: 224, reseller: 38 },
      { kode_negara: 'DE', nama_negara: 'Germany', grup: 'Europe', nilai: 2021029.80, porsi: 0.0251, pesanan: 134, reseller: 25 },
      { kode_negara: 'AU', nama_negara: 'Australia', grup: 'Pacific', nilai: 1594400.00, porsi: 0.0198, pesanan: 102, reseller: 21 },
    ],
    promosi: [
      { jenis: 'No Discount', baris: 57637, nilai: 75980420.00, diskon: 0.00, diskon_persen: 0.00 },
      { jenis: 'Volume Discount 11 to 14', baris: 2418, nilai: 2890450.00, diskon: 144522.50, diskon_persen: 0.0476 },
      { jenis: 'Volume Discount 15 to 24', baris: 542, nilai: 1140210.00, diskon: 114021.00, diskon_persen: 0.0909 },
      { jenis: 'Mountain-100 Clearance Sale', baris: 184, nilai: 298420.00, diskon: 104447.00, diskon_persen: 0.2593 },
      { jenis: 'Touring-3000 Promotion', baris: 96, nilai: 124120.00, diskon: 31030.00, diskon_persen: 0.2000 },
      { jenis: 'Seasonal Discount', baris: 42, nilai: 54083.34, diskon: 8112.50, diskon_persen: 0.1304 },
    ],
    kirim: [
      { metode: 'OVERNIGHT J-FAST', pesanan: 412, rata_lama: 2.1 },
      { metode: 'ZY Express', pesanan: 910, rata_lama: 5.4 },
      { metode: 'CARGO TRANSPORT 5', pesanan: 2484, rata_lama: 7.2 },
    ],
    kualitas: {
      tgl_baris: 0,
      tgl_nilai: 0,
      produk_baris: 64,
      produk_nilai: 48210.50,
      wilayah_baris: 0,
      wilayah_nilai: 0,
      produk_berversi: 189,
    },
    mulai_aks: '2012-05-30',
  };

  var MOCK_PESANAN = [
    { nomor: 'SO71952', tanggal: '2014-05-01', tahun: 2014, negara: 'US', kategori: 'Bikes', baris: 18, unit: 46, nilai: 62480.40 },
    { nomor: 'SO71946', tanggal: '2014-05-01', tahun: 2014, negara: 'CA', kategori: 'Components', baris: 12, unit: 34, nilai: 19420.15 },
    { nomor: 'SO71938', tanggal: '2014-04-28', tahun: 2014, negara: 'FR', kategori: 'Bikes', baris: 9, unit: 21, nilai: 31840.90 },
    { nomor: 'SO71915', tanggal: '2014-04-19', tahun: 2014, negara: 'GB', kategori: 'Clothing', baris: 14, unit: 68, nilai: 4280.50 },
    { nomor: 'SO71890', tanggal: '2014-03-31', tahun: 2014, negara: 'US', kategori: 'Bikes', baris: 24, unit: 72, nilai: 98412.00 },
    { nomor: 'SO71845', tanggal: '2014-03-14', tahun: 2014, negara: 'DE', kategori: 'Accessories', baris: 11, unit: 55, nilai: 1845.20 },
    { nomor: 'SO71812', tanggal: '2014-02-22', tahun: 2014, negara: 'AU', kategori: 'Bikes', baris: 15, unit: 28, nilai: 44120.75 },
    { nomor: 'SO71784', tanggal: '2014-01-29', tahun: 2014, negara: 'US', kategori: 'Components', baris: 19, unit: 41, nilai: 27650.00 },
    { nomor: 'SO69512', tanggal: '2013-12-18', tahun: 2013, negara: 'US', kategori: 'Bikes', baris: 26, unit: 84, nilai: 112450.80 },
    { nomor: 'SO67231', tanggal: '2013-10-31', tahun: 2013, negara: 'CA', kategori: 'Bikes', baris: 21, unit: 59, nilai: 78920.40 },
    { nomor: 'SO65120', tanggal: '2013-09-12', tahun: 2013, negara: 'FR', kategori: 'Components', baris: 16, unit: 37, nilai: 22190.00 },
    { nomor: 'SO63410', tanggal: '2013-07-31', tahun: 2013, negara: 'GB', kategori: 'Bikes', baris: 17, unit: 42, nilai: 58340.25 },
    { nomor: 'SO61204', tanggal: '2013-06-29', tahun: 2013, negara: 'US', kategori: 'Clothing', baris: 22, unit: 110, nilai: 7420.60 },
    { nomor: 'SO59011', tanggal: '2013-05-15', tahun: 2013, negara: 'DE', kategori: 'Bikes', baris: 13, unit: 29, nilai: 41205.00 },
    { nomor: 'SO57402', tanggal: '2013-03-30', tahun: 2013, negara: 'AU', kategori: 'Accessories', baris: 8, unit: 48, nilai: 1490.80 },
    { nomor: 'SO55188', tanggal: '2013-01-28', tahun: 2013, negara: 'US', kategori: 'Bikes', baris: 20, unit: 51, nilai: 69120.30 },
    { nomor: 'SO51120', tanggal: '2012-11-30', tahun: 2012, negara: 'CA', kategori: 'Bikes', baris: 19, unit: 49, nilai: 65840.00 },
    { nomor: 'SO49821', tanggal: '2012-09-29', tahun: 2012, negara: 'US', kategori: 'Components', baris: 15, unit: 38, nilai: 24180.50 },
    { nomor: 'SO48312', tanggal: '2012-07-31', tahun: 2012, negara: 'FR', kategori: 'Clothing', baris: 10, unit: 52, nilai: 3640.00 },
    { nomor: 'SO47015', tanggal: '2012-05-30', tahun: 2012, negara: 'US', kategori: 'Accessories', baris: 9, unit: 40, nilai: 1310.45 },
    { nomor: 'SO46109', tanggal: '2012-03-29', tahun: 2012, negara: 'GB', kategori: 'Bikes', baris: 14, unit: 31, nilai: 47290.10 },
    { nomor: 'SO45201', tanggal: '2011-12-01', tahun: 2011, negara: 'US', kategori: 'Bikes', baris: 16, unit: 44, nilai: 59840.25 },
    { nomor: 'SO44510', tanggal: '2011-10-01', tahun: 2011, negara: 'CA', kategori: 'Components', baris: 11, unit: 27, nilai: 16940.00 },
    { nomor: 'SO43659', tanggal: '2011-05-31', tahun: 2011, negara: 'US', kategori: 'Bikes', baris: 12, unit: 26, nilai: 20565.62 },
  ];

  var simulasiTurun = new URLSearchParams(window.location.search).get('simulasi') === 'turun';
  var currentPage = 1;
  var PAGE_SIZE = 10;

  document.addEventListener('DOMContentLoaded', function () {
    if (window.DW && typeof window.DW.initTheme === 'function') {
      window.DW.initTheme();
    }
    if (window.DW && typeof window.DW.setupNavigation === 'function') {
      window.DW.setupNavigation();
    }
    // Pastikan tombol navbar Analysis aktif tanpa menaruh data-page pada <body>
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-page') === 'analysis');
    });

    var tglEl = document.getElementById('tanggal-narasi');
    if (tglEl) {
      tglEl.textContent = new Date().toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    }

    var simBtn = document.getElementById('btn-simulasi');
    if (simBtn) {
      updateSimulasiButton(simBtn);
      simBtn.addEventListener('click', function () {
        simulasiTurun = !simulasiTurun;
        updateSimulasiButton(simBtn);
        renderNarrativeAndChecks();
      });
    }

    renderAll();
    setupTableSorting();
    setupJelajah();
    setupTOC();
  });

  function updateSimulasiButton(btn) {
    btn.textContent = simulasiTurun ? 'Reset ke Data Normal' : 'Simulasi Narasi Basi';
  }

  function buildModel() {
    var A = JSON.parse(JSON.stringify(BASE_ANALISIS));
    if (simulasiTurun) {
      A.banding.naik = -0.142;
      A.ytd.naik = -0.084;
    }
    var kat = {};
    A.kategori.forEach(function (k) { kat[k.kategori] = k; });

    var top3 = A.wilayah.slice(0, 3).reduce(function (s, w) { return s + w.porsi; }, 0);
    var kirimTercepat = A.kirim.slice().sort(function (a, b) { return a.rata_lama - b.rata_lama; })[0];
    var kirimUtama = A.kirim.slice().sort(function (a, b) { return b.pesanan - a.pesanan; })[0];
    var diskonTotal = A.promosi.reduce(function (s, p) { return s + p.diskon; }, 0);

    return Object.assign({}, A, {
      kat: kat,
      d: {
        negara_top3: top3,
        mulai_aks: A.mulai_aks,
        kirim_tercepat: kirimTercepat,
        kirim_utama: kirimUtama,
        diskon_vs_laba_perusahaan: diskonTotal / A.ringkasan.laba_perusahaan,
      },
    });
  }

  function renderAll() {
    var M = buildModel();
    renderNarrativeAndChecks(M);
    renderCharts(M);
    renderTables(M);
    renderDataQuality(M);
    renderRekomendasi(M);
  }

  function renderNarrativeAndChecks(existingModel) {
    var M = existingModel || buildModel();
    fillNarasi(M);
    checkExpectations(M);
  }

  function formatValue(val, fmt) {
    if (fmt === 'usd') return fmtUSD(val);
    if (fmt === 'pct') return fmtPct(val);
    if (fmt === 'bil') return fmtBil(val);
    if (fmt === 'th') return val != null ? String(val) : '–';
    if (fmt === 'bln') return val != null ? fmtBulan(val) : '–';
    if (fmt === 'tgl') return fmtTgl(val);
    if (fmt === 'hari') return fmtHari(val);
    return val != null ? String(val) : '–';
  }

  function fillNarasi(M) {
    document.querySelectorAll('[data-v]').forEach(function (el) {
      var path = el.getAttribute('data-v');
      var fmt = el.getAttribute('data-f');
      var val = getPath(M, path);
      el.textContent = formatValue(val, fmt);
      el.title = 'Path cube/data: ' + path;
    });
  }

  function checkExpectations(M) {
    var basiSections = [];
    var basiCount = 0;

    document.querySelectorAll('[data-expect]').forEach(function (el) {
      var val = getPath(M, el.getAttribute('data-v'));
      var exp = el.getAttribute('data-expect');
      var ok = val !== undefined && val !== null;

      if (ok && exp) {
        if (exp === 'naik') {
          ok = val > 0;
        } else if (exp === 'turun') {
          ok = val < 0;
        } else if (exp.length > 1) {
          var rhsRaw = exp.slice(1);
          var cmp = isNaN(Number(rhsRaw)) ? getPath(M, rhsRaw) : Number(rhsRaw);
          ok = exp[0] === '>' ? val > cmp : val < cmp;
        }
      }

      el.classList.toggle('basi', !ok);
      if (!ok) {
        basiCount++;
        var sec = el.closest('section');
        var heading = sec ? sec.querySelector('h2') : null;
        basiSections.push(heading ? heading.textContent.trim() : 'Ringkasan');
      }
    });

    var banner = document.getElementById('banner-warning');
    var bannerText = document.getElementById('banner-text');
    if (banner && bannerText) {
      if (basiCount > 0) {
        var unik = Array.from(new Set(basiSections));
        banner.classList.add('on');
        bannerText.textContent = basiCount + ' klaim angka di narasi tidak lagi mendukung kalimatnya (bagian: ' + unik.join(', ') + '). Periksa angka bertanda merah.';
      } else {
        banner.classList.remove('on');
        bannerText.textContent = '';
      }
    }
  }

  // ---------- Render 4 Chart.js ----------
  function renderCharts(M) {
    renderChartBulan(M);
    renderChartMargin(M);
    renderChartNegara(M);
    renderChartKirim(M);
  }

  function renderChartBulan(M) {
    var ctx = document.getElementById('chart-bulan');
    if (!ctx || !window.DW || !window.DW.createChart) return;

    var labels = M.per_bulan.map(function (b) {
      return b.tahun + '-' + String(b.bulan).padStart(2, '0');
    });

    window.DW.createChart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            type: 'bar',
            label: 'Nilai Penjualan ($)',
            data: M.per_bulan.map(function (b) { return b.nilai; }),
            backgroundColor: COLORS[0],
            borderRadius: 4,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Jumlah Pesanan',
            data: M.per_bulan.map(function (b) { return b.pesanan; }),
            borderColor: COLORS[1],
            backgroundColor: COLORS[1],
            borderWidth: 2,
            pointRadius: 2,
            tension: 0.25,
            yAxisID: 'y2',
          },
        ],
      },
      options: {
        scales: {
          x: {
            grid: { display: false, drawBorder: false },
            ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#64748b', maxRotation: 45, autoSkip: true },
          },
          y: {
            beginAtZero: true,
            position: 'left',
            grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
            title: { display: true, text: 'Nilai ($)', color: '#64748b', font: { size: 11 } },
            ticks: {
              font: { size: 10, family: '"JetBrains Mono"' },
              color: '#64748b',
              callback: function (v) { return '$' + (v / 1000000).toFixed(1) + 'M'; },
            },
          },
          y2: {
            beginAtZero: true,
            position: 'right',
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Pesanan', color: '#64748b', font: { size: 11 } },
            ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#64748b' },
          },
        },
      },
    });
  }

  function renderChartMargin(M) {
    var ctx = document.getElementById('chart-margin');
    if (!ctx || !window.DW || !window.DW.createChart) return;

    window.DW.createChart(ctx, {
      type: 'bar',
      data: {
        labels: M.kategori.map(function (k) { return k.kategori; }),
        datasets: [{
          label: 'Margin Perusahaan (%)',
          data: M.kategori.map(function (k) { return Number((k.margin * 100).toFixed(2)); }),
          backgroundColor: M.kategori.map(function (k) { return k.margin >= 0 ? COLORS[2] : COLORS[3]; }),
          borderRadius: 6,
        }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) { return 'Margin: ' + c.parsed.y + '%'; },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false, drawBorder: false },
            ticks: { font: { size: 11, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#334155' },
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
            ticks: {
              font: { size: 11, family: '"JetBrains Mono"' },
              color: '#64748b',
              callback: function (v) { return v + '%'; },
            },
          },
        },
      },
    });
  }

  function renderChartNegara(M) {
    var ctx = document.getElementById('chart-negara-analisis');
    if (!ctx || !window.DW || !window.DW.createChart) return;

    window.DW.createChart(ctx, {
      type: 'bar',
      data: {
        labels: M.wilayah.map(function (w) { return w.nama_negara; }),
        datasets: [{
          label: 'Nilai Penjualan ($)',
          data: M.wilayah.map(function (w) { return w.nilai; }),
          backgroundColor: COLORS[0],
          borderRadius: 6,
        }],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) { return fmtUSD(c.parsed.x); },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
            ticks: {
              font: { size: 10, family: '"JetBrains Mono"' },
              color: '#64748b',
              callback: function (v) { return '$' + (v / 1000000).toFixed(0) + 'M'; },
            },
          },
          y: {
            grid: { display: false, drawBorder: false },
            ticks: { font: { size: 11, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#334155' },
          },
        },
      },
    });
  }

  function renderChartKirim(M) {
    var ctx = document.getElementById('chart-kirim');
    if (!ctx || !window.DW || !window.DW.createChart) return;

    window.DW.createChart(ctx, {
      type: 'bar',
      data: {
        labels: M.kirim.map(function (k) { return k.metode; }),
        datasets: [{
          label: 'Rata-rata Lama Kirim (Hari)',
          data: M.kirim.map(function (k) { return k.rata_lama; }),
          backgroundColor: COLORS[2],
          borderRadius: 6,
        }],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) { return fmtHari(c.parsed.x); },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
            title: { display: true, text: 'Hari', color: '#64748b', font: { size: 11 } },
            ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#64748b' },
          },
          y: {
            grid: { display: false, drawBorder: false },
            ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#334155' },
          },
        },
      },
    });
  }

  // ---------- Render Tabel ----------
  function renderTables(M) {
    var tbBulan = document.querySelector('#tabel-bulan tbody');
    if (tbBulan) {
      tbBulan.innerHTML = M.per_tahun.map(function (r) {
        var avg = r.pesanan ? r.nilai / r.pesanan : 0;
        return '<tr>' +
          '<td class="font-mono font-bold" data-val="' + r.tahun + '">' + r.tahun + '</td>' +
          '<td class="text-right font-mono" data-val="' + r.bulan_ada + '">' + escapeHtml(r.rentang) + '</td>' +
          '<td class="text-right font-mono" data-val="' + r.nilai + '">' + fmtUSD(r.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + r.pesanan + '">' + fmtBil(r.pesanan) + '</td>' +
          '<td class="text-right font-mono" data-val="' + avg + '">' + fmtUSD(avg) + '</td>' +
        '</tr>';
      }).join('');
    }

    var tbSub = document.querySelector('#tabel-subkategori tbody');
    if (tbSub) {
      tbSub.innerHTML = M.subkategori.map(function (s) {
        var cls = s.margin >= 0 ? 'text-emerald' : 'text-rose';
        return '<tr>' +
          '<td class="font-medium">' + escapeHtml(s.kategori) + '</td>' +
          '<td>' + escapeHtml(s.subkategori) + '</td>' +
          '<td class="text-right font-mono" data-val="' + s.nilai + '">' + fmtUSD(s.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + s.porsi + '">' + fmtPct(s.porsi) + '</td>' +
          '<td class="text-right font-mono" data-val="' + s.unit + '">' + fmtBil(s.unit) + '</td>' +
          '<td class="text-right font-mono font-semibold ' + cls + '" data-val="' + s.margin + '">' + fmtPct(s.margin) + '</td>' +
        '</tr>';
      }).join('');
    }

    var tbReseller = document.querySelector('#tabel-reseller tbody');
    if (tbReseller) {
      tbReseller.innerHTML = M.reseller.map(function (r) {
        return '<tr>' +
          '<td class="font-medium">' + escapeHtml(r.nama) + '</td>' +
          '<td><span class="badge copper">' + escapeHtml(r.tipe) + '</span></td>' +
          '<td class="text-right font-mono" data-val="' + r.nilai + '">' + fmtUSD(r.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + r.unit + '">' + fmtBil(r.unit) + '</td>' +
          '<td class="text-right font-mono text-copper-600 font-semibold" data-val="' + r.margin_reseller + '">' + fmtPct(r.margin_reseller) + '</td>' +
        '</tr>';
      }).join('');
    }

    var tbSales = document.querySelector('#tabel-sales tbody');
    if (tbSales) {
      tbSales.innerHTML = M.sales_person.map(function (sp) {
        return '<tr>' +
          '<td class="font-medium">' + escapeHtml(sp.nama) + '</td>' +
          '<td>' + escapeHtml(sp.wilayah) + '</td>' +
          '<td class="text-right font-mono" data-val="' + sp.nilai + '">' + fmtUSD(sp.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + sp.pesanan + '">' + fmtBil(sp.pesanan) + '</td>' +
        '</tr>';
      }).join('');
    }

    var tbWilayah = document.querySelector('#tabel-wilayah tbody');
    if (tbWilayah) {
      tbWilayah.innerHTML = M.wilayah.map(function (w) {
        return '<tr>' +
          '<td class="font-medium">' + escapeHtml(w.nama_negara) + ' <span class="font-mono text-xs text-slate-400">(' + escapeHtml(w.kode_negara) + ')</span></td>' +
          '<td>' + escapeHtml(w.grup) + '</td>' +
          '<td class="text-right font-mono" data-val="' + w.nilai + '">' + fmtUSD(w.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + w.porsi + '">' + fmtPct(w.porsi) + '</td>' +
          '<td class="text-right font-mono" data-val="' + w.pesanan + '">' + fmtBil(w.pesanan) + '</td>' +
          '<td class="text-right font-mono" data-val="' + w.reseller + '">' + fmtBil(w.reseller) + '</td>' +
        '</tr>';
      }).join('');
    }

    var tbPromo = document.querySelector('#tabel-promo tbody');
    if (tbPromo) {
      tbPromo.innerHTML = M.promosi.map(function (p) {
        return '<tr>' +
          '<td class="font-medium">' + escapeHtml(p.jenis) + '</td>' +
          '<td class="text-right font-mono" data-val="' + p.baris + '">' + fmtBil(p.baris) + '</td>' +
          '<td class="text-right font-mono" data-val="' + p.nilai + '">' + fmtUSD(p.nilai) + '</td>' +
          '<td class="text-right font-mono" data-val="' + p.diskon + '">' + fmtUSD(p.diskon) + '</td>' +
          '<td class="text-right font-mono" data-val="' + p.diskon_persen + '">' + fmtPct(p.diskon_persen) + '</td>' +
        '</tr>';
      }).join('');
    }
  }

  // ---------- Catatan Data & Rekomendasi ----------
  function renderDataQuality(M) {
    var container = document.getElementById('data-quality-list');
    if (!container) return;

    var k = M.kualitas;
    var items = [
      {
        kind: 'warn',
        icon: '!',
        title: 'Baris Tanggal Tidak Diketahui (key = -1)',
        desc: 'Tercatat ' + fmtBil(k.tgl_baris) + ' baris tanpa tanggal pesan (' + fmtUSD(k.tgl_nilai) + '). Laman Dashboard & Analysis mengecualikan key -1, sedangkan OLAP View akan menampilkan baris -1 jika ada sebagai tahun 1900.',
      },
      {
        kind: 'warn',
        icon: '!',
        title: 'Fallback Riwayat Biaya & Harga Produk (SCD Tipe 2)',
        desc: fmtBil(k.produk_baris) + ' baris detail transaksi (' + fmtUSD(k.produk_nilai) + ') memakai harga/biaya master produk sebagai fallback karena transaksi terjadi sebelum tanggal mulai riwayat historis.',
      },
      {
        kind: 'warn',
        icon: '!',
        title: 'Reseller & Wilayah Tidak Diketahui (key = -1)',
        desc: fmtBil(k.wilayah_baris) + ' baris penjualan reseller tidak memiliki pemetaan wilayah. Setiap dimensi di DW menyediakan baris surrogate -1 agar tidak ada baris fakta yang hilang akibat FK NULL.',
      },
      {
        kind: 'info',
        icon: 'i',
        title: 'Riwayat Biaya Historis Produk (SCD Tipe 2)',
        desc: fmtBil(k.produk_berversi) + ' produk memiliki lebih dari satu versi biaya/harga standar. Margin dihitung memakai StandardCost dan ListPrice yang berlaku pada saat OrderDate terjadi.',
      },
      {
        kind: 'info',
        icon: 'i',
        title: 'Tahun Parsial (2011 dan 2014)',
        desc: 'Data penjualan reseller dimulai pada Mei 2011 (8 bulan) dan berakhir pada kuartal 2 tahun 2014 (5 bulan). Perbandingan pertumbuhan antar-tahun harus memakai tahun penuh (2012 vs 2013) atau rentang bulan yang setara.',
      },
    ];

    container.innerHTML = items.map(function (it) {
      return '<div class="quality-row ' + it.kind + '">' +
        '<div class="quality-icon">' + it.icon + '</div>' +
        '<div>' +
          '<h3 class="text-sm font-display font-bold text-slate-900">' + escapeHtml(it.title) + '</h3>' +
          '<p class="text-sm text-slate-500 mt-1">' + escapeHtml(it.desc) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderRekomendasi(M) {
    var container = document.getElementById('rekomendasi-list');
    if (!container) return;

    var recs = [
      '<strong>Dorong bundling Accessories &amp; Clothing pada transaksi Bikes:</strong> Margin perusahaan <em>Accessories</em> (<b data-v="kat.Accessories.margin" data-f="pct"></b>) jauh melampaui <em>Bikes</em> (<b data-v="kat.Bikes.margin" data-f="pct"></b>), namun porsinya baru <b data-v="kat.Accessories.porsi" data-f="pct"></b>. Kenaikan porsi aksesoris akan langsung mengangkat laba bersih perusahaan.',
      '<strong>Evaluasi struktur diskon grosir pada kategori Bikes:</strong> Diskon reseller membuat margin perusahaan pada <em>Bikes</em> berada di angka <b data-v="kat.Bikes.margin" data-f="pct"></b> meski menyumbang <b data-v="kat.Bikes.porsi" data-f="pct"></b> omzet. Terapkan syarat minimum kuantitas campuran kategori untuk diskon volume.',
      '<strong>Perluas jaringan mitra reseller di Eropa &amp; Pasifik:</strong> Tiga pasar utama menyumbang <b data-v="d.negara_top3" data-f="pct"></b> penjualan. Penambahan reseller baru di Jerman, Prancis, Inggris, dan Australia dapat mengurangi ketergantungan pada satu kawasan.',
      '<strong>Selalu laporkan pertumbuhan tahun parsial dengan perbandingan sebanding (YTD):</strong> Jangan membandingkan total <b data-v="ytd.tahun" data-f="th"></b> (<b data-v="ytd.bulan_akhir" data-f="bil"></b> bulan) secara mentah dengan tahun penuh sebelumnya agar tren pertumbuhan (<b data-v="ytd.naik" data-f="pct"></b>) tidak salah ditafsirkan sebagai penurunan.',
    ];

    container.innerHTML = recs.map(function (html, idx) {
      return '<li class="rec-item">' +
        '<span class="rec-num">' + (idx + 1) + '</span>' +
        '<div class="text-sm text-slate-900" style="line-height:1.6">' + html + '</div>' +
      '</li>';
    }).join('');

    fillNarasi(M);
  }

  // ---------- Sortable Tables ----------
  function setupTableSorting() {
    var headers = document.querySelectorAll('table th.sortable');
    headers.forEach(function (th) {
      th.addEventListener('click', function () {
        var table = th.closest('table');
        var tbody = table ? table.querySelector('tbody') : null;
        if (!tbody) return;

        var rows = Array.from(tbody.querySelectorAll('tr'));
        var colIndex = Array.from(th.parentNode.children).indexOf(th);
        var isNumeric = th.classList.contains('text-right');
        var current = th.getAttribute('data-sort') || 'none';
        var nextDir = current === 'desc' ? 'asc' : 'desc';

        table.querySelectorAll('th.sortable').forEach(function (h) {
          h.removeAttribute('data-sort');
        });
        th.setAttribute('data-sort', nextDir);

        rows.sort(function (a, b) {
          var cellA = a.children[colIndex];
          var cellB = b.children[colIndex];
          if (isNumeric) {
            var numA = Number(cellA.getAttribute('data-val') || 0);
            var numB = Number(cellB.getAttribute('data-val') || 0);
            return nextDir === 'asc' ? numA - numB : numB - numA;
          }
          var txtA = cellA.textContent.trim();
          var txtB = cellB.textContent.trim();
          return nextDir === 'asc'
            ? txtA.localeCompare(txtB, 'id')
            : txtB.localeCompare(txtA, 'id');
        });

        tbody.innerHTML = '';
        rows.forEach(function (r) { tbody.appendChild(r); });
      });
    });
  }

  // ---------- Penjelajah Pesanan (In-Memory Static Filter & Pagination) ----------
  function setupJelajah() {
    var selTahun = document.getElementById('filter-tahun-jelajah');
    var selKat = document.getElementById('filter-kat-jelajah');
    var selNeg = document.getElementById('filter-neg-jelajah');
    var inpCari = document.getElementById('filter-cari-jelajah');
    var btnPrev = document.getElementById('btn-prev');
    var btnNext = document.getElementById('btn-next');
    var btnReset = document.getElementById('btn-reset-jelajah');

    if (!selTahun || !selKat || !selNeg) return;

    BASE_ANALISIS.per_tahun.forEach(function (t) {
      selTahun.add(new Option(String(t.tahun), String(t.tahun)));
    });
    BASE_ANALISIS.kategori.forEach(function (k) {
      selKat.add(new Option(k.kategori, k.kategori));
    });
    BASE_ANALISIS.wilayah.forEach(function (w) {
      selNeg.add(new Option(w.nama_negara + ' (' + w.kode_negara + ')', w.kode_negara));
    });

    function onFilterChanged() {
      currentPage = 1;
      renderJelajah();
    }

    selTahun.addEventListener('change', onFilterChanged);
    selKat.addEventListener('change', onFilterChanged);
    selNeg.addEventListener('change', onFilterChanged);
    if (inpCari) inpCari.addEventListener('input', debounceLocal(onFilterChanged, 250));

    if (btnPrev) {
      btnPrev.addEventListener('click', function () {
        if (currentPage > 1) {
          currentPage--;
          renderJelajah();
        }
      });
    }
    if (btnNext) {
      btnNext.addEventListener('click', function () {
        currentPage++;
        renderJelajah();
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        selTahun.value = '';
        selKat.value = '';
        selNeg.value = '';
        if (inpCari) inpCari.value = '';
        currentPage = 1;
        renderJelajah();
      });
    }

    renderJelajah();
  }

  function renderJelajah() {
    var selTahun = document.getElementById('filter-tahun-jelajah');
    var selKat = document.getElementById('filter-kat-jelajah');
    var selNeg = document.getElementById('filter-neg-jelajah');
    var inpCari = document.getElementById('filter-cari-jelajah');

    var fTahun = selTahun ? selTahun.value : '';
    var fKat = selKat ? selKat.value : '';
    var fNeg = selNeg ? selNeg.value : '';
    var fCari = inpCari ? inpCari.value.trim().toUpperCase() : '';

    var filtered = MOCK_PESANAN.filter(function (row) {
      if (fTahun && String(row.tahun) !== fTahun) return false;
      if (fKat && row.kategori !== fKat) return false;
      if (fNeg && row.negara !== fNeg) return false;
      if (fCari && row.nomor.toUpperCase().indexOf(fCari) === -1) return false;
      return true;
    });

    var total = filtered.length;
    var maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (currentPage > maxPage) currentPage = maxPage;

    var start = (currentPage - 1) * PAGE_SIZE;
    var slice = filtered.slice(start, start + PAGE_SIZE);

    var tbody = document.querySelector('#tabel-pesanan tbody');
    if (tbody) {
      if (slice.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-slate-500" style="text-align:center;padding:2rem">Tidak ada pesanan sampel yang cocok dengan saringan.</td></tr>';
      } else {
        tbody.innerHTML = slice.map(function (r) {
          return '<tr>' +
            '<td class="font-mono font-bold text-slate-900">' + escapeHtml(r.nomor) + '</td>' +
            '<td class="font-mono">' + fmtTgl(r.tanggal) + '</td>' +
            '<td><span class="badge copper">' + escapeHtml(r.negara) + '</span></td>' +
            '<td>' + escapeHtml(r.kategori) + '</td>' +
            '<td class="text-right font-mono">' + fmtBil(r.baris) + '</td>' +
            '<td class="text-right font-mono">' + fmtBil(r.unit) + '</td>' +
            '<td class="text-right font-mono font-semibold">' + fmtUSD(r.nilai) + '</td>' +
          '</tr>';
        }).join('');
      }
    }

    var info = document.getElementById('jelajah-info');
    var pageInfo = document.getElementById('page-info');
    var btnPrev = document.getElementById('btn-prev');
    var btnNext = document.getElementById('btn-next');

    if (info) info.textContent = fmtBil(total) + ' pesanan sampel cocok dengan saringan (data statis UI).';
    if (pageInfo) pageInfo.textContent = 'Halaman ' + currentPage + ' dari ' + maxPage;
    if (btnPrev) btnPrev.disabled = currentPage <= 1;
    if (btnNext) btnNext.disabled = currentPage >= maxPage;
  }

  // ---------- Sticky Table of Contents ----------
  function setupTOC() {
    var tocLinks = document.querySelectorAll('.toc-link');
    var sections = document.querySelectorAll('section.analysis-section[id]');
    if (!tocLinks.length || !sections.length) return;

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.getAttribute('id');
            tocLinks.forEach(function (link) {
              link.classList.toggle('active', link.getAttribute('href') === '#' + id);
            });
          }
        });
      }, { rootMargin: '-140px 0px -60% 0px', threshold: 0.05 });

      sections.forEach(function (sec) { observer.observe(sec); });
    }

    tocLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var href = link.getAttribute('href');
        var target = href ? document.querySelector(href) : null;
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          tocLinks.forEach(function (l) { l.classList.remove('active'); });
          link.classList.add('active');
        }
      });
    });
  }
})();

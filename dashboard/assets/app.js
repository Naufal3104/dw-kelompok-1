// app.js — Dashboard visualizations & cross-filter (static deterministic data, Light Mode)
document.body.setAttribute('data-page', 'dashboard');

window.DW.initTheme();
window.DW.setupNavigation();

var filterState = {
  tahun: '',
  kuartal: '',
  kategori: '',
  negara: '',
};

// ---------- Data Statis Terstruktur (Merujuk Cube Penjualan Reseller) ----------
var TAHUN_WEIGHTS = {
  '2011': { share: 0.1089, pesanan: 412, reseller: 285, deltaNilai: null, deltaPesanan: null, deltaMargin: null, deltaReseller: null, prevLabel: 'Tidak ada tahun lalu' },
  '2012': { share: 0.3004, pesanan: 1124, reseller: 478, deltaNilai: 175.8, deltaPesanan: 172.8, deltaMargin: 0.4, deltaReseller: 67.7, prevLabel: 'vs 2011' },
  '2013': { share: 0.4276, pesanan: 1628, reseller: 582, deltaNilai: 42.3, deltaPesanan: 44.8, deltaMargin: 0.3, deltaReseller: 21.8, prevLabel: 'vs 2012' },
  '2014': { share: 0.1631, pesanan: 642, reseller: 448, deltaNilai: 6.6, deltaPesanan: 7.4, deltaMargin: 0.2, deltaReseller: 5.1, prevLabel: 'vs Jan–Mei 2013' },
};

var KUARTAL_MONTHS = {
  Q1: [0, 1, 2],
  Q2: [3, 4, 5],
  Q3: [6, 7, 8],
  Q4: [9, 10, 11],
};

var KUARTAL_SHARES = { Q1: 0.23, Q2: 0.26, Q3: 0.27, Q4: 0.24 };

var KATEGORI_BASE = {
  Bikes: { nilai: 66333027.79, share: 0.8241, marginPct: -1.49, monthly: [4.2, 4.5, 5.1, 4.9, 5.6, 6.2, 5.8, 6.1, 6.4, 5.9, 5.7, 5.9] },
  Components: { nilai: 11798080.00, share: 0.1466, marginPct: 7.20, monthly: [0.75, 0.81, 0.92, 0.88, 1.01, 1.12, 1.04, 1.08, 1.15, 1.02, 0.99, 1.03] },
  Clothing: { nilai: 1785200.00, share: 0.0222, marginPct: 11.40, monthly: [0.11, 0.12, 0.14, 0.13, 0.15, 0.17, 0.16, 0.17, 0.18, 0.15, 0.15, 0.16] },
  Accessories: { nilai: 571395.55, share: 0.0071, marginPct: 19.80, monthly: [0.035, 0.038, 0.044, 0.042, 0.048, 0.054, 0.050, 0.052, 0.056, 0.050, 0.049, 0.053] },
};

var NEGARA_DATA = [
  { code: 'US', name: 'United States', nilai: 53607801.20, share: 0.6660 },
  { code: 'CA', name: 'Canada', nilai: 14377925.60, share: 0.1786 },
  { code: 'FR', name: 'France', nilai: 4607537.94, share: 0.0572 },
  { code: 'GB', name: 'United Kingdom', nilai: 4279008.80, share: 0.0532 },
  { code: 'DE', name: 'Germany', nilai: 2021029.80, share: 0.0251 },
  { code: 'AU', name: 'Australia', nilai: 1594400.00, share: 0.0198 },
];

var PRODUK_CATALOG = [
  { nama: 'Mountain-200 Black, 38', kat: 'Bikes', nilai: 3124673 },
  { nama: 'Mountain-200 Black, 42', kat: 'Bikes', nilai: 2882332 },
  { nama: 'Mountain-200 Silver, 38', kat: 'Bikes', nilai: 2656423 },
  { nama: 'Road-250 Red, 52', kat: 'Bikes', nilai: 2387456 },
  { nama: 'Touring-1000 Blue, 46', kat: 'Bikes', nilai: 2176321 },
  { nama: 'Mountain-300 Silver, 44', kat: 'Bikes', nilai: 1965432 },
  { nama: 'Road-150 Red, 62', kat: 'Bikes', nilai: 1754321 },
  { nama: 'Road-350-W Yellow, 48', kat: 'Bikes', nilai: 1612400 },
  { nama: 'Touring-1000 Yellow, 50', kat: 'Bikes', nilai: 1528900 },
  { nama: 'Mountain-200 Black, 46', kat: 'Bikes', nilai: 1489200 },
  { nama: 'HL Road Frame - Black, 58', kat: 'Components', nilai: 1243210 },
  { nama: 'HL Road Frame - Red, 52', kat: 'Components', nilai: 1132109 },
  { nama: 'HL Mountain Frame - Silver, 42', kat: 'Components', nilai: 984500 },
  { nama: 'HL Road Frame - Black, 54', kat: 'Components', nilai: 921098 },
  { nama: 'LL Road Frame - Red, 60', kat: 'Components', nilai: 812400 },
  { nama: 'Long-Sleeve Logo Jersey, L', kat: 'Clothing', nilai: 342100 },
  { nama: 'Classic Vest, M', kat: 'Clothing', nilai: 298400 },
  { nama: 'Men\'s Bib-Shorts, M', kat: 'Clothing', nilai: 264800 },
  { nama: 'Sport-100 Helmet, Black', kat: 'Accessories', nilai: 184200 },
  { nama: 'Hitch Rack - 4-Bike', kat: 'Accessories', nilai: 149500 },
];

var RESELLER_BASE = [
  { nama: 'Brakes and Gears', negara: 'US', nilai: 877107.19, unit: 1420, laba: 366630.80, margin: 41.8 },
  { nama: 'Tread Industries', negara: 'US', nilai: 851673.40, unit: 1388, laba: 353444.46, margin: 41.5 },
  { nama: 'Excellent Riding Supplies', negara: 'CA', nilai: 842912.60, unit: 1294, laba: 347279.99, margin: 41.2 },
  { nama: 'Vigorous Exercise Company', negara: 'US', nilai: 829410.15, unit: 1245, laba: 349181.67, margin: 42.1 },
  { nama: 'Thorough Parts and Repair', negara: 'GB', nilai: 798120.50, unit: 1180, laba: 326431.28, margin: 40.9 },
  { nama: 'Closest Bicycle Store', negara: 'FR', nilai: 764890.00, unit: 1134, laba: 318194.24, margin: 41.6 },
  { nama: 'Retail Mall', negara: 'DE', nilai: 742310.80, unit: 1098, laba: 307316.67, margin: 41.4 },
  { nama: 'Outdoor Equipment Store', negara: 'AU', nilai: 719540.25, unit: 1042, laba: 295731.04, margin: 41.1 },
];

var BULAN_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ---------- Formatters ----------
function fmtCompactUSD(n) {
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
  if (n >= 1000) return '$' + (n / 1000).toFixed(1) + 'K';
  return '$' + Math.round(n).toLocaleString('id-ID');
}

function fmtBil(n) {
  return new Intl.NumberFormat('id-ID').format(Math.round(n));
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ---------- Init & Event Listeners ----------
document.addEventListener('DOMContentLoaded', function () {
  var selTahun = document.getElementById('filter-tahun');
  var selKuartal = document.getElementById('filter-kuartal');
  var selKat = document.getElementById('filter-kategori');
  var selNeg = document.getElementById('filter-negara');
  var btnReset = document.getElementById('btn-reset-filter');
  var btnExport = document.getElementById('btn-export');

  function syncAndRender() {
    filterState.tahun = selTahun ? selTahun.value : '';
    filterState.kuartal = selKuartal ? selKuartal.value : '';
    filterState.kategori = selKat ? selKat.value : '';
    filterState.negara = selNeg ? selNeg.value : '';
    renderAll();
  }

  if (selTahun) selTahun.addEventListener('change', syncAndRender);
  if (selKuartal) selKuartal.addEventListener('change', syncAndRender);
  if (selKat) selKat.addEventListener('change', syncAndRender);
  if (selNeg) selNeg.addEventListener('change', syncAndRender);

  if (btnReset) {
    btnReset.addEventListener('click', function () {
      if (selTahun) selTahun.value = '';
      if (selKuartal) selKuartal.value = '';
      if (selKat) selKat.value = '';
      if (selNeg) selNeg.value = '';
      filterState = { tahun: '', kuartal: '', kategori: '', negara: '' };
      renderAll();
    });
  }

  if (btnExport) {
    btnExport.addEventListener('click', exportFilteredCSV);
  }

  renderAll();
});

function getScaleFactor(includeNegara) {
  var factor = 1;
  if (filterState.tahun && TAHUN_WEIGHTS[filterState.tahun]) {
    factor *= TAHUN_WEIGHTS[filterState.tahun].share;
  }
  if (filterState.kuartal && KUARTAL_SHARES[filterState.kuartal]) {
    factor *= KUARTAL_SHARES[filterState.kuartal];
  }
  if (filterState.kategori && KATEGORI_BASE[filterState.kategori]) {
    factor *= KATEGORI_BASE[filterState.kategori].share;
  }
  if (includeNegara && filterState.negara) {
    var neg = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    if (neg) factor *= neg.share;
  }
  return factor;
}

function renderAll() {
  updateFilterIndicators();
  renderKPIs();
  renderTren();
  renderTop();
  renderNegara();
  renderKategori();
  renderProfitReseller();
}

function updateFilterIndicators() {
  var banner = document.getElementById('filter-active');
  var textEl = document.getElementById('filter-active-text');
  var parts = [];
  if (filterState.tahun) parts.push('Tahun: ' + filterState.tahun);
  if (filterState.kuartal) parts.push('Kuartal: ' + filterState.kuartal);
  if (filterState.kategori) parts.push('Kategori: ' + filterState.kategori);
  if (filterState.negara) {
    var nObj = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    parts.push('Cross-filter Negara: ' + (nObj ? nObj.name : filterState.negara));
  }

  if (banner && textEl) {
    if (parts.length > 0) {
      textEl.textContent = 'Filter aktif — ' + parts.join(' · ');
      banner.classList.remove('hidden');
    } else {
      textEl.textContent = '';
      banner.classList.add('hidden');
    }
  }

  var fokusLabel = [];
  if (filterState.kuartal) fokusLabel.push(filterState.kuartal);
  if (filterState.negara) {
    var neg = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    fokusLabel.push(neg ? neg.name : filterState.negara);
  }
  var fokusText = fokusLabel.length ? ' · ' + fokusLabel.join(' / ') : '';
  document.querySelectorAll('.fokus').forEach(function (el) {
    el.textContent = fokusText;
  });
}

function renderKPIs() {
  var factor = getScaleFactor(true);
  var nilai = 80487703.34 * factor;
  var pesanan = Math.max(1, Math.round(3806 * factor));

  // Margin perusahaan berubah tergantung kategori yang dipilih
  var marginPct = 0.59;
  if (filterState.kategori && KATEGORI_BASE[filterState.kategori]) {
    marginPct = KATEGORI_BASE[filterState.kategori].marginPct;
  }

  var resellerCount = 635;
  if (filterState.tahun && TAHUN_WEIGHTS[filterState.tahun]) {
    resellerCount = TAHUN_WEIGHTS[filterState.tahun].reseller;
  }
  if (filterState.negara) {
    var neg = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    if (neg) resellerCount = Math.max(5, Math.round(resellerCount * neg.share));
  }
  if (filterState.kuartal) {
    resellerCount = Math.max(3, Math.round(resellerCount * 0.72));
  }

  var elNilai = document.getElementById('kpi-nilai');
  var elPesanan = document.getElementById('kpi-pesanan');
  var elMargin = document.getElementById('kpi-margin');
  var elReseller = document.getElementById('kpi-reseller');

  if (elNilai) elNilai.textContent = fmtCompactUSD(nilai);
  if (elPesanan) elPesanan.textContent = fmtBil(pesanan);
  if (elMargin) elMargin.textContent = marginPct.toFixed(1).replace('.', ',') + '%';
  if (elReseller) elReseller.textContent = fmtBil(resellerCount);

  var tInfo = filterState.tahun ? TAHUN_WEIGHTS[filterState.tahun] : null;
  setKpiDelta('delta-nilai', tInfo ? tInfo.deltaNilai : 42.3, tInfo ? tInfo.prevLabel : '2013 vs 2012', false);
  setKpiDelta('delta-pesanan', tInfo ? tInfo.deltaPesanan : 44.8, tInfo ? tInfo.prevLabel : '2013 vs 2012', false);
  setKpiDelta('delta-margin', tInfo ? tInfo.deltaMargin : (marginPct >= 0 ? 0.3 : -1.5), tInfo ? tInfo.prevLabel : 'margin agregat', true);
  setKpiDelta('delta-reseller', tInfo ? tInfo.deltaReseller : 21.8, tInfo ? tInfo.prevLabel : '2013 vs 2012', false);
}

function setKpiDelta(elId, val, label, isPoint) {
  var el = document.getElementById(elId);
  if (!el) return;
  if (val === null || val === undefined) {
    el.className = 'kpi-delta negative';
    el.innerHTML = '<span class="font-mono">' + escapeHtml(label) + '</span>';
    return;
  }
  var isPos = val >= 0;
  el.className = 'kpi-delta ' + (isPos ? 'positive' : 'negative');
  var prefix = isPos ? '+' : '';
  var unit = isPoint ? ' poin ' : '% ';
  el.innerHTML = '<span class="font-mono">' + prefix + val.toFixed(1).replace('.', ',') + unit + escapeHtml(label) + '</span>';
}

function renderTren() {
  var ctx = document.getElementById('chart-tren');
  if (!ctx) return;

  var monthIndices = filterState.kuartal
    ? KUARTAL_MONTHS[filterState.kuartal]
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // Jika 2014 dipilih, data hanya sampai Mei (index 0..4)
  if (filterState.tahun === '2014') {
    monthIndices = monthIndices.filter(function (idx) { return idx <= 4; });
  } else if (filterState.tahun === '2011') {
    monthIndices = monthIndices.filter(function (idx) { return idx >= 4; });
  }

  var labels = monthIndices.map(function (idx) { return BULAN_NAMES[idx]; });
  var kats = filterState.kategori
    ? [filterState.kategori]
    : ['Bikes', 'Components', 'Clothing', 'Accessories'];

  var yearScale = filterState.tahun ? (TAHUN_WEIGHTS[filterState.tahun].share / 0.4276) : 1;
  var negScale = 1;
  if (filterState.negara) {
    var nObj = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    if (nObj) negScale = nObj.share;
  }

  var allKats = ['Bikes', 'Components', 'Clothing', 'Accessories'];
  var datasets = kats.map(function (k) {
    var colorIdx = allKats.indexOf(k);
    var baseMonthly = KATEGORI_BASE[k].monthly;
    return {
      label: k,
      borderColor: window.DW.COLORS[colorIdx % window.DW.COLORS.length],
      backgroundColor: window.DW.COLORS[colorIdx % window.DW.COLORS.length] + '18',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.3,
      fill: kats.length === 1,
      data: monthIndices.map(function (mIdx) {
        return Math.round(baseMonthly[mIdx] * 1000000 * yearScale * negScale);
      }),
    };
  });

  window.DW.createChart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 20, font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#64748b' },
        },
        tooltip: {
          callbacks: {
            label: function (c) {
              return c.dataset.label + ': $' + Math.round(c.parsed.y).toLocaleString('id-ID');
            },
          },
        },
      },
      scales: {
        x: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#64748b' } },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
          ticks: {
            font: { size: 11, family: '"JetBrains Mono"' },
            color: '#64748b',
            callback: function (v) { return fmtCompactUSD(v); },
          },
        },
      },
    },
  });
}

function renderTop() {
  var ctx = document.getElementById('chart-top');
  if (!ctx) return;

  var scale = 1;
  if (filterState.tahun && TAHUN_WEIGHTS[filterState.tahun]) scale *= TAHUN_WEIGHTS[filterState.tahun].share;
  if (filterState.kuartal && KUARTAL_SHARES[filterState.kuartal]) scale *= KUARTAL_SHARES[filterState.kuartal];
  if (filterState.negara) {
    var nObj = NEGARA_DATA.find(function (n) { return n.code === filterState.negara; });
    if (nObj) scale *= nObj.share;
  }

  var list = PRODUK_CATALOG.filter(function (p) {
    return !filterState.kategori || p.kat === filterState.kategori;
  }).slice(0, 10);

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: list.map(function (p) { return p.nama; }),
      datasets: [{
        label: 'Nilai Penjualan',
        data: list.map(function (p) { return Math.round(p.nilai * scale); }),
        backgroundColor: window.DW.COLORS[0],
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) { return '$' + Math.round(c.parsed.x).toLocaleString('id-ID'); },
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
            callback: function (v) { return fmtCompactUSD(v); },
          },
        },
        y: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#334155' },
        },
      },
    },
  });
}

function renderNegara() {
  var ctx = document.getElementById('chart-negara');
  if (!ctx) return;

  // Chart negara tidak ikut terfilter oleh negara agar semua negara tetap bisa diklik
  var factorNoNegara = getScaleFactor(false);
  var selected = filterState.negara;

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: NEGARA_DATA.map(function (n) { return n.name; }),
      datasets: [{
        label: 'Nilai Penjualan',
        data: NEGARA_DATA.map(function (n) { return Math.round(n.nilai * factorNoNegara); }),
        backgroundColor: NEGARA_DATA.map(function (n) {
          return !selected || n.code === selected ? window.DW.COLORS[0] : 'rgba(180, 83, 9, 0.18)';
        }),
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) { return '$' + Math.round(c.parsed.x).toLocaleString('id-ID') + ' (klik untuk cross-filter)'; },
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
            callback: function (v) { return fmtCompactUSD(v); },
          },
        },
        y: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { size: 11, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#334155' },
        },
      },
      onClick: function (e, elements, chart) {
        if (!elements || !elements.length) return;
        var clickedLabel = chart.data.labels[elements[0].index];
        var found = NEGARA_DATA.find(function (n) { return n.name === clickedLabel; });
        if (!found) return;

        var nextCode = filterState.negara === found.code ? '' : found.code;
        filterState.negara = nextCode;

        var selNeg = document.getElementById('filter-negara');
        if (selNeg) selNeg.value = nextCode;

        renderAll();
      },
      onHover: function (e, elements) {
        if (e && e.native && e.native.target) {
          e.native.target.style.cursor = elements && elements.length ? 'pointer' : 'default';
        }
      },
    },
  });
}

function renderKategori() {
  var ctx = document.getElementById('chart-kategori');
  if (!ctx) return;

  var keys = ['Bikes', 'Components', 'Clothing', 'Accessories'];
  var selectedKat = filterState.kategori;

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: keys,
      datasets: [{
        label: 'Margin Perusahaan %',
        data: keys.map(function (k) { return KATEGORI_BASE[k].marginPct; }),
        backgroundColor: keys.map(function (k) {
          var isNeg = KATEGORI_BASE[k].marginPct < 0;
          var baseColor = isNeg ? '#dc2626' : '#059669';
          if (!selectedKat || selectedKat === k) return baseColor;
          return isNeg ? 'rgba(220, 38, 38, 0.2)' : 'rgba(5, 150, 105, 0.2)';
        }),
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (c) {
              return 'Margin: ' + c.parsed.x.toFixed(2).replace('.', ',') + '%';
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          suggestedMin: -5,
          suggestedMax: 25,
          grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#64748b',
            callback: function (v) { return v + '%'; },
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

function renderProfitReseller() {
  var tbody = document.querySelector('#tabel-profit tbody');
  if (!tbody) return;

  var factorNoNegara = getScaleFactor(false);
  var rows = RESELLER_BASE.filter(function (r) {
    return !filterState.negara || r.negara === filterState.negara;
  }).map(function (r) {
    var katShare = filterState.kategori && KATEGORI_BASE[filterState.kategori]
      ? KATEGORI_BASE[filterState.kategori].share
      : 1;
    var scale = (filterState.tahun ? TAHUN_WEIGHTS[filterState.tahun].share : 1) *
      (filterState.kuartal ? KUARTAL_SHARES[filterState.kuartal] : 1) *
      katShare;
    return {
      nama: r.nama + ' (' + r.negara + ')',
      nilai: r.nilai * scale,
      unit: Math.max(1, Math.round(r.unit * scale)),
      laba: r.laba * scale,
      margin: r.margin,
    };
  });

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-slate-500" style="text-align:center;padding:1.5rem">Tidak ada data reseller untuk filter terpilih.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map(function (r) {
    return '<tr>' +
      '<td class="font-medium font-mono">' + escapeHtml(r.nama) + '</td>' +
      '<td class="text-right font-mono">' + fmtCompactUSD(r.nilai) + '</td>' +
      '<td class="text-right font-mono">' + fmtBil(r.unit) + '</td>' +
      '<td class="text-right font-mono text-copper-600">' + fmtCompactUSD(r.laba) + '</td>' +
      '<td class="text-right font-mono text-copper-600">' + r.margin.toFixed(1).replace('.', ',') + '%</td>' +
    '</tr>';
  }).join('');
}

function exportFilteredCSV() {
  var rows = [['Reseller', 'Nilai Penjualan', 'Jumlah Unit', 'Laba Kotor', 'Margin %']];
  document.querySelectorAll('#tabel-profit tbody tr').forEach(function (tr) {
    var cols = Array.from(tr.querySelectorAll('td')).map(function (td) {
      return '"' + td.textContent.trim().replace(/"/g, '""') + '"';
    });
    if (cols.length === 5) rows.push(cols);
  });
  var csv = rows.map(function (r) { return r.join(','); }).join('\n');
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'ringkasan-reseller.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
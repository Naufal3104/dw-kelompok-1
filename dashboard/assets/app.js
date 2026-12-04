// app.js — Dashboard visualizations & cross-filter (data dari api.php, Light Mode)
document.body.setAttribute('data-page', 'dashboard');

window.DW.initTheme();
window.DW.setupNavigation();

var filterState = {
  tahun: '',
  kuartal: '',
  kategori: '',
  negara: '',
};

var BULAN_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ---------- Formatters ----------

function fmtCompactUSD(n) {
  if (n == null) return '-';
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
  if (n >= 1000) return '$' + (n / 1000).toFixed(1) + 'K';
  return '$' + Math.round(n).toLocaleString('id-ID');
}

function fmtBil(n) {
  if (n == null) return '-';
  return new Intl.NumberFormat('id-ID').format(Math.round(n));
}

function fmtPct(n) {
  if (n == null) return '-';
  return (n * 100).toFixed(1).replace('.', ',') + '%';
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ---------- Ambil opsi filter (tahun) dari API ----------

function muatTahun() {
  return window.DW.api('tahun').then(function (list) {
    var sel = document.getElementById('filter-tahun');
    if (!sel) return;
    // Simpan opsi yang ada, tambahkan dari API yang belum ada
    var ada = {};
    Array.from(sel.options).forEach(function (o) { ada[o.value] = true; });
    (list || []).forEach(function (t) {
      if (!ada[t]) {
        var o = document.createElement('option');
        o.value = t;
        o.textContent = t;
        sel.appendChild(o);
      }
    });
  }).catch(function (err) {
    console.error('Gagal muat tahun:', err);
  });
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

  muatTahun().then(renderAll);
});

function renderAll() {
  updateFilterIndicators();
  var params = {
    tahun: filterState.tahun || null,
    kategori: filterState.kategori || null,
    negara: filterState.negara || null,
    kuartal: filterState.kuartal || null,
  };

  // KPI, tren, produk_top, kategori, negara, reseller — parallel
  Promise.all([
    window.DW.api('kpi', params),
    window.DW.api('tren', params),
    window.DW.api('produk_top', params),
    window.DW.api('kategori', params),
    window.DW.api('negara', { tahun: params.tahun, kategori: params.kategori, kuartal: params.kuartal }),
    window.DW.api('reseller', params),
  ]).then(function (results) {
    var kpi = results[0];
    var tren = results[1];
    var top = results[2];
    var kategori = results[3];
    var negara = results[4];
    var reseller = results[5];

    renderKPIs(kpi);
    renderTren(tren);
    renderTop(top);
    renderNegara(negara);
    renderKategori(kategori);
    renderProfitReseller(reseller);
  }).catch(function (err) {
    console.error('Gagal render dashboard:', err);
    var alertEl = document.getElementById('alert-container');
    if (alertEl) {
      alertEl.innerHTML = '<div class="alert alert-danger" role="alert">Gagal memuat data dari backend: ' + escapeHtml(err.message) + '</div>';
    }
  });
}

function updateFilterIndicators() {
  var banner = document.getElementById('filter-active');
  var textEl = document.getElementById('filter-active-text');
  var parts = [];
  if (filterState.tahun) parts.push('Tahun: ' + filterState.tahun);
  if (filterState.kuartal) parts.push('Kuartal: ' + filterState.kuartal);
  if (filterState.kategori) parts.push('Kategori: ' + filterState.kategori);
  if (filterState.negara) parts.push('Cross-filter Negara: ' + filterState.negara);

  if (banner && textEl) {
    if (parts.length > 0) {
      textEl.textContent = 'Filter aktif — ' + parts.join(' - ');
      banner.classList.remove('hidden');
    } else {
      textEl.textContent = '';
      banner.classList.add('hidden');
    }
  }

  var fokusLabel = [];
  if (filterState.kuartal) fokusLabel.push(filterState.kuartal);
  if (filterState.negara) fokusLabel.push(filterState.negara);
  var fokusText = fokusLabel.length ? ' - ' + fokusLabel.join(' / ') : '';
  document.querySelectorAll('.fokus').forEach(function (el) {
    el.textContent = fokusText;
  });
}

function renderKPIs(kpi) {
  var sekarang = (kpi && kpi.sekarang) || {};
  var tahunLalu = (kpi && kpi.tahun_lalu) || {};

  var elNilai = document.getElementById('kpi-nilai');
  var elPesanan = document.getElementById('kpi-pesanan');
  var elMargin = document.getElementById('kpi-margin');
  var elReseller = document.getElementById('kpi-reseller');

  if (elNilai) elNilai.textContent = fmtCompactUSD(sekarang.nilai_penjualan);
  if (elPesanan) elPesanan.textContent = fmtBil(sekarang.jumlah_pesanan);
  if (elMargin) elMargin.textContent = fmtPct(sekarang.margin_persen);
  if (elReseller) elReseller.textContent = fmtBil(sekarang.reseller_aktif);

  setKpiDelta('delta-nilai', sekarang.nilai_penjualan, tahunLalu.nilai_penjualan, false);
  setKpiDelta('delta-pesanan', sekarang.jumlah_pesanan, tahunLalu.jumlah_pesanan, false);
  setKpiDelta('delta-margin', sekarang.margin_persen, tahunLalu.margin_persen, true);
  setKpiDelta('delta-reseller', sekarang.reseller_aktif, tahunLalu.reseller_aktif, false);
}

function setKpiDelta(elId, kini, lalu, isPoint) {
  var el = document.getElementById(elId);
  if (!el) return;
  if (kini == null || lalu == null || lalu === 0) {
    el.className = 'kpi-delta negative';
    el.innerHTML = '<span class="font-mono">Tidak ada data tahun lalu</span>';
    return;
  }
  var d = isPoint ? (kini - lalu) * 100 : (kini - lalu) / lalu * 100;
  var isPos = d >= 0;
  el.className = 'kpi-delta ' + (isPos ? 'positive' : 'negative');
  var prefix = isPos ? '+' : '';
  var unit = isPoint ? ' poin ' : '% ';
  el.innerHTML = '<span class="font-mono">' + prefix + d.toFixed(1).replace('.', ',') + unit + 'vs tahun lalu</span>';
}

function renderTren(tren) {
  var ctx = document.getElementById('chart-tren');
  if (!ctx) return;

  var monthIndices = filterState.kuartal
    ? (filterState.kuartal === 'Q1' ? [0, 1, 2] : filterState.kuartal === 'Q2' ? [3, 4, 5] : filterState.kuartal === 'Q3' ? [6, 7, 8] : [9, 10, 11])
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // Jika 2014 dipilih, data hanya sampai Mei (index 0..4)
  if (filterState.tahun === '2014') {
    monthIndices = monthIndices.filter(function (idx) { return idx <= 4; });
  } else if (filterState.tahun === '2011') {
    monthIndices = monthIndices.filter(function (idx) { return idx >= 4; });
  }

  var labels = monthIndices.map(function (idx) { return BULAN_NAMES[idx]; });
  var kats = filterState.kategori ? [filterState.kategori] : ['Bikes', 'Components', 'Clothing', 'Accessories'];

  // Kelompokkan data tren per kategori
  var byKat = {};
  (tren || []).forEach(function (r) {
    if (!byKat[r.kategori]) byKat[r.kategori] = {};
    byKat[r.kategori][r.bulan] = r.nilai;
  });

  var allKats = ['Bikes', 'Components', 'Clothing', 'Accessories'];
  var datasets = kats.map(function (k, i) {
    return {
      label: k,
      borderColor: window.DW.COLORS[i % window.DW.COLORS.length],
      backgroundColor: window.DW.COLORS[i % window.DW.COLORS.length] + '18',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.3,
      fill: kats.length === 1,
      data: monthIndices.map(function (mIdx) {
        var v = byKat[k] && byKat[k][mIdx + 1] != null ? byKat[k][mIdx + 1] : 0;
        return v;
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

function renderTop(top) {
  var ctx = document.getElementById('chart-top');
  if (!ctx) return;

  var list = (top || []).slice(0, 10);

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: list.map(function (p) { return p.nama_produk; }),
      datasets: [{
        label: 'Nilai Penjualan',
        data: list.map(function (p) { return p.nilai; }),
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

function renderNegara(negara) {
  var ctx = document.getElementById('chart-negara');
  if (!ctx) return;

  var selected = filterState.negara;
  var data = (negara || []);

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(function (n) { return n.negara; }),
      datasets: [{
        label: 'Nilai Penjualan',
        data: data.map(function (n) { return n.nilai; }),
        backgroundColor: data.map(function (n) {
          return !selected || n.negara === selected ? window.DW.COLORS[0] : 'rgba(180, 83, 9, 0.18)';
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
        var found = data.find(function (n) { return n.negara === clickedLabel; });
        if (!found) return;

        var nextCode = filterState.negara === found.negara ? '' : found.negara;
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

function renderKategori(kategori) {
  var ctx = document.getElementById('chart-kategori');
  if (!ctx) return;

  var data = (kategori || []);

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(function (k) { return k.kategori; }),
      datasets: [{
        label: 'Margin Perusahaan %',
        data: data.map(function (k) { return k.margin_persen != null ? k.margin_persen * 100 : 0; }),
        backgroundColor: data.map(function (k) {
          var m = k.margin_persen;
          var isNeg = m != null && m < 0;
          var baseColor = isNeg ? '#dc2626' : '#059669';
          return baseColor;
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
              return 'Margin: ' + (c.parsed.x).toFixed(2).replace('.', ',') + '%';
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

function renderProfitReseller(reseller) {
  var tbody = document.querySelector('#tabel-profit tbody');
  if (!tbody) return;

  var data = (reseller || []);

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-slate-500" style="text-align:center;padding:1.5rem">Tidak ada data reseller untuk filter terpilih.</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(function (r) {
    return '<tr>' +
      '<td class="font-medium font-mono">' + escapeHtml(r.nama_reseller + ' (' + r.kode_negara + ')') + '</td>' +
      '<td class="text-right font-mono">' + fmtCompactUSD(r.nilai) + '</td>' +
      '<td class="text-right font-mono">' + fmtBil(r.unit) + '</td>' +
      '<td class="text-right font-mono text-copper-600">' + fmtCompactUSD(r.laba_kotor) + '</td>' +
      '<td class="text-right font-mono text-copper-600">' + fmtPct(r.margin_reseller) + '</td>' +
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

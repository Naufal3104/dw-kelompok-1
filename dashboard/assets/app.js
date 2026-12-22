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
  loadPertanyaanBisnis();
});

function renderAll() {
  updateFilterIndicators();
  var params = {
    tahun: filterState.tahun || null,
    kategori: filterState.kategori || null,
    negara: filterState.negara || null,
    kuartal: filterState.kuartal || null,
  };

  // Hanya KPI & Diagram Tambahan yang dipengaruhi Filter Global
  Promise.all([
    window.DW.api('kpi', params),
    window.DW.api('produk_top', params),
    window.DW.api('kategori', params),
    window.DW.api('negara', { tahun: params.tahun, kategori: params.kategori, kuartal: params.kuartal }),
    window.DW.api('reseller', params),
  ]).then(function (results) {
    renderKPIs(results[0]);
    renderTop(results[1]);
    renderKategori(results[2]);
    renderNegara(results[3]);
    renderProfitReseller(results[4]);
  }).catch(function (err) {
    console.error('Gagal render dashboard:', err);
    var alertEl = document.getElementById('alert-container');
    if (alertEl) {
      alertEl.innerHTML = '<div class="alert danger" role="alert">Gagal memuat data dari backend: ' + escapeHtml(err.message) + '</div>';
    }
  });
}

// ---------- 5 Pertanyaan Bisnis (Tetap, tidak terpengaruh Filter Global) ----------
function loadPertanyaanBisnis() {
  Promise.all([
    window.DW.api('p1_kuartal'),
    window.DW.api('p2_reseller_tahun'),
    window.DW.api('p3_sales_12bln'),
    window.DW.api('p4_promosi'),
    window.DW.api('p5_tren_yoy'),
  ]).then(function (results) {
    renderP1Kuartal(results[0]);
    renderP2ResellerTahun(results[1]);
    renderP3Sales(results[2]);
    renderP4Promosi(results[3]);
    renderP5TrenYoY(results[4]);
  }).catch(function (err) {
    console.error('Gagal memuat 5 pertanyaan bisnis:', err);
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

// renderTren dipindahkan ke renderP5TrenYoY (Bagian 5 Pertanyaan Bisnis)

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

// ---------- Render 5 Pertanyaan Bisnis (P1–P5 dari docs/piagam-proyek.md) ----------

function renderP1Kuartal(rows) {
  var ctx = document.getElementById('chart-p1-kuartal');
  if (!ctx) return;

  var list = rows || [];
  var kuartalKeys = [];
  var seenQ = {};
  list.forEach(function (r) {
    var key = r.tahun + ' Q' + r.kuartal;
    if (!seenQ[key]) {
      seenQ[key] = true;
      kuartalKeys.push(key);
    }
  });

  var kats = ['Bikes', 'Components', 'Clothing', 'Accessories'];
  var datasets = kats.map(function (kat, i) {
    return {
      label: kat,
      backgroundColor: window.DW.COLORS[i % window.DW.COLORS.length],
      borderRadius: 4,
      data: kuartalKeys.map(function (qk) {
        var parts = qk.split(' Q');
        var yr = Number(parts[0]);
        var qn = Number(parts[1]);
        var found = list.find(function (r) { return r.tahun === yr && r.kuartal === qn && r.kategori === kat; });
        return found ? found.nilai : 0;
      }),
    };
  });

  window.DW.createChart(ctx, {
    type: 'bar',
    data: { labels: kuartalKeys, datasets: datasets },
    options: {
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 16, font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#64748b' },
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
        x: { stacked: true, grid: { display: false, drawBorder: false }, ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#64748b' } },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#64748b',
            callback: function (v) { return fmtCompactUSD(v); },
          },
        },
      },
    },
  });
}

function renderP2ResellerTahun(rows) {
  var list = rows || [];
  var tbody = document.querySelector('#tabel-p2-reseller tbody');
  if (tbody) {
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-slate-500" style="text-align:center;padding:1.5rem">Tidak ada data reseller.</td></tr>';
    } else {
      tbody.innerHTML = list.map(function (r) {
        return '<tr>' +
          '<td class="font-mono font-bold">' + r.tahun + '</td>' +
          '<td class="font-mono text-slate-500">#' + r.peringkat + '</td>' +
          '<td class="font-medium">' + escapeHtml(r.nama_reseller) + '</td>' +
          '<td class="text-right font-mono">' + fmtCompactUSD(r.nilai_penjualan) + '</td>' +
          '<td class="text-right font-mono">' + fmtBil(r.jumlah_unit) + '</td>' +
        '</tr>';
      }).join('');
    }
  }

  var ctx = document.getElementById('chart-p2-reseller');
  if (!ctx) return;

  var years = [];
  var seenY = {};
  list.forEach(function (r) {
    if (!seenY[r.tahun]) {
      seenY[r.tahun] = true;
      years.push(r.tahun);
    }
  });

  var ranks = [1, 2, 3, 4, 5];
  var datasets = ranks.map(function (rk, i) {
    return {
      label: 'Peringkat #' + rk,
      backgroundColor: window.DW.COLORS[i % window.DW.COLORS.length],
      borderRadius: 4,
      data: years.map(function (yr) {
        var found = list.find(function (r) { return r.tahun === yr && r.peringkat === rk; });
        return found ? found.nilai_penjualan : 0;
      }),
      resellerNames: years.map(function (yr) {
        var found = list.find(function (r) { return r.tahun === yr && r.peringkat === rk; });
        return found ? found.nama_reseller + ' (' + fmtBil(found.jumlah_unit) + ' unit)' : '-';
      }),
    };
  });

  window.DW.createChart(ctx, {
    type: 'bar',
    data: { labels: years.map(String), datasets: datasets },
    options: {
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 14, font: { size: 11, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#64748b' },
        },
        tooltip: {
          callbacks: {
            label: function (c) {
              var name = c.dataset.resellerNames[c.dataIndex] || '';
              return '#' + (c.datasetIndex + 1) + ' ' + name + ': $' + Math.round(c.parsed.y).toLocaleString('id-ID');
            },
          },
        },
      },
      scales: {
        x: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#334155' } },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.15)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#64748b',
            callback: function (v) { return fmtCompactUSD(v); },
          },
        },
      },
    },
  });
}

function renderP3Sales(rows) {
  var ctx = document.getElementById('chart-p3-sales');
  if (!ctx) return;

  var list = (rows || []).slice(0, 15);
  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: list.map(function (r) { return r.nama_lengkap + ' (' + r.nama_wilayah + ')'; }),
      datasets: [{
        label: 'Nilai Penjualan',
        data: list.map(function (r) { return r.nilai_penjualan; }),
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
            label: function (c) {
              var item = list[c.dataIndex];
              var pes = item ? fmtBil(item.jumlah_pesanan) + ' pesanan' : '';
              return '$' + Math.round(c.parsed.x).toLocaleString('id-ID') + ' · ' + pes;
            },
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

function renderP4Promosi(rows) {
  var list = rows || [];
  var noDisc = list.find(function (r) { return r.deskripsi === 'No Discount' || r.persentase_diskon === 0; });
  var infoEl = document.getElementById('p4-nodiscount-info');
  if (infoEl) {
    if (noDisc) {
      infoEl.textContent = 'Pembanding Tanpa Diskon (' + noDisc.deskripsi + '): ' +
        fmtCompactUSD(noDisc.nilai_penjualan) + ' · ' + fmtBil(noDisc.jumlah_unit) + ' unit · ' +
        fmtBil(noDisc.jumlah_pesanan) + ' pesanan. Grafik di bawah menampilkan promosi berdiskon agar perbandingan terbaca jelas.';
    } else {
      infoEl.classList.add('hidden');
    }
  }

  var ctx = document.getElementById('chart-p4-promosi');
  if (!ctx) return;

  var promos = list.filter(function (r) { return r !== noDisc; });
  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: promos.map(function (r) { return r.deskripsi; }),
      datasets: [{
        label: 'Nilai Penjualan ($)',
        data: promos.map(function (r) { return r.nilai_penjualan; }),
        backgroundColor: window.DW.COLORS[1],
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
              var item = promos[c.dataIndex];
              var disc = item && item.persentase_diskon != null ? fmtPct(item.persentase_diskon) : '0%';
              var unit = item ? fmtBil(item.jumlah_unit) + ' unit' : '';
              return '$' + Math.round(c.parsed.x).toLocaleString('id-ID') + ' · Diskon ' + disc + ' · ' + unit;
            },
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
          ticks: { font: { size: 10, family: '"Plus Jakarta Sans"' }, color: '#334155' },
        },
      },
    },
  });
}

function renderP5TrenYoY(rows) {
  var ctx = document.getElementById('chart-p5-tren-yoy');
  if (!ctx) return;

  var list = rows || [];
  var years = [];
  var seenY = {};
  list.forEach(function (r) {
    if (!seenY[r.tahun]) {
      seenY[r.tahun] = true;
      years.push(r.tahun);
    }
  });

  var datasets = years.map(function (yr, i) {
    var yearRows = list.filter(function (r) { return r.tahun === yr; });
    return {
      label: String(yr),
      borderColor: window.DW.COLORS[i % window.DW.COLORS.length],
      backgroundColor: window.DW.COLORS[i % window.DW.COLORS.length] + '18',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.25,
      spanGaps: false,
      data: BULAN_NAMES.map(function (_, idx) {
        var found = yearRows.find(function (r) { return r.bulan === idx + 1; });
        return found ? found.nilai_penjualan : null;
      }),
      yoyGrowth: BULAN_NAMES.map(function (_, idx) {
        var found = yearRows.find(function (r) { return r.bulan === idx + 1; });
        return found ? found.pertumbuhan : null;
      }),
    };
  });

  window.DW.createChart(ctx, {
    type: 'line',
    data: { labels: BULAN_NAMES, datasets: datasets },
    options: {
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, pointStyle: 'circle', padding: 18, font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#64748b' },
        },
        tooltip: {
          callbacks: {
            label: function (c) {
              if (c.parsed.y == null) return c.dataset.label + ': Tidak ada data';
              var g = c.dataset.yoyGrowth[c.dataIndex];
              var gTxt = g != null ? ' (' + (g >= 0 ? '+' : '') + (g * 100).toFixed(1).replace('.', ',') + '% YoY)' : '';
              return c.dataset.label + ': $' + Math.round(c.parsed.y).toLocaleString('id-ID') + gTxt;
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

// app.js — Dashboard visualizations (depends on config.js + utils.js loaded first)
document.body.setAttribute('data-page', 'dashboard');

window.DW.initTheme();
window.DW.setupNavigation();

var charts = {};
var state = {
  tahun: null,
  kategori: '',
  negara: '', // cross-filter: diisi saat batang negara diklik
};

var KAT_WARNA = {
  'Bikes': window.DW.COLORS[0],
  'Components': window.DW.COLORS[1],
  'Clothing': window.DW.COLORS[2],
  'Accessories': window.DW.COLORS[3],
};

document.addEventListener('DOMContentLoaded', function() {
  isiFilterAwal().then(muat);
  document.getElementById('f-tahun').addEventListener('change', function(e) {
    state.tahun = e.target.value || null;
    muat();
  });
  document.getElementById('f-kategori').addEventListener('change', function(e) {
    state.kategori = e.target.value;
    muat();
  });
  document.getElementById('f-negara').addEventListener('change', function(e) {
    state.negara = e.target.value;
    toggleNegaraNote();
    muat();
  });
});

function toggleNegaraNote() {
  var note = document.getElementById('f-negara-note');
  if (!note) return;
  note.classList.toggle('hidden', !state.negara);
}

function isiFilterAwal() {
  return Promise.all([
    window.DW.fetchAPI({ q: 'tahun' }),
    window.DW.fetchAPI({ q: 'kategori_opsi' }),
    window.DW.fetchAPI({ q: 'negara_opsi' }),
  ]).then(function(res) {
    var tahunList = res[0].filter(function(t) { return t.tahun > 0; }).map(function(t) { return t.tahun; });
    var selTahun = document.getElementById('f-tahun');
    selTahun.innerHTML = '<option value="">Semua tahun</option>' +
      tahunList.map(function(t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
    // Default: tahun terakhir yang punya data (bukan tahun parsial pertama)
    var tahunDefault = tahunList[tahunList.length - 1];
    selTahun.value = tahunDefault;
    state.tahun = tahunDefault;

    var selKat = document.getElementById('f-kategori');
    res[1].forEach(function(k) {
      var opt = document.createElement('option');
      opt.value = k.kategori; opt.textContent = k.kategori;
      selKat.appendChild(opt);
    });

    var selNegara = document.getElementById('f-negara');
    res[2].forEach(function(n) {
      var opt = document.createElement('option');
      opt.value = n.negara; opt.textContent = n.negara;
      selNegara.appendChild(opt);
    });
  }).catch(function(e) {
    window.DW.tampilkanError(e.message);
  });
}

function muat() {
  window.DW.bersihkanError();
  var paramDasar = { tahun: state.tahun || '', negara: state.negara || '' };
  var paramKategori = { tahun: state.tahun || '', kategori: state.kategori || '', negara: state.negara || '' };

  Promise.all([
    window.DW.fetchAPI(Object.assign({ q: 'kpi' }, paramKategori)),
    window.DW.fetchAPI(Object.assign({ q: 'tren' }, paramDasar)),
    window.DW.fetchAPI(Object.assign({ q: 'produk_top' }, paramKategori)),
    window.DW.fetchAPI({ q: 'wilayah', tahun: state.tahun || '', kategori: state.kategori || '' }), // negara TIDAK difilter: chart ini sumber klik
    window.DW.fetchAPI(Object.assign({ q: 'margin_kategori' }, paramDasar)),
    window.DW.fetchAPI(Object.assign({ q: 'reseller_top' }, paramKategori)),
  ]).then(function(res) {
    renderKPI(res[0]);
    renderTren(res[1]);
    renderTop(res[2]);
    renderNegara(res[3]);
    renderKategori(res[4]);
    renderTabelReseller(res[5]);
  }).catch(function(e) {
    window.DW.tampilkanError(e.message);
  });
}

function renderKPI(d) {
  setKPI('kpi-nilai', 'delta-nilai', window.DW.fmtUang(d.nilai_penjualan), d.delta_nilai_penjualan, d.tahun_lalu, '%');
  setKPI('kpi-pesanan', 'delta-pesanan', window.DW.fmtAngka(d.jumlah_pesanan), d.delta_jumlah_pesanan, d.tahun_lalu, '%');
  setKPI('kpi-margin', 'delta-margin', window.DW.fmtPersen(d.margin_persen), d.delta_margin_poin, d.tahun_lalu, ' poin');
  setKPI('kpi-reseller', 'delta-reseller', window.DW.fmtAngka(d.reseller_aktif), d.delta_reseller_aktif, d.tahun_lalu, '%');
}

function setKPI(valId, deltaId, nilaiTeks, delta, tahunLalu, satuan) {
  var valEl = document.getElementById(valId);
  if (valEl) valEl.textContent = nilaiTeks;
  var deltaEl = document.getElementById(deltaId);
  if (!deltaEl) return;
  if (delta === null || delta === undefined) {
    deltaEl.innerHTML = '<span class="font-mono text-ink-500">n/a (tidak ada data ' + tahunLalu + ')</span>';
    deltaEl.className = deltaEl.className.replace(/\b(positive|negative)\b/g, '').trim();
    return;
  }
  var naik = delta >= 0;
  deltaEl.className = deltaEl.className.replace(/\b(positive|negative)\b/g, '').trim() + ' ' + (naik ? 'positive' : 'negative');
  var tanda = naik ? '+' : '';
  deltaEl.innerHTML = '<span class="flex items-center gap-1"><span class="font-mono">' +
    tanda + delta.toFixed(1).replace('.', ',') + satuan + ' vs ' + tahunLalu + '</span></span>';
}

function renderTren(rows) {
  var ctx = document.getElementById('chart-tren');
  if (!ctx) return;
  var labels = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  var kats = Object.keys(KAT_WARNA);
  var byKat = {};
  kats.forEach(function(k) { byKat[k] = new Array(12).fill(0); });
  rows.forEach(function(r) {
    if (byKat[r.kategori]) byKat[r.kategori][r.bulan - 1] = r.nilai_penjualan;
  });
  var datasets = kats.map(function(k, i) {
    return {
      label: k,
      borderColor: KAT_WARNA[k],
      backgroundColor: KAT_WARNA[k] + '15',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 6,
      pointHoverBorderWidth: 2,
      pointBackgroundColor: KAT_WARNA[k],
      tension: 0.3,
      fill: i === 0,
      data: byKat[k],
      spanGaps: false,
    };
  });
  window.DW.createChart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', padding: 24, font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#a8a29e' } },
        tooltip: {
          backgroundColor: 'rgba(15, 14, 13, 0.95)', titleColor: '#c6c2bd', titleFont: { size: 13, family: '"Plus Jakarta Sans"', weight: '700' },
          bodyColor: '#e7e5e4', bodyFont: { size: 12, family: '"JetBrains Mono"' }, padding: 14, cornerRadius: 6,
          borderColor: 'rgba(180, 83, 9, 0.3)', borderWidth: 1, displayColors: false,
          callbacks: { label: function(c) { return c.dataset.label + ': ' + window.DW.fmtUang(c.parsed.y); } },
        },
      },
      scales: {
        x: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#8e8985', maxRotation: 0 } },
        y: { beginAtZero: true, grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#8e8985', callback: function(v) { return window.DW.fmtUang(v); } } },
      },
    },
  });
  charts.tren = ctx;
}

function renderTop(rows) {
  var ctx = document.getElementById('chart-top');
  if (!ctx) return;
  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(function(r) { return r.nama_produk; }),
      datasets: [{ label: 'Nilai Penjualan', data: rows.map(function(r) { return r.nilai_penjualan; }), backgroundColor: window.DW.COLORS[0], borderRadius: 6, borderSkipped: false }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(15, 14, 13, 0.95)', titleColor: '#c6c2bd', bodyColor: '#e7e5e4', padding: 12, cornerRadius: 6, displayColors: false, callbacks: { label: function(c) { return window.DW.fmtUang(c.parsed.x); } } },
      },
      scales: {
        x: { beginAtZero: true, grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false }, ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#8e8985', callback: function(v) { return window.DW.fmtUang(v); } } },
        y: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' } },
      },
    },
  });
  charts.top = ctx;
}

function renderNegara(rows) {
  var ctx = document.getElementById('chart-negara');
  if (!ctx) return;
  var warna = rows.map(function(r) {
    if (!state.negara) return window.DW.COLORS[0];
    return r.negara === state.negara ? window.DW.COLORS[0] : window.DW.COLORS[0] + '35';
  });
  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(function(r) { return r.negara; }),
      datasets: [{ label: 'Nilai Penjualan', data: rows.map(function(r) { return r.nilai_penjualan; }), backgroundColor: warna, borderRadius: 6 }],
    },
    options: {
      indexAxis: 'y',
      onClick: function(e, el) {
        if (!el.length) return;
        var neg = rows[el[0].index].negara;
        var selNegara = document.getElementById('f-negara');
        state.negara = (state.negara === neg) ? '' : neg;
        selNegara.value = state.negara;
        toggleNegaraNote();
        muat();
      },
      onHover: function(evt, el) { evt.native.target.style.cursor = el.length ? 'pointer' : 'default'; },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(15, 14, 13, 0.95)', titleColor: '#c6c2bd', bodyColor: '#e7e5e4', padding: 12, cornerRadius: 6, displayColors: false, callbacks: { label: function(c) { return window.DW.fmtUang(c.parsed.x); } } },
      },
      scales: {
        x: { beginAtZero: true, grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false }, ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#8e8985', callback: function(v) { return window.DW.fmtUang(v); } } },
        y: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' } },
      },
    },
  });
  charts.negara = ctx;
}

function renderKategori(rows) {
  var ctx = document.getElementById('chart-kategori');
  if (!ctx) return;
  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(function(r) { return r.kategori; }),
      datasets: [{ label: 'Margin', data: rows.map(function(r) { return r.margin_persen; }), backgroundColor: rows.map(function(r) { return KAT_WARNA[r.kategori] || window.DW.COLORS[0]; }), borderRadius: 6 }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(15, 14, 13, 0.95)', titleColor: '#c6c2bd', bodyColor: '#e7e5e4', padding: 12, cornerRadius: 6, displayColors: false, callbacks: { label: function(c) { return window.DW.fmtPersen(c.parsed.y); } } },
      },
      scales: {
        x: { grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false }, ticks: { font: { size: 10, family: '"JetBrains Mono"' }, color: '#8e8985', callback: function(v) { return v + '%'; } } },
        y: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' } },
      },
    },
  });
  charts.kategori = ctx;
}

function renderTabelReseller(rows) {
  var body = document.getElementById('tabel-profit-body');
  if (!body) return;
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="6" class="text-center font-mono text-ink-500 py-6">Tidak ada data untuk filter ini.</td></tr>';
    return;
  }
  body.innerHTML = rows.map(function(r) {
    return '<tr>' +
      '<td class="font-medium font-mono">' + escapeHtml(r.nama_reseller) + '</td>' +
      '<td class="font-mono text-ink-400 text-sm">' + escapeHtml(r.tipe_bisnis) + '</td>' +
      '<td class="text-right font-mono">' + window.DW.fmtUang(r.nilai_penjualan) + '</td>' +
      '<td class="text-right font-mono">' + window.DW.fmtAngka(r.jumlah_unit) + '</td>' +
      '<td class="text-right font-mono text-copper-400">' + window.DW.fmtUang(r.laba_kotor) + '</td>' +
      '<td class="text-right font-mono text-copper-400">' + window.DW.fmtPersen(r.margin_persen) + '</td>' +
      '</tr>';
  }).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, function(c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; });
}

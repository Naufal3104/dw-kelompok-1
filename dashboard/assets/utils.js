// utils.js — Shared utilities for dashboard (no ES module exports, loaded as regular script)
window.DW = window.DW || {};

window.DW.COLORS = [
  '#b45309', // copper-600
  '#ca8a04', // amber-600
  '#059669', // emerald-600
  '#dc2626', // rose-600
  '#8b5cf6', // violet-600
  '#0891b2', // cyan-600
  '#c2410c', // orange-700
  '#65a30d', // green-700
  '#d946ef', // fuchsia-600
  '#0284c7', // blue-600
];

window.DW.COLORS_TRANSPARENT = window.DW.COLORS.map(c => c + '20');

window.DW.createChart = function(ctx, config) {
  if (!ctx || !ctx.id) return;
  if (window.DW.ChartInstance && window.DW.ChartInstance[ctx.id]) {
    window.DW.ChartInstance[ctx.id].destroy();
  }

  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'start',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 24,
          font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' },
          color: '#a8a29e',
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 14, 13, 0.95)',
        titleColor: '#c6c2bd',
        titleFont: { size: 13, family: '"Plus Jakarta Sans"', weight: '700' },
        bodyColor: '#e7e5e4',
        bodyFont: { size: 12, family: '"JetBrains Mono"' },
        padding: 14,
        cornerRadius: 6,
        borderColor: 'rgba(180, 83, 9, 0.3)',
        borderWidth: 1,
        displayColors: false,
      },
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#8e8985', maxRotation: 0 },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false },
        ticks: {
          font: { size: 11, family: '"JetBrains Mono"' },
          color: '#8e8985',
          callback: function(v) {
            return '$' + v.toLocaleString('id-ID').replace(/\.000/g, 'K');
          },
        },
      },
    },
  };

  const mergedConfig = {
    ...config,
    options: {
      ...defaultOptions,
      ...config.options,
      plugins: { ...defaultOptions.plugins, ...(config.options && config.options.plugins) },
      scales: { ...defaultOptions.scales, ...(config.options && config.options.scales) },
    },
  };

  if (!ctx || !ctx.id) return;

  const chart = new Chart(ctx, mergedConfig);

  if (!window.DW.ChartInstance) window.DW.ChartInstance = {};
  window.DW.ChartInstance[ctx.id] = chart;

  return chart;
};

window.DW.initTheme = function() {
  document.documentElement.classList.remove('dark');
  return false;
};

window.DW.setupNavigation = function() {
  var olapIndex = (window.DW.OLAP_BASE || '') + 'index.jsp';
  document.querySelectorAll('[data-page]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      var page = btn.getAttribute('data-page');
      if (page === 'dashboard') window.location.href = 'index.html';
      else if (page === 'analysis') window.location.href = 'analysis.html';
      else if (page === 'olap') window.location.href = olapIndex;
    });
  });
  var linkOlap = document.getElementById('link-olap');
  if (linkOlap) linkOlap.href = olapIndex;

  document.querySelectorAll('.nav-item').forEach(function(btn) {
    btn.classList.remove('active');
  });
  var currentPage = document.body.getAttribute('data-page') || 'dashboard';
  var activeBtn = document.querySelector('[data-page="' + currentPage + '"]');
  if (activeBtn) activeBtn.classList.add('active');
};

// ---------- Pemanggil API, format angka, pesan error ----------
window.DW.fetchAPI = function(params) {
  var qs = new URLSearchParams(params).toString();
  var url = window.DW.API_BASE + '?' + qs;
  return fetch(url).then(function(res) {
    if (!res.ok) {
      return res.json().catch(function() { return {}; }).then(function(body) {
        throw new Error(body.error || ('Request gagal (' + res.status + ')'));
      });
    }
    return res.json();
  });
};

window.DW.fmtUang = function(v) {
  if (v === null || v === undefined) return '-';
  var abs = Math.abs(v);
  var sign = v < 0 ? '-' : '';
  if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(2) + 'M';
  if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
  return sign + '$' + abs.toFixed(0);
};

window.DW.fmtAngka = function(v) {
  if (v === null || v === undefined) return '-';
  return Math.round(v).toLocaleString('id-ID');
};

window.DW.fmtPersen = function(v, digit) {
  if (v === null || v === undefined) return '-';
  return v.toFixed(digit === undefined ? 1 : digit).replace('.', ',') + '%';
};

window.DW.tampilkanError = function(msg) {
  var box = document.getElementById('alert-container');
  if (!box) return;
  box.innerHTML = '<div class="p-4 rounded-lg border border-red-700 bg-red-900/30 text-red-200 font-mono text-sm">' +
    'Gagal memuat data: ' + (msg || 'kesalahan tidak diketahui') +
    '. Pastikan backend api.php berjalan dan database dapat diakses.</div>';
};

window.DW.bersihkanError = function() {
  var box = document.getElementById('alert-container');
  if (box) box.innerHTML = '';
};

window.DW.debounce = function(fn, delay) {
  var timeoutId;
  return function() {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(fn.apply(this, arguments), delay);
  };
};

window.DW.throttle = function(fn, limit) {
  var inThrottle;
  return function() {
    if (!inThrottle) {
      fn.apply(this, arguments);
      inThrottle = true;
      setTimeout(function() { inThrottle = false; }, limit);
    }
  };
};

// window.DW.api(endpoint, params) -> alias ke fetchAPI, dipakai analysis.js
// (analysis.js memanggil window.DW.api(endpoint, params), bukan fetchAPI({q, ...})).
window.DW.api = function(endpoint, params) {
  return window.DW.fetchAPI(Object.assign({ q: endpoint }, params || {}));
};
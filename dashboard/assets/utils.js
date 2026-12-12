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
  document.querySelectorAll('.nav-item[data-page]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      var page = btn.getAttribute('data-page');
      if (page === 'dashboard') window.location.href = 'index.html';
      else if (page === 'analysis') window.location.href = 'analysis.html';
      else if (page === 'olap') window.location.href = 'index.html#olap';
    });
  });

  document.querySelectorAll('.nav-item').forEach(function(btn) {
    btn.classList.remove('active');
  });
  var currentPage = document.body.getAttribute('data-page') || 'dashboard';
  var activeBtn = document.querySelector('.nav-item[data-page="' + currentPage + '"]');
  if (activeBtn) activeBtn.classList.add('active');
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

// window.DW.api(endpoint, params) -> fetch ke api/api.php, return JSON
window.DW.api = function(endpoint, params) {
  var qs = [];
  if (params) {
    Object.keys(params).forEach(function(k) {
      var v = params[k];
      if (v !== null && v !== undefined && v !== '') {
        qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
      }
    });
  }
  var url = 'api/api.php?q=' + encodeURIComponent(endpoint);
  if (qs.length) url += '&' + qs.join('&');
  return fetch(url)
    .then(function(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
};
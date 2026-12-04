// app.js — Dashboard visualizations (depends on utils.js loaded first)
document.body.setAttribute('data-page', 'dashboard');

window.DW.initTheme();
window.DW.setupNavigation();

var charts = {};

document.addEventListener('DOMContentLoaded', function() {
  renderKPIAnimations();
  renderTren();
  renderTop();
  renderNegara();
  renderKategori();

  // Filter global listeners
  document.getElementById('filter-tahun')?.addEventListener('change', function() {
    var tahun = this.value;
    console.log('Filter tahun:', tahun);
  });
  document.getElementById('filter-kategori')?.addEventListener('change', function() {
    var kategori = this.value;
    console.log('Filter kategori:', kategori);
  });
  document.getElementById('filter-negara')?.addEventListener('change', function() {
    var negara = this.value;
    console.log('Filter negara:', negara);
  });
  document.querySelector('button[type="button"].btn-secondary')?.addEventListener('click', function() {
    console.log('Filter reset');
  });
});

function renderKPIAnimations() {
  var kpis = [
    { id: 'kpi-nilai', final: '$42.85M' },
    { id: 'kpi-pesanan', final: '3.842' },
    { id: 'kpi-margin', final: '5.9%' },
    { id: 'kpi-reseller', final: '452' },
  ];

  kpis.forEach(function(kpi, i) {
    var el = document.getElementById(kpi.id);
    if (!el) return;
    el.classList.add('animate-count-up');
    el.style.animationDelay = (i * 0.2) + 's';
  });
}

function renderTren() {
  var ctx = document.getElementById('chart-tren');
  if (!ctx) return;

  var labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var kats = ['Bikes', 'Accessories', 'Clothing', 'Components'];

  function generateData(base, variance) {
    return labels.map(function() {
      return Math.floor(Math.random() * variance) + base;
    });
  }

  var datasets = kats.map(function(c, i) {
    var base = i === 0 ? 1500000 : i === 1 ? 400000 : i === 2 ? 200000 : 100000;
    var variance = i === 0 ? 800000 : i === 1 ? 300000 : i === 2 ? 150000 : 80000;
    return {
      label: c,
      borderColor: window.DW.COLORS[i % window.DW.COLORS.length],
      backgroundColor: window.DW.COLORS[i % window.DW.COLORS.length] + '15',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 6,
      pointHoverBorderWidth: 2,
      pointBackgroundColor: window.DW.COLORS[i % window.DW.COLORS.length],
      tension: 0.3,
      fill: i === 0 ? true : false,
      data: generateData(base, variance),
    };
  });

  window.DW.createChart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: datasets },
    options: {
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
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
          callbacks: {
            label: function(ctx) {
              return '$' + ctx.parsed.y.toLocaleString('id-ID');
            },
          },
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
    },
  });
  charts.tren = ctx;
}

function renderTop() {
  var ctx = document.getElementById('chart-top');
  if (!ctx) return;

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: [
        'Mountain-200 Black, 38',
        'Mountain-200 Black, 42',
        'Mountain-200 Silver, 38',
        'Road-250 Red, 52',
        'Touring-1000 Blue, 46',
        'Mountain-300 Silver, 44',
        'Road-150 Red, 62',
        'HL Road Frame - Black, 58',
        'HL Road Frame - Red, 52',
        'HL Road Frame - Black, 54',
      ],
      datasets: [{
        label: 'Nilai Penjualan',
        data: [1542673, 1282332, 1156423, 987456, 876321, 765432, 654321, 543210, 432109, 321098],
        backgroundColor: window.DW.COLORS[0],
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 14, 13, 0.95)',
          titleColor: '#c6c2bd',
          bodyColor: '#e7e5e4',
          padding: 12,
          cornerRadius: 6,
          displayColors: false,
          callbacks: {
            label: function(ctx) {
              return '$' + ctx.parsed.x.toLocaleString('id-ID');
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#8e8985',
            callback: function(v) {
              return '$' + v.toLocaleString('id-ID').replace(/\.000/g, 'K');
            },
          },
        },
        y: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' },
        },
      },
    },
  });
  charts.top = ctx;
}

function renderNegara() {
  var ctx = document.getElementById('chart-negara');
  if (!ctx) return;

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: ['United States', 'Canada', 'France', 'United Kingdom', 'Germany', 'Australia'],
      datasets: [{
        label: 'Nilai Penjualan',
        data: [19984067, 5596456, 2705288, 2233702, 1383521, 1254300],
        backgroundColor: window.DW.COLORS[0],
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 14, 13, 0.95)',
          titleColor: '#c6c2bd',
          bodyColor: '#e7e5e4',
          padding: 12,
          cornerRadius: 6,
          displayColors: false,
          callbacks: {
            label: function(ctx) {
              return '$' + ctx.parsed.x.toLocaleString('id-ID');
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#8e8985',
            callback: function(v) {
              return '$' + v.toLocaleString('id-ID').replace(/\.000/g, 'K');
            },
          },
        },
        y: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' },
        },
      },
    },
  });
  charts.negara = ctx;
}

function renderKategori() {
  var ctx = document.getElementById('chart-kategori');
  if (!ctx) return;

  window.DW.createChart(ctx, {
    type: 'bar',
    data: {
      labels: ['Bikes', 'Components', 'Accessories', 'Clothing'],
      datasets: [{
        label: 'Margin',
        data: [-3.4, 7.2, 19.8, 11.4],
        backgroundColor: [
          window.DW.COLORS[1],
          window.DW.COLORS[0],
          window.DW.COLORS[2],
          window.DW.COLORS[3],
        ],
        borderRadius: 6,
      }],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 14, 13, 0.95)',
          titleColor: '#c6c2bd',
          bodyColor: '#e7e5e4',
          padding: 12,
          cornerRadius: 6,
          displayColors: false,
          callbacks: {
            label: function(ctx) {
              return ctx.parsed.y + '%';
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 25,
          grid: { color: 'rgba(168, 162, 158, 0.08)', drawBorder: false },
          ticks: {
            font: { size: 10, family: '"JetBrains Mono"' },
            color: '#8e8985',
            callback: function(v) {
              return v + '%';
            },
          },
        },
        y: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { size: 11, family: '"Plus Jakarta Sans"' }, color: '#a8a29e' },
        },
      },
    },
  });
  charts.kategori = ctx;
}
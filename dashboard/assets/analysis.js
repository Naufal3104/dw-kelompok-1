// analysis.js — Laman Analysis: konsumsi api.php?q=analisis & q=pesanan (dinamis, tidak ada dummy)
// Depends on utils.js (window.DW.api) loaded first.

document.body.setAttribute('data-page', 'analysis');

window.DW.initTheme();
window.DW.setupNavigation();

// ---------- Format helpers ----------
var fmtUsd = function(n) {
  if (n == null) return '–';
  return '$' + Math.round(n).toLocaleString('id-ID');
};
var fmtBil = function(n) {
  if (n == null) return '–';
  return new Intl.NumberFormat('id-ID').format(Math.round(n));
};
var fmtPct = function(n) {
  if (n == null) return '–';
  return (n * 100).toFixed(1).replace('.', ',') + '%';
};
var fmtTgl = function(s) {
  if (!s) return '–';
  var d = new Date(s + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};
var fmtHari = function(n) {
  if (n == null) return '–';
  return n.toFixed(1).replace('.', ',') + ' hari';
};
var esc = function(s) {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

// ---------- Ambil jalur nested dari objek ----------
var ambilJalur = function(M, p) {
  return p.split('.').reduce(function(o, k) { return (o == null) ? undefined : o[k]; }, M);
};

// ---------- Isi elemen [data-v] + cek [data-expect] ----------
var isiNarasi = function(M) {
  var basi = [];
  document.querySelectorAll('[data-v]').forEach(function(el) {
    var v = ambilJalur(M, el.dataset.v);
    var f = el.dataset.f || 'teks';
    var tampil;
    switch (f) {
      case 'usd':  tampil = fmtUsd(v); break;
      case 'pct':  tampil = fmtPct(v); break;
      case 'bil':  tampil = fmtBil(v); break;
      case 'th':   tampil = v != null ? String(v) : '–'; break;
      case 'bln':  tampil = v != null ? String(v) : '–'; break;
      case 'tgl':  tampil = fmtTgl(v); break;
      case 'hari': tampil = fmtHari(v); break;
      default:     tampil = v != null ? String(v) : '–';
    }
    el.textContent = tampil;
    el.title = 'Dari API: ' + el.dataset.v;

    var ok = v !== undefined;
    var e = el.dataset.expect;
    if (ok && e) {
      if (e === 'naik')        ok = v > 0;
      else if (e === 'turun')  ok = v < 0;
      else {
        var pembanding = isNaN(e.slice(1)) ? ambilJalur(M, e.slice(1)) : Number(e.slice(1));
        ok = e[0] === '>' ? v > pembanding : v < pembanding;
      }
    }
    el.classList.toggle('basi', !ok);
    if (!ok) basi.push(el.closest('section') ? el.closest('section').querySelector('h2')?.textContent || 'Pembuka' : 'Pembuka');
  });
  var banner = document.getElementById('banner');
  var bannerText = document.getElementById('banner-text');
  var uniq = [...new Set(basi)];
  if (banner && bannerText) {
    banner.classList.toggle('on', uniq.length > 0);
    bannerText.textContent = uniq.length
      ? uniq.length + ' angka di narasi tidak lagi mendukung kalimatnya (bagian: ' + uniq.join(', ') + '). Tulis ulang kalimat yang ditandai merah.'
      : '';
  }
};

// ---------- Tabel sortable ----------
var buatTabel = function(el, kolom, rows) {
  var urut = null, turun = true;
  var render = function() {
    var r = [...rows];
    if (urut) {
      r.sort(function(a, b) {
        var av = a[urut], bv = b[urut];
        var c = (av > bv ? 1 : av < bv ? -1 : 0);
        return c * (turun ? -1 : 1);
      });
    }
    el.innerHTML = '<thead><tr>' + kolom.map(function(k) {
      return '<th class="sortable ' + (k.n ? 'n' : '') + '" data-k="' + k.k + '">' + k.t + '</th>';
    }).join('') + '</tr></thead><tbody>' +
      r.map(function(x) {
        return '<tr>' + kolom.map(function(k) {
          var val = x[k.k];
          var txt = k.f ? k.f(val) : esc(val);
          return '<td class="' + (k.n ? 'n' : '') + '">' + txt + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
    el.querySelectorAll('th').forEach(function(th) {
      th.onclick = function() {
        turun = (urut === th.dataset.k) ? !turun : true;
        urut = th.dataset.k;
        render();
      };
    });
  };
  render();
};

// ---------- Chart helper ----------
var CH = {};
var drawChart = function(id, cfg) {
  if (typeof Chart === 'undefined') return;
  if (CH[id]) CH[id].destroy();
  cfg.options = Object.assign({
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600, easing: 'easeOutQuart' },
    plugins: {
      legend: { display: true, position: 'top', align: 'start', labels: { usePointStyle: true, padding: 16, font: { size: 12, family: '"Plus Jakarta Sans"', weight: '600' }, color: '#64748b' } },
      tooltip: { backgroundColor: 'rgba(15,14,13,0.95)', titleColor: '#c6c2bd', bodyColor: '#e7e5e4', padding: 12, cornerRadius: 6, displayColors: false }
    },
    scales: {
      x: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#8e8985' } },
      y: { grid: { color: 'rgba(168,162,158,0.08)', drawBorder: false }, ticks: { font: { size: 11, family: '"JetBrains Mono"' }, color: '#8e8985' } }
    }
  }, cfg.options || {});
  CH[id] = new Chart(document.getElementById(id), cfg);
};

// ---------- Variabel global ----------
var A = null; // data analisis
var hal = 1;
var tunda = null;

// ---------- Muat analisis ----------
var muat = function() {
  window.DW.api('analisis').then(function(data) {
    A = data;
    var M = Object.assign({}, A, {
      kat: Object.fromEntries((A.kategori || []).map(function(k) { return [k.kategori, k]; })),
      d: hitungTurunan(A)
    });
    isiNarasi(M);

    // Tanggal narasi
    var tglEl = document.getElementById('tanggal-narasi');
    if (tglEl) tglEl.textContent = new Date().toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    // Waktu (P5) - dual axis bar+line
    var lb = (A.per_bulan || []).map(function(b) { return b.tahun + '-' + String(b.bulan).padStart(2, '0'); });
    drawChart('chart-bulan', {
      type: 'bar',
      data: {
        labels: lb,
        datasets: [
          { type: 'bar', label: 'Nilai penjualan', data: (A.per_bulan || []).map(function(b) { return b.nilai; }), backgroundColor: '#b45309', yAxisID: 'y' },
          { type: 'line', label: 'Jumlah pesanan', data: (A.per_bulan || []).map(function(b) { return b.pesanan; }), borderColor: '#059669', backgroundColor: '#059669', pointRadius: 0, tension: 0, yAxisID: 'y2' }
        ]
      },
      options: {
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Nilai ($)' } },
          y2: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Pesanan' } }
        }
      }
    });
    buatTabel(document.getElementById('tabel-bulan'), [
      { k: 'tahun', t: 'Tahun' },
      { k: 'bulan_ada', t: 'Bulan terdata' },
      { k: 'nilai', t: 'Nilai penjualan', n: 1, f: fmtUsd },
      { k: 'pesanan', t: 'Pesanan', n: 1, f: fmtBil },
      { k: 'rata', t: 'Rata-rata / pesanan', n: 1, f: function(x) { return fmtUsd(x != null && x.pesanan ? x.nilai / x.pesanan : 0); } }
    ], (A.per_tahun || []).map(function(t) {
      return { tahun: t.tahun, bulan_ada: t.bulan_ada, nilai: t.nilai, pesanan: t.pesanan, rata: t.pesanan ? t.nilai / t.pesanan : 0 };
    }));

    // Produk (P1) - margin chart
    var katM = (A.kategori || []).filter(function(k) { return k.margin != null; });
    drawChart('chart-margin', {
      type: 'bar',
      data: {
        labels: katM.map(function(k) { return k.kategori; }),
        datasets: [{
          label: 'Margin %',
          data: katM.map(function(k) { return k.margin * 100; }),
          backgroundColor: katM.map(function(k, i) { return ['#b45309', '#059669', '#dc2626', '#0891b2'][i % 4]; }),
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, title: { display: true, text: 'Margin %' } },
          y: { grid: { drawOnChartArea: false } }
        }
      }
    });
    buatTabel(document.getElementById('tabel-subkategori'), [
      { k: 'kategori', t: 'Kategori' },
      { k: 'subkategori', t: 'Subkategori' },
      { k: 'nilai', t: 'Nilai penjualan', n: 1, f: fmtUsd },
      { k: 'porsi', t: 'Porsi', n: 1, f: fmtPct },
      { k: 'unit', t: 'Unit', n: 1, f: fmtBil },
      { k: 'margin', t: 'Margin', n: 1, f: fmtPct }
    ], (A.subkategori || []));

    // Wilayah
    drawChart('chart-negara-analisis', {
      type: 'bar',
      data: {
        labels: (A.wilayah || []).map(function(w) { return w.nama_negara; }),
        datasets: [{
          label: 'Nilai penjualan',
          data: (A.wilayah || []).map(function(w) { return w.nilai; }),
          backgroundColor: '#b45309',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true } }
      }
    });
    buatTabel(document.getElementById('tabel-wilayah'), [
      { k: 'nama_negara', t: 'Negara' },
      { k: 'grup', t: 'Grup' },
      { k: 'nilai', t: 'Nilai penjualan', n: 1, f: fmtUsd },
      { k: 'porsi', t: 'Porsi', n: 1, f: fmtPct },
      { k: 'pesanan', t: 'Pesanan', n: 1, f: fmtBil },
      { k: 'reseller', t: 'Reseller', n: 1, f: fmtBil }
    ], (A.wilayah || []));

    // Reseller (P2) - top 8
    buatTabel(document.getElementById('tabel-reseller'), [
      { k: 'nama_reseller', t: 'Reseller' },
      { k: 'tipe_bisnis', t: 'Tipe Bisnis' },
      { k: 'nilai', t: 'Penjualan', n: 1, f: fmtUsd },
      { k: 'unit', t: 'Unit', n: 1, f: fmtBil },
      { k: 'margin_reseller', t: 'Margin Reseller %', n: 1, f: fmtPct }
    ], (A.reseller || []).slice(0, 8));

    // Sales person (P3)
    buatTabel(document.getElementById('tabel-sales'), [
      { k: 'nama_lengkap', t: 'Sales Person' },
      { k: 'nama_wilayah', t: 'Wilayah' },
      { k: 'nilai', t: 'Penjualan', n: 1, f: fmtUsd },
      { k: 'pesanan', t: 'Pesanan', n: 1, f: fmtBil }
    ], (A.sales_person || []));

    // Promosi (P4)
    buatTabel(document.getElementById('tabel-promo'), [
      { k: 'jenis', t: 'Jenis Promosi' },
      { k: 'baris', t: 'Baris', n: 1, f: fmtBil },
      { k: 'nilai', t: 'Penjualan', n: 1, f: fmtUsd },
      { k: 'diskon', t: 'Diskon', n: 1, f: fmtUsd },
      { k: 'diskon_persen', t: 'Diskon %', n: 1, f: fmtPct }
    ], (A.promosi || []));

    // Kirim
    drawChart('chart-kirim', {
      type: 'bar',
      data: {
        labels: (A.kirim || []).map(function(k) { return k.metode; }),
        datasets: [{
          label: 'Rata-rata hari',
          data: (A.kirim || []).map(function(k) { return k.rata_lama; }),
          backgroundColor: '#059669',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, title: { display: true, text: 'Hari' } } }
      }
    });

    // Catatan data
    var k = (A.kualitas || {});
    var list = document.getElementById('data-quality-list');
    if (list) {
      var tglN = Number(k.tgl_baris || 0);
      var prodN = Number(k.produk_baris || 0);
      var wilN = Number(k.wilayah_baris || 0);
      var items = [
        {
          kind: 'info',
          icon: '✓',
          title: 'Total Baris Fakta (fact_penjualan_reseller)',
          desc: fmtBil(k.baris) + ' baris detail transaksi dengan total nilai penjualan ' + fmtUsd(k.nilai) + '.'
        },
        {
          kind: tglN > 0 ? 'warn' : 'info',
          icon: tglN > 0 ? '!' : '✓',
          title: 'Tanggal Pesan Tidak Diketahui (tanggal_pesan_key = -1)',
          desc: tglN > 0
            ? fmtBil(tglN) + ' baris transaksi (' + fmtUsd(k.tgl_nilai) + ') tidak memiliki tanggal pesan dan dikecualikan dari Dashboard & Analysis.'
            : '0 baris ($0) — seluruh transaksi memiliki tanggal pesan yang valid.'
        },
        {
          kind: prodN > 0 ? 'warn' : 'info',
          icon: prodN > 0 ? '!' : '✓',
          title: 'Produk Tidak Diketahui (produk_key = -1)',
          desc: prodN > 0
            ? fmtBil(prodN) + ' baris transaksi (' + fmtUsd(k.produk_nilai) + ') tidak terpetakan ke dim_produk saat ETL sehingga marginnya tidak dapat dihitung.'
            : '0 baris ($0) — seluruh baris transaksi berhasil dipetakan ke dimensi produk.'
        },
        {
          kind: wilN > 0 ? 'warn' : 'info',
          icon: wilN > 0 ? '!' : '✓',
          title: 'Wilayah Tidak Diketahui (wilayah_key = -1)',
          desc: wilN > 0
            ? fmtBil(wilN) + ' baris transaksi (' + fmtUsd(k.wilayah_nilai) + ') tidak memiliki wilayah pelanggan dan tidak masuk analisis per negara.'
            : '0 baris ($0) — seluruh transaksi memiliki pemetaan wilayah dan negara yang valid.'
        },
        {
          kind: 'info',
          icon: 'i',
          title: 'Riwayat Biaya & Harga Produk (SCD Tipe 2)',
          desc: fmtBil(k.produk_berversi) + ' produk memiliki lebih dari satu versi biaya/harga standar historis. Margin dihitung memakai biaya yang berlaku pada saat OrderDate, bukan biaya terbaru.'
        }
      ];
      list.innerHTML = items.map(function(item) {
        return '<div class="quality-row ' + item.kind + '">' +
          '<div class="quality-icon">' + item.icon + '</div>' +
          '<div><strong class="text-sm text-slate-900">' + esc(item.title) + '</strong>' +
          '<p class="text-sm text-slate-500 mt-1">' + esc(item.desc) + '</p>' +
          '</div></div>';
      }).join('');
    }

    // Rekomendasi
    var rec = document.getElementById('rekomendasi-list');
    if (rec) {
      var katBikes = (A.kategori || []).find(function(k) { return k.kategori === 'Bikes'; }) || {};
      var katAks = (A.kategori || []).find(function(k) { return k.kategori === 'Accessories'; }) || {};
      // Promosi dengan estimasi diskon terbesar (tabel promosi diurutkan per nilai penjualan)
      var prom0 = turunanPromoDiskon(A);
      rec.innerHTML = [
        '<li><strong>Tawarkan aksesoris saat pembelian sepeda.</strong> Margin aksesoris ' + fmtPct(katAks.margin) + ', jauh di atas sepeda ' + fmtPct(katBikes.margin) + ', tetapi porsi aksesoris baru ' + fmtPct(katAks.porsi) + '. Kenaikan kecil porsi aksesoris langsung menaikkan margin total.</li>',
        '<li><strong>Tinjau diskon ' + esc(prom0.jenis) + '.</strong> Diskon ' + fmtUsd(prom0.diskon) + ' setara ' + fmtPct(prom0.diskon_persen) + ' dari laba kotor. Perlu dicek apakah diskon ini memang menghabiskan stok lama atau sekadar mengurangi laba.</li>',
        '<li><strong>Laporkan pertumbuhan dengan periode yang sama.</strong> Total tahun ' + esc(((A.ytd || {}).tahun)) + ' baru berisi ' + fmtBil(((A.ytd || {}).bulan_akhir)) + ' bulan. Membandingkannya dengan tahun penuh akan memberi kesan penjualan turun.</li>',
        '<li><strong>Perbaiki data pelanggan di sistem sumber.</strong> ' + fmtBil(((A.kualitas || {}).wilayah_baris)) + ' baris penjualan tidak bisa dipetakan ke negara mana pun.</li>'
      ].join('');
    }

    // Siapkan filter penjelajah
    var selTahun = document.getElementById('filter-tahun-jelajah');
    var selKat = document.getElementById('filter-kat-jelajah');
    var selNeg = document.getElementById('filter-neg-jelajah');
    (A.per_tahun || []).forEach(function(t) {
      if (selTahun) { var o = document.createElement('option'); o.value = t.tahun; o.textContent = t.tahun; selTahun.appendChild(o); }
    });
    (A.kategori || []).forEach(function(k) {
      if (selKat) { var o = document.createElement('option'); o.value = k.kategori; o.textContent = k.kategori; selKat.appendChild(o); }
    });
    (A.wilayah || []).forEach(function(w) {
      if (selNeg) { var o = document.createElement('option'); o.value = w.kode_negara; o.textContent = w.nama_negara; selNeg.appendChild(o); }
    });

    // Muat penjelajah pesanan
    muatPesanan();
  }).catch(function(err) {
    console.error('Gagal muat analisis:', err);
    var banner = document.getElementById('banner');
    if (banner) { banner.classList.add('on'); banner.textContent = 'Gagal memuat data analisis dari backend: ' + esc(err.message); }
  });
};

// ---------- Hitung turunan ----------
var turunanPromoDiskon = function(A) {
  return (A.promosi || []).slice().sort(function(a, b) { return (b.diskon || 0) - (a.diskon || 0); })[0] || {};
};
var hitungTurunan = function(A) {
  var d = {};
  var neg = (A.negara || A.wilayah || []);
  d.negara_top3 = neg.slice(0, 3).reduce(function(s, n) { return s + (n.porsi || 0); }, 0);
  var mulai = (A.kategori_mulai || []).find(function(k) { return k.kategori === 'Accessories'; });
  d.mulai_aks = mulai ? mulai.mulai : null;
  var kirim = (A.kirim || []);
  var totPes = kirim.reduce(function(s, k) { return s + (k.pesanan || 0); }, 0);
  var tercepat = kirim.slice().sort(function(a, b) { return (a.rata_lama || 0) - (b.rata_lama || 0); })[0];
  var utama = kirim.slice().sort(function(a, b) { return (b.pesanan || 0) - (a.pesanan || 0); })[0];
  d.kirim_tercepat = tercepat || {};
  d.kirim_utama = utama || {};
  d.promo_diskon_terbesar = turunanPromoDiskon(A);
  return d;
};

// ---------- Penjelajah pesanan (server-side pagination) ----------
var muatPesanan = function() {
  var selTahun = document.getElementById('filter-tahun-jelajah');
  var selKat = document.getElementById('filter-kat-jelajah');
  var selNeg = document.getElementById('filter-neg-jelajah');
  var inpCari = document.getElementById('filter-cari-jelajah');
  var params = {
    tahun: selTahun ? selTahun.value : null,
    kategori: selKat ? selKat.value : null,
    negara: selNeg ? selNeg.value : null,
    cari: inpCari ? inpCari.value.trim() : '',
    hal: hal
  };
  window.DW.api('pesanan', params).then(function(d) {
    var info = document.getElementById('jelajah-info');
    var tbody = document.getElementById('tabel-pesanan');
    var pageInfo = document.getElementById('page-info');
    var btnPrev = document.getElementById('btn-prev');
    var btnNext = document.getElementById('btn-next');
    var maks = Math.max(1, Math.ceil((d.total || 0) / (d.per_hal || 20)));
    if (info) info.textContent = fmtBil(d.total || 0) + ' pesanan cocok dengan saringan.';
    if (pageInfo) pageInfo.textContent = 'Halaman ' + d.hal + ' dari ' + maks;
    if (btnPrev) btnPrev.disabled = d.hal <= 1;
    if (btnNext) btnNext.disabled = d.hal >= maks;
    if (tbody) {
      var rows = (d.rows || []);
      tbody.innerHTML = rows.length
        ? rows.map(function(r) {
            return '<tr>' +
              '<td class="font-mono text-sm">' + esc(r.nomor_pesanan) + '</td>' +
              '<td class="text-sm">' + fmtTgl(r.tanggal) + '</td>' +
              '<td class="text-sm">' + esc(r.negara) + '</td>' +
              '<td class="text-sm">' + esc(r.kategori_dominan || '–') + '</td>' +
              '<td class="text-right text-sm font-mono n">' + fmtBil(r.baris) + '</td>' +
              '<td class="text-right text-sm font-mono n">' + fmtBil(r.unit) + '</td>' +
              '<td class="text-right text-sm font-mono n">' + fmtUsd(r.nilai) + '</td>' +
              '</tr>';
          }).join('')
        : '<tr><td colspan="7" class="text-slate-500" style="text-align:center;padding:1.5rem">Tidak ada pesanan yang cocok.</td></tr>';
    }
  }).catch(function(err) {
    console.error('Gagal muat penjelajah:', err);
  });
};

// ---------- Event listener ----------
document.addEventListener('DOMContentLoaded', function() {
  muat();

  var selTahun = document.getElementById('filter-tahun-jelajah');
  var selKat = document.getElementById('filter-kat-jelajah');
  var selNeg = document.getElementById('filter-neg-jelajah');
  var inpCari = document.getElementById('filter-cari-jelajah');
  var btnReset = document.getElementById('btn-reset-jelajah');
  var btnPrev = document.getElementById('btn-prev');
  var btnNext = document.getElementById('btn-next');

  [selTahun, selKat, selNeg].forEach(function(s) {
    if (s) s.onchange = function() { hal = 1; muatPesanan(); };
  });
  if (inpCari) {
    inpCari.oninput = function() { clearTimeout(tunda); tunda = setTimeout(function() { hal = 1; muatPesanan(); }, 300); };
  }
  if (btnReset) {
    btnReset.onclick = function() {
      if (selTahun) selTahun.value = '';
      if (selKat) selKat.value = '';
      if (selNeg) selNeg.value = '';
      if (inpCari) inpCari.value = '';
      hal = 1;
      muatPesanan();
    };
  }
  if (btnPrev) btnPrev.onclick = function() { hal--; muatPesanan(); };
  if (btnNext) btnNext.onclick = function() { hal++; muatPesanan(); };

  // Simulasi narasi basi
  var btnSim = document.getElementById('btn-simulasi');
  if (btnSim) {
    btnSim.onclick = function() {
      if (A && A.banding) A.banding.naik = -Math.abs(A.banding.naik);
      if (A && A.ytd) A.ytd.naik = -Math.abs(A.ytd.naik);
      var M = Object.assign({}, A, {
        kat: Object.fromEntries((A.kategori || []).map(function(k) { return [k.kategori, k]; })),
        d: hitungTurunan(A)
      });
      isiNarasi(M);
    };
  }
});

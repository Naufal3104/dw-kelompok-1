<%@ page session="true" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%-- Dibuat oleh buat_query.py dari queries.json. Jangan diedit langsung. --%>
<%-- embed=1: dipakai saat ditanam lewat <iframe> di dashboard utama. Header/nav disembunyikan. --%>
<% boolean embed = true;
   String embedQs = embed ? "&embed=1" : ""; %>
<%-- redirect ke dw-dashboard dihapus --%>
<!doctype html>
<html lang="id" class="h-full">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>OLAP View - DW Kelompok 1</title>
  <% if (!embed) { %>
  <%-- Non-embed (layar penuh): pakai persis CSS dashboard utama supaya navbar/header identik --%>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/output.css?v=2">
  <% } %>
  <link rel="stylesheet" type="text/css" href="dw-theme.css?v=4">
  <% if (embed) { %>
  <style>body { margin: 0; background: transparent; } .dw-main { padding: 14px; }</style>
  <% } %>
</head>
<body class="<%= embed ? "" : "h-full flex flex-col min-h-screen" %>">
  <% if (!embed) { %>
  <%-- Navbar IDENTIK dengan index.html dashboard --%>
  <nav id="global-nav" class="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-ink-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <div class="flex items-center gap-4">
          <a href="/" class="flex items-center gap-2">
            <div class="w-8 h-8 bg-copper-600 border-2 border-ink-500 flex items-center justify-center font-mono font-bold text-xs shadow-brutal">
              DW
            </div>
            <span class="text-xl font-display font-bold text-ink-50 tracking-tight">DW Kelompok 1</span>
          </a>
          <nav class="hidden md:flex items-center gap-1 bg-ink-800 p-1 rounded-lg border border-ink-700 shadow-brutal">
            <a href="/" class="nav-item">Dashboard</a>
            <a href="/analysis.html" class="nav-item">Analysis</a>
            <a href="/olap/index.jsp" class="nav-item active">OLAP View</a>
          </nav>
        </div>
        <div class="flex items-center gap-3">
          <span class="hidden sm:block text-sm text-ink-400 font-mono">Penjualan Reseller &nbsp;|&nbsp; v2.0</span>
          <div class="w-1 h-1 bg-copper-500 rounded-full animate-pulse"></div>
        </div>
      </div>
    </div>
  </nav>
  <% } %>
  <main class="<%= embed ? "dw-main" : "flex-1 pt-24 pb-12 px-4 sm:px-6 lg:px-8" %>">
  <div class="<%= embed ? "" : "max-w-7xl mx-auto" %>">
    <% if (!embed) { %>
    <header class="page-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Dashboard</a>
        <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
        <span>OLAP View</span>
      </nav>
      <h1 class="page-title">Pilih query OLAP</h1>
      <p class="page-subtitle">Setiap kartu membuka tabel pivot JPivot untuk satu bagian analisis. Klik query, lalu drill, putar, filter, atau ekspor sesuai kebutuhan.</p>
    </header>
    <% } %>
    <div class="q-grid">
        <%-- KARTU:MULAI --%>
        <a class="q-card" href="view.jsp?query=waktu<%= embedQs %>">
          <span class="q-badge">Waktu</span>
          <h3>Penjualan per waktu</h3>
          <p>Nilai penjualan, jumlah pesanan, dan margin perusahaan per tahun. Klik + pada tahun untuk turun ke semester, kuartal, dan bulan.</p>
        </a>
        <a class="q-card" href="view.jsp?query=produk<%= embedQs %>">
          <span class="q-badge">Produk</span>
          <h3>Penjualan dan margin per kategori produk</h3>
          <p>Nilai penjualan, jumlah unit, laba kotor, dan margin perusahaan per kategori. Turun ke subkategori dan produk.</p>
        </a>
        <a class="q-card" href="view.jsp?query=produk_tahun<%= embedQs %>">
          <span class="q-badge">Produk</span>
          <h3>Kategori produk per tahun</h3>
          <p>Nilai penjualan tiap kategori dari tahun ke tahun. Cocok untuk melihat kapan aksesoris mulai terjual.</p>
        </a>
        <a class="q-card" href="view.jsp?query=reseller<%= embedQs %>">
          <span class="q-badge">Reseller</span>
          <h3>Penjualan per tipe bisnis reseller</h3>
          <p>Nilai penjualan, laba kotor reseller, margin reseller, dan rata-rata nilai order per tipe bisnis. Turun ke reseller perorangan.</p>
        </a>
        <a class="q-card" href="view.jsp?query=sales_person<%= embedQs %>">
          <span class="q-badge">Sales Person</span>
          <h3>Kinerja sales person</h3>
          <p>Nilai penjualan dan jumlah pesanan per sales person, seluruh periode. Pindahkan Waktu ke filter lewat navigator untuk melihat periode tertentu.</p>
        </a>
        <a class="q-card" href="view.jsp?query=wilayah<%= embedQs %>">
          <span class="q-badge">Wilayah</span>
          <h3>Penjualan per negara</h3>
          <p>Nilai penjualan dan jumlah pesanan per negara. Turun ke wilayah penjualan.</p>
        </a>
        <a class="q-card" href="view.jsp?query=promosi<%= embedQs %>">
          <span class="q-badge">Promosi</span>
          <h3>Penjualan per jenis promosi</h3>
          <p>Nilai penjualan, jumlah unit, dan jumlah pesanan per jenis promosi. Turun ke nama promosi.</p>
        </a>
        <a class="q-card" href="view.jsp?query=kirim<%= embedQs %>">
          <span class="q-badge">Metode Kirim</span>
          <h3>Penjualan dan pesanan per metode kirim</h3>
          <p>Nilai penjualan dan jumlah pesanan per metode pengiriman.</p>
        </a>
        <%-- KARTU:SELESAI --%>
    </div>
  </div>
  </main>
</body>
</html>

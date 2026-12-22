<%@ page session="true" contentType="text/html; charset=UTF-8" %>
<%@ taglib uri="http://www.tonbeller.com/jpivot" prefix="jp" %>
<%@ taglib uri="http://www.tonbeller.com/wcf" prefix="wcf" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jstl/core" %>

<%-- embed=1: dipakai saat ditanam lewat <iframe> di dashboard utama.
     Header, breadcrumb, dan judul JPivot disembunyikan; hanya toolbar + tabel pivot yang tersisa. --%>
<% boolean embed = true; // always embed mode
   String qid = request.getParameter("query");
   String embedQs = embed ? "&embed=1" : ""; %>
<%-- redirect ke dw-dashboard dihapus --%>

<html lang="id" class="h-full">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OLAP View | DW Kelompok 1</title>
  <% if (false) { // disabled %>
  <%-- Non-embed (layar penuh): pakai persis CSS dashboard utama (Tailwind output.css
       + Google Fonts) supaya navbar/header identik, bukan bikin tema sendiri. --%>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/output.css?v=2">
  <% } %>
  <link rel="stylesheet" type="text/css" href="jpivot/table/mdxtable.css">
  <link rel="stylesheet" type="text/css" href="jpivot/navi/mdxnavi.css">
  <link rel="stylesheet" type="text/css" href="wcf/form/xform.css">
  <link rel="stylesheet" type="text/css" href="wcf/table/xtable.css">
  <link rel="stylesheet" type="text/css" href="wcf/tree/xtree.css">
  <!-- Override tema: dimuat SETELAH CSS asli supaya menang -->
  <link rel="stylesheet" type="text/css" href="dw-theme.css?v=4">
  <% if (embed) { %>
  <style>body { margin: 0; background: transparent; }</style>
  <% } %>
</head>
<body class="<%= embed ? "" : "h-full flex flex-col min-h-screen" %>">

<% if (false) { // disabled %>
<%-- Navbar IDENTIK dengan index.html dashboard: markup dan class sama persis,
     supaya halaman ini terasa menyatu, bukan aplikasi sendiri. --%>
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

<main class="<%= embed ? "" : "flex-1 pt-24 pb-12 px-4 sm:px-6 lg:px-8" %>">
<div class="<%= embed ? "" : "max-w-7xl mx-auto" %>">

  <%-- Memuat WEB-INF/queries/<id>.jsp lewat parameter ?query= --%>
  <wcf:include id="include01" httpParam="query" prefix="/WEB-INF/queries/" suffix=".jsp"/>
  <c:if test="${query01 == null}">
    <jsp:forward page="/index.jsp"/>
  </c:if>

  <% if (false) { // disabled %>
  <header class="page-header">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Dashboard</a>
      <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      <a href="/analysis.html#<c:out value="${bagian01}"/>">Analysis</a>
      <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      <a href="/olap/index.jsp">OLAP View</a>
      <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      <span><c:out value="${title01}"/></span>
    </nav>
    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div>
        <h1 class="page-title" style="font-size:2.25rem;"><c:out value="${title01}"/></h1>
        <p class="page-subtitle" style="font-size:1rem;"><c:out value="${desc01}"/></p>
        <p class="text-sm mt-2">
          <a href="/analysis.html#<c:out value="${bagian01}"/>" class="text-copper-400 hover:text-copper-300 font-semibold">&larr; Lihat narasi di bagian <c:out value="${bagian01}"/> pada laman Analysis</a>
        </p>
      </div>
    </div>
  </header>
  <% } else { %>
  <div style="padding:10px 14px 8px;font-family:'JetBrains Mono',monospace;font-size:0.8rem;color:#b45309;border-bottom:1px solid #e2e8f0;margin-bottom:10px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;">
    <span><c:out value="${title01}"/></span>
    <span>
      <a id="link-analysis" href="/analysis.html#<c:out value="${bagian01}"/>" target="_top" style="color:#b45309;font-weight:700;text-decoration:none;">&larr; Lihat narasi di bagian <c:out value="${bagian01}"/> pada laman Analysis</a>
      &nbsp;&middot;&nbsp;
      <a href="index.jsp?embed=1" style="color:#64748b;text-decoration:none;">Daftar query</a>
    </span>
  </div>
  <% } %>

  <div class="<%= embed ? "" : "chart-card" %>" style="<%= embed ? "background:transparent;border:0;border-radius:0;box-shadow:none;padding:4px 14px 14px;overflow-x:auto;" : "overflow-x:auto;" %>">

    <%-- PENTING: action TANPA query string. query01 sudah tersimpan di session
         lewat wcf:include di atas; kalau parameter query disertakan lagi di sini,
         setiap klik drill akan memuat ulang file query dan membatalkan hasil drill
         (sama seperti testpage.jsp bawaan yang action="testpage.jsp" polos). --%>
    <form action="view.jsp<%= embed ? "?embed=1" : "" %>" method="post">

      <jp:table id="table01" query="#{query01}"/>
      <jp:navigator id="navi01" query="#{query01}" visible="false"/>
      <wcf:form id="mdxedit01" xmlUri="/WEB-INF/jpivot/table/mdxedit.xml" model="#{query01}" visible="false"/>
      <wcf:form id="sortform01" xmlUri="/WEB-INF/jpivot/table/sortform.xml" model="#{table01}" visible="false"/>

      <jp:print id="print01"/>
      <wcf:form id="printform01" xmlUri="/WEB-INF/jpivot/print/printpropertiesform.xml" model="#{print01}" visible="false"/>

      <jp:chart id="chart01" query="#{query01}" visible="false"/>
      <wcf:form id="chartform01" xmlUri="/WEB-INF/jpivot/chart/chartpropertiesform.xml" model="#{chart01}" visible="false"/>
      <wcf:table id="query01.drillthroughtable" visible="false" selmode="none" editable="true"/>

      <%-- toolbar: definisi + render (ini bagian yang tadinya terlewat) --%>
      <wcf:toolbar id="toolbar01" bundle="com.tonbeller.jpivot.toolbar.resources">
        <wcf:scriptbutton id="cubeNaviButton" tooltip="toolb.cube" img="cube" model="#{navi01.visible}"/>
        <wcf:scriptbutton id="mdxEditButton" tooltip="toolb.mdx.edit" img="mdx-edit" model="#{mdxedit01.visible}"/>
        <wcf:scriptbutton id="sortConfigButton" tooltip="toolb.table.config" img="sort-asc" model="#{sortform01.visible}"/>
        <wcf:separator/>
        <wcf:scriptbutton id="levelStyle" tooltip="toolb.level.style" img="level-style" model="#{table01.extensions.axisStyle.levelStyle}"/>
        <wcf:scriptbutton id="hideSpans" tooltip="toolb.hide.spans" img="hide-spans" model="#{table01.extensions.axisStyle.hideSpans}"/>
        <wcf:scriptbutton id="propertiesButton" tooltip="toolb.properties" img="properties" model="#{table01.rowAxisBuilder.axisConfig.propertyConfig.showProperties}"/>
        <wcf:scriptbutton id="nonEmpty" tooltip="toolb.non.empty" img="non-empty" model="#{table01.extensions.nonEmpty.buttonPressed}"/>
        <wcf:scriptbutton id="swapAxes" tooltip="toolb.swap.axes" img="swap-axes" model="#{table01.extensions.swapAxes.buttonPressed}"/>
        <wcf:separator/>
        <wcf:scriptbutton model="#{table01.extensions.drillMember.enabled}" tooltip="toolb.navi.member" radioGroup="navi" id="drillMember" img="navi-member"/>
        <wcf:scriptbutton model="#{table01.extensions.drillPosition.enabled}" tooltip="toolb.navi.position" radioGroup="navi" id="drillPosition" img="navi-position"/>
        <wcf:scriptbutton model="#{table01.extensions.drillReplace.enabled}" tooltip="toolb.navi.replace" radioGroup="navi" id="drillReplace" img="navi-replace"/>
        <wcf:scriptbutton model="#{table01.extensions.drillThrough.enabled}" tooltip="toolb.navi.drillthru" id="drillThrough01" img="navi-through"/>
        <wcf:separator/>
        <wcf:scriptbutton id="chartButton01" tooltip="toolb.chart" img="chart" model="#{chart01.visible}"/>
        <wcf:scriptbutton id="chartPropertiesButton01" tooltip="toolb.chart.config" img="chart-config" model="#{chartform01.visible}"/>
        <wcf:separator/>
        <wcf:scriptbutton id="printPropertiesButton01" tooltip="toolb.print.config" img="print-config" model="#{printform01.visible}"/>
        <wcf:imgbutton id="printpdf" tooltip="toolb.print" img="print" href="./Print?cube=01&amp;type=1"/>
        <wcf:imgbutton id="printxls" tooltip="toolb.excel" img="excel" href="./Print?cube=01&amp;type=0"/>
      </wcf:toolbar>
      <wcf:render ref="toolbar01" xslUri="/WEB-INF/jpivot/toolbar/htoolbar.xsl" xslCache="true"/>

      <c:if test="${query01.result.overflowOccured}">
        <p><strong style="color:#dc2626">Resultset overflow terjadi</strong></p>
      </c:if>

      <%-- navigator, mdx editor, sort/chart/print forms --%>
      <wcf:render ref="navi01" xslUri="/WEB-INF/jpivot/navi/navigator.xsl" xslCache="true"/>
      <c:if test="${mdxedit01.visible}">
        <h3 style="font-family:'Plus Jakarta Sans',sans-serif;">MDX Query Editor</h3>
        <wcf:render ref="mdxedit01" xslUri="/WEB-INF/wcf/wcf.xsl" xslCache="true"/>
      </c:if>
      <wcf:render ref="sortform01" xslUri="/WEB-INF/wcf/wcf.xsl" xslCache="true"/>
      <wcf:render ref="chartform01" xslUri="/WEB-INF/wcf/wcf.xsl" xslCache="true"/>
      <wcf:render ref="printform01" xslUri="/WEB-INF/wcf/wcf.xsl" xslCache="true"/>

      <%-- tabel pivot (ini yang tadinya hilang: tanpa wcf:render, tabel tidak pernah dicetak) --%>
      <div style="margin-top:16px; overflow-x:auto;">
        <wcf:render ref="table01" xslUri="/WEB-INF/jpivot/table/mdxtable.xsl" xslCache="true"/>
      </div>

      <p style="margin-top:10px;">
        <span style="font-family:'JetBrains Mono',monospace;font-size:0.75rem;color:#64748b;">Slicer:</span>
        <wcf:render ref="table01" xslUri="/WEB-INF/jpivot/table/mdxslicer.xsl" xslCache="true"/>
      </p>

      <wcf:render ref="query01.drillthroughtable" xslUri="/WEB-INF/wcf/wcf.xsl" xslCache="true"/>
      <wcf:render ref="chart01" xslUri="/WEB-INF/jpivot/chart/chart.xsl" xslCache="true"/>

    </form>

  </div>

  <% if (false) { // disabled %>
  <footer class="mt-16 pt-8 border-t border-ink-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-400 font-mono">
    <p class="font-mono text-xs">Mondrian OLAP + JPivot &middot; cube <code class="bg-ink-800 px-1.5 py-0.5 rounded text-copper-300">Penjualan Reseller</code> &middot; tabel fakta <code class="bg-ink-800 px-1.5 py-0.5 rounded text-copper-300">fact_penjualan_reseller</code></p>
    <nav class="flex items-center gap-4">
      <a href="/analysis.html" class="text-copper-400 hover:text-copper-300 font-semibold">Lihat Analysis &rarr;</a>
      <a href="/" class="text-copper-400 hover:text-copper-300 font-semibold">Kembali ke Dashboard &rarr;</a>
    </nav>
  </footer>
  <% } %>

</div>
</main>

</body>
</html>

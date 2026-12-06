// config.js — Alamat API dan OLAP view. Dipakai index.html, analysis.html, dan app.js.
window.DW = window.DW || {};

// Backend api.php. Diisi relatif supaya jalan baik di php -S (dev) maupun di belakang nginx (prod).
window.DW.API_BASE = 'api/api.php';

// OLAP view (Tomcat + Mondrian + JPivot), di-proxy nginx ke path /olap/ pada domain
// yang sama dengan dashboard. WAJIB same-origin agar cookie session & <iframe> embed jalan
// (lihat lokasi /olap/ di /etc/nginx/sites-available/dw-dashboard).
window.DW.OLAP_BASE = '/olap/';

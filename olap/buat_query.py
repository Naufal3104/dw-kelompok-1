#!/usr/bin/env python3
"""
buat_query.py | Membuat file query OLAP dari satu daftar (queries.json).

Hasil:
  WEB-INF/queries/<id>.jsp   satu file per query (berisi kata sandi, masuk .gitignore)
  WEB-INF/queries/schema.xml salinan schema.xml pekan 13
  index.jsp                  kartu daftar query diperbarui (di antara penanda KARTU)

Pemakaian:
  cp koneksi.example.json koneksi.json   # lalu isi kata sandi dashboard_ro
  python3 buat_query.py
"""
import html
import json
import re
import shutil
import sys
from pathlib import Path

DIR = Path(__file__).resolve().parent
OUT = DIR / 'WEB-INF' / 'queries'

TEMPLATE = '''<%@ page session="true" contentType="text/html; charset=UTF-8" %>
<%@ taglib uri="http://www.tonbeller.com/jpivot" prefix="jp" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jstl/core" %>
<%-- Dibuat oleh buat_query.py dari queries.json. Jangan diedit langsung. --%>

<jp:mondrianQuery id="query01" jdbcDriver="{driver}"
   jdbcUrl="{url}"
   catalogUri="/WEB-INF/queries/schema.xml"
   jdbcUser="{user}" jdbcPassword="{password}" connectionPooling="false">
{mdx}
</jp:mondrianQuery>

<c:set var="title01" scope="session">{judul}</c:set>
<c:set var="desc01" scope="session">{deskripsi}</c:set>
<c:set var="bagian01" scope="session">{bagian}</c:set>
<c:set var="qid01" scope="session">{id}</c:set>
'''

KARTU = '''        <a class="q-card" href="view.jsp?query={id}<%= embedQs %>">
          <span class="q-badge">{grup}</span>
          <h3>{judul}</h3>
          <p>{deskripsi}</p>
        </a>'''


def main():
    koneksi_file = DIR / 'koneksi.json'
    if not koneksi_file.exists():
        sys.exit('koneksi.json belum ada. Salin dulu: cp koneksi.example.json koneksi.json, lalu isi kata sandinya.')
    k = json.loads(koneksi_file.read_text(encoding='utf-8'))
    queries = json.loads((DIR / 'queries.json').read_text(encoding='utf-8'))

    ids = [q['id'] for q in queries]
    for qid in ids:
        if not re.fullmatch(r'[a-z0-9_]+', qid):
            sys.exit(f'id query tidak valid: {qid!r} (hanya huruf kecil, angka, garis bawah)')
    if len(set(ids)) != len(ids):
        sys.exit('Ada id query yang dobel di queries.json')

    attr = lambda s: html.escape(str(s), quote=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for q in queries:
        (OUT / f"{q['id']}.jsp").write_text(TEMPLATE.format(
            driver=attr(k['jdbcDriver']), url=attr(k['jdbcUrl']),
            user=attr(k['user']), password=attr(k['password']),
            mdx=q['mdx'].replace('&', '&amp;').replace('<', '&lt;'),
            judul=attr(q['judul']), deskripsi=attr(q['deskripsi']),
            bagian=attr(q['bagian']), id=q['id'],
        ), encoding='utf-8')
    shutil.copyfile(DIR / 'schema.xml', OUT / 'schema.xml')

    index = DIR / 'index.jsp'
    teks = index.read_text(encoding='utf-8')
    kartu = '\n'.join(KARTU.format(id=q['id'], grup=attr(q['grup']), judul=attr(q['judul']),
                                   deskripsi=attr(q['deskripsi'])) for q in queries)
    baru, n = re.subn(r'(<%-- KARTU:MULAI --%>\n).*?(\n\s*<%-- KARTU:SELESAI --%>)',
                      lambda m: m.group(1) + kartu + m.group(2), teks, flags=re.S)
    if n != 1:
        sys.exit('Penanda KARTU:MULAI / KARTU:SELESAI tidak ditemukan di index.jsp')
    index.write_text(baru, encoding='utf-8')

    print(f'{len(queries)} query dibuat di {OUT}: {", ".join(ids)}')
    print('index.jsp diperbarui. Langkah berikutnya: salin ke webapps/olap-penjualan (lihat README).')


if __name__ == '__main__':
    main()

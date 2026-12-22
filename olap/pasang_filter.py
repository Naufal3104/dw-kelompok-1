#!/usr/bin/env python3
"""
pasang_filter.py | Mendaftarkan view.jsp ke filter JPivotController di web.xml.

web.xml bawaan mondrian.war hanya memasang filter untuk testpage.jsp. Tanpa langkah
ini, view.jsp gagal dengan EmptyThreadLocalStackException.

Pemakaian:
  python3 pasang_filter.py $CATALINA_HOME/webapps/olap-penjualan
"""
import shutil
import sys
from pathlib import Path

MAPPING = '''
  <filter-mapping>
    <filter-name>JPivotController</filter-name>
    <url-pattern>/view.jsp</url-pattern>
  </filter-mapping>
'''

if len(sys.argv) != 2:
    sys.exit('Pemakaian: python3 pasang_filter.py <folder webapp, mis. $CATALINA_HOME/webapps/olap-penjualan>')
web = Path(sys.argv[1]) / 'WEB-INF' / 'web.xml'
if not web.exists():
    sys.exit(f'{web} tidak ditemukan. Pastikan mondrian.war sudah terekstrak.')

teks = web.read_text(encoding='utf-8')
if '<url-pattern>/view.jsp</url-pattern>' in teks:
    print('Filter untuk view.jsp sudah terpasang. Tidak ada yang diubah.')
    sys.exit(0)

anchor = '<url-pattern>/testpage.jsp</url-pattern>'
pos = teks.find(anchor)
end = teks.find('</filter-mapping>', pos) if pos != -1 else -1
if end == -1:
    sys.exit('filter-mapping untuk testpage.jsp tidak ditemukan di web.xml. Tambahkan filter-mapping view.jsp secara manual.')
end += len('</filter-mapping>')

shutil.copyfile(web, web.with_suffix('.xml.bak'))
web.write_text(teks[:end] + '\n' + MAPPING + teks[end:], encoding='utf-8')
print(f'Filter JPivotController untuk /view.jsp ditambahkan ke {web} (cadangan: web.xml.bak).')

#!/usr/bin/env python3
"""
buat_query.py | Generator file JSP untuk query OLAP dari queries.json.

Penggunaan:
  python3 buat_query.py

Output:
  - WEB-INF/queries/<id>.jsp untuk setiap query di queries.json
  - WEB-INF/queries/queries.json (salinan untuk dibaca index.jsp)
  
File ini membaca koneksi.properties untuk mendapatkan kredensial database.
"""

import json
import os
import sys

# Path relatif dari lokasi script ini
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
QUERIES_FILE = os.path.join(SCRIPT_DIR, 'queries.json')
KONEKSI_FILE = os.path.join(SCRIPT_DIR, 'koneksi.properties')
OUTPUT_DIR = os.path.join(SCRIPT_DIR, 'WEB-INF', 'queries')

def baca_koneksi():
    """Baca koneksi.properties dan kembalikan dict."""
    koneksi = {}
    props_file = os.path.join(SCRIPT_DIR, 'koneksi.properties')
    example_file = os.path.join(SCRIPT_DIR, 'koneksi.example.properties')
    
    if os.path.exists(props_file):
        with open(props_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    koneksi[key.strip()] = value.strip()
    elif os.path.exists(example_file):
        print("PERINGATAN: Menggunakan koneksi.example.properties. Salin ke koneksi.properties dengan password yang benar.")
        with open(example_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    koneksi[key.strip()] = value.strip()
    else:
        print("ERROR: File koneksi.properties tidak ditemukan.")
        sys.exit(1)
    
    return koneksi

def escape_xml(text):
    """Escape karakter khusus XML."""
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')

def buat_jsp(query, koneksi):
    """Buat konten JSP untuk satu query."""
    jsp_id = query['id']
    jdbc_url = koneksi.get('jdbcUrl', '')
    jdbc_driver = koneksi.get('jdbcDriver', 'com.mysql.cj.jdbc.Driver')
    username = koneksi.get('username', 'dashboard_ro')
    password = koneksi.get('password', '')
    
    # Bentuk JDBC URL dengan username dan password untuk JPivot
    # Format: jdbc:mysql://host/db?user=x&password=y
    separator = '&' if '?' in jdbc_url else '?'
    full_jdbc_url = f"{jdbc_url}{separator}user={username}&password={password}"
    
    mdx = query['mdx']
    judul = query['judul']
    deskripsi = query['deskripsi']
    bagian = query['bagian']
    
    jsp_content = f'''<%@ page session="true" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib uri="http://www.tonbeller.com/jpivot" prefix="jp" %>
<%@ taglib uri="http://java.sun.com/jstl/core" prefix="c" %>
<%-- Dibuat oleh buat_query.py dari queries.json. Jangan diedit langsung. --%>

<jp:mondrianQuery id="query01" 
  jdbcDriver="{jdbc_driver}"
  jdbcUrl="{full_jdbc_url}"
  catalogUri="/WEB-INF/queries/schema.xml">
{mdx}
</jp:mondrianQuery>

<c:set var="title" scope="request">{escape_xml(judul)}</c:set>
<c:set var="deskripsi" scope="request">{escape_xml(deskripsi)}</c:set>
<c:set var="bagian" scope="request">{bagian}</c:set>
'''
    return jsp_content

def main():
    # Pastikan direktori output ada
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    # Baca koneksi
    koneksi = baca_koneksi()
    
    # Baca queries.json
    if not os.path.exists(QUERIES_FILE):
        print(f"ERROR: File {QUERIES_FILE} tidak ditemukan.")
        sys.exit(1)
    
    with open(QUERIES_FILE, 'r', encoding='utf-8') as f:
        queries = json.load(f)
    
    print(f"Membuat {len(queries)} file query JSP...")
    
    # Buat file JSP untuk setiap query
    for query in queries:
        query_id = query['id']
        jsp_content = buat_jsp(query, koneksi)
        output_file = os.path.join(OUTPUT_DIR, f"{query_id}.jsp")
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(jsp_content)
        
        print(f"  - {query_id}.jsp")
    
    # Salin queries.json ke WEB-INF/queries/ untuk dibaca index.jsp
    import shutil
    shutil.copy(QUERIES_FILE, os.path.join(OUTPUT_DIR, 'queries.json'))
    
    # Salin schema.xml ke WEB-INF/queries/
    schema_src = os.path.join(SCRIPT_DIR, 'schema.xml')
    schema_dst = os.path.join(OUTPUT_DIR, 'schema.xml')
    if os.path.exists(schema_src):
        shutil.copy(schema_src, schema_dst)
        print(f"  - schema.xml (disalin)")
    
    print(f"\nSelesai! {len(queries)} file query dibuat di {OUTPUT_DIR}")

if __name__ == '__main__':
    main()

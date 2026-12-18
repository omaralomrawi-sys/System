#!/usr/bin/env python3
"""ID Print build.  Usage:
  python3 build.py app        -> dist/id-print.html (single offline file, everything embedded) + dist/web/ (dev tree)
  python3 build.py harness    -> dist/harness.html (src/harness.html + vision modules, for tests)
Source layout: src/index.html (template), src/css/*.css, src/js/order.txt (module order), vendor/ (third-party, see tools/vendor.py).
"""
import base64, os, re, sys, shutil, json
ROOT = os.path.dirname(os.path.abspath(__file__)); os.chdir(ROOT)
OUT = os.environ.get('IDP_OUT', 'dist')  # parallel builds can use their own output dir
def rd(p, mode='r'): return open(p, mode, **({} if 'b' in mode else {'encoding': 'utf-8'})).read()
def esc_script(s): return s.replace('</script', '<\\/script').replace('<!--', '<\\!--')

# lazily loaded binary/text assets: name -> file (embedded as base64 in standalone mode, fetched from vendor/ in web mode)
ASSETS = {
  'opencv.js': 'vendor/opencv.js',
  'tesseract.min.js': 'vendor/tesseract.min.js',
  'tesseract-worker.min.js': 'vendor/tesseract-worker.min.js',
  'tesseract-core-lstm.wasm.js': 'vendor/tesseract-core-lstm.wasm.js',
  'tessdata/ara.traineddata.gz': 'vendor/tessdata/ara.traineddata.gz',
  'tessdata/eng.traineddata.gz': 'vendor/tessdata/eng.traineddata.gz',
  'haarcascade_frontalface_default.xml': 'vendor/haarcascade_frontalface_default.xml',
  'pdf.worker.min.js': 'vendor/pdf.worker.min.js',
  'vision-worker.js': 'src/js/vision/worker.js',
}
# eagerly loaded third-party scripts (small)
LIBS = ['vendor/jspdf.umd.min.js', 'vendor/pdf.min.js', 'vendor/jszip.min.js', 'vendor/UTIF.js']

def font_css():
    out = []
    for sub, rng in (('arabic', 'U+0600-06FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE80-FEFC'),
                     ('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')):
        for w in (400, 600, 700):
            b = base64.b64encode(rd(f'vendor/fonts/ibm-plex-sans-arabic-{sub}-{w}-normal.woff2', 'rb')).decode()
            out.append(f"@font-face{{font-family:'IBM Plex Sans Arabic';font-weight:{w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{rng}}}")
    return '\n'.join(out)

def js_modules(order_file):
    mods = [l.strip() for l in rd(order_file).splitlines() if l.strip() and not l.startswith('#')]
    mods = [m for m in mods if os.path.exists('src/js/' + m) or print('WARN missing module', m)]
    return '\n'.join(f'/* ==== {m} ==== */\n' + rd('src/js/' + m) for m in mods)

def build(template, order_file, out, standalone=True, extra_data=''):
    html = rd(template)
    css = font_css() + '\n' + '\n'.join(rd('src/css/' + f) for f in sorted(os.listdir('src/css')) if f.endswith('.css'))
    html = html.replace('<!--@CSS-->', '<style>\n' + css + '\n</style>')
    libs = ''.join('<script>\n' + esc_script(rd(p)) + '\n</script>\n' for p in LIBS)
    html = html.replace('<!--@LIBS-->', libs)
    assets = ''
    if standalone:
        for name, p in ASSETS.items():
            if os.path.exists(p):
                assets += f'<script type="text/plain" data-asset="{name}">{base64.b64encode(rd(p, "rb")).decode()}</script>\n'
    html = html.replace('<!--@ASSETS-->', assets)
    data = ''
    for p in sorted(os.listdir('src/data')):
        if p.endswith('.json') and not p.endswith('.research.json'):
            data += f'<script type="application/json" data-data="{p}">{esc_script(rd("src/data/" + p))}</script>\n'
    html = html.replace('<!--@DATA-->', data)
    html = html.replace('<!--@JS-->', '<script>\n"use strict";\n' + esc_script(js_modules(order_file)) + '\n</script>')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(html)
    print('built', out, round(len(html) / 1e6, 2), 'MB')

if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'app'
    if what == 'app':
        build('src/index.html', 'src/js/order.txt', OUT + '/id-print.html', True)
        # web/dev tree: assets fetched from vendor/ (serve dist/web with any static server)
        build('src/index.html', 'src/js/order.txt', OUT + '/web/index.html', False)
        if os.path.exists(OUT + '/web/vendor'): shutil.rmtree(OUT + '/web/vendor')
        shutil.copytree('vendor', OUT + '/web/vendor', ignore=shutil.ignore_patterns('fonts'))
        for n, p in ASSETS.items():
            if p.startswith('src/') and os.path.exists(p): shutil.copy(p, OUT + '/web/vendor/' + n)
    elif what == 'harness':
        build('src/harness.html', 'src/js/harness-order.txt', OUT + '/harness.html', True)
        build('src/harness.html', 'src/js/harness-order.txt', OUT + '/web/harness.html', False)

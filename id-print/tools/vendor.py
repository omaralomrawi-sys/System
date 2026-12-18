#!/usr/bin/env python3
"""Populate id-print/vendor from npm packages (run `npm install` first) + the Haar face cascade from opencv-python-headless 4.10."""
import os, shutil, subprocess, sys, glob, zipfile, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
N = 'node_modules'; V = 'vendor'
os.makedirs(V + '/tessdata', exist_ok=True); os.makedirs(V + '/fonts', exist_ok=True)
cp = [(f'{N}/jspdf/dist/jspdf.umd.min.js', 'jspdf.umd.min.js'), (f'{N}/pdfjs-dist/build/pdf.min.js', 'pdf.min.js'), (f'{N}/pdfjs-dist/build/pdf.worker.min.js', 'pdf.worker.min.js'),
      (f'{N}/@techstark/opencv-js/dist/opencv.js', 'opencv.js'), (f'{N}/tesseract.js/dist/tesseract.min.js', 'tesseract.min.js'), (f'{N}/tesseract.js/dist/worker.min.js', 'tesseract-worker.min.js'),
      (f'{N}/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'), (f'{N}/jszip/dist/jszip.min.js', 'jszip.min.js'), (f'{N}/utif/UTIF.js', 'UTIF.js'),
      (f'{N}/@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz', 'tessdata/ara.traineddata.gz'), (f'{N}/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'tessdata/eng.traineddata.gz')]
for a, b in cp: shutil.copy(a, f'{V}/{b}')
for sub in ('arabic', 'latin'):
    for w in (400, 600, 700): shutil.copy(f'{N}/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-{sub}-{w}-normal.woff2', f'{V}/fonts/')
if not os.path.exists(f'{V}/haarcascade_frontalface_default.xml'):
    d = tempfile.mkdtemp(); subprocess.check_call([sys.executable, '-m', 'pip', 'download', 'opencv-python-headless==4.10.0.84', '--no-deps', '-d', d, '-q'])
    z = zipfile.ZipFile(glob.glob(d + '/*.whl')[0]); open(f'{V}/haarcascade_frontalface_default.xml', 'wb').write(z.read('cv2/data/haarcascade_frontalface_default.xml'))
print('vendor ready')

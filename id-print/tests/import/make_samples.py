#!/usr/bin/env python3
"""Synthetic import samples (no real personal data): out/*"""
import os, sys
from PIL import Image, ImageDraw
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, A5, landscape
from reportlab.lib.units import mm
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); os.makedirs(O, exist_ok=True)
def img(w, h, c, txt):
    im = Image.new('RGB', (w, h), c); d = ImageDraw.Draw(im); d.rectangle([5, 5, w-6, h-6], outline='black', width=4); d.text((20, 20), txt, fill='black'); return im
img(640, 400, (200, 220, 255), 'JPG').save(f'{O}/a.jpg', quality=92, dpi=(300, 300))
img(500, 320, (255, 230, 200), 'PNG').save(f'{O}/b.png', dpi=(254, 254))
img(400, 300, (210, 255, 210), 'WEBP').save(f'{O}/c.webp')
img(300, 200, (255, 210, 255), 'BMP').save(f'{O}/d.bmp')
img(200, 120, (255, 255, 180), 'GIF').save(f'{O}/e.gif')
t = [img(600, 400, (255, 200, 200), 'TIF p1'), img(300, 500, (200, 255, 200), 'TIF p2')]
t[0].save(f'{O}/f.tif', save_all=True, append_images=t[1:], compression='tiff_lzw', dpi=(200, 200))
open(f'{O}/bad.jpg', 'wb').write(b'not an image at all')
c = canvas.Canvas(f'{O}/three.pdf')
for size, label in ((A4, 'A4'), (landscape(A5), 'A5L'), ((100*mm, 60*mm), 'CARD')):
    c.setPageSize(size); c.setFont('Helvetica', 20); c.drawString(20, size[1]-40, label); c.rect(10, 10, size[0]-20, size[1]-20); c.showPage()
c.save()
c = canvas.Canvas(f'{O}/hundred.pdf', pagesize=(100*mm, 60*mm))
for i in range(100):
    c.setFont('Helvetica', 16); c.drawString(20, 100, f'page {i+1}'); c.rect(5, 5, 100*mm-10, 60*mm-10); c.showPage()
c.save()
print('samples ok', sorted(os.listdir(O)))

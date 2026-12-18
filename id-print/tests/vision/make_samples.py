#!/usr/bin/env python3
"""Synthetic scene generator for the vision tests.  NO real personal data: every name, number, face and MRZ below is invented.
Writes tests/vision/samples/<name>.jpg|png and tests/vision/samples/gt.json (ground truth: per-scene doc quads, types, sides).

GT quad convention: corners of the UPRIGHT document (TL,TR,BR,BL of the document itself) in scene pixel coordinates.
A document that was placed upside-down therefore has its GT TL at the visual bottom-right.  The detector's returned `quad`
(after orientation) must match this order for the orientation to count as correct.
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import arabic_reshaper
from bidi.algorithm import get_display

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'samples')
FD = '/usr/share/fonts/truetype/dejavu/'
rnd = random.Random(1234); np_rng = np.random.RandomState(1234)

def font(sz, bold=False, mono=False):
    n = 'DejaVuSansMono' if mono else 'DejaVuSans'
    return ImageFont.truetype(FD + n + ('-Bold' if bold else '') + '.ttf', sz, layout_engine=ImageFont.Layout.BASIC)
def ar(t): return get_display(arabic_reshaper.reshape(t))

def text_r(d, xr, y, t, f, fill):      # right-aligned Arabic text
    w = d.textlength(ar(t), font=f); d.text((xr - w, y), ar(t), font=f, fill=fill)
def text_l(d, x, y, t, f, fill): d.text((x, y), t, font=f, fill=fill)

# ---------------------------------------------------------------- faces / card art
def draw_face(w, h, seed=0, skin=(222, 170, 138)):
    """Photographic-ish synthetic face (shaded ellipse, hair, eyes, brows, nose, mouth, shoulders). Haar may or may not fire on it."""
    S = 2; W, H = w * S, h * S
    im = Image.new('RGB', (W, H)); px = np.zeros((H, W, 3), np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    bgc = np.array([170, 190, 215], np.float32); px[:] = bgc * (0.85 + 0.25 * yy[..., None] / H)
    im = Image.fromarray(px.astype(np.uint8)); d = ImageDraw.Draw(im)
    cx, cy = W / 2, H * 0.44
    d.polygon([(0, H), (W * .08, H * .82), (W * .3, H * .74), (W * .7, H * .74), (W * .92, H * .82), (W, H)], fill=(40, 48, 70))
    d.rectangle([cx - W * .09, cy + H * .15, cx + W * .09, cy + H * .34], fill=tuple(int(c * .85) for c in skin))
    fw, fh = W * .27, H * .31
    d.ellipse([cx - fw * 1.05, cy - fh * 1.12, cx + fw * 1.05, cy + fh * .55], fill=(30, 22, 18))      # hair
    for sx in (-1, 1): d.ellipse([cx + sx * fw * 1.0 - W * .035, cy - H * .03, cx + sx * fw * 1.0 + W * .035, cy + H * .09], fill=tuple(int(c * .9) for c in skin))  # ears
    d.ellipse([cx - fw, cy - fh * .95, cx + fw, cy + fh * 1.08], fill=skin)
    # forehead hairline
    d.pieslice([cx - fw * 1.02, cy - fh * 1.05, cx + fw * 1.02, cy - fh * .1], 180, 360, fill=(30, 22, 18))
    d.ellipse([cx - fw * .98, cy - fh * .72, cx + fw * .98, cy + fh * 1.05], fill=skin)
    ey = cy - fh * .12
    for sx in (-1, 1):
        ex = cx + sx * fw * .42
        d.ellipse([ex - W * .045, ey - H * .018, ex + W * .045, ey + H * .018], fill=(245, 245, 245))
        d.ellipse([ex - W * .018, ey - H * .016, ex + W * .018, ey + H * .016], fill=(40, 28, 20))
        d.line([ex - W * .06, ey - H * .05, ex + W * .06, ey - H * .062], fill=(35, 25, 18), width=int(H * .012))   # brow
    d.line([cx, ey + H * .02, cx - W * .012, cy + fh * .35], fill=tuple(int(c * .7) for c in skin), width=int(W * .008))
    d.ellipse([cx - W * .035, cy + fh * .33, cx + W * .035, cy + fh * .4], fill=tuple(int(c * .8) for c in skin))
    d.chord([cx - W * .07, cy + fh * .52, cx + W * .07, cy + fh * .72], 10, 170, fill=(150, 60, 60))
    im = im.filter(ImageFilter.GaussianBlur(1.6 * S / 2))
    a = np.asarray(im).astype(np.float32)
    g = np.exp(-(((xx - cx) / (fw * 1.4)) ** 2 + ((yy - cy - fh * .1) / (fh * 1.5)) ** 2)); a *= (0.8 + 0.2 * g[..., None])
    a += np_rng.normal(0, 3, a.shape)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)

def guilloche(w, h, base, line, seed=0):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = 0.5 + 0.5 * np.sin(xx * 0.035 + 3 * np.sin(yy * 0.012 + seed)) * np.cos(yy * 0.045 + 2 * np.sin(xx * 0.01 + seed))
    k = (np.abs(v - 0.5) < 0.03).astype(np.float32) * 0.5 + 0.5 * (np.sin(xx * 0.02 + yy * 0.02) * 0.5 + 0.5) * 0.25
    base = np.array(base, np.float32); line = np.array(line, np.float32)
    a = base * (1 - k[..., None]) + line * k[..., None]
    grad = np.linspace(1.04, 0.94, w)[None, :, None]
    return Image.fromarray(np.clip(a * grad, 0, 255).astype(np.uint8))

def rounded_mask(w, h, r):
    S = 3; m = Image.new('L', (w * S, h * S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * S - 1, h * S - 1], r * S, fill=255)
    return m.resize((w, h), Image.LANCZOS)

MRZ_NAME = 'TEST<<SAMPLE<<<<<<<<<<<<<<<<<<<<<<<<'
def mrz_td1():
    return ['IDIRQ0000000000<<<<<<<<<<<<<<<', '8001018M3001019IRQ<<<<<<<<<<<6', 'TEST<<SAMPLE<<<<<<<<<<<<<<<<<<']
def mrz_td3():
    return ['P<IRQTEST<<SAMPLE<<<<<<<<<<<<<<<<<<<<<<<<<<', 'A00000000<4IRQ8001018M3001019<<<<<<<<<<<<<<04']

def card_nat_front(W=1011, H=638):
    im = guilloche(W, H, (214, 234, 224), (150, 190, 175), 1); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 86], fill=(24, 94, 70))
    text_r(d, W - 36, 14, 'جمهورية العراق', font(36, True), (255, 255, 255)); text_l(d, 36, 20, 'REPUBLIC OF IRAQ', font(30, True), (255, 255, 255))
    text_r(d, W - 36, 100, 'وزارة الداخلية', font(34, True), (20, 40, 30)); text_l(d, 36, 104, 'MINISTRY OF INTERIOR', font(26, True), (20, 40, 30))
    text_r(d, W - 36, 148, 'بطاقة الهوية الوطنية', font(34, True), (140, 20, 30)); text_l(d, 36, 152, 'NATIONAL ID CARD', font(26, True), (140, 20, 30))
    im.paste(draw_face(280, 350, 1), (40, 230))
    d.rectangle([40, 230, 320, 580], outline=(30, 60, 50), width=3)
    f = font(28)
    for i, (la, lv, ea) in enumerate([('الاسم', 'اسم تجريبي', 'Name'), ('اللقب', 'لقب نموذج', 'Surname'), ('تاريخ الميلاد', '01/01/1980', 'Date of birth'), ('الجنس', 'ذكر', 'Sex')]):
        y = 220 + i * 82
        text_r(d, W - 40, y, la, font(24), (60, 70, 66)); text_l(d, 360, y, ea, font(22), (60, 70, 66))
        text_l(d, 360, y + 30, lv if lv[0].isdigit() else 'SAMPLE ' + str(i), font(30, True), (10, 10, 10))
    text_l(d, 360, 560, '1234 5678 9012', font(34, True, True), (10, 10, 10))
    return im

def card_nat_back(W=1011, H=638):
    im = guilloche(W, H, (222, 232, 214), (160, 185, 150), 2); d = ImageDraw.Draw(im)
    text_r(d, W - 36, 24, 'المديرية العامة للجنسية', font(32, True), (20, 40, 30)); text_l(d, 36, 28, 'GENERAL DIRECTORATE OF NATIONALITY', font(22, True), (20, 40, 30))
    text_r(d, W - 36, 80, 'محل الولادة  بغداد', font(28), (30, 30, 30)); text_l(d, 36, 84, 'Place of birth  BAGHDAD', font(24), (30, 30, 30))
    text_r(d, W - 36, 130, 'فصيلة الدم  O+', font(28), (30, 30, 30)); text_l(d, 36, 134, 'Date of issue  01/01/2020', font(24), (30, 30, 30))
    d.rectangle([36, 190, 200, 330], outline=(60, 60, 60), width=3); text_l(d, 70, 245, 'CHIP', font(30, True), (90, 90, 90))
    for i, ln in enumerate(mrz_td1()):
        text_l(d, 40, 400 + i * 66, ln, font(47, True, True), (15, 15, 15))
    return im

def card_res_front(W=1011, H=638):
    im = guilloche(W, H, (238, 228, 196), (200, 175, 120), 3); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 80], fill=(120, 80, 30))
    text_r(d, W - 36, 12, 'جمهورية العراق', font(36, True), (255, 255, 255)); text_l(d, 36, 18, 'REPUBLIC OF IRAQ', font(28, True), (255, 255, 255))
    text_r(d, W - 36, 98, 'وزارة الداخلية', font(32, True), (40, 30, 10)); text_r(d, W - 36, 150, 'بطاقة السكن', font(40, True), (130, 20, 20))
    text_l(d, 36, 108, 'RESIDENCE CARD', font(28, True), (130, 20, 20))
    im.paste(draw_face(250, 320, 2, (210, 160, 130)), (40, 240)); d.rectangle([40, 240, 290, 560], outline=(80, 60, 30), width=3)
    for i, (la, ea) in enumerate([('رب الأسرة', 'Head of family'), ('المحافظة', 'Governorate'), ('المحلة', 'District')]):
        y = 230 + i * 90; text_r(d, W - 40, y, la, font(26), (60, 50, 30)); text_l(d, 330, y, ea, font(22), (60, 50, 30))
        text_l(d, 330, y + 32, 'SAMPLE ' + str(i), font(30, True), (10, 10, 10))
    return im

def card_res_back(W=1011, H=638):
    im = guilloche(W, H, (240, 232, 204), (205, 180, 125), 4); d = ImageDraw.Draw(im)
    text_r(d, W - 36, 30, 'بطاقة السكن', font(34, True), (130, 20, 20))
    for i, (la, ea) in enumerate([('رقم الدار', 'House no.'), ('الزقاق', 'Alley'), ('المحلة', 'Neighbourhood'), ('عدد أفراد الأسرة', 'Family members')]):
        y = 110 + i * 100; text_r(d, W - 40, y, la, font(28), (50, 40, 20)); text_l(d, 40, y + 4, ea, font(24), (50, 40, 20))
        d.line([40, y + 70, W - 40, y + 70], fill=(120, 100, 60), width=2)
    return im

def card_bank(W=1011, H=638):
    im = guilloche(W, H, (24, 56, 120), (60, 100, 180), 5); d = ImageDraw.Draw(im)
    text_l(d, 50, 40, 'SAMPLE BANK', font(48, True), (255, 255, 255)); text_r(d, W - 50, 44, 'مصرف تجريبي', font(40, True), (255, 255, 255))
    d.rounded_rectangle([60, 190, 190, 290], 14, fill=(215, 185, 80))
    text_l(d, 60, 360, '4000 1234 5678 9010', font(56, True, True), (255, 255, 255))
    text_l(d, 60, 470, 'VALID THRU 12/30', font(30), (235, 235, 235)); text_l(d, 60, 530, 'TEST CARDHOLDER', font(36, True), (255, 255, 255))
    text_l(d, W - 240, 520, 'VISA', font(66, True), (255, 255, 255))
    return im

def card_driving(W=1011, H=638):
    im = guilloche(W, H, (236, 226, 236), (190, 160, 200), 6); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 80], fill=(90, 40, 110))
    text_r(d, W - 36, 14, 'إجازة سوق', font(40, True), (255, 255, 255)); text_l(d, 36, 22, 'DRIVING LICENCE', font(32, True), (255, 255, 255))
    text_r(d, W - 36, 98, 'جمهورية العراق', font(30, True), (40, 20, 50)); text_l(d, 36, 100, 'REPUBLIC OF IRAQ', font(26, True), (40, 20, 50))
    im.paste(draw_face(260, 330, 3, (200, 150, 120)), (40, 200)); d.rectangle([40, 200, 300, 530], outline=(60, 30, 80), width=3)
    for i in range(4): text_l(d, 340, 210 + i * 80, ['Name SAMPLE', 'Class B', 'Issued 2020', 'No 000000'][i], font(30, True), (10, 10, 10))
    return im

def passport_data(W=1476, H=1039):   # 125x88 at ~300dpi
    im = guilloche(W, H, (228, 232, 244), (170, 180, 215), 7); d = ImageDraw.Draw(im)
    text_r(d, W - 50, 30, 'جمهورية العراق', font(48, True), (20, 30, 90)); text_l(d, 50, 36, 'REPUBLIC OF IRAQ', font(40, True), (20, 30, 90))
    text_r(d, W - 50, 100, 'جواز سفر', font(46, True), (20, 30, 90)); text_l(d, 50, 106, 'PASSPORT', font(40, True), (20, 30, 90))
    im.paste(draw_face(380, 480, 4), (50, 190)); d.rectangle([50, 190, 430, 670], outline=(30, 30, 80), width=3)
    for i, (a, v) in enumerate([('Type', 'P'), ('Surname', 'SAMPLE'), ('Given names', 'TEST'), ('Nationality', 'IRAQI'), ('Date of birth', '01 JAN 1980'), ('Sex', 'M')]):
        y = 200 + i * 74; text_l(d, 480, y, a, font(24), (70, 70, 100)); text_l(d, 480, y + 26, v, font(34, True), (10, 10, 10))
    for i, ln in enumerate(mrz_td3()): text_l(d, 36, 850 + i * 76, ln, font(44, True, True), (15, 15, 15))
    return im

def passport_visa_page(W=1476, H=1039):
    im = Image.new('RGB', (W, H), (240, 238, 228)); d = ImageDraw.Draw(im)
    for i in range(10): d.line([60, 120 + i * 90, W - 60, 120 + i * 90], fill=(190, 185, 170), width=2)
    text_l(d, 60, 40, 'OBSERVATIONS', font(30), (120, 110, 100))
    return im

# ---------------------------------------------------------------- scene composition
def persp_coeffs(src, dst):
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B += [u, v]
    return np.linalg.solve(np.array(A, np.float64), np.array(B, np.float64)).tolist()

def place(bg, card, quad, shadow=None, rounded=True):
    """Paste `card` (PIL RGB) on bg so that its corners TL,TR,BR,BL land on `quad` (4 xy).  Returns None."""
    w, h = card.size
    rgba = card.convert('RGBA'); m = rounded_mask(w, h, 36 if rounded else 1); rgba.putalpha(m)
    xs = [p[0] for p in quad]; ys = [p[1] for p in quad]
    x0, y0 = int(max(0, min(xs) - 4)), int(max(0, min(ys) - 4)); x1, y1 = int(min(bg.width, max(xs) + 5)), int(min(bg.height, max(ys) + 5))
    dq = [(px - x0, py - y0) for px, py in quad]
    # supersample 2x for antialiased edges
    SS = 2
    co = persp_coeffs([(0, 0), (w, 0), (w, h), (0, h)], [(px * SS, py * SS) for px, py in dq])
    big = rgba.transform(((x1 - x0) * SS, (y1 - y0) * SS), Image.PERSPECTIVE, co, Image.BICUBIC)
    patch = big.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    if shadow:
        dx, dy, rad, op = shadow
        sh = Image.new('L', bg.size, 0); ImageDraw.Draw(sh).polygon([(px + dx, py + dy) for px, py in quad], fill=int(255 * op))
        sh = sh.filter(ImageFilter.GaussianBlur(rad)); bg.paste(Image.new('RGB', bg.size, (0, 0, 0)), (0, 0), sh)
    bg.paste(patch.convert('RGB'), (x0, y0), patch.getchannel('A'))

def rect_quad(cx, cy, w, h, ang=0.0):
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts]

def rot_order(q, k):           # place the card upside-down etc: k quarter turns (cw) of the corner assignment
    return [q[(i - k) % 4] for i in range(4)]

def a4(dpi=300, noise=2.5):
    W, H = int(210 / 25.4 * dpi), int(297 / 25.4 * dpi)
    a = np.full((H, W, 3), 251, np.float32) + np_rng.normal(0, noise, (H, W, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def desk(W, H, base=(52, 42, 36), vign=0.55, noise=10):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    n1 = np_rng.normal(0, 1, (H // 16 + 2, W // 16 + 2)); n1 = np.asarray(Image.fromarray(n1.astype(np.float32)).resize((W, H), Image.BICUBIC))
    n2 = np_rng.normal(0, 1, (H // 3 + 2, W // 3 + 2)); n2 = np.asarray(Image.fromarray(n2.astype(np.float32)).resize((W, H), Image.BICUBIC))
    v = 1 - vign * (((xx - W / 2) / (W * .7)) ** 2 + ((yy - H / 2) / (H * .7)) ** 2)
    a = np.array(base, np.float32)[None, None, :] * v[..., None] + (n1 * noise * .6 + n2 * noise * .5)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def rot_cards_grid():
    pass

SCENES = {}
GT = {}
def save(name, im, docs, fmt='jpg', note='', **extra):
    fn = f'{name}.{fmt}'
    if fmt == 'jpg': im.save(os.path.join(OUT, fn), quality=88, subsampling=0)
    else: im.save(os.path.join(OUT, fn))
    GT[name] = dict(file=fn, w=im.width, h=im.height, docs=docs, note=note, **extra)
    print('  wrote', fn, im.size, len(docs), 'doc(s)')

TRUE_ASPECT = {('nat_id', None): 1011 / 638, ('res_card', None): 1011 / 638, ('bank_card', None): 1011 / 638, ('driving_lic', None): 1011 / 638, ('passport_e', None): 1476 / 1039, ('passport_e', 'open'): 2952 / 1039, ('paper_a4', None): 297 / 210, ('photo_personal', None): 531 / 413}
def doc(quad, typ, side, decidable=True, **kw):
    kw['aspectLS'] = TRUE_ASPECT.get((typ, side if typ == 'passport_e' else None), TRUE_ASPECT.get((typ, None)))
    return dict(quad=[[round(x, 1), round(y, 1)] for x, y in quad], type=typ, side=side, decidable=decidable, **kw)

def build():
    os.makedirs(OUT, exist_ok=True)
    CW, CH = 1011, 638
    nf, nb, rf, rb = card_nat_front(), card_nat_back(), card_res_front(), card_res_back()

    # 01 card centred in white A4 (scanner, slight noise)
    p = a4(); q = rect_quad(p.width / 2, p.height / 2, CW, CH, 0); place(p, nf, q)
    save('s01_card_centered_a4', p, [doc(q, 'nat_id', 'front')], 'jpg', 'nat_id front centred on white A4 @300dpi')
    # 02 card in the top-left corner, back
    p = a4(); q = rect_quad(60 + CW / 2, 70 + CH / 2, CW, CH, 0.4); place(p, nb, q, shadow=(6, 8, 6, .25))
    save('s02_card_corner', p, [doc(q, 'nat_id', 'back')], 'jpg', 'nat_id back in the page corner, 0.4deg skew, soft shadow')
    # 03 four cards 2x2 on A4
    p = a4(); docs = []
    for (cx, cy, ang, img, t, s) in [(640, 560, 1.2, nf, 'nat_id', 'front'), (1750, 590, -1.0, nb, 'nat_id', 'back'), (640, 1500, -0.8, rf, 'res_card', 'front'), (1750, 1480, 1.5, rb, 'res_card', 'back')]:
        q = rect_quad(cx, cy, CW, CH, ang); place(p, img, q, shadow=(5, 6, 5, .2)); docs.append(doc(q, t, s))
    save('s03_four_cards', p, docs, 'jpg', 'nat front/back + residence front/back, 2x2, small skews')
    # 04 tilted 20deg with shadow
    p = a4(); q = rect_quad(p.width / 2, p.height / 2.2, CW, CH, 20); place(p, rf, q, shadow=(14, 18, 14, .35))
    save('s04_card_tilted20', p, [doc(q, 'res_card', 'front')], 'jpg', 'res_card front tilted 20deg with drop shadow')
    # 05 phone photo, dark desk, perspective + shadow + blur
    D = desk(2400, 1800); q = [(560, 420), (1790, 520), (1870, 1230), (480, 1160)]
    place(D, nf, q, shadow=(24, 30, 26, .55)); D = D.filter(ImageFilter.GaussianBlur(1.1))
    save('s05_perspective_dark', D, [doc(q, 'nat_id', 'front')], 'jpg', 'nat_id front, perspective, dark noisy desk, shadow, slight blur')
    # 06 card rotated 180
    p = a4(); q = rect_quad(p.width / 2, 900, CW, CH, 180); place(p, rf, q)   # TL of the card lands bottom-right
    GTq = q
    save('s06_card_rot180', p, [doc(GTq, 'res_card', 'front')], 'jpg', 'res_card front upside down (180deg)')
    # 07 two adjacent cards (12px gap)
    p = a4(); y = 1100; g = 12
    qa = rect_quad(p.width / 2 - (CW + g) / 2, y, CW, CH, 0); qb = rect_quad(p.width / 2 + (CW + g) / 2, y, CW, CH, 0)
    place(p, nf, qa); place(p, nb, qb)
    save('s07_adjacent_two', p, [doc(qa, 'nat_id', 'front'), doc(qb, 'nat_id', 'back')], 'jpg', 'nat_id front+back side by side, 12px gap')
    # 08 open passport on desk
    D = desk(2600, 1700, base=(70, 84, 96), vign=.4)
    spread = Image.new('RGB', (2952, 1039)); spread.paste(passport_visa_page(), (0, 0)); spread.paste(passport_data(), (1476, 0))
    q = rect_quad(1300, 850, 1900, 669, -7); place(D, spread, q, shadow=(14, 16, 12, .4), rounded=False)
    save('s08_passport_open', D.filter(ImageFilter.GaussianBlur(.8)), [doc(q, 'passport_e', 'open', decidable=False)], 'jpg', 'open passport spread (left visa page + data page), rotated -7deg on bluish desk. passport_e vs passport_old is not separable by evidence -> decidable False')
    # 09 residence front + back stacked
    p = a4(); qa = rect_quad(p.width / 2, 700, CW, CH, 0); qb = rect_quad(p.width / 2, 1600, CW, CH, 0)
    place(p, rf, qa); place(p, rb, qb)
    save('s09_residence_front_back', p, [doc(qa, 'res_card', 'front'), doc(qb, 'res_card', 'back')], 'jpg', 'residence front + back stacked')
    # 10 eight cards of mixed types (2 cols x 4 rows)
    p = a4(); docs = []; imgs = [(nf, 'nat_id', 'front'), (nb, 'nat_id', 'back'), (rf, 'res_card', 'front'), (rb, 'res_card', 'back'), (card_bank(), 'bank_card', None), (card_driving(), 'driving_lic', 'front'), (nf, 'nat_id', 'front'), (rb, 'res_card', 'back')]
    for i, (img, t, s) in enumerate(imgs):
        c, r = i % 2, i // 2; q = rect_quad(60 + CW / 2 + c * (CW + 60) + 40, 70 + CH / 2 + r * (CH + 70), CW, CH, rnd.uniform(-1.2, 1.2)); place(p, img, q, shadow=(4, 5, 4, .18)); docs.append(doc(q, t, s))
    save('s10_eight_cards', p, docs, 'jpg', 'eight cards on one A4 page')
    # 11 A4 text page photographed on dark desk (perspective)
    D = desk(2400, 3000, base=(40, 52, 44), vign=.5); pg = a4(300); d = ImageDraw.Draw(pg)
    text_r(d, pg.width - 160, 200, 'جمهورية العراق', font(60, True), (0, 0, 0)); text_l(d, 160, 210, 'REPUBLIC OF IRAQ  -  SAMPLE LETTER', font(48, True), (0, 0, 0))
    for i in range(30): text_l(d, 160, 380 + i * 80, 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod %d' % i, font(36), (20, 20, 20))
    q = [(300, 260), (2130, 330), (2210, 2760), (210, 2700)]; place(D, pg, q, shadow=(20, 26, 20, .5), rounded=False)
    save('s11_a4_page_on_desk', D, [doc(q, 'paper_a4', None, decidable=False)], 'jpg', 'photographed A4 letter; size is ambiguous without pagePhysicalMm')
    # 12 blank page
    p = a4(); save('s12_blank_page', p, [], 'jpg', 'blank scanner page (noise only)', blank=True)
    # 13 green table, card rotated 90deg (portrait), shadow
    D = desk(2200, 2200, base=(40, 110, 70), vign=.3); qq = rect_quad(1100, 1100, CW, CH, 90); place(D, nb, qq, shadow=(16, 20, 16, .4))
    GT13 = rect_quad(1100, 1100, CW, CH, 90)
    save('s13_card_rot90_green', D, [doc(GT13, 'nat_id', 'back')], 'jpg', 'nat_id back rotated 90deg cw on green table')
    # 14 low-contrast white card on white page (very light card, thin border)
    wc = guilloche(CW, CH, (247, 247, 244), (232, 232, 228), 9); dd = ImageDraw.Draw(wc)
    text_r(dd, CW - 36, 20, 'جمهورية العراق', font(36, True), (60, 60, 60)); text_l(dd, 36, 26, 'REPUBLIC OF IRAQ', font(30, True), (60, 60, 60))
    text_r(dd, CW - 36, 110, 'بطاقة السكن', font(40, True), (80, 80, 80)); text_l(dd, 36, 116, 'RESIDENCE CARD', font(30, True), (80, 80, 80))
    wc.paste(draw_face(250, 320, 5), (40, 220)); dd.rectangle([0, 0, CW - 1, CH - 1], outline=(205, 205, 200), width=2)
    p = a4(); q = rect_quad(p.width / 2, 1500, CW, CH, 3); place(p, wc, q, shadow=(5, 6, 6, .16))
    save('s14_white_card_on_white', p, [doc(q, 'res_card', 'front')], 'jpg', 'near-white card on white page, hairline border + faint shadow (hard case)')
    # 15 personal photo 35x45 on page (face only)
    p = a4(); ph = draw_face(413, 531, 6); q = rect_quad(p.width / 2, 1200, 413, 531, 4); place(p, ph, q, rounded=False)
    save('s15_personal_photo', p, [doc(q, 'photo_personal', None, decidable=False)], 'jpg', 'passport-style photo (synthetic face) on page; Haar may not fire', )
    # 16 blurry low-res card (quality test)
    p = a4(150); q = rect_quad(p.width / 2, p.height / 2, 505, 319, 0); place(p, nf.resize((505, 319), Image.LANCZOS), q); p = p.filter(ImageFilter.GaussianBlur(3.2))
    save('s16_blurry_lowres', p, [doc(q, 'nat_id', 'front', decidable=False)], 'jpg', 'card @150dpi + gaussian blur 3.2 (quality warnings expected)', dpi=150)
    # 17 passport data page single on desk
    D = desk(2200, 1700, base=(120, 100, 80), vign=.35); q = rect_quad(1100, 850, 1476, 1039, 4); place(D, passport_data(), q, shadow=(14, 16, 14, .45), rounded=False)
    save('s17_passport_datapage', D, [doc(q, 'passport_e', None, decidable=False)], 'jpg', 'passport data page, MRZ 2 lines', )
    # 18 bank card + driving licence on dark with perspective (two docs, different types)
    D = desk(2600, 1700, base=(30, 30, 38), vign=.5)
    qa = [(260, 300), (1200, 260), (1230, 880), (240, 900)]; qb = [(1450, 520), (2450, 600), (2400, 1250), (1400, 1180)]
    place(D, card_bank(), qa, shadow=(20, 24, 18, .5)); place(D, card_driving(), qb, shadow=(20, 24, 18, .5))
    save('s18_two_cards_dark', D.filter(ImageFilter.GaussianBlur(.9)), [doc(qa, 'bank_card', None), doc(qb, 'driving_lic', 'front')], 'jpg', 'bank card + driving licence in perspective on dark desk')
    # 19 two cards touching (no gap): seam only
    p = a4(); y = 1100; qa = rect_quad(p.width / 2 - CW / 2, y, CW, CH, 0); qb = rect_quad(p.width / 2 + CW / 2, y, CW, CH, 0)
    place(p, nf, qa, rounded=False); place(p, rb, qb, rounded=False)
    save('s19_touching_cards', p, [doc(qa, 'nat_id', 'front'), doc(qb, 'res_card', 'back')], 'jpg', 'nat front + res back touching edge to edge (0px gap, square corners): hard case, seam only')
    # 20 card tilted 45 degrees
    p = a4(); q = rect_quad(p.width / 2, 1500, CW, CH, 45); place(p, nb, q, shadow=(10, 12, 10, .3))
    save('s20_card_tilted45', p, [doc(q, 'nat_id', 'back')], 'jpg', 'nat back tilted 45deg')
    # 21 scanned letter filling the page: no document border exists -> fullPage fallback expected
    p = a4(); d = ImageDraw.Draw(p)
    text_r(d, p.width - 220, 260, 'جمهورية العراق', font(64, True), (0, 0, 0)); text_l(d, 220, 270, 'SAMPLE LETTER (no card)', font(52, True), (0, 0, 0))
    for i in range(34): text_l(d, 220, 420 + i * 82, 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do %d' % i, font(38), (25, 25, 25))
    save('s21_scanned_letter_fullpage', p, [doc([(0, 0), (p.width, 0), (p.width, p.height), (0, p.height)], 'paper_a4', None, decidable=False)], 'jpg', 'scanned letter page: no border => detector must fall back to full page (fullPage:true)', fullPage=True, pageMm={'w': 210, 'h': 297})
    json.dump(GT, open(os.path.join(OUT, 'gt.json'), 'w'), indent=1)

if __name__ == '__main__':
    only = sys.argv[1:]
    build()

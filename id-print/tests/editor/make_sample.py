import json, math, sys, os
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
W, H = 1600, 1200
cw, ch = 856, 540            # synthetic card, ID-1 ratio
card = Image.new('RGB', (cw, ch), (236, 240, 232)); d = ImageDraw.Draw(card)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 44)
d.rectangle([0, 0, cw - 1, ch - 1], outline=(20, 60, 120), width=8); d.rectangle([30, 30, 250, 300], fill=(90, 120, 160))
d.text((290, 60), 'SYNTHETIC CARD', font=f, fill=(10, 30, 60)); d.text((290, 140), 'NOT A REAL ID', font=f, fill=(10, 30, 60))
for i in range(6): d.rectangle([40 + i * 130, 380, 40 + i * 130 + 100, 470], fill=(200 - i * 20, 60 + i * 25, 90))
ang = 18
rot = card.rotate(ang, expand=True, resample=Image.BICUBIC, fillcolor=(0, 0, 0))
mask = Image.new('L', card.size, 255).rotate(ang, expand=True)
bg = Image.new('RGB', (W, H), (60, 70, 85))
px, py = 420, 260; bg.paste(rot, (px, py), mask)
# corners (TL,TR,BR,BL) after rotation about centre (PIL rotates counter-clockwise)
cx, cy = rot.width / 2, rot.height / 2; a = math.radians(ang)
def tr(x, y):
    x -= cw / 2; y -= ch / 2
    return [px + cx + x * math.cos(a) + y * math.sin(a), py + cy - x * math.sin(a) + y * math.cos(a)]
q = [tr(0, 0), tr(cw, 0), tr(cw, ch), tr(0, ch)]
bg.save(out + '/tilted.jpg', quality=92)
json.dump({'quad': q, 'cw': cw, 'ch': ch, 'W': W, 'H': H}, open(out + '/tilted.json', 'w'))
print(q)

# synthetic pages: top-left 40x40 block colour encodes (type,side) for the MOCK-vision logic test. No personal data.
import sys, os
from PIL import Image, ImageDraw
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
CODES = {'nat_id':10,'res_card':20,'passport_e':30,'driving_lic':40,'vehicle_reg':50}
def page(name, typ, side, seed=0, blank=False):
    im = Image.new('RGB', (600, 400), (250, 250, 250)); d = ImageDraw.Draw(im)
    if not blank:
        d.rectangle([0, 0, 40, 40], fill=(CODES[typ], 100 if side == 'f' else 200 if side == 'b' else 150, 7))
        d.rectangle([60, 60, 540, 340], outline=(30, 30, 30), width=4, fill=(235 - seed * 9, 225, 200 + seed * 3))
        for k in range(8): d.line([80, 90 + k * 28, 300 + seed * 25 + k * 10, 90 + k * 28], fill=(60, 60, 60), width=3)
        d.rectangle([300 + seed * 25, 10, 360 + seed * 25, 50], fill=(0, 0, 0))
        d.ellipse([400, 100, 500, 200], fill=(150 + seed * 10, 120, 100))
    im.save(f'{out}/{name}.png')
page('01_nat_f','nat_id','f',1); page('02_nat_b','nat_id','b',2); page('03_res_f','res_card','f',3); page('04_res_b','res_card','b',4)
page('05_pass','passport_e',None,5); page('06_lic_f','driving_lic','f',6); page('07_lic_b','driving_lic','b',7); page('08_veh_f','vehicle_reg','f',8)
page('09_blank','nat_id','f',0,blank=True)
import shutil; shutil.copy(f'{out}/01_nat_f.png', f'{out}/10_dup_of_1.png')

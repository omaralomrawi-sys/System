from PIL import Image, ImageDraw
import os
o=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out');os.makedirs(o,exist_ok=True)
def mk(name,w,h,col,fmt):
    im=Image.new('RGB',(w,h),col);d=ImageDraw.Draw(im);d.rectangle([0,0,w//2,h//2],fill=(255,255,255));d.line([0,0,w,h],fill=(0,0,0),width=max(2,w//100));im.save(os.path.join(o,name),fmt)
mk('id.jpg',856,540,(200,40,40),'JPEG');mk('res.png',450,286,(40,160,60),'PNG');mk('pass.jpg',1250,880,(40,60,200),'JPEG');mk('big.jpg',2500,1760,(200,150,30),'JPEG')

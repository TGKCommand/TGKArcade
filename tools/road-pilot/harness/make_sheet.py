import sys
from PIL import Image, ImageDraw
d,q,mood,spot,cams,vers,out=sys.argv[1:8]
cams=cams.split(','); vers=vers.split(',')
w,h=480,270
W=Image.new('RGB',(w*len(vers),h*len(cams)+0))
for r,c in enumerate(cams):
    for k,v in enumerate(vers):
        try: im=Image.open(f'{d}/{q}_{mood}_{spot}_{c}_{v}.jpg').resize((w,h))
        except Exception as e: im=Image.new('RGB',(w,h),(40,0,0))
        ImageDraw.Draw(im).text((6,4),f'{v} {c}',fill=(255,255,0)); W.paste(im,(k*w,r*h))
W.save(out,quality=86)

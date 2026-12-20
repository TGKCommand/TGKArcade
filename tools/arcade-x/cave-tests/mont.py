import sys
from PIL import Image,ImageDraw
tag=sys.argv[1]; names=['over','overWide','sideLowA','sideLowM','sideLowB','approach','interior','exit']
W,H=640,360; sh=Image.new('RGB',(W*2,H*4))
for i,n in enumerate(names):
    im=Image.open(f'/tmp/fin/c3_{tag}_{n}.png').convert('RGB').resize((W,H)); ImageDraw.Draw(im).text((6,6),n,fill=(255,255,0)); sh.paste(im,((i%2)*W,(i//2)*H))
sh.save(f'/tmp/fin/sheet_{tag}.png')

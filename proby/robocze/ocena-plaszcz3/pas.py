import sys
from PIL import Image,ImageDraw
T=[75,75]+[120]*6+[135]*4; S=[sum(T[:i]) for i in range(12)]
# seg kobieta(0/1) out crop klatki
seg,w,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
x0,y0,x1,y1=map(int,sys.argv[4].split(','))
F=[int(a) for a in sys.argv[5].split(',')]
W,H=x1-x0,y1-y0
im=Image.new('RGB',(W*len(F),2*H))
for i,f in enumerate(F):
    a=Image.open(f'fr/{S[seg]+f+1:04d}.jpg')
    for r in (0,1):
        im.paste(a.crop((w*424+x0,r*640+y0,w*424+x1,r*640+y1)),(i*W,r*H))
    ImageDraw.Draw(im).text((i*W+4,4),str(f),fill=(255,0,0),font_size=22)
im.save(out)

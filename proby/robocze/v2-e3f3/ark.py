import sys
from PIL import Image, ImageDraw
# ark.py OUT ujecie klatki(,) x0,y0,x1,y1 skala wersje
o,u,k,b,s,w=sys.argv[1:7]
D='/tmp/claude-0/s/999399459739/scratchpad/e3f3/film/'
k=[int(x) for x in k.split(',')]; b=[int(x) for x in b.split(',')]; s=float(s)
W,H=int((b[2]-b[0])*s),int((b[3]-b[1])*s)
w=w.split(',')
im=Image.new('RGB',(W*len(k),H*len(w)))
for r,v in enumerate(w):
  for c,f in enumerate(k):
    t=Image.open(f'{D}{u}-{v}/{f:04d}.jpg').crop(b).resize((W,H),3); ImageDraw.Draw(t).text((3,3),f'{["dzis","cz2","teraz"][int(v)]} {f}',fill=(255,255,0)); im.paste(t,(c*W,r*H))
im.save(o)

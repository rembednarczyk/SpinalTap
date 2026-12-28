# ark.py wyj kol pow 'k|v|kto/ujecie|klatka|x0,y0,x1,y1' ...
import sys
from PIL import Image,ImageDraw
X='.b.png';T='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
out,kol,pow_=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]);L=[]
for a in sys.argv[4:]:
    g,v,u,n,b=a.split('|');b=tuple(map(int,b.split(',')))
    i=Image.open(f'{T}{g}/{v}/{u}/{int(n):04d}{X}').convert('RGB').crop(b);i=i.resize((int(i.width*pow_),int(i.height*pow_)),Image.NEAREST)
    c=Image.new('RGB',(i.width+4,i.height+16),(0,0,0));c.paste(i,(0,14));ImageDraw.Draw(c).text((2,1),f'{g[:8]} {v} {u} {n}',fill=(255,255,0));L.append(c)
W=max(c.width for c in L);H=max(c.height for c in L);r=(len(L)+kol-1)//kol
o=Image.new('RGB',(W*kol,H*r))
for k,c in enumerate(L): o.paste(c,(k%kol*W,k//kol*H))
o.save(out);print(o.size)

# opr.py <out> <kat>...: oprawki Moriego 1,3 / 2 / 3 m powiększone do tej samej skali
import sys,numpy as np
from PIL import Image
sys.path.insert(0,'.')
from miara4 import glowa
R=[]
for v in sys.argv[2:]:
    r=Image.new('RGB',(1500,330)); x=0
    for n in ('m-0','g-mori-20','g-mori-30'):
        try: K,us,m=glowa(f'r4/{v}/cien-{n}.png')
        except Exception as e: continue
        ys,xs=np.where(K==5); cx=xs.mean(); cy=np.percentile(ys,30); s=m['mpx']; c=(int(cx-.085*s),int(cy-.045*s),int(cx+.085*s),int(cy+.065*s))
        r.paste(Image.open(f'r4/{v}/cien-{n}.png').convert('RGB').crop(c).resize((496,321),0),(x,0)); x+=500
    R.append(r)
A=Image.new('RGB',(1500,330*len(R)))
for i,r in enumerate(R): A.paste(r,(0,330*i))
A.save(sys.argv[1])

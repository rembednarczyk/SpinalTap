# r4-okaz.py <wyjscie> <katalog wersji> kto/ujecie ... [-n ile] [-r]: najgorsze klatki, wycinek x6 obok identyfikatorow
import sys
from PIL import Image,ImageDraw
from importlib import import_module
sys.path.insert(0,'.');M=import_module('r4-plamki');import glob
a=sys.argv[1:];n=4
if '-n' in a: i=a.index('-n');n=int(a[i+1]);del a[i:i+2]
typ=a[a.index('-t')+1] if '-t' in a else None
if typ: i=a.index('-t');del a[i:i+2]
rab='-r' in a
if rab:a.remove('-r')
o,R,*U=a;rows=[]
for u in U:
    L=[]
    for p in sorted(glob.glob(f'{R}/{u}/*.jpg')):
        k=[t for t in M.klatka(p[:-4]) if (t[0]==typ if typ else rab or not t[0].endswith('rabek'))]
        if k: L.append((max(t[1] for t in k),p[:-4],max(k,key=lambda t:t[1])))
    L.sort(reverse=True)
    for s,p,t in L[:n]:
        x,y=t[2],t[3];b=(x-30,y-30,x+30,y+30)
        r=[Image.open(p+e).convert('RGB').crop(b).resize((300,300),0) for e in('.jpg','.a.png')]
        c=Image.new('RGB',(604,322));c.paste(r[0],(0,22));c.paste(r[1],(302,22));ImageDraw.Draw(c).text((4,4),f'{u} {p[-4:]} {t}',fill='white');rows.append(c)
W=3;H=-(-len(rows)//W);S=Image.new('RGB',(W*608,max(1,H)*326))
for i,c in enumerate(rows): S.paste(c,(i%W*608,i//W*326))
S.save(o);print(len(rows))

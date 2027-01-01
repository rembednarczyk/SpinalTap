# wl.py: usta i neon z kadrów lokalnych (w3/r3 i w4)
import sys,os,numpy as np
from PIL import Image
sys.path.insert(0,'.')
from miara4 import glowa,neon,usta_okno,czern,skup
for p in sys.argv[1:]:
    K,us,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(int); x0,y0,x1,y1=[max(0,a) for a in usta_okno(K,us,m)]; k=K[y0:y1,x0:x1]; B=czern(R[y0:y1,x0:x1])&np.isin(k,(1,2)); s=skup(B)
    print(p[3:-4],'czern',s[:3],int(B.sum()),'prosto' if m.get('d') else '', {a:(float(b) if not isinstance(b,str) else b) for a,b in neon(K,R).items() if a!='twarz px'} if 'kat' in p else '')

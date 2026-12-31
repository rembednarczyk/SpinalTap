import sys,numpy as np
from PIL import Image
o=sys.argv[1];rows=[]
for b in sys.argv[2:]:
    L=lambda s:np.asarray(Image.open(b+s).convert('RGB')).astype(int)
    a1,a2,p,a3=map(L,('-po1.png','-po2.png','-przed.png','-po3.png'))
    noise=(np.abs(a1-a2).max(2)>0)|(np.abs(a2-a3).max(2)>0)|(np.abs(a1-a3).max(2)>0)
    d=np.minimum(np.abs(p-a2).max(2),np.abs(p-a3).max(2))>0
    real=d&~noise
    print(b.split('/')[-1],'szum',noise.sum(),'stary≠nowy poza szumem',real.sum())
    m=np.zeros_like(a1,dtype=np.uint8);m[...]=(a2*0.4).astype(np.uint8);m[noise]=(255,255,0);m[real]=(255,0,0)
    rows.append(np.hstack([a2.astype(np.uint8),p.astype(np.uint8),m]))
w=max(r.shape[1] for r in rows)
im=Image.fromarray(np.vstack(rows));im.thumbnail((1600,1600));im.save(o)

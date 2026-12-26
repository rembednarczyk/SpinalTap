import sys; sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/p1d-r3/v")
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from an import load
B3=lambda a:nd.uniform_filter(a.astype(float),(3,3,1)) if BL else a.astype(int)
BL=len(sys.argv)>1
G=lambda n:B3(np.asarray(Image.open(n).convert("RGB")))
al=[load(f'out/po-r{k}')[1][...,3] for k in range(5)]
for nm,ks in (('marsz',(0,1,2)),('obrot',(2,3,4))):
    w=np.all([al[k]>=252 for k in ks],0); w[600:]&=True
    for v in ('przed','po'):
        F=[G(f'out/{v}-r{k}.png') for k in ks]; a,b,c=F
        d1=np.abs(b-a).max(2);d2=np.abs(c-b).max(2);bk=np.abs(c-a).max(2)
        print(nm,v,'zm>12 %.2f/%.2f%%'%(100*(d1[w]>12).mean(),100*(d2[w]>12).mean()),'miga %.2f%%'%(100*((d1>12)&(d2>12)&(bk<=6)&w).sum()/w.sum()),end=' ')
        # reszta po dopasowaniu ruchu: bloki 16 px, szukanie całkowite ±24/±6 i najlepsze podpikselowe z błędu
        ga,gb=[x@np.array([.2126,.7152,.0722]) for x in(a,b)]
        res=[]
        for y in range(16,700,16):
            for x in range(32,1232,16):
                if not w[y:y+16,x:x+16].all(): continue
                B=gb[y:y+16,x:x+16]; best=1e9
                for dy in range(-4,5):
                    for dx in range(-26,27):
                        if y+dy<0 or y+dy+17>720: continue
                        e=np.abs(ga[y+dy:y+dy+16,x+dx:x+dx+16]-B).mean() if x+dx>=0 and x+dx+16<=1280 else 1e9
                        if e<best: best=e;bd=(dy,dx)
                # podpiksel
                dy,dx=bd
                for fy in (-.5,0,.5):
                    for fx in (-.5,0,.5):
                        yy,xx=np.mgrid[y+dy+fy:y+dy+fy+16,x+dx+fx:x+dx+fx+16][:, :16,:16]
                        best=min(best,np.abs(nd.map_coordinates(ga,[yy,xx],order=1,mode='nearest')-B).mean())
                res.append(best)
        res=np.array(res); print('reszta śr %.2f med %.2f p90 %.2f (bloków %d)'%(res.mean(),np.median(res),np.percentile(res,90),len(res)))

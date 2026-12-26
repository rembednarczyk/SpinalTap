import sys; sys.argv=['x']
import numpy as np
from k import raw,img
from scipy import ndimage as nd
Y=np.array([.2126,.7152,.0722]); B3=lambda a:nd.uniform_filter(a,(3,3,1))
al=[raw(f'out/po-R-r{k}-z')[0][...,3] for k in range(5)]
for nm,ks in (('marsz',(0,1,2)),('obrót',(2,3,4))):
    w=np.all([al[k]>=252 for k in ks],0)
    for v in ('bez','z'):
        R=[img(f'out/po-R-r{k}-{v}') for k in ks]; a,b,c=[B3(x) for x in R]
        # względem lokalnej jasności: farba rozjaśnia ciemność, próg bezwzględny mógłby mylić
        d1=np.abs(b-a).max(2);d2=np.abs(c-b).max(2);bk=np.abs(c-a).max(2)
        s='zm>12 %.2f/%.2f%% miga %.3f%%'%(100*(d1[w]>12).mean(),100*(d2[w]>12).mean(),100*((d1>12)&(d2>12)&(bk<=6)&w).sum()/w.sum())
        ga,gb=a@Y,b@Y; res=[];kon=[]
        for y in range(16,700,16):
            for x in range(32,1232,16):
                if not w[y:y+16,x:x+16].all(): continue
                T=gb[y:y+16,x:x+16]; best=1e9
                for dy in range(-4,5):
                    for dx in range(-26,27):
                        if y+dy<0 or y+dy+17>720 or x+dx<0 or x+dx+16>1280: continue
                        e=np.abs(ga[y+dy:y+dy+16,x+dx:x+dx+16]-T).mean()
                        if e<best: best=e;bd=(dy,dx)
                dy,dx=bd
                for fy in (-.5,-.25,0,.25,.5):
                    for fx in (-.5,-.25,0,.25,.5):
                        yy,xx=np.mgrid[0:16,0:16]; best=min(best,np.abs(nd.map_coordinates(ga,[yy+y+dy+fy,xx+x+dx+fx],order=1,mode='nearest')-T).mean())
                res.append(best); kon.append(T.std())
        res=np.array(res);kon=np.array(kon); print(nm,v,s,'reszta śr %.2f med %.2f p90 %.2f; reszta/kontrast bloku %.3f (bloków %d)'%(res.mean(),np.median(res),np.percentile(res,90),res.mean()/kon.mean(),len(res)))

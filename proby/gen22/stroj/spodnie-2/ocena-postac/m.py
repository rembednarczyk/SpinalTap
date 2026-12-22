import sys;sys.dont_write_bytecode=True
sys.path[:0]=['..','../../../seki/po']
import numpy as np
from pokaz import *
from PIL import Image
a=Image.open('t/dal3.png').convert('RGB');b=Image.open('t/dal10.png').convert('RGB');print(a.size,b.size)
b=b.resize((b.width*2,b.height*2),0);S=Image.new('RGB',(a.width,a.height+b.height));S.paste(a,(0,0));S.paste(b,(0,a.height));S.save('t/dal.png')
for n in('../wzor/przed','../seki'):
    ps=wczytaj(n+'.vrm');bind=wczytaj(n+'.vrm',{});print(n);D={}
    for p in ps:
        V_=np.asarray(p.P if hasattr(p,'P') else p.V);T=[x for x in vars(p).values() if isinstance(x,np.ndarray) and x.ndim==2 and x.shape[1]==3 and x.dtype.kind=='i'][0];q=V_[np.unique(T)];D.setdefault(p.name if hasattr(p,'name') else p.n,[]).append(q)
    for k,q in D.items():
        q=np.concatenate(q);print(k[-28:],'min',q.min(0).round(3),'max',q.max(0).round(3))
    al=np.concatenate([x for q in D.values() for x in q]);
    top=np.concatenate([x for k,q in D.items() if 'Tops' in k for x in q]);bo=np.concatenate([x for k,q in D.items() if 'Bott' in k for x in q])
    fc=np.concatenate([x for k,q in D.items() if 'Face_00_SKIN' in k for x in q]);print('podbródek',fc[:,1].min().round(3))
    for y in(1.28,1.25,1.22): q=top[abs(top[:,1]-y)<.012];print('barki',y,np.ptp(q[:,0]).round(3))
    pass
    for y in np.arange(.98,.30,-.04):
        q=bo[(abs(bo[:,1]-y)<.012)]
        if len(q)==0: continue
        print('sp',y.round(2),'szer',np.ptp(q[:,0]).round(3),'gł',np.ptp(q[:,2]).round(3),'tył z',q[:,2].max().round(3))
    t=np.concatenate([p.P[np.unique(p.T)] for p in bind if 'Tops' in p.name]);b2=np.concatenate([p.P[np.unique(p.T)] for p in bind if 'Bott' in p.name])
    for y in(1.16,1.10,1.06,1.02,.98,.95): q=t[(abs(t[:,1]-y)<.012)&(abs(t[:,0])<.2)];print('tors bind',y,np.ptp(q[:,0]).round(3),'gł',np.ptp(q[:,2]).round(3),'tył z',q[:,2].max().round(3))
    ac=[p for p in ps if 'Acces' in p.name];q=np.concatenate([p.P[np.unique(p.T)] for p in ac]);k=(q[:,1]<.53+.12)&(q[:,1]>.38);
    if k.any(): print('ochr.',q[k].min(0).round(3),q[k].max(0).round(3))
from PIL import Image as I
W=I.new('L',(1400,900),255)
i=0
for n in('../wzor/przed','../seki'):
    ps=wczytaj(n+'.vrm')
    for a in(0,90,150,180):
        im=cala(ps,a,size=700,ss=1);im=im if isinstance(im,I.Image) else I.fromarray(np.asarray(im)[...,:3].astype(np.uint8));im.save(f't/s{i}.png');i+=1
print(im.size)

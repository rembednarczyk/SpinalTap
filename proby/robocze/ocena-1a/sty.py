import sys,json;W='/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/';sys.path.insert(0,W+'mods/pomiar');sys.path.insert(0,W+'mods')
import numpy as np, warsztat, scena, geometria as g
from warsztat import *
D=json.load(open('poz-dzis.json'));L=json.load(open('poz-latka.json'))
print([ (k.split('/')[-1],list(v)) for k,v in D.items()][:4])
def of(P,s): return next(v for k,v in P.items() if k.endswith(s))
for s in ('ganger.vrm','base-female.vrm'): print(s,'ruch bez plozy identyczny',json.dumps(of(D,s))==json.dumps(of(L,s)))
w=Warsztat(('m','k'))
for kto,b in (('m','ganger.vrm'),('k','base-female.vrm')):
    zd=scena.Scena(w.czysta(kto));zp=scena.Scena(w.ubrana('noga-ploza','seryjny',kto))
    kz=g.kosc_glowna(zd);kp=g.kosc_glowna(zp)
    st=lambda sc,k,s:np.unique(sc.t[np.isin(k[sc.t],('J_Bip_%s_Foot'%s,'J_Bip_%s_ToeBase'%s)).all(1)])
    mod=np.unique(zp.t[g._mod(zp)]);R=st(zp,kp,'R');Lz=st(zd,kz,'L');Rz=st(zd,kz,'R')
    for klip in ('chod','bieg'):
        P={}
        for n,A in (('dzis',D),('latka',L)):
            f=of(A,'noga-ploza-seryjny-%s.vrm'%kto)[klip]
            Q=[np.asarray(zp.poza(k)[0]) for k in f];P[n]=np.array([[q[mod,1].min(),q[R,1].min()] for q in Q])*1e3
        Q=[np.asarray(zd.poza(k)[0]) for k in of(D,b)[klip]];P['zdrowa']=np.array([[q[Lz,1].min(),q[Rz,1].min()] for q in Q])*1e3
        i=slice(0,min(len(v) for v in P.values()))
        for n,v in P.items(): print(kto,klip,n,'L',v[i,0][:36].round().astype(int).tolist(),'\n      nizsza stopa: mediana',round(np.median(v.min(1))),'maks',round(v.min(1).max()))

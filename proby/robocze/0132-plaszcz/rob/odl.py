import json,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
from scipy.spatial import cKDTree
for w in ('kuro','ume'):
    b=wz.body(f'{wz.O}{w}11.vrm'); belt=json.load(open(f'{wz.O}{w}11.json'))['pasek_m']
    f=np.unique(b.t[(b.layer=='plaszcz')&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R'))]); f=f[b.p[f,1]<belt-.02]; low=b.p[f,1]<b.p[f,1].min()+.03
    P=next(iter(json.load(open(f'{wz.O}{w}11.poz.json')).values()))
    for c in ('stanie','chód','bieg','zwrot','siad','kucanie'):
        z=np.load(f'{wz.O}wzor8-{w}/{c}.npz')['p']; a=[];h=[]
        for i in range(0,len(P[c]),5):
            d=cKDTree(z[i]).query(b.posed(P[c][i])[0][f])[0]*100; a.append(d); h.append(d[low])
        a,h=np.concatenate(a),np.concatenate(h); print(w,c,'poly med %.1f p95 %.1f; rabek med %.1f p95 %.1f cm'%(np.median(a),np.percentile(a,95),np.median(h),np.percentile(h,95)))

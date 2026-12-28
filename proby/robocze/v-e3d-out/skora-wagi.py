# czy same nowe wagi (tkanki nieruchome) wypychają skórę przed ubranie; użycie: skora-wagi.py <worktree>
import json,sys,numpy as np
sys.path.insert(0,sys.argv[1]+'/tools/blender/characters')
from tkankicheck import Figura
O='/tmp/claude-0/s/999399459739/scratchpad/v-e3d-out'
d=json.load(open(O+'/pozy30.json'))
for c in 'oyaji sachiko tlum-tega ume'.split():
    a,b=Figura(f'{O}/ciala/{c}-przed.vrm'),Figura(f'{O}/ciala/{c}-po.vrm')
    used=np.unique(b.t); sk=used[~b.cloth[used]]; cov=b.t[b.cloth[b.t].all(1)]
    for F in (a,b): F.skin,F.cover=sk,cov
    side=np.sign(np.median(b.out(b.p))); r={}
    for k,ps in d[f'{O}/ciala/{c}-po.vrm'].items():
        x=[(np.maximum(-side*a.out(a.put(f,False)),0),np.maximum(-side*b.out(b.put(f,True)),0),np.maximum(-side*b.out(b.put(f,False)),0)) for f in ps[::4]]
        r[k]=tuple(round(max(float(v.max()) for v in y)*1000,1) for y in ([p-q for q,p,_ in x],[p-q for q,_,p in x]))
    print(c,'(wagi same, wagi i ruch; mm ponad plik bez tkanek)',r,flush=True)

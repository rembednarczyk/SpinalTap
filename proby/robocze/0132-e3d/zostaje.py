import json,sys,numpy as np
sys.path.insert(0,sys.argv[1]+'/tools/blender/characters')
from tkankicheck import Figura
O='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d'
d=json.load(open(O+'/pozy30.json'))
for c in 'oyaji sachiko tlum-tega tlum-wysoka ume'.split():
    a,b=Figura(f'{O}/ciala/{c}-przed.vrm'),Figura(f'{O}/ciala/{c}-po.vrm')
    P=d[f'{O}/ciala/{c}-po.vrm']; used=np.unique(b.t)
    print(c,{k:round(max(float(np.linalg.norm(a.put(f,False)-b.put(f,True),axis=1)[used].max()) for f in P[k][::5])*1000,1) for k in ('chod','bieg','siad','kucanie')})

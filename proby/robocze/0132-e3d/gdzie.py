import json,sys,numpy as np
sys.path.insert(0,sys.argv[1]+'/tools/blender/characters')
from tkankicheck import Figura
O='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d'
d=json.load(open(O+'/pozy30.json'))
for c in 'oyaji sachiko'.split():
    a,b=Figura(f'{O}/ciala/{c}-przed.vrm'),Figura(f'{O}/ciala/{c}-po.vrm')
    used=np.unique(b.t); f=d[f'{O}/ciala/{c}-po.vrm']['kucanie'][40]
    e=np.linalg.norm(a.put(f,False)-b.put(f,True),axis=1); 
    for i in used[np.argsort(-e[used])][:6]:
        s=lambda F:[(F.names[j][2:],round(float(w),3)) for j,w in zip(F.j[i],F.w[i]) if w>0]
        print(c,round(e[i]*1000,1),b.cloth[i],b.p[i].round(2),s(a),s(b))
    print((e[used]>.003).sum(),len(used))

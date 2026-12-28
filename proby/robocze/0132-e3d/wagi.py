import sys,numpy as np
sys.path.insert(0,sys.argv[1]+'/tools/blender/characters')
from tkankicheck import Figura
from collections import Counter
O='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d'
for c in 'oyaji tlum-tega'.split():
    a,b=Figura(f'{O}/ciala/{c}-przed.vrm'),Figura(f'{O}/ciala/{c}-po.vrm')
    used=np.zeros(len(b.p),bool); used[np.unique(b.t)]=True
    n=len(b.names)
    def full(f): 
        m=np.zeros((len(f.p),n)); np.add.at(m,(np.arange(len(f.p))[:,None],f.j),f.w); return m
    A,B=full(a),full(b); T=[i for i,x in enumerate(b.names) if x.startswith('J_Tk')]
    for t in T:
        on=used&(B[:,t]>.001); four=(A>1e-4).sum(1)
        w4=np.sort(A,1)[:,-4]
        gone=(A>1e-3)&(B<=1e-6); gone[:,[i for i,x in enumerate(b.names) if '_Bust' in x]]=0
        names=Counter(b.names[k] for i in np.flatnonzero(on) for k in np.flatnonzero(gone[i]))
        print(c,b.names[t],'punktow',on.sum(),'max waga',B[used][:,t].max().round(2),'gubi',(gone.any(1)&on).sum(),'w4>.02',(on&(w4>.02)).sum(),'w tym udzial>.3',(on&(w4>.02)&(B[:,t]>.3)).sum(),names.most_common(5))

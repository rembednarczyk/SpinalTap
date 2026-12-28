# przesunięcie punktów przez same nowe wagi (tkanki nieruchome): ile punktów, gdzie, które kości; użycie: przesuniecia.py <worktree>
import json,sys,numpy as np
from collections import Counter
sys.path.insert(0,sys.argv[1]+'/tools/blender/characters')
from tkankicheck import Figura
O='/tmp/claude-0/s/999399459739/scratchpad/v-e3d-out'
d=json.load(open(O+'/pozy30.json'))
for c in 'oyaji sachiko tlum-tega ume'.split():
    a,b=Figura(f'{O}/ciala/{c}-przed.vrm'),Figura(f'{O}/ciala/{c}-po.vrm')
    P=d[f'{O}/ciala/{c}-po.vrm']; used=np.unique(b.t); worst=np.zeros(len(b.p)); by={}
    for k in ('stanie','chod','bieg','skok','siad','kucanie','zwrot'):
        e=np.zeros(len(b.p))
        for f in P[k][::3]: e=np.maximum(e,np.linalg.norm(a.put(f,False)-b.put(f,True),axis=1))
        by[k]=round(e[used].max()*1000,1); worst=np.maximum(worst,e)
    w=worst[used]*1000
    i=used[np.argmax(worst[used])]
    s=lambda F:[(F.names[j][2:],round(float(x),3)) for j,x in zip(F.j[i],F.w[i]) if x>0]
    print(c,by,'punktow',len(used),{t:int((w>t).sum()) for t in (1,2,3,5,8)},'ubranie>3:',int((w>3)[b.cloth[used]].sum()))
    print('   najgorszy',b.cloth[i],b.p[i].round(2),s(a),s(b)); far=used[w>3]
    if len(far): print('   >3 mm: y',b.p[far,1].min().round(2),b.p[far,1].max().round(2),'z',b.p[far,2].min().round(2),b.p[far,2].max().round(2),'|x|',np.abs(b.p[far,0]).min().round(2),np.abs(b.p[far,0]).max().round(2))

import json,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
from wearcut import nearest
for w in ('kuro','ume'):
    b=wz.body(f'{wz.O}{w}11.vrm'); P=next(iter(json.load(open(f'{wz.O}{w}11.poz.json')).values())); belt=json.load(open(f'{wz.O}{w}11.json'))['pasek_m']
    side=lambda s:(b.layer=='plaszcz')&np.isin(b.piece,('przod_'+s,'plecy_'+s)); L=np.unique(b.t[side('L')]); L=L[b.p[L,1]<belt-.10]; tr=b.t[side('R')]
    for c in P:
        m=[]
        for i in range(0,len(P[c]),5):
            X=b.posed(P[c][i])[0]; f=b.posed(P[c][i])[1]; k,s=nearest(X[L],X,tr,48); at=np.einsum('nk,nkc->nc',s,X[tr[k]]); n=np.cross(X[tr[k][:,1]]-X[tr[k][:,0]],X[tr[k][:,2]]-X[tr[k][:,0]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
            v=X[L]-at; d=(v*n).sum(1); off=np.linalg.norm(v-n*d[:,None],axis=1); d[(off>.002)|(np.abs(d)>.05)]=0; m.append((max(d.max(),0)*100,(d>.001).mean()*100))
        m=np.array(m); print(w,c,'lewa pola przed prawa: max %.1f cm, sr %.1f; punktow max %.1f%%'%(m[:,0].max(),m[:,0].mean(),m[:,1].max()))

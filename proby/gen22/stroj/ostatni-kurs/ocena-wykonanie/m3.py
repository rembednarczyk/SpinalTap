# normalne a geometria w kroku; skóra nad kurtką/pod kurtką; ukryte trójkąty z alfą 0
from m1 import *
from scipy.spatial import cKDTree
m=M(G+'stroj/ostatni-kurs/seki-ostatni-kurs.vrm');D={}
for n,nm,q in m.prims():
    T=m.a(q['indices']).reshape(-1,3).astype(int);D[nm]=(m.a(q['attributes']['POSITION']).astype(float),m.a(q['attributes']['NORMAL']).astype(float),T)
P,N,T=next(v for k,v in D.items() if 'Bottoms' in k)
A=P[T];f=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]);f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-12;c=A.mean(1);n=N[T].mean(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;ang=np.degrees(np.arccos(np.clip((f*n).sum(1),-1,1)))
for nm,k in(('krok y .72-.92, |x|<.06',(np.abs(c[:,0])<.06)&(c[:,1]>.72)&(c[:,1]<.92)),('udo reszta',(c[:,1]<.70)&(c[:,1]>.45))): print(nm,'trójkąty',k.sum(),'kąt normalna-powierzchnia mediana/p90',np.percentile(ang[k],[50,90]).round())
P2,N2,T2=next(v for k,v in D.items() if 'Body' in k);Pt,Nt,Tt=next(v for k,v in D.items() if 'Tops' in k)
u=np.unique(T2);s=P2[u];k=(s[:,1]<1.35)&(s[:,1]>1.0)&(np.abs(s[:,0])<.36);kd=cKDTree(Pt[np.unique(Tt)]);d,_=kd.query(s[k]);print('punkty skóry w obrębie kurtki',k.sum(),'zakres x',s[k][:,0].min().round(3),s[k][:,0].max().round(3),'y',s[k][:,1].min().round(3),s[k][:,1].max().round(3))
b=s[(s[:,1]<.2)];print('punkty skóry stóp w butach',len(b))
# najkrótsza obręcz wszczepu
print('kieszeń skanera / luz')

"""Gdzie góra różni się powyżej talii; rozciągnięcie w celowaniu."""
from pomiar2 import *;from mier import czesci;from pokaz import lr,Ry,Rz
g=lambda o,k:[x for x in o if k in x[1]][0][2:]
def pr(P,T,s,n=1500000): t,b=sample(P,T,n,s);return (P[T[t]]*b[...,None]).sum(1)
a,b_=czesci('wzor/przed.vrm')[1],czesci('ok.vrm')[1];x=pr(*g(a,'Tops'),1);x2=pr(*g(a,'Tops'),2);y=pr(*g(b_,'Tops'),3)
kx,ky=cKDTree(x),cKDTree(y);f=lambda w:(w[:,1]>1.165);d0=kx.query(x2[f(x2)])[0]*1e3;print('szum próbkowania p99',np.percentile(d0,99).round(2),d0.max().round(2))
for nm,q,k in(('stara→nowa',x,ky),('nowa→stara',y,kx)): q=q[f(q)];d=k.query(q,workers=2)[0]*1e3;j=np.argsort(-d)[:4000:500];print(nm,'p99',np.percentile(d,99).round(2),'p99,9',np.percentile(d,99.9).round(2),'max',d.max().round(2),'>3mm %',(d>3).mean()*100,q[j].round(3).tolist())
m=np.diag([-1,1,1])
CEL={**STOI,**{'J_Bip_L_UpperArm':Ry(-70)@Rz(5),'J_Bip_L_LowerArm':Ry(-30)},'J_Bip_R_UpperArm':m@(Ry(-70)@Rz(5))@m,'J_Bip_R_LowerArm':m@Ry(-30)@m}
for n in('wzor/przed.vrm','ok.vrm'):
    v,o=p2.dane(H+n);X=[x for x in o if 'Tops' in x[0]][0];P,T=X[2],X[5];E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])
    for nm,ps in(('celowanie',CEL),('ręce w dół 12°',{**STOI,**lr('UpperArm',Rz(74))})):
        Q=p2.skin(v,X,ps);l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);w=l0>.004;z=l1[w]/l0[w];j=z.argmax();print(n,nm,z.max().round(2),np.percentile(z,99.9).round(2),P[E[w][j,0]].round(3))

"""Porównanie: góra bez zmian ponad talią (odległość powierzchni), ciało pod kurtką, rozciągnięcie krawędzi, tekstury i materiały."""
from pomiar2 import *;from mier import czesci,tul
A,B_='wzor/przed.vrm',sys.argv[1] if len(sys.argv)>1 else 'ok.vrm';va,a=czesci(A);vb,b_=czesci(B_)
print('materiały',[m['name'] for m in va.J['materials']]==[m['name'] for m in vb.J['materials']],len(vb.J['materials']))
def pr(P,T,n=400000): t,b=sample(P,T,n);return (P[T[t]]*b[...,None]).sum(1)
g=lambda o,k:[x for x in o if k in x[1]][0][2:]
for k in('Face_00_SKIN','EyeWhite','EyeIris','Body_00','Bottoms','Accessory','Shoes','Tops','HAIR'):
    (P,T),(Q,U)=g(a,k),g(b_,k);x=pr(P,T);y=pr(Q,U);d=np.r_[cKDTree(y).query(x)[0],cKDTree(x).query(y)[0]];w=np.concatenate([x,y]);s=len(P)==len(Q) and np.array_equal(P,Q);print(k,'identyczne' if s else '',f'mm: p99 {np.percentile(d,99)*1000:.2f} max {d.max()*1000:.2f}')
    if k=='Tops':
        for nm,m in(('powyżej 1,16 m',w[:,1]>1.165),('rękawy',np.abs(w[:,0])>.17),('dół poniżej 0,965',w[:,1]<.965),('przód i tył w talii, |x|<4 cm',(np.abs(w[:,0])<.04)&(w[:,1]<1.15))): print('   ',nm,f'p99 {np.percentile(d[m],99)*1000:.2f} max {d[m].max()*1000:.2f}')
# ciało pod kurtką: odległość ciała od wierzchu i od wewnętrznej strony (grubość 6 mm tylko przy brzegach)
P,T=g(b_,'Tops');B=base()
for y in np.arange(.98,1.17,.02):
    q=tul(P,T,y+.0003);c=tul(B['P'],B['T'],y+.0003);d,i=cKDTree(q).query(c);h=np.arctan2(c[:,1]+.045,np.abs(c[:,0]));print(f'{y:.2f} luz ciało-kurtka: najmniejszy {d.min()*1000:.1f} mm, po bokach (|x|>8 cm) {d[np.abs(c[:,0])>.08].min()*1000:.1f} mm; szerokość ciała {np.ptp(c[:,0])*100:.1f} kurtki {np.ptp(q[:,0])*100:.1f}')
KUC=p2.KUC
from pokaz import lr,Ry
for n in(A,B_):
    v,o=p2.dane(H+n)
    for part in('Tops','HAIR'):
        x=[x for x in o if part in x[0]]
        if not x: continue
        x=x[0];P,T=x[2],x[5];E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])
        for nm,ps in(('STOI',STOI),('wykrok',{**STOI,'J_Bip_L_UpperLeg':Rx(45),'J_Bip_R_UpperLeg':Rx(-30)}),('kucki',KUC),('skręt i pochylenie',{**STOI,'J_Bip_C_Spine':Rx(-25)@Ry(20),'J_Bip_C_Chest':Rz(10)})):
            Q=p2.skin(v,x,ps);l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);w=l0>.004;z=l1[w]/l0[w];j=z.argmax();print(n,part,nm,'max',z.max().round(2),'p99',np.percentile(z,99).round(2),P[E[w][j,0]].round(3))

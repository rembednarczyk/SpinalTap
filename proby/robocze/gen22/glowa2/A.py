import sys,time
from gbr import *
import sculpt as sc,headB as H,headA as G,acc,B
from canvas import Canvas
CA={}
def tex(mode,size=1024):
    if mode not in CA:
        P,N,_=G.geo(snap=mode['snap'] if isinstance(mode,dict) else 1.);cv=G.Flat(hx(B.SKIN));B.paint(cv);B.neck(cv);CA[mode]=cv.bake(G.UVA,G.TS,P,N,size)
    return CA[mode]
def neckpart():
    """Szyja z Body dawcy, przyklejona do rzeźby."""
    C=B.base()
    if 'n' not in CA:
        cv=H.canvas(hx(B.SKIN));B.neck(cv);t_=cv.out(1024);CA['n']=(t_[0],B.deep(t_[1].astype(np.float32),*B.texpos(1024)))
    p=G.J['meshes'][1]['primitives'][0];P=G.cm(G.ACC(p['attributes']['POSITION']).astype(float));T=G.ACC(p['indices']).reshape(-1,3).astype(int);T=T[(P[T][:,:,1]>-10.5).any(1)&(np.abs(P[T][:,:,0])<9.5).all(1)]
    W,T2,_=G.loop(T,P);Q=W@P;u=np.unique(T2);R=Q.copy();R[:,1]=np.interp(Q[:,1],[-10,-2,3,8],[-10,-2.4,1.0,6.0]);a=np.arctan2(Q[:,0],Q[:,2]+2.2);
    cl=H.SK.X[::3,::3].reshape(-1,3);nc=H.SK.N[::3,::3].reshape(-1,3);k=cl[:,1]<7;cl=cl[k];nc=nc[k];from scipy.spatial import cKDTree
    tr=cKDTree(np.stack([np.arctan2(cl[:,0],cl[:,2]+2.2)*5,cl[:,1]],1));i=tr.query(np.stack([a*5,R[:,1]],1))[1];uv=np.stack(np.meshgrid(np.linspace(0,1,H.SK.NU),np.linspace(0,1,H.SK.NV)),-1)[::3,::3].reshape(-1,2)[k][i]
    t=T2[(np.ptp(uv[T2][:,:,0],axis=1)<.5)];return Part('szyja',sc.world(cl[i]-nc[i]*.05),nc[i]*[1,1,-1],H.tuv(uv),t,Mat(CA['n'][0],bias=CA['n'][1],grp=1))
def scalp():
    """Tył głowy dawcy (228 trójkątów) przyklejony promieniami do rzeźby; pod włosami."""
    p=G.J['meshes'][1]['primitives'];P=G.cm(G.ACC(p[0]['attributes']['POSITION']).astype(float));T=G.ACC(p[3]['indices']).reshape(-1,3).astype(int);h=acc.Hair(H.SK.X[::4,::4].reshape(-1,3));d=P-[0,14,-1.2];l=np.degrees(np.arcsin(d[:,0]/np.linalg.norm(d,axis=1)));q=np.degrees(np.arctan2(d[:,1],d[:,2]));q=np.where(q<-90,q+360,q);u=np.unique(T);Q=P.copy();Q[u]=h.pos(l[u]*.98,q[u],-.03);N=acc.nrm(Q,T);N=-N if (N[u]*(Q[u]-acc.C0)).sum()<0 else N
    return Part('tył głowy',sc.world(Q),N*[1,1,-1],None,T,Mat(col=hx(B.SKIN),grp=1))
def ear():
    """Ucho dawcy (288 trójkątów) po podziale, obrócone i zmniejszone."""
    W,T,_=G.loop(G.TE,G.C);u=np.unique(T);P=W@G.C;k=P[:,0]<0;T=T[(P[T][:,:,0]<0).all(1)];c=np.array([-8.2,10.4,-.3]);Q=P-c;a=np.radians(14);x,z=Q[:,0].copy(),Q[:,2].copy();Q[:,0]=x*np.cos(a)-z*np.sin(a);Q[:,2]=x*np.sin(a)+z*np.cos(a);Q=Q*[.82,.95,.95]+[-7.25,10.4,-.75]
    N=acc.nrm(Q,T);
    if (N[np.unique(T)]*(Q[np.unique(T)]-[0,10,0])).sum()<0:N=-N
    return Part('ucho',sc.world(Q),N*[1,1,-1],None,T,Mat(col=hx(B.SKIN),grp=3))
def build(blink=0,aa=0,look=(-.10,-.04),snap=1.,sub=True,hair=True,extras=True):
    C=B.base();P,N,M=G.geo(blink,aa,snap,sub);T=G.TS if sub else G.TF;key=1.
    if 1. not in CA: tex(1.)
    t,b=CA[1.]
    if not sub or snap<1: N=acc.nrm(P,T);N=N*np.sign((N*(P-[0,10,0])).sum())
    ps=[Part('twarz',sc.world(P),N*[1,1,-1],G.UVA if sub else G.UV0,T,Mat(t,bias=b,grp=1))]
    ps+=acc.eyes((sc.EYE[0],sc.EYE[1],sc.EZ+1.47-1.78-.45*blink),1.78,look,hw=1.72)
    mt=np.asarray(__import__('PIL.Image',fromlist=['x']).open('../glowa/tex/04_M00_000_00_FaceMouth_00.png').convert('RGB')).astype(np.float32);mt=np.clip(mt*[.62,.48,.48],0,255).astype(np.uint8);M=M.copy();M[:,2]-=.12;ps.append(Part('jama',sc.world(M),np.tile([0,0,-1.],(len(M),1)),G.UV0,G.TM,Mat(mt,unlit=.85,ink=0,grp=1,cast=False)))
    ps+=[neckpart(),scalp(),ear()]+B.patch()
    if hair: ps+=C['h']
    if extras: ps+=acc.glasses(11.35,ears=(True,False))+acc.implant(1,7.3,C['s'])
    return ps+acc.clothes()
if __name__=='__main__':
    n=sys.argv[1];kw=eval('dict(%s)'%(sys.argv[2] if len(sys.argv)>2 else ''));t=time.time();ps=build(**kw);print('budowa',time.time()-t,{p.name:sum(len(q.T) for q in ps if q.name==p.name) for p in ps if p.name in('twarz','szyja','ucho','jama')},flush=True)
    sheet([render(ps,y,size=620,ss=2) for y in(0,35,90)],3,D+f'A_obieg{n}.png',[f'A obieg {n}: przód','trzy czwarte','bok']);render(ps,0,size=900,h=.27,target=(0,1.605,-.01)).save(D+f'A_obieg{n}_zbl.png');print(time.time()-t)

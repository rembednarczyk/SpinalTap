"""Wariant 2 z dwoma portami na karku (kanon: m3-echo.ink). Osobno od pliku v2.vrm."""
import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[H]
import lib
from ark import *
N0='v2'
ps=load(N0);skin=[p for p in ps if 'SKIN' in p.name and p.P[:,1].max()>1.5][0]
A=np.concatenate([p.P[p.T].mean(1) for p in ps if 'SKIN' in p.name])
def surf(x,y):
    k=(np.abs(A[:,0]-x)<.008)&(np.abs(A[:,1]-y)<.010)&(A[:,2]>0);return A[k][:,2].max() if k.any() else None
print({y:surf(.016,y) for y in(1.36,1.375,1.39,1.40,1.41,1.42,1.43,1.45)})
def lathe(c,n,prof,col,kind='cloth',k=28,**kw):
    n=np.array(n,float);n/=np.linalg.norm(n);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);v=np.cross(n,u);t=np.linspace(0,2*np.pi,k,endpoint=False);P=[];
    for r,h in prof: P.append(c+n*h+r*(np.cos(t)[:,None]*u+np.sin(t)[:,None]*v))
    P=np.concatenate(P);T=[]
    for i in range(len(prof)-1):
        for j in range(k): a,b=i*k+j,i*k+(j+1)%k;T+=[(a,b,a+k),(b,b+k,a+k)]
    P2=P[np.array(T)].reshape(-1,3);T=np.arange(len(P2)).reshape(-1,3);g=np.cross(P2[T][:,1]-P2[T][:,0],P2[T][:,2]-P2[T][:,0]);s=np.sign((g*(P2[T].mean(1)-(c-n*.004))).sum(1));s[s==0]=1;g=g*s[:,None];g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-12
    T=np.where(s[:,None]>0,T,T[:,::-1]);return Part('port',P2.astype(np.float32),np.repeat(g,3,0).astype(np.float32),np.zeros((len(P2),2),np.float32),T.astype(np.int32),Mat(col=col,kind=kind,grp=9,ink=.8,**kw))
def ports(y=1.382,x=.017):
    o=[]
    for sg in(-1,1):
        z0,z1,z2=surf(sg*x,y),surf(sg*x,y+.02),surf(sg*x,y-.02);dy=((z1 or z0)-(z2 or z0))/.04;c=np.array([sg*x,y,z0-.0015]);n=np.array([sg*.28,-dy,1.])
        o+=[lathe(c,n,[(.0092,0),(.0092,.0022),(.0080,.0034),(.0062,.0034),(.0055,.0018)],hx('#c3ccd6')),lathe(c,n,[(.0056,.0016),(.0001,.0012)],hx('#0c1016'),unlit=.8),lathe(c,n,[(.0024,.0012),(.0022,.0030),(.0001,.0030)],hx('#d98a3a'))]
        for a in np.radians([35,90,145,215,270,325]):
            nn=n/np.linalg.norm(n);u=np.cross([0,1,0],nn);u/=np.linalg.norm(u);v=np.cross(nn,u);q=c+(u*np.cos(a)+v*np.sin(a))*.0118-nn*.0004;o.append(lathe(q,nn,[(.0011,0),(.0011,.0014),(.0001,.0016)],hx('#8f5a52'),k=6))
    return o
def bez_tylu(ps,y=1.445,x=.075):
    r=[]
    for p in ps:
        if 'HAIR' in p.name:
            C=p.P[p.T].mean(1);k=(C[:,2]>.02)&(np.abs(C[:,0])<x)&(p.P[p.T][:,:,1].min(1)<y);T=p.T[~k]
            r.append(Part(p.name,p.P,p.N,p.UV,T,p.mat))
        else: r.append(p)
    return r
if __name__=='__main__':
    full=ps+ports();cut=bez_tylu(ps)+ports();I=[];y=1.43
    for q,a,h,l in((full,0,.36,'przód: twarz bez zmian'),(full,150,.36,'tył 3/4, włosy opuszczone'),(cut,180,.20,'tył, dolne włosy odjęte na rysunku'),(cut,148,.20,'tył 3/4, dolne włosy odjęte na rysunku')):
        I.append((render(q,a,size=560,ss=2,h=h,target=(0,y if h<.3 else YC[N0],.02 if h<.3 else -.01)),'2. Pośrodku + dwa porty na karku, '+l))
    sheet([i[0] for i in I],2,H+'arkusz_porty.png',[i[1] for i in I])

"""Wspólne pola i malowanie: tułów, rękawy, nogawki, buty, porty."""
from krawiec import *
S1=np.array([.66,.67,.78]);S2_=np.array([.46,.47,.60])
ACy=curve((.10,1.263),(.30,1.2625),(.46,1.263),(.50,1.264),(.55,1.2615));ACz=curve((.10,.004),(.30,.0015),(.46,-.0045),(.50,-.0085),(.55,-.017))
LCx=curve((0,.047),(.103,.047),(.30,.054),(.52,.057),(.70,.072),(.87,.077));LCz=curve((0,.02),(.10,.030),(.20,.034),(.38,.040),(.50,.016),(.62,.0),(.87,-.002))
def pola():
    b=base();g=grid();return b['F'],g
def rekaw(g,r,ry=None,x0=.10,fald=None):
    X,Y,Z=g;a=np.abs(X);dy=Y-ACy(a);dz=Z-ACz(a);R=r(a).astype(np.float32);q=np.hypot(dy,dz)
    if fald is not None: R=R+fald(X,np.arctan2(dz,dy)).astype(np.float32)
    return smax(q-R,x0-a,.02)
def nogawki(g,rx,rzf,rzb,cx=None,cz=None,top=.86,fald=None,e=2.2):
    X,Y,Z=g;cx=cx or LCx;cz=cz or LCz;o=None
    for s in(-1,1):
        dx=s*X-cx(Y);dz=Z-cz(Y);rz=np.where(dz<0,rzf(Y),rzb(Y));f=0 if fald is None else fald(X,Y,np.arctan2(dx,-dz),s);q=((np.abs(dx)/rx(Y))**e+(np.abs(dz)/rz)**e)**(1/e);t=((q-1)*np.minimum(rx(Y),rz)-f).astype(np.float32);t=smax(t,Y-top,.02);o=t if o is None else np.minimum(o,t)
    return o
class Plotna:
    """Płótna jednej części: kolor, cień (mnożenie) i błysk; przód, tył, rękawy, nogawki."""
    def __init__(s,box,px=2600): s.c=Canvas2(*box,px);s.s=Canvas2(*box,px//2);s.t=Canvas2(*box,px//2)
    los=None
    def fald(s,pts,w,tap=(0,0),k=1):
        if s.los is not None: # nierówno, żeby lewa i prawa strona nie były odbiciem
            r=s.los
            if r.random()<.22: return
            pts=[((np.sign(x)*(.28-abs(x))) if min(abs(q[0]) for q in pts)>.105 else x,y) for x,y in pts] # tył: fałda wychodzi od szwu bocznego
            d=np.array([r.uniform(-.006,.006),r.uniform(-.013,.013)]);p=np.array(pts,float);m=p[0];pts=m+(p-m)*np.array([r.uniform(.75,1.35),r.uniform(.6,1.7)])+d;w=w*r.uniform(.7,1.25)
        (s.s if k==1 else s.t).line(pts,w,(0,0,0),1,tap)
    def plama(s,pts,k=1,sm=True): (s.s if k==1 else s.t).poly(pts,(0,0,0),1,sm)
    def na(s,col,u,w,m=None):
        col=s.c.over(col,u,w,m);z=np.zeros((len(col),3));
        for cv,t in((s.s,S1),(s.t,S2_)):
            a=1-cv.over(np.ones_like(z),u,w,m)[:,:1];col=col*(1-a+a*t)
        return col
def phi_r(P): a=np.abs(P[:,0]);return np.arctan2(P[:,2]-ACz(a),P[:,1]-ACy(a))
RR=.045
class Gora:
    """Malowanie góry: front/back w (x,y), rękawy w (x, kąt*RR); kąt 0 = góra ręki, dodatni = tył."""
    def __init__(s,col,px=2600,ax=lambda y:.124,zc=curve((.8,.0),(.95,-.01),(1.05,-.035),(1.15,-.03),(1.24,0),(1.31,.012)),kraw=.62):
        s.col=hx(col);s.ax=ax;s.zc=zc;s.kraw=kraw;s.f=Plotna((-.24,.24,.72,1.40),px);s.b=Plotna((-.24,.24,.72,1.40),px);s.r={k:Plotna((.09,.56,-.145,.145),px) for k in(-1,1)};s.fun=[];s.szew=True
    def __call__(s,P,N,main):
        x,y,z=P.T;c=np.tile(s.col,(len(P),1));sl=np.abs(x)>s.ax(y);fr=z<s.zc(y)
        for f in s.fun: c=f(c,P,N,sl,fr)
        c=s.f.na(c,x,y,~sl&fr);c=s.b.na(c,x,y,~sl&~fr);w=phi_r(P)*RR
        for k in(-1,1): c=s.r[k].na(c,np.abs(x),w,sl&(np.sign(x)==k))
        if s.szew: c[(np.abs(np.abs(x)-s.ax(y))<.0009)|(~sl&(np.abs(z-s.zc(y))<getattr(s,'bok_w',.0008)))]*=.42
        c[~main]*=s.kraw;return c
def blysk(cv,L,j='#4b4b96',b='#a9b0dc'):
    """Ostre błyski na skórze: jasny klin z cienkim białym rdzeniem."""
    for pts,w,r in L:
        cv.c.line(pts,w,hx(j),taper=(0,0))
        if r: p=spline(pts,10);k=len(p);cv.c.line(p[int(k*.3):int(k*.75)],w*.34,hx(b),taper=(0,0),sm=False)
class Dol:
    """Malowanie spodni: nogawka w (kąt*0.06, y); kąt 0 = przód, dodatni = zewnętrzna strona."""
    def __init__(s,col,cx=None,cz=None,px=2200,kraw=.6): s.col=hx(col);s.cx=cx or LCx;s.cz=cz or LCz;s.kraw=kraw;s.n={k:Plotna((-.20,.20,.0,1.10),px) for k in(-1,1)};s.n[-1].los=np.random.default_rng(11);s.n[1].los=np.random.default_rng(23);s.fun=[];s.szew=True
    def uw(s,P):
        k=np.where(P[:,0]<0,-1,1);return np.arctan2(np.abs(P[:,0])-s.cx(P[:,1]),-(P[:,2]-s.cz(P[:,1])))*.06,P[:,1],k
    def __call__(s,P,N,main):
        u,y,k=s.uw(P);c=np.tile(s.col,(len(P),1))
        for f in s.fun: c=f(c,P,N,u,y,k)
        for q in(-1,1): c=s.n[q].na(c,u,y,k==q)
        if s.szew: c[(np.abs(u-.094)<.0010)|((y>.80)&(np.abs(P[:,0])<.0008))]*=.5
        c[~main]*=s.kraw;return c
def plaski(col,kraw=.6):
    h=hx(col) if isinstance(col,str) else np.array(col);return lambda P,N,main: np.where(main[:,None],h,h*kraw)
_sh={}
def obrys_buta():
    """Obrys podeszwy (x,z) lewej stopy po |x|: z dzisiejszych butów."""
    if 'o' in _sh: return _sh['o']
    v=base()['v'];q=[q for q in v.J['meshes'][1]['primitives'] if 'Shoes' in v.J['materials'][q['material']]['name']][0];P=v.A[q['attributes']['POSITION']][np.unique(v.A[q['indices']])].astype(float);p=P[(P[:,1]<.03)&(P[:,0]>0)][:,[0,2]]
    from scipy.spatial import ConvexHull
    _sh['o']=p[ConvexHull(p).vertices];return _sh['o']
def buty(g,H,podeszwa=.022,luz=.007,szaft=None,czub=.004,sz=.004):
    """But: stopa z luzem, cholewka do wysokości H, płaska podeszwa z obrysu."""
    F,(X,Y,Z)=base()['F'],g;h=obrys_buta();f=inpoly(h)
    sel=(Y[0,:,0]<H+.06);Xs,Ys,Zs=X[:,sel],Y[:,sel],Z[:,sel];o=np.full(X.shape,.2,np.float32);d2=f(np.abs(Xs[:,0]).ravel(),Zs[:,0].ravel()).reshape(Xs[:,0].shape)[:,None,:]
    sole=np.maximum(np.maximum(d2-sz,.0065-np.abs(Xs)),np.maximum(Ys-podeszwa,-Ys)).astype(np.float32);cap=curve((0,.052),(.03,.050),(.05,.044),(.075,.030));ny=Ys/np.maximum(.075+czub,.01)
    top=curve((-.14,.046),(-.11,.056),(-.075,.070),(-.03,.105),(.0,.15),(.01,.3))
    foot=smax(smax((d2+.004)+ .010*ss(.02,.08,Ys),Ys-top(Zs)-czub,.018),-Ys,.002).astype(np.float32);foot=smax(foot,Ys-.13,.01)
    up=nd.gaussian_filter(F[:,sel],1.6)-luz;up=smax(up,.035-Ys,.02);r=smin(foot,up,.022)
    if szaft is not None: r=smin(r,szaft[:,sel],.02)
    r=smax(r,Ys-H-.03,.001);r=smax(r,.0050-np.abs(Xs),.004);o[:,sel]=np.minimum(r,sole);return o
def porty(col='#b9c0c4'):
    """Dwa gniazda na karku, równo ze skórą, niesymetrycznie (jak w porty_po.py), jako część z koloru stałego."""
    v=base()['v'];A=[]
    for m in v.J['meshes'][:2]:
        for q in m['primitives']:
            if 'SKIN' in v.J['materials'][q['material']]['name']: T=v.A[q['indices']].reshape(-1,3);A.append(v.A[q['attributes']['POSITION']][T].mean(1))
    A=np.concatenate(A);R=[]
    def surf(x,y):
        k=(np.abs(A[:,0]-x)<.010)&(np.abs(A[:,1]-y)<.012)&(A[:,2]>0);return A[k][:,2].max() if k.any() else None
    for x,y,r in((-.014,1.390,1.05),(.020,1.374,.88)):
        z=[surf(x,y+d) for d in(0,.018,-.018)];z=[q if q is not None else z[0] for q in z];c=np.array([x,y,z[0]-.0014]);n=np.array([np.sign(x)*.28,-(z[1]-z[2])/.036,1.]);n/=np.linalg.norm(n);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);w=np.cross(n,u);r*=.0088;t=np.linspace(0,2*np.pi,14,endpoint=False);o=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w
        def ring(r0,h0,r1,h1,col,nn):
            P=np.concatenate([c+n*h0+o*r0,c+n*h1+o*r1]);T=[]
            for j in range(14): a,b=j,(j+1)%14;T+=[(a,b,a+14),(b,b+14,a+14)]
            T=np.array(T);N=np.concatenate([o*nn[0]+n*nn[1]]*2);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);s=(f*N[T].mean(1)).sum(1)<0;T[s]=T[s][:,::-1];R.append((P,N,T,hx(col)))
        def disc(r0,h0,col): P=np.concatenate([c+n*h0+o*r0,[c+n*h0]]);T=np.array([(j,(j+1)%14,14) for j in range(14)]);N=np.tile(n,(15,1));f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if (f[0]*n).sum()>0 else T[:,::-1];R.append((P,N,T,hx(col)))
        ring(r*1.02,-.001,r,.0022,col,(1,.2));ring(r,.0022,r*.66,.0024,col,(0,1));disc(r*.67,.0010,'#0c1016');ring(r*.27,.0010,r*.25,.0024,'#8a5524',(1,.1));disc(r*.26,.0024,'#d98a3a')
    P=[];N=[];T=[];C=[];o=0
    for p,n,t,c in R: P.append(p);N.append(n);T.append(t+o);C.append(np.tile(c,(len(p),1)));o+=len(p)
    P=np.concatenate(P);N=np.concatenate(N);T=np.concatenate(T);C=np.concatenate(C);kd=cKDTree(P)
    ix=base()['ix'];W=np.zeros((len(P),base()['W'].shape[1]),np.float32);W[:,ix['J_Bip_C_Neck']]=1
    def paint(Q,M,main):
        # najbliższa część w sensie trójkąta: kolor z barycentrum wierzchołków
        cen=np.concatenate([P[T]*.8+P[T].mean(1,keepdims=True)*.2]);k=cKDTree(cen.reshape(-1,3)).query(Q)[1]//3;return C[T[k,0]]
    return Part('porty','Accessory',(P,N,T,np.ones(len(T),bool)),paint,W,px=2.)
def panel(F,off,regs,n,mat,paint,name,th=.004,px=1.,lo=None,hi=None,minA=1e-5,FN=None):
    """Nakładka: powłoka pola F odsunięta o off (liczba albo pole), przycięta funkcjami regs."""
    f=F-off;return Part(name,mat,shell(f,regs,n,th,lo,hi,minA,FN=FN),paint,px=px)

def denka(K,kolor):
    """Zamknięcie rękawa od środka tuż za łokciem: bez niego kamera FPP patrzy w pustą rurę."""
    ix=base()['ix'];PP=[];TT=[];NN=[];WW=[];o=0
    for s,b in((-1,'L'),(1,'R')):
        x=XE-.004;t=np.linspace(0,2*np.pi,16,endpoint=False);rr=np.linspace(.015,.075,121);R=[]
        for a in t: v=at(K,np.stack([np.full(121,s*x),ACy(x)+rr*np.cos(a),ACz(x)+rr*np.sin(a)],1));R.append(rr[np.nonzero(v<-.003)[0][-1]])
        P=np.concatenate([np.stack([np.full(16,s*x),ACy(x)+R*np.cos(t),ACz(x)+R*np.sin(t)],1),[[s*(x-.004),ACy(x),ACz(x)]]]);T=np.array([(j,(j+1)%16,16) for j in range(16)]);n=np.array([-s,0,0.]);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=T if (f[0]*n).sum()>0 else T[:,::-1]
        PP.append(P);NN.append(np.tile(n,(17,1)));TT.append(T+o);o+=17;w=np.zeros((17,base()['W'].shape[1]),np.float32);w[:,ix[f'J_Bip_{b}_LowerArm']]=.52;w[:,ix[f'J_Bip_{b}_UpperArm']]=.48;WW.append(w)
    T=np.concatenate(TT);c=hx(kolor);return Part('denka rękawów','Tops',(np.concatenate(PP),np.concatenate(NN),T,np.ones(len(T),bool)),lambda P,N,main:np.tile(c,(len(P),1)),np.concatenate(WW))

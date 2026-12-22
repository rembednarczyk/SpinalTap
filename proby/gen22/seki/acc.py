"""Wspólne części obu dróg: ucho, gałki, włosy, okulary, wszczep uszny, ubranie. Wymiary w cm, z w przód."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
import sculpt as sc
from canvas import smooth
from gbr import Part,Mat,hx
ss=sc.ss
def nrm(P,T,flip=None):
    P=np.asarray(P,float);T=np.asarray(T);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n=np.zeros_like(P)
    for k in range(3): np.add.at(n,T[:,k],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def part(name,P,T,mat,UV=None,N=None,out=None,flat=False):
    """Do świata; out: punkt wewnętrzny, od którego normalne mają odchodzić."""
    P=np.asarray(P,float);T=np.asarray(T)
    if flat: P=P[T].reshape(-1,3);UV=None if UV is None else np.asarray(UV)[T].reshape(-1,2);T=np.arange(len(P)).reshape(-1,3)
    n=nrm(P,T) if N is None else N
    if out is not None and ((P-np.asarray(out))*n).sum()<0:n=-n
    return Part(name,sc.world(P),n*[1,1,-1],UV,T,mat)
def grid(nv,nu,wrap=False):
    T=[]
    for i in range(nv-1):
        for j in range(nu if wrap else nu-1): a=i*nu+j;b=i*nu+(j+1)%nu;T+=[[a,b,a+nu],[b,b+nu,a+nu]]
    return np.array(T)
def frame(d,up=(0,1,0)):
    d=np.array(d,float);d/=np.linalg.norm(d);a=np.cross(up,d);a/=np.linalg.norm(a);return a,np.cross(d,a),d
def lathe(name,c,d,prof,mat,n=28,up=(0,1,0),sx=1,flat=False):
    """prof: [(promień, wysokość wzdłuż d)]"""
    a,b,d=frame(d,up);t=np.linspace(0,2*np.pi,n,endpoint=False);P=np.concatenate([np.array(c)+r*(sx*np.cos(t)[:,None]*a+np.sin(t)[:,None]*b)+h*d for r,h in prof]);T=grid(len(prof),n,True)
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);k=(len(prof)//2)
    # ostre krawędzie: osobne normalne na pierścień (podwojone pierścienie w profilu dają kant)
    N=nrm(P,T);ctr=np.array(c)+d*np.mean([h for r,h in prof]);
    if (N*(P-ctr)).sum()<0:N=-N
    return Part(name,sc.world(P),N*[1,1,-1],None,T,mat)
def hard(prof,e=.02):
    o=[]
    for i,p in enumerate(prof):
        o.append(p)
        if 0<i<len(prof)-1:o.append(p)
    return o
def tube(name,pts,r,mat,n=8,sm=6):
    p=smooth(pts,sm) if len(pts)>2 else np.array(pts,float);g=np.gradient(p,axis=0);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;r=np.broadcast_to(r,(len(p),));P=[];N=[];u=np.array([.2,.4,1.]);t=np.linspace(0,2*np.pi,n,endpoint=False)
    for i in range(len(p)):
        a=np.cross(g[i],u);a/=np.linalg.norm(a)+1e-9;b=np.cross(g[i],a);v=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b;P.append(p[i]+v*r[i]);N.append(v)
    return Part(name,sc.world(np.concatenate(P)),np.concatenate(N)*[1,1,-1],None,grid(len(p),n,True),mat)
# --- ucho
EAR=[(1.15,2.55),(.55,3.05),(-.45,3.15),(-1.45,2.6),(-1.95,1.45),(-1.85,.1),(-1.45,-1.1),(-.95,-2.1),(-.45,-2.95),(.25,-3.2),(.75,-2.75),(.95,-1.9),(1.0,-.9),(1.05,.2),(1.15,1.4)]
def ear(side,x0,c=(10.55,-1.15),skin='#d9a27c',scale=1.0,line='#4a2420'):
    o=smooth(EAR,3,True)[:-1];n=len(o);ctr=np.array([-.2,.1]);R=[(0,-.35),(.35,-.40),(.62,-.10),(.74,.32),(.84,.30),(.94,.55),(1.0,.42),(.99,.05),(.80,-.35)];P=[];U=[]
    for k,(r,h) in enumerate(R):
        q=ctr+(o-ctr)*r
        for z,y in q:
            hh=h if not(z>.3 and .5<r<1.01) else min(h,.05);P.append((hh,y,z));U.append((.5+z/8,.5-y/8))
    P=np.array(P)*scale;a=np.radians(24);x,z=P[:,0].copy(),P[:,2].copy();zz=z-1.1;P[:,0]=x*np.cos(a)-zz*np.sin(a);P[:,2]=x*np.sin(a)+zz*np.cos(a)+1.1
    P[:,2]-=P[:,1]*.16;P=P+[x0,c[0],c[1]];P[:,0]*=side;T=grid(len(R),n,True)
    N=nrm(P,T);i=np.arange(5*n,6*n)
    if (N[i,0]*side).mean()<0:N=-N
    s=1024;im=Image.new('RGB',(s,s),tuple(int(v*255) for v in hx(skin)));sh=Image.new('L',(s,s),128);d=ImageDraw.Draw(im);e=ImageDraw.Draw(sh);px=lambda p:[((.5+z/8)*s,(.5-y/8)*s) for z,y in p];L=tuple(int(v*255) for v in hx(line))
    con=[(.55,1.0),(-.1,1.35),(-.95,.95),(-1.15,.0),(-.85,-1.0),(-.2,-1.5),(.45,-1.25),(.55,-.5),(.15,-.1),(.5,.3)];e.polygon(px(smooth(con,8,True)),fill=0);e.polygon(px(smooth([(.6,2.0),(-.3,2.35),(-1.1,1.75),(-.9,1.5),(-.2,1.9),(.5,1.55)],8,True)),fill=0)
    def st(p,w):
        q=smooth(p,10);m=len(q)
        for i in range(m-1):
            ww=w*(.3+.7*np.sin(np.pi*(i+.5)/m));a,b=px(q[i:i+2]);d.line([a,b],fill=L,width=max(1,int(ww/8*s)))
    st([(.95,1.2),(.7,2.2),(-.2,2.6),(-1.15,2.0),(-1.5,.9),(-1.4,-.3),(-1.0,-1.3)],.11);st([(.3,1.2),(-.4,1.15),(-.95,.4),(-.8,-.7),(-.2,-1.45),(.5,-1.15)],.09);st([(.95,.35),(.45,.1),(.5,-.5),(.8,-.75)],.10)
    return Part('ucho',sc.world(P),N*[1,1,-1],U,T,Mat(im,kind='skin',bias=np.asarray(sh.filter(ImageFilter.GaussianBlur(2))),grp=3))
# --- oko
def iris(look=(0,0),shut=0):
    n=768;im=Image.new('RGB',(n,n),(226,219,206));d=ImageDraw.Draw(im);k=n/3.6;X=lambda x:(1.8+x)*k;Y=lambda y:(1.8-y)*k;R=.60;x,y=look
    d.rectangle([0,0,n,Y(.13)],fill=(142,124,128))
    E=lambda r,c,dx=0,dy=0:d.ellipse([X(x+dx-r),Y(y+dy+r),X(x+dx+r),Y(y+dy-r)],fill=c)
    E(R,(34,24,26));E(R*.86,(104,78,56));d.pieslice([X(x-R*.86),Y(y+R*.86),X(x+R*.86),Y(y-R*.86)],180,360,fill=(58,40,36));E(R*.42,(18,14,18));d.chord([X(x-R*.8),Y(y+R*.8),X(x+R*.8),Y(y-R*.8)],35,145,fill=(150,116,80));E(R*.42,(18,14,18));E(.13,(250,250,245),.21,.10);return im
def eyes(c,r,look=(0,0),hw=1.62,hv=.8,y0=0,tw=0):
    ps=[]
    for sg in(-1,1):
        u=np.linspace(-hw,1.36,11);v=np.linspace(-hv,hv,7);A,B=np.meshgrid(u,v);z=np.sqrt(np.maximum(r*r-A**2-B**2,.05));P=np.stack([sg*c[0]+A.ravel(),c[1]+B.ravel(),c[2]+z.ravel()],1);N=P-np.array([sg*c[0],c[1],c[2]]);N/=np.linalg.norm(N,axis=1,keepdims=True)
        UV=np.stack([.5+(A.ravel())/3.6,.5-B.ravel()/3.6],1);ps.append(Part('oko',sc.world(P),N*[1,1,-1],UV,grid(7,11),Mat(iris(look),kind='skin',ink=0,grp=1,cast=False,recv=False,unlit=.85)))
    return ps
# --- włosy
C0=np.array([0,11.2,-1.2])
class Hair:
    """Czepiec w układzie (lam,psi) wokół osi uszu: lam od środka do ucha, psi od przodu przez czubek do karku."""
    def __init__(s,cloud,seed=5,front=None):
        d=cloud-C0;r=np.linalg.norm(d,axis=1);lam=np.degrees(np.arcsin(d[:,0]/r));psi=np.degrees(np.arctan2(d[:,1],d[:,2]));psi=np.where(psi<-90,psi+360,psi);k=(psi>-30)&(psi<262)&(np.abs(lam)<80);s.R=LinearNDInterpolator(np.stack([lam,psi],1)[k][::2],r[k][::2]);s.Rn=NearestNDInterpolator(np.stack([lam,psi],1)[k],r[k]);s.seed=seed
        s.front=front or (lambda a:np.interp(a,[0,8,18,28,38,46,54,62,70],[43,44,51,54,46,34,15,1,-7]))
        s.back=lambda a:np.interp(a,[0,20,40,55,64,70],[232,232,226,216,196,176])
    def rad(s,l,p):
        q=np.stack([np.ravel(l),np.ravel(p)],1);r=s.R(q);b=np.isnan(r);r[b]=s.Rn(q[b]);return r.reshape(np.shape(l))
    def pos(s,l,p,off):
        L=np.radians(l);Q=np.radians(p);d=np.stack([np.sin(L),np.cos(L)*np.sin(Q),np.cos(L)*np.cos(Q)],-1);return C0+d*(s.rad(l,p)+off)[...,None]
    def build(s,vol=1.0,mod=True):
        rng=np.random.default_rng(s.seed);ps=[];M=66.
        # kosmyki: krawędzie i grzbiety na lam
        ed=[-M];
        while ed[-1]<M: ed.append(ed[-1]+rng.uniform(6.,15.))
        ed=np.array(ed)*(2*M/(ed[-1]+M))+(M*2/(ed[-1]+M)-1)*M;ed=np.linspace(-M,M,len(ed))*.35+np.sort(ed)*.65;ed[0]=-M;ed[-1]=M
        lam=[];h=[];cl=[];f=[]
        for i in range(len(ed)-1):
            a,b=ed[i],ed[i+1]
            for t,hh,ff in((.0,0,.0),(.30,.75,.75),(.55,1,1.),(.80,.7,.6)): lam.append(a+(b-a)*t);h.append(hh);cl.append(i);f.append(ff)
        lam.append(M);h.append(0);cl.append(len(ed)-2);f.append(0);lam=np.array(lam);h=np.array(h);cl=np.array(cl);f=np.array(f)
        nc=len(ed);jag=rng.uniform(1.5,8.5,nc)[cl];lift=rng.uniform(.8,1.25,nc)[cl];nt=15;t=np.linspace(0,1,nt)**1.0;al=np.abs(lam);p0=s.front(al)-f*jag+1.5;p1=s.back(al)+f*jag*1.1
        PS=p0+(p1-p0)*t[:,None];LM=np.broadcast_to(lam,PS.shape).copy();LM+=np.sin(np.radians(PS-60)*1.3)*1.2*np.sign(lam)
        env=np.interp(t,[0,.05,.22,.5,.8,.95,1],[.05,.38,1.0,1.05,.85,.5,.10])[:,None]*np.interp(al,[0,30,50,62,66],[1.05,1.0,.75,.45,.15])*vol
        off=.06+env*(1.05+.30*h*lift*np.interp(np.diff(ed)[np.minimum(cl,len(ed)-2)],[5,16],[.6,1.3])+.16*np.sin(PS*.035+cl*2.1));P=s.pos(LM,PS,off);T=grid(nt,len(lam))
        UV=np.stack([(LM/M+1)/2*.98+.01,(PS+20)/270],-1).reshape(-1,2);tex,ink=s.tex(ed,M)
        P=P.reshape(-1,3);N=nrm(P,T)
        if (N*(P-C0)).sum()<0:N=-N
        ps.append(Part('włosy',sc.world(P),N*[1,1,-1],UV,T,Mat(tex,kind='hair',grp=2,crease=0,spec=.0)))
        # luźne kosmyki: zwężające się wstążki nad czołem i na karku
        for l0,dl,q0,q1,o0,o1,w in((-9,-9,51,33,.15,.45,1.3),(-3,-13,51,37,.15,.4,.9),(12,7,53,38,.15,.45,1.2),(30,7,60,43,.1,.3,1.0),(-34,-5,56,38,.1,.3,1.0),(20,3,212,238,.3,.25,.9),(-14,-4,212,239,.3,.25,1.),(3,3,212,240,.3,.25,1.),(-38,-3,205,231,.3,.2,.9),(38,3,205,231,.3,.2,.9)):
            t=np.linspace(0,1,9);c=s.pos(l0+dl*t**1.6,q0+(q1-q0)*t,o0+(o1-o0)*t+.30*np.sin(np.pi*np.minimum(t*1.05,1)));g=np.gradient(c,axis=0);r=c-C0;a=np.cross(g,r);a/=np.linalg.norm(a,axis=1,keepdims=True);r/=np.linalg.norm(r,axis=1,keepdims=True);k=(w/2*np.sin(np.pi*(.12+.88*t))**.7)[:,None]
            k=(w*.42*np.sin(np.pi*np.clip(.25+.75*t,.02,.99))**.8)[:,None];Q=np.stack([c-a*k,c+r*k*.45,c+a*k],1).reshape(-1,3);T3=grid(9,3);N3=nrm(Q,T3);N3=-N3 if (N3*np.repeat(r,3,0)).sum()<0 else N3;ps.append(Part('włosy',sc.world(Q),N3*[1,1,-1],None,T3,Mat(col=hx('#77747d'),kind='hair',grp=2)))
        return ps
    def tex(s,ed,M,n=1024):
        k=2;w=n*k;im=Image.new('RGB',(w,w),(112,109,117));d=ImageDraw.Draw(im);rng=np.random.default_rng(s.seed+1);X=lambda l:((l/M+1)/2*.98+.01)*w;Y=lambda p:(p+20)/270*w
        def lock(l,p,ln,wd,c):
            t=np.linspace(0,1,9);prof=np.sin(np.pi*t**.7);cc=l+np.sin(t*2.2+l)*.5;d.polygon([(X(cc[i]+wd*prof[i]/2),Y(p+ln*t[i])) for i in range(9)]+[(X(cc[i]-wd*prof[i]/2),Y(p+ln*t[i])) for i in range(9)][::-1],fill=c)
        for _ in range(120):
            l=rng.uniform(-M,M);a=abs(l);te=ss(30,55,a);p=s.front(a)+rng.uniform(-6,120);
            if rng.random()<.35+.6*te: c=[(176,174,176),(206,203,198),(150,148,154)][rng.integers(3)]
            else: c=(66,64,76)
            lock(l,p,rng.uniform(30,95),rng.uniform(1.0,3.4),c)
        for i in range(len(ed)-1): # ostry błysk pasmem przez kosmyki
            a,b=ed[i],ed[i+1];m=(a+b)/2;w_=b-a
            for k_ in range(int(w_//3)+1):
                l=a+w_*(k_+.5)/(int(w_//3)+1);lock(l,rng.uniform(70,84),rng.uniform(16,34),w_/(int(w_//3)+1)*.85,(150,150,160))
        for e in ed[1:-1]: # rowek między kosmykami
            lock(e,s.front(abs(e))+rng.uniform(2,10),rng.uniform(70,130),.85,(34,31,42))
        for _ in range(22): l=rng.uniform(-M,M);lock(l,s.front(abs(l))+rng.uniform(-3,90),rng.uniform(25,60),.38,(38,35,46))
        return im.resize((n,n),Image.BOX),None
# --- okulary
def glasses(zf,cy=10.35,cx=3.2,hw=2.0,hh=1.02,xt=7.35,ears=(True,True),tilt=.10):
    ps=[];met=Mat(col=hx('#6b5848'),kind='dark',grp=5,ink=.55,cast=False,recv=False,spec=1.);t=np.linspace(0,2*np.pi,33)[:-1];sg_=lambda v,p:np.sign(v)*np.abs(v)**p
    wz=lambda x,y:zf-.028*np.maximum(np.abs(x)-1,0)**2+(y-cy)*tilt
    for s in(-1,1):
        X=s*(cx+hw*sg_(np.cos(t),.72));Y=cy+hh*sg_(np.sin(t),.78)-.10*(np.abs(X)-cx)/hw*.6;Y=np.where(Y>cy,cy+(Y-cy)*.86,Y);q=np.stack([X,Y,wz(X,Y)],1);r=.055;P=[];N=[];n=6
        ctr=np.array([s*cx,cy,zf])
        for i in range(32):
            g=q[(i+1)%32]-q[i-1];g/=np.linalg.norm(g);a=np.cross(g,[0,0,1.]);a/=np.linalg.norm(a);b=np.cross(g,a);u=np.linspace(0,2*np.pi,n,endpoint=False);v=np.cos(u)[:,None]*a+np.sin(u)[:,None]*b;P.append(q[i]+v*r);N.append(v)
        T=grid(33,n,True)%(32*n);ps.append(Part('oprawka',sc.world(np.concatenate(P)),np.concatenate(N)*[1,1,-1],None,T,met))
        F=np.array([[0,i,i+1] for i in range(1,31)]);ps.append(Part('szkło',sc.world(q),np.tile([0,0,-1.],(32,1)),None,F,Mat(np.full((2,2,4),(168,226,226,34),np.uint8),alpha=True)))
        for a,b in((-.55,-.15),(.02,.14)):
            c=lambda u,v:(s*cx+hw*u,cy+hh*v*.8,wz(s*cx+hw*u,cy)+.03);ps.append(Part('odblask',sc.world(np.array([c(a+.3,.92),c(b+.3,.92),c(b-.12,-1.0),c(a-.12,-1.0)])),np.tile([0,0,-1.],(4,1)),None,[[0,1,2],[0,2,3]],Mat(np.full((2,2,4),(236,250,250,120),np.uint8),alpha=True)))
        k=(s+1)//2;end=[(s*(xt+.35),11.7,-1.2),(s*(xt+.25),11.1,-2.4)] if ears[k] else [(s*(xt+.1),11.9,1.6)]
        ps.append(tube('zausznik',[(s*(cx+hw),cy+.28,wz(cx+hw,cy)),(s*(xt-.35),cy+.75,zf-3.6),(s*(xt+.15),cy+1.3,2.5)]+end,.06,met,6,5))
    ps.append(tube('mostek',[(-(cx-hw),cy+.30,wz(1.2,cy)),(-.5,cy+.66,zf+.12),(.5,cy+.66,zf+.12),(cx-hw,cy+.30,wz(1.2,cy))],.06,met,6,5));return ps
# --- wszczep: słuch techniczny zamiast ucha, panel na skroni, gniazda i kabel na szyi
def implant(side,x0,surf,cable=True):
    ps=[];iv=Mat(col=hx('#ddd3bd'),kind='shell',grp=6,crease=1.,spec=1.);iv2=Mat(col=hx('#c9bda4'),kind='shell',grp=7,crease=1.,spec=1.);dk=Mat(col=hx('#3b3a46'),kind='dark',grp=8,crease=1.);cu=Mat(col=hx('#c9743a'),kind='cloth',grp=9,crease=1.,spec=1.);led=Mat(col=hx('#7ff2df'),grp=10,ink=.6,unlit=1.)
    c=np.array([side*(x0-.35),11.0,-1.35]);d=np.array([side*1.,.02,.16])
    def lo(mat,prof,g,cc=c,dd=d,n=30,sx=.92): 
        m=Mat(**{**mat.__dict__,'tex':None,'bias':None});m.grp=g;ps.append(lathe('wszczep',cc,dd,prof,m,n,(0,1,0),sx))
    H=hard
    lo(iv,H([(3.05,-.6),(3.05,.35),(2.75,.85),(2.25,.95)]),20);lo(dk,H([(2.28,.95),(2.2,.62),(1.75,.62)]),21);lo(iv2,H([(1.78,.5),(1.78,1.15),(1.45,1.4),(.95,1.4)]),22);lo(cu,H([(.98,1.40),(.92,1.62),(.66,1.62),(.62,1.3)]),23);lo(dk,[(.64,1.32),(0,1.34)],24);lo(led,[(.26,1.40),(0,1.44)],25,n=12)
    a,b,dn=frame(d)
    for k in range(6): # śruby w rowku
        t=np.radians(30+60*k);q=c+dn*.62+2.0*(.92*np.cos(t)*a+np.sin(t)*b);ps.append(lathe('śruba',q,d,H([(.17,0),(.17,.12),(0,.12)]),Mat(col=hx('#b8ad96'),kind='shell',grp=30+k,crease=1.,ink=.6),8))
    # panel skroniowy: płytka po powierzchni głowy
    def plate(poly,h,mat,g,n=7):
        # poly w (z,y): czworokąt; siatka przez interpolację dwuliniową
        A,B_,C,D_=[np.array(p,float) for p in poly];u=np.linspace(0,1,n);UU,VV=np.meshgrid(u,u);q=(A*(1-UU)[...,None]+B_*UU[...,None])*(1-VV)[...,None]+(D_*(1-UU)[...,None]+C*UU[...,None])*VV[...,None]
        S0=surf(q.reshape(-1,2),side);zy=np.stack(np.meshgrid(np.linspace(q[...,0].min(),q[...,0].max(),12),np.linspace(q[...,1].min(),q[...,1].max(),12)),-1).reshape(-1,2);bs=lambda w:np.stack([1+0*w[:,0],w[:,0],w[:,1],w[:,0]**2,w[:,0]*w[:,1],w[:,1]**2],1);co=np.linalg.lstsq(bs(zy),surf(zy,side)[:,0],rcond=None)[0];S0=np.stack([bs(q.reshape(-1,2))@co,q.reshape(-1,2)[:,1],q.reshape(-1,2)[:,0]],1);P=S0+np.array([side*h,0,0]);edge=[(0,j) for j in range(n)]+[(i,n-1) for i in range(1,n)]+[(n-1,j) for j in range(n-2,-1,-1)]+[(i,0) for i in range(n-2,0,-1)];ei=np.array([i*n+j for i,j in edge]);lowr=P[ei]-np.array([side*(h+.25),0,0]);m=len(ei);k=n*n
        Pz=np.concatenate([P,P[ei],lowr]);T=list(grid(n,n));T+=[[k+i,k+(i+1)%m,k+m+i] for i in range(m)]+[[k+(i+1)%m,k+m+(i+1)%m,k+m+i] for i in range(m)]
        Pz=np.array(Pz);T=np.array(T);N=nrm(Pz,T);cc=P.mean(0)-np.array([side*2,0,0])
        if (N[:k,0]*side).mean()<0:N[:k]=-N[:k]
        if (N[k:]*(Pz[k:]-cc)).sum()<0:N[k:]=-N[k:]
        M_=Mat(**{**mat.__dict__,'tex':None,'bias':None});M_.grp=g;ps.append(Part('panel',sc.world(Pz),N*[1,1,-1],None,T,M_))
    plate([(1.1,12.9),(3.7,13.4),(3.9,11.9),(1.1,10.9)],.32,iv,40);plate([(1.2,10.3),(3.5,9.6),(3.0,8.3),(.8,8.6)],.26,iv2,41)
    for z,y,m in((3.0,12.7,dk),(2.55,9.2,cu)):
        q=surf(np.array([[z,y]]),side)[0]+[side*.3,0,0];ps.append(lathe('gniazdo',q,(side,0,.35),H([(.34,0),(.34,.14),(.2,.14),(.16,.02),(0,.02)]),Mat(**{**m.__dict__,'tex':None,'bias':None,'grp':50+int(y)}),14))
    if cable:
        k0=c+np.array([0,-2.75,-.2])+dn*.2;e=np.array([side*5.15,-3.6,-2.2]);
        ps.append(lathe('dławik',k0+[0,.35,0],(0,-1,-.1),H([(.52,-.2),(.52,.55),(.36,.75),(.36,1.0)]),Mat(**{**dk.__dict__,'tex':None,'bias':None,'grp':60}),14,(0,0,1)))
        ps.append(tube('kabel',[k0+[0,-.4,0],k0+[side*.35,-2.4,.2],k0+[side*.25,-4.6,.5],e+[side*1.2,.6,.3],e+[side*.2,0,0]],.23,Mat(**{**dk.__dict__,'tex':None,'bias':None,'grp':61,'crease':0,'spec':1.}),8,6))
        for i,(y,z) in enumerate(((-3.6,-2.2),(-5.3,-2.5))):
            q=np.array([side*(5.35+(.15*i)),y,z]);ps.append(lathe('port',q,(side,0,-.35),H([(.72,-.3),(.72,.18),(.48,.18),(.42,-.05),(0,-.05)]),Mat(**{**cu.__dict__,'tex':None,'bias':None,'grp':64+i}),18))
    return ps
# --- ubranie: podkoszulek i kurtka robocza z kołnierzem
def clothes():
    ps=[];n=48;th=np.linspace(-np.pi,np.pi,n,endpoint=False) # 0 = przód
    def ring(rx,rz,y,zc,yf=0,sq=1.): c=np.sin(th);d=np.cos(th);return np.stack([rx*np.sign(c)*np.abs(c)**sq,y+yf*d,zc+rz*d],1)
    def loft(R,mat,g,cut=None):
        if cut: # rozpięcie: łuk od brzegu do brzegu, brzeg idzie po linii, a nie po trójkątach
            Q=[]
            for r in R:
                i=np.argsort(th);xs=r[:,0];h=np.interp(r[:,1].min()*.6+r[:,1].max()*.4,[-24,-18,-12,-8,-5],[1.6,2.6,4.4,5.0,5.4]);k=np.nonzero((th>0)&(th<np.pi/2))[0];a0=np.interp(h,xs[k],th[k]);a=np.linspace(a0,2*np.pi-a0,n);p=np.concatenate([th[n//2:],th[:n//2+1]+2*np.pi]);rr=np.concatenate([r[n//2:],r[:n//2+1]]);Q.append(np.stack([np.interp(a,p,rr[:,j]) for j in range(3)],1))
            R=Q
        P=np.concatenate(R);T=grid(len(R),n,not cut)
        N=nrm(P,T);N=-N if (N*(P-[0,-14,-3])).sum()<0 else N;ps.append(Part('ubranie',sc.world(P),N*[1,1,-1],None,T,Mat(col=hx(mat),kind='cloth',grp=g)))
    loft([ring(6.35,5.6,-8.6,-2.4,-1.7),ring(6.6,5.9,-9.3,-2.4,-1.8),ring(10,7.2,-11.0,-2.6,-2.),ring(16,8.6,-13.4,-2.6,-2.4),ring(19,9,-17,-2.6,-3),ring(19,9.5,-24,-2.6,-3)],'#8f9a94',70)
    fr=True
    loft([ring(8.0,6.9,-7.2,-2.9,-2.1),ring(7.3,6.7,-4.9,-3.4,-2.7),ring(7.7,7.2,-4.8,-3.4,-2.7),ring(8.6,7.7,-7.6,-2.9,-2.2)],'#3f5558',71,fr)
    loft([ring(7.6,6.7,-7.4,-2.9,-2.1),ring(10.5,8.0,-9.6,-2.9,-2.2),ring(15.5,9.2,-11.9,-2.8,-2.4),ring(20.0,10.0,-14.6,-2.8,-2.8,.9),ring(22,10.5,-18,-2.8,-3,.9),ring(22.5,11,-26,-2.8,-3,.9)],'#3f5558',72,fr)
    return ps

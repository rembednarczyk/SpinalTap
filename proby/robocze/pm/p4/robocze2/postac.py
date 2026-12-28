"""Bronka: ciało i koszula z generatora gry + głowa (glowa_b.py) + włosy, fartuch, proteza, wszczepy; poza liczona w numpy.
Układ: u w lewo postaci (w prawo patrzącego), y w górę, w ku ulicy; metry w skali człowieka."""
import sys, os
H=os.path.dirname(os.path.abspath(__file__)); C=H+'/r/tools/blender/characters'; sys.path.insert(0,C)
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from glb import Glb
from headmesh import unit, curve, grid, normals, smoothstep as ss
fr=lambda a:np.asarray(a,float)*[-1,1,-1]
def obr(os_,deg):
    k=unit(np.array(os_,float)); a=np.radians(deg); K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def cel(a,b):
    a,b=unit(np.array(a,float)),unit(np.array(b,float)); v=np.cross(a,b); c=a@b
    if c<-.9999: return obr((0,1,0),180)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
KOL=dict(koszula='#cfccc2',fartuch='#2c6f6c',fartuchC='#3f918a',kolnierz='#2c6f6c',lam='#d9d5c6',spod='#3b4a55',proteza='#d5d8d3',proteza2='#b3bab8',ciemny='#2b2d3a',miedz='#e0702c',nic='#ff3d6e',soczewka='#7dffe0',wlos='#40363f',wlos2='#5b4e58',siwy='#d8d5dc',skora='#e0ae90',metal='#8d95a3',igla='#eafff8',lampa='#fff3d0')
hexa=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
class Zbior:
    def __init__(s): s.l=[]
    def dodaj(s,n,p,t,kol=None,nor=None,uv=None,tex=None,lit=0,gr=None,ostre=False):
        p=np.asarray(p,float); t=np.asarray(t,int); s.l.append(dict(n=n,p=p,t=t,kol=KOL.get(kol,kol) if kol else '#ffffff',nor=None if nor is None else np.asarray(nor,float),uv=uv,tex=tex or '',lit=lit,gr=gr or n,ostre=ostre))
# ---------- ciało i poza
class Cialo:
    def __init__(s):
        g=s.g=Glb(H+'/ubrana.vrm'); j=g.json; sk=j['skins'][1]; s.im={j['nodes'][n]['name']:i for i,n in enumerate(sk['joints'])}
        M=g.array(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); s.rest=fr(-M[:,:3,3]); par={}
        for i,n in enumerate(j['nodes']):
            for c in n.get('children',[]): par[c]=i
        ix={n:i for i,n in enumerate(sk['joints'])}; s.par=[ix.get(par.get(n),-1) for n in sk['joints']]
        s.cz={}
        for m in j['meshes'][1:]:
            for p in m['primitives']:
                n=j['materials'][p['material']]['name']; a={k:g.array(v) for k,v in p['attributes'].items()}; w=np.zeros((len(a['POSITION']),len(s.rest)))
                np.add.at(w,(np.arange(len(w))[:,None],a['JOINTS_0'].astype(int)),a['WEIGHTS_0']); t=g.array(p['indices']).reshape(-1,3).astype(int)
                k='skora' if 'SKIN' in n else 'koszula' if 'Tops' in n else 'spodnie' if 'Bottoms' in n else 'reszta'
                s.cz.setdefault(k,[]).append((fr(a['POSITION']),fr(a['NORMAL']),w,t))
    def poza(s,rot):
        """rot: kość -> macierz lokalna ('+') albo cel świata ('=')."""
        n=len(s.rest); R=[None]*n; P=np.zeros((n,3)); nz={i:k for k,i in s.im.items()}
        def licz(i):
            if R[i] is not None: return
            p=s.par[i]
            if p<0: R[i]=np.eye(3); P[i]=s.rest[i]; 
            else: licz(p); R[i]=R[p]; P[i]=P[p]+R[p]@(s.rest[i]-s.rest[p])
            q=rot.get(nz[i].replace('J_Bip_',''))
            if q is not None: R[i]=q[1] if q[0]=='=' else R[i]@q[1]
        for i in range(n): licz(i)
        s.R,s.P=np.array(R),P
    def skin(s,p,w): return np.einsum('vj,jab,vjb->va',w,s.R,p[:,None]-s.rest[None])+w@s.P if len(p)<4000 else np.concatenate([s.skin(p[i:i+3000],w[i:i+3000]) for i in range(0,len(p),3000)])
    def kier(s,n,w): return unit(np.einsum('vj,jab,vb->va',w,s.R,n))
    def J(s,n): return s.P[s.im['J_Bip_'+n]]
    def RJ(s,n): return s.R[s.im['J_Bip_'+n]]
def zostaw(p,n,w,t,ok):
    t=t[ok[t].all(1)]; u,inv=np.unique(t,return_inverse=True); return p[u],n[u],w[u],inv.reshape(-1,3)
# ---------- bryły
def loft(sr,rx,rz,osx,osz,b=10,kw=2.,kon=True,luk=(0,360)):
    """Pierścienie superelipsy wokół punktów sr; osx, osz: osie przekroju; kw>2 kanciaste."""
    a=np.radians(np.linspace(*luk,b,endpoint=luk[1]-luk[0]<360)); pe=luk[1]-luk[0]>=360; c,s_=np.cos(a),np.sin(a); e=2/kw; X,Z=np.sign(c)*np.abs(c)**e,np.sign(s_)*np.abs(s_)**e
    p=[]; 
    for i in range(len(sr)): p.append(sr[i]+np.outer(X*rx[i],osx)+np.outer(Z*rz[i],osz))
    n=len(sr); t=grid(n,b,pe); p=np.concatenate(p)
    if kon and pe:
        k=len(p); p=np.vstack([p,sr[0],sr[-1]]); t=np.vstack([t,[[k,(i+1)%b,i] for i in range(b)],[[k+1,(n-1)*b+i,(n-1)*b+(i+1)%b] for i in range(b)]])
    return p,naz(p,t,sr)
def naz(p,t,sr):
    t=np.array(t); f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); m=p[t].mean(1); sr=np.asarray(sr); d=cKDTree(np.concatenate([np.linspace(sr[i],sr[i+1],6) for i in range(len(sr)-1)])).query(m)[1]; q=np.concatenate([np.linspace(sr[i],sr[i+1],6) for i in range(len(sr)-1)])[d]; z=(f*(m-q)).sum(1)<0; t[z]=t[z][:,::-1]; return t
def walec(a,b,r0,r1=None,b_=10,luk=None): 
    a,b=np.array(a,float),np.array(b,float); d=unit(b-a); x=unit(np.cross(d,(.3,.9,.2))); z=np.cross(d,x); r1=r0 if r1 is None else r1; return loft([a,b],[r0,r1],[r0,r1],x,z,b_)
def rura(pk,r,b=5):
    pk=np.asarray(pk,float); g=unit(np.gradient(pk,axis=0)); x=unit(np.cross(g[0],(.2,.4,1.))); P=[]; r=np.broadcast_to(r,len(pk)); a=np.arange(b)/b*2*np.pi
    for i in range(len(pk)): x=unit(x-g[i]*(x@g[i])); z=np.cross(g[i],x); P.append(pk[i]+r[i]*(np.outer(np.cos(a),x)+np.outer(np.sin(a),z)))
    p=np.concatenate(P); return p,naz(p,grid(len(pk),b,True),pk)
def klocek(o,x,y,z,sx,sy,sz,f=.18):
    """Ścięty klocek: środek o, osie, wymiary; f: fazka jako udział."""
    q=loft([o-y*sy/2,o-y*sy*(.5-f/2),o+y*sy*(.5-f/2),o+y*sy/2],[sx/2*(1-f),sx/2,sx/2,sx/2*(1-f)],[sz/2*(1-f),sz/2,sz/2,sz/2*(1-f)],x,z,8,5); return q
def promien(o,d,V):
    """Najdalsze trafienie promieni z o w kierunku d w trójkąty V (n,3,3)."""
    e1,e2=V[:,1]-V[:,0],V[:,2]-V[:,0]; out=np.full(len(d),np.nan)
    for i in range(len(d)):
        h=np.cross(d[i],e2); a=(e1*h).sum(1); a=np.where(np.abs(a)<1e-12,1e-12,a); s=o[i]-V[:,0]; u=(s*h).sum(1)/a; q=np.cross(s,e1); v=(d[i]*q).sum(1)/a; t=(e2*q).sum(1)/a; ok=(u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6)&(t>0)
        if ok.any(): out[i]=t[ok].max()
    return out
# ---------- głowa
KG=.0099; KB=np.array([0,5.57,.42])
def glowa(z,c,szyja=1.):
    d=np.load(H+'/g/glowa.npz'); hj,nj=c.rest[c.im['J_Bip_C_Head']],c.rest[c.im['J_Bip_C_Neck']]
    def sw(p,udz=None): # cm -> spoczynek -> poza
        q=np.stack([-p[:,0],p[:,1],p[:,2]],1); q=hj+KG*(q-KB*[1,1,1]); u=ss(-5.5,.8,p[:,1]) if udz is None else np.full(len(p),udz)
        w=np.zeros((len(p),len(c.rest))); w[:,c.im['J_Bip_C_Head']]=u; w[:,c.im['J_Bip_C_UpperChest']]=(1-u)*(1-ss(-9.5,-6,p[:,1])); w[:,c.im['J_Bip_C_Neck']]=1-w.sum(1); return c.skin(q,w),w
    i=0
    while f'{i}_p' in d:
        p=d[f'{i}_p'].copy(); k=1-.13*ss(-1.,-3.5,p[:,1]); p[:,0]*=k; p[:,2]=(p[:,2]+1.6)*k-1.6
        n=d[f'{i}_n']; q,w=sw(p); nn=c.kier(np.stack([-n[:,0],n[:,1],n[:,2]],1),w); sl,na=str(d[f'{i}_s']).split('|'); t=d[f'{i}_t'][:,::-1]
        z.dodaj(na,q,t,nor=nn,uv=d[f'{i}_uv'],tex=sl,gr='glowa'); i+=1
    # ---- czaszka jako funkcja kierunku
    S=d['siatka'].reshape(-1,3); S=S[S[:,1]>2]; O=np.array([0,11.2,-1.2]); dd=S-O; rr=np.linalg.norm(dd,axis=1); T=cKDTree(dd/rr[:,None])
    def cz(psi,lam,nad=0.):
        psi,lam=np.radians(psi),np.radians(lam); k=np.stack([np.sin(lam),np.cos(lam)*np.sin(psi),np.cos(lam)*np.cos(psi)],-1); di,ix=T.query(k,k=6); w=1/(di+1e-3)**2; r=(rr[ix]*w).sum(-1)/w.sum(-1); return O+k*(r+nad)[...,None]
    L0=np.array([-88,-80,-72,-64,-56,-48,-38,-26,-12,0,12,26,38,48,56,64,72,80,88.]); PS=np.array([-52,-42,-20,0,16,28,36,39,41,42,41,39,36,30,20,6,-12,-34,-48.])
    lin=lambda lam:np.interp(lam,L0,PS)
    # czapka: x>0 (jej prawa) długie, x<0 wygolone do linii
    lam=np.linspace(-88,88,45); nl=len(lam); q=np.linspace(0,1,26); P=[]
    for a in lam: 
        psi=lin(a)+(212-lin(a))*q; n=(.55*ss(-34,-24,a)+.14)*ss(0,.10,q)+.02; P.append(cz(psi,np.full(len(q),a),n))
    P=np.concatenate(P); t=grid(nl,len(q)); t=naz(P,t,np.array([O,O+[0,.1,0]])); a=np.repeat(lam,len(q))
    g=lambda p:sw(p,1.)[0]
    wy=a[t].max(1)<=-26; 
    for nm,m,k in (('czepiec',~wy,'wlos'),('wygolone',wy,'#6d5a5c')): z.dodaj(nm,g(P),t[m][:,::-1],k,gr='wlosy')
    # pasma: od linii włosów w tył do węzła
    rng=np.random.RandomState(4); wez=cz(np.array([150.]),np.array([0.]),2.0)[0]
    lams=np.concatenate([np.linspace(-27,60,15),[67,74,80,86]])
    for i,a in enumerate(lams):
        n=15; q=np.linspace(0,1,n); psi0=lin(a)-1.5; psi=psi0+(150-psi0)*q; la=a*(1-ss(.35,1,q)*.86)+4*np.sin(q*3.1)*(1 if i%2 else -.4); wys=(.75+.35*(i%3)/2+.55*np.exp(-((a+4)/20)**2))*np.sin(np.pi*np.clip(q*.92+.05,0,1))**.45; os_=cz(psi,la,wys)
        sz=(3.0+.9*rng.rand())*np.sin(np.pi*np.clip(q*.80+.13,0,1))**.8*(1 if a<62 else .8); up=unit(os_-O); g_=unit(np.gradient(os_,axis=0)); b=np.cross(up,g_)
        siw=i in (4,5) or i==9; ko='siwy' if siw else ('wlos2' if i%3==1 else 'wlos')
        p=np.concatenate([np.stack([os_[k]-b[k]*sz[k]/2-up[k]*.45,os_[k]-b[k]*sz[k]*.12+up[k]*.22,os_[k]+b[k]*sz[k]/2-up[k]*.45]) for k in range(n)]); tt=naz(p,grid(n,3),np.array([O,O+[0,.1,0]])); z.dodaj('pasmo',g(p),tt[:,::-1],ko,gr='wlosy',ostre=True)
    # luźne pasma przy twarzy (jej prawa strona) i jedno na czole
    for pk,sz,ko in (([[3.6,19.6,5.6],[5.9,18.2,6.2],[7.2,15.0,5.6],[7.5,11.5,5.0],[7.1,8.0,5.2],[6.0,4.8,5.6],[5.4,3.0,5.6]],2.3,'wlos'),([[4.4,19.8,4.2],[6.9,17.6,4.6],[8.1,14.0,3.6],[8.4,10.0,2.6],[8.0,6.0,2.2],[7.0,2.6,2.4],[6.4,1.2,2.6]],2.8,'wlos2'),([[2.2,20.0,6.4],[3.6,19.2,8.4],[5.0,17.2,8.6],[5.9,14.6,7.8],[6.3,12.4,7.0]],1.1,'siwy')):
        os_=curve(pk,5); n=len(os_); q=np.linspace(0,1,n); s_=sz*np.sin(np.pi*np.clip(q*.85+.12,0,1))**.7; up=unit((os_-O)*[1,.25,1]); g_=unit(np.gradient(os_,axis=0)); b=unit(np.cross(up,g_))
        p=np.concatenate([np.stack([os_[k]-b[k]*s_[k]/2,os_[k]+up[k]*.45,os_[k]+b[k]*s_[k]/2,os_[k]-up[k]*.25]) for k in range(n)]); z.dodaj('pasmo',g(p),naz(p,grid(n,4,True),os_)[:,::-1],ko,gr='wlosy',ostre=True)
    # węzeł z tyłu i ogonek
    q=np.linspace(0,1,8); p,t=loft([wez+np.array([0,1.6,-1.0])*(k-.5)*2.4 for k in q],2.5*np.sin(np.pi*(q*.9+.05))**.6,2.2*np.sin(np.pi*(q*.9+.05))**.6,np.array([1.,0,0]),unit(np.array([0,1.0,1.6])),9); z.dodaj('wezel',g(p),t[:,::-1],'wlos2',gr='wlosy',ostre=True)
    # ---- soczewka zamiast lewego oka (x<0)
    e=np.array([-3.12,11.75,8.05]); ax=unit(np.array([-.24,-.03,1.])); xx=unit(np.cross((0,1,0),ax)); yy=np.cross(ax,xx)
    def tocz(o,pr,b=18):
        P=np.concatenate([o+ax*h+r*(np.outer(np.cos(np.arange(b)/b*2*np.pi),xx)+np.outer(np.sin(np.arange(b)/b*2*np.pi),yy)) for r,h in pr]); return P,grid(len(pr),b,True)
    def zew(n_,o,pr,ko,lit=0,b=18):
        P,t=tocz(o,pr,b); f=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); 
        # na zewnątrz profilu: kierunek z iloczynu osi
        if (f@ax).sum()<0: t=t[:,::-1]
        z.dodaj(n_,g(P),t[:,::-1],ko,lit=lit,gr='wszczep',ostre=True)
    zew('oprawa',e,[(2.75,-1.5),(2.7,.25),(2.35,.55)],'proteza2'); zew('oprawa2',e,[(2.35,.55),(2.2,1.15),(1.72,1.25)],'ciemny'); zew('gniazdo',e,[(1.72,1.25),(1.5,.7)],'ciemny'); zew('soczewka',e,[(1.52,.72),(.85,.95),(.80,.96)],'soczewka',1.3); zew('zrenica',e,[(.80,.97),(.38,1.02),(.001,1.03)],'#123a3a')
    # listwa od soczewki do skroni i moduł za brwią, dwa gniazda na szyi z przewodami
    def plyta(pk,sz,gr_,ko,nad=.18):
        os_=curve(pk,4); up=unit((os_-O)*[1,.35,1]); b=unit(np.cross(up,unit(np.gradient(os_,axis=0)))); s_=np.interp(np.linspace(0,1,len(os_)),np.linspace(0,1,len(sz)),sz)
        p=np.concatenate([np.stack([os_[k]-b[k]*s_[k]/2,os_[k]-b[k]*s_[k]*.38+up[k]*gr_,os_[k]+b[k]*s_[k]*.38+up[k]*gr_,os_[k]+b[k]*s_[k]/2]) for k in range(len(os_))]); z.dodaj('listwa',g(p),naz(p,grid(len(os_),4),np.array([O,O+[0,.1,0]]))[:,::-1],ko,gr='wszczep',ostre=True)
    plyta([[-5.0,12.4,6.6],[-6.3,13.2,4.6],[-7.1,14.2,2.0],[-7.6,14.8,-1.0]],[1.9,1.7,2.2,2.8],.45,'proteza2'); plyta([[-6.2,14.9,3.4],[-7.0,16.2,1.6],[-7.2,17.2,-.8]],[1.0,1.6,1.2],.35,'miedz')
    for (y,zz,x),ko in (((14.7,-1.2,-7.9),'ciemny'),):
        o=np.array([x,y,zz]); P,t=walec(o,o+[-.7,.05,.1],1.25,1.1,12); z.dodaj('port',g(P),t[:,::-1],'ciemny',gr='wszczep',ostre=True); P,t=walec(o,o+[-.95,.05,.1],.7,.65,10); z.dodaj('port',g(P),t[:,::-1],'miedz',gr='wszczep',ostre=True)
    return sw,g

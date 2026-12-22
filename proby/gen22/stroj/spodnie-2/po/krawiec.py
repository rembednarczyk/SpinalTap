"""Rdzeń: pole odległości od ciała, bryła ubrania z pola (marching cubes), krojenie, brzegi z grubością, redukcja, wagi, UV, malowanie po pozycji."""
import os,sys
G='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/';H=G+'stroj/spodnie-2/po/';PO=G+'seki/po/';GL=G+'seki/blisko-dzis/seki-glowa_po';GLB=G+'seki/blisko-dzis/seki-glowa' # GLB: pełne ciało do pola odległości i wag, GL: głowa z wyciętymi dziurami
sys.path[:0]=[H,G+'stroj/ostatni-kurs/_t/pk',PO]
import numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from PIL import Image,ImageDraw,ImageFilter
from skimage.measure import marching_cubes
import fast_simplification,xatlas,ctypes
from vrmio import V
LO=np.array([-.60,-.02,-.20]);HI=np.array([.60,1.44,.20]);D=.005
NX=np.round((HI-LO)/D).astype(int)+1
AX=[LO[i]+D*np.arange(NX[i]) for i in range(3)]
def body():
    """Trójkąty ciała (skóra razem z częścią zamaskowaną) i wagi gęste na wierzchołek."""
    v=V(GLB+'.vrm');J,A=v.J,v.A;q=J['meshes'][1]['primitives'];a=q[0]['attributes'];P=A[a['POSITION']].astype(float);N=A[a['NORMAL']].astype(float)
    nm=lambda k:J['materials'][q[k]['material']]['name'];T=np.concatenate([A[x['indices']].reshape(-1,3) for i,x in enumerate(q) if 'SKIN' in nm(i)])
    nj=len(J['skins'][1]['joints']);W=np.zeros((len(P),nj),np.float32);jo=A[a['JOINTS_0']].astype(int);we=A[a['WEIGHTS_0']].astype(np.float32)
    for k in range(4): np.add.at(W,(np.arange(len(P)),jo[:,k]),we[:,k])
    names=[J['nodes'][j]['name'] for j in J['skins'][1]['joints']];ix={n:i for i,n in enumerate(names)}
    def mv(src,dst): W[:,ix[dst]]+=W[:,ix[src]];W[:,ix[src]]=0
    for s in 'LR':
        for b in('Bust1','Bust2'): mv(f'J_Sec_{s}_{b}','J_Bip_C_UpperChest')
        for b in('SkirtBack','SkirtFront','SkirtSide'):
            for e in('','_end'): mv(f'J_Sec_{s}_{b}{e}',f'J_Bip_{s}_UpperLeg')
    W/=np.maximum(W.sum(1,keepdims=True),1e-9);return v,P,N,T,W,ix
def sample(P,T,n,seed=1):
    a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1);r=np.random.default_rng(seed);t=r.choice(len(T),n,p=a/a.sum());u=r.random((n,2));k=u.sum(1)>1;u[k]=1-u[k];b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1);return t,b
FIG=None if os.environ.get('FIG')=='0' else __import__('figura').SEKI
_c={}
def base():
    if _c: return _c
    v,P,N,T,W,ix=body();import figura;P=figura.ksztalt(P,FIG) if FIG else P;T=T[(P[T][:,:,1]<1.324).all(1)];f=H+'_t/sdf_'+__import__('hashlib').md5(repr(FIG).encode()).hexdigest()[:8]+'.npz';t,b=sample(P,T,400000);S=(P[T[t]]*b[...,None]).sum(1);n=(N[T[t]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;kd=cKDTree(S)
    r=np.random.default_rng(3);a=r.random(6000)*2*np.pi;q=.046*np.sqrt(r.random(6000));cap=np.stack([q*np.cos(a),np.full(6000,1.316),.013+q*np.sin(a)*.85],1);S2=np.concatenate([S,cap]);n2=np.concatenate([n,np.tile([0,1.,0],(6000,1))]);kd2=cKDTree(S2)
    if os.path.exists(f): F=np.load(f)['F']
    else:
        o=np.ones(NX,bool);i=np.round((S2-LO)/D).astype(int).clip(0,NX-1);o[tuple(i.T)]=0;E=nd.distance_transform_edt(o).astype(np.float32)*D;near=E<.022
        k=np.argwhere(near);p=k*D+LO;d,j=kd2.query(p,k=6,workers=2);s=((p[:,None]-S2[j])*n2[j]).sum(-1).mean(1);sg=np.zeros(NX,np.int8);sg[near]=np.where(s<0,-1,1);F=E.copy();F[near]=np.where(s<0,-1,1)*d[:,0]
        inn=nd.binary_fill_holes(sg==-1) if 0 else None;lab,nl=nd.label(~near);out=lab[0,0,0] # daleko: wnętrze tam, gdzie sąsiaduje z ujemnym pasem
        dil=nd.grey_dilation(np.where(sg<0,1,0),3)
        for q in range(1,nl+1):
            if q!=out and dil[lab==q].mean()>0: F[lab==q]*=-1
        np.savez(f,F=F)
    _c['F0']=np.load(H+'_t/sdf_'+__import__('hashlib').md5(repr(None).encode()).hexdigest()[:8]+'.npz')['F'];_c.update(v=v,P=P,N=N,T=T,W=W,ix=ix,F=F,S=S,Sn=n,kd=kd,tb=(t,b));return _c
def grid(): return np.meshgrid(*[a.astype(np.float32) for a in AX],indexing='ij')
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def curve(*pts): p=np.array(sorted(pts),float);f=PchipInterpolator(p[:,0],p[:,1]);lo,hi=p[0,0],p[-1,0];return lambda x:f(np.clip(x,lo,hi))
def closed(F,r,sig=1.2):
    """Domknięcie: tkanina napięta nad wklęśnięciami do promienia r."""
    o=F>r;d=nd.distance_transform_edt(~o).astype(np.float32)*D;C=r-d;m=nd.gaussian_filter(np.minimum(np.where(np.abs(C)<.03,C,F),F),sig);return m
def tubeY(X,Y,Z,cx,cz,rx,rzf,rzb,e=2.3):
    """Rura pionowa o przekroju superelipsy; rzf przód (z<cz), rzb tył."""
    x=np.abs(X-cx(Y));z=Z-cz(Y);rz=np.where(z<0,rzf(Y),rzb(Y));q=((x/rx(Y))**e+(np.abs(z)/rz)**e)**(1/e);return (q-1)*np.minimum(rx(Y),rz)
def at(F,P): return nd.map_coordinates(F,((np.asarray(P)-LO)/D).T,order=1,mode='nearest')
def grad(F,P,h=.004):
    g=np.stack([at(F,P+h*np.eye(3)[i])-at(F,P-h*np.eye(3)[i]) for i in range(3)],1);return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
def iso(F,lo=None,hi=None):
    a=np.maximum(((np.array(lo if lo is not None else LO)-LO)/D).astype(int),0);b=np.minimum(((np.array(hi if hi is not None else HI)-LO)/D).astype(int)+2,NX);f=F[a[0]:b[0],a[1]:b[1],a[2]:b[2]]
    V_,T,_,_=marching_cubes(f,0.);V_=V_*D+LO+a*D;return V_,T.astype(int)
def fix(V_,T,F):
    n=np.cross(V_[T[:,1]]-V_[T[:,0]],V_[T[:,2]]-V_[T[:,0]]);g=grad(F,V_[T].mean(1));k=(n*g).sum(1)<0;T=T.copy();T[k]=T[k][:,::-1];return T
def clip(V_,T,g):
    """Zostaje g<0; trójkąty na granicy cięte dokładnie."""
    d=g(V_);d=np.where(np.abs(d)<1e-6,1e-6,d);s=d[T]<0;c=s.sum(1);out=[T[c==3]];V2=[V_];n=len(V_);ed={}
    def mid(i,j):
        nonlocal n
        k=(min(i,j),max(i,j))
        if k not in ed: t=d[i]/(d[i]-d[j]);V2.append((V_[i]*(1-t)+V_[j]*t)[None]);ed[k]=n;n+=1
        return ed[k]
    add=[]
    for t,m in zip(T[(c==1)|(c==2)],s[(c==1)|(c==2)]):
        r=int(np.nonzero(m)[0][0]) if m.sum()==1 else int(np.nonzero(~m)[0][0]);a,b,e=t[r],t[(r+1)%3],t[(r+2)%3]
        if m.sum()==1: add.append((a,mid(a,b),mid(a,e)))
        else: p,q=mid(a,b),mid(a,e);add+=[(p,b,e),(p,e,q)]
    if add: out.append(np.array(add))
    V_=np.concatenate(V2);T=np.concatenate(out);return weld(V_,T)
def weld(V_,T,tol=1e-5):
    _,i,k=np.unique(np.round(V_/tol).astype(np.int64),axis=0,return_index=True,return_inverse=True);k=k.ravel();T=k[T];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];u,j=np.unique(T,return_inverse=True);return V_[i][u],j.reshape(-1,3)
def comps(V_,T,minA=2e-4):
    """Usuwa odpryski o powierzchni poniżej minA."""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    n=len(V_);c=cc(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(n,n)),False)[1][T[:,0]];a=.5*np.linalg.norm(np.cross(V_[T[:,1]]-V_[T[:,0]],V_[T[:,2]]-V_[T[:,0]]),axis=1);s=np.bincount(c,a);T=T[s[c]>minA];u,j=np.unique(T,return_inverse=True);return V_[u],j.reshape(-1,3)
def rim(V_,T,F,th,lean=0.):
    """Brzeg z grubością: pas trójkątów od krawędzi w głąb o th."""
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);k=np.sort(e,1);u,i,c=np.unique(k,axis=0,return_index=True,return_counts=True);b=e[i[c==1]]
    if not len(b): return V_,T
    s=np.unique(b);m={a:len(V_)+j for j,a in enumerate(s)};N=grad(F,V_[s]);t_=th(V_[s]) if callable(th) else np.full(len(s),th);V2=np.concatenate([V_,V_[s]-N*t_[:,None]]);B=np.array([(m[a],m[c]) for a,c in b]);return V2,np.concatenate([T,np.stack([b[:,1],b[:,0],B[:,0]],1),np.stack([b[:,1],B[:,0],B[:,1]],1)])
def reduce(V_,T,n):
    if len(T)<=n: return V_,T
    p,f=fast_simplification.simplify(V_.astype(np.float32),T.astype(np.int32),target_count=int(n),agg=5);return weld(p.astype(float),f.astype(int))
def shade(V_,T,F,ang=.55,FN=None):
    """Normalne: z pola dla powierzchni, własne dla brzegów i załamań. Zwraca wierzchołki rozdzielone na krawędziach."""
    fn=np.cross(V_[T[:,1]]-V_[T[:,0]],V_[T[:,2]]-V_[T[:,0]]);ar=np.linalg.norm(fn,axis=1,keepdims=True);fn=fn/(ar+1e-12);g=grad(F,V_) if FN is None else grad(FN,V_,.007);main=(fn[:,None]*g[T]).sum(-1).min(1)>ang
    P=[];N=[];o=0;TT=np.empty_like(T)
    for flag in(True,False):
        k=np.nonzero(main==flag)[0]
        if not len(k): continue
        u,j=np.unique(T[k],return_inverse=True);j=j.reshape(-1,3)
        if flag: n=g[u]
        else: n=np.zeros((len(u),3));[np.add.at(n,j[:,c],fn[k]*ar[k]) for c in range(3)];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        P.append(V_[u]);N.append(n);TT[k]=j+o;o+=len(u)
    return np.concatenate(P),np.concatenate(N),TT,main
def weights(P,it=0,skip=()):
    """Wagi z najbliższej powierzchni ciała, średnia z kilkunastu próbek."""
    c=base();t,b=c['tb'];d,k=c['kd'].query(P,k=24,workers=2);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);W=c['W'];T=c['T'];o=np.zeros((len(P),W.shape[1]),np.float32)
    for i in range(24):
        q=k[:,i];o+=w[:,i,None].astype(np.float32)*(W[T[t[q]]]*b[q][...,None]).sum(1).astype(np.float32)    # łokieć: waga przedramienia zależy tylko od x, żeby cięcie rąk do widoku z oczu było równe
    xe=lokiec()
    for x_,n in((-1,'L'),(1,'R')):
        i,j=c['ix'][f'J_Bip_{n}_UpperArm'],c['ix'][f'J_Bip_{n}_LowerArm']
        k=(P[:,0]*x_>xe-.06)&(P[:,0]*x_<xe+.06);t_=o[k,i]+o[k,j];l=np.clip((P[k,0]*x_-xe+.03)/.06,0,1);l=l*l*(3-2*l);o[k,i]=t_*(1-l);o[k,j]=t_*l
    return o
XE=.3277
lokiec=lambda: XE
def shell(F,cut=None,n=2000,th=.005,lo=None,hi=None,minA=2e-4,FN=None):
    V_,T=iso(F,lo,hi);T=fix(V_,T,F)
    for g in cut or []: V_,T=clip(V_,T,g)
    V_,T=comps(V_,T,minA)
    if th: V_,T=rim(V_,T,F,th)
    V_,T=reduce(V_,T,n);return shade(V_,T,F,FN=FN)
Bk=ctypes.CDLL(H+'bake.so')
def posmap(UV,T,A,size):
    o=np.zeros((size,size,4),np.float32);c=lambda a:a.ctypes.data_as(ctypes.c_void_p);UV=np.ascontiguousarray(UV,np.float32);T=np.ascontiguousarray(T,np.int32);A=np.ascontiguousarray(A,np.float32);Bk.bake(size,size,len(T),c(T),c(UV),c(A),c(o));return o
class Part:
    """Kawałek stroju: siatka, materiał, funkcja koloru paint(P,N,main)->RGB 0..1, wagi."""
    def __init__(s,name,mat,geo,paint,W=None,px=1.): s.name=name;s.mat=mat;s.P,s.N,s.T,s.main=geo;s.paint=paint;s.W=W;s.px=px
def atlas(parts,size,pad=3):
    """Jedna tekstura na materiał: UV z xatlas, kolor liczony w pozycji tekstela."""
    at_=xatlas.Atlas()
    for p in parts: at_.add_mesh((p.P*p.px).astype(np.float32),p.T.astype(np.uint32),p.N.astype(np.float32))
    co=xatlas.ChartOptions();co.max_iterations=2;co.normal_deviation_weight=1.2;po=xatlas.PackOptions();po.resolution=size;po.padding=pad;po.bruteForce=False;at_.generate(co,po)
    img=np.zeros((size,size,3),np.float32);has=np.zeros((size,size),bool);out=[];w,h=at_.width,at_.height;sc=np.array([w,h],float)/max(w,h) if 0 else np.array([1.,1.])
    for i,p in enumerate(parts):
        vm,ti,uv=at_[i];P=p.P[vm];N=p.N[vm];T=ti.astype(int);m=np.zeros(len(vm));
        for a,f in zip(T,p.main): m[a]=1. if f else m[a]
        pm=posmap(uv,T,P,size);nm=posmap(uv,T,N,size);mm=posmap(uv,T,np.repeat(m[:,None],3,1),size);k=pm[...,3]>0
        if k.any(): img[k]=p.paint(pm[k][:,:3].astype(float),nm[k][:,:3].astype(float),mm[k][:,0]>.5)
        has|=k;out.append((P,N,uv,T,vm))
    d,(iy,ix)=nd.distance_transform_edt(~has,return_indices=True);img=img[iy,ix];return out,Image.fromarray((img.clip(0,1)*255+.5).astype(np.uint8)),float(has.mean())
class Canvas2:
    """Płótno w metrach (u w prawo, w w górę) z warstwą koloru RGBA; czytane w pozycjach."""
    def __init__(s,u0,u1,w0,w1,px=2600): s.b=(u0,u1,w0,w1);s.px=px;s.im=Image.new('RGBA',(int((u1-u0)*px),int((w1-w0)*px)),(0,0,0,0))
    def q(s,p): p=np.asarray(p,float);return [((a-s.b[0])*s.px,(s.b[3]-b)*s.px) for a,b in p]
    def poly(s,pts,col,a=1.,sm=False,blur=0):
        if sm: pts=spline(pts,10,True)
        s._mask(lambda d:d.polygon(s.q(pts),fill=255),col,a)
    def _mask(s,f,col,a):
        m=Image.new('L',s.im.size);f(ImageDraw.Draw(m));m=m.filter(ImageFilter.GaussianBlur(.7));c=tuple(int(round(v*255)) for v in col)
        A=np.asarray(s.im).astype(np.float32).copy();k=np.asarray(m).astype(np.float32)[...,None]/255*a
        y,x=np.nonzero(k[...,0]>0)
        if not len(y): return
        sl=np.s_[y.min():y.max()+1,x.min():x.max()+1];B=A[sl];K=k[sl];al=B[...,3:]/255;na=K+al*(1-K);B[...,:3]=(np.array(c)*K+B[...,:3]*al*(1-K))/np.maximum(na,1e-6);B[...,3:]=na*255;A[sl]=B;s.im=Image.fromarray(A.clip(0,255).astype(np.uint8),'RGBA')
    def line(s,pts,w,col,a=1.,taper=(1,1),sm=True,closed=False):
        c=spline(pts,10,closed) if sm and len(pts)>2 else np.array(pts,float)
        if len(c)<8: c=np.stack([np.interp(np.linspace(0,1,24),np.linspace(0,1,len(c)),c[:,i]) for i in range(2)],1)
        t=np.linspace(0,1,len(c));k=np.minimum(taper[0]+(1-taper[0])*np.sin(np.pi/2*np.clip(t/.5,0,1)),taper[1]+(1-taper[1])*np.sin(np.pi/2*np.clip((1-t)/.5,0,1)));g=np.gradient(c,axis=0);g=np.stack([-g[:,1],g[:,0]],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;h=(w/2*k)[:,None];s._mask(lambda d:d.polygon(s.q(np.vstack([c+g*h,(c-g*h)[::-1]])),fill=255),col,a)
    def dash(s,pts,w,col,on=.006,off=.004,a=1.):
        c=spline(pts,20) if len(pts)>2 else np.array(pts,float);
        if len(c)<8: c=np.stack([np.interp(np.linspace(0,1,60),np.linspace(0,1,len(c)),c[:,i]) for i in range(2)],1)
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];x=np.arange(0,L[-1],on+off);f=lambda t:np.stack([np.interp(t,L,c[:,i]) for i in range(2)],-1);Q=[(s.q([f(a_),f(min(a_+on,L[-1]))])) for a_ in x];s._mask(lambda d:[d.line(q,fill=255,width=max(1,int(w*s.px))) for q in Q],col,a)
    def text(s,at_,txt,h,col,a=1.,font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',flip=False,rot=0):
        from PIL import ImageFont;f=ImageFont.truetype(font,int(h*s.px));b=f.getbbox(txt);m=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8));ImageDraw.Draw(m).text((4-b[0],4-b[1]),txt,fill=255,font=f)
        if flip: m=m.transpose(Image.FLIP_LEFT_RIGHT)
        if rot: m=m.rotate(rot,expand=True)
        x,y=s.q([at_])[0];M=Image.new('L',s.im.size);M.paste(m,(int(x-m.width/2),int(y-m.height/2)));A=Image.new('RGBA',s.im.size,tuple(int(v*255) for v in col)+(255,));s.im=Image.composite(A,s.im,M.point(lambda v:int(v*a)))
    def over(s,col,u,w,mask=None):
        """Nakłada płótno na kolory col w punktach (u,w)."""
        if not hasattr(s,'_a'): s._a=np.asarray(s.im).astype(np.float32)/255
        A=s._a;x=((u-s.b[0])*s.px-.5);y=((s.b[3]-w)*s.px-.5);ok=(x>0)&(y>0)&(x<A.shape[1]-2)&(y<A.shape[0]-2)
        if mask is not None: ok&=mask
        i=np.nonzero(ok)[0]
        if not len(i): return col
        c=np.stack([nd.map_coordinates(A[...,k],[y[i],x[i]],order=1) for k in range(4)],1);col=col.copy();col[i]=col[i]*(1-c[:,3:])+c[:,:3]*c[:,3:];return col
def spline(pts,n=12,closed=False):
    p=np.array(pts,float);q=np.vstack([p[-1:],p,p[:2]]) if closed else np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=q[i-1:i+3];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.vstack(o+([] if closed else [p[-1:]]))
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in(1,3,5)])
def inpoly(poly):
    """Odległość ze znakiem od wielokąta 2D (ujemna w środku)."""
    p=np.array(poly,float);q=np.roll(p,-1,0)
    def f(x,y):
        s=np.zeros(len(x),bool);d=np.full(len(x),1e9)
        for (a,b),(c,e) in zip(p,q):
            t=np.clip(((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2+1e-12),0,1);d=np.minimum(d,np.hypot(x-a-t*(c-a),y-b-t*(e-b)));k=((b>y)!=(e>y));s^=k&(x<(c-a)*(y-b)/(e-b+1e-12)+a)
        return np.where(s,-d,d)
    return f

_sz={}
def szum(u,v,seed=0):
    """Gładki szum 2D 0..1 o jednostkowej kratce, wyrównany do rozkładu równomiernego."""
    if seed not in _sz:
        a=np.random.default_rng(100+seed).random((256,256));q=[]
        t=np.random.default_rng(7).random((2,20000))*250;_sz[seed]=[a,None];w=np.sort(szum(t[0],t[1],seed));_sz[seed][1]=w
    a,w=_sz[seed];x=np.asarray(u,float);y=np.asarray(v,float);i=np.floor(x).astype(int);j=np.floor(y).astype(int);f=x-i;h=y-j;f=f*f*(3-2*f);h=h*h*(3-2*h);g=lambda p,q:a[p%256,q%256]
    r=(g(i,j)*(1-f)+g(i+1,j)*f)*(1-h)+(g(i,j+1)*(1-f)+g(i+1,j+1)*f)*h
    return r if w is None else np.interp(r,w,np.linspace(0,1,len(w)))

"""Droga A: siatka ganger.vrm. Punkty charakterystyczne -> odkształcenie RBF do tej samej karty projektu co B, podział Loopa, przyklejenie do rzeźby, normalne z rzeźby."""
import sys;sys.path.append('../glowa')
import numpy as np
from lib import load
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
import sculpt as sc,headB as H
from canvas import *
J,ACC=load();ss=sc.ss
_p=J['meshes'][0]['primitives'];RAW=ACC(_p[0]['attributes']['POSITION']).astype(float);UV0=ACC(_p[0]['attributes']['TEXCOORD_0']).astype(float)
cm=lambda P:np.stack([(P[:,0]-.0005)*100/sc.S,(P[:,1]-sc.Y0)*100/sc.S,-(P[:,2]+.002)*100/sc.S],1)
C=cm(RAW);TF=ACC(_p[5]['indices']).reshape(-1,3).astype(int);TE=ACC(_p[8]['indices']).reshape(-1,3).astype(int);TM=ACC(_p[1]['indices']).reshape(-1,3).astype(int)
MORPH=[ACC(t['POSITION']).astype(float)*np.array([100,100,-100])/sc.S for t in _p[0]['targets']] # 0 mrugnięcie, 1 A
X=H.SK.X;NX=H.SK.N;CL=X[::2,::2].reshape(-1,3);NC=NX[::2,::2].reshape(-1,3);TREE=cKDTree(CL)
fr=(NC[:,2]>.05)&(CL[:,2]>1.2);FT=cKDTree(CL[fr][:,:2]);zt=lambda x,y:CL[fr][FT.query(np.stack([np.atleast_1d(x),np.atleast_1d(y)],1))[1],2]
uf=np.unique(TF);PF=C[uf];src_z=lambda x,y:PF[np.argmin((PF[:,0]-x)**2+(PF[:,1]-y)**2-np.where(PF[:,2]>6,0,-99))]
def landmarks():
    s=[];t=[]
    def add(a,b): s.append(a);t.append(b)
    mid=[(24.5,22.0,4.6),(21.35,19.7,0),(19.26,18.0,0),(16.99,16.3,0),(15.02,14.9,0),(13.96,14.1,0),(12.81,13.0,0),(11.85,12.2,0),(10.33,10.9,0),(9.38,9.85,0),(8.59,9.0,0),(7.94,8.4,0),(7.49,7.95,0),(7.22,7.55,0),(6.76,7.25,0),(6.19,6.75,0),(5.81,6.1,0),(4.98,5.25,0),(4.78,4.84,0),(4.68,4.70,9.35),(4.33,4.25,0),(4.05,3.85,0),(3.07,2.95,0),(2.22,1.9,0),(1.3,.75,0),(.96,.15,0),(.79,-.25,7.9),(1.45,-.45,6.3),(2.0,-.9,5.2)]
    m=PF[np.abs(PF[:,0])<.05]
    for a,b,z in mid: add(m[np.argmin(abs(m[:,1]-a))],(0,b,z or zt(0,b)[0]))
    # brzeg oka
    ex,ey=H.EYX,H.EYY
    for q in PF[np.hypot((PF[:,0]-4.45)/1.95,(PF[:,1]-10.95)/1.18)<1.08]:
        if q[0]<0: continue
        c=np.clip((q[0]-4.45)/1.82,-1,1);u,l=H.lid(np.array([c]));up=q[1]>10.9;rr=max(np.hypot((q[0]-4.45)/1.82,(q[1]-10.9)/1.03),1);x=ex+H.EHW*c;y=ey+(u[0] if up else l[0]);x+=(q[0]-4.45)/1.82*(rr-1)*1.2;y+=(q[1]-10.9)*(rr-1)*1.0;d=(x-ex)**2+(y-ey)**2;add(q,(x,y,sc.EZ+np.sqrt(max(sc.ER**2-d,.4))))
    # usta: kontur i kącik
    for x0,y0,x1,y1 in((.7,4.98,.8,5.28),(1.4,4.95,1.5,5.12),(1.98,4.65,2.35,4.70),(.7,4.05,.7,3.88),(1.4,4.15,1.5,4.05),(1.06,4.66,1.2,4.70),(1.06,4.62,1.2,4.66),
        (1.0,7.4,1.55,7.75),(.6,7.1,.9,7.25),(.7,8.2,1.05,8.6),(.6,9.4,.75,9.8),(.9,10.5,1.0,10.9),(1.0,6.3,1.3,6.9),(2.2,7.8,2.4,7.8),(2.0,6.0,2.3,6.0),(3.2,4.6,3.2,4.6),(3.2,6.6,3.5,6.4),(1.2,1.6,1.35,.8),(2.2,2.2,2.5,1.5),(3.4,3.2,3.7,2.6),(1.2,3.0,1.3,2.9),(2.3,3.3,2.4,3.2),
        (1.5,13.0,1.6,13.4),(3,13.4,3.0,14.0),(4.6,13.4,4.2,13.95),(6.2,13.2,5.4,13.3),(7.2,12.3,6.0,12.3),(2.4,9.1,2.4,9.6),(4.2,9.0,3.9,9.7),(5.8,9.2,5.0,9.7),(6.9,9.6,5.9,9.9),(4.4,7.6,4.6,7.4),(5.6,7.4,5.6,7.4),(4.8,5.4,5.0,5.0),(4.0,14.8,3.6,15.2),(2.0,17.1,1.8,16.5),(4.2,17.2,3.6,16.6),(6.4,17.4,5.4,16.4),(7.0,15,5.9,14.8),(4.4,19,3.8,18.0),(2.6,21.3,2.3,19.6),(5,20.7,4.3,19.2)):
        add(src_z(x0,y0),(x1,y1,zt(x1,y1)[0]))
    # boki: brzeg przy uchu i kącie żuchwy (cel jawny x,y,z)
    for a,b in(((8.78,17.25,2.2),(7.0,16.6,1.6)),((8.38,19.1,2.7),(6.6,18.4,1.6)),((7.14,21.6,3.6),(5.5,20.4,2.4)),((8.8,15,1.75),(7.1,14.6,1.4)),((8.5,12,1.6),(7.2,12.2,1.2)),((7.98,10.4,1.5),(7.3,10.2,1.1)),((7.45,8.6,1.67),(7.2,8.2,.9)),((6.44,8.0,.28),(6.9,7.0,-.3)),((5.2,5.97,1.05),(6.4,4.2,-.2)),((4.18,4.34,1.9),(5.7,2.2,.3)),((3.58,3.61,2.5),(4.9,1.5,1.4)),((2.72,3.0,3.3),(3.7,.5,3.0)),((1.8,2.6,3.96),(2.5,-.4,4.2)),((6.0,6.6,3.2),(6.2,5.4,2.4)),((4.9,4.4,3.5),(5.4,2.8,3.0)),((3.6,3.1,5.0),(4.1,1.3,4.6)),((2.0,1.7,6.8),(2.7,.35,6.9))): add(np.array(a,float),b)
    s=np.array(s);t=np.array(t);m=np.abs(s[:,0])>.05;s=np.concatenate([s,s[m]*[-1,1,1]]);t=np.concatenate([t,t[m]*[-1,1,1]]);_,i=np.unique(s.round(2),axis=0,return_index=True);return s[i],t[i]
LS,LT=landmarks();RBF=RBFInterpolator(LS,LT-LS,kernel='linear',smoothing=.02,degree=1)
warp=lambda P:P+RBF(P)
def loop(T,P):
    """Podział Loopa na sklejonej topologii; zwraca macierz wag (rzadką), nowe trójkąty, wagi liniowe dla UV."""
    from scipy.sparse import lil_matrix
    _,g=np.unique(P.round(5),axis=0,return_inverse=True);g=g.ravel();n=len(P);E={};nb={}
    for t in T:
        for i in range(3):
            a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];E.setdefault((min(g[a],g[b]),max(g[a],g[b])),[]).append(c);nb.setdefault(g[a],set()).update((g[b],g[c]))
    rep={};[rep.setdefault(k,i) for i,k in enumerate(g)];bd={}
    for (a,b),c in E.items():
        if len(c)==1: bd.setdefault(a,[]).append(b);bd.setdefault(b,[]).append(a)
    M={};mid={};rows=[];uvr=[]
    for i in range(n):
        k=g[i]
        if k in bd: r=[(rep[k],.75)]+[(rep[j],.25/len(bd[k])) for j in bd[k]]
        elif k in nb: m=len(nb[k]);be=3/16 if m==3 else 3/(8*m);r=[(rep[k],1-m*be)]+[(rep[j],be) for j in nb[k]]
        else: r=[(i,1.)]
        rows.append(r);uvr.append([(i,1.)])
    nT=[]
    for t in T:
        e=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3];k=(min(a,b),max(a,b))
            if k not in mid:
                ga,gb=g[a],g[b];o=E[(min(ga,gb),max(ga,gb))];mid[k]=len(rows);rows.append([(a,.5),(b,.5)] if len(o)==1 else [(a,.375),(b,.375),(o[0],.125),(o[1],.125)]);uvr.append([(a,.5),(b,.5)])
            e.append(mid[k])
        a,b,c=t;nT+=[[a,e[0],e[2]],[e[0],b,e[1]],[e[2],e[1],c],[e[0],e[1],e[2]]]
    def mat(R):
        m=lil_matrix((len(R),n))
        for i,r in enumerate(R):
            for j,w in r: m[i,j]+=w
        return m.tocsr()
    return mat(rows),np.array(nT),mat(uvr)
WL,TS,WU=loop(TF,C);UVA=WU@UV0
def geo(blink=0,aa=0,snap=1.,sub=True):
    base=warp(C);s=lambda p:(WL@p if sub else p);P=s(base)
    if snap:
        d,i=TREE.query(P);k=np.clip(1-(d-.9)/.8,0,1)*snap;e=np.minimum(np.hypot((np.abs(P[:,0])-H.EYX)/(H.EHW*1.12),(P[:,1]-H.EYY)/.62),9);k*=ss(1.0,1.5,e)*(np.where(P[:,2]>8.3,np.clip(np.abs(P[:,1]-4.72)/.2,0,1),1));P=P+(CL[i]-P)*k[:,None]
    P[:,1]+=(H.lip(np.clip(P[:,0]/H.MHW,-1.1,1.1))+.03)*np.exp(-((P[:,1]-4.68)/.75)**2)*(P[:,2]>5)*np.exp(-np.maximum(np.abs(P[:,0])-2.3,0)**2*3)
    N=NC[TREE.query(P)[1]];off=np.zeros_like(P)
    if blink: off+=blink*(s(warp(C+MORPH[0]))-s(base))*(1-ss(12.35,13.0,P[:,1]))[:,None]
    if aa: off+=aa*(s(warp(C+MORPH[1]))-s(base))
    M=warp(C+aa*MORPH[1]) if aa else base
    return P+off,N,M
class Flat(Canvas):
    """Płótno w płaszczyźnie rzutu (przód x,y; boki z,y), przenoszone na UV przez pozycję każdego teksela: linie nie łamią się na trójkątach."""
    def __init__(s,base,n=3400):
        from PIL import Image
        s.n=n;s.L={k:[Image.new('RGB',(n,n),s.c(base)),Image.new('L',(n,n),255 if k=='f' else 0),Image.new('L',(n,n),128)] for k in('f',1,-1)}
    def px(s,p,view): s.v=view;return np.stack([(np.asarray(p)[:,0]+17)/34,(24-np.asarray(p)[:,1])/34],1)*s.n
    def _put(s,poly,col,a,blur,tgt,holes=()):
        l=s.L[s.v];s.im=l[0];s.sh=l[2];Canvas._put(s,poly,col,a,blur,tgt)
        if s.v!='f': s.im=l[1];Canvas._put(s,poly,(1,)*3,1,blur+1,'a')
    def bake(s,UV,T,P,N,size=1024,ss_=2):
        import ctypes
        from scipy import ndimage as nd
        n=size*ss_;pm=np.zeros((n,n,4),np.float32);nm=pm.copy();lib_=ctypes.CDLL('../glowa/bake.so');c=lambda a:np.ascontiguousarray(a).ctypes.data_as(ctypes.c_void_p)
        t=np.ascontiguousarray(T,np.int32);uv=np.ascontiguousarray(UV,np.float32)
        for A,o in((P,pm),(N,nm)): a=np.ascontiguousarray(A,np.float32);lib_.bake(n,n,len(t),c(t),c(uv),c(a),o.ctypes.data_as(ctypes.c_void_p))
        g=lambda im,X,Y:np.stack([nd.map_coordinates(ch,[((24-Y)/34*s.n-.5).ravel(),((X+17)/34*s.n-.5).ravel()],order=1,mode='nearest').reshape(X.shape) for ch in np.moveaxis(np.atleast_3d(np.asarray(im,np.float32)),2,0)],-1)
        x,y,z=pm[...,0],pm[...,1],pm[...,2];wf=((z>1.2)&(nm[...,2]>.02))[...,None];im0=np.array(s.L['f'][0].getpixel((3,3)),np.float32);col=np.where(wf,g(s.L['f'][0],x,y),im0);sh=np.where(wf[...,0],g(s.L['f'][2],x,y)[...,0],128.)
        for q in(1,-1):
            w=((x*q>2.6)&(nm[...,0]*q>.2))[...,None];a=g(s.L[q][1],z,y)/255*w;col=col*(1-a)+g(s.L[q][0],z,y)*a;b=g(s.L[q][2],z,y)[...,0];sh=np.where(w[...,0],np.where(np.abs(b-128)>np.abs(sh-128),b,sh),sh)
        import B;sh=B.deep(sh,pm[...,:3],nm)
        r=lambda A:A.reshape(size,ss_,size,ss_,-1).mean((1,3));return r(col).clip(0,255).astype(np.uint8),r(sh)[...,0]
class Mp: # (x,y) -> UV tekstury dawcy
    def __init__(s,P,N): f=(N[:,2]>.10)&(P[:,2]>1.5);u=np.unique(TS);f=f[u];s.f=Map2(P[u][f][:,:2],UVA[u][f]);s.s={q:Map2(P[u][(N[u][:,0]*q>.25)&(P[u][:,0]*q>2.6)][:,[2,1]],UVA[u][(N[u][:,0]*q>.25)&(P[u][:,0]*q>2.6)]) for q in(1,-1)}

"""Droga B: głowa od zera. Rzeźba z siatki sterującej, triangulacja punktów cech w (u,v), normalne z wygładzonej rzeźby."""
import numpy as np
from scipy.spatial import Delaunay
from scipy import ndimage as nd
import sculpt as sc
from canvas import *
from gbr import hx,Part,Mat
ss=sc.ss
EYX,EYY=sc.EYE;EHW=sc.EHW;MY=4.68;MHW=2.35
def lid(c,sg=1): # górny i dolny brzeg oka: c od -1 (nos) do 1 (skroń)
    q=np.clip(1-c**2,0,1);up=(.40 if sg>0 else .33)*q**.55*(1-.10*c)-.05*c;lo=-(.34*q**.7)*(1+.18*c)-.05*c;return up,lo
def lip(c,smirk=.34): # linia ust, c od -1 do 1 po x
    return -.06*np.cos(np.pi*c*1.0)*.6-.03+smirk*ss(.35,1.,c)-.05*ss(-.5,-1,c)
class Sculpt:
    def __init__(s,NU=720,NV=900):
        X,U,V,u,v=sc.build(NU,NV);s.X=X;s.NU=NU;s.NV=NV
        Xs=np.stack([nd.gaussian_filter(X[...,k],(3.0,3.0),mode=('nearest','wrap')) for k in range(3)],-1);n=sc.normals(Xs)
        if n[NV//2,NU//2,2]<0:n=-n
        s.N=n;s.scale=(np.linalg.norm(np.diff(X,axis=1),axis=2)[NV//3:NV*2//3].sum(1).mean(),np.linalg.norm(np.diff(X,axis=0),axis=2).sum(0).mean())
        g=np.stack(np.meshgrid(U,V),-1);f=(n[...,2]>.12)&(X[...,2]>1.5)&(X[...,1]<21)
        sub=(slice(None,None,3),slice(None,None,3));m=f[sub];s.front=Map2(X[sub][m][:, :2],g[sub][m])
        s.sides={}
        for sg in(-1,1):
            m=((n[...,0]*sg>.25)&(X[...,0]*sg>2.6)&(X[...,1]<22))[sub];s.sides[sg]=Map2(X[sub][m][:,[2,1]],g[sub][m])
    def at(s,uv,A=None):
        A=s.X if A is None else A;c=[np.asarray(uv)[:,1]*(s.NV-1),np.asarray(uv)[:,0]*(s.NU-1)];return np.stack([nd.map_coordinates(A[...,k],c,order=1,mode='nearest') for k in range(3)],-1)
SK=Sculpt()
# UV tekstury: przód twarzy dostaje więcej miejsca
_gu=(np.array([0,.27,.73,1.]),np.array([0,.17,.83,1.]));_gv=(np.array([0,.20,.40,.84,1.]),np.array([1,.94,.80,.07,0]))
def tuv(uv): return np.stack([np.interp(uv[:,0],*_gu),np.interp(uv[:,1],*_gv)],1)
class M3:
    def __init__(s,m): s.m=m
    def __call__(s,p): return tuv(s.m(p))
def canvas(base,size=4096): return Canvas(size,M3(SK.front),M3(SK.sides[-1]),M3(SK.sides[1]),base)
def points():
    """Punkty cech dla połowy x>=0 i lustro; pierścienie oczu i ust osobno (asymetria)."""
    P=[];tag=[]
    def add(p,r,t=''):
        for q in np.atleast_2d(p):
            if P:
                A=np.array(P);d=((A-q)*SK.scale);d=np.hypot(d[:,0],d[:,1]).min()
                if d<r: continue
            P.append(tuple(q));tag.append(t)
    eyes={};c=np.cos(np.linspace(np.pi,0,11))
    for sg in(1,-1):
        up,lo=lid(c,sg);x=EYX+EHW*c
        rings=[]
        for k,(g1,g2,gx) in enumerate(((0,0,1),(.20,.16,1.09),(.52,.42,1.28))):
            xu=EYX+EHW*gx*c;ring=np.concatenate([np.stack([xu,EYY+up+g1*np.clip(1.15-c**2*.6,0,1)],1),np.stack([xu[1:-1],EYY+lo[1:-1]-g2],1)]);uv=SK.front(ring*[sg,1]);i0=len(P)
            for q in uv: P.append(tuple(q));tag.append(f'e{k}')
            rings.append(np.arange(i0,len(P)))
        eyes[sg]=rings
    cm=np.linspace(-1,1,15);y=MY+lip(cm);x=MHW*cm;w=.012+.012*np.sqrt(np.clip(1-cm**2,0,1));i0=len(P)
    for q in SK.front(np.concatenate([np.stack([x,y+w],1),np.stack([x,y-w],1)[1:-1]])): P.append(tuple(q));tag.append('m')
    mouth=(np.arange(i0,i0+15),np.concatenate([[i0],np.arange(i0+15,i0+28),[i0+14]]))
    for g in(.33,.72,1.15): # pierścienie warg
        q=np.concatenate([np.stack([x,y+g*np.sqrt(np.clip(1.12-cm**2,0,1))],1),np.stack([x,y-g*np.sqrt(np.clip(1.12-cm**2,0,1))],1)]);add(SK.front(q),.20,'l')
    def fr(p,r):
        p=np.array(p,float);a=np.concatenate([np.stack([p,p*[-1,1]],1).reshape(-1,2)]);add(SK.front(a),r)
    for yy in np.arange(6.7,13.4,.36): fr([(xx,yy) for xx in (0,.42,.78,1.12,1.45,1.78,2.1)],.26)
    for yy in np.arange(12.6,15.2,.45): fr([(xx,yy) for xx in np.arange(0,6,.62)],.40)
    for yy in np.arange(.2,12.6,.62): fr([(xx,yy) for xx in np.arange(0,6.2,.66)],.45)
    for yy in np.arange(15,20,.95): fr([(xx,yy) for xx in np.arange(0,6.2,1.0)],.7)
    # linia żuchwy i boki: wprost z (u,v)
    vv=np.linspace(0,1,60);uu=np.linspace(0,1,61)
    v=lambda y_: float(np.interp(y_,SK.X[:,SK.NU//2,1],np.linspace(0,1,SK.NV)))
    for a in np.linspace(.0,.5,17):
        for y_ in (-.45,.1,.6): add([[.5-a,v(y_)],[.5+a,v(y_)]],.45)
    vs=np.concatenate([np.linspace(0,v(-.4),12),np.linspace(v(.6),v(20),22),np.linspace(v(20.5),1,6)])
    for v_ in vs:
        for a in np.linspace(0,.5,20): add([[.5-a,v_],[.5+a,v_]],.95 if (v_<v(14) ) else 1.35)
    for v_ in vs: add([[0,v_],[1,v_]],.05)
    P=np.array(P);return P,tag,eyes,mouth
UVP,TAG,EYES,MOUTH=points()
def tris():
    T=Delaunay(UVP*SK.scale).simplices;a=UVP[T];A=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,2,0]-a[:,0,0])*(a[:,1,1]-a[:,0,1]);T[A>0]=T[A>0][:,::-1];T=T[np.abs(A)>1e-9]
    bad=np.zeros(len(T),bool)
    for sg in(1,-1): r=EYES[sg][0];bad|=np.isin(T,r).all(1)
    mm=np.unique(np.concatenate(MOUTH));bad|=np.isin(T,mm).all(1);return T[~bad]
TR=tris()
P0=SK.at(UVP);N0=SK.at(UVP,SK.N);N0/=np.linalg.norm(N0,axis=1,keepdims=True)
def pose(blink=0,aa=0,smile=0):
    P=P0.copy()
    if blink:
        for sg in(1,-1):
            r0,r1,r2=EYES[sg];c=np.cos(np.linspace(np.pi,0,11));up,lo=lid(c,sg)
            for r,k in((r0,1.),(r1,.96),(r2,.42)):
                q=P0[r[:11]].copy();q[:,1]+=k*(lo-up+.02);d2=(np.abs(q[:,0])-EYX)**2+(q[:,1]-EYY)**2
                q[:,2]=np.maximum(P0[r[:11],2]*0+sc.EZ+np.sqrt(np.maximum((sc.ER+.02)**2-d2,.6)),q[:,2]) if k>.5 else q[:,2];P[r[:11]]=P0[r[:11]]+(q-P0[r[:11]])*blink
    if aa: P=jaw(P,P0,aa,np.isin(np.arange(len(P0)),MOUTH[1][1:-1]),np.isin(np.arange(len(P0)),MOUTH[0]))
    return P
def jaw(P,P0,aa,low,upm):
    """Otwarcie żuchwy: obrót wokół stawu, waga po stronie dolnej wargi."""
    x,y,z=P0.T;yl=MY+lip(np.clip(x/MHW,-1,1));w=ss(.10,-.9,y-yl)*ss(-1.,4.5,z);inm=np.abs(x)<MHW*.98;w=np.where(inm&(y<yl)&(z>5),np.maximum(w,.25+.75*np.sqrt(np.clip(1-(x/MHW)**2,0,1))),w);w=np.where(low,.15+.85*np.clip(1-(x/MHW)**2,0,1)**.5,w);w=np.where(upm,0,w);w*=ss(-3.5,-1.0,y)
    t=np.radians(9.5)*aa;cy,cz=9.0,0.;dy,dz=y-cy,z-cz;y2=cy+dy*np.cos(t)-dz*np.sin(t);z2=cz+dy*np.sin(t)*.6+dz*np.cos(t);Q=P.copy();Q[:,1]+=w*(y2-y);Q[:,2]+=w*(z2-z)
    m=np.exp(-((y-MY)/1.6)**2)*(z>4);Q[:,0]*=1-.07*aa*m;return Q

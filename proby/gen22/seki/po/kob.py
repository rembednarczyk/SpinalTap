"""Głowa kobieca od zera (droga B Moriego, parametry w słowniku). cm; y od brody w górę, z w przód."""
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import Delaunay
from scipy import ndimage as nd
import sculpt as m0
from canvas import *
ss,smax,ga=m0.ss,m0.smax,m0.ga
FULL=dict(name='v3',S=.985,Y0=1.373,EYE=(3.36,10.35),ER=1.75,EZ=5.92,EHW=1.60,up=.82,lo=.58,slant=.12,MY=4.15,lift=.4,cb=.36,muz=.45,orb=.30,MHW=1.38,
 fx=[.88,.73,.61,.60,.57,.63,.735,.785,.85,.880,.895,.90,.905,.91,.92,.93,.93],
 bz=[.88,.82,.80,.82,.90,.93,.95,.96,.97,.97,.97,.97,.97,.97,.97,.97,.97],
 dz=[-.9,-1.0,-1.05,-1.0,-.50,-.35,-.25,-.15,-.05,-.05,.0,-.20,-.15,0,0,0,0],
 NR=[(12.5,9.05),(11.5,8.72),(10.5,8.85),(9.5,9.32),(8.5,9.92),(7.95,10.26),(7.45,10.45),(7.1,10.34),(6.8,9.9),(6.55,9.45),(6.3,9.0)],
 brow=.12,sock=.34,cheek=.26,hol=.02,nw=.57,wing=.60,lipk=1.0,IR=1.00,irdy=.17,sig=5.,sat=1.)
MID=dict(FULL,name='v2',S=1.0,Y0=1.367,EYE=(3.46,9.75),ER=2.0,EZ=5.58,EHW=1.76,up=.95,lo=.62,slant=.09,MY=3.95,lift=.25,cb=.34,muz=.42,orb=.26,MHW=1.38,
 fx=[.86,.71,.59,.58,.56,.62,.745,.805,.905,.945,.975,.98,.985,.99,.99,.99,.99],
 NR=[(12.0,9.1),(11.0,8.74),(10.0,8.82),(9.0,9.22),(8.1,9.75),(7.55,10.05),(7.05,10.24),(6.75,10.12),(6.5,9.75),(6.25,9.4),(6.0,9.0)],
 brow=.04,sock=.18,cheek=.22,hol=.0,nw=.50,wing=.40,lipk=.8,IR=1.20,irdy=.22,sig=7.,sat=1.)
def face_ops(x,y,z,p):
    a=np.abs(x);ex,ey=p['EYE'];ER=p['ER'];dy=ey-11.25;k=p['EHW']/1.46;nx=p['nw']
    z=z+p['brow']*np.exp(-((y-(13.75+dy-.5*ss(3.6,5.6,a)))/.7)**2)*ss(.4,1.6,a)*ss(6.1,4.4,a)
    z=z-p['sock']*ga(a,y,ex-.5,ey+1.0,1.5,.65)-.20*ga(a,y,ex-1.6,ey+.1,.6,.9)
    d2=(a-ex)**2+(y-ey)**2;d_=np.sqrt(d2);zs=np.where(d_<ER*.95,p['EZ']+np.sqrt(np.maximum(ER**2-d2,1e-6)),p['EZ']+ER*.312-(d_-ER*.95)*5);z=smax(z,zs,.26)
    z=z+p['cheek']*ga(a,y,4.5,9.3,1.6,1.2)-p['hol']*ga(a,y,4.5,6.4,1.2,1.6)
    my=p['MY'];q=p['lipk'];w=p['MHW']/1.72
    z=z+.22*ga(a,y,0,my+1.0,1.7,.9)+.42*q*ga(a,y,.42*w,my+.40,1.05*w,.34)+.50*q*ga(a,y,0,my-.50,1.05*w,.38)-.26*ga(a,y,0,my-1.35,1.3,.42)+.36*ga(a,y,0,1.45+p['lift']*.7,1.05,.8)
    z=z-.20*np.exp(-((y-my)/.15)**2)*ss(1.95*w,1.3*w,a)-.07*ga(a,y,1.85*w,my,.32,.36)-.07*ga(a,y,0,my+1.35,.26,.6)
    yy=np.array(p['NR'])[::-1];zr=np.interp(y,yy[:,0],yy[:,1]);zr=nd.gaussian_filter1d(zr,3.0,axis=0)
    off=p['NR'][6][0]-8.1;Y=y-off
    t=np.interp(Y,[6.9,7.5,8.2,9.2,10.5,12.5],[.35,.42,.36,.20,.20,.28])*nx/.74;wd=np.interp(Y,[6.8,7.3,8.0,8.8,10,11.5,13],[1.05,1.18,1.18,.98,.88,.92,1.25])*nx/.74
    on=ss(6.75,7.0,Y)*ss(13.6,12.4,Y);c=1-ss(0,1,((a-t)/(wd-t)).clip(0,1));zn=np.where(on>0,(z*(1-c)+zr*c),z);z=z+(np.maximum(zn,z)-z)*on
    ww=p['wing'];tip=p['NR'][6][1];d=((a-.92*nx/.74)/(.50))**2+((y-(7.68+off))/.52)**2;al=np.where(d<1,tip-2.05+1.15*ww*np.sqrt(np.maximum(1-d,1e-6)),0);return smax(z,al,.14)
def rows(p):
    R=m0.R.copy()
    for i in range(len(R)):
        R[i,:,0]*=p['fx'][i];z=R[i,:,2];f=ss(-1.,3.,z);R[i,:,2]=z*(f+(1-f)*p['bz'][i])+p['dz'][i]*f
    # broda zebrana w łagodny czubek, żuchwa miększa
    for i,(k,yy) in {4:(.93,.10),5:(.93,.05)}.items(): R[i,1:4,0]*=k*.90;R[i,4,0]*=.95
    R[6,1:4,0]*=.93;R[6,4,0]*=.96;R[6,2:4,2]-=.12
    L=p['lift'];R[3,:6,1]+=np.array([.9,.85,.75,.55,.3,.1]);R[4,:4,1]+=np.array([.30,.28,.18,.05])+L*np.array([1,1,.8,.4]);R[5,:4,1]+=L*np.array([1,1,.8,.4]);R[6,:3,1]+=L*.4;R[4,:3,2]-=.35;R[5,:3,2]-=np.array([.10,.22,.25]);R[5,:4,1]+=np.array([-.22,-.10,.16,.30]);R[4,:3,1]+=np.array([-.15,-.05,.1])
    return R
class Sculpt:
    def __init__(s,p,NU=720,NV=900):
        s.p=p;R=rows(p);f=np.concatenate([R[:, :0:-1]*[-1,1,1],R],1);f=np.concatenate([f[:, :1]*[0,1,1],f[:,1:]],1)
        du=np.linalg.norm(np.diff(f,axis=1),axis=2)[3:14].mean(0);u=np.concatenate([[0],np.cumsum(du)]);u/=u[-1]
        dv=np.linalg.norm(np.diff(f,axis=0),axis=2)[:,2:-2].mean(1)+.25;v=np.concatenate([[0],np.cumsum(dv)]);v/=v[-1]
        g=np.concatenate([f[:,:-1],f[:,:1]],1);A=CubicSpline(u,g,axis=1,bc_type='periodic')(np.linspace(0,1,NU));X=CubicSpline(v,A,axis=0)(np.linspace(0,1,NV))
        x,y,z=X[...,0],X[...,1],X[...,2];fr=ss(1.0,3.0,z)*ss(-.3,.5,y)*ss(18,16,y);z=z+(face_ops(x,y,z,p)-z)*fr;a=np.abs(x);sx=np.sign(x);ey=p['EYE'][1];my=p['MY'];fz=ss(1.5,4,z)
        bc=p['cb']*ga(a,y,4.7,ey-1.75,2.0,1.5)*fz-p['orb']*ga(a,y,5.5,ey+.35,1.1,.8)*fz;bm=p['muz']*ga(a,y,3.1,my+.3,1.15,1.7)*fz;x=x+sx*(bc*.8-bm*.45);z=z+bc*.7-bm+.24*ga(a,y,0,my,1.5,.75)*fz
        a=np.abs(x);nk=ss(-1.6,-3.5,y);xs=np.interp(y,[-13,-9,-5,-1],[.6,1.3,2.4,3.4]);z=z+nk*(.30*np.exp(-((a-xs)/.7)**2)-.18*np.exp(-((a-xs+1.2)/.7)**2))*ss(-3,-.5,z)
        X=np.stack([x,y,z],-1);s.X=X;s.NU=NU;s.NV=NV;U=np.linspace(0,1,NU);V=np.linspace(0,1,NV)
        nn=lambda q:m0.normals(np.stack([nd.gaussian_filter(X[...,k],(q,)*2,mode=('nearest','wrap')) for k in range(3)],-1));w=(ss(2.6,1.3,np.abs(X[...,0]))*ss(-1.2,.0,X[...,1])*ss(p['EYE'][1]+1.5,p['EYE'][1],X[...,1])*(X[...,2]>4))[...,None];n=nn(p['sig'])*w+nn(16.)*(1-w);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-12
        if n[NV//2,NU//2,2]<0:n=-n
        s.N=n;s.scale=(np.linalg.norm(np.diff(X,axis=1),axis=2)[NV//3:NV*2//3].sum(1).mean(),np.linalg.norm(np.diff(X,axis=0),axis=2).sum(0).mean())
        g=np.stack(np.meshgrid(U,V),-1);sub=(slice(None,None,3),)*2;m=((n[...,2]>.12)&(X[...,2]>1.2)&(X[...,1]<21))[sub];s.front=Map2(X[sub][m][:, :2],g[sub][m]);s.sides={}
        for sg in(-1,1):
            m=((n[...,0]*sg>.25)&(X[...,0]*sg>2.2)&(X[...,1]<22))[sub];s.sides[sg]=Map2(X[sub][m][:,[2,1]],g[sub][m])
    def at(s,uv,A=None):
        A=s.X if A is None else A;c=[np.asarray(uv)[:,1]*(s.NV-1),np.asarray(uv)[:,0]*(s.NU-1)];return np.stack([nd.map_coordinates(A[...,k],c,order=1,mode='nearest') for k in range(3)],-1)
_gu=(np.array([0,.27,.73,1.]),np.array([0,.17,.83,1.]));_gv=(np.array([0,.20,.40,.84,1.]),np.array([1,.94,.80,.07,0]))
def tuv(uv): return np.stack([np.interp(uv[:,0],*_gu),np.interp(uv[:,1],*_gv)],1)
class M3:
    def __init__(s,m): s.m=m
    def __call__(s,p): return tuv(s.m(p))
VOW=dict(a=(1.,.94),i=(.16,1.12),u=(.22,.70),e=(.45,1.06),o=(.72,.76)) # otwarcie żuchwy, szerokość ust
class Head:
    def __init__(s,p):
        s.p=p;s.K=Sculpt(p);s.points();T=Delaunay(s.UV*s.K.scale).simplices;a=s.UV[T];A=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,2,0]-a[:,0,0])*(a[:,1,1]-a[:,0,1]);T[A>0]=T[A>0][:,::-1];T=T[np.abs(A)>1e-9];bad=np.zeros(len(T),bool)
        for sg in(1,-1): bad|=np.isin(T,s.eyes[sg][0]).all(1)
        bad|=np.isin(T,np.unique(np.concatenate(s.mouth))).all(1);s.P0=s.K.at(s.UV);s.N0=s.K.at(s.UV,s.K.N);s.N0/=np.linalg.norm(s.N0,axis=1,keepdims=True);s.Tall=T[~bad];bad|=(s.P0[T][:,:,1]<-6.6).all(1);s.T=T[~bad]
    def lid(s,c,sg=1):
        p=s.p;q=np.clip(1-c**2,0,1);sl=p['slant'];up=p['up']*q**.55*(1+.06*c)+sl*c;lo=-p['lo']*q**.75*(1+.16*c)+sl*c;return up,lo
    def lip(s,c): return .05*np.cos(np.pi*c)-.02+.07*ss(.45,1.,np.abs(c)) # prawie prosta, kąciki lekko w górę
    def world(s,X): return np.stack([X[...,0]*s.p['S']/100,s.p['Y0']+X[...,1]*s.p['S']/100,-X[...,2]*s.p['S']/100-.002],-1)
    def points(s):
        K=s.K;p=s.p;P=[];ex,ey=p['EYE'];EHW=p['EHW'];MY=p['MY'];MHW=p['MHW']
        def add(q_,r):
            for q in np.atleast_2d(q_):
                if P:
                    A=np.array(P);d=(A-q)*K.scale
                    if np.hypot(d[:,0],d[:,1]).min()<r: continue
                P.append(tuple(q))
        s.eyes={};c=np.cos(np.linspace(np.pi,0,13))
        for sg in(1,-1):
            up,lo=s.lid(c,sg);rings=[]
            for g1,g2,gx in((0,0,1),(.38,.16,1.12),(.80,.44,1.32)):
                xu=ex+EHW*gx*c;r=np.concatenate([np.stack([xu,ey+up+g1*np.clip(1.15-c**2*.6,0,1)],1),np.stack([xu[1:-1],ey+lo[1:-1]-g2],1)]);i0=len(P)
                for q in K.front(r*[sg,1]): P.append(tuple(q))
                rings.append(np.arange(i0,len(P)))
            s.eyes[sg]=rings
        s.nc=13;cm=np.linspace(-1,1,15);y=MY+s.lip(cm);x=MHW*cm;w=.012+.010*np.sqrt(np.clip(1-cm**2,0,1));i0=len(P)
        for q in K.front(np.concatenate([np.stack([x,y+w],1),np.stack([x,y-w],1)[1:-1]])): P.append(tuple(q))
        s.mouth=(np.arange(i0,i0+15),np.concatenate([[i0],np.arange(i0+15,i0+28),[i0+14]]))
        for g in(.26,.55,.90):
            h=g*np.sqrt(np.clip(1.12-cm**2,0,1));add(K.front(np.concatenate([np.stack([x,y+h],1),np.stack([x,y-h],1)])),.17)
        def fr(q,r):
            q=np.array(q,float);c_=(q[:,0]-ex)/EHW;u_,l_=s.lid(np.clip(c_,-1,1));q=q[~((np.abs(c_)<1.28)&(q[:,1]<ey+u_+1.0)&(q[:,1]>ey+l_-.40))]
            if not len(q): return
            add(K.front(np.stack([q,q*[-1,1]],1).reshape(-1,2)),r)
        for yy in np.arange(6.5,13.0,.34): fr([(xx,yy) for xx in(0,.30,.58,.86,1.14,1.45,1.8)],.23)
        for yy in np.arange(12.4,15.2,.5): fr([(xx,yy) for xx in np.arange(0,6,.66)],.45)
        for yy in np.arange(.2,12.6,.62): fr([(xx,yy) for xx in np.arange(0,5.6,.66)],.45)
        for yy in np.arange(15,20,1.1): fr([(xx,yy) for xx in np.arange(0,6.,1.15)],.9)
        v=lambda y_: float(np.interp(y_,K.X[:,K.NU//2,1],np.linspace(0,1,K.NV)))
        for a in np.linspace(.0,.5,17):
            for y_ in(-.45,.1,.6): add([[.5-a,v(y_)],[.5+a,v(y_)]],.45)
        vs=np.concatenate([np.linspace(0,v(-.4),11),np.linspace(v(.6),v(20),19),np.linspace(v(20.5),1,5)])
        for v_ in vs:
            for a in np.linspace(0,.5,18): add([[.5-a,v_],[.5+a,v_]],1.05 if v_<v(12) else 1.75)
        for v_ in vs: add([[0,v_],[1,v_]],.05)
        s.UV=np.array(P)
    def pose(s,blink=0,**vow):
        p=s.p;P=s.P0.copy();ex,ey=p['EYE'];n=s.nc
        if blink:
            for sg in(1,-1):
                c=np.cos(np.linspace(np.pi,0,n));up,lo=s.lid(c,sg)
                for r,k in zip(s.eyes[sg],(1.,1.,.28)):
                    q=s.P0[r[:n]].copy();q[:,1]+=k*(lo*.80-up+.02);d2=(np.abs(q[:,0])-ex)**2+(q[:,1]-ey)**2
                    if k>.5:q[:,2]=np.maximum(p['EZ']+np.sqrt(np.maximum((p['ER']+.03)**2-d2,.6)),q[:,2])
                    P[r[:n]]=s.P0[r[:n]]+(q-s.P0[r[:n]])*blink
                    if k>.9: # dolna powieka lekko w górę
                        rl=r[n:];P[rl,1]+=-lo[1:-1]*.20*blink
        for k,w in vow.items():
            if w: o,wd=VOW[k];P+=(s.jaw(s.P0,o,wd)-s.P0)*w
        return P
    def jaw(s,P,aa,wd=1.,inner=None):
        p=s.p;x,y,z=P.T;MY,MHW=p['MY'],p['MHW'];c=np.clip(x/MHW,-1,1);yl=MY+s.lip(c)
        w=ss(.10,-.9,y-yl)*ss(-1.,4.5,z);inm=np.abs(x)<MHW*.98;bow=np.sqrt(np.clip(1-(x/MHW)**2,0,1));w=np.where(inm&(y<yl)&(z>5),np.maximum(w,.25+.75*bow),w)
        if inner is None: low=np.isin(np.arange(len(P)),s.mouth[1][1:-1]);upm=np.isin(np.arange(len(P)),s.mouth[0]);w=np.where(low,.06+.94*bow**1.25,w);w=np.where(upm,0,w)
        w=w*ss(-3.5,-1.0,y);t=np.radians(8.5)*aa;dy,dz=y-8.8,z;Q=P.copy();Q[:,1]+=w*(dy*np.cos(t)-dz*np.sin(t)-dy);Q[:,2]+=w*(dy*np.sin(t)*.6+dz*np.cos(t)-dz)
        m=np.exp(-((y-MY)/1.3)**2)*np.exp(-(np.maximum(np.abs(x)-MHW,0)/1.0)**2)*(z>4);Q[:,0]*=1+(wd-1)*m;Q[:,2]+=(1-wd)*.7*m*(wd<1)
        up=ss(-.05,.25,y-yl)*np.exp(-((y-yl)/.8)**2)*bow*(z>4);Q[:,1]+=.16*aa*up*(1 if inner is None else 0);
        if inner is None: Q[:,1]+=np.where(upm,.16*aa*bow,0)-.16*aa*up*upm
        return Q
def canvas(K,base,size=4096): return Canvas(size,M3(K.front),M3(K.sides[-1]),M3(K.sides[1]),base)
def texpos(K,size):
    a=(np.arange(size)+.5)/size;U,V=np.meshgrid(a,a);u=np.interp(U.ravel(),_gu[1],_gu[0]);v=np.interp(-V.ravel(),-_gv[1],_gv[0]);q=np.stack([u,v],1);return K.at(q).reshape(size,size,3),K.at(q,K.N).reshape(size,size,3)

import sys,time
from face import *
from scene import *
import os
def g(P,c,r): return np.exp(-(((P-np.array(c))/np.array(r))**2).sum(1))
def ss(a,b,x): t=((x-a)/(b-a)).clip(0,1);return t*t*(3-2*t)
def deform(P0):
    """Odkształcenie w metrach; przód -Z, symetria przez |x|, na końcu asymetria kącika."""
    P=P0.astype(np.float64).copy();sg=np.sign(P[:,0]);sg[sg==0]=1;P[:,0]=np.abs(P[:,0]);Q=P.copy()
    front=ss(.02,-.03,Q[:,2])
    def add(c,r,d):
        w=g(Q,c,r)[:,None];P[:]+=w*np.array(d)
    y=Q[:,1]
    # szczęka szersza i kwadratowa, broda niżej
    jaw=ss(1.575,1.515,y)*front;P[:,0]*=1+jaw*.20*ss(.0,.03,Q[:,0]);P[:,1]-=jaw*ss(1.53,1.495,y)*.010
    add((.035,1.500,-.085),(.018,.014,.03),(.010,-.003,-.006))   # kąt brody
    add((.0,1.497,-.10),(.022,.012,.03),(0,-.001,-.007))         # podbródek w przód
    add((.062,1.522,-.045),(.024,.026,.045),(.006,-.004,0))       # obwisłe policzki
    add((.055,1.553,-.075),(.016,.014,.03),(-.004,0,.006))       # zapadnięcie
    add((.066,1.582,-.07),(.016,.011,.03),(.004,.001,-.004))     # kość policzkowa
    add((.040,1.630,-.095),(.030,.009,.03),(0,-.003,-.006))      # łuk brwiowy
    # nos
    add((0,1.592,-.112),(.010,.014,.03),(0,0,-.007))             # garb
    add((0,1.563,-.125),(.013,.012,.02),(0,-.005,-.004))         # koniuszek niżej
    n=g(Q,(0.008,1.558,-.113),(.013,.012,.018));P[:,0]+=n*Q[:,0]*.75
    n=g(Q,(0.004,1.590,-.108),(.012,.022,.016));P[:,0]+=n*Q[:,0]*.45
    # oczy: niższe, mniejsze, kącik w dół
    c=np.array([.043,1.6015]);w=np.exp(-(((Q[:,0]-c[0])/.036)**2+((y-c[1])/.020)**2)**1.5)*front
    P[:,0]+=w*(c[0]-Q[:,0])*.13;P[:,1]+=w*((c[1]-y)*.34-.0015-(Q[:,0]-c[0])*.07-.0030*g(Q,(.046,1.611,-.09),(.022,.008,.03))/np.maximum(w,.2))
    # uszy większe
    w=ss(.088,.097,Q[:,0])*ss(-.03,-.018,Q[:,2])*(y<1.66)*(y>1.55);P[:,1]+=w*((y-1.6)*.16-.004);P[:,0]+=w*.003
    P[:,0]*=sg
    return P
def smirk(P,P0):
    w=g(P0,(.026,1.534,-.10),(.014,.012,.03));P[:,1]+=w*.0035;P[:,0]+=w*.0015
    return P
L=dict(eye=(.0530,1.5988),ehw=.0190,nose=1.5535,nw=.0165,mouth=(.0262,1.5361),brow=1.6255,chin=1.487,hair=1.69,lids=1,smirk=.0026,lift=.0045)
def okulary(ey=1.5935,ex=.0395,z=-.121,hw=.0265,hh=.0185,r=.0011):
    ps=[];m=Mat(None,(.36,.35,.37),0,0,.0006);lens=Mat(np.full((2,2,4),(210,235,240,26),np.uint8),(1,1,1),2,.0,0,0)
    for s in(-1,1):
        t=np.linspace(0,2*np.pi,29)[:-1];sq=.75;cx=np.sign(np.cos(t))*np.abs(np.cos(t))**sq;sy=np.sign(np.sin(t))*np.abs(np.sin(t))**sq
        X=ex+hw*cx;Y=ey+hh*sy-.001;Z=z+.010*((X-.012)/.06).clip(0)**2*3
        q=np.stack([s*X,Y,Z],1);P,N,U,T=tube(q,r,6,True);ps.append(Part('okulary',P,N,U,T,m))
        T=[[0,i,i+1] for i in range(1,27)];ps.append(Part('szklo',q,np.tile([0,.2,-1.],(28,1)),np.zeros((28,2)),T if s<0 else [t[::-1] for t in T],lens))
        sm=Mat(np.full((2,2,4),(245,250,255,80),np.uint8),(1,1,1),2,.0,0,0)
        for a,b in((-.62,-.34),(-.20,-.12)):
            c=lambda u,v:(s*ex+hw*u,ey-.001+hh*v,z+.010*max((s*(s*ex+hw*u)-.012)/.06,0)**2*3-.0003)
            ps.append(Part('odblask',[c(a+.25,.8),c(b+.25,.8),c(b-.1,-.75),c(a-.1,-.75)],np.tile([0,.2,-1.],(4,1)),np.zeros((4,2)),[[0,1,2],[0,2,3]],sm))
        h=[(s*(ex+hw),ey+.006,z+.0105),(s*.088,ey+.008,z+.030),(s*.0985,ey+.004,-.02),(s*.101,ey-.002,.004)];P,N,U,T=tube(h,r*1.1,5);ps.append(Part('zausznik',P,N,U,T,m))
    q=[(-(ex-hw),ey+.005,z),(-.006,ey+.010,z-.004),(.006,ey+.010,z-.004),(ex-hw,ey+.005,z)];P,N,U,T=tube(q,r,6);ps.append(Part('mostek',P,N,U,T,m))
    return ps

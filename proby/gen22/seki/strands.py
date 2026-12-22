"""Kosmyki zaczesane do tyłu na powierzchni czaszki (wspólne dla A i B)."""
from paint import *
from scene import hx,Mat,Part,normals
C0=np.array([0,1.628,-.005])
def raycast(P,T,dirs,o=C0):
    """Najdalsze trafienie promieni ze środka czaszki w siatkę."""
    A=P[T[:,0]].astype(float);E1=P[T[:,1]]-A;E2=P[T[:,2]]-A;r=np.zeros(len(dirs));s=o-A;q=np.cross(s,E1)
    for i,d in enumerate(dirs):
        h=np.cross(d,E2);a=(E1*h).sum(1);f=1/np.where(np.abs(a)<1e-14,1e-14,a);u=f*(s*h).sum(1);v=f*(q@d);t=f*(E2*q).sum(1)
        k=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>0);r[i]=t[k].max() if k.any() else np.nan
    return r
def strand_tex(seed=5):
    rng=np.random.default_rng(seed);W=512;H=256;o=np.zeros((H,W,4),np.float32)
    dark,mid,lt=hx('#3b393f'),hx('#7b7a7e'),hx('#c9c7c3')
    for b in range(8): # 8 odcieni pasm od ciemnego do siwego
        x0=b*64;k=b/7;im=np.full(64,.0);n=np.interp(np.arange(64),np.linspace(0,63,17),rng.random(17));lum=k*.72+(n-.5)*.62+.12
        ridge=1-np.abs(np.arange(64)-32)/32;lum+=(ridge-.6)*.25
        for y in range(H):
            l=lum+.05*np.sin(y*.05+n*6);c=np.where((l<.3)[:,None],dark,np.where((l<.58)[:,None],mid*.8+dark*.2,np.where((l<.85)[:,None],mid*.5+lt*.5,lt)));o[y,x0:x0+64,:3]=c
    o[...,3]=1;return (o*255).astype(np.uint8)
def strands(P,T,hl,seed=2,n=46,lift=.006,seg=9):
    """hl: funkcja linii włosów y(|s|). Zwraca jedną część."""
    rng=np.random.default_rng(seed);VP=[];VU=[];VT=[];mat=Mat(strand_tex(),(1,1,1),0,0,.0011,0)
    plan=[]
    for layer,(m,back) in enumerate(((n//2,.0),(n//3,.45),(n//4,.8))):
        for i in range(m):
            f=(i+.5+rng.uniform(-.42,.42))/m*2-1;plan.append((f*.128,back,layer))
    for s,back,layer in plan:
        a=s/RS;y=hl(abs(s))+.001;p0=np.array([np.sin(a)*.09,y,-np.cos(a)*.09+Z0]);d0=p0-C0;d0/=np.linalg.norm(d0)
        side=min(1,abs(s)/.12);d1=np.array([np.sin(a)*(.45+.35*side),.28-.95*side,1.]);d1/=np.linalg.norm(d1)
        om=np.arccos(np.clip(d0@d1,-1,1));L=rng.uniform(.62,.82) if layer==0 else rng.uniform(.5,.62);t0=back*.62
        tt=np.linspace(t0,min(1.0,t0+L),seg);D_=(np.sin((1-tt)*om)[:,None]*d0+np.sin(tt*om)[:,None]*d1)/np.sin(om)
        r=raycast(P,T,D_);r=np.where(np.isnan(r),np.nanmean(r),r);k=np.linspace(0,1,seg)
        wd=rng.uniform(.0075,.0165)*np.array([min(1,.55+2.2*x)*(1-max(0,(x-.55)/.45)**1.6*.97) for x in k]);vol=lift*(1-side*.55)
        h=-.001+vol*np.sin(np.pi*np.clip(k*1.25,0,1))**.8*(1.0 if layer else 1.15)+layer*.0006+rng.uniform(-.0012,.0012)*np.minimum(1,k*4);h[-1]=-.0005
        c=C0+D_*(r+h)[:,None];g=np.gradient(c,axis=0);b=np.cross(g,D_);b/=np.linalg.norm(b,axis=1,keepdims=True)
        tone=int(np.clip(rng.normal(2.2+4.2*side**1.5,1.1),0,7));o=len(VP)
        for j in range(seg):
            for q,(u,z) in enumerate(((-1,-.0030),(-.5,.0004),(0,.0014),(.5,.0004),(1,-.0030))):
                VP.append(c[j]+b[j]*wd[j]*u+D_[j]*z);VU.append(((tone+.06+.88*(u+1)/2)/8,k[j]*.95+.02))
        for j in range(seg-1):
            for q in range(4):
                A_=o+j*5+q;VT+=[[A_,A_+5,A_+1],[A_+1,A_+5,A_+6]]
    VP=np.array(VP);VT=np.array(VT);N=normals(VP,VT)
    if (N*(VP-C0)).sum(1).mean()<0: VT=VT[:,::-1];N=-N
    return Part('kosmyki',VP,N,VU,VT,mat)

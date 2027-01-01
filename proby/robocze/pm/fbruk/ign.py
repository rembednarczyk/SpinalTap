import numpy as np
h=128
Y,X=np.mgrid[0:h,0:h]+.5
ign=np.mod(52.9829189*np.mod(X*0.06711056+Y*0.00583715,1),1)
def bil(t,x,y):
    x=x-.5;y=y-.5;i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j
    g=lambda a,b:t[np.clip(b,0,h-1),np.clip(a,0,h-1)]
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
fy,fx=np.mgrid[40:200,40:200]+.5
def res(taps):
    out=[]
    for th in(.2,.35,.5,.65,.8):
        t=(ign>th).astype(float)
        s=sum(w*bil(t,(fx+a)/2,(fy+b)/2) for a,b,w in taps)/sum(w for *_,w in taps)
        out.append(s.std())
    return np.mean(out),max(out)
def now(o): return [(a*o,b*o,.15) for a in(1,-1) for b in(1,-1)]+[(a*o*2.8,0,.1) for a in(1,-1)]+[(0,a*o*2.8,.1) for a in(1,-1)]
for o in(1,1.7): print('dzis',o,res(now(o)))
def ring(o,k,wa=.15,wb=.1): return [(a*o,b*o,wa) for a in(1,-1) for b in(1,-1)]+[(a*k,0,wb) for a in(1,-1)]+[(0,a*k,wb) for a in(1,-1)]
best=sorted((res(ring(o,k,wa,wb))[0],o,k,wa) for o in np.arange(.6,3.6,.2) for k in np.arange(0,6.1,.4) for wa,wb in((.15,.1),(.125,.125),(.1,.15)))
print(best[:8]); print([b for b in best if b[1]<=2.2 and b[2]<=3.3][:5])
def box(d): return [(a,b,1) for a in d for b in d]
for d in((-2,0,2),(-3,-1,1,3),(-4,-2,0,2,4)): print(len(d)**2,d,res(box(d)))
# 8 taps rotated
import itertools
def rot(p): return [(x*c-y*s,x*s+y*c,w) for x,y,w in p for c,s in((1,0),(0,1),(-1,0),(0,-1))]
r=np.random.default_rng(1);bb=(9,)
for lim in(2.6,3.4):
    bb=(9,)
    for _ in range(4000):
        a=r.uniform(-lim,lim,4);w=r.uniform(.3,.7);p=rot([(a[0],a[1],w),(a[2],a[3],1-w)]);q=res(p)
        if q[0]<bb[0]: bb=(q[0],q[1],lim,np.round(a,2),round(w,2))
    print(bb)

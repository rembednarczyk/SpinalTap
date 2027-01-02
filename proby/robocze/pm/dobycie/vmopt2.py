import numpy as np,json,sys
from scipy.optimize import differential_evolution
from scipy.spatial import ConvexHull
from vmopt import rot
V={k:json.load(open(f'r4v/ostrze-{k}.json')) for k in('desk','pion','tel')}
P0=np.array(V['desk']['pts']); P0=P0[ConvexHull(P0).vertices]; L=[]
# zagęszczone krawędzie: wierzchołki całej broni co 6
P1=np.concatenate([P0,np.array(V['desk']['pts'])[::6]])
def run(v,right,down,tip,roll,st,p,n=21,P=P1):
    th=np.tan(v['fov']/2); top=[]; tt=[]; t=np.argmax(P[:,1])
    for i in range(n+1):
        d=i/n; e=st*d+(1-st)*d*d*(3-2*d); a=1-e; b=a**p
        X=P@rot(b*tip,0,b*roll)+np.array(v['pos'])+np.array([a*right,-a*down,0]); z=np.maximum(X[:,2],.03)
        x=(X[:,0]/(z*th*v['aspect'])+1)/2; y=(X[:,1]/(z*th)+1)/2; ins=(x>=0)&(x<=1)&(y>=0)&(X[:,2]>.05)
        top.append(min(1,y[ins].max()) if ins.any() and i>0 else 0.); tt.append((x[t],y[t]))
    return np.array(top),np.array(tt)
def cost(q,full=False):
    out=[]
    for v in V.values():
        top,tt=run(v,*q); s=np.abs(np.diff(top)).max(); ins=lambda a:-.0<=a[0]<=1 and 0<=a[1]<=1
        k=max([np.hypot(*(b-a)) for a,b in zip(tt,tt[1:]) if ins(a) and ins(b)]+[0]); out.append((s,k))
    if full: return [(round(100*a),round(100*b)) for a,b in out]
    return max(max(a,.8*b) for a,b in out)+.002*abs(q[3])+.02*abs(q[1]-.6)
if __name__=='__main__':
    for st in((0,0),(0,1)):
        r=differential_evolution(cost,[(-.2,.5),(.3,1.1),(-.6,1.6),(-1.6,1.6),(st[0],st[1]+1e-6),(.5,3)],seed=1,maxiter=60,popsize=12,tol=1e-4,workers=2,updating='deferred')
        print(st,np.round(r.x,2),round(r.fun,3),cost(r.x,True)); print([round(100*x) for x in run(V['desk'],*r.x)[0]])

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
        d=i/n; a=(1-d)**st if st>=1 else 1-(st*d+(1-st)*d*d*(3-2*d)); b=a**p
        X=P@rot(b*tip,0,b*roll)+np.array(v['pos'])+np.array([a*right,-a*down,0]); z=np.maximum(X[:,2],.03)
        x=(X[:,0]/(z*th*v['aspect'])+1)/2; y=(X[:,1]/(z*th)+1)/2; ins=(x>=0)&(x<=1)&(y>=0)&(X[:,2]>.05)
        top.append(min(1,y[ins].max()) if ins.any() and i>0 else 0.); tt.append((x[t],y[t]))
    return np.array(top),np.array(tt)

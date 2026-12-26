import sys;PO='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki/po';sys.path[:0]=[PO]
import numpy as np
from vrmio import V
v=V(PO+'/v2.vrm');J,A=v.J,v.A;q0=J['meshes'][1]['primitives']
P=A[q0[0]['attributes']['POSITION']].astype(float)
def tr(i): return A[q0[i]['indices']].reshape(-1,3)
print([ (J['materials'][q['material']]['name'][-14:],q['attributes']['POSITION']) for q in q0])
Tb=np.concatenate([tr(0),tr(1),tr(2)]);Tt=tr(3)
def slice_(T,ax,val):
    X=P[T];d=X[:,:,ax]-val;o=[]
    for i,j in((0,1),(1,2),(2,0)):
        k=d[:,i]*d[:,j]<0;t=(d[k,i]/(d[k,i]-d[k,j]))[:,None];o.append(X[k,i]*(1-t)+X[k,j]*t)
    return np.concatenate(o)
for nm,T in(('cialo',Tb),('tops',Tt)):
    print(nm)
    for y in np.arange(.86,1.37,.03):
        s=slice_(T,1,y);s=s[np.abs(s[:,0])<.16]
        if len(s): print(round(y,3),'x',s[:,0].min().round(3),s[:,0].max().round(3),'z',s[:,2].min().round(3),s[:,2].max().round(3),len(s))
print('noga L (x<0)')
for y in np.arange(.02,.9,.06):
    s=slice_(Tb,1,y);s=s[s[:,0]<0]
    if len(s): print(round(y,3),'x',s[:,0].min().round(3),s[:,0].max().round(3),'z',s[:,2].min().round(3),s[:,2].max().round(3))
print('reka')
for nm,T in(('c',Tb),('t',Tt)):
  for x in np.arange(-.10,-.60,-.04):
    s=slice_(T,0,x);s=s[s[:,1]>1.15]
    if len(s): print(nm,round(x,3),'y',s[:,1].min().round(3),s[:,1].max().round(3),'z',s[:,2].min().round(3),s[:,2].max().round(3))

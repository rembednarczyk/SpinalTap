import time,sys
from gbr import *
import sculpt as sc
t=time.time();X,U,V,u,v=sc.build(480,600);W=sc.world(X);n=sc.normals(W)
if (n[300,240]@np.array([0,0,-1]))<0:n=-n
T=sc.grid_tris(*X.shape[:2]);p=Part('g',W.reshape(-1,3),n.reshape(-1,3),None,T,Mat(col=hx('#d9a27c')))
print(time.time()-t);ims=[render([p],y,size=560,ss=2,h=.34,target=(0,1.6,0)) for y in(0,-40,40,-90)];print(time.time()-t);sheet(ims,4,D+sys.argv[1])

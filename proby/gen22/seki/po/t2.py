import time;t=time.time()
from gbr import *
import sculpt as sc,headB as H
print(len(H.TR),'trojkatow',len(H.P0),time.time()-t)
def one(P): return [Part('g',sc.world(P),H.N0*[1,1,-1],H.tuv(H.UVP),H.TR,Mat(col=hx('#d9a27c')))]
ims=[render(one(H.P0),y,size=600,ss=2,h=.32,target=(0,1.6,0)) for y in(0,35,90)]+[render(one(H.pose(1,0)),0,size=600,ss=2,h=.32),render(one(H.pose(0,1)),0,size=600,ss=2,h=.32),render(one(H.pose(0,1)),35,size=600,ss=2,h=.32)];sheet(ims,3,D+'s2.png');print(time.time()-t)

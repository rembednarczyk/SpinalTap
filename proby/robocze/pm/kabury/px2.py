import sys; sys.argv=['x','shots/d1']
from sim import *
J,ms=load('shots/d1'); VP=np.array(J['vp']).reshape(4,4); win=(640,780,170,300)
b=raster(ms,VP,1280,720,win,mk(0,lambda s,z:0))[1]>=100
out=[]
for k in (2,2.5,3,4):
    g=raster(ms,VP,1280,720,win,mk(k,lambda s,z:0))[1]>=100; print(k,(b&~g).sum()); out.append(np.where(b&~g,255,np.where(g,60,150)))
Image.fromarray(np.hstack(out).astype('uint8')).resize((140*4*3,130*3),0).save('zz4.png')

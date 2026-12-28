from PIL import Image
import numpy as np, math
def cam(eye,tgt,fov,W=1280,H=720):
    e=np.array(eye);f=np.array(tgt)-e;f/=np.linalg.norm(f)
    r=np.cross([0,1,0],f);r/=np.linalg.norm(r);u=np.cross(f,r);t=math.tan(math.radians(fov)/2)
    def p(q):
        d=np.array(q)-e;z=d@f;return (W/2*(1+(d@r)/z/t/(W/H)),H/2*(1-(d@u)/z/t))
    return p
B=cam((316.2,1.5,-83.4),(316.4,-.4,-91.5),46)
for n,q in dict(oknoL=(320.2,1.05,-94),oknoP=(315.4,1.05,-94),bruk93=(315.4,.05,-93)).items(): print(n,[round(v) for v in B(q)])
# szyby: srodek 5.59-10.37 => x 320.2..315.4 ; prawe 10.9-15.7 => x 314.9..310.1
import sys
def L(f):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255;print(f,a.shape);return a@[.299,.587,.114]
for f in ['przed/bruk-22','po/bruk-22','low-przed/bruk-22','low/bruk-22']:
    a=L(f+'.png');o=[]
    for nm,(xa,xb) in dict(srodek=(320.2,315.4),prawe=(314.9,310.1)).items():
        for z0,z1 in [(-93,-91),(-92.5,-89.5),(-92,-88),(-91,-87)]:
            c=[B((x,.05,z)) for x in(xa,xb) for z in(z0,z1)]
            xs=[v[0] for v in c];ys=[v[1] for v in c]
            x0,x1,y0,y1=[int(v) for v in(max(0,min(xs)),min(1279,max(xs)),max(0,min(ys)),min(719,max(ys)))]
            o.append(f'{nm}[{z0},{z1}] {a[y0:y1,x0:x1].mean():.3f}')
    print('  ','; '.join(o)); 
C=cam((316.4,1.2,-82.6),(316.6,2.2,-94),46)
for f in ['przed/a10-22','po/a10-22','po/a10-13','low-przed/a10-22','low/a10-22']:
    a=L(f+'.png');o=[]
    for nm,(xa,xb) in dict(lewe=(325.5,320.75),srodek=(320.2,315.45),prawe=(314.9,310.1)).items():
        p,q=C((xa,3.9,-94)),C((xb,1.1,-94));x0,x1=sorted((p[0],q[0]));y0,y1=sorted((p[1],q[1]))
        x0,x1,y0,y1=int(max(0,x0)),int(min(1279,x1)),int(y0),int(y1)
        o.append(f'{nm} {x0}-{x1},{y0}-{y1} {a[y0:y1,x0:x1].mean():.3f}')
    print('  ','; '.join(o))

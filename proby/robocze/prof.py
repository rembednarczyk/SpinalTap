import sys,numpy as np
from PIL import Image
def prof(f,eye,cel,fov,xs,zs,y=-0.0):
    I=np.asarray(Image.open(f).convert('RGB'))/255.;H,W=I.shape[:2]
    e=np.array(eye);d=np.array(cel)-e;d/=np.linalg.norm(d);r=np.cross([0,1,0],d);r/=np.linalg.norm(r);u=np.cross(d,r);k=H/2/np.tan(np.radians(fov)/2)
    for z in zs:
        o=[]
        for x in xs:
            v=np.array([x,y,z])-e;w=v@d;px=W/2+(v@r)/w*k;py=H/2-(v@u)/w*k
            if 3<px<W-3 and 3<py<H-3:
                P=I[int(py)-2:int(py)+3,int(px)-6:int(px)+7].reshape(-1,3);m=np.median(P,0);o.append('%3d,%3d L%.2f (%d/%d/%d)'%(px,py,m@[.2126,.7152,.0722],*(m*255)))
            else:o.append('-')
        print('z%.1f'%z,' | '.join(o))
K={'w-prog':((321.5,1.7,-76),(316.4,.9,-93.6),60),'koi':((318.5,1.6,-78.5),(316.5,5,-93.6),58),'w-pas':((308,1.7,-88.5),(330,.8,-93.5),60)}
for k in sys.argv[2:]:
    print('==',sys.argv[1],k);prof(f'{sys.argv[1]}/{k}.png',*K[k],[312,314,318,321,324],[-93.8,-93.3,-92.5,-91.5,-90.5,-89.5,-88.5])

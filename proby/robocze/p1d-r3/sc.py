import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
C={'prog':[(80,320,180,400),(230,255,290,330),(80,250,130,310),(640,300,690,340)],'mega':[(505,300,560,480),(300,190,400,225),(190,400,290,470),(960,330,1000,400),(1040,60,1060,130)],'zdobienia':[(757,170,825,250),(925,250,955,430),(600,240,680,290),(1110,240,1170,290)],'m0':[(745,20,860,90),(990,170,1015,215)]}
E={'prog':'prog-22','mega':'mega-22','zdobienia':'zdobienia-22','m0':'m0'}
P='../ocena-p1d1-r2/'
def st(p,b):
    a=np.asarray(Image.open(p).convert('RGB')).astype(float);l=a@np.array([.2126,.7152,.0722])/255;x,y,X,Y=b
    r=l/(G(l,24)+1/255);ll=l[y:Y,x:X];c=a[y:Y,x:X].reshape(-1,3).mean(0)
    m=np.median(ll);k=np.abs(ll-m)<.6*m  # bez okien i kresek
    return 'jasn %.3f mur %.3f lok %.3f R/B %.2f'%(ll.mean(),ll[k].std()/m,r[y:Y,x:X].std(),(c[0]+4)/(c[2]+4))
for n in C:
    for b in C[n]:
        print(n,b); print('   przed',st(P+'przed/%s.png'%E[n],b)); print('   r2   ',st(P+'po/%s.png'%E[n],b))
        for v in sys.argv[1:]: print('   '+v.ljust(5),st('out/%s-%s.png'%(v,n),b))

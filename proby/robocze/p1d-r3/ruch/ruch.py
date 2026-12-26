import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
L=lambda p:np.asarray(Image.open(p).convert('L')).astype(float)
for w in('przed','r2','po'):
    m=[L(f'{w}/{n}.png') for n in('m0','m1')]; o=[L(f'{w}/{n}.png') for n in('m0','o1','o2')]
    print(w,'marsz zm>12 %.1f'%(100*(abs(m[1]-m[0])>12).mean()),'obrot zm>12 %.1f %.1f'%tuple(100*(abs(b-a)>12).mean() for a,b in zip(o,o[1:])),'migot %.1f'%(100*((abs(o[1]-o[0])>12)&(abs(o[2]-o[1])>12)&(np.sign(o[1]-o[0])!=np.sign(o[2]-o[1]))).mean()))
    # reszta po dopasowaniu lokalnym na wycinkach ścian
    for n,(x,y) in {'klinika':(660,80),'fiolet':(1030,170),'bruk':(700,560),'ramen':(330,250)}.items():
        for a,b,nm in((m[0],m[1],'marsz'),(o[0],o[1],'obrot')):
            t=a[y:y+48,x:x+48];best=1e9
            for dy in range(-10,11):
                for dx in range(-45,46):
                    if x+dx<0: continue
                    q=b[y+dy:y+dy+48,x+dx:x+dx+48]; e=abs(q-t).mean()
                    if e<best:best=e;s=(dx,dy)
            print('  ',n,nm,'reszta %.2f'%best,s,'zmiennosc %.1f'%t.std())

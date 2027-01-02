from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter as G, shift
def L(f): return np.asarray(Image.open(f).convert('L'),float)
def lk(a,b):
    a,b=G(a,1.2),G(b,1.2); gy,gx=np.gradient(a); d=b-a
    m=np.abs(d)<25
    A=np.array([[np.sum((gx*gx)[m]),np.sum((gx*gy)[m])],[np.sum((gx*gy)[m]),np.sum((gy*gy)[m])]])
    return -np.linalg.solve(A,[np.sum((gx*d)[m]),np.sum((gy*d)[m])])
for k in ['zdob','mega']:
    a,b=L(f'wyr-dzis-{k}.png'),L(f'wyr-07-{k}.png')
    print(k,'przesunięcie całości px',lk(a,b).round(3),'sr. jasność',a.mean().round(2),b.mean().round(2),'śr.|różnica|',np.abs(G(a,1)-G(b,1)).mean().round(2))
    H,W=a.shape
    for n,s in [('lewo',np.s_[:,:W//3]),('prawo',np.s_[:,2*W//3:]),('góra',np.s_[:H//3]),('dół',np.s_[2*H//3:])]: print('  ',n,lk(a[s],b[s]).round(3))
    c=shift(a,(0.5,0.5),order=1); print('  wzorzec 0,5 px:',lk(a,c).round(3))
ims=[Image.open(f'wyr-{v}-{k}.png').convert('RGB').resize((800,450)) for k in ['zdob','mega'] for v in ['dzis','07']]
S=Image.new('RGB',(1600,900))
for i,m in enumerate(ims): S.paste(m,((i%2)*800,(i//2)*450))
S.save('ark-wyr.png')

import sys;sys.path.insert(0,'.')
from lib import *
import bodylines as bl
b=pickle.load(open('cialo.pkl','rb'))[0]
im=np.asarray(b.shade.convert('L')).astype(float);c=np.asarray(b.image.convert('RGB')).astype(float)
n=model.unit(b.n)
for y0 in(.70,.60,.42,.38,.34,.26):
    k=np.flatnonzero((np.abs(b.p[:,1]-y0)<.012)&(b.p[:,0]<0)&(np.abs(b.p[:,0])<.2));a=bl.about_the_leg(np.abs(b.p[k,0]),b.p[k,2],b.p[k,1]);o=np.argsort(a);k=k[o];a=a[o]
    lv=bl.levels(b.p[k],n[k],.0013);uv=b.uv[k]%1;s=im[(uv[:,1]*1024).astype(int).clip(0,1023),(uv[:,0]*1024).astype(int).clip(0,1023)]
    print(y0,' '.join('%d:%d/%d'%t for t in zip(a,lv,s)))

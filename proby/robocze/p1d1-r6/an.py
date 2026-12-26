import numpy as np,sys,os
from PIL import Image
from scipy.ndimage import gaussian_filter as G
S='/tmp/claude-0/s/999399459739/scratchpad/'
W=np.array([.2126,.7152,.0722])
D=[('bez',S+'farba-r4/zdj/przed/'),('a781',S+'farba-r4/p0/'),('r5',S+'p1d1-r6/zdj/przed/'),('r6',S+'p1d1-r6/zdj/po/')]
def A(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)
for k,bs in {'dachy':[(955,575,975,700),(1080,580,1100,700),(1108,590,1128,700),(985,575,1010,600),(840,600,880,640)],'mega-dzien':[(452,250,480,300),(445,330,452,470),(560,330,575,480),(300,215,440,235)]}.items():
  for x,y,X,Y in bs:
    o=[]
    for d,p in D:
      l=G(A(p+k+'.png')@W,.8)[y:Y,x:X]; o.append(f"{d} {l.mean()/255:.3f}/{l.std()/l.mean():.3f}")
    print(k,(x,y),*o)
for k in sorted(os.listdir(D[3][1])):
    a,b=A(D[2][1]+k),A(D[3][1]+k); d=np.abs(a-b).max(2); print(k,'zmienione >8: %.2f%%'%(100*(d>8).mean()),'srednia jasnosc %.4f -> %.4f'%((a@W).mean()/255,(b@W).mean()/255))

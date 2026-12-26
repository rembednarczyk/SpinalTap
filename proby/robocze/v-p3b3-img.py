from PIL import Image
import numpy as np
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
for d in ['mig-przed','mig3','mig4','mig5','mig6']:
  for n in ['kurt50','mega']:
    a=[L(f'pm/p3b3/{d}/{n}-{i}.png') for i in range(3)]
    out=[]
    for t in (24,30,40):
      # flash: pixel in middle frame differs from both neighbours in the same sense
      d1=a[1]-a[0]; d2=a[1]-a[2]
      f=((d1*d2>0)&(np.minimum(abs(d1),abs(d2))>t)).any(axis=2).mean()*100
      g=(abs(d1).max(2)>t).mean()*100
      out.append((t,round(f,3),round(g,3)))
    print(d,n,out)
def diff(p,q):
  a,b=L(p),L(q); d=abs(a-b).max(2); ys,xs=np.nonzero(d); return (int((d>0).sum()),int(d.max()),(xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else None)
import itertools
for n in ['mega-22','prog-22']:
  ds=['par-c','par-c2','par-d','par-d2']
  for p,q in itertools.combinations(ds,2): print(n,p,q,diff(f'pm/p3b3/{p}/{n}.png',f'pm/p3b3/{q}/{n}.png'))

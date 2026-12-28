from PIL import Image; import numpy as np
from scipy.ndimage import shift
from scipy.optimize import minimize
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/'
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)@[.2126,.7152,.0722]
for d in ('zdj/ruch-przed','zdj/ruch','zdj3/ruch'):
  a,b,c=[L(f'{P}{d}/m{i}-22.png') for i in range(3)]
  for n,(x0,y0,x1,y1) in {'A':(560,250,660,330),'B':(330,250,400,330),'C':(1000,250,1080,330)}.items():
    g=lambda q:q[y0-6:y1+6,x0-6:x1+6]
    out=[]
    for u,v in ((a,b),(b,c)):
      best=min((np.abs(shift(g(u),(dy,dx),order=1)[6:-6,6:-6]-g(v)[6:-6,6:-6]).mean(),dx,dy) for dx in np.arange(-5,5.1,.5) for dy in np.arange(-1,1.1,.5)); out.append(best)
    lo,hi=np.percentile(g(a),[10,90]); print(d,n,' '.join(f'{o[0]:.1f}({o[1]},{o[2]})' for o in out),f'rozp {lo:.0f}-{hi:.0f}')

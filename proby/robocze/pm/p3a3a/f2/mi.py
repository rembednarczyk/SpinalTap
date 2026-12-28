# mi.py plik nazwa:x0,y0,x1,y1 ... : HSV mediany, jasność, p90/p10 pola, std/śr
import sys, numpy as np, colorsys
from PIL import Image
im=np.asarray(Image.open(sys.argv[1]).convert('RGB'))/255.
for a in sys.argv[2:]:
  n,b=a.split(':');x0,y0,x1,y1=map(int,b.split(','));p=im[y0:y1,x0:x1].reshape(-1,3)
  l=p@[.299,.587,.114]; m=np.median(p,0); mm=p.mean(0); h,s,v=colorsys.rgb_to_hsv(*m); q=np.percentile(l,[10,90])
  print(f"{n:14s} odc {h*360:5.0f} nas {s:.2f} V {v:.2f} RGB {np.round(m*255).astype(int)} L {l.mean():.3f} p90/p10 {q[1]/q[0]:.2f} std/sr {l.std()/l.mean():.2f}")

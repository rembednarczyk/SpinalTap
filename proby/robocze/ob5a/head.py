import numpy as np
from PIL import Image
import glob
O="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/fr/"
def top(f):
  a=np.array(Image.open(f).convert("RGB")).astype(int)
  return a[40:330,250:420]
def sh(a,b):
  best=None
  for d in range(-14,15):
    x=a[20:-20];y=b[20+d:b.shape[0]-20+d];e=np.abs(x-y)[40:200].mean()
    if best is None or e<best[0]:best=(e,d)
  return best[1]
for lab,r in (("3/4 kierunek 90 (3-4.5 s)",range(90,135)),("3/4 kierunek 270 (9-10.5)",range(270,315)),("bok kierunek 90 (15-16.5 s)",range(450,495))):
  fs=[top(O+"%04d.png"%(i+1)) for i in r]
  print(lab,"przesuniecie glowy px/kl filmu:",[sh(a,b) for a,b in zip(fs,fs[1:])])
fs=[top(f) for f in sorted(glob.glob(O+"z*.png"))]
print("4x wolniej boki",[sh(a,b) for a,b in zip(fs,fs[1:])])

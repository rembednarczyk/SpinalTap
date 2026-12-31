import sys
from PIL import Image
import numpy as np
W=np.array([.2126,.7152,.0722])
for p in sys.argv[1:]:
  q=np.asarray(Image.open(p).convert('RGB').resize((1280,720))).astype(float)/255@W
  print(p[-34:],'cien',(q<.12).mean().round(4),'korona koi' if 'koi' in p else '',np.percentile(q[0:260,1080:1280],[10,25,50,75,90]).round(3) if 'koi' in p else '')

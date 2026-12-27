# najdluzszy czarny odcinek w poprzek plaszcza przy pasie, kucanie z boku
import numpy as np
from scipy import ndimage as nd
from PIL import Image
R='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
for w,box in ((0,(280,325,100,235)),(1,(350,400,100,240))):
  for b in('klatki3','klatki5'):
    o=[]
    for k in (33,36,40,50,60,70,80,90,95,100,102):
        im=np.asarray(Image.open(f'{R}{b}/11-{w}/{k:04d}.jpg').convert('L')).astype(float)[box[0]:box[1],box[2]:box[3]]
        ink=im<14; lab,n=nd.label(ink,np.ones((3,3))); 
        m=0
        for i in range(1,n+1):
            y,x=np.where(lab==i)
            if np.ptp(x)>2*np.ptp(y): m=max(m,np.ptp(x)+1)
        o.append(f'{k}:{m*.249:.1f}')
    print(w,b,' '.join(o))

import numpy as np
from PIL import Image
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
a=np.fromfile(D+'p.bin','<f4').reshape(256,256)[::-1]*1.4-1.1
o=[]
for c in (.15,.35,.6,.9):
    m=a+c>0; print(c,m.mean().round(3)); o.append(np.tile(m,(2,2)).repeat(1,0))
Image.fromarray((np.hstack(o)*160+60).astype('uint8')).save(D+'p.png')

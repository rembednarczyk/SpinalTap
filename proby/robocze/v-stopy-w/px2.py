from PIL import Image
import numpy as np
from scipy.ndimage import uniform_filter
S="/tmp/claude-0/s/999399459739/scratchpad/"
n=13; w=9096/n
for d in ("film-przed","film-po2"):
    im=np.array(Image.open(S+f"stopy/{d}/powalony.png").convert("RGB")).astype(int)
    r,g,b=im[...,0],im[...,1],im[...,2]
    o=(r>95)&(r-g>35)&(g-b>5)&(b<150)
    dark=((r<60)&(g<60)&(b<60)).astype(float)
    trous=uniform_filter(dark,13)>0.5
    m=o&trous
    for y0,y1,nm in ((0,510,"bok"),(510,1020,"przod")):
        res=[];tot=[]
        for i in range(n):
            x0=int(i*w)+ (330 if nm=="przod" else 300); x1=int((i+1)*w)
            sub=m[y0:y1,x0:x1]; dk=trous[y0:y1,x0:x1]
            res.append(int(sub.sum())); tot.append(int(dk.sum()))
        print(d,nm,res,sum(res),"ciemne",tot)

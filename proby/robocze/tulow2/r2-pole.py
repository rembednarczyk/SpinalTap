import sys
from PIL import Image
import numpy as np
# jasny niebieski rabka: kadr hana chod-przod-blisko, prawy brzeg spodnicy
def pole(d,i,box=(330,380,420,480)):
    a=np.asarray(Image.open(f"{d}/{i:04d}.jpg").convert("RGB")).astype(int)
    x0,y0,x1,y1=box; a=a[y0:y1,x0:x1]
    r,g,b=a[...,0],a[...,1],a[...,2]
    m=(b>140)&(b-r>60)&(r>45)&(g>70)&(g<170)
    return int(m.sum())
d=sys.argv[1]
print(d[-60:],[pole(d,i,tuple(map(int,sys.argv[2].split(',')))) for i in range(0,63)])

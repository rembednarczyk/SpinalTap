import sys,colorsys,numpy as np
from PIL import Image
def m(f,b):
    a=np.asarray(Image.open(f).convert('RGB').crop(b)).reshape(-1,3).astype(float); c=np.median(a,0); h,s,v=colorsys.rgb_to_hsv(*(c/255)); return c.astype(int).tolist(), round((h*360+180)%360-180,1)
for d in sys.argv[1:]:
    for n,k,b in (('prog','koi',(392,330,404,337)),('prog','koi2',(446,346,456,352)),('prog','lomb',(286,325,296,333)),('sc3','klin',(1190,370,1250,400)),('zdobienia','klin',(920,284,940,296)),('zdobienia','ramen',(468,384,480,404))):
        try: print(d,n,k,m(f'{d}/{n}.png',b))
        except FileNotFoundError: pass

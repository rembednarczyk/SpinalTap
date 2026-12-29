import sys,colorsys,numpy as np
from PIL import Image
for a in sys.argv[1:]:
    f,b=a.split('@');x0,y0,x1,y1=map(int,b.split(','));p=np.asarray(Image.open(f).convert('RGB'))[y0:y1,x0:x1].reshape(-1,3)
    def d(q,n):
        if len(q)<20:return print(f,b,n,'brak')
        m=np.median(q,0)/255;h=colorsys.rgb_to_hsv(*m);print(f,b,n,len(q),(m*255).astype(int).tolist(),'odcień %d nas %.2f jasn %.0f'%(h[0]*360,h[1],255*(m@[.3,.59,.11])))
    d(p,'całość');r=p[p[:,0]>p[:,2].astype(int)+int(__import__("os").environ.get("M","3"))];d(r,'cieplejsze (r>b)')

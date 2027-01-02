from PIL import Image;import numpy as np
a=np.asarray(Image.open('/root/wzor-seki/e14b/po-poprawkach/orto-cz-spodnie/orto.png').convert('RGB')).astype(int)
for n,(x0,y0,x1,y1) in {'fałda nogawki':(375,1025,395,1040),'szew nogawki':(345,1050,395,1060),'pas':(300,425,340,450)}.items():
    r=a[y0:y1,x0:x1].reshape(-1,3);b=np.median(r,0);s=r.sum(1);o=np.argsort(s)[:20];print(n,b,r[o].mean(0).round())

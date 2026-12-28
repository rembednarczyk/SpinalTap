from PIL import Image
import numpy as np
W=[.299,.587,.114]; V=[.2126,.7152,.0722]
A=lambda f:np.asarray(Image.open(f+'.png').convert('RGB')).astype(float)/255
for nm,b in {'srodek caly':(360,400,645,570),'srodek lewa polowa':(365,425,470,560),'srodek pod lawka':(530,500,640,560),'prawe':(865,420,1125,545),'prawe srodek':(900,430,1100,530)}.items():
    print(nm,[f"{f} {(A(f)[b[1]:b[3],b[0]:b[2]]@W).mean():.3f}/{A(f)[b[1]:b[3],b[0]:b[2]].max(2).mean():.3f}" for f in ['przed/bruk-22','po/bruk-22','low-przed/bruk-22','low/bruk-22']])
for nm,b in {'lewe':(5,238,330,440),'srodek':(385,238,653,440),'prawe':(865,238,1112,440)}.items():
    print(nm,[f"{f} {(A(f)[b[1]:b[3],b[0]:b[2]]@W).mean():.3f}" for f in ['przed/a10-22','po/a10-22','po/a10-13','przed/a10-13','low-przed/a10-22','low/a10-22']])

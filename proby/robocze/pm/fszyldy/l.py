import sys,numpy as np
from PIL import Image
# l.py plik x0 y0 x1 y1 (ułamki kadru)
f=sys.argv[1]; b=[float(x) for x in sys.argv[2:6]]
im=Image.open(f).convert('RGB'); w,h=im.size
a=np.asarray(im.crop((int(b[0]*w),int(b[1]*h),int(b[2]*w),int(b[3]*h))),float)/255
L=a@[.2126,.7152,.0722]; M=a.max(2)
print(f[-40:],'mediana L %.3f srednia %.3f p90 %.3f; HSL-mediana %.3f; max>0.8 %.1f%%'%(np.median(L),L.mean(),np.quantile(L,.9),np.median((a.max(2)+a.min(2))/2),100*(M>.8).mean()))

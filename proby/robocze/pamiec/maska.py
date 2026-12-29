import sys,glob,os
import numpy as np
from PIL import Image, ImageFilter
z,sz=sys.argv[1:3]
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
for f in sorted(glob.glob(z+'/po/*.png')):
    n=os.path.basename(f)
    r=[L(f),L(z+'/przed/'+n)]; s=[L(sz+'/po/'+n),L(sz+'/przed/'+n)]
    d=lambda a,b:np.abs(a-b).max(2)
    ds=d(*s); dz=d(*r)
    # szum: wszystkie pary obrazów bazy (3 obrazy: przed oraz para szumu)
    m=np.maximum.reduce([ds,d(r[1],s[0]),d(r[1],s[1])])>0
    m3=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))>0
    out=(dz>0)&~m3
    print(f"{n:18} po/przed {(dz>0).sum():6} szum {(ds>0).sum():6} | >16: {(dz>16).sum():6} / {(ds>16).sum():6} | poza maską szumu (3 px): {out.sum()} max {dz[out].max() if out.any() else 0}")

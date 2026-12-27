import sys, numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter, minimum_filter, gaussian_filter
def lum(p): 
    a=np.asarray(Image.open(p).convert("RGB")).astype(float)/255
    return a@[.2126,.7152,.0722]
def m(a,b,name):
    A,B=lum(a),lum(b); h=A.shape[0]; sl=slice(int(h*.55),int(h*.93))
    r=max(3,h//60)*2+1
    lo,hi=minimum_filter(A,r),maximum_filter(A,r)
    ex=np.maximum(0,np.maximum(B-hi,lo-B))[sl]; d=np.abs(A-B)[sl]
    print(f"{name}: sr. roznica {d.mean():.4f}, p99 {np.quantile(d,.99):.3f}; poza otoczeniem: sr. {ex.mean()*1000:.2f}e-3, p99.9 {np.quantile(ex,.999):.3f}, >0,1: {(ex>.1).mean()*100:.3f}%")
if sys.argv[1]=="film":
    S=sys.argv[2]
    for x in (316,324,332):
        for t in ("przed","po2"): m(f"{S}/film/{t}/s{x}a.png",f"{S}/film/{t}/s{x}b.png",f"marsz {x} {t}")
else:
    D=sys.argv[2]
    for i in range(3):
        for t in ("bez","po"): m(f"{D}/{t}-{i}a.png",f"{D}/{t}-{i}b.png",f"obrot {i} {t}")

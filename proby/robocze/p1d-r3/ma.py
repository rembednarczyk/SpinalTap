import numpy as np
from PIL import Image
from PIL import ImageFilter
W='../wizja/shots/pelna-moc-%s.png'
def L(a): return a@np.array([.2126,.7152,.0722])
def st(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im)/255.; l=L(a); mx=a.max(2);mn=a.min(2); s=(mx-mn)/np.maximum(mx,1e-3)
    sh=(l<.12); mid=(l>=.12)&(l<.45)
    c=a[(l<.12)&(l>.02)].mean(0)*255
    g=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(3)),float); d=np.asarray(im.convert('L'),float)
    return dict(cien=round(100*sh.mean(),1),czern=round(100*(l<.04).mean(),1),p5=round(np.percentile(l,5),3),med=round(np.median(l),3),p95=round(np.percentile(l,95),3),std=round(l.std(),3),swiatlo=round(100*(l>.45).mean(),1),satmid=round(s[mid].mean(),2),satsh=round(s[sh].mean(),2),cienRGB=[int(x) for x in c],lokkontr=round(np.abs(d-g).mean(),2))
for k in ['zdobienia','prog','mega']:
    for n,p in (('wizja',W%k),('przed',f'przed/{k}-22.png'),('po',f'../p1d-r3/out/c-{k}.png')): print(k,n,*['%s %s'%(q,float(v) if not isinstance(v,list) else v) for q,v in st(p).items() if q in('cien','czern','p5','med','satsh','cienRGB','lokkontr')])

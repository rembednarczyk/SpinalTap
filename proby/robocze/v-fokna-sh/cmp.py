import glob,os
from PIL import Image, ImageChops
import numpy as np
for p in sorted(glob.glob('zdjecia-*/po/*.png'),key=os.path.basename):
    q=p.replace('/po/','/przed/')
    a,b=[np.asarray(Image.open(x).convert('RGB')).astype(int) for x in(q,p)]
    d=np.abs(a-b).max(2)
    ys,xs=np.nonzero(d>8)
    box=(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else ''
    print(os.path.basename(p)[:-4],'rozne>0 %.3f%%'%(100*(d>0).mean()),'>8 %.3f%%'%(100*(d>8).mean()),'max',d.max(),box)
def ark(names,out,cols=3,w=800,ver=('po',)):
    ims=[]
    for n in names:
        for v in ver: ims.append(Image.open(glob.glob(f'zdjecia-*/{v}/{n}.png')[0]).convert('RGB').resize((w,w*9//16)))
    r=(len(ims)+cols-1)//cols;o=Image.new('RGB',(w*cols,w*9//16*r))
    for i,m in enumerate(ims): o.paste(m,(i%cols*w,i//cols*(w*9//16)))
    o.save(out)
ark(['fe-ulicaz','fe-klinika','fe-koi','fe-deptak','fe-prog','fe-mega'],'szesc.jpg',cols=2,w=800)

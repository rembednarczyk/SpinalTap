import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
a,b=sys.argv[1:3]
for n in ['lawka','mega','stolik','rynek','low-lawka','low-stolik','dzien']:
    A,B=[np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(int) for d in (a,b)]
    d=np.abs(A-B).max(2); s=nd.uniform_filter((A-B).mean(2).astype(float),15)
    ys,xs=np.where(d>20)
    print(n,'średnio %.3f max %d  >8: %.3f%%  >20: %d'%(d.mean(),d.max(),100*(d>8).mean(),(d>20).sum()),'średnia różnica %.4f'%(A-B).mean(),'najw. w oknie 15 px %.2f'%np.abs(s).max(), (xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else '')

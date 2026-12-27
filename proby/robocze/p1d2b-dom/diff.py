import sys,os
from PIL import Image
import numpy as np
d=sys.argv[1]; out=[]
for n in sorted(os.listdir(d+'/po')):
    a=np.asarray(Image.open(f'{d}/przed/{n}').convert('RGB')).astype(int); b=np.asarray(Image.open(f'{d}/po/{n}').convert('RGB')).astype(int)
    m=abs(a-b).max(2); L=lambda x:np.median(x@[.2126,.7152,.0722]/255)
    print(n, 'różne>8: %.2f%%'%(100*(m>8).mean()), '>24: %.2f%%'%(100*(m>24).mean()), 'mediana L %.3f %.3f'%(L(a),L(b)), 'średnia różnica %.2f'%abs(a-b).mean())
    v=np.clip(m*4,0,255).astype('uint8'); h=np.vstack([a.astype('uint8'),b.astype('uint8'),np.dstack([v]*3)]); im=Image.fromarray(h); im.thumbnail((900,1550)); out.append(im)
W=Image.new('RGB',(sum(i.width for i in out),max(i.height for i in out))); x=0
for i in out: W.paste(i,(x,0)); x+=i.width
W.thumbnail((2400,1600)); W.save(sys.argv[2])

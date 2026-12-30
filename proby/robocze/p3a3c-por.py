# p3a3c-por.py: różnica full-* na ścianie kliniki, gałąź wobec main i main wobec main; migotanie w seriach marsz-*
import sys,glob,os
from PIL import Image, ImageChops
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/'
def d(a,b,box=None):
    A,B=[np.asarray(Image.open(p).convert('RGB').crop(box) if box else Image.open(p).convert('RGB')).astype(int) for p in (a,b)]
    m=np.abs(A-B).max(2); return round(100*(m>8).mean(),3), round(100*(m>0).mean(),3), int(m.max())
for k in sys.argv[1:]:
    for f in sorted(glob.glob(S+k+'/**/po/**/full-*.png',recursive=True)+glob.glob(S+k+'/po/full-*.png')):
        g=f.replace('/po/','/przed/')
        if os.path.exists(g): print(k,os.path.basename(f),'cały kadr >8, >0 (%), maks.',d(f,g))

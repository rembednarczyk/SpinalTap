from PIL import Image
import numpy as np,os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/'
L=lambda p:np.asarray(Image.open(P+p+'/polnoc-22.png').convert('RGB')).astype(int)
a=L('zero-main')
for q in ['zero-main2','z5/m1','z5/m2','z5/m3','zero-po','zero-r4','z5/g1','z5/g2','z5/g3']:
    if not os.path.exists(P+q+'/polnoc-22.png'): continue
    d=np.abs(L(q)-a).max(2); d[550:,:252]=0; y,x=np.nonzero(d)
    print(q,len(x),d.max(),(x.min(),y.min(),x.max(),y.max()) if len(x) else '')

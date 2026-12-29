from PIL import Image, ImageChops
import numpy as np
D='/tmp/claude-0/s/999399459739/scratchpad/v-klatki-zdj1/'
names=['krakowskie','krak-zach','mega','krak-noc','dachy']
W,H=520,292
S=Image.new('RGB',(W*3,H*5))
for r,n in enumerate(names):
    a=Image.open(D+'przed/'+n+'.png').convert('RGB'); b=Image.open(D+'po/'+n+'.png').convert('RGB')
    d=np.abs(np.asarray(a).astype(int)-np.asarray(b)).max(2)
    ys,xs=np.where(d>8)
    print(n,a.size,'rozne %.2f%%'%(100*(d>0).mean()),'>8 %.3f%%'%(100*(d>8).mean()),'>40 %.3f%%'%(100*(d>40).mean()),'max',d.max(), (xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else None)
    m=Image.fromarray(np.clip(d*6,0,255).astype('uint8')).convert('RGB')
    for c,i in enumerate((a,b,m)): S.paste(i.resize((W,H)),(c*W,r*H))
S.save('/tmp/claude-0/s/999399459739/scratchpad/v-klatki-ark.png')

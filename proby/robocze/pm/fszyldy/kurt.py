import sys,numpy as np
from PIL import Image
for f in sys.argv[1:]:
    i=Image.open(f).convert('RGB').resize((1280,720)); a=np.asarray(i.crop((540,380,960,540)),float)/255
    mx,mn=a.max(2),a.min(2); s=(mx-mn)/np.maximum(mx,.01)
    print(f[-28:],'>.5/.6 %.3f'%((s>.5)&(mx>.6)).mean(),'>.55/.7 %.3f'%((s>.55)&(mx>.7)).mean(),'>.4/.6 %.3f'%((s>.4)&(mx>.6)).mean())

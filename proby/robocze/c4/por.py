import sys,glob,os
from PIL import Image
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/c4/'
for d in sys.argv[1:]:
    for p in sorted(glob.glob(S+d+'/**/przed-*.png',recursive=True)):
        b=os.path.dirname(p); n=os.path.basename(p)[6:]
        a=np.asarray(Image.open(p).convert('RGB')).astype(int)
        r=[]
        for o in('po-','przed2-'):
            q=os.path.join(b,o+n)
            if os.path.exists(q):
                x=np.abs(a-np.asarray(Image.open(q).convert('RGB')).astype(int)).max(2); r.append(f'{o}{(x>0).sum()} px, max {x.max()}')
        if r: print(os.path.relpath(p,S),r)

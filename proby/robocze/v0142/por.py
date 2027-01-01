import glob,os,sys
from PIL import Image
import numpy as np
for a in sorted(glob.glob('*/skrypty/zero-*/przed-*.png')):
    A=np.asarray(Image.open(a).convert('RGB')).astype(int)
    r=[a.split('/')[2],os.path.basename(a)[6:-4],f'jasność {A.mean():.0f}']
    for o in ('po-','przed2-'):
        b=a.replace('przed-',o)
        if os.path.exists(b):
            d=np.abs(A-np.asarray(Image.open(b).convert('RGB')).astype(int)).max(2); ys,xs=np.nonzero(d)
            r.append(f"{o}: {np.count_nonzero(d)} px, max {d.max()}, obszar {(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '-'}")
    print(*r,sep=' | ')

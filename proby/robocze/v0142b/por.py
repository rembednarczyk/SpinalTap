import glob,os
from PIL import Image
import numpy as np
S=[]
for a in sorted(glob.glob('skrypty/*/przed-*.png')):
    A=np.asarray(Image.open(a).convert('RGB')).astype(int)
    D={}
    for o in ('po-','przed2-'):
        b=a.replace('przed-',o)
        if os.path.exists(b): D[o]=np.abs(A-np.asarray(Image.open(b).convert('RGB')).astype(int)).max(2)
    r=[a.split('/')[1]]
    for o,d in D.items():
        ys,xs=np.nonzero(d); r.append(f"{o} {np.count_nonzero(d)} px max {d.max()} >8:{(d>8).sum()} obszar {(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '-'}")
    if len(D)==2:
        e=(D['po-']>0)&(D['przed2-']==0); r.append(f"tylko w po: {e.sum()}, >8: {((D['po-']>8)&(D['przed2-']==0)).sum()}")
    print(*r,sep=' | ')
    row=[Image.fromarray(A.astype('uint8'))]+[Image.fromarray(np.minimum(255,d*6).astype('uint8')).convert('RGB') for d in D.values()]
    b=a.replace('przed-','po-')
    if os.path.exists(b): row.insert(1,Image.open(b).convert('RGB'))
    row=[x.resize((400,225)) for x in row]; w=Image.new('RGB',(1600,225)); [w.paste(x,(400*i,0)) for i,x in enumerate(row)]; S.append(w)
if S:
    w=Image.new('RGB',(1600,225*len(S))); [w.paste(x,(0,225*i)) for i,x in enumerate(S)]; w.save('../zero.png')
L=sorted(glob.glob('skrypty/stroj/*.png'))
if L:
    w=Image.new('RGB',(1600,267*2*2))
    for i,f in enumerate(L[:8]): w.paste(Image.open(f).convert('RGB').resize((400,533)),(400*(i%4),533*(i//4)))
    w.save('../stroj.png'); print(L)

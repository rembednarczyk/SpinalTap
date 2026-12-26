# diff.py <katalog> [wzorzec]: na wariant "ponad próg 0,2 (jak pixelmatch) / jakiekolwiek (maks)"
import sys,os,glob,numpy as np
from PIL import Image
d=sys.argv[1]; w=sys.argv[2] if len(sys.argv)>2 else 'dzis'
L=lambda f:np.asarray(Image.open(f).convert('RGB')).astype(float)
def delta(a,b):
    q=a-b; r,g,bl=q[...,0],q[...,1],q[...,2]
    y=r*.29889531+g*.58662247+bl*.11448223; i=r*.59597799-g*.27417610-bl*.32180189; k=r*.21147017-g*.52261711+bl*.31114694
    return .5053*y*y+.299*i*i+.1957*k*k
for f in sorted(glob.glob(f'{d}/**/*-{w}.png',recursive=True)):
    k=f[:-len(w)-4]; a=L(f); out=[]
    for g in sorted(glob.glob(glob.escape(k)+'*.png')):
        if g==f or 'ROZ' in g: continue
        b=L(g); m=delta(a,b)>35215*.04; e=np.abs(a-b).max(-1)
        out.append(f"{g[len(k):-4]} {int(m.sum())}/{int((e>0).sum())}({int(e.max())})")
        if m.sum() and '-r' not in os.path.basename(k): Image.fromarray((np.where(m[...,None],[255,0,0],a*.35)).astype('uint8')).save(f'{k}ROZ-{g[len(k):-4]}.png')
    print(os.path.basename(k),a.shape[1],'x',a.shape[0],'|',' | '.join(out))

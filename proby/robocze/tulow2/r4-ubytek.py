# r4-ubytek.py <przed> <po> [kto/ujecie]: gdzie byla widoczna skora (A przed), a po zmianie jej nie ma; osobno poza znanym przebiciem
import sys,glob,os
from importlib import import_module
from PIL import Image
import numpy as np
from scipy import ndimage as nd
M=import_module('r4-plamki')
def f(a):
    p,q=a;o=M.kl(p+'.a.png')[0];b=M.kl(p+'.b.png')[0];n=M.kl(q+'.a.png')[0]
    g=o&~n; r=[]
    l,c=nd.label(g,M.E8)
    for k in range(1,c+1):
        m=l==k;s=int(m.sum())
        if s>=4: y,x=[int(t.mean()) for t in np.where(m)];r.append((s,x,y,int((m&b).sum())))
    return r
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2);A,B=sys.argv[1:3];U=sys.argv[3:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(B+'/*/*'))
    for u in U:
        fs=[x[:-4] for x in sorted(glob.glob(f'{A}/{u}/*.jpg'))];g=[(x,x.replace(A,B,1)) for x in fs if os.path.exists(x.replace(A,B,1)+'.b.png')]
        R=P.map(f,g);w=[(r,x[0][-4:]) for r,x in zip(R,g) if r];print(u,len(g),'klatek z ubytkiem',len(w),sorted(w,key=lambda t:-max(z[0] for z in t[0]))[:3],flush=True)

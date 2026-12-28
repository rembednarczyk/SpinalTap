# r5-pustka.py <po> [kto/ujecie]: tlo widoczne tam, gdzie na 43a4010d0 (b) byla postac, w skupisku od 2 px, ktore nie styka sie z tlem z b (czyli dziura, a nie wezszy obrys)
import sys,glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from importlib import import_module
M=import_module('r5-licz')
PODL=np.array([50,55,74]);TOL=4
def bg(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); return (abs(a-PODL).max(2)<=TOL)
def f(p):
    a,b=bg(p+'.a.png'),bg(p+'.b.png'); sk,t,l,c=M.kl(p+'.a.png'); F=nd.binary_opening(sk|t|l|c); ys=np.where(F.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    reka=sk.copy(); reka[int(y0+.56*h):]=False; reka=nd.binary_dilation(reka,M.E8,iterations=6); dl=0; n=a&~b; lab,q=nd.label(n,M.E8); near=nd.binary_dilation(b,M.E8,iterations=2); out=0
    for i,sl in enumerate(nd.find_objects(lab),1):
        z=lab[sl]==i
        if z.sum()>=2 and not (z&near[sl]).any():
            if (z&reka[sl]).any(): dl+=int(z.sum())
            else: out+=int(z.sum())
    return int(p[-4:]),out,dl
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(3); R=sys.argv[1]
    for u in sys.argv[2:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*')):
        r=P.map(f,sorted(x[:-4] for x in glob.glob(f'{R}/{u}/*.jpg'))); print(f"{u:22} {len(r)} pustka {sum(x[1]>0 for x in r)}/{max((x[1] for x in r),default=0)} {[x[0] for x in r if x[1]]} przy dloni {sum(x[2]>0 for x in r)}",flush=True)

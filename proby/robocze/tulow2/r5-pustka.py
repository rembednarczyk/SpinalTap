# r5-pustka.py <po> [kto/ujecie]: tlo widoczne tam, gdzie na 43a4010d0 (b) byla postac, w skupisku od 2 px, ktore nie styka sie z tlem z b (czyli dziura, a nie wezszy obrys)
import sys,glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from importlib import import_module
M=import_module('r5-licz')
def bg(p):
    s,t,l,c=M.kl(p); return ~(s|t|l|c)
def f(p):
    a,b=bg(p+'.a.png'),bg(p+'.b.png'); n=a&~b; lab,q=nd.label(n,M.E8); near=nd.binary_dilation(b,M.E8); out=0
    for i,sl in enumerate(nd.find_objects(lab),1):
        z=lab[sl]==i
        if z.sum()>=2 and not (z&near[sl]).any(): out+=int(z.sum())
    return int(p[-4:]),out
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(3); R=sys.argv[1]
    for u in sys.argv[2:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*')):
        r=P.map(f,sorted(x[:-4] for x in glob.glob(f'{R}/{u}/*.jpg'))); print(f"{u:22} {len(r)} pustka {sum(x[1]>0 for x in r)}/{max(x[1] for x in r)} {[x[0] for x in r if x[1]]}",flush=True)

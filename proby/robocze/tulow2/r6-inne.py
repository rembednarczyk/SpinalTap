# r6-inne.py <kto> <ujecia>: ile pikseli zdjecia .jpg inne niz w 964dc3674 (m5) o ponad 24 na kanal, w skupisku od 6 px
import glob,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
def f(x):
    A,B=[np.asarray(Image.open(q).convert('RGB')).astype(int) for q in (x,x.replace('m6/','m5/'))]
    l=nd.label(abs(A-B).max(2)>24,np.ones((3,3)))[0]; n=np.bincount(l.ravel())[1:]; return int(n[n>=6].sum())
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2)
    for k in sys.argv[1].split(','):
        for u in sys.argv[2].split(','):
            r=P.map(f,sorted(glob.glob(f'm6/po/{k}/{u}/*.jpg'))); print(k,u,len(r),'klatek innych',sum(x>0 for x in r),'max px',max(r,default=0),'klatka',int(np.argmax(r)) if r else '',flush=True)

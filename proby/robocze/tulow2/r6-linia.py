# r6-linia.py <kto> <ujecia> [wersje]: gora (zielona) ponizej linii rabka; linia prosta dopasowana do dolnego brzegu gory (mediana nachylen), liczone px dalej niz 1,5 px pod nia, od 4 px na klatke
import glob,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
def g(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); G=(a[...,1]>150)&(a[...,0]<90)&(a[...,2]<90); lab,n=nd.label(G,np.ones((3,3)))
    if not n: return 0
    s=nd.sum(G,lab,range(1,n+1)); M=lab==1+np.argmax(s); c=np.where(M.sum(0)>12)[0]; c=c[(c>=c.min()+4)&(c<=c.max()-4)]
    # dolny brzeg ciaglej zieleni od srodka tulowia w dol
    y=np.array([np.where(M[:,x])[0].max() for x in c]); best=None
    for i in range(0,len(c),3):
        for j in range(i+15,len(c),3):
            k=(y[j]-y[i])/(c[j]-c[i])
            if abs(k)>.12: continue
            r=y-(y[i]+k*(c-c[i])); q=(abs(r)<=1).sum()
            if best is None or q>best[0]: best=(q,k,y[i]-k*c[i])
    if best is None: return 0
    yy,xx=np.where(G); d=yy-(best[1]*xx+best[2]); ok=(d>1.5)&(d<16)&(xx>=c.min())&(xx<=c.max()); return int(ok.sum())
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2); T={}
    for k in sys.argv[1].split(','):
        for u in sys.argv[2].split(','):
            res=[]
            for v in (sys.argv[3].split(',') if len(sys.argv)>3 else ['m6','m5','dzis']):
                D=(f'm5/dzis/{k}/{u}' if os.path.isdir(f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}') if v=='dzis' else f'{v}/po/{k}/{u}'
                r=P.map(g,sorted(glob.glob(D+'/*.a.png'))); h=[i for i,x in enumerate(r) if x>=4]; T[v]=T.get(v,0)+len(h)
                res.append(f'{v} {len(h)}/{len(r)} max {max(r,default=0)} {h[:6]}')
            print(k,u,' | '.join(res),flush=True)
    print('razem',T)

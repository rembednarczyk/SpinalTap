import glob,json,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
from licz import seg,E8,T
from por2n import N
def g(p):
    r=[]
    for v in('po','dzis'):
        q=p if v=='po' else p.replace('/po/','/dzis/')
        a=np.asarray(Image.open(q+'.a.png').convert('RGB')).astype(int);s=seg(q+'.a.png')
        tlo=np.median(a[:, :40],axis=1)[:,None,:]
        b=(np.abs(a-tlo).max(2)<26)
        l,n=nd.label(b);o=[];cnt=np.bincount(l.ravel())
        for i,sl in enumerate(nd.find_objects(l),1):
            k=int(cnt[i])
            if k<4 or k>300: continue
            sl=tuple(slice(max(0,t.start-3),t.stop+3) for t in sl);z=l[sl]==i;d=nd.binary_dilation(z,E8,iterations=3)&~z;ss=s[sl]
            tk=(d&((ss==2)|(ss==3))).sum();sk=(d&(ss==1)).sum()
            if tk<.5*d.sum()-0 or sk>.08*d.sum(): continue
            y,x=np.where(z);o.append((k,int(x.mean())+sl[1].start,int(y.mean())+sl[0].start))
        r.append(o)
    return int(p[-4:]),r
if __name__=='__main__':
    P=Pool(3);out={}
    for k in N:
        for u in [r+'-'+s for r in('chod','bieg','sprint') for s in('przod','tyl','bok')]:
            F=[f[:-4] for f in sorted(glob.glob(f'{T}m1/po/{k}/{u}/*.jpg'))];R=P.map(g,F,4)
            pa=[n for n,(a,b) in R if a];db=[n for n,(a,b) in R if b]
            h=sorted(((s,n,x,y) for n,(a,b) in R for s,x,y in a if not any(abs(x-X)<=14 and abs(y-Y)<=14 for _,X,Y in b)),reverse=True)
            if pa or db: print(k,u,'po',len(pa),'dzis',len(db),'nowe',len({q[1] for q in h}),h[:3],flush=True)
            if h: out[f'{k}/{u}/tlo']=h
    json.dump(out,open('tlo.json','w'))

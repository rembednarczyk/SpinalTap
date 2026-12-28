# r4-plamki.py <katalog wersji> [kto/ujecie ...]: skora i spodnie, ktore w spoczynku zakrywa ubranie, a widac je na klatce
import sys,glob,os,json
from PIL import Image
import numpy as np
from scipy import ndimage as nd
E8=np.ones((3,3))
def kl(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    return (r>150)&(g<90)&(b<90),(g>150)&(r<90)&(b<90),(b>150)&(r<90)&(g<90),(a.max(2)<40)
def klatka(p):
    A=kl(p+'.a.png');B=kl(p+'.b.png');out=[]
    F=A[0]|A[1]|A[2]|A[3];ys,xs=np.where(nd.binary_opening(F));Y0,X0=max(0,ys.min()-6),max(0,xs.min()-6);sl0=(slice(Y0,ys.max()+7),slice(X0,xs.max()+7))
    A=[a[sl0] for a in A];B=[a[sl0] for a in B]
    for n,i in (('skora',0),('spodnie',2)):
        l,c=nd.label(A[i]&~B[i],E8)
        for k,sl in enumerate(nd.find_objects(l),1):
            m=l==k;s=int(m.sum())
            if s<4: continue
            d=nd.binary_dilation(m,E8,iterations=2)
            jest=int((d&A[i]&B[i]).sum())
            y,x=[int(t.mean()) for t in np.where(m)]
            out.append((n if jest==0 else n+'-rabek',s,x,y))
    # dziury: tlo zamkniete w obrysie postaci
    s_,t_,n_,c_=A;tlo=np.minimum.reduce([np.asarray(Image.open(p+'.a.png').convert('RGB')).astype(int)[sl0][...,q] for q in (0,1,2)])>32
    l,c=nd.label(tlo);duze=np.bincount(l.ravel());
    for k,sl in enumerate(nd.find_objects(l),1):
        s=int(duze[k])
        if s<4 or s>400: continue
        m=l==k;d=nd.binary_dilation(m,E8,iterations=2)
        tk=int((d&(t_|n_)).sum());sk=int((d&s_).sum())
        if tk<4*max(1,sk) or tk<6: continue
        y,x=[int(t.mean()) for t in np.where(m)];out.append(('dziura',s,x,y))
    # jasne albo skorne skupisko na tkaninie na samym obrazie
    j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(int)[sl0];L=j.max(2)
    ub=nd.binary_erosion(nd.binary_closing(n_,E8,iterations=2),E8,iterations=2)
    med=nd.grey_opening(L,(13,13));z=ub&(L>med+70)&~nd.binary_dilation(B[0],E8,iterations=2)
    l,c=nd.label(z,E8)
    for k,sl in enumerate(nd.find_objects(l),1):
        m=l==k;s=int(m.sum())
        if s<4: continue
        y,x=[int(t.mean()) for t in np.where(m)];out.append(('jasne',s,x,y))
    return [(n,s,x+X0,y+Y0) for n,s,x,y in out]
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2)
    R=sys.argv[1];U=sys.argv[2:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*'))
    for u in U:
        f=sorted(glob.glob(f'{R}/{u}/*.jpg'));w={}
        for p,z in zip(f,P.map(klatka,[p[:-4] for p in f])):
            for n,s,x,y in z: w.setdefault(n,{}).setdefault(int(p[-8:-4]),[]).append((s,x,y))
        json.dump([u,len(f),w],open(f'{R}/{u}/plamki.json','w'),default=int)
        print(u,len(f),' | '.join(f"{n}: {len(v)} kl, max {max(max(v[k])[0] for k in v)}, najg. {sorted(v,key=lambda k:-max(v[k])[0])[:6]}" for n,v in sorted(w.items())) or 'czysto',flush=True)

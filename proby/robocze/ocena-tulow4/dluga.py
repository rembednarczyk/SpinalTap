import glob,numpy as np,sys
from scipy import ndimage as nd
from licz import seg,E8,T
for k in('sachiko','ume'):
  for u in('chod-przod','chod-tyl','chod-bok','bieg-przod','bieg-tyl','bieg-bok','sprint-przod','sprint-tyl','sprint-bok'):
    po=dz=nowe=czysty=0;mx=[];kl=[]
    F=sorted(glob.glob(f'{T}m1/po/{k}/{u}/*.jpg'))
    for p in F:
        p=p[:-4]
        def w(q):
            s=seg(q+'.a.png');o=[]
            for c in(1,3):
                l,n=nd.label(s==c,E8)
                for i,sl in enumerate(nd.find_objects(l),1):
                    if sl[0].start<270 or sl[0].stop>420: continue
                    z=l==i;a=int(z.sum())
                    if a<4: continue
                    d=nd.binary_dilation(z,E8,iterations=2)&~z
                    if (d&(s==4)).sum()<.7*d.sum(): continue
                    y,x=np.where(z);o.append((a,int(x.mean()),int(y.mean()),c,z))
            return o
        A=w(p);B=w(p.replace('/po/','/dzis/'))
        bm=np.zeros((560,420),bool)
        for b in B: bm|=b[4]
        bm=nd.binary_dilation(bm,E8,iterations=4)
        N=[a for a in A if not (a[4]&bm).any()]
        po+=bool(A);dz+=bool(B);nowe+=bool(N);czysty+=bool(N) and not B
        if N: m=max(N,key=lambda a:a[0]);mx.append(m[0]);kl.append((int(p[-4:]),m[0],m[1],m[2],'skora' if m[3]==1 else 'spod'))
    kl.sort(key=lambda t:-t[1])
    print(k,u,len(F),'po',po,'dzis',dz,'nowe',nowe,'nowe gdy dzis czysto',czysty,'>=10px:',sum(m>=10 for m in mx),'najw',kl[:4],flush=True)

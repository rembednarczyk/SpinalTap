# obce skupiska otoczone dluga spodnica: kolor nie z palety spodnicy, obwodka 1-2 px w >=85% ze spodnicy LUB dotyka tylko linii rabka; podzial: ciemne przy pasie / inne
import glob,os,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
E8=np.ones((3,3))
def one(p):
    j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(float)
    j=nd.median_filter(j,size=(1,1,1))
    bg=(abs(j-np.array([50,55,74])).max(2)<=9); sil=nd.binary_fill_holes(nd.binary_opening(~bg,E8)); lab,n=nd.label(sil)
    if n>1: sil=lab==1+np.argmax(nd.sum(sil,lab,range(1,n+1)))
    ys=np.where(sil.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    A=slice(int(y0+.60*h),int(y0+.76*h)); inn=nd.binary_erosion(sil,E8,iterations=5)
    px=j[A][inn[A]]; q=(px//6).astype(int); key,cnt=np.unique(q,axis=0,return_counts=True)
    r=key[:,0]*6+3; sk=[]
    for i in np.argsort(-cnt):
        c=key[i]*6+3
        if c[0]>110 or cnt[i]<.03*len(px) or max(c)<18: continue
        sk.append(c)
    if not sk: return int(p[-4:]),[]
    d=np.min([abs(j-c).max(2) for c in sk],0); S=d<=11
    out=[]
    m=~S&inn; m[:int(y0+.38*h)]=False
    lab,n=nd.label(m,E8)
    for i,s in enumerate(nd.find_objects(lab),1):
        z=np.zeros_like(m); 
        s2=(slice(max(s[0].start-3,0),s[0].stop+3),slice(max(s[1].start-3,0),s[1].stop+3)); z=lab[s2]==i; c=int(z.sum())
        if c<4 or c>4000: continue
        ring=nd.binary_dilation(z,E8,iterations=2)&~nd.binary_dilation(z,E8); f=S[s2][ring].mean()
        if f<.7: continue
        col=j[s2][z].mean(0); base=j[s2][ring].mean(0); dl=col.mean()-base.mean()
        out.append((c,int(s[1].start),int(s[0].start),int(s[1].stop-s[1].start),int(s[0].stop-s[0].start),round(float(dl)),round((s[0].start-y0)/h,2)))
    return int(p[-4:]),out
if __name__=='__main__':
    from multiprocessing import Pool
    import json
    P=Pool(2); J={}
    for k in sys.argv[1].split(','):
        for u in ['chod-tyl','chod-przod','chod-bok','bieg-tyl','bieg-przod','bieg-bok','sprint-tyl','sprint-przod','sprint-bok','stoi-tyl','stoi-przod','stoi-bok']:
            res=[]
            for v in ['po','dzis']:
                D=f'm5/{v}/{k}/{u}'
                if not os.path.isdir(D): D=f'm1/{v}/{k}/{u}'
                r=P.map(one,sorted(x[:-4] for x in glob.glob(D+'/*.jpg'))); J[f'{v}/{k}/{u}']=r
                g=lambda t:(sum(any(t(o) for o in x[1]) for x in r),max((o[0] for x in r for o in x[1] if t(o)),default=0))
                res.append(f'{v}({len(r)}): pas ciemne {g(lambda o:o[6]<.56 and o[5]<=-8)} pas jasne {g(lambda o:o[6]<.56 and o[5]>=8)} skora/inne nizej {g(lambda o:o[6]>=.56 and o[5]>=8)}')
            print(k,u,' | '.join(res),flush=True)
        json.dump(J,open(sys.argv[2]+k+'.json','w'))

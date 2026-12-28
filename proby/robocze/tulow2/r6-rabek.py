import glob,os,sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
E8=np.ones((3,3))
def one(p):
    j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(float); L=j.mean(2)
    bg=(abs(j-np.array([50,55,74])).max(2)<=9); sil=nd.binary_fill_holes(nd.binary_opening(~bg,E8)); lab,n=nd.label(sil)
    if n>1: sil=lab==1+np.argmax(nd.sum(sil,lab,range(1,n+1)))
    ys=np.where(sil.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    inn=nd.binary_erosion(sil,E8,iterations=5)
    skin=(j[...,0]>120)&(j[...,0]>j[...,2]*1.25); no=nd.binary_dilation(skin,E8,iterations=4)
    A=slice(int(y0+.60*h),int(y0+.76*h)); q=inn[A]&~no[A]&(L[A]>20); 
    if q.sum()<50: return int(p[-4:]),[]
    M=np.median(L[A][q]); D=(L<.55*M); D[:int(y0+.38*h)]=False; D[int(y0+.62*h):]=False
    lab,n=nd.label(D,E8); out=[]
    for i,s in enumerate(nd.find_objects(lab),1):
        s2=(slice(max(s[0].start-3,0),s[0].stop+3),slice(max(s[1].start-3,0),s[1].stop+3)); z=lab[s2]==i; c=int(z.sum())
        if c<4 or c>600 or not inn[s2][z].all() or no[s2][z].any(): continue
        ring=nd.binary_dilation(z,E8,iterations=2)&~nd.binary_dilation(z,E8)
        if (L[s2][ring]>.72*M).mean()<.85: continue
        out.append((c,int(s[1].start),int(s[0].start),int(s[1].stop-s[1].start),int(s[0].stop-s[0].start),round(float(L[s2][z].mean()/M),2),round(float((s[0].start-y0)/h),3)))
    return int(p[-4:]),out
if __name__=='__main__':
    # r6-rabek.py <kto> <ujecia> [wersje]: odciete czarne plamki w pasie rabka gory (miara oceny: wyspy.py, wysokosc 0,58-0,62 postaci, do 8 px wysokie, od 4 px)
    from multiprocessing import Pool
    P=Pool(2)
    for k in sys.argv[1].split(','):
        for u in sys.argv[2].split(','):
            res=[]
            for v in (sys.argv[3].split(',') if len(sys.argv)>3 else ['m6','m5','dzis']):
                D=(f'm5/dzis/{k}/{u}' if os.path.isdir(f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}') if v=='dzis' else f'{v}/po/{k}/{u}'
                r=P.map(one,sorted(x[:-4] for x in glob.glob(D+'/*.jpg')))
                h=[(max(o[0] for o in x[1] if .58<=o[6]<.62 and o[4]<=8),x[0]) for x in r if any(.58<=o[6]<.62 and o[4]<=8 for o in x[1])]
                res.append(f'{v} {len(h)}/{len(r)} max {max(h,default=(0,))[0]} {[q[1] for q in sorted(h)[::-1]][:6]}')
            print(k,u,' | '.join(res),flush=True)

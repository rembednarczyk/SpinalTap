# ciemne plamki na pasie dlugiej spodnicy (black-hat na jasnosci), wewnatrz sylwetki, bez skory
import glob,os,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
E8=np.ones((3,3))
def one(p):
    j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(float); L=j.mean(2)
    if os.path.exists(p+'.a.png'):
        a=np.asarray(Image.open(p+'.a.png').convert('RGB')).astype(int)
    else: return None
    bg=(abs(a-np.array([50,55,74])).max(2)<=4); sil=nd.binary_fill_holes(nd.binary_opening(~bg,E8))
    lab,n=nd.label(sil); 
    if n>1: sil=lab==1+np.argmax(nd.sum(sil,lab,range(1,n+1)))
    skin=(a[...,0]>90)&(a[...,1]<90)&(a[...,2]<90)
    inn=nd.binary_erosion(sil,E8,iterations=5)&~nd.binary_dilation(skin,E8,iterations=4)
    ys=np.where(sil.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    bh=nd.grey_closing(L,size=(9,13))-L
    m=(bh>14)&(L<30)&inn; m[:int(y0+.40*h)]=False; m[int(y0+.60*h):]=False
    lab,n=nd.label(m,E8); out=[]
    for i,s in enumerate(nd.find_objects(lab),1):
        c=int((lab[s]==i).sum())
        if c>=4: out.append((c,s[1].start,s[0].start,s[1].stop-s[1].start,s[0].stop-s[0].start,round(float(bh[s][lab[s]==i].max()))))
    return int(p[-4:]),out
if __name__=='__main__':
    # r6-ciemne.py <kto> <ujecia,..>: ciemne plamki (miara oceny oc5/ciemne.py) teraz / przed (m5) / dzis
    from multiprocessing import Pool
    P=Pool(2)
    for k in sys.argv[1].split(','):
        for u in sys.argv[2].split(','):
            res=[]
            for t in ['m6/po','m5/po','dzis']:
                D=f'{t}/{k}/{u}'
                if t=='dzis': D=f'm5/dzis/{k}/{u}' if os.path.isdir(f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}'
                r=[x for x in P.map(one,sorted(x[:-4] for x in glob.glob(D+'/*.jpg'))) if x]
                hit=[x for x in r if x[1]]; mx=max(((o[0],x[0],o) for x in r for o in x[1]),default=None)
                res.append(f'{t}: {len(hit)}/{len(r)} max {mx and (mx[0],"kl",mx[1],mx[2][1:5])}')
            print(k,u,' | '.join(res),flush=True)

# wlasne liczenie: ID (.a.png) i obraz (.jpg)
import glob,os,sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
R='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
E8=np.ones((3,3))
BG=np.array([50,55,74])
def one(p):
    a=np.asarray(Image.open(p+'.a.png').convert('RGB')).astype(int); j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(float)
    r,g,b=a[...,0],a[...,1],a[...,2]
    G=(g>150)&(r<90)&(b<90); S=(r>150)&(g<90)&(b<90); B=(b>150)&(r<60)&(g<60); K=(a.max(2)<40)
    bg=(abs(a-BG).max(2)<=5); sil=nd.binary_opening(~bg,E8); lab,n=nd.label(sil)
    if not n: return None
    sil=lab==1+np.argmax(nd.sum(sil,lab,range(1,n+1))); ys=np.where(sil.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    o={}
    # 1 gora: wyspy zieleni, ktore od glownej oddziela czern, nizej niz .42 h; i px zieleni pod czernia w kolumnie
    lab,n=nd.label(G,E8); isl=0; H=[]
    if n:
        s=nd.sum(G,lab,range(1,n+1)); m=1+int(np.argmax(s))
        for i,q in enumerate(nd.find_objects(lab),1):
            c=int(s[i-1])
            if i!=m and c>=4 and q[0].start>y0+.42*h:
                z=lab[q[0].start-2:q[0].stop+2,max(0,q[1].start-2):q[1].stop+2]==i; ring=nd.binary_dilation(z,E8,iterations=2)&~z; f=K[q[0].start-2:q[0].stop+2,max(0,q[1].start-2):q[1].stop+2][ring].mean()
                if f>.6: isl=max(isl,c); H.append((c,q[1].start,q[0].start))
    o['gora']=isl; o['goraH']=H
    # 2 krotka
    B[:int(y0+.42*h)]=False; o['krotka']=int(B.sum())
    # 3 skora otoczona czernia w pasie .42-.56 (nie dlon: nie styka z brzegiem sylwetki)
    lab,n=nd.label(S,E8); sk=0; leg=0
    edge=sil&~nd.binary_erosion(sil,E8,iterations=4)
    for i,q in enumerate(nd.find_objects(lab),1):
        z=lab==i if False else (lab[q]==i); c=int(z.sum())
        if c<4: continue
        cy=(q[0].start+q[0].stop)/2
        if q[0].start>y0+.54*h: leg+=c
        elif q[0].start>y0+.42*h and not edge[q][z].any(): sk=max(sk,c)
    o['skora_pas']=sk; o['noga']=leg
    # 4 obraz: tlo lub niebo wewnatrz sylwetki (dziura)
    jb=abs(j-BG).max(2)<=6; hole=nd.binary_fill_holes(~bg)&bg; hole[:int(y0+.4*h)]=False
    # otwarte: tlo miedzy tkaninami w wierszu ponizej pasa, po obu stronach czern
    lab,n=nd.label(hole); o['dziura']=int(max(nd.sum(hole,lab,range(1,n+1)))) if n else 0
    # 5 obraz: male skupiska odstajace jasnoscia w pasie .42-.62 na tkaninie (czern w ID)
    L=j.mean(2); inn=nd.binary_erosion(sil&~nd.binary_dilation(S,E8,iterations=3),E8,iterations=6)
    inn[:int(y0+.42*h)]=False; inn[int(y0+.64*h):]=False
    for nm,d in (('ciemne',nd.grey_closing(L,size=(9,11))-L),('jasne',L-nd.grey_opening(L,size=(9,11)))):
        m=(d>12)&inn; lab,n=nd.label(m,E8); T=[]
        for i,q in enumerate(nd.find_objects(lab),1):
            c=int((lab[q]==i).sum())
            if c>=4 and q[1].stop-q[1].start<=30: T.append((c,q[1].start,q[0].start,q[1].stop-q[1].start,q[0].stop-q[0].start,round((q[0].start-y0)/h,3)))
        o[nm]=max([t[0] for t in T],default=0); o[nm+'H']=T
    return o
U=['chod-tyl','bieg-tyl','sprint-tyl','chod-przod','bieg-przod','sprint-przod','chod-bok','bieg-bok','sprint-bok','stoi-tyl','stoi-przod','stoi-bok','q-kuca','q-kuca-tyl','q-siad','q-upadek','q-trafienie','q-zachwianie']
if __name__=='__main__':
    P=Pool(2); J={}
    for k in ['sachiko','ume','kiku','setsuko']:
        for u in U:
            row=[]
            for v,D in (('teraz',f'm6/po/{k}/{u}'),('dzis',f'm5/dzis/{k}/{u}' if os.path.isdir(R+f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}')):
                r=P.map(one,sorted(x[:-4] for x in glob.glob(R+D+'/*.jpg'))); J[f'{v}/{k}/{u}']=r; r=[x for x in r if x]
                th=dict(gora=4,krotka=1,skora_pas=4,noga=4,dziura=4,ciemne=4,jasne=4)
                row.append(f'{v}[{len(r)}] '+' '.join(f'{q}={sum(x[q]>=t for x in r)}/{max((x[q] for x in r),default=0)}' for q,t in th.items()))
            print(k,u,'\n   '+'\n   '.join(row),flush=True)
        json.dump(J,open(sys.argv[1],'w'))

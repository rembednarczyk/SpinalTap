"""r32miara.py DIR VER shots.. : light grey on the coat (cm2) and gaps of the sleeve's outline, by a perspective mask of the engine's own poses"""
import json,sys,os
sys.path.insert(0,'.'); import wz,raster,numpy as np
from scipy import ndimage as nd
from PIL import Image
from multiprocessing import Pool
O=wz.O; CLIPS=['stanie','chód','bieg','zwrot','siad','kucanie']; T=np.tan(.23); LEN=[75,120,120,120,135,135]
def info(n): 
    if n<12: return CLIPS[n//2],(0,90)[n%2]
    return CLIPS[1+(n-12)//2],(180,135)[n%2]
def mask(b,bones,clip,turn):
    low=clip in('siad','kucanie'); y0,y1=(1.15,.68) if low else (1.,.72); mid=np.array([0,y1,-.15 if clip=='kucanie' and turn==90 else 0]); D=np.hypot(3.4,y0-y1); tilt=np.degrees(np.arctan2(y0-y1,3.4))
    r,u,w=raster.axes(turn,tilt); q=b.posed(bones)[0]-mid; z=q@w; s=D/(D-z); p=mid+np.outer(q@r*s,r)+np.outer(q@u*s,u)+np.outer(z,w)
    f,_=raster.shot(p,b.t,turn,mid,D*T,(424,640),tilt); return f
def one(a):
    d,ver,n,who,ks=a; b=wz.body(f'{O}{("kuro","ume")[who]}{ver}.vrm'); clip,turn=info(n); P=next(iter(json.load(open(f'{O}{("kuro","ume")[who]}{ver}.poz.json')).values()))[clip]; out=[]
    coat=np.append(b.layer=='plaszcz',False); arm=np.append(np.isin(b.piece,('rekaw_L','rekaw_R')),False)
    for k in ks:
        im=np.asarray(Image.open(f'{O}{d}/{n:02d}-{who}/{k:04d}.jpg')).astype(float); f=mask(b,P[k],clip,turn); L=im.mean(2)
        c=nd.binary_erosion(coat[f],iterations=3); base=np.median(L[c]); base=max(base,1); sat=(im[...,0]-im[...,2])
        light=c&(L>2.5*base)&(sat<.12*L); grey=light.sum()*(3.411*T/320)**2*1e4; top=np.percentile(L[c],99.5)/base
        # outline: border of a sleeve against what is not the figure
        s=arm[f]; e=s&nd.binary_dilation(f<0,np.ones((3,3))); ink=nd.minimum_filter(im.sum(2),5)<75
        lab,m=nd.label(e&~ink,np.ones((3,3))); g=max((np.hypot(*(np.ptp(x,0)+1)) if len(x:=np.argwhere(lab==i)) else 0 for i in range(1,m+1)),default=0)*3.411*T/320*100
        out.append((n,who,k,round(grey,1),round(top,2),int(e.sum()),int((e&~ink).sum()),round(g,2)))
    return out
if __name__=='__main__':
    d,ver=sys.argv[1:3]; J=[]
    for n in map(int,sys.argv[3:]):
        N=90 if n>=12 else LEN[n//2]
        for w in (0,1):
            if os.path.isdir(f'{O}{d}/{n:02d}-{w}') and len(os.listdir(f'{O}{d}/{n:02d}-{w}'))>=N: J.append((d,ver,n,w,list(range(0,N,int(os.environ.get('S','10'))))))
    with Pool(2) as p:
        A=[]
        for r in p.imap(one,J):
            A+=r; n,w=r[0][:2]; g=max(r,key=lambda x:x[3]); print(f'{n:02d}-{w} {info(n)} szare max {g[3]} (kl {g[2]}) | najjasn. {max(x[4] for x in r)} | przerwy {100*sum(x[6] for x in r)/max(1,sum(x[5] for x in r)):.1f}% najdl. {max(x[7] for x in r)} cm (kl {max(r,key=lambda x:x[7])[2]})',flush=True)
        print('RAZEM szare max',max(x[3] for x in A),'przerwy %.1f%%'%(100*sum(x[6] for x in A)/sum(x[5] for x in A)),'najdl.',max(x[7] for x in A))

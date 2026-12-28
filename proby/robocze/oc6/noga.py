import glob,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
R='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'; BG=np.array([50,55,74])
def f(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int)[150:530]
    r=(a[...,0]>150)&(a[...,1]<90)&(a[...,2]<90); k=(a.max(2)<40)|((a[...,2]>150)&(a[...,0]<60)&(a[...,1]<60))
    k=nd.binary_opening(k,np.ones((9,9))); ys=np.where(k.any(1))[0]; y0=np.where((abs(a-BG).max(2)>5).any(1))[0].min()
    w=k.sum(1); top=int(.56*380) if 0 else None
    # od 0,57 wysokosci do najszerszego wiersza spodnicy (rabek)
    low=int(np.argmax(np.where(np.arange(380)>200,w,0))); s=slice(195,max(196,low-6))
    L=np.maximum.accumulate(k,1);Q=np.maximum.accumulate(k[:,::-1],1)[:,::-1]; z=(r&L&Q)[s]; lab,n=nd.label(z,np.ones((3,3)))
    return sum(int(c) for c in nd.sum(z,lab,range(1,n+1)) if c>=8) if n else 0
P=Pool(2); T=[0,0,0]
for k in ['sachiko','ume','kiku','setsuko']:
    for u in ['chod-tyl','bieg-tyl','sprint-tyl','chod-przod','bieg-przod','sprint-przod','chod-bok','bieg-bok','sprint-bok']:
        D=R+(f'm5/dzis/{k}/{u}' if os.path.isdir(R+f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}')
        A=P.map(f,sorted(glob.glob(R+f'm6/po/{k}/{u}/*.a.png')),8); B=P.map(f,sorted(glob.glob(D+'/*.a.png')),8)
        a,b=sum(x>0 for x in A),sum(x>0 for x in B); T[0]+=len(A);T[1]+=a;T[2]+=b
        print(k,u,len(A),a,max(A),'|',b,max(B),'<<<' if a>b else '',flush=True)
print(T)

import glob,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
B='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
def g(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); G=(a[...,1]>150)&(a[...,0]<90)&(a[...,2]<90); lab,n=nd.label(G,np.ones((3,3)))
    if not n: return 0
    s=nd.sum(G,lab,range(1,n+1)); m=1+np.argmax(s); ys=np.where((lab==m).sum(1)>25)[0]
    hem=ys.max() if len(ys) else 0
    # wszystko z gory ponizej prostej linii rabka
    return int(G[hem+1:hem+16,176:246].sum())
for k in ['ume','setsuko','kiku','sachiko']:
    for u in ['chod-tyl','bieg-tyl','sprint-tyl']:
        A=[g(x) for x in sorted(glob.glob(B+f'm5/po/{k}/{u}/*.a.png'))]; Bb=[g(x) for x in sorted(glob.glob(B+f'm5/po/{k}/{u}/*.b.png'))]
        d=B+(f'm5/dzis/{k}/{u}' if k in('kiku','setsuko') else f'm1/dzis/{k}/{u}'); D=[g(x) for x in sorted(glob.glob(d+'/*.a.png'))]
        f=lambda L:f'{sum(x>=4 for x in L)}/{len(L)} max {max(L,default=0)} sr {np.mean(L):.0f}'
        print(k,u,'po',f(A),'| 43a',f(Bb),'| dzis',f(D))

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
H,Wd=360,640;f=180/np.tan(np.radians(30));p=np.radians(17);D=np.radians(2.2)
D0='/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/'
v,u=np.mgrid[0:H,0:Wd];x=(u-319.5)/f;y=-(v-179.5)/f
# oś: fwd,right(lewo?),up ; sprawdzam oba znaki
def warp(img,s):
    fw=np.cos(p)+y*np.sin(p);up=-np.sin(p)+y*np.cos(p);r=x
    c,sn=np.cos(s*D),np.sin(s*D);fw2=c*fw-sn*r;r2=sn*fw+c*r
    z=fw2*np.cos(p)-up*np.sin(p);yy=fw2*np.sin(p)+up*np.cos(p)
    U=r2/z*f+319.5;V=179.5-yy/z*f
    ok=(U>2)&(U<Wd-3)&(V>2)&(V<H-3)&(z>0)
    return map_coordinates(img,[V,U],order=1,mode='nearest'),ok
for d in('film-przed','film','film2'):
    F=[gaussian_filter(np.asarray(Image.open(f'{D0}{d}/obrot-{i:02d}.png').convert('L')).astype(float),1.5) for i in range(18)]
    for s in(1,-1):
        R=[]
        for a,b in zip(F,F[1:]):
            w,ok=warp(b,s);e=np.abs(w-a);e[~ok]=0
            R.append([e[:180][ok[:180]].mean(),e[200:][ok[200:]].mean(),(e[200:][ok[200:]]>12).mean()*100])
        print(d,s,np.round(np.mean(R,0),2),'max',np.round(np.max(R,0),2))

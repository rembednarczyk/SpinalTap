"""back seam: greatest sideways step (cm) between the L/R border 3 cm over the belt and along 6 cm under it, seen square from behind the hips"""
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
from multiprocessing import Pool
def one(a):
    f,c,ks=a; b=gc.Ubrany(wz.O+f+'.vrm'); P=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[c]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']; out=[]
    own=b.t[np.isin(b.piece,('plecy_L','plecy_R'))]; pc=b.piece[np.isin(b.piece,('plecy_L','plecy_R'))]=='plecy_L'
    rest=b.posed(P[0])[0]
    seam=np.unique(own); near=seam[(np.abs(b.p[seam,1]-belt-.03)<.012)&(np.abs(b.p[seam,0])<.02)]; lowr=seam[(np.abs(b.p[seam,1]-belt)<.012)&(np.abs(b.p[seam,0])<.02)]
    for k in ks:
        p,fl=b.posed(P[k]); H=np.array(P[k]['J_Bip_C_Hips']).reshape(4,4); up=p[near].mean(0)-p[lowr].mean(0); up/=np.linalg.norm(up)
        side=H[0,:3]*[1,1,fl]; side=side-up*(side@up); side/=np.linalg.norm(side); w=np.cross(side,up); mid=p[lowr].mean(0)
        if (mid-H[3,:3]*[1,1,fl])@w<0: w=-w; 
        r=np.cross(up,w); q=np.stack([(p-mid)@r,(p-mid)@up,(p-mid)@w],1); z=np.stack([-q[:,0],q[:,1],q[:,2]],1)
        # turn 180 looks from +z: right=(+x)
        F,_=raster.shot(np.stack([q[:,0],q[:,1],q[:,2]],1),own,180,np.zeros(3),.08,(320,320)); X=[]
        for y in range(100,281,10):  # +3 cm .. -6 cm, 0.5 mm a pixel
            on=F[y]>=0; L=np.zeros(320,bool); L[on]=pc[F[y][on]]; ch=np.flatnonzero((L[1:]!=L[:-1])&on[1:]&on[:-1]); X.append(ch[np.argmin(abs(ch-160))]*.05 if len(ch) else np.nan)
        X=np.array(X); jump=np.nanmax(np.abs(np.diff(X))); out.append((k,float(np.nanmax(np.abs(X-X[0]))),float(jump)))
    return out
if __name__=='__main__':
    with Pool(2) as pool:
        J=[(f,c,list(range(0,{'stanie':75}.get(c,120),8))) for c in ('stanie','chód','bieg','zwrot','siad','kucanie') for f in sys.argv[1:]]
        for j,r in zip(J,pool.imap(one,J)): m=max(r,key=lambda x:x[1]); print(j[0],j[1],'odsuniecie max %.1f cm (kl %d), polowa %.1f, skok na 5 mm %.1f'%(m[1],m[0],np.median([x[1] for x in r]),max(x[2] for x in r)),flush=True)

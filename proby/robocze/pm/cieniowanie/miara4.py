"""miara4.py <kadr.png>...: maska głowy z siatek (kadr.json), czerń przy ustach i na skroni, róż i turkus na twarzy. Import: glowa(p)."""
import sys,json,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
KL={'skora':1,'usta':2,'wlosy':3,'oko':4,'okulary':5,'inne':6}
def klasa(s):
    if s['part']=='hair': return 3
    if s['part']=='skin': return 1
    if s['tone']=='eye' and s['layer']==0: return 5 if s.get('szklo') else 2
    if s['layer'] or s['part']=='brow': return 4
    return 6
def glowa(p):
    j=p[:-4]+'.json'; c=p[:-4]+'.npz'
    if os.path.exists(c) and os.path.getmtime(c)>os.path.getmtime(j): z=np.load(c); return z['k'],z['usta'],json.loads(str(z['m']))
    m=json.load(open(j)); W,H=m['W'],m['H']; Z=np.full((H,W),1e9); K=np.zeros((H,W),np.uint8); usta=None
    for s in m['siatki']:
        a=np.array(s['at']).reshape(-1,3); I=np.array(s['I']).reshape(-1,3); k=klasa(s)
        if k==2:
            v=a[np.unique(I)]; usta=v if usta is None or len(v)>len(usta) else usta
        T=a[I]; ok=(T[:,:,2]>0.05).all(1)&(T[:,:,0].max(1)>0)&(T[:,:,0].min(1)<W)&(T[:,:,1].max(1)>0)&(T[:,:,1].min(1)<H); T=T[ok]
        for t in T:
            x0,x1=max(0,int(t[:,0].min()-.5)),min(W-1,int(t[:,0].max()+.5)); y0,y1=max(0,int(t[:,1].min()-.5)),min(H-1,int(t[:,1].max()+.5))
            if x1<x0 or y1<y0: continue
            ar=(t[1,0]-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(t[1,1]-t[0,1])
            if abs(ar)<1e-9: continue
            X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
            q=((X-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(Y-t[0,1]))/ar; r=((t[1,0]-t[0,0])*(Y-t[0,1])-(X-t[0,0])*(t[1,1]-t[0,1]))/ar
            z=(1-q-r)*t[0,2]+q*t[1,2]+r*t[2,2]; w=(q>=-1e-6)&(r>=-1e-6)&(q+r<=1+1e-6)&(z<Z[y0:y1+1,x0:x1+1])
            Z[y0:y1+1,x0:x1+1][w]=z[w]; K[y0:y1+1,x0:x1+1][w]=k
    mm={k:m[k] for k in('W','H','d','mpx')}; mm['szer']=[(s['nazwa'],s['part'],s['tone'],s['layer'],s['width']) for s in m['siatki']]
    o=np.stack([K]) [0]; us=np.zeros((0,3)) if usta is None else usta
    np.savez_compressed(c,k=o,usta=us,m=json.dumps(mm)); return o,us,mm
def czern(rgb,prog=60): return rgb.sum(2)<prog
def skup(b):
    l,n=nd.label(b,np.ones((3,3))); s=nd.sum(b,l,range(1,n+1)) if n else np.array([]); return [int(x) for x in sorted(s,reverse=True)]
def usta_okno(K,us,m):
    b=K==2; r=0.02*m['mpx']
    if b.sum()>=3 and not any('Body_primitive1'==q[0][-15:] and q[1]=='hair' for q in m['szer']): ys,xs=np.where(b)
    elif len(us): f=us[us[:,2]<=us[:,2].min()+0.012]; xs,ys=f[:,0],f[:,1]
    else: return None
    return [int(xs.min()-r),int(ys.min()-r),int(xs.max()+r)+1,int(ys.max()+r)+1]
def twarz(K,m):
    """Skóra głowy: piksele klasy 1 i ust w promieniu głowy nad brodą."""
    return None
if __name__=='__main__':
    for p in sys.argv[1:]:
        K,us,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(int); o=usta_okno(K,us,m)
        x0,y0,x1,y1=[max(0,v) for v in o]; B=czern(R[y0:y1,x0:x1])&np.isin(K[y0:y1,x0:x1],(1,2))
        print(os.path.basename(p),'usta okno',o,'czern',int(B.sum()),'skupiska',skup(B)[:6])

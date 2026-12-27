# r33tusz.py OUT clip:frame NAME.. : side view as the film's camera, the normals' ink as line-art.ts draws it on the coat; prints the longest run at the belt (cm)
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
from PIL import Image
from scipy import ndimage as nd
T=np.tan(.23)
def cam(q,clip,turn):
    y0,y1=1.15,.68; mid=np.array([0,y1,-.15 if turn==90 else 0]); D=np.hypot(3.4,y0-y1); tilt=np.degrees(np.arctan2(y0-y1,3.4)); r,u,w=raster.axes(turn,tilt); q=q-mid; z=q@w; s=D/(D-z)
    return mid+np.outer(q@r*s,r)+np.outer(q@u*s,u)+np.outer(z,w),mid,D*T,tilt
def normals(b,bones,fl):
    m=np.stack([(k@np.array(bones[n]).reshape(4,4))[:3,:3] if n in bones else np.zeros((3,3)) for n,k in zip(b.names,b.binds)])
    n=np.einsum('ij,ijk->ik',b.w,np.einsum('ik,ijkl->ijl',b.n,m[b.j]))*[1,1,fl]; return n/np.linalg.norm(n,axis=1,keepdims=True)
def ink(f,clip,i,turn=90,SC=1,edit=None):
    b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[clip][i]; p,fl=b.posed(q); n=normals(b,q,fl)
    v,mid,half,tilt=cam(p,clip,turn); F,S=raster.shot(v,b.t,turn,mid,half,(424*SC,640*SC),tilt); on=F>=0
    N=np.zeros(F.shape+(3,)); N[on]=np.einsum('ij,ijk->ik',S[on] if S.shape[-1]==3 else S,n[b.t[F[on]]]); N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-9
    e=np.zeros(F.shape)
    for ax,d in ((0,1),(0,-1),(1,1),(1,-1)):
        M=np.roll(N,d,ax); o=np.roll(on,d,ax); e=np.maximum(e,np.where(on&o,1-(N*M).sum(2),0))
    return b,q,F,on,N,np.clip((e-.35)/.21,0,1)
if __name__=='__main__':
    c,i=sys.argv[2].split(':'); rows=[]
    for f in sys.argv[3:]:
        b,q,F,on,N,e=ink(f,c,int(i)); coat=np.zeros(F.shape,bool); coat[on]=b.layer[F[on]]=='plaszcz'; box=(slice(280,330),slice(100,240)) if 'kuro' in f else (slice(350,400),slice(100,240))
        k=((e>.5)&coat)[box]; lab,n=nd.label(k,np.ones((3,3))); m=max([np.ptp(np.where(lab==j)[1])+1 for j in range(1,n+1)] or [0]); print(f,c,i,'najdłuższa %.1f cm'%(m*.249))
        im=((N+1)/2*255).astype(np.uint8); im[~on]=255; im2=im.copy(); im2[(e>.5)]=0; r=np.concatenate([im,im2],1)[230:430]; r=np.concatenate([r[:,60:260],r[:,484:684]],1); rows.append(np.repeat(np.repeat(r,4,0),4,1))
    Image.fromarray(np.concatenate(rows)).save(sys.argv[1])

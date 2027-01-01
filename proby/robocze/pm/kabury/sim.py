# symulacja głębi z polygonOffset kurtki. sim.py <katalog>
import sys,json,numpy as np
from PIL import Image
sys.argv=[sys.argv[0]]+sys.argv[1:]
_a=sys.argv; sys.argv=['x','shots/d1']; import an; sys.argv=_a
from an import *
def look(eye,to,fov,asp,n,f):
    z=to-eye; z/=np.linalg.norm(z); x=np.cross([0,1,0],z); x/=np.linalg.norm(x); y=np.cross(z,x)
    V=np.eye(4); V[:3,0]=x;V[:3,1]=y;V[:3,2]=z; V[3,:3]=[-x@eye,-y@eye,-z@eye]
    t=1/np.tan(fov/2); P=np.array([[t/asp,0,0,0],[0,t,0,0],[0,0,(f+n)/(f-n),1],[0,0,-2*f*n/(f-n),0]]); return V@P
def raster(ms,VP,W0,H0,win,off):
    x0,x1,y0,y1=win; Z=np.full((y1-y0,x1-x0),9.); I=np.full(Z.shape,-1); D=np.zeros(Z.shape); F=np.full(Z.shape,-1)
    for mi,(m,p) in enumerate(ms):
        c=np.c_[p,np.ones(len(p))]@VP; w=c[:,3]; X=(c[:,0]/w+1)/2*W0-x0; Y=(1-c[:,1]/w)/2*H0-y0; z=(c[:,2]/w+1)/2
        t=np.array(m['ix']).reshape(-1,3); k,u=off(m)
        vis=(w[t].min(1)>0)&(X[t].max(1)>0)&(Y[t].max(1)>0)&(X[t].min(1)<x1-x0)&(Y[t].min(1)<y1-y0)
        for fi in np.nonzero(vis)[0]:
            q=t[fi]; xs,ys,zs=X[q],Y[q],z[q]; i0,i1=max(0,int(np.ceil(xs.min()-.5))),min(Z.shape[1]-1,int(np.floor(xs.max()-.5))); j0,j1=max(0,int(np.ceil(ys.min()-.5))),min(Z.shape[0]-1,int(np.floor(ys.max()-.5)))
            if i1<i0 or j1<j0: continue
            d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
            if abs(d)<1e-9: continue
            ax,ay=(ys[1]-ys[2])/d,(xs[2]-xs[1])/d; bx,by=(ys[2]-ys[0])/d,(xs[0]-xs[2])/d
            gx,gy=np.meshgrid(np.arange(i0,i1+1)+.5,np.arange(j0,j1+1)+.5); A=ax*(gx-xs[2])+ay*(gy-ys[2]); B=bx*(gx-xs[2])+by*(gy-ys[2]); C=1-A-B
            zz=A*zs[0]+B*zs[1]+C*zs[2]; s=max(abs(ax*(zs[0]-zs[2])+bx*(zs[1]-zs[2])),abs(ay*(zs[0]-zs[2])+by*(zs[1]-zs[2])))
            gear=m['_gear'] is not None and q[0]>=m['_gear']
            o=(k*s+u*6e-8) if not gear else off('gear',s,zz)
            zz=zz+o; S=(slice(j0,j1+1),slice(i0,i1+1)); ok=(A>=0)&(B>=0)&(C>=0)&(zz<Z[S])
            Z[S][ok]=zz[ok]; I[S][ok]=mi+(100 if gear else 0); F[S][ok]=fi
    return Z,I,F
def load(d,full='g-tyl',T=None):
    J=json.load(open(f'{d}/{full}.json')); ms=[]
    if T: 
        K=json.load(open(T)); nm={m['name']:m for m in K['meshes']}
        for m in J['meshes']:
            if m['name'] in nm: m['T']=nm[m['name']]['T'];m['w']=nm[m['name']]['w']
        J['vp']=K['vp'];J['cam']=K['cam']
    for m in J['meshes']:
        if not m['vis']: continue
        m['_gear']=None
        if 'Body_primitive6' in m['name'] and 'rest' not in m['name']:
            ix=np.array(m['ix']).reshape(-1,3); m['_gear']=ix[len(ix)-GT:].min()
        ms.append((m,an.skin(m,False)))
    return J,ms
GT=372
def mk(kj,gear): 
    def off(m,*a):
        if m=='gear': return gear(*a)
        return (-kj,-4*kj) if m['name'].endswith('jacket-techwear') else (0,0)
    return off
if __name__=='__main__':
    d=sys.argv[1]; J,ms=load(d); VP=np.array(J['vp']).reshape(4,4); win=(640,780,170,300)
    base=raster(ms,VP,1280,720,win,mk(0,lambda s,z:0))
    strap=base[1]>=100; print('pas',strap.sum())
    for k in (2,1,.5,0):
        r=raster(ms,VP,1280,720,win,mk(k,lambda s,z:0)); g=(r[1]>=100)
        print(k,'zgubione',(strap&~g).sum())
        if k==2: Image.fromarray((np.where(strap&~g,255,np.where(g,90,160))).astype('uint8')).resize((560,520),0).save('zz3.png')

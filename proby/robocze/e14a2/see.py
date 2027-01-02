"""Szybki podgląd: shader arkusza policzony w numpy, te same widoki co wzór."""
from lib import *
import importlib,bodylines,sys
LIGHT=np.array([1.1,1,1.01]);SH=np.array([.86,.72,.71]);DEEP=np.array([.7,.53,.54])
f,(kind,P,N,J,W,T,UV)=stan()
RIM=bodylines.nails(P[T].reshape(-1,3),np.arange(3*len(T)).reshape(-1,3),UV.reshape(-1,2))
FLESH=np.array([250,214,192.])
K=lambda s:[i for i,k in enumerate(f.joints) if f'_{s}_' in f.names[k] and any(v in f.names[k] for v in('UpperArm','LowerArm','Hand','Thumb','Index','Middle','Ring','Little'))]
def posed(deg=58):
    p=P.copy();n=N.copy()
    for s,way in(('L',1),('R',-1)):
        hub=f.where(f'{s}_UpperArm');a=np.radians(deg)*way*(np.isin(J,K(s))*W).sum(1);d=P-hub;c,si=np.cos(a),np.sin(a)
        p=p+np.stack([d[:,0]*c-d[:,1]*si-d[:,0],d[:,0]*si+d[:,1]*c-d[:,1],0*a],1);n=np.stack([n[:,0]*c-n[:,1]*si,n[:,0]*si+n[:,1]*c,n[:,2]],1)
    return p,n
def draw(turn,mid=(0,.8,0),half=.84,size=(620,1120),on=True,deg=58,fine=2,tilt=0,pose=None,bias=None):
    p,n=posed(deg) if pose is None else pose
    w,h=size[0]*fine,size[1]*fine
    front,share=raster.shot(p,T,turn,mid,half,(w,h),tilt);o=front>=0;k,s=front[o],share[o]
    nn=np.einsum('nk,nkc->nc',s,n[T[k]]);nn/=np.linalg.norm(nn,axis=1)[:,None]
    rp,rn=(np.einsum('nk,nkc->nc',s,v[T[k]]) for v in(P,N));rn/=np.linalg.norm(rn,axis=1)[:,None]
    right,_,to=raster.axes(turn,tilt);flat=to*[1,0,1];flat/=np.linalg.norm(flat)+1e-9
    turnv=nn@(lambda v:v/np.linalg.norm(v))(flat*.64+right*.6+np.array([0,.42,0]))
    skin=kind[k]==0;tx=.0009
    col=np.where(skin[:,None],FLESH,np.array([[0,0,0],[74,40,70],[46,56,84],[36,35,40]],float)[kind[k]])
    if on:
        lv=bodylines.levels(rp,rn,tx);turnv=np.where(skin,turnv+(lv-128)/80,turnv);mul=bodylines.colours(rp,rn,tx,RIM);col=np.where(skin[:,None],col*mul,col)
    e=np.where(skin,.1,.36);m=((turnv-e)/.03+.5).clip(0,1)[:,None]
    out=np.full((h,w,3),(168,184,200.));out[o]=col*(m*np.where(skin[:,None],[1,1,1],[1,1,1])+(1-m)*np.where(skin[:,None],SH,[.6,.62,.72]))
    return out.reshape(h//fine,fine,w//fine,fine,3).mean((1,3)).clip(0,255).astype(np.uint8)
REF=Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')
CX={0:186.5,45:460,90:695,180:941}
def wz(turn,mid,half,size):
    k=size[1]/(2*half)*.0035;sx=CX[turn]+(0 if turn!=90 else 0)
    w,h=size[0]/k,size[1]/k;cy=512-mid[1]/.0035;cx=sx+(-mid[0] if turn==0 else mid[0])/.0035
    return np.asarray(REF.resize(size,Image.LANCZOS,box=(cx-w/2,cy-h/2,cx+w/2,cy+h/2)))
if __name__=='__main__':
    a=sys.argv[1]
    if a=='cale': 
        V=(0,45,90,180);im=np.vstack([np.hstack([wz(v,(0,.68,0),.68,(400,860)) for v in V]),np.hstack([draw(-v,(0,.68,0),.68,(400,860)) for v in V])])
    if a=='blisko':
        R=[(0,(.0,1.06,0),.24),(-45,(.0,1.06,0),.24),(180,(0,1.06,0),.24),(-90,(0,1.1,0),.24),(0,(-.0,.46,0),.1),(180,(0,.46,0),.1),(-45,(0,.1,0),.13),(-90,(0,.1,0),.13)]
        S=(400,400);im=[np.vstack([wz(abs(v),m,h,S),draw(v,m,h,S)]) for v,m,h in R];im=np.vstack([np.hstack(im[:4]),np.hstack(im[4:])])
    if a=='dlon':
        h=np.array([.36,.80,0]);S=(520,520)
        im=np.vstack([np.hstack([draw(v,m,.07,S,tilt=t) for v,m,t in ((0,(-.36,.84,-.03),0),(90,(-.36,.84,-.03),0),(180,(-.36,.84,-.03),0))]),np.hstack([draw(v,m,.075,S,tilt=t) for v,m,t in ((0,(-.075,.05,-.05),55),(0,(-.075,.05,-.05),8),(90,(-.075,.06,-.03),5))])])
    Image.fromarray(im).save('/root/wzor-seki/e14a2/s-'+a+'.png');print(im.shape)

import sys,pickle;SEKI='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,raster,glb,numpy as np
from PIL import Image
from model import Part,pieces,normals
def stan():
    d,at,b=pickle.load(open('stan.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
    import shape
    F=object.__new__(shape.Field);F.at=at;S=shape
    F.f={k:S.curve(v) for k,v in {'leg':S.LEG_OUT,'tw':S.TRUNK_WIDE,'td':S.TRUNK_DEEP,'nw':S.NECK_WIDE,'nd':S.NECK_DEEP,'lw':S.LEG_WIDE,'ld':S.LEG_DEEP}.items()}
    return f,F,b
def sub(p,ks,k=None):
    k=pieces(p) if k is None else k
    q=Part(p.p.copy(),p.n.copy(),p.uv.copy(),p.j.copy(),p.w.copy(),p.t[np.isin(k,ks)].copy(),p.image,p.name,p.mesh);return q.compact()
def down(f,q,deg=48):
    own=lambda s:[i for i,k in enumerate(f.joints) if f'_{s}_' in f.names[k] and any(v in f.names[k] for v in('UpperArm','LowerArm','Hand','Thumb','Index','Middle','Ring','Little'))]
    p=q.p.copy();n=q.n.copy()
    for s,way in(('L',1),('R',-1)):
        hub=f.where(f'{s}_UpperArm');share=(np.isin(q.j,own(s))*q.w).sum(1);a=np.radians(deg)*way*share
        d=q.p-hub;c,si=np.cos(a),np.sin(a)
        p=p+np.stack([d[:,0]*c-d[:,1]*si-d[:,0],d[:,0]*si+d[:,1]*c-d[:,1],0*a],1)
        n=np.stack([n[:,0]*c-n[:,1]*si,n[:,0]*si+n[:,1]*c,n[:,2]],1)
    return p,n
def view(f,parts,turn,mid=(0,.8,0),half=.86,size=(560,1000),deg=48,tilt=0,flat=None):
    P=[];N=[];T=[];UV=[];K=[];o=0
    for i,a in enumerate(parts):
        p,n=down(f,a,deg);P.append(p);N.append(n);T.append(a.t+o);UV.append(a.uv if a.uv is not None else np.zeros((len(p),2)));K.append(np.full(len(a.t),i));o+=len(p)
    P,N,T,UV,K=map(np.concatenate,(P,N,T,UV,K));im=[None if a.image is None else np.asarray(a.image.convert('RGB')) for a in parts]
    def col(k,s):
        uv=np.einsum('nk,nkc->nc',s,UV[T[k]])%1;c=np.zeros((len(k),3))
        for i,a in enumerate(parts):
            m=K[k]==i
            if im[i] is None: c[m]=getattr(a,'col',(150,150,150));continue
            h,w=im[i].shape[:2];c[m]=im[i][(uv[m,1]*h).astype(int).clip(0,h-1),(uv[m,0]*w).astype(int).clip(0,w-1)]
        return c
    return raster.shaded(P,T,N,col,turn,mid,half,size,2,tilt)
def strip(f,parts,out,turns=(0,90,180,45),**k):
    Image.fromarray(np.hstack([view(f,parts,x,**k) for x in turns])).save('/root/wzor-seki/e14b/'+out)
def skin(b):
    """ciało do podglądu: kolor skóry i warstwy"""
    import wholebody;c=Part(b[0].p,b[0].n,None,b[0].j,b[0].w,b[0].t);c.col=(214,178,158)
    v=Part(b[1].p,b[1].n,None,b[1].j,b[1].w,b[1].t);v.col=(44,42,66);return [c,v]

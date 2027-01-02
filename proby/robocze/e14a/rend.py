import sys; C='/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/'
sys.path[:0]=[C+'characters/seki',C+'characters',C+'garments']
import glb,raster,numpy as np
from PIL import Image
from model import normals
def prims(path,want):
    g=glb.Glb(path);ps=[];ts=[];o=0
    for mi,m in enumerate(g.json['meshes']):
        for q in m['primitives']:
            if want(mi,g.json['materials'][q['material']]['name']):
                p=g.array(q['attributes']['POSITION']).astype(float);t=g.array(q['indices']).reshape(-1,3).astype(int)
                u,t=np.unique(t,return_inverse=True);ps.append(p[u]);ts.append(t.reshape(-1,3)+o);o+=len(u)
    return np.concatenate(ps),np.concatenate(ts)
def pic(p,t,turn,mid,half,size,col=(205,170,150),tilt=0,n=None):
    n=normals(p,t) if n is None else n
    c=np.asarray(col,float)
    return raster.shaded(p,t,n,(lambda k,s:np.broadcast_to(c,(len(k),3))) if c.ndim==1 else (lambda k,s:c[k]),turn,mid,half,size,2,tilt)
import model
def figure(path): return model.Figure(path)
def load(path):
    """all primitives: list of dict(p,t,n,uv,j,w,img,name)"""
    import io
    g=glb.Glb(path);out=[]
    for mi,m in enumerate(g.json['meshes']):
        for q in m['primitives']:
            a=q['attributes'];r=lambda k:g.array(a[k])
            t=g.array(q['indices']).reshape(-1,3).astype(int)
            mat=g.json['materials'][q['material']]
            out.append(dict(p=r('POSITION').astype(float),n=r('NORMAL').astype(float),uv=r('TEXCOORD_0').astype(float),j=r('JOINTS_0').astype(int),w=r('WEIGHTS_0').astype(float),t=t,img=np.asarray(Image.open(io.BytesIO(g.image(q['material']))).convert('RGBA')),name=mat['name'],mesh=m['name'],alpha=mat.get('alphaMode')))
    return g,out
def down(g,part,deg=62):
    """arms let down by weights (rest is level)"""
    sk=g.json['skins'][0];names=[g.json['nodes'][j]['name'] for j in sk['joints']]
    B=g.array(sk['inverseBindMatrices']).reshape(-1,16)
    own=lambda s:[i for i,n in enumerate(names) if f'_{s}_' in n and any(k in n for k in('UpperArm','LowerArm','Hand','Thumb','Index','Middle','Ring','Little'))]
    p=part['p'].copy();n=part['n'].copy()
    for s,way in(('L',1),('R',-1)):
        hub=-B[names.index(f'J_Bip_{s}_UpperArm')][12:15].astype(float)
        share=(np.isin(part['j'],own(s))*part['w']).sum(1)
        a=np.radians(deg)*way*share
        d=part['p']-hub
        c,si=np.cos(a),np.sin(a)
        p=p+np.stack([d[:,0]*c-d[:,1]*si-d[:,0],d[:,0]*si+d[:,1]*c-d[:,1],0*a],1)
        n=np.stack([n[:,0]*c-n[:,1]*si,n[:,0]*si+n[:,1]*c,n[:,2]],1)
    return p,n
def view(g,parts,turn,mid=(0,.8,0),half=.84,size=(620,1000),deg=62,tilt=0):
    P=[];N=[];T=[];UV=[];K=[];o=0
    for i,a in enumerate(parts):
        p,n=down(g,a,deg);P.append(p);N.append(n);T.append(a['t']+o);UV.append(a['uv']);K.append(np.full(len(a['t']),i));o+=len(p)
    P,N,T,UV,K=map(np.concatenate,(P,N,T,UV,K))
    def col(k,s):
        uv=np.einsum('nk,nkc->nc',s,UV[T[k]])%1;c=np.zeros((len(k),3))
        for i,a in enumerate(parts):
            m=K[k]==i;h,w=a['img'].shape[:2]
            c[m]=a['img'][(uv[m,1]*h).astype(int).clip(0,h-1),(uv[m,0]*w).astype(int).clip(0,w-1),:3]
        return c
    return raster.shaded(P,T,N,col,turn,mid,half,size,2,tilt)

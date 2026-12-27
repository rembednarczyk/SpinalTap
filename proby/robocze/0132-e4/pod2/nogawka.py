"""punkty nogawki przy bucie: ile mm w glab skory buta w pozie (ujemne: w srodku), najblizszy trojkat"""
import sys,json; sys.path[:0]=['tools/blender/characters']
import numpy as np
from glb import Glb
import bodymeasure as bm
f,po=sys.argv[1:3]
g=Glb(f); sk=g.json['skins'][bm.BODY]; names=[g.json['nodes'][j]['name'] for j in sk['joints']]; binds=g.array(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float)
def part(mesh,mat):
    for m in g.json['meshes']:
        if mesh in m['name']:
            for q in m['primitives']:
                if mat in g.json['materials'][q['material']]['name']:
                    a=q['attributes']; return [g.array(a[k]).astype(float) for k in ('POSITION','WEIGHTS_0')]+[g.array(a['JOINTS_0']).astype(int), g.array(q['indices']).reshape(-1,3).astype(int)]
T,B=part('spodnie','Bottoms'),part('buty','Shoes')
def pose(x,b):
    M=np.stack([I@np.array(b[n]).reshape(4,4) if n in b else np.zeros((4,4)) for n,I in zip(names,binds)])
    return np.einsum('ij,ijk->ik',x[1],np.einsum('ik,ijkl->ijl',np.column_stack([x[0],np.ones(len(x[0]))]),M[x[2]]))[:,:3]
bar=np.array([[x,y,1-x-y] for x in np.linspace(0,1,7) for y in np.linspace(0,1-x,max(1,round(7*(1-x))))])
def sgn(p,b,t,flip):
    c=b[t]; n=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0])*flip; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    s=np.einsum('bk,tkc->tbc',bar,c).reshape(-1,3); nn=np.repeat(n,len(bar),0)
    d=np.linalg.norm(p[:,None]-s[None],axis=2); i=d.argmin(1); return ((p-s[i])*nn[i]).sum(1),d.min(1)
u=np.unique(T[3]); u=u[T[0][u,1]<.2]
s0,_=sgn(T[0][u],B[0],B[3],1)
d=json.load(open(po))[f]
for c,fr in d.items():
    w=(0,None)
    for i,b in enumerate(fr[::3]):
        p,q=pose(T,b)[u],pose(B,b); s,dd=sgn(p,q,B[3],1)
        s2,_=sgn(p,q,B[3],-1)
        det=np.linalg.det((np.linalg.inv(np.eye(4))@binds[names.index('J_Bip_R_Foot')]@np.array(b['J_Bip_R_Foot']).reshape(4,4))[:3,:3])
        if det<0: s=s2
        k=s.argmin(); 
        if s[k]<w[0]: w=(s[k],i,T[0][u[k]].round(3).tolist(),(s<-.003).sum())
    print(c,(round(w[0]*1000,1),)+w[1:])
print('w pliku',(s0.min()*1000).round(1))

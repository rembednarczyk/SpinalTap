import sys,os,io
W=sys.argv[1]; sys.path[:0]=[W+'/tools/blender/characters/seki',W+'/tools/blender/characters/test',W+'/tools/blender/characters']
import numpy as np
from PIL import Image
from test_body_lines import bodylines,wholebody,glb,GAME
g=glb.Glb(GAME); q=next(m for m in g.json['meshes'] if m['name']==wholebody.MESH)['primitives'][0]
mat=g.json['materials'][q['material']]
im=lambda i: np.asarray(Image.open(io.BytesIO(g.view(g.json['images'][g.json['textures'][i]['source']]['bufferView'])[0])).convert('RGB')).astype(float)
C=im(mat['pbrMetallicRoughness']['baseColorTexture']['index']); M=im(mat['occlusionTexture']['index'])
p=g.array(q['attributes']['POSITION']).astype(float);n=g.array(q['attributes']['NORMAL']).astype(float);uv=g.array(q['attributes']['TEXCOORD_0']).astype(float);t=g.array(q['indices']).reshape(-1,3).astype(int)
c=p[t].mean(1); nn=n[t].mean(1); u=uv[t].mean(1)%1
at=lambda I:I[(u[:,1]*I.shape[0]).astype(int),(u[:,0]*I.shape[1]).astype(int)]
col,lev=at(C),at(M)[:,0]; x,y,z=np.abs(c[:,0]),c[:,1],c[:,2]
flesh=np.median(col,0); print('flesh',flesh,'tri',len(t),'map channels equal',(M[...,0]==M[...,1]).all())
for name,k in {'bust':(nn[:,2]<0)&(x<.135)&(y>1.115)&(y<1.262),'hips front':(nn[:,2]<0)&(x<.14)&(y>.775)&(y<.925),'fork under':(x<.05)&(y>.74)&(y<.80)&(nn[:,2]<.2),'seat skin':(nn[:,2]>.2)&(y>.775)&(y<.93)}.items():
    print(name,k.sum(),'colour max dev',np.abs(col[k]-flesh).max() if k.any() else None,'levels',np.unique(lev[k].astype(int))[:40] if k.any() else None)
# symetria pliku: najblizszy trojkat po drugiej stronie
from scipy.spatial import cKDTree
d,i=cKDTree(c).query(c*[-1,1,1]); ok=(d<.0008)&(x>.004)&((nn*[-1,1,1]*nn[i]).sum(1)>.98)
print('pary',ok.sum(),'kolor rozne >12:',(np.abs(col-col[i]).max(1)>12)[ok].mean(),'mapa rozne >12:',(np.abs(lev-lev[i])>12)[ok].mean())
dv=np.abs(col-flesh).max(1)>12
for name,k in {'bust':(nn[:,2]<0)&(x<.135)&(y>1.115)&(y<1.262),'fork':(x<.05)&(y>.74)&(y<.80)&(nn[:,2]<.2)}.items():
    k=k&dv; print(name,k.sum()); print(np.round(np.c_[c[k],nn[k],lev[k],col[k]],3)[:12])
r=ok&(np.abs(col-col[i]).max(1)>12); print('asym', r.sum(), np.round(c[r][np.argsort(c[r][:,1])][::max(1,r.sum()//14)],3).tolist())

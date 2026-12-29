import sys,io,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb; from PIL import Image; import gcard
from panels import rims
from scipy.spatial import cKDTree
glb=Glb('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/mori.vrm'); tree=glb.json
print(tree['textures'],tree['images'])
q=next(m for m in tree['meshes'] if m['name']=='Ubranie_15_buty')['primitives'][0]
v=tree['bufferViews'][tree['images'][0]['bufferView']]
pic=np.array(Image.open(io.BytesIO(bytes(glb.bin[v['byteOffset']:v['byteOffset']+v['byteLength']]))).convert('RGB')).astype(int)
uv,p=glb.array(q['attributes']['TEXCOORD_0']).astype(float),glb.array(q['attributes']['POSITION']).astype(float); t=glb.array(q['indices']).reshape(-1,3).astype(int)
ends=np.cumsum([0]+[n for _,n in q['extras']['elementy']])
c,el=gcard.read('garments')['buty']['kolory'],gcard.read('elements')
g=np.array([(a,b,1-a-b) for a in np.linspace(.02,.96,24) for b in np.linspace(.02,.96,24) if a+b<.98])
for (name,_),a,b in zip(q['extras']['elementy'],ends,ends[1:]):
    own=t[a:b]; want=np.array([int(c[el[name[:-2]]['rola']][k:k+2],16) for k in(1,3,5)])
    s=np.einsum('gk,tkd->tgd',g,uv[own]).reshape(-1,2)*2048; P=np.einsum('gk,tkd->tgd',g,p[own]).reshape(-1,3)
    col=pic[s[:,1].astype(int),s[:,0].astype(int)]
    r=(col/want).mean(1)
    # krawedz w metrach
    w,i,j=np.unique(np.round(p[own.ravel()],6),axis=0,return_index=True,return_inverse=True); W=j.reshape(-1,3)
    ed=np.sort(np.concatenate([W[:,[0,1]],W[:,[1,2]],W[:,[2,0]]]),1); u,n=np.unique(ed,axis=0,return_counts=True); ed=u[n==1]
    line=np.concatenate([w[ed[:,0]]*(1-x)+w[ed[:,1]]*x for x in np.linspace(0,1,12)])
    d=cKDTree(line).query(P)[0]*1000
    print(name,want,'max',col[r.argmax()],'prof',[round(float(np.median(r[(d>=x)&(d<x+1)])),2) if ((d>=x)&(d<x+1)).any() else None for x in range(0,12)], 'share>8', round((r[d>10]<.8).mean(),3))
    k=np.argwhere((col.sum(1)>want.sum()*1.05)); xy=np.unique(s[k[:,0]].astype(int),axis=0)
    if len(xy): print('  jasne teksele',len(xy),xy[:6].tolist(), 'mm', (P[k[0,0]]*1000).round().tolist())

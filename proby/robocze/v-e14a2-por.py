import sys,json,struct,hashlib,io
import numpy as np
from PIL import Image
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]
    return json.loads(b[20:20+n]), b[28+n:]
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def arr(g,b,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; c=N[a['type']]; dt=np.dtype(CT[a['componentType']])
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride')
    assert not st or st==dt.itemsize*c
    return np.frombuffer(b,dt,a['count']*c,o).reshape(-1,c)
def img(g,b,m):
    t=g['materials'][m]['pbrMetallicRoughness']['baseColorTexture']['index']; im=g['images'][g['textures'][t]['source']]
    v=g['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0)
    return np.asarray(Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGBA')).astype(int)
A,a=load(sys.argv[1]); B,b=load(sys.argv[2]); png=len(sys.argv)<4
for g in (A,B): print([ (m['name'],[g['materials'][q['material']]['name'] for q in m['primitives']]) for m in g['meshes']])
print('drawn', [n['mesh'] for n in A['nodes'] if 'mesh' in n],[n['mesh'] for n in B['nodes'] if 'mesh' in n])
strip=lambda g:[{k:v for k,v in n.items()} for n in g['nodes']]
print('nodes equal',strip(A)==strip(B),'skins equal',json.dumps(A['skins'])==json.dumps(B['skins']), 'ext equal', json.dumps(A.get('extensions'))==json.dumps(B.get('extensions')))
for k in sorted(set(A)|set(B)):
    if A.get(k)!=B.get(k): print('differs:',k)
from PIL import ImageDraw
for m in range(len(A['meshes'])):
    for qa,qb in zip(A['meshes'][m]['primitives'],B['meshes'][m]['primitives']):
        res={k:np.array_equal(arr(A,a,i),arr(B,b,qb['attributes'][k])) for k,i in qa['attributes'].items()}
        res['idx']=np.array_equal(arr(A,a,qa['indices']),arr(B,b,qb['indices']))
        res['targets']=len(qa.get('targets',[]))==len(qb.get('targets',[])) and all(np.array_equal(arr(A,a,x[k]),arr(B,b,y[k])) for x,y in zip(qa.get('targets',[]),qb.get('targets',[])) for k in x)
        ma,mb=A['materials'][qa['material']],B['materials'][qb['material']]
        same={k:v for k,v in ma.items() if k!='pbrMetallicRoughness'}=={k:v for k,v in mb.items() if k!='pbrMetallicRoughness'}
        line=f"{A['meshes'][m]['name']} {ma['name']}|{mb['name']} geo={all(res.values())} {[k for k,v in res.items() if not v]} mat={same}"
        if png and all(res.values()):
            x,y=img(A,a,qa['material']),img(B,b,qb['material'])
            d=(x!=y).any(2); line+=f' img{x.shape[:2]} diffpx={d.sum()}'
            uv=arr(A,a,qa['attributes']['TEXCOORD_0'])[arr(A,a,qa['indices']).ravel()].reshape(-1,3,2)
            uv=uv-np.floor(uv.min(1,keepdims=True)) ; W=x.shape[1]
            mk=Image.new('L',(2*W,2*W)); dr=ImageDraw.Draw(mk)
            for t in uv: dr.polygon([tuple(p*W) for p in t],fill=1,outline=1)
            k=np.asarray(mk).astype(bool); k=k[:W,:W]|k[W:,:W]|k[:W,W:]|k[W:,W:]
            from scipy.ndimage import distance_transform_edt as E
            dist=E(~k); line+=f' used&diff={(d&k).sum()} nearest diff px={dist[d].min() if d.any() else None}'
        print(line)
from scipy.spatial import cKDTree
for m in range(3,8):
    f=lambda g,b:np.concatenate([arr(g,b,q['attributes']['POSITION']) for q in g['meshes'][m]['primitives']])
    x,y=f(A,a),f(B,b); d=cKDTree(x).query(y)[0]*1000
    print(A['meshes'][m]['name'],len(x),len(y),'mm median/p95/max',np.round([np.median(d),np.percentile(d,95),d.max()],2), 'bbox mm', np.round((y.max(0)-y.min(0)-x.max(0)+x.min(0))*1000,2))

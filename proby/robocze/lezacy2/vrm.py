import json,struct,sys,io
import numpy as np
from PIL import Image
f=sys.argv[1]; b=open(f,'rb').read()
n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); bin=b[20+n+8:]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]
    dt={5126:'f4',5123:'u2',5125:'u4',5121:'u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride')
    if st and st!=np.dtype(dt).itemsize*c:
        raw=np.frombuffer(bin,'u1',count=st*a['count'],offset=o).reshape(-1,st); return raw[:,:np.dtype(dt).itemsize*c].copy().view(dt).reshape(-1,c)
    return np.frombuffer(bin,dt,count=a['count']*c,offset=o).reshape(-1,c)
def img(i):
    t=g['textures'][i]; s=t.get('source') if t.get('source') is not None else list(t['extensions'].values())[0]['source']
    v=g['bufferViews'][g['images'][s]['bufferView']]; return Image.open(io.BytesIO(bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
for mi,m in enumerate(g['meshes']):
    for p in m['primitives']:
        mat=g['materials'][p['material']]; tx=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture')
        ix=acc(p['indices']).ravel()
        s=''
        if tx is not None and any(k in mat['name'] for k in('CLOTH','SKIN','Body')):
            try:
                im=img(tx['index']); s=f"{im.size} {im.mode}"
                if im.mode=='RGBA':
                    A=np.asarray(im)[:,:,3]; uv=acc(p['attributes']['TEXCOORD_0']); pos=acc(p['attributes']['POSITION'])
                    T=ix.reshape(-1,3); r=np.random.default_rng(1); ar=np.linalg.norm(np.cross(pos[T[:,1]]-pos[T[:,0]],pos[T[:,2]]-pos[T[:,0]]),axis=1)
                    k=r.choice(len(T),40000,p=ar/ar.sum()); w=r.dirichlet([1,1,1],40000); q=(uv[T[k]]*w[:,:,None]).sum(1); P=(pos[T[k]]*w[:,:,None]).sum(1)
                    a=A[(q[:,1]%1*im.size[1]).astype(int)%im.size[1],(q[:,0]%1*im.size[0]).astype(int)%im.size[0]]
                    s+=f" holes(<.5) {np.mean(a<128)*100:.2f}% y of holes {np.percentile(P[a<128][:,1],[5,50,95]).round(2) if (a<128).any() else ''} partial {np.mean((a>=128)&(a<250))*100:.2f}%"
            except Exception as e: s=repr(e)
        print(m.get('name'),'|',mat['name'],mat.get('alphaMode'),mat.get('alphaCutoff'),'2s' if mat.get('doubleSided') else '', len(ix)//3,s)
print('--- kolor skory wg wysokosci')
for mi,m in enumerate(g['meshes']):
    for p in m['primitives']:
        mat=g['materials'][p['material']]
        if 'Body_00_SKIN' not in mat['name']: continue
        im=np.asarray(img(mat['pbrMetallicRoughness']['baseColorTexture']['index']).convert('RGBA')); uv=acc(p['attributes']['TEXCOORD_0']); pos=acc(p['attributes']['POSITION']); v=np.unique(acc(p['indices']).ravel())
        c=im[(uv[v,1]%1*im.shape[0]).astype(int)%im.shape[0],(uv[v,0]%1*im.shape[1]).astype(int)%im.shape[1]]
        for lo in np.arange(0,1.3,.1):
            k=(pos[v,1]>=lo)&(pos[v,1]<lo+.1)&(abs(pos[v,0])<.3)
            if k.sum(): print(f'{lo:.1f}',k.sum(),np.median(c[k],0).astype(int),np.percentile(c[k],10,0).astype(int))
        print()

import sys,json,struct,io
import numpy as np
from PIL import Image
SEEN=((0,7,28,67,125,206,255),(0,8,29,69,130,214,255),(0,9,35,82,153,254,256)); FILE=(0,40,80,120,160,200,220)
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); bn=b[28+n:]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    st=v.get('byteStride'); 
    if st and st!=np.dtype(t).itemsize*k: return np.stack([np.frombuffer(bn,t,k,o+j*st) for j in range(a['count'])])
    return np.frombuffer(bn,t,a['count']*k,o).reshape(-1,k).astype(float)
for m in g['meshes']:
    for q in m['primitives']:
        mt=g['materials'][q['material']]; ti=mt['pbrMetallicRoughness']['baseColorTexture']['index']; im=g['images'][g['textures'][ti]['source']]; v=g['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0)
        A=np.array(Image.open(io.BytesIO(bn[o:o+v['byteLength']])).convert('RGB')).astype(float); H,W=A.shape[:2]
        uv=acc(q['attributes']['TEXCOORD_0']); p=acc(q['attributes']['POSITION']); I=acc(q['indices']).astype(int).reshape(-1,3)
        c=uv[I].mean(1); ar=np.linalg.norm(np.cross(p[I[:,1]]-p[I[:,0]],p[I[:,2]]-p[I[:,0]]),axis=1); px=A[np.clip((c[:,1]%1*H).astype(int),0,H-1),np.clip((c[:,0]%1*W).astype(int),0,W-1)]
        s=np.argsort(px.sum(1)); w=np.cumsum(ar[s]); med=px[s][np.searchsorted(w,w[-1]/2)]; un=[round(float(np.interp(med[k],FILE,SEEN[k]))) for k in range(3)]
        print(m['name'],mt['name'],A.shape,'mediana pliku',med.astype(int).tolist(),'po odwróceniu',un,'udział pola',round(ar.sum(),2))

import sys, struct, json, io
import numpy as np
from PIL import Image
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); return j,b[28+n:],len(b)
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; W={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def arr(j,bin,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); w=W[a['type']]
    d=np.dtype(CT[a['componentType']]); st=v.get('byteStride')
    if st and st!=d.itemsize*w:
        raw=np.frombuffer(bin,np.uint8,offset=o); return np.stack([np.frombuffer(raw[k*st:k*st+d.itemsize*w].tobytes(),d) for k in range(a['count'])])
    return np.frombuffer(bin,d,a['count']*w,o).reshape(-1,w)
for p in sys.argv[1:]:
    j,b,size=load(p); print('==',p,size, round(size/1e6,3),'MB')
    tot=0; tex=0
    names=[j['nodes'][k]['name'] for k in j['skins'][0]['joints']]
    for m in j['meshes']:
        for q in m['primitives']:
            t=arr(j,b,q['indices']).ravel().astype(int); at=q['attributes']; tot+=len(t)//3
            u=np.unique(t); w=[arr(j,b,at['WEIGHTS_0'])[u]]; J=[arr(j,b,at['JOINTS_0'])[u].astype(int)]
            if 'WEIGHTS_1' in at: w.append(arr(j,b,at['WEIGHTS_1'])[u]); J.append(arr(j,b,at['JOINTS_1'])[u].astype(int))
            w=np.concatenate(w,1).astype(float); n=(w>0).sum(1); 
            print(m['name'],j['materials'][q['material']]['name'],'tri',len(t)//3,'v',len(u),'maxw',n.max(),'>4:',(n>4).sum(),'sumerr',abs(w.sum(1)-1).max(),'nan',np.isnan(arr(j,b,at['POSITION'])).any(), 'n|', [float(round(x,4)) for x in np.percentile(np.linalg.norm(arr(j,b,at['NORMAL'])[u],axis=1),[0,100])])
            if 'Body' in j['materials'][q['material']]['name']:
                full=np.zeros((w.shape[0],len(names))); J=np.concatenate(J,1); np.add.at(full,(np.arange(len(w))[:,None],J),w)
                h=[i for i,x in enumerate(names) if any(k in x for k in('Hand','Thumb','Index','Middle','Ring','Little'))]
                isH=np.zeros(t.max()+1,bool); isH[u]=full[:,h].sum(1)>.5; T=t.reshape(-1,3); print('   dlonie',isH[T].all(1).sum(),'reszta',(~isH[T].all(1)).sum())
    print('razem',tot,'mat uzyte',len({q['material'] for m in j['meshes'] for q in m['primitives']}),'mat w pliku',len(j['materials']))
    for im in j.get('images',[]):
        v=j['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); s=Image.open(io.BytesIO(b[o:o+v['byteLength']])).size; tex+=s[0]*s[1]*4*4/3
        print('  img',im.get('name'),s,v['byteLength'])
    print('MiB tekstur',tex/2**20)

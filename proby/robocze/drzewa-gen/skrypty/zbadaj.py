import json,struct,sys,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def czytaj(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); bn=b[28+n:]
    T={5126:'f4',5121:'u1',5123:'u2',5125:'u4'}; K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t=np.dtype(T[a['componentType']]); k=K[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or t.itemsize*k
        return np.array([np.frombuffer(bn,t,k,o+s*j) for j in range(a['count'])])
    return {g['materials'][p['material']]['name']:{**{k:acc(v) for k,v in p['attributes'].items()},'i':acc(p['indices']).reshape(-1,3).astype(int)} for m in g['meshes'] for p in m['primitives']}
for f in sys.argv[1:]:
    q=czytaj(f)['trunk_static']; P=q['POSITION'].astype(float); u,inv=np.unique(np.round(P,4),axis=0,return_inverse=True); inv=inv.ravel(); t=inv[q['i']]
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); n,c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(u),len(u))),False)
    sz=np.bincount(c); o=np.argsort(-sz)
    print(f.split('/')[-1],'wierzch',len(P),'po sklejeniu',len(u),'części',n,'największe',sz[o[:12]].tolist(),'mediana',int(np.median(sz)))
    uv=q['TEXCOORD_0']; print(' uv',uv.min(0),uv.max(0),'_WEATHER' ,np.unique(q['_FLORA_WEATHER'],axis=0)[:4].tolist() if '_FLORA_WEATHER' in q else '', 'COLOR',q['COLOR_0'].min(0).tolist(),q['COLOR_0'].max(0).tolist())
    for j in o[:4]:
        v=u[c==j]; print('  ',sz[j],'y',v[:,1].min().round(2),v[:,1].max().round(2),'x',v[:,0].min().round(2),v[:,0].max().round(2))

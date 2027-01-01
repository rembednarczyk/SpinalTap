import struct,json,sys,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
CT={5126:('f4',4),5123:('u2',2),5125:('u4',4),5121:('u1',1)}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t,s=CT[a['componentType']]; c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',s*c)
    r=np.ndarray((a['count'],c),'<'+t,B[o:o+st*(a['count']-1)+s*c],strides=(st,s)); return np.array(r)
for m in g['meshes']:
    for p in m['primitives']:
        nm=g['materials'][p['material']]['name']; P=acc(p['attributes']['POSITION']); I=acc(p['indices']).ravel()
        print(m['name'],nm,g['materials'][p['material']].get('alphaMode'),g['materials'][p['material']].get('doubleSided'),len(I)//3,P[np.unique(I)].min(0).round(3),P[np.unique(I)].max(0).round(3))
        if len(sys.argv)>2 and sys.argv[2] in nm and m['name'].startswith('Face'):
            u,inv=np.unique(P[I].round(5),axis=0,return_inverse=True); T=inv.reshape(-1,3); k=len(u); e=np.concatenate([T[:,:2],T[:,1:]]); c,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)),directed=False)
            for q in range(c):
                w=u[l==q]; print('   czesc',q,'tr',int((l[T[:,0]]==q).sum()),w.min(0).round(4),w.max(0).round(4))

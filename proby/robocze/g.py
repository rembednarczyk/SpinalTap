import json,struct,sys
import numpy as np
from collections import Counter
D={'5120':0}
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]
    return json.loads(b[20:20+n]), b[28+n:]
T={5126:('f4',4),5123:('u2',2),5125:('u4',4),5121:('u1',1)}
N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(g,B,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t,s=T[a['componentType']]; n=N[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',s*n)
    return np.array([np.frombuffer(B,t,n,o+k*st) for k in range(a['count'])])
for p in sys.argv[1:]:
    g,B=load(p); print('==',p,g.get('extensionsUsed'))
    used={n.get('mesh'):n.get('name') for n in g['nodes'] if 'mesh' in n}
    for mi,m in enumerate(g['meshes']):
        for pr in m['primitives']:
            try:
                P=acc(g,B,pr['attributes']['POSITION']); I=acc(g,B,pr['indices']).reshape(-1,3)
            except Exception as e: print(mi,m.get('name'),'ERR',e); continue
            key={};w=np.array([key.setdefault(tuple(np.round(x*1e5).astype(int)),len(key)) for x in P])
            F=w[I]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
            c=Counter(tuple(sorted(e)) for f in F for e in((f[0],f[1]),(f[1],f[2]),(f[2],f[0])))
            bd=[e for e,k in c.items() if k==1]; nm=sum(k>2 for k in c.values())
            inv=np.array(list(key))/1e5
            mat=g['materials'][pr['material']].get('name') if 'material' in pr else None
            y=inv[[a for e in bd for a in e]][:,1] if bd else [0]
            print(mi,m.get('name'),'node',used.get(mi),'mat',mat,'tri',len(I),'brzeg',len(bd),'y',round(float(min(y)),3),round(float(max(y)),3),'nonman',nm,'bb',P[I].reshape(-1,3).min(0).round(3),P[I].reshape(-1,3).max(0).round(3))

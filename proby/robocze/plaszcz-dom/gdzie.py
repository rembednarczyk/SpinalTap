import json,struct,sys
import numpy as np
def rd(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]), b[20+n+8:]
a,ab=rd(sys.argv[1]); b,bb=rd(sys.argv[2])
use={}
for m in a['meshes']:
    for p in m['primitives']:
        for k,v in p['attributes'].items(): use[a['accessors'][v]['bufferView']]=(m['name'],k,v)
off=[i for i,(u,v) in enumerate(zip(ab,bb)) if u!=v]; print(off)
for o in off:
    for i,v in enumerate(a['bufferViews']):
        s=v.get('byteOffset',0)
        if s<=o<s+v['byteLength']:
            q=o-(o-s)%4; print(i,use.get(i),o-s, np.frombuffer(ab[q:q+4],'<f4'),np.frombuffer(bb[q:q+4],'<f4'),list(ab[q:q+4]),list(bb[q:q+4]), a['accessors'][use[i][2]]['componentType'] if i in use else None)

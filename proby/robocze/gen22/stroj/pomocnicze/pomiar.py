import json,struct,sys
import numpy as np
p=sys.argv[1]
d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[20+n+8:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
    t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride')
    dt=np.dtype(t)
    if st and st!=c*dt.itemsize:
        return np.array([np.frombuffer(b,dt,c,o+k*st) for k in range(a['count'])])
    return np.frombuffer(b,dt,a['count']*c,o).reshape(-1,c)
par={c:i for i,nd in enumerate(j['nodes']) for c in nd.get('children',[])}
def pos(i):
    r=np.zeros(3)
    while i is not None: r+=np.array(j['nodes'][i].get('translation',[0,0,0]));i=par.get(i)
    return r
for i,nd in enumerate(j['nodes']):
    if any(nd.get('name','').endswith(s) for s in('C_Hips','C_Neck','C_Head','L_UpperArm','L_LowerArm','L_Hand','L_UpperLeg','L_LowerLeg','L_Foot','C_UpperChest')): print(nd['name'],pos(i).round(3))
for m in j['meshes']:
    if m['name']!='Body.baked':continue
    for q in m['primitives']:
        P=acc(q['attributes']['POSITION'])[np.unique(acc(q['indices']))]
        print(j['materials'][q['material']]['name'],len(P),P.min(0).round(3),P.max(0).round(3))
for t in j['images']: pass

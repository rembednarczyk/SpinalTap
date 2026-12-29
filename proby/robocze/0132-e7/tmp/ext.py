import json,struct,sys
import numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(B,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
for no in j['nodes']:
    if 'mesh' not in no: continue
    for p in j['meshes'][no['mesh']]['primitives']:
        P=acc(p['attributes']['POSITION']); I=acc(p['indices']).ravel(); T=P[I].reshape(-1,3,3); c=T.mean(1)
        print(no['name'],j['materials'][p['material']]['name'],'tri',len(T),'y',T[...,1].min().round(3),T[...,1].max().round(3),'|x|max',abs(T[...,0]).max().round(3),'hist y',np.histogram(c[:,1],bins=[0,.12,.5,.93,1.2,1.4,1.6,2])[0])

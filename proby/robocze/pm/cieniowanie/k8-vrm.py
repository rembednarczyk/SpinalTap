import json,struct,sys
import numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    s=v.get('byteStride'); o=v.get('byteOffset',0)+a.get('byteOffset',0); d=np.dtype(t)
    if s and s!=c*d.itemsize: return np.array([np.frombuffer(B,d,c,o+k*s) for k in range(a['count'])])
    return np.frombuffer(B,d,c*a['count'],o).reshape(-1,c)
for m in g['meshes']:
    for p in m['primitives']:
        P=acc(p['attributes']['POSITION']); I=np.unique(acc(p['indices'])); Q=P[I]; M=g['materials'][p['material']]
        k=(Q[:,1]>float(sys.argv[2]))&(Q[:,1]<float(sys.argv[3]))&(abs(Q[:,0])<.09)
        print(m['name'],M['name'],M.get('alphaMode'),M.get('doubleSided'),len(I),'y',Q[:,1].min().round(3),Q[:,1].max().round(3),'szyja',k.sum(), Q[k].min(0).round(3) if k.any() else '', Q[k].max(0).round(3) if k.any() else '')
print('---')
for m in g['meshes']:
    for p in m['primitives']:
        if 'SKIN' not in g['materials'][p['material']]['name']: continue
        P=acc(p['attributes']['POSITION']); N_=acc(p['attributes']['NORMAL']); I=np.unique(acc(p['indices'])); Q=P[I]; n=N_[I]
        for y in np.arange(1.29,1.46,.01):
            k=(Q[:,1]>=y)&(Q[:,1]<y+.01)&(abs(Q[:,0])<.1)
            if k.sum():
                q=Q[k]; r=np.hypot(q[:,0],q[:,2]-.02); rad=np.c_[q[:,0],q[:,2]-.02]/r[:,None]; nn=n[k][:,[0,2]]; al=(rad*nn).sum(1)
                print(m['name'],round(y,3),k.sum(),'x',q[:,0].min().round(3),q[:,0].max().round(3),'z',q[:,2].min().round(3),q[:,2].max().round(3),'r',r.min().round(3),r.max().round(3),'zgodnosc normalnej',al.mean().round(2),al.min().round(2),'ny',n[k][:,1].mean().round(2))

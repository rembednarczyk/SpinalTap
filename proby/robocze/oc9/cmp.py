import json,struct,hashlib,sys
import numpy as np
def load(f):
  b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);d=b[20+n+8:]
  return j,d
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(j,d,i):
  a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0)+a.get('byteOffset',0);c=C[a['type']];t=np.dtype(T[a['componentType']])
  st=bv.get('byteStride',t.itemsize*c)
  return np.ndarray((a['count'],c),t,d,o,(st,t.itemsize)).copy()
P='/root/wzor-seki/praca/'
R={}
for n,f in (('8',P+'dist-r8/models/seki.vrm'),('9',P+'dist-po/models/seki.vrm')):
  j,d=load(f);print(n,j.get('extensionsUsed'),'tris',end=' ');tot=0
  for m in j['meshes']:
    for k,p in enumerate(m['primitives']):
      mat=j['materials'][p['material']]['name'];v=acc(j,d,p['attributes']['POSITION']);t=j['accessors'][p['indices']]['count']//3 if 'indices' in p else 0;tot+=t
      R.setdefault((m['name'],k,mat),{})[n]=(len(v),t,v,hashlib.md5(b''.join(acc(j,d,x).tobytes() for a,x in sorted(p['attributes'].items()) if a not in('JOINTS_0','WEIGHTS_0'))).hexdigest())
  print(tot)
  for im in j.get('images',[]):
    bv=j['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0);print('  img',im.get('name'),bv['byteLength'],hashlib.md5(d[o:o+bv['byteLength']]).hexdigest()[:8])
for k,r in R.items():
  a,b=r.get('8'),r.get('9')
  print(k,a and a[:2],b and b[:2], 'ID' if a and b and a[3]==b[3] else 'ROZNE', (float(np.abs(a[2]-b[2]).max()) if a and b and a[0]==b[0] else ''))
  if a and b and a[3]!=b[3]:
    A={tuple(x) for x in np.round(a[2],5)};B={tuple(x) for x in np.round(b[2],5)};da=np.array(list(A-B));db=np.array(list(B-A))
    print('   tylko8',len(da),da.min(0) if len(da) else '',da.max(0) if len(da) else '','tylko9',len(db),db.min(0) if len(db) else '',db.max(0) if len(db) else '')

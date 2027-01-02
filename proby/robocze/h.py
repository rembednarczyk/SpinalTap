d=open(B+'dist-po/models/seki.vrm','rb').read(); n=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+n]); bi=d[28+n:]
CT={5121:'B',5123:'<u2',5125:'<u4',5126:'<f4',5120:'i1',5122:'<i2'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t.itemsize*c
  return np.ndarray((a['count'],c),t,bi,o,(st,t.itemsize)).copy()


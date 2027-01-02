import numpy as np,json,struct;from collections import Counter;B='/root/wzor-seki/e14a/'
d=open(B+'dist-po/models/seki.vrm','rb').read(); n=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+n]); bi=d[28+n:]
CT={5121:'B',5123:'<u2',5125:'<u4',5126:'<f4',5120:'i1',5122:'<i2'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t.itemsize*c
  return np.ndarray((a['count'],c),t,bi,o,(st,t.itemsize)).copy()

m=[m for m in g['meshes'] if m['name'].startswith('Cialo')][0]
Ps=[];Ts=[];o=0
for p in m['primitives']:
  P=acc(p['attributes']['POSITION']).astype(float);I=acc(p['indices']).reshape(-1,3).astype(int);Ps.append(P);Ts.append(I+o);o+=len(P)
P=np.concatenate(Ps);T=np.concatenate(Ts)
for r in (5,4):
  _,w=np.unique(np.round(P,r),axis=0,return_inverse=True);w=w.reshape(-1);Q=w[T];Q=Q[(Q[:,0]!=Q[:,1])&(Q[:,1]!=Q[:,2])&(Q[:,0]!=Q[:,2])]
  E=Counter(tuple(sorted(e)) for t in Q for e in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])));b=[e for e,c in E.items() if c==1]
  rep={}; [rep.setdefault(x,i) for i,x in enumerate(w)]
  par={}
  def f(x):
    par.setdefault(x,x)
    while par[x]!=x:x=par[x]
    return x
  for a,c in b: par[f(a)]=f(c)
  pp={}
  for a,c in b: pp.setdefault(f(a),[]).append(P[rep[a]])
  print(r,'brzegow',len(b),'niemanif',sum(c>2 for c in E.values()),[(len(v),np.min(v,0).round(3).tolist(),np.max(v,0).round(3).tolist()) for v in pp.values()][:12])
  par={}
  for t in Q: par[f(t[0])]=f(t[1]);par[f(t[1])]=f(t[2])
  print('kawalki',len({f(x) for x in np.unique(Q)}))

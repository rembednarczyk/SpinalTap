from PIL import Image; import numpy as np, json, struct, sys
from collections import Counter
B='/root/wzor-seki/e14a/'
im={k:np.array(Image.open(B+f'orto-{k}/orto.png').convert('RGB')).astype(int) for k in('pod-przed','pod-r1','pod-po')}
# tlo z lewego brzegu kadru
def mask(a,v):
  p=a[:,v*1120:(v+1)*1120]; bg=np.median(np.concatenate([p[:,:20],p[:,-20:]],1),axis=1)[:,None]
  return abs(p-bg).max(2)>14
for v,n in enumerate(('przod','bok','tyl','ukos')):
  M={k:mask(a,v) for k,a in im.items()}
  x=M['pod-r1']^M['pod-po']; print(n,'zarys r1/po XOR px',x.sum(),'pole',M['pod-po'].sum())
  for y in range(300,1150,50):
    def runs(m):
      r=m[y];c=np.flatnonzero(np.diff(np.r_[0,r.astype(int),0]));return [(int(s-560),int(e-560)) for s,e in c.reshape(-1,2) if e-s>6]
    print(y,*[runs(M[k]) for k in im],sep=' | ')
d=open(B+'dist-po/models/seki.vrm','rb').read(); n=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+n]); bi=d[28+n:]
CT={5121:'B',5123:'<u2',5125:'<u4',5126:'<f4',5120:'i1',5122:'<i2'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t.itemsize*c
  return np.ndarray((a['count'],c),t,bi,o,(st,t.itemsize)).copy()
print(g.get('extensionsRequired'))
for m in g['meshes']:
  for p in m['primitives']:
    a=g['accessors'][p['attributes']['POSITION']]; mt=g['materials'][p['material']]['name'] if 'material' in p else None
    print(m['name'],mt,g['accessors'][p['indices']]['count']//3,a.get('min'),a.get('max'),a['componentType'])
    try:
      P=acc(p['attributes']['POSITION']).astype(float); I=acc(p['indices']).reshape(-1)
      if a['count']>4000 or 'ody' in m['name']:
        _,w=np.unique(np.round(P,5 if a['componentType']==5126 else 0),axis=0,return_inverse=True); T=w.reshape(-1)[I].reshape(-1,3)
        E=Counter(tuple(sorted(e)) for t in T for e in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])) if e[0]!=e[1]); b=[e for e,c in E.items() if c==1]
        idx={}; [idx.setdefault(x,i) for i,x in enumerate(w.reshape(-1))]
        ys=[P[idx[q]][1] for e in b for q in e]; print('  brzegi',len(b),'y',min(ys,default=None),max(ys,default=None),'niemanif',sum(c>2 for c in E.values()))
    except Exception as e: print('  ',e)

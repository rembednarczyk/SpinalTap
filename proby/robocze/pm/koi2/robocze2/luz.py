import json,numpy as np
J=json.load(open('ryba.json')); F=np.fromfile('ryba.f32',np.float32).reshape(len(J['T']),J['n'],3)
for n in ['full-elewacje','full']:
    d=np.load(f'../robocze/woks-{n}.npy'); r=[]
    for (s,t,*_),P in zip(J['T'],F):
        i=np.floor((P-[280,5,-97])*4).astype(int); ok=((i>=0)&(i<d.shape)).all(1); v=d[tuple(i[ok].T)]; k=v.argmin(); q=P[ok][k]
        r.append((v[k],round(t,1),tuple(q.round(1)))) 
    print(n,'najmniejszy luz po 0,5 s:',' '.join('%.1f:%.2f'%(t,v) for v,t,q in r)); print(sorted([x for x in r if x[1]>.4])[:4])

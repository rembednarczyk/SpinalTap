import json,math
R='/home/user/SpinalTap/.claude/worktrees/schody3/data/osm/'
N={};NT={};W={}
for a in 'stare-miasto krakowskie podwale chopina czechowka niecala nabrzeze podzamcze'.split():
    d=json.load(open(R+a+'.json'))
    for n in d['nodes']:
        N[n[0]]=(n[1],n[2])
        if len(n)>3: NT[n[0]]=n[3]
    for w in d['ways']: W[w[0]]=w
import sys
# fit affine from known run ends of ways
G={}
import glob
for f in glob.glob('/home/user/SpinalTap/.claude/worktrees/schody3/packages/app/public/map/*.chunks.json'):
    j=json.load(open(f)); cs=j.get('chunks',j); cs=cs if isinstance(cs,list) else cs.values()
    for c in cs:
        if isinstance(c,dict):
            for r in c.get('stepRuns',[]): G[r['id']]=r
import itertools
pts=[]
by={}
for k,r in G.items():
    w,i=k[1:].split('/'); by.setdefault(int(w),{})[int(i)]=r['run']
for w,rs in by.items():
    if w in W and len(rs)==1:
        a=N.get(W[w][1][0])
        if a: pts.append((a,rs[0][:2]))
lat0=sum(p[0][0] for p in pts)/len(pts);lon0=sum(p[0][1] for p in pts)/len(pts)
import numpy as np
A=np.array([[p[0][0]-lat0,p[0][1]-lon0,1] for p in pts]);B=np.array([p[1] for p in pts],float)
for _ in range(6):
    M,_r,_a,_b=np.linalg.lstsq(A,B,rcond=None); e=np.hypot(*(A@M-B).T); k=e<max(0.02,np.median(e)*3); A,B=A[k],B[k]
print('fit',len(A),e.max())
xz=lambda n:tuple(np.round(np.array([N[n][0]-lat0,N[n][1]-lon0,1])@M,1))
P={n:xz(n) for n in N if N[n][0] is not None}
for (x,z,r) in [(-232,-19,8),(757,-149,12),(674,-198,9),(687,-184,9),(949,228,9),(603.1,-184.6,6),(824.4,241.1,22),(736,144,8),(570,-69,9)]:
    print('==',x,z)
    for w,v in W.items():
        if len(v)<3: continue
        ps=[P[n] for n in v[1] if n in P]
        ps=[q for q in ps if len(q)==2]
        if any(math.hypot(px-x,pz-z)<r for px,pz in ps) and ('highway' in v[2] or 'barrier' in v[2]): print(w,v[2],[ (float(q[0]),float(q[1])) for q in ps][:9])
    for n,t in NT.items():
        if n not in P: continue
        px,pz=P[n]
        if math.hypot(px-x,pz-z)<r and t: print('  n',n,(float(px),float(pz)),t)
print('lamps near stairs')
for n,t in NT.items():
    if n not in P: continue
    px,pz=P[n]
    if 740<px<850 and 190<pz<280 and t.get('highway')=='street_lamp': print(n,px,pz,t)
print('street_lamp total',sum(t.get('highway')=='street_lamp' for t in NT.values()))

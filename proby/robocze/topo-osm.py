import json,math,numpy as np,glob
S='data/osm/'
D={f:json.load(open(S+f+'.json')) for f in ('podzamcze','stare-miasto','chopina','krakowskie','podwale')}
runs={r['id']:r['run'] for r in json.load(open('/tmp/claude-0/s/999399459739/scratchpad/schody3/runs.json'))}
N={n[0]:(n[1],n[2]) for d in D.values() for n in d['nodes']}
W={w[0]:w for d in D.values() for w in d['ways']}
A=[];B=[]
for i,r in runs.items():
  w=W.get(int(i[1:].split('/')[0]))
  if w and len(w[1])==2 and i.endswith('/0') and '10 m' not in i:
    for n,p in zip(w[1],((r[0],r[1]),(r[2],r[3]))): A.append([*N[n],1]);B.append(p)
A=np.array(A);B=np.array(B); M,res,_,_=np.linalg.lstsq(A-[51.25,22.565,0],B,rcond=None)
e=np.hypot(*((A-[51.25,22.565,0])@M-B).T); print('dopasowanie',len(A),'med',np.median(e),'max',e.max())
xy=lambda la,lo:tuple(np.round(np.array([la-51.25,lo-22.565,1])@M,1))
F=json.load(open(S+'points/furniture.json'))['points']
for x,z,r in ((824.4,241.1,14),(802,246.4,8),(721.3,29.7,15),(-456,5,8),(826.1,234.8,5)):
  print((x,z),[ (p[3],p[4],xy(p[1],p[2])) for p in F if 'lamp' in p[3] and math.hypot(xy(p[1],p[2])[0]-x,xy(p[1],p[2])[1]-z)<r])
print('lamp w pliku',sum('lamp' in p[3] for p in F))
for i in (1306444444,888479969,174897217,66258168,1305940837): print(i,W[i][2],[xy(*N[n]) for n in W[i][1]])
def near(x,z,r):
  for w in W.values():
    P=[tuple(map(float,xy(*N[n]))) for n in w[1] if n in N]; t=w[2] if len(w)>2 else {}
    if any(k in t for k in ('barrier','building','highway','area:highway','landuse')) and any(math.hypot(p[0]-x,p[1]-z)<r for p in P): print('   ',w[0],{k:v for k,v in t.items() if k in('barrier','building','highway','historic','name','access','man_made','height','fence_type','surface','incline','landuse')},P[:9])
for c in ((757,-149,8),(-232,-19,8),(949,228,8)): print(c); near(*c)

import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/';D={d:json.load(open(S+'v2-pas-odstep-%s.json'%d)) for d in ('base','wt')}
for d,J in D.items():
  print('==',d,'graniastoslupy',J['n'],'osie',len(J['out']))
  for lim in (1.12,1.20,1.35): print('  <%.2f trasy aut %d dostawy %d laczniki %d'%(lim,sum(1 for a in J['out'] if a['id'][0]=='t' and ' deliveries ' not in a['id'] and a['close'] and a['close'][0]['d']<lim),sum(1 for a in J['out'] if ' deliveries ' in a['id'] and a['close'] and a['close'][0]['d']<lim),sum(1 for a in J['out'] if a['id'][0]=='l' and a['close'] and a['close'][0]['d']<lim)))
  for a in J['out']:
    if a['close'] and a['close'][0]['d']<(1.2) and 'deliver' not in a['id']: print('   ',a['id'],[c for c in a['close'] if c['d']<1.2][:3])
  for a in J['out']:
    if 'Bajkow' in a['id'] or a['id'].split()[0] in('t20','t27','t29','t74','t60'): print('  *',a['id'],a['close'][:3])
a,b=D['base']['ids'],D['wt']['ids'];ch=[k for k in a if k in b and a[k]!=b[k]]
from collections import Counter
print('id',len(a),len(b),'inne',len(ch),Counter(a[k].split('|')[0] for k in ch))
ka,kb=Counter(a.values()),Counter(b.values());print('klucze ubyly',ka-kb,'doszly',kb-ka)
# odstep przeciwnych pasow
def smp(p):
  o=[];s=0
  for q,r in zip(p,p[1:]):
    L=math.hypot(r[0]-q[0],r[1]-q[1])
    if L<1e-9: continue
    k=0
    while k<L: o.append((q[0]+(r[0]-q[0])*k/L,q[1]+(r[1]-q[1])*k/L,(r[0]-q[0])/L,(r[1]-q[1])/L,s+k));k+=.5
    s+=L
  return o
for d,J in D.items():
  R=J['routes'];
  for st in ('Niecała','Szkolna','Cicha','Dolna Panny Marii'):
    A=[p+(i,) for i,r in enumerate(R) if r['use']=='cars' for p in smp(r['pts']) if r['street']==st]
    B=[p+(i,) for i,r in enumerate(R) if r['use']=='cars' for p in smp(r['pts'])]
    best=[]
    for p in A:
      m=min(((abs(-(q[0]-p[0])*p[3]+(q[1]-p[1])*p[2]),q) for q in B if abs(q[0]-p[0])<5 and abs(q[1]-p[1])<5 and q[2]*p[2]+q[3]*p[3]<-.95 and abs((q[0]-p[0])*p[2]+(q[1]-p[1])*p[3])<.4),default=None)
      if m: best.append((round(m[0],2),p[5],round(p[4]),round(p[0]),round(p[1])))
    best.sort();print(d,st,best[:2], 'najblizej przeszkody', [x for x in best if (abs(x[3]-63)<8 and abs(x[4]-314)<8) or (abs(x[3]-860)<8 and abs(x[4]-603)<8) or(abs(x[3]+180)<10 and abs(x[4]-210)<20)][:2])

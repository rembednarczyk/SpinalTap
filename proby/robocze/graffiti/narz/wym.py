"""Wymagania oceny: trasa, zestawy ścian, słowa, zasłonięcia, odstępy."""
import re,math,collections,itertools,sys
from miara import G
R='/home/user/SpinalTap/.claude/worktrees/graffiti/'
W=[tuple(map(float,p)) for p in re.findall(r'\[(-?\d+), (-?\d+)\]',open(R+'tools/osm-import/src/graffiti-way.ts').read())]
def seg(p,a,b):
  dx,dz=b[0]-a[0],b[1]-a[1];l=dx*dx+dz*dz or 1;t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l));return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
tp=lambda g:min(seg((g['x'],g['z']),a,b) for a,b in zip(W,W[1:]))
PATCH={'zamal-nie':'bzik','zamal':'kleks','zamal-bylo':'pyk','zamal-neko':'neko','hebi-szablon':'hebi','plakat-oko':'oko'}
slowo=lambda g:PATCH.get(g['n'],g['n'].replace('tag-',''))
S=collections.defaultdict(list)
for g in G: S[g['W']].append(g)
def os(g): return g['x']*math.cos(g['yaw'])-g['z']*math.sin(g['yaw'])
if __name__=='__main__':
  C=collections.Counter
  b=[g for g in G if tp(g)<=45];print('do 45 m:',len(b),'do 25 m:',sum(tp(g)<=25 for g in G),C(g['k'] for g in b))
  for w,l in S.items():
    n=[g for g in l if tp(g)<=45]
    if len(n)>=3: print('  sciana przy trasie',w,len(l),[(g['n'],g['layer'],g['age']) for g in sorted(l,key=os)],round(min(map(tp,l))),l[0]['x'],l[0]['z'],l[0]['zone'])
  duze={w:sorted({g['n'] for g in l if g['k'] in('piece','wild','throwup','buff')}) for w,l in S.items()}
  w3={w:d for w,d in duze.items() if len(d)>=3};print('sciany z >=3 duzymi',len(w3))
  for w,d in w3.items(): print('  ',w,d,'warstw',max(g['layer'] for g in S[w]),len(S[w]),(S[w][0]['x'],S[w][0]['z']),'trasa',round(min(map(tp,S[w]))))
  print('laty',C(n for d in duze.values() for n in d if n.startswith('zamal')))
  p=C(frozenset(q) for l in S.values() for q in itertools.combinations(sorted({g['n'] for g in l}),2));print('para na scianach max',p.most_common(3))
  m=sorted((math.dist((a['x'],a['z']),(b['x'],b['z'])),a['n'],b['n']) for a,b in itertools.combinations(G,2) if slowo(a)==slowo(b));print('slowo najblizej',m[:3])
  zas=[]
  for l in S.values():
    for q in l:
      y=[p for p in l if p['layer']>q['layer'] and p['lift']<q['lift']+q['h'] and p['lift']+p['h']>q['lift']]
      n=sum(any(abs(os(q)+(i/99-.5)*q['w']-os(p))<p['w']/2 for p in y) for i in range(100))
      if n: zas.append((n,q['n'],q['x'],q['z']))
  print('zasloniete % szer.',sorted(zas,reverse=True)[:8])

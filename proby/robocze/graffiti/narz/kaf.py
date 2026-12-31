import sys;sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import *
import itertools
from wym import tp
C=collections.Counter
print(len(G),C(g['dz'] for g in G),C(g['k'] for g in G))
print('do 45 m trasy',sum(tp(g)<=45 for g in G),'do 25',sum(tp(g)<=25 for g in G),'swieci',sum(g['glow'] for g in G))
r=json.load(open(R+'data/nid/register.json'));Z={h['id'] for h in r['houses']+r['doubtful']}
print('rejestr',len(Z),'malunkow na nim',sum((lambda d:d[2] or d[1] in Z)(dom((g['x'],g['z']))) for g in G))
print('ten sam wzor',sorted((round(math.dist((a['x'],a['z']),(b['x'],b['z'])),1),a['n']) for a,b in itertools.combinations(G,2) if a['n']==b['n'])[:2])
for g in sorted(G,key=tp):
  if g['n'] in('karp','zuraw','zgrzyt','kabel') or (g['age']==0 and g['n'] in('remur','nana','akira') and not g['hue']): print(g['n'],g['x'],g['z'],'w',g['w'],'lift',g['lift'],'trasa',round(tp(g)))

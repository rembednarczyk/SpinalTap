import sys,math,collections;sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G,dom
ov=near=0;alone=0
for i,a in enumerate(G):
  tx,tz=math.cos(a['yaw']),-math.sin(a['yaw'])
  m=99
  for b in G:
    if b is a: continue
    dx,dz=b['x']-a['x'],b['z']-a['z'];d=math.hypot(dx,dz);m=min(m,d)
    if d<8 and abs(math.cos(b['yaw']-a['yaw']))>.97 and math.cos(b['yaw']-a['yaw'])>0 and abs(dx*tz-dz*tx)<9 and abs(dx*math.sin(a['yaw'])+dz*math.cos(a['yaw']))<.4:
      u=abs(dx*tx+dz*tz)
      ya,yb=a['y']+a['lift'],b['y']+b['lift']
      if u<(a['w']+b['w'])/2 and ya<yb+b['h'] and yb<ya+a['h']: ov+=1
  if m>12: alone+=1
print('nakladajace pary',ov/2,'samotne >12 m',alone)
print('na dom',collections.Counter(collections.Counter(dom((g['x'],g['z']))[1] for g in G).values()))
print('wiek wg rodzaju',sorted(collections.Counter((g['k'],g['age']) for g in G).items()))
for n in('tag-remur','tag-nana','tag-akira'): print(n,collections.Counter(g['age'] for g in G if g['n']==n))
import statistics
print('tag w',statistics.mean(g['w'] for g in G if g['k']=='tag'))
print([(g['n'],g['w'],round(g['h'],1),g['lift']) for g in G if g['k'] in('mural','roller')])

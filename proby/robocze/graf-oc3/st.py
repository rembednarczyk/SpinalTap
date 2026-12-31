import sys,math,collections,json
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
print(len(G),G[0])
print(collections.Counter(g['n'] for g in G))
T=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/trasy.json'))
P=[(a[0]+(b[0]-a[0])*t/10,a[1]+(b[1]-a[1])*t/10) for r in T.values() for a,b in zip(r,r[1:]) for t in range(11)]
for g in G: g['tr']=min(math.hypot(g['x']-p[0],g['z']-p[1]) for p in P)
m=collections.defaultdict(lambda:(1e9,0))
for i,a in enumerate(G):
  for b in G[i+1:]:
    if a['n']==b['n']:
      d=math.hypot(a['x']-b['x'],a['z']-b['z'])
      if d<m[a['n']][0]: m[a['n']]=(round(d,1),a['x'],a['z'])
print(sorted((v,k) for k,v in m.items())[:8])
for g in sorted(G,key=lambda g:g['tr'])[:60]: print(round(g['tr']),g['n'],g['x'],g['y'],g['z'],round(g['yaw'],2),{k:g[k] for k in g if k in('w','h','lift','age','hue','layer','band','glow')})
print('glow',sum(1 for g in G if g.get('glow')))
print('=====')
for g in G:
  if g['k'] in('piece','wild','mural','roller') or g['glow']: print(g['n'],g['dz'],g['x'],g['y'],g['z'],round(g['yaw'],2),'w',g['w'],'lift',g['lift'],'age',g['age'],'hue',g['hue'],'glow',g['glow'],'tr',round(g['tr']), 'blisko',sum(1 for b in G if math.hypot(b['x']-g['x'],b['z']-g['z'])<12)-1)
print(collections.Counter(g['dz'] for g in G)); 

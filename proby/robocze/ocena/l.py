import sys,json,re,glob,math,collections
sys.argv=['x']
src=open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz/miejsca.py').read().split("if __name__")[0]
exec(src)
P=[p for w in json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/trasy.json')).values() for p in w]
print(len(G),collections.Counter(g['k'] for g in G),collections.Counter(g['dz'] for g in G),collections.Counter(g['n'] for g in G))
for g in sorted(G,key=lambda g:(g['k'],g['n'])):
  t=min(math.dist((g['x'],g['z']),p) for p in P)
  if t<45 or g['k'] in('mural','roller'): print(g['k'],g['n'],g['x'],g['y'],g['z'],'yaw',round(math.degrees(g['yaw'])),'w%.1f h%.1f lift%.1f wiek%d t%.0f %s'%(g['w'],g['h'],g['lift'],g['age'],t,g['dz']))
print('=== poludniowe duze')
for g in G:
  a=abs(math.degrees(g['yaw']))
  if g['k'] in('piece','wild','throwup','roller','buff') and a>125: print(g['k'],g['n'],g['x'],g['y'],g['z'],'yaw',round(math.degrees(g['yaw'])),'w%.1f lift%.1f wiek%d %s'%(g['w'],g['lift'],g['age'],g['dz']))
print('=== grupy malych')
S=[g for g in G if g['k'] in('stencil','poster','hebi','tag')]
o=[]
for g in S:
  s=[q for q in S if math.dist((g['x'],g['z']),(q['x'],q['z']))<6 and abs(q['yaw']-g['yaw'])<.3]
  o.append((len({q['k'] for q in s}),len(s),g['x'],g['z'],round(math.degrees(g['yaw'])),[q['n'] for q in s],g['dz']))
for r in sorted(o,key=lambda r:-r[1])[:25]: print(r)

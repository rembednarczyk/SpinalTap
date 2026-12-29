import json
R={w:{(r['r'],r['x'],r['seed'],r['deg']):r for r in map(json.loads,open(f'v-poscig-{w}-P.txt'))} for w in('baza','wt')}
for k,a in R['baza'].items():
  b=R['wt'].get(k)
  if not a['stands'] and not (b and b['stands']): continue
  g=lambda r:r and (r['stands'],r['arr'],'most',r['most'],'rev',r['rev'],'push',r['push'],r['hits'])
  print(k,'|',g(a),'|',g(b))
for w in R:
  v=[r for r in R[w].values() if r['stands']]; print(w,len(v),'doj',sum(r['arr']>=0 for r in v),'pch>.3',sum(r['push']>.3 for r in v),'max',max(r['push'] for r in v))

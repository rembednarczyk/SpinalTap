import json,sys
d=json.load(open(sys.argv[1]))
from collections import Counter,defaultdict
g=defaultdict(list)
for k,v in d.items():
  if k=='parity' : continue
  if k.startswith('rel'): g[json.dumps(v,sort_keys=True)].append(k); continue
  if isinstance(v,str): g[v].append(k); continue
  g[json.dumps({x:v[x] for x in v if x not in('n','ex')},sort_keys=True)].append(k+f" n{v['n']} ex{v['ex']}")
for k,v in g.items(): print(k,'\n    ',len(v),'; '.join(v[:10]))
p=d['parity']; print(Counter((r[2],r[3] is not None,r[4] is not None) for r in p))
print([r for r in p if r[3] is not None and r[4] is None][:10])
print('delay jump',Counter((r[4]-r[3]) for r in p if r[2] and r[4] is not None and r[3] is not None)); print('delay run',Counter((r[4]-r[3]) for r in p if not r[2] and r[4] is not None and r[3] is not None))

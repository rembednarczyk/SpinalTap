import json,os
from collections import defaultdict
O="/tmp/claude-0/s/999399459739/scratchpad/v-przejscia-out/"
for n in("ruch2","ruch"):
  p,q=[f"{O}{n}-{t}/v-przejscia-{n}.json" for t in("v-przejscia-main","v-przejscia")]
  if not(os.path.exists(p) and os.path.exists(q)): print(n,"brak",os.path.exists(p),os.path.exists(q)); continue
  A,B=json.load(open(p))["out"],json.load(open(q))["out"]; g=defaultdict(lambda:[0,0,0,0,0,0])
  for a,b in zip(A,B):
    assert a[:6]==b[:6]; k=a[0]+"/"+a[1]; g[k][0]+=1; g[k][1]+=a[6] is not None; g[k][2]+=b[6] is not None; g[k][3]+=a!=b
    if a[6] and b[6]: g[k][4]+=a[6]; g[k][5]+=b[6]
    if a!=b: print(n,a,"->",b[6:])
  print("n, doszli main, doszli po, rozne, suma s main, po",{k:[round(x,1) for x in v] for k,v in g.items()})

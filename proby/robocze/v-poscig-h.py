import json
from collections import Counter
for w in('baza','wt'):
  L=[json.loads(l) for l in open(f'v-poscig-{w}-H.txt')]; C=Counter(); n=arr=0
  for r in L:
    C.update(r['what']); n+=len(r['units']); arr+=sum(u['arr']>=0 for u in r['units'])
    print(w,r['r'],r['s'],r['seed'],[(u['arr'],u['still'],u['d']) for u in r['units']],dict(Counter(r['what'])))
  print(w,len(L),'wozow',n,'doj',arr,dict(C))

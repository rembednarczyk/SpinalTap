import json
from collections import defaultdict
S='/tmp/claude-0/s/999399459739/scratchpad/'
R={}
for d in ('base','wt'):
  D=json.load(open(S+'v-pas-dump-%s.json'%d));r=D['routes'];L=defaultdict(list)
  for l in D['links']: L[l['a']['route']].append((l['a']['s'],l['b']['route'],l['b']['s']))
  def then(i):
    t=r[i]['rest'].get('then'); return t if isinstance(t,list) else ([] if t is None else [t])
  out={}
  for i in range(len(r)):
    if r[i]['use']!='cars': continue
    best={i:0};st=[i]
    while st:
      k=st.pop();s=best[k]
      nx=[(b,t) for a,b,t in L[k] if a>=s-1e-6 or r[k]['rest'].get('ring')]+[((t if isinstance(t,int) else t.get('route')),0) for t in then(k)]
      for b,t in nx:
        if b is not None and (b not in best or t<best[b]): best[b]=t;st.append(b)
    out[i]=set(best)
  R[d]=(out,{k:{b for _,b,_ in v} for k,v in L.items()})
a,b=R['base'],R['wt']
print('osiagalne inne:',[(i,sorted(a[0][i]-b[0][i]),sorted(b[0][i]-a[0][i])) for i in a[0] if a[0][i]!=b[0][i]][:20])
print('bezposrednie inne:',[(i,a[1].get(i,set())-b[1].get(i,set()),b[1].get(i,set())-a[1].get(i,set())) for i in set(a[1])|set(b[1]) if a[1].get(i)!=b[1].get(i)])
print('81:',a[1].get(81),b[1].get(81)); print(json.load(open(S+'v-pas-dump-wt.json'))['routes'][81]['rest'])

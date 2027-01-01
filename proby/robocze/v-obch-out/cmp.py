import json,sys,re
O='/tmp/claude-0/s/999399459739/scratchpad/v-obch-out/'
m=sys.argv[1]
def L(w):
  r=json.load(open(O+f'{m}-{w}/v-obch-a.json')); r=r.get('result',r); print(w,r['blows'],r['n'],r['ms']); return {(x['r'],x['N'],x['seed']):x for x in map(json.loads,r['rows'])}
h,b=L('v-obch'),L('v-obch-b')
def s(x): 
  return [(float(t[0]),float(t[1]),float(t[3]),int(t[5]),int(t[7]),float(t[9])) for t in (f.split() for f in x['foes'])]
from collections import defaultdict
agg=defaultdict(lambda:[0]*10)
for k in h:
  key=(h[k].get('wide'),k[1]); a=agg[key]; a[0]+=1
  for j,x in ((1,h[k]),(5,b[k])):
    a[j]+=x['blow']>=0; S=s(x); a[j+1]+=sum(f[3]>0 for f in S); a[j+2]+=sum(f[3] for f in S); a[j+3]+=sum(f[4] for f in S)
print('wide,N | n | head: ciosy, w aucie, kroki w aucie, zawrotki | baza')
for k in sorted(agg,key=str): print(k,agg[k][:9])

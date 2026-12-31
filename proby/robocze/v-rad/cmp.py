import json,glob,os
D='/tmp/claude-0/s/999399459739/scratchpad/v-rad/'
def R(l): return {d['name']:d for f in glob.glob(D+'s?-'+l+'-vrad.jsonl') for d in map(json.loads,open(f))}
a,b=R('przed'),R('po'); n=[x for x in a if x in b and not a[x].get('skip') and x in b]
A=lambda d:[x for x in n if d[x]['arr']<0]
print(len(n),'nie dojeżdża przed',len(A(a)),'po',len(A(b)))
for t,s in [('utracone',set(A(b))-set(A(a))),('zyskane',set(A(a))-set(A(b)))]:
  print(t); [print('  ',x,'road',b[x].get('road'),'wall',b[x].get('wall'),'inBody',b[x].get('inBody'),'d0',b[x].get('d0'),'| przed arr',a[x]['arr'],'push',a[x]['push'],'hits',a[x]['hits'],'| po arr',b[x]['arr'],'push',b[x]['push'],'most',b[x]['most'],b[x]['hits']) for x in sorted(s)]
print('hits>2k',sum(h[0]>2000 for x in n for h in a[x]['hits']),sum(h[0]>2000 for x in n for h in b[x]['hits']),'runs with hits',sum(bool(a[x]['hits']) for x in n),sum(bool(b[x]['hits']) for x in n))
print('push>.3 not inbody',sum(a[x]['push']>.3 and not a[x].get('inBody') for x in n),sum(b[x]['push']>.3 and not b[x].get('inBody') for x in n))
print('oba',[ (x,b[x].get('road'),b[x].get('inBody')) for x in set(A(a))&set(A(b))])

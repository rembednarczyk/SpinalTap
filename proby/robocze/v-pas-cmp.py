import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=json.load(open(S+'v-pas-dump-base.json'));b=json.load(open(S+'v-pas-dump-wt.json'))
ia,ib=a['ids'],b['ids']
print('ids',len(ia),len(ib),'only base',len(set(ia)-set(ib)),'only head',len(set(ib)-set(ia)))
d=[k for k in ia if k in ib and ia[k]!=ib[k]]
print('same id, other thing:',len(d)); 
from collections import Counter
print(Counter(ia[k].split('|')[0] for k in d))
for k in d[:3]: print(k,'\n  ',ia[k][:260],'\n  ',ib[k][:260])
for k in sorted(set(ia)-set(ib))[:5]: print('gone',k,ia[k][:260])
ra,rb=a['routes'],b['routes']
print('routes',len(ra),len(rb), [ (i,x['id'],y['id']) for i,(x,y) in enumerate(zip(ra,rb)) if x['id']!=y['id']])
def near(p,pts):
  best=1e9
  for q,r in zip(pts,pts[1:]):
    dx,dz=r[0]-q[0],r[1]-q[1];L=dx*dx+dz*dz
    t=0 if L==0 else max(0,min(1,((p[0]-q[0])*dx+(p[1]-q[1])*dz)/L))
    best=min(best,math.hypot(q[0]+t*dx-p[0],q[1]+t*dz-p[1]))
  return best
for i,(x,y) in enumerate(zip(ra,rb)):
  if x['points']!=y['points'] or x['rest']!=y['rest']:
    m=max((near(p,x['points']),p) for p in y['points'])
    print(i,x['street'],x['id'],'len %.2f->%.2f'%(x['length'],y['length']),'max shift %.2f at'%m[0],m[1],'rest same',x['rest']==y['rest'], [k for k in x['rest'] if x['rest'][k]!=y['rest'].get(k)])
pa,pb=[tuple(c) for c in a['parked']],[tuple(c) for c in b['parked']]
print('parked',len(pa),len(pb),set(pa)-set(pb),set(pb)-set(pa), 'order same',[p for p in pa if p in set(pb)]==pb)
f=lambda l:(l['a']['route'],l['b']['route'])
la,lb=Counter(map(f,a['links'])),Counter(map(f,b['links']))
print('links',len(a['links']),len(b['links']),la-lb,lb-la)
key=lambda l:json.dumps([l['a'],l['b'],l['arc']])
A=set(map(key,a['links']));B=set(map(key,b['links']))
print('links changed',len(A-B),len(B-A)); print(sorted(Counter(tuple(json.loads(k)[i]['route'] for i in (0,1)) for k in B-A).items()))

import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/v-pdk-'
D={n:json.load(open(S+n+'.json')) for n in('head','prev','main')}
for n,d in D.items(): print(n,'left',d['left'],'reused',d['reused'],'casts',len(d['who'])//3,'n',len(d['out']),'none',sum('none' in x for x in d['out']))
def m(a,b):
    if a is None or b is None: return 0 if a is b else 9e9
    return max(abs(x-y) for x,y in zip(a,b))
def cmp(a,b,f):
    r={}
    for x,y in zip(D[a]['out'],D[b]['out']):
        assert (x['k'],x['id'],x['phase'])==(y['k'],y['id'],y['phase'])
        if not f(x) or 'none' in x: continue
        q=r.setdefault(x['phase'],[0,0,0,0,0]); q[0]=max(q[0],m(x['phone'],y['phone']));q[1]=max(q[1],m(x['bent'],y['bent']));q[2]=max(q[2],max(m(i,j) for i,j in zip(x['arms'],y['arms'])));q[3]+=x['n']!=y['n'];q[4]+=1
    return r
call=lambda x:x['clip']!=1
print('ROZMOWA head-main [telefon, palce, ramiona, liczba, probek]',cmp('head','main',call))
print('kontrola ROZMOWA prev-main',cmp('prev','main',call))
print('PISANIE head-prev',cmp('head','prev',lambda x:not call(x)))
print('kontrola PISANIE head-main',cmp('head','main',lambda x:not call(x)))
# skoki w przejsciach
for n in ('main','head'):
  for typ in (0,1):
    last={};res={}
    for x in D[n]['out']:
        if (x['clip']==1)!=bool(typ) or 'none' in x: continue
        p=last.get(x['id'])
        if p and p['phase']==x['phase'] and x['k']-p['k']==2:
            q=res.setdefault(x['phase'],[0,0,0,0])
            if x['phone'] and p['phone']: q[0]=max(q[0],math.dist(x['phone'][12:15],p['phone'][12:15])*1000)
            q[1]=max(q[1],m(x['bent'],p['bent'])); q[2]=max(q[2],math.dist(x['arms'][2][12:15],p['arms'][2][12:15])*1000)
            if x['phone'] and p['phone']: q[3]=max(q[3],abs(math.dist(x['phone'][12:15],x['arms'][2][12:15])-math.dist(p['phone'][12:15],p['arms'][2][12:15]))*1000)
        last[x['id']]=x
    print(n,'pisze' if typ else 'rozmawia',{k:[round(i,2) for i in v] for k,v in res.items()})
# telefon po zakonczeniu / w puli
for n in('head','main'):
  o=D[n]['out']
  mk={}
  for x in o:
    if x['phase'] in('idle0','out','toSmoke','pool'): mk.setdefault(x['phase'],{}).setdefault(x['k'],set()).add((x.get('n'),x.get('parent') if x['phase']=='pool' else 0))
  print(n,{p:[(k,sorted(map(str,v))) for k,v in d.items()][-2:] for p,d in mk.items()})
  for ph in('hold','pool'):
    for t in(0,1):
      v=[math.dist(x['phone'][12:15],x['arms'][0 if ph=='pool' else 2][12:15])*1000 for x in o if x['phase']==ph and x.get('phone') and (x['clip']==1)==bool(t)]
      print(n,ph,'pisze' if t else 'rozm',len(v),round(min(v),1),round(max(v),1))

import json
R='/tmp/claude-0/s/999399459739/scratchpad/reka/'
a=json.load(open(R+'przed.json'));b=json.load(open(R+'po2.json'))
S=[('prone','lezenie',60,80),('prone','upadek',5,60),('prone','wstawanie',80,172),('twice','2.powalenie, 0,8 s',99,123),('twice','2.powalenie dalej',123,229),('back','na plecach',45,200),('again','znowu',30,180)]
for w,n,x,y in S:
  lo=[(min(r['low'][h] for r in d[k][x:y]),k,h) for d in(b,) for k in d if k.endswith(' '+w) for h in(0,1)]
  la=min((min(r['low'][h] for r in a[k][x:y]),k,h) for k in a if k.endswith(' '+w) for h in(0,1))
  st=lambda q,h:[sum((p-o)**2 for p,o in zip(q[i]['w'][h],q[i-1]['w'][h]))**.5 for i in range(max(1,x),y)]
  ex=max((max(p-o for p,o in zip(st(b[k],h),st(a[k],h))),k,h) for k in b if k.endswith(' '+w) for h in(0,1))
  dd=max((max(p['d'][i]-o['d'][i] for p,o in zip(b[k][x:y],a[k][x:y]) if p['d']),k,i) for k in b if k.endswith(' '+w) for i in range(4))
  print(n,'przed',la,'po min',min(lo),'po najwyzsza dlon',max(lo)[:2],'| nadmiar/klatke',ex,'| glebiej w ubraniu',dd)
for w in('knocked','dead2'):
  print(w,'rozne postacie:',[k for k in b if k.endswith(' '+w) and [r['j'] for r in a[k][0 if w=='knocked' else 105:]]!=[r['j'] for r in b[k][0 if w=='knocked' else 105:]]][:5], 'prone ruszone', sum(1 for k in b if k.endswith(' prone') and a[k][70]['j']!=b[k][70]['j']))

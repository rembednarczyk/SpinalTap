import json,math
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/v-reka-off.json')); D=math.dist
for k in d:
  if not k.startswith('on') or 'look' in k: continue
  r=d[k]['rows']; z=d['off'+k[2:]]['rows']; t=k[3:]
  out=[]
  for s in range(4):
    q=[i for i,x in enumerate(r) if x['seg']==s and i]
    if not q: continue
    lo=[[round(min(x[i]['low'][h] for i in q)*100,1) for h in(0,1)] for x in(z,r)]
    if lo[0]==lo[1] and s<2: continue
    ex=max(round((D(r[i]['w'][h],r[i-1]['w'][h])-D(z[i]['w'][h],z[i-1]['w'][h]))*100,1) for i in q for h in(0,1))
    dp=[round(max([r[i]['d'][p]-z[i]['d'][p] for i in q if r[i]['d']] or [0])*1000) for p in range(4)]
    out.append(f"s{s} przed{lo[0]} po{lo[1]} nad{ex} ubr mm{dp}")
  same=[i for i in range(len(r)) if r[i]['j']!=z[i]['j']]
  print(t,'|',' ; '.join(out),'| rozne klatki',len(same),same[:1],same[-1:])
print('PRZECHODNIE lezenie s0/s2 koniec, min calosc')
for k in d:
  if 'look' not in k: continue
  r=d[k]['rows']; f=d[k]['f']
  e=[x for x in r if x['seg']==0][-1]['low']
  mn=[round(min(x['low'][h] for x in r)*100,1) for h in(0,1)]
  print(k[3:-8],{a:round(b,3) for a,b in (f or {}).items()},[round(x*100,1) for x in e],mn, 'krok',round(max(D(r[i]['w'][h],r[i-1]['w'][h]) for i in range(1,len(r)) for h in(0,1))*100,1))

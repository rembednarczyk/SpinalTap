import json,sys
def go(f):
  R=[json.loads(l) for l in open(f)]
  U=[u for r in R for u in r['units']];H=[(r,h) for r in R for h in r['hits']]
  o={'sceny':len(R),'none':sum(1 for r in R if r.get('none')),'jazdy':len(U),'doj':sum(u['arr']>=0 for u in U),'st60':sum(u['longest']>60 for u in U),'poza':round(sum(u['off'] for u in U),1)}
  for st in('respond','inne'):
    h=[x for x in H if (x[1]['stage']=='respond')==(st=='respond')]
    tr=[x for _,x in h if isinstance(x['who'],dict)];w=[x for _,x in h if x['who']=='wall'];ot=[x for _,x in h if x['who'] in('unit','car','?')]
    o[st]={'ruch':len(tr),'stoj':len([x for x in tr if x['who']['v']<.5]),'mx':max([x['kJ'] for x in tr] or [0]),'sc':len(w),'scmx':max([x['kJ'] for x in w] or [0]),'inne':[(x['who'],x['kJ'],x['S']) for x in ot]}
  print(f.split('/')[-1],o)
  if '-v' in sys.argv:
    for r,h in H: print('  ',r['route'],r['s'],r['seed'],r['dens'],{k:h.get(k) for k in('t','stage','S','v','lat','aside','kJ','who','fwd','right','turn')})
    for r in R:
      for u in r['units']:
        if u['longest']>60 or u['off']>1 or u['arr']<0: print('  U',r['route'],r['s'],r['seed'],r['dens'],{k:u.get(k) for k in('arr','longest','off','len')},(u['where'] or {}).get('S'),(u['where'] or {}).get('near') if u['longest']>60 else '',u['offs'][:2])
for f in sys.argv[1:]:
  if f!='-v': go(f)

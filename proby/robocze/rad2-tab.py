import json,sys,statistics as st
N={90:'Grafa',106:'Prusa',70:'Biern',25:'3Maja',57:'Tysiacl',26:'3Maja26'}
def load(f): return [json.loads(l) for l in open(f)]
det='-v' in sys.argv
for f in [a for a in sys.argv[1:] if a!='-v']:
  R=load(f); print('##',f,len(R)); tot={}
  for route in list(dict.fromkeys(r['route'] for r in R)):
   for d in('low','high'):
    q=[r for r in R if r['route']==route and r['dens']==d]
    if not q: continue
    U=[u for r in q for u in r['units']]; H=[h for r in q for h in r['hits']]
    arr=[u['arr'] for u in U if u['arr']>=0]
    resp=[h for h in H if h['stage']=='respond']
    c=lambda p:[h for h in resp if p(h)]
    tr=c(lambda h:isinstance(h['who'],dict)); stn=[h for h in tr if h['who']['v']<0.5]
    w=c(lambda h:h['who']=='wall'); o=c(lambda h:h['who'] in('unit','car'))
    pk=[h for h in H if h['stage']!='respond']
    v=dict(jazdy=len(U),doj=len(arr),med=round(st.median(arr),1) if arr else 0,suma=round(sum(arr)),st60=sum(u['longest']>60 for u in U),st20=sum(u['longest']>20 for u in U),ruch=len(tr),stoj=len(stn),mx=max([h['kJ'] for h in tr] or [0]),mur=len(w),murkJ=max([h['kJ'] for h in w] or [0]),jedn=len(o),zapark=len(pk),zapkJ=max([h['kJ'] for h in pk] or [0]),poza=round(sum(u['off'] for u in U),1))
    print(f"{N.get(route,route):8}{d:5}",v)
    for k in v: tot.setdefault(k,[]).append(v[k])
  A=[u['arr'] for r in R for u in r['units'] if u['arr']>=0]
  print('RAZEM', {k:(max(x) if 'kJ' in k or k=='mx' else round(sum(x),1)) for k,x in tot.items() if k!='med'},'med',st.median(A) if A else None)
  if det:
   for r in R:
    for h in r['hits']: print(N.get(r['route']),r['s'],r['seed'],r['dens'],r.get('next',''),{k:h.get(k) for k in('t','stage','S','togo','v','lat','aside','kJ','n','who','fwd','right','turn')})
    for u in r['units']:
      if u['longest']>20 or u['off']>0.3 or u['arr']<0: print('  U',N.get(r['route']),r['s'],r['seed'],r['dens'],r.get('next',''),{k:u.get(k) for k in('u','len','arr','longest','off','body')}, u['where'] if u['longest']>20 else '', u['offs'][:4])

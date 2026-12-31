import json,sys
for f in sys.argv[1:]:
  for l in open(f):
    r=json.loads(l)
    if isinstance(r,dict) and 'name' in r:
      print(f[:-6],r['name'],'arr',r['arr'],'call',r.get('call'),'dojscie',r.get('minD'),r.get('there'),'st',[tuple(x[:2])+(x[4],x[5]) for x in r.get('st',[])[1:]],'powrot',r.get('back'),'jam',r.get('jam'),'most',r['most'],'fin',r.get('fin'),'gone',r.get('gone'),'hits',[(h[0],h[3]) for h in r['hits']])

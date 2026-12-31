import json,sys,glob
A='/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie/r2/'
for f in sorted(glob.glob(A+sys.argv[1]+'-l*.jsonl')):
  for l in open(f):
    r=json.loads(l)
    if not isinstance(r,dict): continue
    print(r['name'],'| dojazd',r['arr'],'most',r['most'],'call',r.get('call'),'| there',r.get('there'),'minD',r.get('minD'),'|',' '.join(f"{x[0][:3]}{x[1]:.0f}:{x[5]}" for x in r.get('st',[])[1:]),'| back',r.get('back'),'jam',r.get('jam'),'push',r['push'],'end',r.get('end'),'fin',r.get('fin'),'hits',[(h[0],h[3]) for h in r['hits']])

import json,sys
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/schody3/po2/po2.json'))
j=d['joints']
print(sum(x['n'] for x in j),sum(x['off'] for x in j),len(j))
for x in sorted(j,key=lambda x:-x['off'])[:16]: print(x)
b=d['biegi']; print('under',sum(x['u']*x['n'] for x in b)/sum(x['n'] for x in b), 'flights',sum(x['flight'] for x in b))
for x in b:
  if x['u']>0: print((x['c'],x['x'],x['z'],x['l'],x['w'],x['u'],x['u5'],x['deep'],x['flight'],x['osm']))
print('over>.5',[(x['x'],x['z'],x['over'],x['flight']) for x in b if x['over']>0.5])
print("obce",len(d["obce"]),d["obce"][:8])

P=d['progi']; print('konce*3',len(P),'bands',d['bandN'],'n>.08',sum(p['n']>.08 for p in P),'o>.08',sum(p['o']>.08 for p in P))
for p in sorted(P,key=lambda p:-p['n']+p['o'])[:22]: print(p)
print('stopien-grunt >.13',sum(abs(p['t'] or 0)>.13 for p in P)); 

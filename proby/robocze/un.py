import json,sys,collections
d=json.load(open(sys.argv[1]))
g=collections.defaultdict(list)
for r in d: g[(r['who'],r['what'][:4])].append(r)
for k,v in g.items():
  m=lambda f:max(v,key=lambda r:r[f])
  h=m('hover'); j=m('jump')
  print(k,'hover %.1f @%s/%s/%s %.3f'%(h['hover'],h['way'],h['speed'],h['fps'],h['at']),'>2: %d/%d'%(sum(r['hover']>2 for r in v),len(v)),'deep %.2f'%min(r['deep'] for r in v),'jump %.1f @%s/%s %.3f'%(j['jump'],j['way'],j['fps'],j['jat']),'hip %.1f knee %.1f bob %.1f'%(m('hip')['hip'],m('knee')['knee'],m('bob')['bob']))
if len(sys.argv)>2:
  for who in ('seki','guard'):
    for w in ('walk','start'):
      print(who,w,{way:round(max(r['hover'] for r in d if r['who']==who and r['what']==w and r['way']==way),1) for way in range(0,360,45)})

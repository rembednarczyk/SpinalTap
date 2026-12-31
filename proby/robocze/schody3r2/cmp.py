import json,sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/schody3r2/'
a,b=[json.load(open(S+x+'/chod.json'))['wyn'] for x in sys.argv[1:3]]
A={(x['m'],x['v'],x['dir']):x for x in a}
for m in('zygzak','chopina','734','734s'):
  for dr in(1,-1):
    f=lambda w:[x for x in w if x['m']==m and x['dir']==dr]
    print(m,dr,sum(x['ok'] for x in f(a)),'->',sum(x['ok'] for x in f(b)),[(x['v'],x['kon']) for x in f(b) if not x['ok']])
r=lambda w:[x for x in w if x['m'][0]=='w']
print('reszta torow',len(r(b)),'niedojsc',sum(not x['ok'] for x in r(a)),'->',sum(not x['ok'] for x in r(b)))
for x in r(b):
  y=A.get((x['m'],x['v'],x['dir']))
  if y and y['ok']!=x['ok']: print('GORZEJ' if y['ok'] else 'lepiej',x['m'],x['v'],x['dir'],x['kon'] if y['ok'] else y['kon'])

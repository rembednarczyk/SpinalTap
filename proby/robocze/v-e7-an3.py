import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
h=json.load(open(S+'v-e7-head-flip.json'));m=json.load(open(S+'v-e7-main-flip.json'))
r={}
for a,b in zip(h,m):
    f=lambda p:max((max(x[4],x[5]),i) for i,x in enumerate(p['path']))
    r.setdefault((a['cast'],str(a['a']),str(a['b'])),[]).append('%.3f@%.0fms/%.3f'%(f(a)[0],f(a)[1]*a['dt']*1000,f(b)[0]))
for k,v in r.items(): print(*k,' | '.join(v))

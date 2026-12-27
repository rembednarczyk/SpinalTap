import json
S='/tmp/claude-0/s/999399459739/scratchpad/v3-rad-'
r={v:{(d['route'],d['dens'],d['seed']):d for d in map(json.loads,open(S+f'park-{v}.out'))} for v in ('base','head')}
for rt in (106,70):
  for dn in ('high','low'):
    ks=[k for k in r['head'] if k[0]==rt and k[1]==dn]
    for v in ('base','head'):
      w=[r[v][k] for k in ks if k in r[v]]; a=[d['t'] for d in w if d['arrived']]
      print(rt,dn,v,len(w),'doj',len(a),'sr',round(sum(a)/max(1,len(a)),1),'sr150',round(sum(d['t'] for d in w)/max(1,len(w)),1),'>60',sum(d['stood']>60 for d in w),'max',max([d['stood'] for d in w]or[0]),'hitruns',sum(d['hits']>0 for d in w),'kJ',round(sum(d['J'] for d in w)/1000,1),'leftStand>5',[d['leftStand'] for d in w if d['leftStand']>5],'where>60',[d['where'] for d in w if d['stood']>60],'body',sum(d['bodyless']>0 for d in w),'mid',max([d['mid'] for d in w] or [0]))

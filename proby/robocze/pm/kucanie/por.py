import json,sys
K='/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/'
Q=[(n,json.load(open(K+n+'.json'))) for n in sys.argv[2:]]
for k in Q[-1][1]:
  if any(x in k for x in sys.argv[1].split(',')):
    for n,q in Q:
      if k in q: print(n.ljust(7),k.ljust(22),'slizg',q[k]['slide'],q[k]['deep'],*[f"{j.replace('LowerLeg','Kn')} {v['far']}@{v['t']}" for j,v in q[k]['most'].items() if 'Toe' not in j],q[k]['ms'])

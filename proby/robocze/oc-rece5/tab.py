import json,sys
W='/tmp/claude-0/s/999399459739/scratchpad/oc-rece5/'
def L(k):
    d={}
    try:
        for l in open(W+f'm-{k}.jsonl'):
            r=json.loads(l); d[r['who'],r['speed'],r['hurt'],r['r']]=r
    except FileNotFoundError: pass
    return d
a,b=L('po'),L('przed')
who=sys.argv[1].split(',')
for w in who:
  for s in (2.45,2.65,2.97,3.5):
    for h in (0,.3,.5,.8,1):
      o=f'{w[:5]:5} {s:4} {h:3} '
      for r in 'LP':
        x=a.get((w,s,h,r)); y=b.get((w,s,h,r))
        if not x: continue
        f=lambda k:f"{x[k]:.0f}"+(f"({y[k]:.0f})" if y else '')
        o+=f"| {r} tył {f('tyl')} [{x['tmin']:.0f}..{f('tmax')}] odst {f('odst')} dł {f('dlon')}/{x['kl5']} prz {f('przed')} skok {f('skok')} sz {f('szarp')} "
      print(o)

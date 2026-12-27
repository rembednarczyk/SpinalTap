import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
b={}
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
for f in ['rad2-n-base.out','rad2-p-base.out','rad2-n2-base.out','rad2-q-base.out']:
  for l in open(S+f):
    r=json.loads(l); b[K(r)]=r
cols=[b]+[{K(json.loads(l)):json.loads(l) for l in open(S+f)} for f in sys.argv[1:]]
def f(r):
  if not r: return '-'
  t=','.join(str(u['arr']) for u in r['units']); w=[h['kJ'] for h in r['hits'] if h['who']=='wall' and h['stage']=='respond']; c=[h['kJ'] for h in r['hits'] if isinstance(h['who'],dict) and h['stage']=='respond']; off=round(sum(u['off'] for u in r['units']),1)
  return f"{t} mur{w} ruch{c} poza{off}"
for k in cols[-1]: print(k,' || '.join(f(c.get(k)) for c in cols))

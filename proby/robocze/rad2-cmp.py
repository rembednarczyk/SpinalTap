import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
b={}
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
for f in ['rad2-n-base.out','rad2-p-base.out','rad2-n2-base.out','rad2-q-base.out']:
  for l in open(S+f):
    r=json.loads(l); b[K(r)]=r
def sm(r): return [(u['arr'],u['longest'],u['off']) for u in r['units']],[(h['S'],h['kJ'],h['lat'],'w' if h['who']=='wall' else h['who'] if isinstance(h['who'],str) else 't%.1f'%h['who']['v']) for h in r['hits']]
for f in sys.argv[1:]:
 for l in open(S+f):
  r=json.loads(l); k=K(r); print(k,'\n  przed',sm(b[k]) if k in b else '-','\n  po   ',sm(r))

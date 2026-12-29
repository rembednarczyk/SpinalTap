import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
h=json.load(open(S+'v2-p3a3w-probe.json')); b=json.load(open(S+'v2-p3a3w-base-probe.json'))
print('off meshes same', all(h['out'][k]==b['out'][k] for k in b['out']), len(b['out']), list(h['out'].items())[:2])
sh,sb=h['shader'],b['shader']
d=[k for k in sb if sh[k]!=sb[k]]
print('shader variants',len(sb),'differ',len(d),'differ without WORN',[k for k in d if 'WORN' not in k.replace('WORN_LITE','').split('+')][:5])
print('stat',h['stat'],b['stat'])
H,B=h['houses'],b['houses']; print(len(H),len(B))
from collections import Counter
c=Counter()
for x,y in zip(H,B):
  assert (x['x'],x['z'])==(y['x'],y['z'])
  for k in('near','phone','far'):
    same=x[k]['hash']==y[k]['hash']; pl=x[k]['plain']==y[k]['plain']
    kind='front' if x['front'] else 'kept' if x['kept'] or x['use']=='church' else 'plain'
    c[(k,kind,'same' if same else 'marked', 'plainsame' if pl else 'PLAINDIFF', 'multi' if len(x[k]['alphas'])>1 else '')]+=1
  if x['near']['alphas'] and x['far']['alphas'] and x['near']['alphas']!=x['far']['alphas']: c['near/far alpha differ']+=1
  if bool(x['near']['alphas'])!=bool(x['far']['alphas']): c['near/far present differ']+=1
for k,v in c.items(): print(k,v)

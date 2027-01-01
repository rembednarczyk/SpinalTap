import json,sys,collections
O='/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/'
def L(f): 
  return {(o['r'],o['seed'],o['s'],o['side'],round(o['f'],1),o['l']):o for o in map(json.loads,open(O+f))}
a,b=L(sys.argv[1]),L(sys.argv[2])
ks=[k for k in b if k in a]
for n,d in (('przed',a),('po',b)):
  v=[d[k] for k in ks]; print(n,len(v),'bez pomiaru',sum('stal' not in o for o in v),'>20s',sum(o.get('stal',0)>20 for o in v),'>10s',sum(o.get('stal',0)>10 for o in v),'dotkniec',sum(o.get('hits',0)>0 for o in v),'zniknelo',sum(o.get('gone',False) for o in v),'bez dojazdu 40s',sum(o.get('czas',0)>=39.9 for o in v))
print('nowe>20:',sum(b[k].get('stal',0)>20>=a[k].get('stal',0) for k in ks))
for k in ks:
  if b[k].get('stal',0)>20 or b[k].get('hits') or b[k].get('czas',0)>=39.9: print(k[0][:12],k[1:],'przed',a[k].get('stal'),'po',b[k].get('stal'),'s1',b[k].get('s1'),'on',b[k].get('on'),b[k].get('held'),b[k].get('touched'),b[k].get('xz'))

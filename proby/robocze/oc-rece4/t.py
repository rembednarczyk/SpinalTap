import json,sys
def l(f):
    try: return {(r['who'],r['name']):r for r in map(json.loads,open(f))}
    except: return {}
vs=sys.argv[1].split(','); D=[l(f'pom-{v}.jsonl') for v in vs]
K=['dlon','przed','sr','maxodst','kat','katmax','skok','szarp']
print('%-24s'%'',*['%-22s'%k for k in K])
f=lambda v:'/'.join(map(str,v))
for k in D[0]:
    if len(sys.argv)>2 and not any(w in ' '.join(k) for w in sys.argv[2].split(',')): continue
    print('%-24s'%' '.join(k),*['%-22s'%'|'.join(f(d[k][q]) if k in d else '-' for d in D) for q in K], D[0][k]['przod'], D[0][k]['into'])

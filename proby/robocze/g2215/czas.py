
import json,collections,sys
d=json.load(open(sys.argv[1])); ev=d['traceEvents'] if isinstance(d,dict) else d
names={(e['pid'],e['tid']):e['args']['name'] for e in ev if e.get('name')=='thread_name'}
pn={e['pid']:e['args']['name'] for e in ev if e.get('name')=='process_name'}
c=collections.defaultdict(lambda:[0,0.0])
for e in ev:
    if e.get('ph')=='X':
        k=(pn.get(e['pid']),names.get((e['pid'],e['tid'])),e['name']); c[k][0]+=1; c[k][1]+=e.get('tdur',e.get('dur',0))/1000
for p in [('Browser','CrBrowserMain'),('Renderer','Compositor')]:
    print(p); 
    for k,v in sorted(((k,v) for k,v in c.items() if k[:2]==p),key=lambda x:-x[1][1])[:16]: print('   ',k[2][:110],v[0],round(v[1]))

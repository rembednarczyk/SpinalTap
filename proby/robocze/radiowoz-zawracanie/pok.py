import sys,json
rows=[json.loads(l) for f in sys.argv[2:] for l in open(f)]
rows=[r for r in rows if isinstance(r,dict)]
print(len(rows),'doj',sum(r['arr']>=0 for r in rows),'postoj>20',sum(r.get('most',0)>20 for r in rows),'pch>.3',sum(r.get('push',0)>.3 for r in rows))
for r in rows:
    if r.get('most',0)>float(sys.argv[1]) or r['hits']: print(r['name'],r['arr'],'most',r['most'],'p',r['push'],[(h[0],h[2],h[4],h[5]) for h in r['hits']][:4],r.get('end'),r.get('front'))

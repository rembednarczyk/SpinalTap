import sys,json
for f in sys.argv[1:]:
  for l in open(f):
    if l[0]=='{':
      d=json.loads(l); print(d['name'],'arr',d['arr'],'most',d['most'],'push',d['push'],'inBody',d.get('inBody'),'rev',d['rev'],[(h[0],h[2],h[4],h[5],h[6],h[7]) for h in d['hits']])

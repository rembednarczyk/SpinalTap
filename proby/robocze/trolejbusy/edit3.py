p='packages/sim/src/content/traffic-junctions.ts'
s=open(p).read()
a='''  const joinable = (r: TrafficRoute, p: Heading & { x: number; z: number }) => r.use !== "deliveries" && deepInMap(p.x, p.z);
'''
assert s.count(a)==1
s=s.replace(a,'''  // A trolleybus line by the map's edge too: Rondo Dmowskiego's goes on into Lwowska 4 m from it, and held on its end there it stood on the roundabout (G-1638).
  const joinable = (r: TrafficRoute, p: Heading & { x: number; z: number }) => r.use === "trolley" || (r.use !== "deliveries" && deepInMap(p.x, p.z));
''')
open(p,'w').write(s)
p='/tmp/claude-0/s/999399459739/scratchpad/trolejbusy/cmp.py'
open(p,'w').write('''import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
print(len(a),len(b), 'kolejnosc zmieniona' if [r['id'] for r in a]!=[r['id'] for r in b] else 'te same id')
for i,(x,y) in enumerate(zip(a,b)):
    if x!=y: print(i,x['use'],y['id'][:230],'L',x['length'],y['length'],'v',x['vehicles'],y['vehicles'],'sp',x['speed'],y['speed'],'then',x.get('then'),y.get('then'),'stops',x['stops'],y['stops'],'turns',y.get('turns'), 'end',y['points'][-1])
''')

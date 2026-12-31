import json,glob,math,sys,subprocess,os,collections
from shapely.geometry import Polygon,Point,LineString,MultiPolygon
from shapely.ops import unary_union,polygonize
from shapely.strtree import STRtree
W,ref=sys.argv[1],sys.argv[2]
os.chdir(W)
def show(p): return json.loads(subprocess.check_output(['git','show',f'{ref}:{p}']))
fs=subprocess.check_output(['git','ls-tree','--name-only',ref,'packages/app/public/map/'],text=True).split()
T=[t for t in open('packages/core/src/world/decals.ts').read().split('GRAFFITI_TABLE: readonly')[1].split('\n];')[0].split('\n') if 'name:' in t]
import re
T=[(re.search('name: "([^"]+)"',t)[1],re.search('kind: "([^"]+)"',t)[1],float(re.search('aspect: ([\d.]+)',t)[1])) for t in T]
B=[];BAR=[];G=[];D={}
for f in fs:
  if f.endswith('.chunks.json'):
    for c in show(f)['chunks']:
      D[c['id']]=c['district']
      for b in c['buildings']:
        o=b['outline'];b['poly']=Polygon([(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)]).buffer(0);b['top']=b['y']+b['plinth']+b['height'];B.append(b)
      for a in c.get('barriers') or []: BAR.append(a)
  if f.endswith('.props.json'):
    for c,p in show(f)['props'].items():
      g=p.get('graffiti',[])
      for i in range(0,len(g),5):
        x,y,z,yaw,v=g[i:i+5];n,k,a=T[v&63];G.append(dict(c=c,x=x,y=y,z=z,yaw=yaw,v=v,n=n,k=k,w=((v>>6)&127)/10,lift=((v>>15)&511)/10,h=((v>>6)&127)/10/a,band=v>>24&1))
print(ref,'malunki',len(G),collections.Counter(D[g['c']] for g in G))
# rzut lokalny: z kodu
src=open('tools/osm-import/src/project.ts').read()
out=subprocess.check_output(['node','-e','''
const m=await import("./tools/osm-import/src/project.ts");const A=m.geoToWorld(51.25,22.56),B=m.geoToWorld(51.26,22.56),C=m.geoToWorld(51.25,22.57);console.log(JSON.stringify([A,B,C]))''','--input-type=module'],text=True)
A,Bq,C=json.loads(out)
def w(lat,lon): return (A['x']+(lat-51.25)/.01*(Bq['x']-A['x'])+(lon-22.56)/.01*(C['x']-A['x']), A['z']+(lat-51.25)/.01*(Bq['z']-A['z'])+(lon-22.56)/.01*(C['z']-A['z']))
N={};Wy={};R={}
for f in glob.glob('data/osm/*.json'):
  o=json.load(open(f))
  for n in o['nodes']: N[n[0]]=n
  for x in o['ways']:
    x=x if isinstance(x,dict) else dict(id=x[0],nodes=x[1],tags=x[2] if len(x)>2 else {})
    Wy[x['id']]=x
  for x in o['relations']:
    x=x if isinstance(x,dict) else dict(id=x[0],members=x[1],tags=x[2] if len(x)>2 else {})
    R[x['id']]=x
def poly(ns):
  p=[w(N[n][1],N[n][2]) for n in ns if n in N]
  return Polygon(p).buffer(0) if len(p)>3 else None
def tagged(t):
  r=[]
  for x in Wy.values():
    if t(x.get('tags') or {}):
      p=poly(x['nodes']); 
      if p and not p.is_empty: r.append((f"w{x['id']}",x['tags'],p))
  for x in R.values():
    if t(x.get('tags') or {}):
      ls=[]
      for m in x['members']:
        i=m.get('ref',m.get('id')) if isinstance(m,dict) else m[1]
        if i in Wy: 
          q=[w(N[n][1],N[n][2]) for n in Wy[i]['nodes'] if n in N]
          if len(q)>1: ls.append(LineString(q))
      ps=list(polygonize(unary_union(ls))) if ls else []
      if ps: r.append((f"r{x['id']}",x['tags'],unary_union(ps)))
  return r
rel=tagged(lambda t:t.get('landuse')=='religious' or t.get('amenity')=='monastery' or t.get('landuse')=='cemetery' or t.get('amenity')=='grave_yard')
wor=tagged(lambda t:t.get('amenity')=='place_of_worship' or t.get('building') in('church','chapel','synagogue','cathedral','monastery','convent') or 'religion' in t)
her=tagged(lambda t:('historic' in t or 'heritage' in t or 'heritage:operator' in t) and ('building' in t or 'historic' in t))
print('tereny',len(rel),'kult',len(wor),'historic',len(her))
reg=json.load(open('data/nid/register.json'))
ids=set(re.findall(r'"([wr]\d+)"',json.dumps(reg)))|{'w'+m for m in re.findall(r'"way/(\d+)"',json.dumps(reg))}
tree=STRtree([b['poly'] for b in B])
relU=unary_union([p for *_,p in rel])
cnt=collections.Counter();bad=[]
for g in G:
  n=(math.sin(g['yaw']),math.cos(g['yaw'])); t=(n[1],-n[0]); p=Point(g['x'],g['z'])
  at=lambda u,o:Point(g['x']+t[0]*u+n[0]*o,g['z']+t[1]*u+n[1]*o)
  c=[B[i] for i in tree.query(p.buffer(1.5))]
  if not c: bad.append(('bez domu',g)); continue
  inn=at(0,-.3); h=min(c,key=lambda b:(b['poly'].distance(inn),b['poly'].distance(p))); g['house']=h['id']
  lab=f"{g['n']} ({g['x']}; {g['z']}) dom {h['id']}"
  if h.get('listed') or h['id'] in ids or h['use'] in('historic','church','religious'): bad.append(('zabytek',lab,h['use']))
  for nm,L in(('kult',wor),('historic',her)):
    for i,tt,q in L:
      if q.distance(inn)<.05 and q.area<20000: bad.append((nm,lab,i,str({k:v for k,v in tt.items() if k in('historic','heritage','building','amenity','name','landuse')})))
  s=h['poly'].intersection(relU).area/h['poly'].area
  if s>.4: bad.append(('teren>40%',lab,round(s,2)))
  elif relU.contains(p) or relU.contains(at(0,.5)): bad.append(('stoi na terenie, dom <40%',lab,round(s,2)))
  us=[(i/60-.5)*g['w'] for i in range(61)]
  bot,top=g['y']+g['lift'],g['y']+g['lift']+g['h']
  nb=[b for b in (B[i] for i in tree.query(p.buffer(g['w']))) if b is not h and b['top']>bot]
  for o in(.03,.09,.2):
    k=sum(any(b['poly'].contains(at(u,o)) for b in nb) for u in us)
    if k: bad.append(('w sąsiedzie',o,lab,k/61,[b['id'] for b in nb if any(b['poly'].contains(at(u,o)) for u in us)],[round(b['top']-bot,2) for b in nb if any(b['poly'].contains(at(u,o)) for u in us)]));break
  k=sum(h['poly'].contains(at(u,.05)) for u in us)
  if k: bad.append(('w bryle własnego domu',lab,round(k/61,2)))
  for a in BAR:
    if a['kind'] not in('wall','retaining-wall','city-wall') or a['height']<=g['lift']: continue
    l=a['line'];ls=LineString([(l[i],l[i+1]) for i in range(0,len(l),2)])
    if ls.distance(p)>12: continue
    r={'wall':.15,'retaining-wall':.2,'city-wall':.5}[a['kind']]
    for reach in(.3,.6,1.0,1.5):
      k=sum(any(ls.distance(at(u,o))<r for o in [.02+j*.04 for j in range(int(reach/.04)+1)]) for u in us)
      if k: bad.append((f'za murem do {reach} m',lab,a['id'],a['kind'],a['height'],g['lift'],round(k/61,2)));break
for b in bad: cnt[b[0]]+=1
print(cnt)
for b in bad: print(b)
json.dump(G,open(sys.argv[3],'w'))

import sys,time,urllib.request;sys.path.insert(0,sys.argv[1])
from topo_osm import *
ns=set()
for l in open(sys.argv[1]+'/topo-a.txt'):
    m=re.match(r'   wezel \([\d.]+, (\d+),',l)
    if m: ns.add(int(m.group(1)))
ns|={1879503467,481931222,1838994928,1852665336,1886470670,4087364975,481924603,13928027191,5088477138,1642069076}
out=json.load(open(sys.argv[1]+'/rel.json')) if glob.glob(sys.argv[1]+'/rel.json') else {}
for n in sorted(ns):
    if str(n) in out: continue
    try:
        q=urllib.request.Request(f'https://api.openstreetmap.org/api/0.6/node/{n}/relations.json',headers={'User-Agent':'SekiSenshi-topo/1.0'})
        out[str(n)]=[e for e in json.load(urllib.request.urlopen(q,timeout=30))['elements'] if 'restriction' in e.get('tags',{}).get('type','')]
    except Exception as e: print(n,e); 
    if '429' in str(out.get('x','')): break
    time.sleep(.4)
json.dump(out,open(sys.argv[1]+'/rel.json','w'))
for n,es in out.items():
    for e in es:
        nm=lambda k:f"{k} {ways[k][1].get('name')}" if k in ways else str(k)
        print(n,tuple(round(c) for c in nodes[int(n)]),e['id'],e['tags'].get('restriction') or e['tags'],e['tags'].get('except',''),[(m['role'],nm(m['ref'])) for m in e['members'] if m['type']=='way'])
print(len(out),'wezlow',len(ns))

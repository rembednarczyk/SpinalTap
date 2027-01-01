import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
import runpy
b=runpy.run_path(sys.argv[1]+'/topo-b.py',run_name='x');cum,at=b['cum'],b['at']
def inp(p,q):
    c=False
    for (x1,y1),(x2,y2) in zip(q,q[1:]+q[:1]):
        if (y1>p[1])!=(y2>p[1]) and p[0]<(x2-x1)*(p[1]-y1)/(y2-y1)+x1: c=not c
    return c
G=[]
for f in glob.glob(ROOT+'packages/app/public/map/*.map.json'):
    for c in json.load(open(f))['chunks']:
        for g in c['ground']:
            if g['surface'] in('road','crossing'):
                o=g['outline'];G.append(list(zip(o[::2],o[1::2])))
def rd(x,z): return any(inp((x,z),q) for q in G)
n=0
for r in routes:
    if r['use']!='cars' or not r.get('then') or not r['then']['s']: continue
    n+=1
    l=line(r['id']);c=cum(l);a=sorted({tuple(q) for pc in pts[r['id']] for q in pc.get('arcs',[])})[-1]
    best=(9,)
    for k in range(int((a[1]-a[0])*4)+1):
        p,h=at(l,c,a[0]+k/4)
        for s in(-1,1):
            d=0
            while d<1.2 and rd(p[0]-h[1]*d*s,p[1]+h[0]*d*s): d+=.05
            best=min(best,(round(d,2),round(p[0],1),round(p[1],1),s))
    if best[0]<1.0: print(n,r['street'],[round(v) for v in l[-1]],'odleglosc osi od krawedzi',best)

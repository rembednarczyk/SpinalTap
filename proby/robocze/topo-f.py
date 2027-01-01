import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
def inp(p,q):
    c=False
    for (x1,y1),(x2,y2) in zip(q,q[1:]+q[:1]):
        if (y1>p[1])!=(y2>p[1]) and p[0]<(x2-x1)*(p[1]-y1)/(y2-y1)+x1: c=not c
    return c
G=[]
for f in glob.glob(ROOT+'packages/app/public/map/*.map.json'):
    for c in json.load(open(f))['chunks']:
        for g in c['ground']:
            o=g['outline'];G.append((g['surface'],list(zip(o[::2],o[1::2]))))
pr={'road':'#','crossing':'=','sidewalk':'s','square':'q','grass':'g','cobble':'c'}
for cx,cz,nm in((878,634,'Księdza'),(338,-185,'Dolna'),(39,115,'Niecała'),(-361,67,'3 Maja')):
    L=[line(r['id']) for r in routes if r['street']==nm or r['street'].startswith(nm) or r['id'].startswith(nm) if r.get('then')]
    T=[line(routes[r['then']['route']]['id']) for r in routes if r['id'].startswith(nm) and r.get('then')]
    print(nm,cx,cz)
    for j in range(16,-17,-1):
        z=cz+j*.5;s=''
        for i in range(-24,25):
            x=cx+i*.5
            su=[a for a,q in G if inp((x,z),q)]
            ch='#' if 'road' in su else '=' if 'crossing' in su else pr.get(su[0],'?') if su else '.'
            if any(segd((x,z),a,b)<.26 for l in L for a,b in zip(l,l[1:]) if abs(a[0]-x)<300): ch='*'
            s+=ch
        print(f'{z:7.1f} {s}')

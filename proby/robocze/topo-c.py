import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
import runpy
b=runpy.run_path(sys.argv[1]+'/topo-b.py',run_name='x');cum,at=b['cum'],b['at']
def inter(p,q,a,c):
    f=lambda u,v,w:(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])
    return f(p,q,a)*f(p,q,c)<0 and f(a,c,p)*f(a,c,q)<0
seen=set()
n=0
for r in routes:
    if r['use']!='cars' or not r.get('then') or not r['then']['s']: continue
    n+=1
    l=line(r['id']);c=cum(l);a=sorted({tuple(q) for pc in pts[r['id']] for q in pc.get('arcs',[])})
    s0,s1=a[-1];P=[at(l,c,s0+k*.5)[0] for k in range(int((s1-s0)*2)+1)]+[at(l,c,s1)[0]]
    o=[]
    for k,(ns,t) in ways.items():
        h=t.get('highway');rel=None
        if h in('footway','path','steps','cycleway') : rel=h+':'+t.get('footway',t.get('cycleway','-'))
        elif t.get('barrier') or t.get('railway') or t.get('area:highway') or h=='pedestrian' or t.get('traffic_calming') or t.get('landuse')=='grass' : rel=next(x+'='+t[x] for x in('barrier','railway','area:highway','highway','traffic_calming','landuse') if x in t)
        if not rel: continue
        q=[nodes[m] for m in ns if m in nodes]
        if any(inter(P[i],P[i+1],x,y) for x,y in zip(q,q[1:]) for i in range(len(P)-1)): o.append((k,rel,'PRZECINA'))
        elif rel.startswith(('barrier','area','landuse')) and min((segd(p,x,y) for p in P for x,y in zip(q,q[1:])),default=99)<1.2: o.append((k,rel,'<1.2'))
    for m,t in ntags.items():
        if m in nodes and any(x in t for x in('barrier','crossing:island','traffic_calming')) and min(math.hypot(nodes[m][0]-p[0],nodes[m][1]-p[1]) for p in P)<2.5:
            o.append((m,{x:t[x] for x in('barrier','crossing','crossing:island','traffic_calming') if x in t},round(min(math.hypot(nodes[m][0]-p[0],nodes[m][1]-p[1]) for p in P),1)))
    print(n,r['street'],[round(v) for v in P[-1]],o)

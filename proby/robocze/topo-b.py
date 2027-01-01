import sys;sys.path.insert(0,sys.argv[1])
from topo_osm import *
from collections import Counter
print(Counter(v[1].get('type') for v in rels.values()))
MOT=('primary','secondary','tertiary','residential','service','living_street','pedestrian','unclassified','primary_link','secondary_link','tertiary_link','trunk')
def cum(l):
    o=[0]
    for a,b in zip(l,l[1:]): o.append(o[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    return o
def at(l,c,s):
    import bisect
    s=max(0,min(c[-1],s));i=max(1,min(len(l)-1,bisect.bisect_left(c,s)));d=c[i]-c[i-1];u=(s-c[i-1])/d if d else 0
    a,b=l[i-1],l[i];return (a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])),((b[0]-a[0])/(d or 1),(b[1]-a[1])/(d or 1))
def near(p,h=None,rad=9):
    o=[]
    for k,(ns,t) in hw.items():
        if t['highway'] not in MOT: continue
        ps=[nodes[n] for n in ns if n in nodes]
        for a,b in zip(ps,ps[1:]):
            d=segd(p,a,b)
            if d<rad:
                L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1
                c=((b[0]-a[0])*h[0]+(b[1]-a[1])*h[1])/L if h else 0
                o.append((round(d,1),round(c,2),k))
    best={}
    for d,c,k in sorted(o):
        best.setdefault(k,(d,c))
    return best
if __name__=='__main__':
    n=0
    for i,r in enumerate(routes):
        if r['use']!='cars' or not r.get('then') or not r['then']['s']: continue
        l=line(r['id']);c=cum(l)
        a=sorted({tuple(q) for pc in pts[r['id']] for q in pc.get('arcs',[])})
        arc=a[-1] if a else None
        n+=1
        src=None
        a0=arc[0] if arc else c[-1]-8
        ps,hs=at(l,c,a0-1.5);pe,he=at(l,c,c[-1]+0)
        o=routes[r['then']['route']];l2=line(o['id']);c2=cum(l2);pt,ht=at(l2,c2,r['then']['s']+6)
        print(f"\n{n}. {r['street']} ({pe[0]:.0f};{pe[1]:.0f}) -> {o['street']} arc {arc and [round(v,1) for v in arc]} h {hs[0]:.1f},{hs[1]:.1f} -> {ht[0]:.1f},{ht[1]:.1f}")
        for lab,p,h in(('z',ps,hs),('do',pt,ht)):
            for k,(d,co) in list(near(p,h).items())[:4]:
                if abs(co)>.8: 
                    t=hw[k][1];ow=t.get('oneway','-');bad=' !!POD PRAD' if ow=='yes' and co<0 or ow=='-1' and co>0 else ''
                    print('  ',lab,d,co,k,{q:v for q,v in tg(t).items() if q not in('maxspeed','surface','lanes')},bad)
    print(n)

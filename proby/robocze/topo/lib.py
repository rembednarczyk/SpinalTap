import json,glob,math,re,collections,os
from shapely.geometry import Point,Polygon,LineString,MultiPolygon
from shapely.ops import unary_union,polygonize
R='/home/user/SpinalTap/.claude/worktrees/graffiti/'
W=R+'packages/app/public/map/'
src=open(R+'packages/core/src/world/decals.ts').read()
T=[(m[0],m[1],float(m[2])) for m in re.findall(r'name: "([^"]+)", kind: "(\w+)", aspect: ([\d.]+)',src)]
assert len(T)==36
A=6378137;F=1/298.257222101;E2=F*(2-F);RAD=math.pi/180
la,lo=51.24838,22.55964
s=math.sin(la*RAD);w=math.sqrt(1-E2*s*s);mm=A*(1-E2)/w**3;nn=A/w*math.cos(la*RAD)
geo=lambda lat,lon:((lon-lo)*RAD*nn,(lat-la)*RAD*mm)
def chunks(d=W):
    return [c for f in sorted(glob.glob(d+'*.chunks.json')) for c in json.load(open(f))['chunks']]
C=chunks(); DIST={c['id']:c['district'] for c in C}
B=[]
for c in C:
    for b in c['buildings']:
        o=b['outline'];p=[(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)]
        g=Polygon(p); g=g if g.is_valid else g.buffer(0)
        B.append(dict(b,poly=g,pts=p,chunk=c['id'],dist=c['district']))
def dec(v): return dict(design=v&63,width=((v>>6)&127)/10,layer=(v>>13)&3,lift=((v>>15)&511)/10,band=(v>>24)&1,age=(v>>25)&3,hue=(v>>27)&7,glow=(v>>30)&1)
def load(d,new=True):
    out=[]
    for f in sorted(glob.glob(d+'*.props.json')):
        for ch,p in json.load(open(f))['props'].items():
            g=p.get('graffiti',[])
            for i in range(0,len(g),5):
                x,y,z,yaw,v=g[i:i+5]; q=dict(x=x,y=y,z=z,yaw=yaw,v=v,chunk=ch,dist=DIST[ch])
                if new:
                    q.update(dec(v)); q['name'],q['kind'],a=T[q['design']]; q['h']=q['width']/a
                else: q.update(design=v&7,width=((v>>3)&63)/10,h=((v>>9)&63)/10,lift=((v>>15)&511)/10)
                nx,nz=math.sin(yaw),math.cos(yaw);tx,tz=nz,-nx;hw=q['width']/2
                q['n']=(nx,nz);q['seg']=LineString([(x-tx*hw,z-tz*hw),(x+tx*hw,z+tz*hw)]);q['pt']=Point(x,z)
                out.append(q)
    return out
def owner(q):
    best=None
    for b in B:
        if b['poly'].distance(q['pt'])>1.2: continue
        P=b['pts'];
        for i in range(len(P)):
            a,c=P[i],P[(i+1)%len(P)]
            L=math.hypot(c[0]-a[0],c[1]-a[1]); 
            if L<.05: continue
            n=((c[1]-a[1])/L,-(c[0]-a[0])/L)
            al=abs(n[0]*q['n'][0]+n[1]*q['n'][1]); 
            if al<.98: continue
            d=LineString([a,c]).distance(q['pt'])
            # inside test: point 0.3 behind face in building, 0.3 in front not
            ins=b['poly'].contains(Point(q['x']-q['n'][0]*.3,q['z']-q['n'][1]*.3))
            sc=d+(0 if ins else 5)
            if best is None or sc<best[0]: best=(sc,b,d,ins)
    return best
OSM={}
nodes={}
for f in glob.glob(R+'data/osm/*.json'):
    d=json.load(open(f))
    for e in d['nodes']: nodes[e[0]]=geo(e[1],e[2]); OSM['n%d'%e[0]]=(e,e[3] if len(e)>3 and isinstance(e[3],dict) else {})
    for e in d['ways']: OSM['w%d'%e[0]]=(e,e[2] if len(e)>2 else {})
    for e in d['relations']: OSM['r%d'%e[0]]=(e,e[2] if len(e)>2 else {})
def geom(k):
    e,t=OSM[k]
    if k[0]=='n': return Point(nodes[e[0]])
    if k[0]=='w':
        p=[nodes[n] for n in e[1] if n in nodes]
        if len(p)>3 and e[1][0]==e[1][-1]:
            g=Polygon(p); return g if g.is_valid else g.buffer(0)
        return LineString(p) if len(p)>1 else (Point(p[0]) if p else None)
    ls=[]
    for m in e[1]:
        if m[0]=='w' and 'w%d'%m[1] in OSM and m[2] in('outer','outline',''):
            p=[nodes[n] for n in OSM['w%d'%m[1]][0][1] if n in nodes]
            if len(p)>1: ls.append(LineString(p))
    if not ls: return None
    po=list(polygonize(unary_union(ls)))
    return unary_union(po) if po else unary_union(ls)

import json,glob,math,re
ROOT='/home/user/SpinalTap/.claude/worktrees/skrety/'
t=open(ROOT+'packages/core/src/world/city-geo.ts').read()
m=re.search(r'LUBLIN_ANCHOR[^{]*\{([^}]*)\}',t).group(1)
LAT=float(re.search(r'lat:\s*([\d.]+)',m).group(1));LON=float(re.search(r'lon:\s*([\d.]+)',m).group(1))
A=6378137;F=1/298.257222101;E2=F*(2-F);R=math.pi/180
s=math.sin(LAT*R);w=math.sqrt(1-E2*s*s);M=A*(1-E2)/w**3;N=A/w*math.cos(LAT*R)
g2w=lambda la,lo:((lo-LON)*R*N,(la-LAT)*R*M)
w2g=lambda x,z:(LAT+z/M/R,LON+x/N/R)
nodes={};ntags={};ways={};rels={}
for f in glob.glob(ROOT+'data/osm/*.json'):
    d=json.load(open(f))
    if not isinstance(d,dict) or 'ways' not in d: continue
    for n in d['nodes']:
        nodes[n[0]]=g2w(n[1],n[2])
        if len(n)>3: ntags[n[0]]=n[3]
    for a in d['ways']: ways[a[0]]=(a[1],a[2] if len(a)>2 else {})
    for r in d['relations']: rels[r[0]]=(r[1],r[2] if len(r)>2 else {})
restr={k:v for k,v in rels.items() if v[1].get('type','').startswith('restriction')}
hw={k:v for k,v in ways.items() if v[1].get('highway')}
byn={}
for k,(ns,t) in hw.items():
    for n in ns: byn.setdefault(n,[]).append(k)
def segd(p,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz
    u=0 if L==0 else max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L))
    return math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dz)
def wd(p,k):
    ps=[nodes[n] for n in ways[k][0] if n in nodes]
    return min((segd(p,a,b) for a,b in zip(ps,ps[1:])),default=1e9)
routes=json.load(open(ROOT+'packages/app/public/map/traffic-routes.json'))['routes']
pts={}
for f in glob.glob(ROOT+'packages/app/public/map/*.traffic.json'):
    for p in json.load(open(f))['pieces']: pts.setdefault(p['route'],[]).append(p)
def line(rid):
    out=[]
    for p in sorted(pts[rid],key=lambda q:q['from']):
        for q in p['points']:
            if not out or math.hypot(q[0]-out[-1][0],q[1]-out[-1][1])>1e-6: out.append(tuple(q))
    return out
KEY=['name','highway','oneway','access','motor_vehicle','vehicle','maxspeed','lanes','surface','service','turn:lanes','tunnel','layer','psv','bus']
def tg(t): return {k:t[k] for k in KEY if k in t}

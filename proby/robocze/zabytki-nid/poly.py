import re,glob,math,json
from shapely.geometry import Polygon,MultiPolygon
from shapely.ops import unary_union
LAT,LON=51.24838,22.55964
A=6378137;F=1/298.257222101;E2=F*(2-F);R=math.pi/180
w=math.sqrt(1-E2*math.sin(LAT*R)**2);M=A*(1-E2)/w**3;N=A/w*math.cos(LAT*R)
def rings(d):
    out=[];x=y=0;cur=None
    for cmd,args in re.findall(r'([MmLlZz])([^MmLlZz]*)',d):
        n=[float(v) for v in re.findall(r'-?\d*\.?\d+',args)]
        if cmd in 'Zz':
            if cur: x,y=cur[0]
            continue
        for i in range(0,len(n)-1,2):
            if cmd=='M' : x,y=n[i],n[i+1]
            elif cmd=='L': x,y=n[i],n[i+1]
            else: x+=n[i];y+=n[i+1]
            if cmd in 'Mm' and i==0: cur=[(x,y)];out.append(cur)
            else: cur.append((x,y))
    return out
def world(px,py,ox,oy,s): 
    lon=ox+px/s;lat=oy-py/s
    return ((lon-LON)*R*N,(lat-LAT)*R*M)
def load(f):
    t=open(f).read()
    ox=float(re.search(r'storageoffsetx="([\d.]+)',t)[1]);oy=float(re.search(r'storageoffsety="([\d.]+)',t)[1]);s=float(re.search(r'displaytostoragescale="([\d.]+)',t)[1])
    res=[]
    for pid,d in re.findall(r'<path id="([^"]+)" d="([^"]*)"',t):
        if pid=='_GWMSquarePoint': continue
        g=None
        for r in rings(d):
            if len(r)<3: continue
            p=Polygon([world(x,y,ox,oy,s) for x,y in r]).buffer(0)
            g=p if g is None else g.symmetric_difference(p)
        if g is not None and not g.is_empty: res.append(g)
    return res
def allpolys():
    out=[]
    for f in sorted(glob.glob('t_*.svg')):
        for g in load(f):
            if any(abs(o.area-g.area)<max(3,.02*g.area) and o.intersection(g).area>.97*g.area for o in out if o.distance(g)==0): continue
            out.append(g)
    return out

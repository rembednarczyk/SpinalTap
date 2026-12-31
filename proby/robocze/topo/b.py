from lib import *
from shapely.prepared import prep
N=load(W)
for q in N: q['o']=owner(q)
tags=lambda i:OSM[i.split('/')[0]][1] if i.split('/')[0] in OSM else {}
for i in('w1236054202','w1236054201','w66293355'): print(i,tags(i))
def sac(k,t):
    return any(x in t for x in('historic','memorial')) or t.get('amenity') in('place_of_worship','grave_yard','monastery','convent') or t.get('landuse') in('cemetery','religious') or t.get('building') in('church','cathedral','chapel','synagogue','monastery','convent') or 'religion' in t or re.search('Getta|Ofiar|Pamięci|Synagog|cmentarz',t.get('name','')) or 'artwork_type' in t or t.get('tourism')=='artwork'
U=unary_union([b['poly'].buffer(-.2) for b in B if b['poly'].area>1]) 
import shapely
tree=shapely.STRtree([b['poly'] for b in B])
def vis(q,g):
    # wolna linia od malunku do najblizszego punktu obiektu (brylami w grze)
    p=(q['x']+q['n'][0]*.4,q['z']+q['n'][1]*.4)
    from shapely.ops import nearest_points
    c=nearest_points(Point(p),g)[1]; l=LineString([p,c]).buffer(0)
    l=LineString([p,c]); L=l.length
    if L<.5: return True
    fr=(c.x-p[0])*q['n'][0]+(c.y-p[1])*q['n'][1]
    if fr<=0: return False
    l2=LineString([p,(p[0]+(c.x-p[0])*max(0,(L-.8))/L,p[1]+(c.y-p[1])*max(0,(L-.8))/L)])
    return not any(B[i]['poly'].buffer(-.2).intersects(l2) for i in tree.query(l2))
res=[]
for k,(e,t) in OSM.items():
    if not sac(k,t): continue
    g=geom(k)
    if g is None or g.is_empty: continue
    for q in N:
        d=g.distance(q['seg'])
        if d<45: 
            v=vis(q,g)
            if d<15 or v: res.append((round(d,1),v,k,t.get('historic') or t.get('memorial') or t.get('amenity') or t.get('landuse') or t.get('building') or t.get('tourism'),t.get('name') or t.get('inscription','')[:40],q))
cur=None
for r in sorted(res,key=lambda r:(r[2],r[0])):
    if r[2]!=cur: cur=r[2]; print('##',*r[2:5])
    q=r[5]; print('   ',r[0],'WIDAC' if r[1] else 'zasl',q['name'],q['x'],q['z'],q['width'],q['o'][1]['id'],q['chunk'])

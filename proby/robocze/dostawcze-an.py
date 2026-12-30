import json,sys
from shapely.geometry import LineString,Polygon
from collections import Counter
R=json.load(open("dostawcze-routes.json"))
for r in R:
    L=LineString(r['points']); C=Counter(); near=[]
    for s in r['solids']:
        P=Polygon([(p['x'],p['z']) for p in s['pts']]); s['dd']=P.distance(L)
        if s['dd']<1.3: near.append((round(L.project(P.centroid)),s['what'],round(s['dd'],2),s['b'],s['t']))
        if s['dd']<4: C[s['what']]+=1
    print(r['i'],r['id'],round(r['length']),dict(C)); print('    ',sorted(near))

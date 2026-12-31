from lib import *
N=load(W)
for q in N: q['o']=owner(q)
for k in ('r568864','w67504437','w66335134'): 
    g=geom(k); print(k,OSM[k][1].get('name'),g and g.bounds, [(b['id'],b['use'],b.get('listed')) for b in B if g and b['poly'].intersection(g).area>.3*b['poly'].area])
c=0
for k,(e,t) in OSM.items():
    if k[0]=='n' or not(any(x in t for x in('historic','heritage')) or t.get('amenity') in('place_of_worship','monastery') or t.get('building') in('church','convent','monastery','chapel','cathedral')) : continue
    g=geom(k)
    if g is None: print('brak geom',k,t.get('name'));continue
    c+=1
    for q in N:
        d=g.distance(q['seg'])
        if d<1.5: print(k,t.get('name'),t.get('historic'),t.get('heritage'),t.get('amenity'),round(d,2),q['name'],q['x'],q['z'],q['o'][1]['id'])
print('obrysow',c)
# mury, ploty, przypory
near=collections.Counter()
for c in C:
    for r in c.get('barriers',[]):
        l=r['line'];p=[(l[i],l[i+1]) for i in range(0,len(l),2)]
        if len(p)<2: continue
        L=LineString(p)
        for q in N:
            if L.distance(q['seg'])<.3 and L.buffer(.3).intersection(q['seg']).length>.5*q['width']: near[r['kind']]+=1; print('barriera',r,q['name'],q['x'],q['z'],q['o'][1]['id'])
print(near)

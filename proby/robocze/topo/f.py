from lib import *
N=load(W);O=load('old/',False)
for q in N+O: q['o']=owner(q)
tags=lambda i:OSM[i.split('/')[0]][1] if i.split('/')[0] in OSM else {}
bid={b['id']:b for b in B}
print('w67499315',tags('w67499315'),bid['w67499315']['pts'])
for q in N+O:
    if q['o'][1]['id']=='w67499315': print({k:q[k] for k in('x','y','z','yaw','lift','width','h','n')},q.get('name','stary'))
for c in C:
    for r in c['barriers']:
        if r['id']=='w641302152': print(c['id'],r)
for b in B:
    if b['poly'].distance(Point(214,-30))<6: print(b['id'],b['use'],b.get('listed'),tags(b['id']),round(b['poly'].distance(Point(214,-30)),2),b['height'],b['y'])
by=collections.defaultdict(list)
for q in N: by[q['o'][1]['id']].append(q)
print(len(by))
def ad(i): t=tags(i);return (str(t.get('addr:street','~')),str(t.get('addr:housenumber','')))
for i in sorted(by,key=ad):
    t=tags(i);b=bid[i]; print(i,by[i][0]['dist'],*ad(i),t.get('name') or t.get('amenity') or '',t.get('building'),b['use'],b['height'],','.join(q['name'] for q in by[i]),sep='|')
print('== napisy')
for q in N:
    if q['name'] in('kod','jutro','zamal-nie','zamal-bylo','hebi','hebi-szablon'): print(q['name'],q['x'],q['z'],q['width'],q['age'],q['dist'],q['o'][1]['id'],*ad(q['o'][1]['id']))

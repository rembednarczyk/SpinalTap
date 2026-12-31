from lib import *
N=load(W);O=load('old/',False)
for q in N+O: q['o']=owner(q)
by=collections.defaultdict(list);bo=collections.Counter()
for q in N: by[q['o'][1]['id']].append(q)
for q in O: bo[q['o'][1]['id']]+=1
tags=lambda i:OSM[i.split('/')[0]][1] if i.split('/')[0] in OSM else {}
import re
def sac(t): return any(x in t for x in('historic','memorial','religion')) or t.get('amenity') in('place_of_worship','grave_yard','monastery','convent') or t.get('landuse') in('cemetery','religious') or re.search('Getta|Ofiar|Pamięci|Synagog|cmentarz|parafi|Żyd|Kaplic|Klaszt|Zakon',t.get('name','')) 
print('== wezly pamieci/kultu na budynkach z malunkami')
for k,(e,t) in OSM.items():
    if not sac(t): continue
    g=geom(k)
    if g is None: continue
    for b in B:
        if b['id'] in by:
            d=b['poly'].distance(g)
            if d<2 and (k[0]=='n'): print(k,t.get('name',t.get('inscription','')[:60]),t.get('memorial') or t.get('historic') or t.get('amenity'),'d',round(d,1),'bud',b['id'],'wew' if b['poly'].contains(g) else '',[(q['name'],q['x'],q['z'],round(q['pt'].distance(g),1)) for q in by[b['id']]],'bylo',bo[b['id']], {a:c for a,c in tags(b['id']).items() if a.startswith('addr:s') or a.startswith('addr:h') or a in('name','building')})
print('== domy na terenach religijnych i przy kosciolach')
ar=[(k,t,geom(k)) for k,(e,t) in OSM.items() if k[0]!='n' and (t.get('landuse') in('religious','cemetery') or t.get('amenity') in('monastery','grave_yard','place_of_worship') )]
for k,t,g in ar:
    if g is None: continue
    for b in B:
        if b['id'] in by and b['poly'].intersection(g).area>.4*b['poly'].area: print(k,t.get('name'),t.get('landuse'),t.get('denomination'),'|',b['id'],{a:c for a,c in tags(b['id']).items() if not a.startswith('addr:p') and not a.startswith('addr:c')},[(q['name'],q['age'],q['x'],q['z'],q['width']) for q in by[b['id']]],'bylo',bo[b['id']])
print('== wybrane')
for i in ['w66324532','w67498729','w67498735','w364578308','w66330804','r1207679','w1306000299','w364559965','w364559959','w232232','w227679348','w232674412','w1134342879','w66330784','w66330716','w69915984','w1308022849','w67508936','w67508942']:
    print(i,tags(i),[(q['name'],q['x'],q['z']) for q in by[i]],'bylo',bo[i])
for i in('r2316893','n2410102249','n9059454201','n5327','n3669138194','n11627469504','w291214071'):
    if i in OSM: print(i,OSM[i][1],geom(i).bounds)

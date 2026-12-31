from lib import *
import json
N=load(W)
for q in N: q['o']=owner(q)
key=[k for k,(e,t) in OSM.items() if re.search('Getta|Getto|Żyd|Synagog|Maharsz|Latarnia Pam|Glatsz|Szeroka|żydow|Langfus|Horowic|Flam|Mandelsb|Nisenbaum|Cygielman|Zamkowy',json.dumps(t,ensure_ascii=False)) and (k[0]=='n' or t.get('place') or t.get('name')=='Plac Zamkowy' or 'historic' in t)]
for k in key: 
    g=geom(k); c=g.centroid if g else None; print(k,OSM[k][1].get('name'),OSM[k][1].get('memorial'),c and (round(c.x,1),round(c.y,1)), OSM[k][1].get('inscription','')[:200].replace('\n',' '))
print()
for q in N:
    if q['name'] in('zamal-bylo','jutro','kod') and q['dist'] in('targ','czechowka'):
        l=sorted((round(geom(k).distance(q['seg'])),OSM[k][1].get('name')) for k in key if geom(k))[:4]
        print(q['name'],q['x'],q['z'],'n',[round(a,2) for a in q['n']],'w',q['width'],'h',round(q['h'],2),'lift',q['lift'],'age',q['age'],l)
        if q['name']=='zamal-bylo': 
            for r in N:
                if r is not q and r['o'][1]['id']==q['o'][1]['id'] and r['pt'].distance(q['pt'])<4: print('    sasiad',r['name'],r['x'],r['z'],r['width'],round(r['h'],2),r['lift'],r['layer'])
G=json.loads(json.dumps(re.findall(r'territory: "([\w-]+)", core: \{ x: ([\d.-]+), z: ([\d.-]+)',open(R+'packages/sim/src/content/territory-groups.ts').read())))
print(G)
for q in N:
    if q['kind']=='hebi': print(q['name'],q['x'],q['z'],min((round(math.hypot(q['x']-float(a),q['z']-float(b))),n) for n,a,b in G), q['dist'])

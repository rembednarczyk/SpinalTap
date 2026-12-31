from lib import *
N=load(W);O=load('old/',False)
print('new',len(N),'old',len(O))
for nm,L in(('old',O),('new',N)): print(nm,collections.Counter(q['dist'] for q in L))
print('zle dopasowane ulice', collections.Counter((q['dist'],q['chunk'].rsplit('-',2)[0]) for q in N))
xs=[b['bounds'] for b in C]; print('zasieg',min(b['minX'] for b in xs),max(b['maxX'] for b in xs),min(b['minZ'] for b in xs),max(b['maxZ'] for b in xs), sorted(set(DIST.values())))
reg=json.load(open(R+'data/nid/register.json'));REG={h['id']:h for h in reg['houses']+reg['doubtful']}
print('reg',len(REG)); ids={b['id'] for b in B}; base={i.split('/')[0] for i in ids}
print('reg bez budynku w grze',[ (i,h['address']) for i,h in REG.items() if i not in ids and i.split('/')[0] not in base])
print('listed w kaflach',sum(1 for b in B if b.get('listed')))
bad=[]
for q in N+O:
    r=owner(q); q['o']=r
    if r is None or r[2]>.15 or not r[3]: bad.append((q['x'],q['z'],r and (r[1]['id'],r[2],r[3])))
print('niepewny wlasciciel',len(bad),bad[:20])
for nm,L in(('old',O),('new',N)):
    c=[q for q in L if q['o'] and (q['o'][1]['id'] in REG or q['o'][1].get('listed'))]
    print(nm,'na rejestrowych',len(c),'domow',len({q['o'][1]['id'] for q in c}))
def tags(i): 
    k=i.split('/')[0]; return OSM[k][1] if k in OSM else {}
use=collections.Counter(q['o'][1]['use'] for q in N);print(use)
for q in N:
    b=q['o'][1];t=tags(b['id'])
    if any(k in t for k in('historic','heritage','memorial','religion')) or b.get('landmark') or t.get('amenity') in('place_of_worship','monastery') or t.get('building') in('church','convent','monastery','chapel') or '/' in b['id'] : print('PROT?',b['id'],q['name'],q['x'],q['z'],t)
# najblizszy rejestrowy/historic budynek
P=[b for b in B if b['id'] in REG or b.get('listed') or b['use'] in('historic','church','civic') or any(k in tags(b['id']) for k in('historic','heritage'))]
print('chronione',len(P))
near=[]
for q in N:
    for b in P:
        d=b['poly'].distance(q['seg'])
        if d<1.0: near.append((round(d,2),q,b))
for d,q,b in sorted(near,key=lambda a:a[0]):
    print(d,q['name'],q['age'],q['x'],q['z'],'w',q['width'],'lift',q['lift'],'na',q['o'][1]['id'],'obok',b['id'],b['use'],REG.get(b['id'],{}).get('address',tags(b['id']).get('name')),'h',b['y'],b['height'],'cp',Point(q['x']-q['n'][0]*.3,q['z']-q['n'][1]*.3).within(b['poly']))

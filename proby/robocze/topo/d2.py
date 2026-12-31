from lib import *
N=load(W);O=load('old/',False)
for q in N+O: q['o']=owner(q)
by=collections.defaultdict(list)
for q in N: by[q['o'][1]['id']].append(q)
tags=lambda i:OSM[i.split('/')[0]][1] if i.split('/')[0] in OSM else {}
bid={b["id"]:b for b in B}
reg=json.load(open(R+'data/nid/register.json'));REG={h['id'] for h in reg['houses']+reg['doubtful']}
print('== zabytki centrum')
for i in 'r7224409 w66264159 w48500136 w66258167 w450180469 w66286341 w66286338 r2366732 w66286371 w232362876 w66293430 w66264126 w67508932 r5420680 w66264082 w66330578 w1588492813 r5420467 w55896983 w69916021 w66335226 w67508859 w67508862 w69915848 w69915999 w67504437 w66330695 w67884888 w82629126 w66335239 w66335134 w66293168 r568864 r5420359 w66258180 w66264148 w61102109 w69915898 r1207677'.split():
    m=[b for b in B if b['id'].split('/')[0]==i]
    near=[(round(b['poly'].distance(q['seg']),1),q['name']) for b in m for q in N if b['poly'].distance(q['seg'])<3]
    print(i,tags(i).get('name'),'| w grze',[(b['id'],b['use'],b.get('listed')) for b in m],'rej',i in REG,'tag',tags(i).get('historic'),tags(i).get('heritage'),'malunki',sum(len(by[b['id']]) for b in m),'do3m',near)
print('== domy z malunkami',len(by))
for i,l in sorted(by.items(),key=lambda a:str(tags(a[0]).get("addr:street","~"))+str(tags(a[0]).get("addr:housenumber",""))):
    t=tags(i) or {}; print(i,l[0]['dist'],t.get('addr:street'),t.get('addr:housenumber'),t.get('name') or t.get('amenity') or '',t.get('building'),t.get('start_date',''),bid[i]['use'],bid[i]['height'],','.join(q['name'] for q in l),sep='|')

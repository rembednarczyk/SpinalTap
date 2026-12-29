exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
from collections import Counter
L={h['id'] for h in reg['houses']};D={h['id'] for h in reg['doubtful']}
byrep=[info.get('%.2f,%.2f'%((r:=p.representative_point()).x,r.y)) for p in P]
isBK=[bool(e and any('_BK.' in x['INSPIREID'] for x in e)) for e in byrep]
kept=lambda b:b['use'] in('church','civic','historic') or b.get('heritage')
print('polys',len(P),Counter(isBK),'no info',sum(e is None for e in byrep))
print('MISSED coverage>.4:')
miss=[]
for i,(q,b) in g.items():
    if i in L or i in D or kept(b): continue
    cs=sorted([(round(P[k].intersection(q).area/q.area,2),round(P[k].area),byrep[k] and [(e['INSPIREID'].split('06_')[1],e['SITENAME']) for e in byrep[k] if '_UU' not in e['INSPIREID']]) for k in T.query(q) if P[k].area<15000 and P[k].intersection(q).area>.4*q.area],reverse=True)
    if cs:
        t=tags.get(i,{});miss.append(i)
        print(i,b['use'],round(q.area),t.get('addr:street'),t.get('addr:housenumber'),t.get('building'),t.get('name'),cs[:3],'own',[(a['INSPIREID'].split('06_')[1],a['SITENAME']) for a in own.get(i,[]) if '_UU' not in a['INSPIREID']] if i in own else '-')
print(len(miss))
# houses inside the Krakowskie-type: addresses
print('uses of listed',Counter(g[i][1]['use'] for i in L))
print([ (i,round(g[i][0].area),g[i][1].get('levels'),tags.get(i,{}).get('building')) for i in L if g[i][0].area<70])
txt=open('pdf/lbl.txt').read()
for m in re.finditer(r'A/665|A/588\b|A/221 ',txt): print(repr(txt[max(0,m.start()-200):m.end()+700])[:900]);print()

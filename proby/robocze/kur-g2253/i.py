exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
R=[h for h in reg['houses']]
fr=set(re.findall(r'id: "([wr]\d+)"',open(W+'packages/engine/src/renderer/mapcity/facade2077/assigned.ts').read()))
print('fronty',len(fr),len(fr&{h['id'] for h in R}), fr-{h['id'] for h in R})
# where part-matched BK polygon cover from BK objects
byrep=[info.get('%.2f,%.2f'%((r:=p.representative_point()).x,r.y)) for p in P]
for h in R:
    if h['match']=='outline': continue
    q,b=g[h['id']]
    c=[(round(P[k].intersection(q).area/q.area,2),round(P[k].area)) for k in T.query(q) if byrep[k] and any(e['INSPIREID'].endswith(h['nid']) for e in byrep[k])]
    own_=[a['INSPIREID'].split('06_')[1] for a in own.get(h['id'],[]) if a['INSPIREID'].endswith(h['nid'])]
    if h['match']=='part' and (not own_ or (c and max(c)[0]<.75)): print('PART?',h['id'],h['address'],c,own_)
    if h['match']=='address': print('ADDR',h['id'],h['address'],c,own_)
# lone entries absent from the list
for h in R:
    if not ents(h['entry']): print('brak w wykazie',h['id'],h['entry'],h['address'])
    elif not any(h['address'].split(' /')[0].split('Jez')[0] in re.sub(r'\s+',' ',e) for e in ents(h['entry'])): print('adres nie z wykazu',h['id'],h['entry'],h['address'],'|',re.sub(r'\s+',' ',ents(h['entry'])[0])[:110])

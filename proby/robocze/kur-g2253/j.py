exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
byrep=[info.get('%.2f,%.2f'%((r:=p.representative_point()).x,r.y)) for p in P]
for h in reg['houses']:
    if h['match']!='part': continue
    q,b=g[h['id']]
    c=[round(P[k].intersection(q).area/q.area,2) for k in T.query(q) if byrep[k] and any(e['INSPIREID'].endswith(h['nid']) for e in byrep[k])]
    if not c or max(c)<.75: print(h['id'],h['address'],c,[(round(P[k].intersection(q).area/q.area,2),round(P[k].area),[e['INSPIREID'].split('06_')[1] for e in byrep[k] or []]) for k in T.query(q) if P[k].area<15000 and P[k].intersection(q).area>5])

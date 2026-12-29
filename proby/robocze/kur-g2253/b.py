import sys;sys.argv=['x'];exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
# polygon -> objects from info/own; independent check for every house
byrep={}
for i,p in enumerate(P):
    r=p.representative_point();byrep[i]=info.get('%.2f,%.2f'%(r.x,r.y))
n=0
for h in reg['houses']:
    q,b=g[h['id']]
    if h['match']!='outline': continue
    best=[]
    for k in T.query(q):
        a=P[k].intersection(q).area
        for e in byrep[int(k)] or []:
            if e['INSPIREID'].endswith('_'+h['nid']) or e['INSPIREID'].endswith(h['nid']): best.append((round(min(a/q.area,a/P[k].area),2),e))
    best.sort(key=lambda t:-t[0])
    t=tags.get(h['id'].split('/')[0],{})
    ad=(t.get('addr:street','')+' '+t.get('addr:housenumber','')).strip()
    E=ents(h['entry']);nr=re.search(r'\d+',h['address'][3:] if h['address'].startswith('3 ') else h['address'])
    es=re.sub(r'\s+',' ',E[0])[:150] if E else '-'
    doc=re.sub(r'\s+',' ',best[0][1]['LEGALFOUNDATIONDOCUMENT'])[:22] if best else None
    fl='' if best and best[0][0]>=.75 and re.match(h['entry']+r'(?!\d)',doc) and any(nr and re.search(r'\b'+nr[0]+r'\b',e.split('nr rej')[0]) for e in E) else 'CHECK'
    print(fl,h['id'],h['entry'],h['nid'],h['address'],'| osm:',ad,b['use'],round(q.area),b['levels'],'|',best and best[0][0],doc,best and best[0][1]['SITENAME'],'|',es)

import sys;sys.path.insert(0,'.')
from poly import *
import json,re
from shapely.strtree import STRtree
W='/home/user/SpinalTap/.claude/worktrees/zabytki/'
tags={}
for f in glob.glob(W+'data/osm/*.json'):
    d=json.load(open(f))
    for e in d['ways']: tags['w%d'%e[0]]=e[-1]
    for e in d['relations']: tags['r%d'%e[0]]=e[-1]
P=allpolys();info=json.load(open('info.json'));B=json.load(open('b.json'))
own={}
for i,p in enumerate(P):
    r=p.representative_point();k='%.2f,%.2f'%(r.x,r.y)
    if k in info: own[i]=info[k]
T=STRtree(P)
rows=[]
for c,d,b in B:
    o=b['outline'];q=Polygon([(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)]).buffer(0)
    t=tags.get(b['id'].split('/')[0],{})
    hits=[]
    for i in T.query(q):
        i=int(i);a=P[i].intersection(q).area
        if a<2 or i not in own: continue
        bk=[e for e in own[i] if '_BK.' in e['INSPIREID'] ]
        hits.append((round(a/q.area,2),round(a/P[i].area,2),i,round(P[i].area),[(e['INSPIREID'].split('N_06_')[1],re.sub(r'\s+',' ',e['LEGALFOUNDATIONDOCUMENT'] or ''),e['SITENAME'],e['PERCENTAGEUNDERDESIGNATION']) for e in own[i] if '_UU.' not in e['INSPIREID']]))
    hits.sort(key=lambda h:-h[0]*h[1])
    kept=b['use'] in('church','civic','historic') or bool(b.get('heritage')) or b['id'] in('r18246399','w66293636')
    rows.append(dict(id=b['id'],c=c,d=d,x=b['x'],z=b['z'],use=b['use'],name=b.get('name'),kept=kept,h=bool(b.get('heritage')),area=round(q.area),addr=((t.get('addr:street') or t.get('addr:place') or '')+' '+t.get('addr:housenumber','')).strip(),hits=hits))
json.dump(rows,open('rows.json','w'),ensure_ascii=False)
# verdicts
FR=set(re.findall(r'id: "([wr]\d+)"',open(W+'packages/engine/src/renderer/mapcity/facade2077/assigned.ts').read()))
from shapely.ops import unary_union
geo={}
for c,d,b in B:
    o=b['outline'];geo[b['id']]=Polygon([(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)]).buffer(0)
allq=unary_union(list(geo.values()))
fill=lambda i:P[i].intersection(allq).area/P[i].area
sure=[];doubt=[]
for r in rows:
    if r['kept'] and r['id'] not in('r18246399','w66293636'): continue
    q=geo[r['id']]
    c=[h for h in r['hits'] if any('BK.' in e[0] for e in h[4])]
    if not c: continue
    bk=lambda h:[e for e in h[4] if 'BK.' in e[0]]
    m=[h for h in c if h[0]>=.75 and h[1]>=.75]
    if m: h=m[0];how='obrys'
    else:
        g=[h for h in c if h[0]>=.75 and fill(h[2])>=.85]
        h=(g or c)[0];how='czesc' if g else 'watpliwe'
    e=bk(h)
    if h[0]<.3 : continue
    (sure if how=='obrys' and len(e)==1 else doubt).append((r,h,how,e))
if __name__=='__main__':
    print('SURE',len(sure))
    for r,h,how,e in sorted(sure,key=lambda t:t[0]['addr']): print(r['id'],'|',r['addr'],'|',r['use'],r['d'],r['area'],'|',h[0],h[1],'|',e[0][0],e[0][1],e[0][2],e[0][3],'FRONT' if r['id'] in FR else '')
    print('DOUBT',len(doubt))
    for r,h,how,e in sorted(doubt,key=lambda t:t[0]['addr']): print(how,r['id'],'|',r['addr'],'|',r['use'],r['d'],r['area'],'(%d,%d)'%(r['x'],r['z']),'|',h[0],h[1],h[3],round(fill(h[2]),2),'|',[(x[0],x[1][:40],x[2]) for x in e],'FRONT' if r['id'] in FR else '')

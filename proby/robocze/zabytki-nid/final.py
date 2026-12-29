import sys;sys.path.insert(0,'.')
from addr import *
own2=json.load(open('own.json'))
small=unary_union([p for p in P if p.area<15000])
BKN={'9557':'A/1059'}
def num(doc): 
    ns=[re.match(r'A/?(\d+)',d.strip()) for d in doc.split(';')]; ns=[f'A/{n[1]}' for n in ns if n]
    own=[n for n in ns if n!='A/588'] or ns
    return own[0] if own else doc.split(' z')[0]
def pdfaddr(n,r):
    es=[x for x in by.get(re.sub(r'\D','',n),[])]
    return es
SU={r['id']:e for r,h,how,e in sure}
out=[];bad=[]
for r in rows:
    if r['kept'] and r['id'] not in('r18246399','w66293636'): continue
    i=r['id'];q=geo[i];cov=q.intersection(small).area/q.area
    o=[a for a in own2.get(i,[]) if '_BK.' in a['INSPIREID']]
    ad=[k for a in re.split('[;,]',r['addr']) for k in [norm(a)] if k in idx]
    hb=[(h,e) for h in r['hits'] for e in h[4] if 'BK.' in e[0]]
    if i in SU: how,bid,doc,site='obrys',SU[i][0][0][3:],SU[i][0][1],SU[i][0][2]
    elif o and cov>=.75 and r['use']!='garage' and len(o)==1: how,bid,doc,site='część',o[0]['INSPIREID'].split('BK.')[1],o[0]['LEGALFOUNDATIONDOCUMENT'],o[0]['SITENAME']
    elif ad and hb and max(h[0] for h,e in hb)>.5: h,e=max(hb,key=lambda t:t[0][0]);how,bid,doc,site='adres',e[0][3:],e[1],e[2]
    else:
        if o or ad: bad.append((i,r['addr'],r['use'],r['area'],round(cov,2),[(a['INSPIREID'][-8:],num(a['LEGALFOUNDATIONDOCUMENT']),a['SITENAME']) for a in o],[idx[k][0][:90] for k in ad]))
        continue
    n=BKN.get(bid) or num(re.sub(r'\s+',' ',doc)); es=pdfaddr(n,r)
    out.append((i,n,bid,how,r['addr'],site,round(cov,2),r['use'],r['area'],r['d'],es[0].split('nr rej')[0][:90] if es else '???',i in FR))
if __name__=='__main__':
    json.dump(out,open('final.json','w'),ensure_ascii=False)
    for t in out:
        if t[3]!='obrys' or t[10]=='???': print(*t[:10],'|',t[10][:70],'FRONT' if t[11] else '')
    print(len(out),'obrys',sum(t[3]=='obrys' for t in out),'część',sum(t[3]=='część' for t in out),'adres',sum(t[3]=='adres' for t in out),'fronty',[t[0] for t in out if t[11]])
    print('BAD');[print(*b) for b in bad]

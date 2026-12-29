import sys;sys.path.insert(0,'.')
from final import *
from shapely.geometry import Point
W='/home/user/SpinalTap/.claude/worktrees/zabytki/'
def low(i):
    r=geo[i].representative_point();c=[P[k].intersection(geo[i]).area/geo[i].area for k in T.query(r) if P[k].area<15000 and P[k].contains(r)]
    return min(c) if c else 0
def street(t):
    i,n,bid,how,ad,site,cov,use,area,d,es,fr=t
    a=ad if re.search(r'\d',ad) else ''
    a=a.replace('Hugona ','').replace('Fryderyka ','').replace('Prezydenta Gabriela ','').replace('Plac ','pl. ')
    if a: return a
    m=re.search(r'((?:ul\.|pl\.) [^,(]*?\d+ ?[a-d]?)\b',es) or re.search(r'(Rynek \d+)',es)
    return (m[1].replace('ul. ','').strip() if m else ad or site)
rows_={r["id"]:r for r in rows};sureL=[];dbt=[]
FORCE={'w66293199':'the register gives Olejna 11 / Rybna 8, the map Noworybna 3'}
for t in out:
    i=t[0];a=street(t);l=low(i)
    if i in FORCE: dbt.append((i,t[1],a,FORCE[i]));continue
    if t[3]=='obrys': by_='outline'
    elif l>=.75: by_='part'
    elif re.search(r'\d',t[4]) and any(k in idx for k in [norm(t[4])]) and any(t[1] in e for k in [norm(t[4])] for e in idx.get(k,[])):
        c=max([h[0] for h in rows_[i]['hits'] if any(e[0]=='BK.'+t[2] for e in h[4])]+[0]); 
        if c>.5: by_='address'
        else: dbt.append((i,t[1],a,'its outline covers %d%% of the house'%(100*c)));continue
    else: dbt.append((i,t[1],a,"its outline covers %d%% of the house, no address to tell by"%(100*l) if not re.search(r'\d',t[4]) else "its outline covers %d%% of the house, the address is another's"%(100*l)));continue
    sureL.append((i,t[1],'BK.'+t[2],a,by_))
if __name__=='__main__':
    print(len(sureL),[ (x,sum(s[4]==x for s in sureL)) for x in('outline','part','address')])
    print([s for s in sureL if s[4]=='address'],dbt,sep='\n')
    print([s[3] for s in sureL if s[4]!='outline'])
    fix={'T-353/lacznik-archiwum':'Jezuicka 13 (Archiwum Państwowe, łącznik)'}
    sureL=[(i,n,b,('Jezuicka, łącznik Archiwum Państwowego' if i.startswith('T-353') else a),m) for i,n,b,a,m in sureL]
    pl={'w232464401':'obrys z rejestru (Lubartowska 14) pokrywa 39% domu, adres jest inny','w232464405':'obrys oficyny bocznej pokrywa 74% domu, mapa nie ma adresu','w66293199':'obrysy zgodne w 99%, ale rejestr podaje Olejna 11 / Rybna 8, a mapa Noworybna 3','w233257763':'obrys z rejestru (Krakowskie Przedmieście 37) pokrywa 38% domu, adres jest inny'}
    d2=[(i,n,a,pl[i]) for i,n,a,_ in dbt]+[
     ('w435921316','A/551','Krakowskie Przedmieście 8','garaż 24 m² w obrysie kamienicy z oficynami'),
     ('w66335251','A/494','Królewska 11','przybudówka 10 m² przy pałacu Biskupim, w obrysie w 63%'),
     ('w66324560','A/537','Kowalska 2','adres z wpisu (Lubartowska 27 / Kowalska 2), dom poza obrysem z rejestru'),
     ('w66293251','A/493','Rybna 2','adres z wpisu (Rynek 5 / Rybna 2), dom poza obrysem z rejestru'),
     ('w232805913','A/238','Zielona 3','adres cerkwi św. Jozefata, dom poza obrysem z rejestru'),
     ('w458298766','A/1686','Aleje Tysiąclecia 6','adres dworca autobusowego, budynek 43 m² poza obrysami z rejestru'),
     ('w66325064','','Fryderyka Chopina 7','w rejestrze są tylko piwnice oficyny (miejsce upamiętniające represje), nie dom'),
     ('w66286367','','Rynek 20','kamienica cukierników: poza obrysami i bez adresu w rejestrze, chroniona tylko układem Starego Miasta (A/153)'),
     ('w66335142','','Żmigród, Dom Słów','poza obrysami i bez adresu w rejestrze, przylega do pałacu Pociejów (A/495)')]
    sk=lambda s:(re.sub(r'\d.*','',s[3]),int((re.search(r'\d+',s[3][1:]) or [0])[0]),s[0])
    for s in d2: assert s[0] in rows_,s
    head={'source':'Narodowy Instytut Dziedzictwa: obrysy i numery wpisów z usługi WMS „Rejestrowe Zabytki Nieruchome” (usluga.zabytek.gov.pl, pobrane 29.12.2026), adresy z „Rejestr zabytków nieruchomych, woj. lubelskie”, stan na 13.08.2026 (nid.pl)',
     'match':{'outline':'obrys obiektu z rejestru i obrys domu pokrywają się wzajemnie w co najmniej 75%','part':'dom jest w co najmniej 75% w obrysie obiektu z rejestru i ma w środku jego wpis (oficyna, jeden z domów kamienicy)','address':'obrys obiektu z rejestru pokrywa ponad połowę domu, a adres domu jest adresem wpisu'}}
    J=lambda o:json.dumps(o,ensure_ascii=False)
    os_=W+'data/nid';import os;os.makedirs(os_,exist_ok=True)
    with open(os_+'/register.json','w') as f:
        f.write('{\n"header": '+J(head)+',\n"houses": [\n'+',\n'.join(J(dict(id=i,entry=n,nid=b,address=a,match=m)) for i,n,b,a,m in sorted(sureL,key=sk))+'\n],\n"doubtful": [\n'+',\n'.join(J(dict(id=i,**({'entry':n} if n else {}),address=a,why=w)) for i,n,a,w in d2)+'\n]\n}\n')

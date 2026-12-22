# Zgodność katalog.json z katalog.md i reguły po krytyce. python3 sprawdz.py [katalog]
import json,re,sys,os
D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__))+'/..'
d=json.load(open(D+'/katalog.json')); m=open(D+'/katalog.md').read(); bl=[]
def ok(w,n):
    print('OK  ' if w else 'ZLE ',n); bl.append(n) if not w else None
P=d['pozycje']; ids=[p['id'] for p in P]
kar=re.findall(r'^\*\*(\d+)\. `([a-z-]+)`, .*?\*\* .*?, (K\w+)\. ',m,re.M)
ok(len(ids)==len(set(ids))==d['liczba_pozycji'],f'liczba pozycji {len(ids)}')
ok([k[1] for k in kar]==ids and [int(k[0]) for k in kar]==list(range(1,len(ids)+1)),'id i kolejność w MD jak w JSON')
ok([k[2] for k in kar]==[p['partia'] for p in P],'partie na kartach')
tab={a:re.findall(r'`([a-z-]+)`',c.split('drugie cięcia')[0]) if c.strip()!='brak' and not c.startswith('drugie') else [] for a,c in re.findall(r'^\| \*\*(K\w+)\*\* \(\d+\) \| [^|]* \| ([^|]*) \|',m,re.M)}
ok(tab=={x['id']:x['pozycje'] for x in d['partie']},f"tabela partii ({len(tab)})")
ok(all(set(x['pozycje'])=={p['id'] for p in P if p['partia']==x['id']} for x in d['partie']),'partie a pole partia')
ok(f"**{len(ids)} pozycji:**" in m and f"wykonań jest {d['liczba_wersji_poziomu']}" in m,'liczby w skrócie')
ok(all(len(p['poziomy'])==4 for p in P),'cztery poziomy')
prot=[p for p in P if p['rodzaj'].startswith('proteza')]
ok(all(p['trojkaty']['wersje_poziom_2']['L3']>=40 for p in prot),f'proteza w L3 co najmniej 40 ({len(prot)})')
ok(all(v['L3']>0 or v['L0']==0 or (p['widocznosc']['moze_zniknac_od_m'] or 999)<=45 for p in P for v in [p['trojkaty']['wersje_poziom_2']]),'zero w L3 tylko do 45 m')
ok(all(p['trojkaty']['wersje_poziom_2']['L1']>=p['trojkaty']['wersje_poziom_2']['L2']>=p['trojkaty']['wersje_poziom_2']['L3'] for p in P),'wersje malejące')
ok(max(t for p in P if p['grupa']=='reka' for t in p['trojkaty']['spodziewane_trojkaty']+[x for c in p.get('ciecia',[]) for x in c['spodziewane_trojkaty']])<=4000,'ręce do 4000')
ok(all(p.get('roznica_bryly') is None or min(p['roznica_bryly'][k]['mm'] for k in('1-2','2-3'))>=p['roznica_bryly']['prog_mm'] for p in P),'różnice bryły')
ok(all('styk_z_podloga' in p for p in P if p['grupa']=='noga' and p['rodzaj'].startswith('proteza')),'styk z podłogą u nóg')
ok(all(set(p['ubrania']['miejsca_ciecia'])<=set(d['miejsca_ciecia_ubran']) for p in P),'cięcia z listy')
sam={(p['id'],w['id']) for p in P for w in p['wykluczenia']}
ok(all((b,a) in sam for a,b in sam) and all(b in ids for _,b in sam),'wykluczenia obustronne')
print('zawody',sorted({z for p in P for z in p['zawody']}).__len__(),'rysunki',sum(p['poziomy_rozni']=='rysunek' for p in P)); print([p['id'] for p in P if p['grupa']=='noga' and 'styk_z_podloga' not in p])
sys.exit(bool(bl))

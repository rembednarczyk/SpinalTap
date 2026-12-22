# Składa katalog.json i tabele do katalog.md z danych kart. Uruchom: python3 buduj.py
import json, re, sys
from collections import Counter, defaultdict
from dane_konczyny import KARTY
import dane_elementy
from dane_wspolne import *
OUT = __file__.rsplit('/', 2)[0]
NOGA = {k['id'] for k in KARTY if re.match(r'(stopa|noga|kolano|orteza)', k['id'])}
RODZ = {'blok':'Blok','zebro':'Żebro','resor':'Resor','imadlo':'Imadło','rewolwer':'Rewolwer','powloka':'Powłoka','ciegno':'Cięgno','harmonia':'Harmonia','port':'Port','oprawa':'Oprawa','rysunek':'Rysunek'}
POZ = [('1','odzysk','z odzysku'),('2','seryjny','seryjny'),('3','sluzbowy','służbowy'),('4','na-miare','na miarę')]
Z10_4 = {**dict.fromkeys(['noga-ploza','noga-kolek','noga-zebrowa','gniazdo-barku','chwytak-trojpalczasty','stelaz-plecowy','obrecz-szyi'],'tak'),
         **dict.fromkeys(['panel-skroni','pokrywa-ciemienia','plyta-oczodolu','plyta-barku','karwasz-plytowy','kolano-krazkowe','zuchwa','chlodnica-lopatkowa','klapa-mostka','filtr-krwi','krtan-glosnia','porty-karku','wtyk-glowny','pole-gniazd','lata-skory','sciezki','dlon-zebrowa','antena','nos-filtr','czujnik-ramienia'],'nie'), 'laska-kula':'slabo'}
WSPOLNY4 = {'reka-plytowa':'reka-powlokowa','noga-plytowa':'noga-powlokowa'}
ids = [k['id'] for k in KARTY]; by = {k['id']: k for k in KARTY}
assert len(set(ids)) == len(ids)
# --- normalizacja: różnice bryły do parametrów, wycięcia tylko w ubraniach z listy miejsc
for k in KARTY:
    if k['id'] in BRYLA:
        dup = set(BRYLA[k['id']]) & set(k['par']); assert not dup, (k['id'], dup)
        k['par'].update(BRYLA[k['id']])
    u = k['ubr']; TNIE = {'kurtka','plecy-bluzy'}
    for w in [w for w in u.get('wyciecie', []) if w not in TNIE]:   # hełm, maska, okulary, kaptur, chusta, szal, plecak: bez wycięć, para się wyklucza
        u['wyciecie'].remove(w); u.setdefault('wyklucza', [])
        if w not in u['wyklucza']: u['wyklucza'].append(w)
    if u.get('wyciecie'): assert CIECIA.get(k['id']), ('wycięcie bez miejsca z listy', k['id'])
assert set(CIECIA) <= {k['id'] for k in KARTY} and all(set(v) <= set(MIEJSCA) for v in CIECIA.values())
# wykluczenia obustronne
wyk = defaultdict(set)
for k in KARTY:
    for w in k['wyk']: assert w in by, (k['id'], w); wyk[k['id']].add(w); wyk[w].add(k['id'])
KONC = ['palce-mechaniczne','dlon-plytowa','dlon-zebrowa','chwytak-trojpalczasty','hak-dwudzielny','przedramie-listwowe','przedramie-bebnowe','reka-robocza','reka-ciegnowa','reka-zebrowa','reka-plytowa','reka-powlokowa','reka-harmonijkowa','gniazdo-barku']
for a in KONC:   # po jednej stronie jest jedno zakończenie ręki; karwasz wymaga zdrowego przedramienia
    for b in KONC:
        if a != b: wyk[a].add(b)
for a in KONC[5:]: wyk[a].add('karwasz-plytowy'); wyk['karwasz-plytowy'].add(a)
wyk['uchwyt-narzedzi'].add('noga-plytowa'); wyk['noga-plytowa'].add('uchwyt-narzedzi')
STR = {'reka','noga','glowa'}
def grupa(k): return k.get('grupa') or ('noga' if k['id'] in NOGA else 'reka')
def zakres(a, b):
    sr = lambda k: 'środek' in k['strona'] or k['strona'] == 'para'
    return 'zawsze' if sr(a) or sr(b) or 'tulow' in (grupa(a), grupa(b)) and not {'bark','nad-kolanem','biodro'} & {a['gniazdo'], b['gniazdo']} else 'ta sama strona'
NARZUT = lambda k: 1.0 if k['nosnik'] in ('z ciała', 'rysunek') else 1.4   # próba ręki: 4776 wobec rozpisu 3360 (P/poziomy/tmp/p2.glb)
def lod(t, prot, prog, rysunek):   # t: spodziewane trójkąty L0; prog: metry, od których część może zniknąć (None = nigdy)
    if t == 0: return {'L0': 0, 'L1': 0, 'L2': 0, 'L3': 0}   # sam rysunek: w L2 i L3 zostaje kolor wierzchołków
    r = lambda x: round(x / 10) * 10
    return {'L0': t, 'L1': max(min(r(t*.45), 1400), 10), 'L2': max(min(r(t*.15), 350), 10), 'L3': 0 if prog is not None and prog <= 45 else max(min(r(t*.05), 110), 40 if prot else 10)}
out = []
for k in KARTY:
    for f, v in k['par'].items(): assert len(v) == 4, (k['id'], f)
    assert len(k['traj']) == 4 and len(k['cechy']) == 4 and len(set(k['cechy'])) == 4
    # każdy poziom różni się od każdego innego co najmniej jednym parametrem kształtu
    krotki = [tuple(json.dumps(v[i]) for v in k['par'].values()) for i in range(4)]
    assert len(set(krotki)) == 4, ('poziomy bez różnicy', k['id'], krotki)
    prot = k['rodzaj'].startswith('proteza'); g = grupa(k)
    dl, kr = k['wym']; z10 = k['z10']; drob = k.get('drobiazg', False)
    if z10 == 'tak': assert kr >= 26, (k['id'], 'z10 tak przy wymiarze', k['wym'])
    duza = z10 == 'tak' or (prot and k['id'] not in ('dlon-plytowa','dlon-zebrowa','hak-dwudzielny','stopa-plytowa'))
    kl = 'drobna' if drob else 'duza' if duza else 'srednia'
    prog = None if duza or prot else round(dl/1.75); nar = NARZUT(k); rys = k['nosnik'] == 'rysunek'
    spod = lambda l: [round(t*nar/10)*10 for t in l]
    typ = 'wykonczenie' if k['id'] in MATERIAL else 'rysunek' if rys else 'bryla'
    roznica = None
    if typ == 'bryla':   # sąsiednie poziomy 1-3 różni wymiar bryły
        mm = {f: [sum(x) if isinstance(x, list) else x for x in v] for f, v in k['par'].items() if f.endswith('_mm') and not re.search(r'pole_numeru|napis|pas_bialy|szew|linia', f)}
        roznica = [max(((abs(v[i]-v[i+1]), f) for f, v in mm.items()), default=(0, '')) for i in (0, 1)]
        prog_mm = 26 if kl == 'duza' else 8
        assert min(r_[0] for r_ in roznica) >= prog_mm, ('poziomy za mało różne', k['id'], kl, roznica)
        roznica = {'1-2': {'parametr': roznica[0][1], 'mm': roznica[0][0]}, '2-3': {'parametr': roznica[1][1], 'mm': roznica[1][0]}, 'prog_mm': prog_mm}
    if not rys and k['id'] not in SILOWNIKI: assert not re.search(r'amortyzator|sprężyn|tłok', k['opis'] + ' '.join(k['cechy'])), ('udawany ruch', k['id'])
    z4 = Z10_4.get(k['id'], 'slabo' if z10 != 'nie' else 'nie')
    r = {'id': k['id'], 'nazwa': {'pl': k['pl'], 'en': k['en']}, 'grupa': g, 'rodzaj': k['rodzaj'], 'miejsce': k['miejsce'],
         'gniazdo': k['gniazdo'], 'strona': k['strona'], 'kosci': k['kosci'], 'rodzina': k['rodzina'], 'nosnik': k['nosnik'], 'klasa': kl,
         'swiadomy_drobiazg': drob, 'opis': k['opis'], 'staw': k['staw'], 'silowniki': SILOWNIKI.get(k['id'], []), 'wymiar_znaku_mm': [dl, kr], 'poziomy_rozni': typ, 'roznica_bryly': roznica}
    if k['id'] in POZA_L1: r['poza_palcow_L1_L3'] = POZA_L1[k['id']]
    if k['id'] in STYK: r['styk_z_podloga'] = STYK[k['id']]
    if k.get('warianty'): r['warianty'] = k['warianty']
    r['poziomy'] = {p: {'numer': int(n), 'nazwa': nm, 'cecha': k['cechy'][i], 'parametry': {f: v[i] for f, v in k['par'].items()}, 'trojkaty': k['traj'][i]} for i, (n, p, nm) in enumerate(POZ)}
    if k['id'] in WSPOLNY4: r['poziomy']['na-miare']['uzyj_karty'] = WSPOLNY4[k['id']]; 
    if k['id'] in WSPOLNY4:
        src = by[WSPOLNY4[k['id']]]; r['poziomy']['na-miare']['trojkaty'] = src['traj'][3]
    if k.get('ciecia'):
        cs = [dict(c, traj=list(c['traj'])) for c in k['ciecia']]
        for c in cs:
            if k['id'] == 'reka-plytowa': c['traj'][3] = {'lokiec':1820,'bark':2480}[c['id']]
            if k['id'] == 'noga-plytowa' and c['id'] == 'biodro': c['traj'][3] = 1900
        r['ciecia'] = [{'id': c['id'], 'gniazdo': c['gniazdo'], 'rodzaj': c['rodzaj'], 'trojkaty': c['traj'], 'spodziewane_trojkaty': spod(c['traj'][:3]) + [c['traj'][3] if k['id'] in WSPOLNY4 else spod(c['traj'])[3]], 'partia': f"K{c['partia']}"} for c in cs]
        if k['id'] == 'noga-plytowa': r['poziomy']['na-miare']['trojkaty'] = 540; r['poziomy']['na-miare']['uzyj_karty_dla_ciecia'] = 'biodro'
    r['trojkaty'] = {'poziomy_1_4': [r['poziomy'][p]['trojkaty'] for _, p, _ in POZ], 'pewnosc': k['pewnosc'], 'narzut': nar, 'usuwa_zdrowej_siatki': k['usuwa']}
    r['trojkaty']['spodziewane_trojkaty'] = [x if r['poziomy'][p].get('uzyj_karty') and i == 3 else y for i, (p, x, y) in enumerate(zip([p for _, p, _ in POZ], r['trojkaty']['poziomy_1_4'], spod(r['trojkaty']['poziomy_1_4'])))]
    r['trojkaty']['wersje_poziom_2'] = lod(r['trojkaty']['spodziewane_trojkaty'][1], prot, prog, rys)
    if rys: r['trojkaty']['daleko'] = 'kolor wierzchołków w miejscu rysunku'
    r['widocznosc'] = {'3m': 'slabo' if k['id'] in ('oko-soczewka','plytki-podskorne','panel-skorny') else 'tak', '10m': z10, '10m_poziom_4': z4,
                       'px_3m': [round(dl/2.62), round(kr/2.62)], 'px_10m': [round(dl/8.74, 1), round(kr/8.74, 1)], 'znak_z_10m': k.get('co10', 'widać dopiero z 3 m i w rozmowie'),
                       'moze_zniknac_od_m': prog}
    r['wykluczenia'] = [{'id': w, 'zakres': zakres(k, by[w])} for w in ids if w in wyk[k['id']]]
    if k.get('wymaga'): r['wymaga_jednego_z'] = k['wymaga']
    u = k['ubr']; r['ubrania'] = {'wyklucza': u.get('wyklucza', []), 'zakrywa': u.get('zakrywa', []), 'wyciecie': u.get('wyciecie', []), 'przesuwa': u.get('przesuwa', []), 'miejsca_ciecia': CIECIA.get(k['id'], [])}
    if k.get('rekaw'): r['ubrania']['rekaw'] = k['rekaw']
    if k.get('nogawka'): r['ubrania']['nogawka'] = k['nogawka']
    if k.get('czynn'): r['czynnosci'] = k['czynn']
    r['zawody'] = k['zawody']; r['powod'] = k['powod']; r['swiatlo'] = k.get('swiatlo', 'brak'); r['wymaga_silnika'] = k.get('wymaga_silnika', False)
    if k.get('atlas'): r['atlas'] = k['atlas']
    r['partia'] = f"K{k['partia']}"; r['zrodla'] = k['zr']
    v = r['trojkaty']['wersje_poziom_2']
    if prot: assert v['L3'] >= 40, ('proteza znika', r['id'], v)
    if v['L0'] and v['L3'] == 0: assert prog is not None and prog <= 45, ('znika za wcześnie', r['id'], v, prog)
    if g == 'reka': assert max(r['trojkaty']['spodziewane_trojkaty'] + [t for c in r.get('ciecia', []) for t in c['spodziewane_trojkaty']]) <= 4000, ('ręka ponad limit', r['id'], r['trojkaty'])
    out.append(r)
PARTIE = {
 'K0': ('Szkielet: katalog mods/, schemat karty, łączenie poziomów, gniazda z dwóch ciał, atlas, pozy, pomiar, wypiek L1–L3', '', 'nic; Blender tylko do sprawdzenia wypieku'),
 'K1': ('Pokaz: noga, głowa, plecy', 'cięcie nogi i nogawka, płyta na czaszce, rama na ubraniu', 'K0'),
 'K1b': ('Druga noga, grzebień, bęben', 'rura nośna, żebra, bęben narzędzi', 'K1; dłoń z próby poziomów'),
 'K2': ('Głowa z kodu próby v2', 'płyta po powierzchni ciała', 'K0'),
 'K2b': ('Plecy, bark, antena', 'segmenty, płyta na obojczyku', 'K2'),
 'K3': ('Dłoń, palce, karwasz', 'kołnierz nadgarstka, palce', 'K0'),
 'K3b': ('Dłonie bez pełnych palców', 'szczypce, hak', 'K3'),
 'K4': ('Stopa, podudzie, orteza', 'płyta z otwartym tyłem, listwa na ubraniu', 'K1'),
 'K5': ('Oko i nos', 'oprawa oka, wkłady w nozdrzach', 'K2'),
 'K5b': ('Słuch, krtań, porty', 'małe porty', 'K2'),
 'K6': ('Osprzęt i gniazda na skroni', 'osprzęt na szynie', 'K2, K5b'),
 'K6b': ('Szyja, łata, czujnik', 'pierścienie szyi, rysunek na skórze', 'K5b'),
 'K7': ('Dwie ręce od łokcia', 'zamknięty bęben łokcia, próba siłownika na wagach', 'K3'),
 'K7b': ('Listwy, walec, cięgno', 'listwy, lej z taśmą', 'K7, K3b'),
 'K8': ('Nogi od kolana', 'zamknięty bęben kolana', 'K1, K4'),
 'K9': ('Bark', 'naramiennik na obojczyku, odstęp od ciała', 'K7'),
 'K10': ('Poziom 4 z siatki ciała', 'droga z ciała, ton skóry osoby', 'K0; dopełnia K1b, K7 i K9'),
 'K11': ('Tułów: wycięcia w ubraniu', 'pola na mostku, boku i łopatkach', 'K2b'),
 'K11b': ('Rzeczy na ubraniu i pokrowce', 'części na ubraniu', 'K2b'),
 'K12': ('Trudne kończyny', 'pierścienie z wagami mieszanymi, misa biodra', 'K9, K10'),
 'K13': ('Skóra, która świeci', 'świecenie z wierzchołków w plikach postaci', 'zmiana w pakiecie renderera'),
 'K13b': ('Laska i kula', 'poza chodu z podporą', 'zmiana w `rnd/crowd-pose.ts` i klipach'),
 'K14': ('Twarz na głowie B', 'kształty twarzy na sztywnej części', 'głowa B i jej kształty'),
 'K15': ('Złożenie: osiem osób z kart, wpięcie w generator', '', 'K1–K11b; bez pozycji'),
}
lp = defaultdict(list); lc = defaultdict(list)
for r in out:
    lp[r['partia']].append(r['id'])
    for c in r.get('ciecia', []):
        if c['partia'] != r['partia']: lc[c['partia']].append(f"{r['id']}/{c['id']}")
assert sum(map(len, lp.values())) == len(out) and set(lp) <= set(PARTIE) and set(lc) <= set(PARTIE)
assert max(map(len, lp.values())) <= 4, 'partia ponad 4 pozycje'
partie = [{'id': p, 'nazwa': a, 'nowa_konstrukcja': b, 'zalezy_od': c, 'pozycje': lp[p], 'drugie_ciecia': lc[p]} for p, (a, b, c) in PARTIE.items()]
# --- biblioteka: L0-L3 wszystkich poziomów i cięć; 40 B na trójkąt po kwantyzacji (P/katalog/projekt-technika.md, rozdz. 8: 5366 trójkątów = 213 KB)
suma = lambda t, r: sum(lod(t, r['rodzaj'].startswith('proteza'), r['widocznosc']['moze_zniknac_od_m'], False).values())
tri_mod = 0
for r in out:
    listy = [c['spodziewane_trojkaty'] for c in r['ciecia']] if 'ciecia' in r else [r['trojkaty']['spodziewane_trojkaty']]
    for l in listy:
        l = l[:1] if r['poziomy_rozni'] == 'wykonczenie' else l[:3] if r['id'] in WSPOLNY4 else l
        tri_mod += sum(suma(t, r) for t in l)
MOD = {'glowy': (24, 3500), 'fryzury': (24, 2500), 'ciala': (4, 3000), 'gory': (16, 2000*1.15), 'doly': (10, 1200*1.15), 'buty': (8, 800)}
tri_osoby = round(sum(n*t for n, t in MOD.values()) * (10500+4000+1200+400)/10500)
mb = lambda t: round(t*40/1e6, 1)
BIB = {'zalozenie': 'trójkąty modułów to szacunek autora katalogu; 40 B na trójkąt z próby ręki', 'moduly_L0': {a: {'sztuk': n, 'trojkaty_L0': round(t)} for a, (n, t) in MOD.items()}, 'moduly_trojkaty_L0_L3': tri_osoby, 'moduly_MB': mb(tri_osoby), 'modyfikacje_trojkaty_L0_L3': tri_mod, 'modyfikacje_MB': mb(tri_mod)}
nb = sum(r['poziomy_rozni'] == 'bryla' for r in out)
kat = {'wersja': 2, 'data': '2026-12-22', 'stan': 'projekt, nic nie zbudowane; liczby trójkątów i czytelność to szacunki, poza oznaczonymi próbami',
 'liczba_pozycji': len(out), 'liczba_wersji_poziomu': len(out)*4 - len(WSPOLNY4), 'liczba_roznych_bryl': nb*4 - len(WSPOLNY4) + len(MATERIAL), 'liczba_kart_rysunkowych': sum(r['poziomy_rozni'] == 'rysunek' for r in out),
 'miejsca_ciecia_ubran': MIEJSCA, 'biblioteka': BIB, 'postacie_nazwane': NAZWANI,
 'jednostki': 'mm; piksele dla 1920 px szerokości i 80° pola widzenia; L i P to strony ciała',
 'poziomy': [{'numer': int(n), 'id': p, 'nazwa': nm} for n, p, nm in POZ],
 'limity': {'osoba_nazwana_trojkaty': 20000, 'osoba_nazwana_z_cala_reka': 24000, 'reka_trojkaty': 4000, 'materialy': 5,
   'tlum': {'duze': 1, 'srednie': 2, 'drobne': 2, 'zestawy': ['1 duża i do 2 drobnych', '1 średnia i do 2 drobnych', '2 średnie i 1 drobna (najwyżej 1 osoba na 20)'], 'swiecace': 1, 'elementy_trojkaty_L0': 1200},
   'nazwany': {'duze': 2, 'srednie': 3, 'drobne': 4, 'swiecace': 1, 'elementy_trojkaty_L0': 2500, 'wyjatek': 'kręgosłup w geometrii do 5500 zamiast innych elementów'},
   'wersje_modyfikacji_max': {'L1': 1400, 'L2': 350, 'L3': 110}, 'ponizej_18_lat': 'bez pozycji z katalogu'},
 'partie': partie, 'pozycje': out,
 'rezerwa': [{'id': a, 'powod': b} for a, b in [('lokiec-krazkowy','bęben 64 mm ginie pod rękawem, ten sam pomysł robi kolano-krazkowe'),('przodostopie-listwowe','z 3 m nie do odróżnienia od stopy płytowej, a but ją zakrywa'),('filtr-szyjny','szczeliny 30 mm nieczytelne, rolę przejmuje krtan-glosnia'),('zebra-listwy','widoczne tylko w rozciętej bluzie, ręka wchodzi w kolizję'),('przewod-do-pasa','próba pokazała rozciąganie 2,1–2,9 raza, wróci z kośćmi J_Sec u postaci nazwanych')]]}
json.dump(kat, open(OUT + '/katalog.json', 'w'), ensure_ascii=False, indent=1)
# --- tabele do md
T = []
PLN = {'dlugie-wlosy':'długie włosy','helm':'hełm','szal-golf':'szal i golf','dlugi-rekaw':'długi rękaw','dlugie-spodnie':'długie spodnie','spodnica':'spódnica','rekawiczka':'rękawiczka','plecy-bluzy':'plecy bluzy',
 'technik-tessen':'technik Tessen','technik-sieci':'technik sieci','pracownik-kagami':'pracownik Kagami','gosc-z-wieniawy':'gość z Wieniawy','pielegniarka':'pielęgniarka','urzednik':'urzędnik','scena':'ludzie sceny'}
pl = lambda x: PLN.get(x, x)
cap = lambda x: x[:1].upper() + x[1:]
nm = {'reka':'Ręka','noga':'Noga','glowa':'Głowa','szyja':'Szyja','tulow':'Tułów i udo','skora':'Skóra','noszone':'Rzeczy noszone'}
KL = {'duza':'duża','srednia':'średnia','drobna':'drobna'}; ZZ = {'tak':'tak','slabo':'słabo','nie':'nie'}
n = 0
for g, t in nm.items():
    rs = [r for r in out if r['grupa'] == g]
    T.append(f"### {t} ({len(rs)})\n")
    for r in rs:
        n += 1; ci = ''
        if 'ciecia' in r: ci = ' Cięcia: ' + '; '.join(f"{c['id']} ({'/'.join(map(str, c['trojkaty']))}, {c['partia']})" for c in r['ciecia']) + '.'
        u = r['ubrania']; ub = '; '.join(f"{a}: {', '.join(map(pl, u[b]))}" for a, b in (('wyklucza','wyklucza'),('zakrywa ją','zakrywa'),('wycięcie w','wyciecie'),('odsuwa','przesuwa')) if u[b]) or 'pasuje do każdego'
        if 'nogawka' in u: ub += f"; nogawka: {u['nogawka']}"
        if 'rekaw' in u: ub += f"; rękaw: {u['rekaw']}"
        if u['miejsca_ciecia']: ub += '; cięcie: ' + ', '.join('`'+x+'`' for x in u['miejsca_ciecia'])
        P = r['poziomy']; w = r['widocznosc']
        T.append(f"**{n}. `{r['id']}`, {r['nazwa']['pl']} / {r['nazwa']['en']}.** {cap(r['rodzaj'])}, {RODZ[r['rodzina']]}, {KL[r['klasa']]}, {r['partia']}. {cap(r['miejsce'])}; {r['strona']}.  ")
        T.append(r['opis'] + (' Warianty: ' + '; '.join(r['warianty']) + '.' if r.get('warianty') else '') + ci + '  ')
        T.append('Poziomy: ' + ' '.join(f"**{i}** {P[p]['cecha']}{';' if i != '4' else '.'}" for i, p, _ in POZ) + '  ')
        T.append(f"Trójkąty {'/'.join(map(str, r['trojkaty']['poziomy_1_4']))} ({r['trojkaty']['pewnosc']})" + (f", spodziewane {'/'.join(map(str, r['trojkaty']['spodziewane_trojkaty']))}" if r['trojkaty']['narzut'] > 1 else '') + f". Z 10 m: {ZZ[w['10m']]}, poziom 4 {ZZ[w['10m_poziom_4']]} ({w['znak_z_10m']}). Ubranie: {ub}." + (f" Czynności: {'; '.join(r['czynnosci'])}." if r.get('czynnosci') else '') + (f" Światło: {r['swiatlo']}." if r['swiatlo'] != 'brak' else '') + '  ')
        T.append(f"Kto: {', '.join(map(pl, r['zawody']))}. Powód: {r['powod']}.\n")
TP = ['| Partia | Treść | Pozycje | Nowa konstrukcja | Potrzebuje |', '|---|---|---|---|---|']
for p in partie:
    poz = ', '.join(f"`{x}`" for x in p['pozycje']) + (('; drugie cięcia: ' if p['pozycje'] else '') + ', '.join(f"`{x}`" for x in p['drugie_ciecia']) if p['drugie_ciecia'] else '')
    TP.append(f"| **{p['id']}** ({len(p['pozycje'])}) | {p['nazwa']} | {poz or 'brak'} | {p['nowa_konstrukcja'] or 'brak'} | {p['zalezy_od']} |")
TW = ['| Pozycja | Nie łączy się z (z = zawsze, s = ta sama strona) |', '|---|---|']
for r in out:
    if r['grupa'] in ('noga','reka') : continue
    if r['wykluczenia']: TW.append(f"| `{r['id']}` | {', '.join('`'+w['id']+'` '+('z' if w['zakres']=='zawsze' else 's') for w in r['wykluczenia'])} |")
TN = ', '.join(f"{n['postac']} `{n['pozycja']}` poziom {n['poziom']} ({n['uwaga']})" if n['pozycja'] else f"{n['postac']} {n['uwaga']}" for n in NAZWANI)
for n in NAZWANI: assert n['pozycja'] is None or n['pozycja'] in by
if __name__ == '__main__':
    md = open(__file__.rsplit('/',1)[0] + '/katalog.szablon.md').read() if len(sys.argv) < 2 else ''
    if md:
        stat = {'@BRYL@': kat['liczba_roznych_bryl'], '@MBO@': str(BIB['moduly_MB']).replace('.', ','), '@MBM@': str(BIB['modyfikacje_MB']).replace('.', ','), '@NAZWANI@': TN, '@MIEJSCA@': '; '.join(f'`{a}` ({b})' for a, b in MIEJSCA.items()), '@N@': len(out), '@W@': kat['liczba_wersji_poziomu'], '@KARTY@': '\n'.join(T), '@PARTIE@': '\n'.join(TP), '@WYK@': '\n'.join(TW)}
        for a, b in stat.items(): md = md.replace(a, str(b))
        assert '@' not in re.sub(r'`[^`]*`|https?://\S+', '', md), 'zostal znacznik'
        open(OUT + '/katalog.md', 'w').write(md)
    print('pozycji', len(out), 'rodzaje', Counter(r['rodzaj'] for r in out), 'klasy', Counter(r['klasa'] for r in out), 'grupy', Counter(r['grupa'] for r in out))
    print('z10', Counter(r['widocznosc']['10m'] for r in out), 'p4', Counter(r['widocznosc']['10m_poziom_4'] for r in out), 'rodziny', Counter(r['rodzina'] for r in out))
    print('duże w partii 1', [ (r['id'],r['klasa'],r['trojkaty']['poziomy_1_4']) for r in out if r['partia']=='K1'])
    zaw = defaultdict(list)
    for r in out:
        for z in r['zawody']: zaw[z].append((r['id'], r['klasa']))
    print({z: (len(v), sum(c == 'duza' for _, c in v)) for z, v in zaw.items()})
    print('biblioteka', BIB, 'różnych brył', kat['liczba_roznych_bryl'])

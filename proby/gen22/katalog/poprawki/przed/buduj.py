# Składa katalog.json i tabele do katalog.md z danych kart. Uruchom: python3 buduj.py
import json, re, sys
from collections import Counter, defaultdict
from dane_konczyny import KARTY
import dane_elementy
OUT = __file__.rsplit('/', 2)[0]
NOGA = {k['id'] for k in KARTY if re.match(r'(stopa|noga|kolano|orteza)', k['id'])}
RODZ = {'blok':'Blok','zebro':'Żebro','resor':'Resor','imadlo':'Imadło','rewolwer':'Rewolwer','powloka':'Powłoka','ciegno':'Cięgno','harmonia':'Harmonia','port':'Port','oprawa':'Oprawa','rysunek':'Rysunek'}
POZ = [('1','odzysk','z odzysku'),('2','seryjny','seryjny'),('3','sluzbowy','służbowy'),('4','na-miare','na miarę')]
Z10_4 = {**dict.fromkeys(['noga-ploza','noga-kolek','noga-zebrowa','gniazdo-barku','chwytak-trojpalczasty','stelaz-plecowy','obrecz-szyi'],'tak'),
         **dict.fromkeys(['panel-skroni','pokrywa-ciemienia','plyta-oczodolu','plyta-barku','karwasz-plytowy','kolano-krazkowe','zuchwa','chlodnica-lopatkowa','klapa-mostka','filtr-krwi','krtan-glosnia','porty-karku','wtyk-glowny','pole-gniazd','lata-skory','sciezki','dlon-zebrowa','antena'],'nie')}
WSPOLNY4 = {'reka-plytowa':'reka-powlokowa','noga-plytowa':'noga-powlokowa'}
ids = [k['id'] for k in KARTY]; by = {k['id']: k for k in KARTY}
assert len(set(ids)) == len(ids)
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
def lod(t, duza): return {'L0': t, 'L1': min(round(t*.45/10)*10, 1400), 'L2': min(round(t*.15/10)*10, 350), 'L3': min(round(t*.05/10)*10, 110) if duza else 0}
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
    z4 = Z10_4.get(k['id'], 'slabo' if z10 != 'nie' else 'nie')
    r = {'id': k['id'], 'nazwa': {'pl': k['pl'], 'en': k['en']}, 'grupa': g, 'rodzaj': k['rodzaj'], 'miejsce': k['miejsce'],
         'gniazdo': k['gniazdo'], 'strona': k['strona'], 'kosci': k['kosci'], 'rodzina': k['rodzina'], 'nosnik': k['nosnik'], 'klasa': kl,
         'swiadomy_drobiazg': drob, 'opis': k['opis'], 'staw': k['staw'], 'wymiar_znaku_mm': [dl, kr]}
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
        r['ciecia'] = [{'id': c['id'], 'gniazdo': c['gniazdo'], 'rodzaj': c['rodzaj'], 'trojkaty': c['traj'], 'partia': f"K{c['partia']}"} for c in cs]
        if k['id'] == 'noga-plytowa': r['poziomy']['na-miare']['trojkaty'] = 540; r['poziomy']['na-miare']['uzyj_karty_dla_ciecia'] = 'biodro'
    r['trojkaty'] = {'poziomy_1_4': [r['poziomy'][p]['trojkaty'] for _, p, _ in POZ], 'pewnosc': k['pewnosc'], 'usuwa_zdrowej_siatki': k['usuwa'], 'wersje_poziom_2': lod(k['traj'][1], duza)}
    r['widocznosc'] = {'3m': 'slabo' if k['id'] in ('oko-soczewka','plytki-podskorne','panel-skorny') else 'tak', '10m': z10, '10m_poziom_4': z4,
                       'px_3m': [round(dl/2.62), round(kr/2.62)], 'px_10m': [round(dl/8.74, 1), round(kr/8.74, 1)], 'znak_z_10m': k.get('co10', 'widać dopiero z 3 m i w rozmowie'),
                       'moze_zniknac_od_m': None if duza or prot else round(dl/1.75)}
    r['wykluczenia'] = [{'id': w, 'zakres': zakres(k, by[w])} for w in ids if w in wyk[k['id']]]
    if k.get('wymaga'): r['wymaga_jednego_z'] = k['wymaga']
    u = k['ubr']; r['ubrania'] = {'wyklucza': u.get('wyklucza', []), 'zakrywa': u.get('zakrywa', []), 'wyciecie': u.get('wyciecie', []), 'przesuwa': u.get('przesuwa', [])}
    if k.get('rekaw'): r['ubrania']['rekaw'] = k['rekaw']
    if k.get('nogawka'): r['ubrania']['nogawka'] = k['nogawka']
    if k.get('czynn'): r['czynnosci'] = k['czynn']
    r['zawody'] = k['zawody']; r['powod'] = k['powod']; r['swiatlo'] = k.get('swiatlo', 'brak'); r['wymaga_silnika'] = k.get('wymaga_silnika', False)
    if k.get('atlas'): r['atlas'] = k['atlas']
    r['partia'] = f"K{k['partia']}"; r['zrodla'] = k['zr']
    out.append(r)
PARTIE = {
 'K0': ('Szkielet: katalog mods/, schemat karty, łączenie poziomów, gniazda z dwóch ciał, atlas, pozy, pomiar', '', 'nic; bez Blendera'),
 'K1': ('Pokaz: cztery sylwetki i głowa', 'cięcie nogi, nogawka, bęben, płyta na czaszce', 'K0; dłoń z próby poziomów'),
 'K2': ('Głowa, kark i plecy z kodu próby v2', 'płyta po powierzchni ciała, segmenty', 'K0'),
 'K3': ('Dłonie i karwasz', 'kołnierz nadgarstka, palce, szczęki', 'K0'),
 'K4': ('Stopa, podudzie, orteza', 'płyta z otwartym tyłem, listwa na ubraniu', 'K1'),
 'K5': ('Twarz i szyja', 'oprawa oka, małe porty', 'K2'),
 'K6': ('Osprzęt, szyja, skóra', 'osprzęt na szynie, pierścienie szyi, rysunek na skórze', 'K2, K5'),
 'K7': ('Ręce od łokcia', 'zamknięty bęben łokcia, próba siłownika na wagach', 'K3'),
 'K8': ('Nogi od kolana', 'zamknięty bęben kolana', 'K1, K4'),
 'K9': ('Bark', 'naramiennik na obojczyku, odstęp od ciała', 'K7'),
 'K10': ('Poziom 4 z siatki ciała', 'droga z ciała, ton skóry osoby', 'K0; dopełnia K1, K7 i K9'),
 'K11': ('Tułów, udo, pokrowce', 'wycięcia w ubraniu, części na ubraniu', 'K2'),
 'K12': ('Trudne kończyny', 'pierścienie z wagami mieszanymi, misa biodra', 'K9, K10'),
 'K13': ('Skóra, która świeci', 'świecenie z wierzchołków w plikach postaci', 'zmiana w pakiecie renderera'),
 'K14': ('Twarz na głowie B', 'kształty twarzy na sztywnej części', 'głowa B i jej kształty'),
 'K15': ('Złożenie: wersje L1–L3, osiem osób z kart, wpięcie w generator', '', 'K1–K11; bez pozycji'),
}
lp = defaultdict(list); lc = defaultdict(list)
for r in out:
    lp[r['partia']].append(r['id'])
    for c in r.get('ciecia', []):
        if c['partia'] != r['partia']: lc[c['partia']].append(f"{r['id']}/{c['id']}")
assert sum(map(len, lp.values())) == len(out) and set(lp) <= set(PARTIE)
partie = [{'id': p, 'nazwa': a, 'nowa_konstrukcja': b, 'zalezy_od': c, 'pozycje': lp[p], 'drugie_ciecia': lc[p]} for p, (a, b, c) in PARTIE.items()]
kat = {'wersja': 1, 'data': '2026-12-22', 'stan': 'projekt, nic nie zbudowane; liczby trójkątów i czytelność to szacunki, poza oznaczonymi próbami',
 'liczba_pozycji': len(out), 'liczba_wersji_poziomu': len(out)*4 - len(WSPOLNY4),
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
        u = r['ubrania']; ub = '; '.join(f"{a}: {', '.join(map(pl, u[b]))}" for a, b in (('wyklucza','wyklucza'),('zakrywa ją','zakrywa'),('wymaga wycięcia','wyciecie'),('odsuwa','przesuwa')) if u[b]) or 'pasuje do każdego'
        if 'nogawka' in u: ub += f"; nogawka: {u['nogawka']}"
        if 'rekaw' in u: ub += f"; rękaw: {u['rekaw']}"
        P = r['poziomy']; w = r['widocznosc']
        T.append(f"**{n}. `{r['id']}`, {r['nazwa']['pl']} / {r['nazwa']['en']}.** {cap(r['rodzaj'])}, {RODZ[r['rodzina']]}, {KL[r['klasa']]}, {r['partia']}. {cap(r['miejsce'])}; {r['strona']}.  ")
        T.append(r['opis'] + (' Warianty: ' + '; '.join(r['warianty']) + '.' if r.get('warianty') else '') + ci + '  ')
        T.append('Poziomy: ' + ' '.join(f"**{i}** {P[p]['cecha']}{';' if i != '4' else '.'}" for i, p, _ in POZ) + '  ')
        T.append(f"Trójkąty {'/'.join(map(str, r['trojkaty']['poziomy_1_4']))} ({r['trojkaty']['pewnosc']}). Z 10 m: {ZZ[w['10m']]}, poziom 4 {ZZ[w['10m_poziom_4']]} ({w['znak_z_10m']}). Ubranie: {ub}." + (f" Czynności: {'; '.join(r['czynnosci'])}." if r.get('czynnosci') else '') + (f" Światło: {r['swiatlo']}." if r['swiatlo'] != 'brak' else '') + '  ')
        T.append(f"Kto: {', '.join(map(pl, r['zawody']))}. Powód: {r['powod']}.\n")
TP = ['| Partia | Treść | Pozycje | Nowa konstrukcja | Potrzebuje |', '|---|---|---|---|---|']
for p in partie:
    poz = ', '.join(f"`{x}`" for x in p['pozycje']) + (('; drugie cięcia: ' if p['pozycje'] else '') + ', '.join(f"`{x}`" for x in p['drugie_ciecia']) if p['drugie_ciecia'] else '')
    TP.append(f"| **{p['id']}** ({len(p['pozycje'])}) | {p['nazwa']} | {poz or 'brak'} | {p['nowa_konstrukcja'] or 'brak'} | {p['zalezy_od']} |")
TW = ['| Pozycja | Nie łączy się z (z = zawsze, s = ta sama strona) |', '|---|---|']
for r in out:
    if r['grupa'] in ('noga','reka') : continue
    if r['wykluczenia']: TW.append(f"| `{r['id']}` | {', '.join('`'+w['id']+'` '+('z' if w['zakres']=='zawsze' else 's') for w in r['wykluczenia'])} |")
if __name__ == '__main__':
    md = open(__file__.rsplit('/',1)[0] + '/katalog.szablon.md').read() if len(sys.argv) < 2 else ''
    if md:
        stat = {'@N@': len(out), '@W@': kat['liczba_wersji_poziomu'], '@KARTY@': '\n'.join(T), '@PARTIE@': '\n'.join(TP), '@WYK@': '\n'.join(TW)}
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
    print('x1,4 ponad 4000:', [(r['id'], [round(t*1.4) for t in (r['ciecia'][-1]['trojkaty'] if 'ciecia' in r else r['trojkaty']['poziomy_1_4'])]) for r in out if max((r['ciecia'][-1]['trojkaty'] if 'ciecia' in r else r['trojkaty']['poziomy_1_4']))*1.4 > 4000])

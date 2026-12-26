import sys
p=sys.argv[1]+'/scalenie/buduj.py'; s=open(p).read()
def z(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
z("import dane_elementy\n","import dane_elementy\nfrom dane_wspolne import *\n")
z("'antena'],'nie')}","'antena','nos-filtr','czujnik-ramienia'],'nie'), 'laska-kula':'slabo'}")
z("# wykluczenia obustronne\n","""# --- normalizacja: różnice bryły do parametrów, wycięcia tylko w ubraniach z listy miejsc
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
""")
i=s.index("def lod(t, duza)"); j=s.index("\n",i)
s=s[:i]+'''NARZUT = lambda k: 1.0 if k['nosnik'] in ('z ciała', 'rysunek') else 1.4   # próba ręki: 4776 wobec rozpisu 3360 (P/poziomy/tmp/p2.glb)
def lod(t, prot, prog, rysunek):   # t: spodziewane trójkąty L0; prog: metry, od których część może zniknąć (None = nigdy)
    if t == 0: return {'L0': 0, 'L1': 0, 'L2': 0, 'L3': 0}   # sam rysunek: w L2 i L3 zostaje kolor wierzchołków
    r = lambda x: round(x / 10) * 10
    return {'L0': t, 'L1': min(r(t*.45), 1400), 'L2': max(min(r(t*.15), 350), 10), 'L3': 0 if prog is not None and prog <= 45 else max(min(r(t*.05), 110), 40 if prot else 10)}'''+s[j:]
z("    kl = 'drobna' if drob else 'duza' if duza else 'srednia'\n","""    kl = 'drobna' if drob else 'duza' if duza else 'srednia'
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
""")
z("'staw': k['staw'], 'wymiar_znaku_mm': [dl, kr]}","'staw': k['staw'], 'silowniki': SILOWNIKI.get(k['id'], []), 'wymiar_znaku_mm': [dl, kr], 'poziomy_rozni': typ, 'roznica_bryly': roznica}\n    if k['id'] in POZA_L1: r['poza_palcow_L1_L3'] = POZA_L1[k['id']]\n    if k['id'] in STYK: r['styk_z_podloga'] = STYK[k['id']]")
z("'trojkaty': c['traj'], 'partia'","'trojkaty': c['traj'], 'spodziewane_trojkaty': spod(c['traj']), 'partia'")
z("'pewnosc': k['pewnosc'], 'usuwa_zdrowej_siatki': k['usuwa'], 'wersje_poziom_2': lod(k['traj'][1], duza)}","'pewnosc': k['pewnosc'], 'narzut': nar, 'usuwa_zdrowej_siatki': k['usuwa']}\n    r['trojkaty']['spodziewane_trojkaty'] = [x if r['poziomy'][p].get('uzyj_karty') and i == 3 else y for i, (p, x, y) in enumerate(zip([p for _, p, _ in POZ], r['trojkaty']['poziomy_1_4'], spod(r['trojkaty']['poziomy_1_4'])))]\n    r['trojkaty']['wersje_poziom_2'] = lod(r['trojkaty']['spodziewane_trojkaty'][1], prot, prog, rys)\n    if rys: r['trojkaty']['daleko'] = 'kolor wierzchołków w miejscu rysunku'")
z("'moze_zniknac_od_m': None if duza or prot else round(dl/1.75)}","'moze_zniknac_od_m': prog}")
z("'przesuwa': u.get('przesuwa', [])}","'przesuwa': u.get('przesuwa', []), 'miejsca_ciecia': CIECIA.get(k['id'], [])}")
z("    r['partia'] = f\"K{k['partia']}\"; r['zrodla'] = k['zr']\n    out.append(r)\n","""    r['partia'] = f"K{k['partia']}"; r['zrodla'] = k['zr']
    v = r['trojkaty']['wersje_poziom_2']
    if prot: assert v['L3'] >= 40, ('proteza znika', r['id'], v)
    if v['L0'] and v['L3'] == 0: assert prog is not None and prog <= 45, ('znika za wcześnie', r['id'], v, prog)
    if g == 'reka': assert max(r['trojkaty']['spodziewane_trojkaty'] + [t for c in r.get('ciecia', []) for t in c['spodziewane_trojkaty']]) <= 4000, ('ręka ponad limit', r['id'], r['trojkaty'])
    out.append(r)
""")
a=s.index("PARTIE = {"); b=s.index("\n}\n",a)+3
s=s[:a]+'''PARTIE = {
 'K0': ('Szkielet: katalog mods/, schemat karty, łączenie poziomów, gniazda z dwóch ciał, atlas, pozy, pomiar, wypiek L1–L3', '', 'nic; bez Blendera'),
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
'''+s[b:]
z("assert sum(map(len, lp.values())) == len(out) and set(lp) <= set(PARTIE)","assert sum(map(len, lp.values())) == len(out) and set(lp) <= set(PARTIE) and set(lc) <= set(PARTIE)\nassert max(map(len, lp.values())) <= 4, 'partia ponad 4 pozycje'")
z("kat = {'wersja': 1,","""# --- biblioteka: L0-L3 wszystkich poziomów i cięć; 40 B na trójkąt po kwantyzacji (P/katalog/projekt-technika.md, rozdz. 8: 5366 trójkątów = 213 KB)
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
kat = {'wersja': 2,""")
z("'liczba_wersji_poziomu': len(out)*4 - len(WSPOLNY4),","'liczba_wersji_poziomu': len(out)*4 - len(WSPOLNY4), 'liczba_roznych_bryl': nb*4 - len(WSPOLNY4) + len(MATERIAL), 'liczba_kart_rysunkowych': sum(r['poziomy_rozni'] == 'rysunek' for r in out),\n 'miejsca_ciecia_ubran': MIEJSCA, 'biblioteka': BIB, 'postacie_nazwane': NAZWANI,")
z("T.append(f\"Trójkąty {'/'.join(map(str, r['trojkaty']['poziomy_1_4']))} ({r['trojkaty']['pewnosc']}).","T.append(f\"Trójkąty {'/'.join(map(str, r['trojkaty']['poziomy_1_4']))} ({r['trojkaty']['pewnosc']})\" + (f\", spodziewane {'/'.join(map(str, r['trojkaty']['spodziewane_trojkaty']))}\" if r['trojkaty']['narzut'] > 1 else '') + f\".")
z("        if 'rekaw' in u: ub += f\"; rękaw: {u['rekaw']}\"\n","        if 'rekaw' in u: ub += f\"; rękaw: {u['rekaw']}\"\n        if u['miejsca_ciecia']: ub += '; cięcie: ' + ', '.join('`'+x+'`' for x in u['miejsca_ciecia'])\n")
z("('wymaga wycięcia','wyciecie')","('wycięcie w','wyciecie')")
z("            '@WYK@'","            '@WYK@'",0)
z("stat = {'@N@': len(out),","stat = {'@BRYL@': kat['liczba_roznych_bryl'], '@MBO@': str(BIB['moduly_MB']).replace('.', ','), '@MBM@': str(BIB['modyfikacje_MB']).replace('.', ','), '@NAZWANI@': TN, '@MIEJSCA@': '; '.join(f'`{a}` ({b})' for a, b in MIEJSCA.items()), '@N@': len(out),")
z("if __name__ == '__main__':\n","TN = ', '.join(f\"{n['postac']} `{n['pozycja']}` poziom {n['poziom']} ({n['uwaga']})\" if n['pozycja'] else f\"{n['postac']} {n['uwaga']}\" for n in NAZWANI)\nfor n in NAZWANI: assert n['pozycja'] is None or n['pozycja'] in by\nif __name__ == '__main__':\n")
a=s.index("    print('x1,4 ponad 4000:'"); s=s[:a]+"    print('biblioteka', BIB, 'różnych brył', kat['liczba_roznych_bryl'])\n"
open(p,'w').write(s)

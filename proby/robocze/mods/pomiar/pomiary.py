"""Wszystkie pomiary partii: `python3 mods/pomiar/pomiary.py` zapisuje `raport.json`. Każdy pomiar najpierw na złym przykładzie, który ma paść."""
import copy
import json
import sys

import numpy as np

from warsztat import KARTY, PARTIA, Warsztat, pozy, polacz  # pierwszy, bo ustawia ścieżki
import geometria as g  # noqa: E402
import scena  # noqa: E402
import widok  # noqa: E402

LIMIT = ((1., None), (.45, 1400), (.15, 350), (.05, 110))
WZOR = polacz.POZIOMY[1]


def wynik(ok, **k):
    return dict(zdany=bool(ok), **k)


def czysta(w, kto):
    return scena.Scena(w.czysta(kto))


def katalog():
    return {k['id']: k for k in json.loads((PARTIA.parent / 'katalog.json').read_text())['pozycje']}


def trojkaty(w):
    out, kat = {}, katalog()
    for i in KARTY:
        k = polacz.wczytaj('karty', i)['poziomy']
        dol = 40 if i == 'noga-ploza' else 10
        for p in polacz.POZIOMY:
            n = [len(w.buduj(i, p, 'm', v)[0]['T']) for v in range(4)]
            nk = [len(w.buduj(i, p, 'k', v)[0]['T']) for v in range(4)]
            sp = k[p]['spodziewane_trojkaty']
            lim = [max(dol, min(sp * u, m or 1e9)) for u, m in LIMIT]
            out[i + '/' + p] = wynik(all(a <= b + .5 for a, b in zip(n, lim)) and all(a <= b + .5 for a, b in zip(nk, lim)), L0_L3=n, L0_L3_drugie_cialo=nk, limit=[round(x) for x in lim], stosunek_do_rozpisu=round(n[0] / kat[i]['poziomy'][p]['trojkaty'], 2))
    return out


def bryla(w):
    out, kat = {}, katalog()
    for i in KARTY:
        for a, b in ((0, 1), (1, 2)):
            r = kat[i]['roznica_bryly']['%d-%d' % (a + 1, b + 1)]
            x = [g.wymiar(polacz.parametry(i, polacz.POZIOMY[q]), w.buduj(i, polacz.POZIOMY[q])[2], r['parametr'], w.buduj(i, polacz.POZIOMY[q])[0]) for q in (a, b)]
            out['%s %d-%d' % (i, a + 1, b + 1)] = wynik(abs(x[0] - x[1]) >= g.PROGI['bryla_mm'] - .5, wymiar=r['parametr'], zmierzone_mm=[round(v, 1) for v in x], roznica_mm=round(abs(x[0] - x[1]), 1), karta_mm=r['mm'])
    x = [g.wymiar(None, w.buduj(KARTY[0], WZOR)[2], 'szerokosc_mm', w.buduj(KARTY[0], WZOR)[0]) for _ in range(2)]
    out['ZLY: poziom 2 jako 1 i 2'] = wynik(abs(x[0] - x[1]) >= 26, roznica_mm=round(abs(x[0] - x[1]), 1))
    return out


def srodek_gumy(m, G):
    z = m['P'][np.unique(m['T'][m['cz'][m['T'][:, 0]] == m['id'].index('guma')])][:, 2]
    return float(z.min() + z.max()) / 2 - G.kostka[2]


def noga(w, ruch, nowy, zp):
    """`ruch`: klipy gry dzisiaj; `nowy` i `zp`: osoba bez modyfikacji i osoba z płozą w silniku z poprawką `ruch/dociaganie-do-podlogi.patch`."""
    out = {}
    for kto in 'mk':
        zd, o = czysta(w, kto), w.osoby[kto]
        lista = [('kolano %d' % k, g.obroc_kolano(o, k)) for k in (0, 83, 117, 138, 151)]
        lista += [('%s %d' % (n, i), f) for n in ('chod', 'bieg', 'siad', 'kucanie') for i, f in list(enumerate(ruch[kto][n]))[::3]]
        lista += [('%s po poprawce ruchu %d' % (n, i), f) for n in ('chod', 'bieg') for i, f in list(enumerate(zp[kto][n]))[::3]]
        kz = g.kosc_glowna(zd)
        but = zd.p[np.unique(zd.t[np.isin(kz[zd.t], ('J_Bip_L_Foot', 'J_Bip_L_ToeBase')).all(1)])]
        for p in polacz.POZIOMY:
            m, _, G, _, _ = w.buduj(KARTY[0], p, kto)
            ze = scena.Scena(w.ubrana(KARTY[0], p, kto))
            r = g.ploza_przenikanie(zd, ze, lista, .27, G)
            bez = {k: v for k, v in r.items() if k != 'kolano 151'}
            naj = max(bez, key=lambda k: bez[k]['ponad_mm'])
            sp = [sum(v['przebicia_spodnicy'][i] > 0 for v in r.values()) for i in (0, 1)] if 'przebicia_spodnicy' in r[naj] else None
            v = m['P'].astype(float)
            n = kto + '/' + p
            out['przenikanie ' + n] = wynik(bez[naj]['ponad_mm'] <= g.PROGI['zasloniete_mm'], prog='8 mm, bo jedyne miejsce to fałda pod kolanem, zasłonięta udem', najgorzej=dict(poza=naj, **bez[naj]), kolano=[r['kolano %d' % k]['ponad_mm'] for k in (0, 83, 117, 138)], kolano_151_tylko_raport=r['kolano 151']['ponad_mm'], klatki_z_przebita_spodnica_zdrowa_i_ploza=sp, klatek=len(lista))
            sz = g.szczelina_nogi(m, G)
            out['szczelina ' + n] = wynik(sz <= g.PROGI['szczelina_mm'], dziura_mm=sz)
            for kl in ('chod', 'bieg'):
                for nazwa, c in (('dzisiejszy ' + kl, g.chod(zd, ze, ruch[kto][kl])), (kl + ' po poprawce ruchu', g.chod(zd, ze, zp[kto][kl], klatki_zdrowej=nowy[kto][kl]))):
                    out['%s %s' % (nazwa, n)] = wynik(c['styk_od_podlogi_mm'] <= 20 and c['poslizg_mm'] <= max(c['poslizg_zdrowej_lewej_mm'], c['poslizg_zdrowej_prawej_mm']), **c)
            sr = srodek_gumy(m, G)
            wys = abs(sr) * np.tan(np.radians(20)) * 1e3
            st = g.stopien(v, G.kostka)
            out['pochylnia ' + n] = wynik(wys <= 22, prog='22 mm: karta liczy 60 mm x tg 20 stopni = 21,8 mm i zapisuje jako 2 cm', srodek_styku_przed_kostka_mm=round(-sr * 1e3, 1), roznica_wysokosci_styku_mm=round(float(wys), 1), najglebiej_pod_gore_mm=g.podloze(v, G.kostka, 20), nad_podloga_w_dol_mm=g.podloze(v, G.kostka, -20), zdrowy_but_pod_gore_mm=g.podloze(but, G.kostka, 20), zdrowy_but_w_dol_mm=g.podloze(but, G.kostka, -20))
            out['stopien ' + n] = wynik(st['styk_na_stopnicy'] and st['w_podstopien_mm'] == 0, **st)
    par = copy.deepcopy(polacz.parametry(KARTY[0], WZOR))
    for c in par['czesci']:
        for k in ('resor', 'tor_resoru'):
            if isinstance(c.get(k), dict) and 'styk' in c[k]:
                c[k]['styk'] = .120
    m, _, G, _, _ = w.buduj(KARTY[0], None, 'm', par=par)
    sr = srodek_gumy(m, G)
    wys = abs(sr) * np.tan(np.radians(20)) * 1e3
    out['ZLY: styk 120 mm przed kostka'] = wynik(wys <= 22, srodek_styku_przed_kostka_mm=round(-sr * 1e3, 1), roznica_wysokosci_styku_mm=round(float(wys), 1))
    return out


def glowa(w, ruch):
    out = {}
    for kto in 'mk':
        o = w.osoby[kto]
        gl, szyja = ('J_Bip_C_Head',), o.poz['J_Bip_C_Neck']
        for p in polacz.POZIOMY:
            m, _, G, _, _ = w.buduj(KARTY[1], p, kto)
            u = w.ubrana(KARTY[1], p, kto)
            wy, n, gr = g.glowa_wystaje(w_bez(u), m, G)
            out['wystaje %s/%s' % (kto, p)] = wynik(wy <= g.PROGI['glowa_mm'], glowa_ponad_plyta_mm=wy, punktow=n, wierzch_nad_skora_mm=gr)
            sz = g.szczelina_pokrywy(m, G)
            out['szczelina %s/%s' % (kto, p)] = wynik(sz == 0, kierunki_z_dziura_ponad_1_mm=sz, z=72)
            s = scena.Scena(u)
            mod = g._mod(s)
            cel = ~mod & np.array(['Head' not in str(k) and 'Hair' not in str(k) for k in g.kosc_glowna(s)[s.t[:, 0]]])
            z = {}
            for nazwa, os, kat in (('+45', 0, 45), ('-24', 0, -24), ('bok 27', 2, 27), ('bok -27', 2, -27)):
                q = s.poza(g.obroc_kosc(o, gl, os, kat, szyja))[0]
                z[nazwa] = round(float(g.zanurzenie(q[np.unique(s.t[mod])], q, s.t[cel]).max()) * 1e3, 1)
            out['pozy %s/%s' % (kto, p)] = wynik(max(z.values()) <= 1, w_ubraniu_mm=z)
    m, _, G, _, _ = w.buduj(KARTY[1], WZOR)
    gr = g.glowa_wystaje(w_bez(w.ubrana(KARTY[1], WZOR)), m, G)[2]
    z = dict(m, P=m['P'] - (G.k0 * (.005 + gr * 1e-3)).astype(m['P'].dtype))
    wy, _, _ = g.glowa_wystaje(w_bez(w.ubrana(KARTY[1], WZOR)), z, G)
    out['ZLY: wierzch plyty 5 mm w czaszce'] = wynik(wy <= 1, glowa_ponad_plyta_mm=wy)
    return out


def w_bez(o):
    """Osoba z odsuniętymi włosami, ale bez samej modyfikacji."""
    o = copy.copy(o)
    o.prym = [q for q in o.prym if 'Mech' not in q['mat']]
    return o


def plecy(w, ruch):
    out = {}
    for kto in 'mk':
        o = w.osoby[kto]
        lista = [('%s %d' % (n, i), f) for n in ('stanie', 'chod', 'bieg', 'kucanie') for i, f in list(enumerate(ruch[kto][n]))[::3]]
        for p in polacz.POZIOMY:
            m, _, G, _, _ = w.buduj(KARTY[2], p, kto)
            s = scena.Scena(w.ubrana(KARTY[2], p, kto))
            r = g.reka_i_ladunek(s, lista)
            naj = max(r, key=r.get)
            out['rece %s/%s' % (kto, p)] = wynik(r[naj] <= 3, najgorzej=[naj, r[naj]], klatek=len(lista))
            for v in range(3):
                r = g.konce_pasow(w.buduj(KARTY[2], p, kto, v)[0])
                out['konce pasow %s/%s L%d' % (kto, p, v)] = wynik(max(r.values()) <= g.PROGI['pas_mm'], prog='1 mm', szczelina_mm=r)
            r = g.reka_i_ladunek(s, lista[::2], lambda n: n.startswith('poduszk'))
            out['poduszki %s/%s' % (kto, p)] = wynik(max(r.values()) <= 8, prog='8 mm, zasłonięte ramą i plecami', w_rekawie_mm=max(r.values()))
            pas = [i for i, n in enumerate(m['id']) if n.startswith('pas')]
            v, n = m['P'].astype(float), m['N'].astype(float)
            t = m['T'][np.isin(m['cz'][m['T'][:, 0]], pas)]
            q, nn, _ = g.gestosc(v, t, .008)
            cel = s.t[~g._mod(s)]
            d = g.zanurzenie(q, s.p, cel, .03)
            # Tylko strona pasa odwrócona od ciała: spód ma prawo leżeć w dzianinie.
            zew = (nn * (q - [0, 0, .0])).sum(1) - (nn * [0, 1, 0] * q).sum(1) > 0
            out['pasy %s/%s' % (kto, p)] = wynik(d[zew].max() <= .003, wierzch_pasa_pod_ubraniem_mm=round(float(d[zew].max()) * 1e3, 1), udzial_pow_3mm=round(float((d[zew] > .003).mean()), 3))
    return out


def obraz(w, poza):
    out, wer = {}, {}
    st = {k: poza[k]['stanie'][0] for k in 'mk'}
    for i in KARTY:
        cz = {(d, po): widok.obrazy(czysta(w, 'm'), i, d, st['m'], po) for d in (3., 10.) for po in ('dzien', 'noc')}
        ob = {}
        for p in polacz.POZIOMY:
            s = scena.Scena(w.ubrana(i, p))
            for d, pole in zip((3., 10.), widok.POLE[i]):
                x = {po: widok.obrazy(s, i, d, st['m'], po) for po in ('dzien', 'noc')}
                if d == 3.:
                    ob[p] = x['dzien']
                z = {po: widok.zmienione(x[po], cz[d, po]) for po in x}
                ile = sorted(z['dzien'])[-3]
                wolno = i == KARTY[1] and p == polacz.POZIOMY[3] and d == 10.
                out['pole %s/%s %d m' % (i, p, d)] = wynik((ile >= .3 * pole or wolno) and max(z['dzien']) <= 2 * pole, pole_karty_px=pole, dzien_px=z['dzien'], noc_px=z['noc'], trzeci_kierunek=round(ile / pole, 2), najwiecej=round(max(z['dzien']) / pole, 2), **(dict(uwaga='karta pozwala nie widzieć tego z 10 m') if wolno else {}))
        drugi = {p: widok.obrazy(scena.Scena(w.ubrana(i, p, ziarno=7)), i, 3., st['m']) for p in polacz.POZIOMY}
        ten_sam = {p: sum(widok.zmienione(ob[p], drugi[p])) for p in ob}
        szum = max(max(ten_sam.values()), 1)
        for a in range(4):
            for b in range(a + 1, 4):
                x = sum(widok.zmienione(ob[polacz.POZIOMY[a]], ob[polacz.POZIOMY[b]]))
                out['odroznialnosc %s %d-%d' % (i, a + 1, b + 1)] = wynik(x >= 3 * szum, px_8_kierunkow=x, dwa_egzemplarze_px=szum, razy=round(x / szum, 1))
        out['ZLY: poziom 2 jako 1 i 2, ' + i] = wynik(sum(widok.zmienione(ob[WZOR], ob[WZOR])) >= 3 * szum, px_8_kierunkow=0)
        for p in polacz.POZIOMY:
            sc = [scena.Scena(w.ubrana(i, p, wersja=v)) for v in range(4)]
            for v, odl in enumerate(widok.PROGI_WERSJI):
                sk = [round(widok.skok(widok.maska(sc[v], i, a, odl, st['m']), widok.maska(sc[v + 1], i, a, odl, st['m'])), 2) for a in widok.KIERUNKI]
                wer['%s/%s L%d-L%d %d m' % (i, p, v, v + 1, odl)] = wynik(max(sk) <= 1., skok_px=max(sk), kierunki_px=sk)
    s2, s3 = scena.Scena(w.ubrana(KARTY[0], WZOR, wersja=2)), scena.Scena(w.ubrana(KARTY[0], WZOR, wersja=3))
    li = s3.osoba.prym[-1]['id'].index('listwa')
    on = ~(g._mod(s3) & (s3.cz == li))
    s3.t, s3.mat, s3.m, s3.cz, s3.nakladka = s3.t[on], s3.mat[on], s3.m[on], s3.cz[on], s3.nakladka[on]
    x = max(widok.skok(widok.maska(s2, KARTY[0], a, 45., st['m']), widok.maska(s3, KARTY[0], a, 45., st['m'])) for a in widok.KIERUNKI)
    wer['ZLY: L3 bez plozy'] = wynik(x <= 1., skok_px=round(x, 2))
    return out, wer


def rozmiar():
    r = json.loads((PARTIA / 'glb' / 'rozmiary.json').read_text())
    bt = {i: round(sum(v['siatka_b'] for k, v in r['m'].items() if k.startswith(i)) / sum(v['trojkaty'] for k, v in r['m'].items() if k.startswith(i)), 1) for i in KARTY}
    siatki = sum(v['siatka_b'] for v in r['m'].values())
    atl, mb = 1024 * 1024 * 4 * 4 / 3, 2 ** 20
    return dict(bajty_na_trojkat=bt, bajty_na_trojkat_razem=round(siatki / sum(v['trojkaty'] for v in r['m'].values()), 1), katalog_zaklada=40, pliki_partii_kB=round((sum(v['bajty'] for v in r['m'].values()) + r['atlas_b']) / 1e3, 1), atlas_png_kB=round(r['atlas_b'] / 1e3, 1),
                pamiec_MiB=dict(siatki_12_wersji_L0_L3=round(siatki / mb, 2), atlas_bez_kompresji=round(atl / mb, 2), atlas_KTX2=round(atl / 4 / mb, 2), telefon_obsada_512px_90_MiB=round(90 + siatki / mb + atl / mb, 1), telefon_obsada_KTX2_75_MiB=round(75 + siatki / mb + atl / 4 / mb, 1), prog_telefonu=100))


def main(co=None):
    w, ruch, poza = Warsztat(('m', 'k')), pozy('ruch.json'), pozy('pozy.json')
    plik = PARTIA / 'raport.json'
    r = json.loads(plik.read_text()) if plik.exists() else {}
    kroki = dict(trojkaty=lambda: trojkaty(w), roznica_bryly=lambda: bryla(w), noga=lambda: noga(w, ruch, *(pozy('ruch-n.json', x) for x in ('', 'noga-ploza-seryjny'))), glowa=lambda: glowa(w, ruch), plecy=lambda: plecy(w, ruch), rozmiar=rozmiar)
    for k, f in kroki.items():
        if not co or k in co:
            r[k] = f()
    if not co or 'obraz' in co:
        r['obraz'], r['zmiana_wersji'] = obraz(w, poza)
    zle = {'%s: %s' % (a, b): v for a, d in r.items() if isinstance(d, dict) for b, v in d.items() if isinstance(v, dict) and v.get('zdany') is False}
    r['niezdane'] = sorted(k for k in zle if 'ZLY' not in k)
    r['zle_przyklady_ktore_padly'] = sorted(k for k in zle if 'ZLY' in k)
    r['zle_przyklady_ktore_przeszly'] = sorted('%s: %s' % (a, b) for a, d in r.items() if isinstance(d, dict) for b, v in d.items() if 'ZLY' in b and v['zdany'])
    plik.write_text(json.dumps(r, indent=1, ensure_ascii=False))
    print(len(zle), 'niezdanych razem ze złymi przykładami'), print('\n'.join(r['niezdane'])), print(r['zle_przyklady_ktore_padly'], r['zle_przyklady_ktore_przeszly'])


if __name__ == '__main__':
    main(sys.argv[1:])

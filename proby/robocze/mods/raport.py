"""Składa `czas.json` i `raport.md` z `raport.json` i znaczników czasu."""
import datetime as dt
import json

from pathlib import Path

import polacz

W = Path(__file__).resolve().parent.parent
UTC = dt.timezone.utc


def chwila(p):
    return dt.datetime.fromtimestamp(p.stat().st_mtime, UTC).replace(microsecond=0)


def czasy():
    """Runda 1 z jej zapisu, runda 2 ze znaczników czasu."""
    out = [dict(q, runda=1) for q in json.loads((W / 'obiegi' / 'runda1-raport' / 'czas.json').read_text())]
    t = [chwila(W / 'tmp' / n) for n in ('r2start', 'r2bryly', 'r2pomiary')] + [dt.datetime.now(UTC).replace(microsecond=0)]
    for n, a, b in zip(('poprawki brył, pasów i ruchu płozy, z oglądaniem', 'pomiary, testy i poprawki po nich', 'filmy, arkusze, raport (z czekaniem w kolejce)'), t, t[1:]):
        out.append(dict(runda=2, krok=n, poczatek=a.isoformat(), koniec=b.isoformat(), minuty=round((b - a).total_seconds() / 60, 1)))
    (W / 'czas.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
    return out


def tabela(naglowek, wiersze):
    return ['| ' + ' | '.join(naglowek) + ' |', '|' + '---|' * len(naglowek)] + ['| ' + ' | '.join(map(str, w)) + ' |' for w in wiersze] + ['']


def main():
    r, cz = json.loads((W / 'raport.json').read_text()), czasy()
    zm = {k: v for k, v in r['zmiana_wersji'].items() if not k.startswith('ZLY')}
    nog, karty = r['noga'], sorted({k.split('/')[0] for k in r['trojkaty']})
    zak = lambda xs: '%s do %s' % (min(xs), max(xs))
    n = ['# Partia 1, część A: K0, noga z płozą, pokrywa ciemienia, stelaż plecowy', '']
    n += [(W / 'mods' / 'raport-wady.md').read_text().strip(), '', '## Niezdane', '']
    w = []
    for kto, nz in (('m', 'mężczyzna'), ('k', 'kobieta')):
        for kl, kn in (('chod', 'chód'), ('bieg', 'bieg')):
            for wz, jak in (('dzisiejszy %s %s/%s', 'w dzisiejszej grze'), ('%s po poprawce ruchu %s/%s', 'z poprawką ruchu')):
                v = [nog[wz % (kl, kto, p)] for p in polacz.POZIOMY]
                if not all(x['zdany'] for x in v):
                    w.append(('Płoza, %s, %s, %s: styk nad podłogą' % (kn, nz, jak), 'do 20 mm', zak([x['styk_od_podlogi_mm'] for x in v]) + ' mm, mediana ' + zak([x['styk_srodek_podparcia_mm'] for x in v]), 'zdrowa stopa w tym samym klipie do %s mm' % v[0]['zdrowa_od_podlogi_mm']))
    for k in sorted(k for a in ('noga', 'plecy') for k, q in r[a].items() if not q['zdany'] and 'ZLY' not in k and ' po poprawce ruchu ' not in k and 'dzisiejszy' not in k):
        q = nog.get(k) or r['plecy'][k]
        w.append((k, q.get('prog', 'patrz raport.json'), ', '.join('%s %s' % kv for kv in q.items() if isinstance(kv[1], (int, float)) and kv[0] != 'zdany') or str(q.get('najgorzej')), ''))
    for i in karty:
        for v in range(3):
            x = {k: q['skok_px'] for k, q in zm.items() if k.startswith(i) and 'L%d-' % v in k}
            if max(x.values()) > 1:
                w.append(('Zmiana wersji %s, %s m' % (i, (8, 20, 45)[v]), 'do 1 px', '%s px' % zak(x.values()), 'skok w poprzek konturu, najgorszy z 8 kierunków'))
    for i in karty:
        for d in (3, 10):
            x = {k: q for k, q in r['obraz'].items() if k.startswith('pole %s/' % i) and k.endswith(' %d m' % d) and not q['zdany']}
            if x:
                w.append(('Pole znaku %s, %d m, poziomów: %d' % (i, d, len(x)), '30%% do 200%% z %s px' % next(iter(x.values()))['pole_karty_px'], 'trzeci kierunek %s×, największy %s×' % (zak([q['trzeci_kierunek'] for q in x.values()]), zak([q['najwiecej'] for q in x.values()])), 'liczone są wszystkie zmienione piksele, także miejsce po łydce i cały ładunek' if i != karty[1] else 'z odzysku za duża (skóra wygolona wokół), na miarę za dyskretna'))
    n += tabela(('Co', 'Próg', 'Wynik', 'Uwaga'), w)
    n += [(W / 'mods' / 'raport-tekst.md').read_text().split('=====')[0].strip(), '', '## Trójkąty, wersje L0 do L3 (oba ciała tyle samo)', '']
    n += tabela(('Pozycja i poziom', 'Wynik', 'Limit', 'Stosunek do rozpisu', 'Wynik'), [(k, ' / '.join(map(str, q['L0_L3'])), ' / '.join(map(str, q['limit'])), q['stosunek_do_rozpisu'], 'zdany') for k, q in r['trojkaty'].items()])
    z, p = r['rozmiar'], r['rozmiar']['pamiec_MiB']
    n += ['## Rozmiar i pamięć', '', 'Bajty na trójkąt: %s; razem %s (katalog zakłada %s). Pliki partii %s kB, atlas PNG %s kB.' % (', '.join('%s %s' % kv for kv in z['bajty_na_trojkat'].items()), z['bajty_na_trojkat_razem'], z['katalog_zaklada'], z['pliki_partii_kB'], z['atlas_png_kB']),
          'Pamięć: siatki %s MiB, atlas %s MiB bez kompresji albo %s MiB w KTX2. Telefon razem z obsadą 512 px (90 MiB) %s MiB, z obsadą KTX2 (75 MiB) %s MiB, próg %s.' % (p['siatki_12_wersji_L0_L3'], p['atlas_bez_kompresji'], p['atlas_KTX2'], p['telefon_obsada_512px_90_MiB'], p['telefon_obsada_KTX2_75_MiB'], p['prog_telefonu']), '']
    n += ['## Czas', ''] + tabela(('Runda i krok', 'Minuty'), [('%d: %s' % (c['runda'], c['krok']), c['minuty']) for c in cz])
    n += [(W / 'mods' / 'raport-tekst.md').read_text().split('=====')[1].strip(), '']
    (W / 'raport.md').write_text('\n'.join(n))


if __name__ == '__main__':
    main()

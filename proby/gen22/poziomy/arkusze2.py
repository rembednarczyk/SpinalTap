"""python3 -I arkusze2.py : arkusze 5-10 po ocenie na ślepo (stare 1-4 zostają) i liczby widoczności przed i po. Kafle sprzed poprawek: tmp/kafle-przed."""
import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'; src = open(D + 'arkusze.py').read().split("if len(sys.argv) > 1:")[0]; __file__ = D + 'arkusze.py'; exec(src)
T.update({1: ('1. Z odzysku', 'części z kilku protez, rdza, brak palca'), 2: ('2. Seryjna', 'szary plastik, marka, wymieniona płyta'), 3: ('3. Służbowa', 'zamknięty bark, numer firmy'), 4: ('4. Na miarę', 'porcelana, złoto, perły'), 5: ('4, w kolorze skóry', 'drugi wariant poziomu 4')})
PO, PRZED = D + 'tmp/kafle/', D + 'tmp/kafle-przed/'
def Q(k, z, n, w, s=1):
    global KF
    KF = k; return K(z, n, w, s)
P4 = (1, 2, 3, 4); po = lambda *a: (lambda n: Q(PO, a[0], n, *a[1:])); prz = lambda *a: (lambda n: Q(PRZED, a[0], n, *a[1:]))
arkusz(D + 'arkusz-5.png', 'Jedna proteza, cztery poziomy zamożności, po poprawkach', P4, [po('glowny', 'cala'), po('glowny', 'reka')], ['Cała postać', 'Zbliżenie ręki'])
arkusz(D + 'arkusz-6.png', 'Zbliżenia po poprawkach', P4, [po('zbliz', k) for k in ('styk', 'lokiec', 'dlon', 'zgiety', 'tyl')], ['Styk ze skórą', 'Łokieć', 'Dłoń', 'Łokieć zgięty o 90 stopni', 'Z tyłu: siłownik przechodzi przez łokieć (1 i 2)'])
arkusz(D + 'arkusz-7.png', 'Z odległości po poprawkach, pole widzenia gry (80 stopni, 1920 × 1080)', (*P4, 0), [po('daleko', '3m'), po('daleko', '10m', 3), po('daleko', '25m', 8), lambda n: szary(Q(PO, 'daleko', n, '10m', 3))], ['3 m, piksel w piksel', '10 m, powiększone 3 razy', '25 m, powiększone 8 razy', '10 m w odcieniach szarości'])
arkusz(D + 'arkusz-8.png', 'Ubranie i postawa: z protezą i ze zdrową ręką', P4, [po('stroj', 'cala'), po('stroj', '10m', 4), po('samo', '10m', 4), po('stroj', '25m', 8), po('samo', '25m', 8)], ['Z protezą', '10 m z protezą, powiększone 4 razy', '10 m, samo ubranie i postawa, ręka zdrowa', '25 m z protezą, powiększone 8 razy', '25 m, samo ubranie i postawa, ręka zdrowa'])
arkusz(D + 'arkusz-9.png', 'Przed poprawkami i po nich', P4, [prz('glowny', 'reka'), po('glowny', 'reka'), prz('daleko', '25m', 8), po('daleko', '25m', 8)], ['Przed: te obrazy widzieli sędziowie', 'Po', '25 m przed, powiększone 8 razy', '25 m po'])
arkusz(D + 'arkusz-10.png', 'Poziom 4 w dwóch wykończeniach', (4, 5, 0), [lambda n: Q(PO, 'glowny', n, 'reka') if n else Q(PO, 'daleko', 0, '3m'), po('daleko', '10m', 3), po('daleko', '25m', 8)], ['Zbliżenie ręki (zdrowa ręka: z 3 m)', '10 m, powiększone 3 razy', '25 m, powiększone 8 razy'])
par = [(a, b) for a in P4 for b in P4 if a < b]
for d in ('3m', '10m', '25m'):
    for nz, k in (('przed', PRZED), ('po', PO)):
        I = {n: Q(k, 'daleko', n, d) for n in (0, *P4)}; print(d, nz, 'wobec zdrowej', {n: rozn(I[n], I[0]) for n in P4}); print(d, nz, 'pary', {'%d-%d' % p: rozn(I[p[0]], I[p[1]]) for p in par})
    print(d, 'wariant skóra wobec zdrowej', rozn(Q(PO, 'daleko', 5, d), Q(PO, 'daleko', 0, d)))
    for z in ('stroj', 'samo'): print(d, z, 'pary', {'%d-%d' % p: rozn(Q(PO, z, p[0], d), Q(PO, z, p[1], d)) for p in par})
    print(d, 'proteza w ubraniu wobec zdrowej ręki w ubraniu', {n: rozn(Q(PO, 'stroj', n, d), Q(PO, 'samo', n, d)) for n in P4})
print('atlas 512 kontra 1024', {n: (rozn(Q(PO, '512', n, '3m'), Q(PO, 'daleko', n, '3m')), rozn(Q(PO, '512', n, 'reka'), Q(PO, 'glowny', n, 'reka'))) for n in P4})
# trafność ocen na ślepo: kolejność podana kontra klucz
import itertools; KL = {l.split(' = ')[0]: int(l.split('poziom ')[1][0]) for l in open(D + 'klucz-1.txt') if ' = poziom' in l}
OC = [{'25 m': 'SPRT', '10 m': 'SPRT', '3 m': 'SPRT', 'z bliska': 'SPRT'}] * 2
for i, o in enumerate(OC):
    for d, s in o.items(): k = [KL[c] for c in s]; print('sędzia', i + 1, d, s, k, 'miejsca', sum(a == b for a, b in zip(k, P4)), '/4 pary', sum(a < b for a, b in itertools.combinations(k, 2)), '/6')

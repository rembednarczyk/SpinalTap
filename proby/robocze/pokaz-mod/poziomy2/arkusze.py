"""python3 -I arkusze.py : cztery arkusze z polskimi podpisami i liczby widoczności. python3 -I arkusze.py slepo : zestaw bez podpisów."""
import sys, os, secrets; import numpy as np; from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__)) + '/'; KF = D + 'tmp/kafle/'; FN = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
T = {1: ('1. Z odzysku', 'używane części, kable na wierzchu, blizna'), 2: ('2. Seryjna', 'pełne osłony, śruby, marka sklepu'), 3: ('3. Służbowa', 'jednolity granat, numer firmy'), 4: ('4. Na miarę', 'skóra bez szpary, złota opaska'), 0: ('Zdrowa ręka', 'punkt odniesienia')}
def K(z, n, w, k=1): i = Image.open(KF + '%s-%d-%s.png' % (z, n, w)).convert('RGB'); return i.resize((i.width * k, i.height * k), 0)
def arkusz(p, tytul, kol, wiersze, opis):
    """kol: numery poziomów; wiersze: funkcja(n) -> obraz; opis: podpis wiersza."""
    G = [[w(n) for n in kol] for w in wiersze]; cw = max(i.width for r in G for i in r) + 8; f1, f2, f3 = ImageFont.truetype(FN % '-Bold', 30), ImageFont.truetype(FN % '', 17), ImageFont.truetype(FN % '-Bold', 26); hh = 130; H = hh + sum(max(i.height for i in r) + 40 for r in G); im = Image.new('RGB', (cw * len(kol) + 8, H), (10, 12, 18)); d = ImageDraw.Draw(im)
    d.text((12, 10), tytul, font=f3, fill=(230, 226, 205))
    for j, n in enumerate(kol): d.text((12 + j * cw, 56), T[n][0], font=f1, fill=(255, 190, 110)); d.text((12 + j * cw, 97), T[n][1], font=f2, fill=(200, 205, 212))
    y = hh
    for r, o in zip(G, opis):
        d.text((12, y + 8), o, font=f2, fill=(125, 255, 228)); y += 36
        for j, i in enumerate(r): im.paste(i, (8 + j * cw + (cw - 8 - i.width) // 2, y))
        y += max(i.height for i in r) + 4
    im.save(p); print(p, im.size)
def szary(i): return i.convert('L').convert('RGB')
def lab(a):
    c = np.asarray(a) / 255.; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089]); f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def rozn(a, b): e = np.linalg.norm(lab(a) - lab(b), axis=-1); m = e > 10; return int(m.sum()), round(float(e[m].mean()), 1) if m.any() else 0
if len(sys.argv) > 1:
    o = D + 'slepo-1/'; os.makedirs(o, exist_ok=True); L = [1, 2, 3, 4]; secrets.SystemRandom().shuffle(L)
    while L in ([1, 2, 3, 4], [4, 3, 2, 1]): secrets.SystemRandom().shuffle(L)   # kolejność rosnąca i malejąca podpowiadałaby wynik
    for l, n in zip('PRST', L):
        K('glowny', n, 'reka').save(o + l + '-bliska.png'); K('glowny', n, 'cala').save(o + l + '-cala.png')
        for d, k in ((3, 1), (10, 3), (25, 8)): K('daleko', n, '%dm' % d, k).save(o + l + '-%dm.png' % d)
    open(D + 'klucz-1.txt', 'w').write(''.join('%s = poziom %d (%s)\n' % (l, n, T[n][0][3:]) for l, n in zip('PRST', L)) + 'Obrazy 10 m powiększone x3, 25 m x8, bez wygładzania.\n'); sys.exit()
P4 = (1, 2, 3, 4)
arkusz(D + 'arkusz-1.png', 'Jedna proteza, cztery poziomy zamożności: to samo ciało, poza, światło i ubranie', P4, [lambda n: K('glowny', n, 'cala'), lambda n: K('glowny', n, 'reka')], ['Cała postać', 'Zbliżenie ręki'])
arkusz(D + 'arkusz-2.png', 'Zbliżenia', P4, [lambda n, k=k: K('zbliz', n, k) for k in ('styk', 'lokiec', 'dlon', 'zgiety')], ['Styk ze skórą', 'Łokieć', 'Dłoń', 'Łokieć zgięty o 90 stopni'])
arkusz(D + 'arkusz-3.png', 'Z odległości, pole widzenia gry (80 stopni, 1920 × 1080, kontur z progów gry)', (1, 2, 3, 4, 0), [lambda n: K('daleko', n, '3m'), lambda n: K('daleko', n, '10m', 3), lambda n: K('daleko', n, '25m', 8), lambda n: szary(K('daleko', n, '10m', 3))], ['3 m, piksel w piksel', '10 m, powiększone 3 razy', '25 m, powiększone 8 razy', '10 m w odcieniach szarości'])
arkusz(D + 'arkusz-4.png', 'Ta sama proteza z pasującym ubraniem i postawą', P4, [lambda n: K('stroj', n, 'cala'), lambda n: K('stroj', n, '10m', 4), lambda n: K('stroj', n, '25m', 8)], ['Cała postać', '10 m, powiększone 4 razy', '25 m, powiększone 8 razy'])
for z, B in (('daleko', 0), ('stroj', None)):
    for d in ('3m', '10m', '25m'):
        I = {n: K(z, n, d) for n in (P4 if B is None else (0, *P4))}
        if B == 0: print(z, d, 'wobec zdrowej ręki', {n: rozn(I[n], I[0]) for n in P4})
        print(z, d, 'między poziomami', {'%d-%d' % (a, b): rozn(I[a], I[b]) for a in P4 for b in P4 if a < b})
print('atlas 512 kontra 1024', {n: (rozn(Image.open(KF + '512-%d-3m.png' % n), K('daleko', n, '3m')), rozn(Image.open(KF + '512-%d-reka.png' % n), K('glowny', n, 'reka'))) for n in P4})

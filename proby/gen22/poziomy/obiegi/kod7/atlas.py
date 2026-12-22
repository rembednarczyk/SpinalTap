"""Atlas protezy 1024 px dla danego poziomu. Panele powłok: poziomo wzdłuż ręki (mm), pionowo kąt (góra = kąt końcowy)."""
import random, math
from PIL import Image, ImageDraw, ImageFont
S = 1024; K = 3; F = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
SW = {n: i for i, n in enumerate(('ivory', 'ivory2', 'dark', 'dark2', 'copper', 'black', 'glow', 'amber', 'steel', 'orange', 'rubber', 'red', 'scar', 'skin', 'fore', 'fore2'))}
P = dict(fore=(0, 40, 444, 592), upper=(454, 40, 752, 640), cap=(762, 40, 1018, 383), hand=(762, 393, 960, 590), collar=(0, 650, 700, 710), blizna=(0, 720, 700, 760),
         disc=(720, 650, 920, 850), rib=(0, 770, 240, 890), core=(250, 770, 480, 960), fing=(490, 770, 690, 890), hose=(0, 900, 230, 1000), skora=(0, 40, 1000, 640), tasma=(490, 900, 700, 960), tabl=(720, 860, 920, 935))
MM = dict(fore=(200, -90, 270), upper=(130, -90, 270), cap=(100, 8, 172))   # długość panelu, kąty
def uv(role): return ((SW[role] * 40 + 20) / S, 1 - 20 / S)
def rect(name): x0, y0, x1, y1 = P[name]; return x0 / S, 1 - y1 / S, x1 / S, 1 - y0 / S
def build(path, p):
    H = p['kol']; im = Image.new('RGB', (S * K, S * K), H['ivory']); d = ImageDraw.Draw(im); L = '#14151b' if p['n'] != 3 else '#0c1420'; sw = p['szew'] * .75; lv = p['n']
    c_ = lambda c: H.get(c, c)
    for n, i in SW.items(): d.rectangle([i * 40 * K, 0, (i * 40 + 39) * K, 39 * K], fill=H[n])
    def T(n):
        x0, y0, x1, y1 = P[n]
        if n in MM: l, a0, a1 = MM[n]; return lambda x, a: ((x0 + x / l * (x1 - x0)) * K, (y0 + (a1 - a) / (a1 - a0) * (y1 - y0)) * K)
        return lambda u, v: ((x0 + u * (x1 - x0)) * K, (y0 + v * (y1 - y0)) * K)
    def fill(n, c): x0, y0, x1, y1 = P[n]; d.rectangle([x0 * K, y0 * K, x1 * K, y1 * K], fill=c_(c))
    def line(n, pts, w=None, c=L): t = T(n); d.line([t(*q) for q in pts], fill=c_(c), width=int((w or sw) * K), joint='curve')
    def box(n, a, b, w=3, f=None, c=L):
        t = T(n); (x0, y0), (x1, y1) = t(*a), t(*b); q = [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)]; d.rectangle(q, outline=c_(c) if w else None, width=int(w * K), fill=c_(f))
    def screw(n, u, v, r=9, f='ivory2', a=.8): x, y = T(n)(u, v); r *= K; d.ellipse([x - r, y - r, x + r, y + r], fill=c_(f), outline=L, width=2 * K); d.line([x - r * math.cos(a) * .7, y - r * math.sin(a) * .7, x + r * math.cos(a) * .7, y + r * math.sin(a) * .7], fill=L, width=2 * K)
    def text(n, x, a, s, mm, c=L, wzdluz=True, sx=1., bold=True, tlo=None):
        """mm: wysokość liter; wzdluz: tekst biegnie w dół ręki, inaczej w poprzek (czytany przy opuszczonej ręce)."""
        pxmm = (P[n][2] - P[n][0]) / MM[n][0] if n in MM else 2.4; f = ImageFont.truetype(F % ('-Bold' if bold else ''), int(mm / .73 * pxmm * K)); b = f.getbbox(s); m = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(m).text((-b[0], -b[1]), s, font=f, fill=255)
        m = m.resize((max(1, int(m.width * sx)), m.height)); m = m.transpose(Image.FLIP_TOP_BOTTOM if wzdluz else Image.TRANSPOSE); x, y = T(n)(x, a); im.paste(c_(c), (int(x - m.width / 2), int(y - m.height / 2)), m)
    def wear(n, seed, k, c='ivory2', big=0, c2=None):
        r = random.Random(seed); x0, y0, x1, y1 = P[n]
        for _ in range(int(k * p['zuzycie'] * 2)):
            x, y = r.uniform(x0 + 4, x1 - 20), r.uniform(y0 + 4, y1 - 8); a = r.uniform(4, 18); d.line([x * K, y * K, (x + a) * K, (y + r.uniform(-4, 4)) * K], fill=c_(c), width=int(r.uniform(1, 2.6) * K))
        for _ in range(big):   # odpryski z rdzawym brzegiem
            x, y = r.uniform(x0 + 14, x1 - 24), r.uniform(y0 + 14, y1 - 20); g = r.uniform(6, 15); q = [((x + g * r.uniform(.6, 1.2) * math.cos(t)) * K, (y + g * r.uniform(.5, .9) * math.sin(t)) * K) for t in [i * .7 for i in range(9)]]; d.polygon(q, fill=c_(c2)); d.polygon([((u - x * K) * .55 + x * K, (v - y * K) * .55 + y * K) for u, v in q], fill=c_('dark2'))
    full = lambda n, a: line(n, [(0, a), (MM[n][0], a)]); ring = lambda n, x, w=None, c=L: line(n, [(x, MM[n][1]), (x, MM[n][2])], w, c)
    # --- wspólne: rdzeń, żebra, węże
    fill('rib', 'dark'); [line('rib', [(i / 12, 0), (i / 12, 1)], 5, 'black') for i in range(13)]; [line('rib', [(i / 12 + .04, 0), (i / 12 + .04, 1)], 2, 'dark2') for i in range(12)]
    fill('core', 'dark2'); [line('core', [(0, i / 6), (1, i / 6)], 4, 'black') for i in range(7)]; [line('core', [(i / 5, 0), (i / 5, 1)], 5, 'black') for i in range(6)]
    fill('hose', 'rubber'); [line('hose', [(i / 14, 0), (i / 14, 1)], 3, 'dark2') for i in range(14)]
    fill('disc', 'ivory'); x, y = T('disc')(.5, .5); R_ = {2: ((98, 'copper'), (72, 'black'), (66, 'copper'), (34, 'black'), (26, 'ivory2')), 3: ((98, 'ivory'), (70, 'ivory2'), (66, 'ivory'), (22, 'black'))}.get(lv, ((98, 'dark2'), (72, 'black'), (66, 'copper'), (30, 'black')))
    for r, c in R_: d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=H[c])
    fill('fing', 'ivory'); wear('fing', 5, 8); line('fing', [(.75, 0), (.75, 1)], 4) if lv != 3 else 0
    if lv == 1:
        r = random.Random(8); x0, y0, x1, y1 = P['core']; [d.ellipse([(u := r.uniform(x0, x1 - 40)) * K, (v := r.uniform(y0, y1 - 40)) * K, (u + r.uniform(18, 44)) * K, (v + r.uniform(12, 34)) * K], fill=c_(('copper', '#5e3424')[i % 2])) for i in range(16)]
        fill('fore', 'fore'); wear('fore', 2, 46, 'fore2', 9, 'copper'); r = random.Random(21); x0, y0, x1, y1 = P['fore']
        def plama(n, x, a, g, c, c2=None):   # zdarta farba albo smar: nieregularny płat, środek goły metal
            t = T(n); q = [(x + g * r.uniform(.6, 1.2) * math.cos(k * .57), a + g * 1.35 * r.uniform(.6, 1.1) * math.sin(k * .57)) for k in range(11)]; d.polygon([t(*k) for k in q], fill=c_(c)); d.polygon([t((u - x) * .62 + x, (v - a) * .62 + a) for u, v in q], fill=c_(c2)) if c2 else 0
        for a in range(-85, 270, 17): plama('fore', r.uniform(28, 34) + 20 * (a > 60 and a < 200) * 0, a, r.uniform(4, 9), 'copper', 'steel') ; plama('fore', r.uniform(176, 186), a, r.uniform(4, 10), '#2a2723')
        [plama('fore', x, a, g, 'copper', 'steel') for x, a, g in ((42, 172, 12), (112, 185, 9), (150, 150, 11), (160, 90, 12), (95, 95, 7))]; [plama('fore', x, a, g, '#2a2723') for x, a, g in ((36, 120, 9), (30, 205, 12), (160, 200, 12))]; full('fore', 60); line('fore', [(28, 60), (28, 200)]); line('fore', [(120, 60), (132, 40), (132, -20)]); line('fore', [(28, 150), (90, 150), (104, 165), (200, 165)])
        box('fore', (47, 84), (80, 118), 3, 'steel'); text('fore', 63.5, 101, 'SR 88/2', 7, 'black', sx=.7); [screw('fore', *q, 10, f, a) for q, f, a in (((10, 70), 'steel', .2), ((10, 190), 'copper', 1.4), ((190, 80), 'steel', 2.2), ((188, 150), 'black', 0), ((100, 80), 'copper', .9), ((112, 190), 'steel', .3))]
        text('fore', 126, 137, '214 zł', 15, '#e9e6da', sx=.42, bold=False); box('fore', (112, 62), (142, 106), 3, 'ivory'); [screw('fore', *q, 6, 'steel') for q in ((117, 69), (137, 69), (117, 99), (137, 99))]
        [line('fore', [(138 + i * 7, 60), (141 + i * 7, 46)], 4, 'steel') for i in range(6)]
        fill('hand', 'ivory'); [plama('hand', x, a, g / 100, c, c2) for x, a, g, c, c2 in ((.86, .3, 15, 'copper', 'steel'), (.5, .75, 13, 'copper', 'steel'), (.06, .3, 12, '#2a2723', None), (.04, .7, 15, '#2a2723', None))]; wear('hand', 4, 40, 'ivory2', 3, 'copper'); line('hand', [(.62, 0), (.62, 1)]); screw('hand', .2, .5, 12, 'steel')
        fill('collar', 'dark2'); wear('collar', 7, 34, 'copper'); [line('collar', [(i / 9 + .03, 0), (i / 9 + .05, 1)], 4) for i in range(9)]; [screw('collar', i / 5 + .09, .5, 11, ('steel', 'copper', 'black')[i % 3], i) for i in range(5)]
        fill('tasma', 'orange'); [line('tasma', [(0, v), (1, v + .03)], 2, '#8f3d1a') for v in (.3, .62)]; r = random.Random(3); t = T('tasma'); [d.polygon([t(u, v), t(u + r.uniform(.05, .09), v), t(u + r.uniform(0, .06), v + (.5 - v) * r.uniform(.5, 1.1))], fill=H['fore']) for u in [i / 11 for i in range(11)] for v in (0, 1) if r.random() < .75]; [line('tasma', [(u, r.uniform(.1, .5)), (u + r.uniform(.02, .06), r.uniform(.5, .9))], 6, '#dca27c') for u in [i / 14 for i in range(14)]]
    def odprysk(n, seed, k):   # odpryski plastiku przy krawędziach panelu
        r = random.Random(seed); l, a0, a1 = MM.get(n, (1, 0, 1)); t = T(n)
        for i in range(k): x = l * (r.uniform(0, .06) if i % 2 else r.uniform(.90, .98)); a = r.uniform(a0, a1); g = r.uniform(.012, .035); d.polygon([t(x + l * g * r.uniform(.5, 1.2) * math.cos(j * .9), a + (a1 - a0) * g * .7 * r.uniform(.5, 1.2) * math.sin(j * .9)) for j in range(7)], fill=H['dark2'])
    if lv == 2:
        fill('upper', 'ivory'); wear('upper', 1, 16); ring('upper', 5, 14, 'fore2'); ring('upper', 14); text('upper', 56, 145, 'NR-3', 17)
        [screw('upper', x, a) for x, a in ((14, 80), (14, 150), (104, 100), (104, 170), (14, 20), (104, 20))]
        fill('fore', 'ivory'); box('fore', (0, -90), (200, 120), 0, 'fore2'); wear('fore', 2, 30, '#e6e8e4'); ring('fore', 172)
        text('fore', 100, 160, 'NEUROTEK', 12); box('fore', (32, 146), (48, 160), 3, 'black'); line('fore', [(35, 153), (45, 153)], 8, 'glow'); odprysk('fore', 5, 12); odprysk('upper', 6, 9); [screw('fore', x, a) for x, a in ((24, 95), (24, 170), (163, 100), (163, 165), (24, 30), (160, 30))]
        fill('cap', 'ivory'); box('cap', (20, 8), (74, 172), 0, 'orange'); line('cap', [(74, 8), (74, 172)]); line('cap', [(20, 8), (20, 172)]); wear('cap', 3, 14, '#efa07a'); odprysk('cap', 9, 7); text('cap', 46, 112, 'N', 30, '#eceee9'); [screw('cap', *q, 10) for q in ((86, 40), (86, 90), (86, 140), (45, 40), (45, 150))]
        fill('hand', 'ivory'); wear('hand', 4, 12, '#e6e8e4'); line('hand', [(.70, 0), (.70, 1)]); screw('hand', .2, .5, 12); odprysk('hand', 3, 5)
        fill('collar', 'ivory'); [line('collar', [(i / 8 + .03, 0), (i / 8 + .03, 1)], 3) for i in range(8)]; [screw('collar', i / 8 + .092, .5, 10) for i in range(8)]
    if lv == 3:
        fill('upper', 'ivory'); x0, x1 = 30, 92; box('upper', (x0, -90), (x1, 270), 0, 'orange'); ring('upper', x0, 2.5); ring('upper', x1, 2.5); text('upper', (x0 + x1) / 2, 150, 'T-0417', 40, 'black', False, sx=.34)
        ring('upper', 2, 6, 'ivory2'); [full('upper', a) for a in (-45, 225)][:0]; line('upper', [(92, 30), (130, 30)], 2.2)
        fill('fore', 'ivory'); line('fore', [(0, 60), (150, 60), (164, 80), (200, 80)], 2.2); box('fore', (38, 126), (142, 160), 0, 'black'); box('fore', (43, 131), (137, 155), 0, 'glow'); box('fore', (178, -90), (194, 270), 0, 'orange'); ring('fore', 178, 2.2); ring('fore', 197, 4, 'ivory2')
        box('fore', (150, 128), (168, 158), 0, 'orange'); r = random.Random(4); [box('fore', (151 + i * 2.7, 130 + j * 4.4), (153.7 + i * 2.7, 134.4 + j * 4.4), 0, 'black') for i in range(6) for j in range(6) if r.random() < .5]
        for n in ('upper', 'fore'):   # zużycie tylko na krawędziach
            for i in range(22): x = MM[n][0] * (r.random() < .5); a = r.uniform(-80, 260); line(n, [(abs(x - 1.5), a), (abs(x - 1.5), a + r.uniform(4, 14))], 5, 'ivory2')
        fill('cap', 'ivory'); line('cap', [(12, 8), (12, 172)], 2.2); line('cap', [(84, 8), (84, 172)], 2.2); line('cap', [(12, 60), (30, 75), (30, 125), (12, 140)], 2.2)
        fill('hand', 'ivory'); line('hand', [(.45, 0), (.45, 1)], 2.2); fill('collar', 'black')
    if lv == 4:   # gładka skóra: jeden błysk, złota linia; pionowo kąt względem błysku, poziomo droga od barku do palców
        fill('skora', 'skin'); t = T('skora')
        if p['porcelana']:   # inkrustacja: cienkie złote łuki, bez rysowanego błysku (odblask liczy render z krzywizny)
            def luk(q, w):
                n = 24; e = [q[0]] + q + [q[-1]]; o = []
                for i in range(1, len(e) - 2):
                    for j in range(n): u = j / n; o.append(tuple(.5 * (2 * e[i][k] + (e[i + 1][k] - e[i - 1][k]) * u + (2 * e[i - 1][k] - 5 * e[i][k] + 4 * e[i + 1][k] - e[i + 2][k]) * u * u + (3 * e[i][k] - e[i - 1][k] - 3 * e[i + 1][k] + e[i + 2][k]) * u ** 3) for k in (0, 1)))
                d.line([t(*k) for k in o + [q[-1]]], fill=H['copper'], width=int(w * K), joint='curve')
            def kropka(u, v, r): x, y = t(u, v); d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=H['copper'])
            luk([(.07, .40), (.16, .47), (.25, .60), (.33, .60), (.397, .52)], 7); luk([(.16, .47), (.22, .45), (.29, .47), (.335, .43)], 5); luk([(.25, .60), (.28, .69), (.33, .73)], 4)
            luk([(.402, .52), (.47, .42), (.56, .42), (.65, .52), (.71, .54)], 7); luk([(.47, .42), (.53, .33), (.60, .31)], 5); luk([(.56, .42), (.60, .50), (.60, .60), (.645, .66)], 4); luk([(.84, .52), (.865, .50)], 5)
            [kropka(*k) for k in ((.335, .43, 8), (.33, .73, 7), (.60, .31, 8), (.645, .66, 7))]; box('skora', (.390, 0), (.4035, 1), 0, 'copper'); box('skora', (.3950, 0), (.3985, 1), 0, '#5b4a2a'); box('skora', (.803, 0), (.818, 1), 0, 'copper'); box('skora', (.8005, 0), (.803, 1), 0, '#5b4a2a'); box('skora', (.876, 0), (.884, 1), 0, 'copper'); box('skora', (.972, 0), (1, 1), 0, 'copper')
        t = T('skora')
        if not p['porcelana']:
            wd = lambda x: .022 * min(1, (x - .03) / .06, max(.35, abs(x - .40) / .05), (.77 - x) / .16); q = [.03 + i * .74 / 60 for i in range(61)]; d.polygon([t(x, .5 - wd(x)) for x in q] + [t(x, .5 + wd(x)) for x in q[::-1]], fill=H['glow'])
        box('skora', (.397, 0), (.4025, 1), 0, 'ivory2'); box('skora', (.803, 0), (.818, 1), 0, 'copper'); box('skora', (.8005, 0), (.803, 1), 0, 'black'); box('skora', (.925, 0), (1, 1), 0, 'amber'); box('skora', (.917, 0), (.925, 1), 0, 'copper')
        fill('collar', 'copper'); [(lambda t, u: (d.ellipse([*t(u + .008, .24), *t(u + .055, .76)], fill=H['skin'], outline=H['black'], width=3 * K)))(T('collar'), i / 16) for i in range(16)]
    fill('blizna', 'scar'); r = random.Random(11); x0, y0, x1, y1 = P['blizna']
    if lv == 1: [line('blizna', [(u := i / 40, 0), (u + r.uniform(-.01, .01), 1)], r.uniform(2, 7), ('#c98374', '#944a44')[i % 2]) for i in range(40)]
    im.resize((S, S), Image.LANCZOS).save(path)

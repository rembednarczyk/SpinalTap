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
        fill('fore', 'fore'); wear('fore', 2, 46, 'fore2', 9, 'copper'); full('fore', 60); line('fore', [(28, 60), (28, 200)]); line('fore', [(120, 60), (132, 40), (132, -20)]); line('fore', [(28, 150), (90, 150), (104, 165), (200, 165)])
        box('fore', (47, 84), (80, 118), 3, 'steel'); text('fore', 63.5, 101, 'SR 88/2', 7, 'black', sx=.7); [screw('fore', *q, 10, f, a) for q, f, a in (((10, 70), 'steel', .2), ((10, 190), 'copper', 1.4), ((190, 80), 'steel', 2.2), ((188, 150), 'black', 0), ((100, 80), 'copper', .9), ((112, 190), 'steel', .3))]
        text('fore', 128, 128, '214 zł', 15, '#e9e6da', sx=.62, bold=False); box('fore', (112, 62), (142, 106), 3, 'ivory'); [screw('fore', *q, 6, 'steel') for q in ((117, 69), (137, 69), (117, 99), (137, 99))]
        [line('fore', [(138 + i * 7, 60), (141 + i * 7, 46)], 4, 'steel') for i in range(6)]
        fill('hand', 'ivory'); wear('hand', 4, 24, 'ivory2', 3, 'copper'); line('hand', [(0, .62), (.4, .62), (.55, .3), (1, .3)]); line('hand', [(.2, .62), (.32, .95)], 3); [screw('hand', *q, 10, f) for q, f in (((.12, .14), 'steel'), ((.85, .8), 'copper'))]
        fill('collar', 'dark2'); wear('collar', 7, 34, 'copper'); [line('collar', [(i / 9 + .03, 0), (i / 9 + .05, 1)], 4) for i in range(9)]; [screw('collar', i / 5 + .09, .5, 11, ('steel', 'copper', 'black')[i % 3], i) for i in range(5)]
        fill('tasma', 'orange'); [line('tasma', [(0, v), (1, v + .03)], 2, '#8f3d1a') for v in (.3, .62)]
    if lv == 2:
        fill('upper', 'ivory'); wear('upper', 1, 16); [full('upper', a) for a in (-30, 210)]; line('upper', [(0, 55), (34, 55), (46, 80), (90, 80), (102, 55), (130, 55)]); line('upper', [(46, 80), (46, 135), (90, 135), (90, 80)]); ring('upper', 116, 9, 'ivory2'); ring('upper', 112); text('upper', 68, 108, 'NR-3', 12)
        [screw('upper', x, a) for x, a in ((14, 80), (14, 150), (104, 100), (104, 170), (14, 20), (104, 20))]
        fill('fore', 'ivory'); wear('fore', 2, 18); [full('fore', a) for a in (-30, 205)]; line('fore', [(0, 70), (34, 70), (46, 95), (150, 95), (162, 70), (200, 70)]); line('fore', [(46, 95), (46, 160), (150, 160), (150, 95)]); ring('fore', 176, 9, 'ivory2'); ring('fore', 171); ring('fore', 14)
        text('fore', 98, 135, 'NEUROTEK', 11); box('fore', (118, 102), (134, 114), 3, 'black'); line('fore', [(121, 108), (131, 108)], 8, 'glow'); [screw('fore', x, a) for x, a in ((24, 95), (24, 170), (163, 100), (163, 165), (24, 30), (160, 30))]
        fill('cap', 'ivory'); wear('cap', 3, 8); line('cap', [(74, 8), (74, 172)]); line('cap', [(16, 8), (16, 172)]); box('cap', (26, 78), (64, 122), 3, 'orange'); text('cap', 45, 100, 'N', 22, 'ivory'); [screw('cap', *q, 10) for q in ((86, 40), (86, 90), (86, 140), (45, 40), (45, 150))]
        fill('hand', 'ivory'); wear('hand', 4, 6); line('hand', [(0, .5), (.35, .5), (.5, .3), (1, .3)]); line('hand', [(.5, .3), (.6, .72), (1, .72)]); [screw('hand', *q) for q in ((.12, .14), (.12, .86))]
        fill('collar', 'ivory'); [line('collar', [(i / 8 + .03, 0), (i / 8 + .03, 1)], 3) for i in range(8)]; [screw('collar', i / 8 + .092, .5, 10) for i in range(8)]
    if lv == 3:
        fill('upper', 'ivory'); x0, x1 = 38, 83; box('upper', (x0, -90), (x1, 270), 0, 'orange'); ring('upper', x0, 2.5); ring('upper', x1, 2.5); text('upper', (x0 + x1) / 2, 144, 'T-0417', 34, 'black', False, sx=.48)
        ring('upper', 2, 6, 'ivory2'); [full('upper', a) for a in (-45, 225)][:0]; line('upper', [(83, 30), (130, 30)], 2.2); line('upper', [(83, 200), (130, 200)], 2.2)
        fill('fore', 'ivory'); line('fore', [(0, 60), (150, 60), (164, 80), (200, 80)], 2.2); line('fore', [(0, 190), (150, 190), (164, 170), (200, 170)], 2.2); box('fore', (56, 114), (134, 132), 0, 'black'); box('fore', (60, 117.5), (130, 128.5), 0, 'glow'); box('fore', (184, -90), (194, 270), 0, 'orange'); ring('fore', 184, 2.2); ring('fore', 197, 4, 'ivory2')
        box('fore', (146, 92), (164, 122), 0, 'orange'); r = random.Random(4); [box('fore', (147 + i * 2.7, 94 + j * 4.4), (149.7 + i * 2.7, 98.4 + j * 4.4), 0, 'black') for i in range(6) for j in range(6) if r.random() < .5]
        for n in ('upper', 'fore'):   # zużycie tylko na krawędziach
            for i in range(22): x = MM[n][0] * (r.random() < .5); a = r.uniform(-80, 260); line(n, [(abs(x - 1.5), a), (abs(x - 1.5), a + r.uniform(4, 14))], 5, 'ivory2')
        fill('cap', 'ivory'); line('cap', [(12, 8), (12, 172)], 2.2); line('cap', [(84, 8), (84, 172)], 2.2); line('cap', [(12, 60), (30, 75), (30, 125), (12, 140)], 2.2)
        fill('hand', 'ivory'); line('hand', [(0, .25), (.7, .25), (.8, .4), (1, .4)], 2.2); line('hand', [(0, .75), (.7, .75), (.8, .6), (1, .6)], 2.2); fill('collar', 'black')
    if lv == 4:   # gładka skóra: jeden błysk, złota linia; pionowo kąt względem błysku, poziomo droga od barku do palców
        fill('skora', 'skin'); t = T('skora'); wd = lambda x: .022 * min(1, (x - .03) / .06, max(.35, abs(x - .40) / .05), (.77 - x) / .16); q = [.03 + i * .74 / 60 for i in range(61)]; d.polygon([t(x, .5 - wd(x)) for x in q] + [t(x, .5 + wd(x)) for x in q[::-1]], fill=H['glow'])
        box('skora', (.397, 0), (.4025, 1), 0, 'ivory2'); box('skora', (.803, 0), (.818, 1), 0, 'copper'); box('skora', (.8005, 0), (.803, 1), 0, 'black'); box('skora', (.925, 0), (1, 1), 0, 'amber'); box('skora', (.917, 0), (.925, 1), 0, 'copper'); fill('collar', 'copper'); [(lambda t, u: (d.ellipse([*t(u + .008, .24), *t(u + .055, .76)], fill=H['skin'], outline=H['black'], width=3 * K)))(T('collar'), i / 16) for i in range(16)]
    fill('blizna', 'scar'); r = random.Random(11); x0, y0, x1, y1 = P['blizna']
    if lv == 1: [line('blizna', [(u := i / 40, 0), (u + r.uniform(-.01, .01), 1)], r.uniform(2, 7), ('#c98374', '#944a44')[i % 2]) for i in range(40)]
    im.resize((S, S), Image.LANCZOS).save(path)

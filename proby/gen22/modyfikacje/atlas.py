"""Atlas części mechanicznych 1024 px: próbki kolorów i panele z rysunkiem (linie, śruby, zużycie). Stałe ziarna."""
import random
from PIL import Image, ImageDraw
S = 1024; K = 3
SW = {n: i for i, n in enumerate(('ivory', 'ivory2', 'dark', 'dark2', 'copper', 'black', 'glow', 'amber', 'steel', 'orange', 'rubber', 'red'))}
HEX = dict(ivory='#e2d8bb', ivory2='#b9ae92', dark='#2b2f36', dark2='#41474f', copper='#c8783a', black='#0d0e13', glow='#7dffe4',
           amber='#ffb347', steel='#7f8992', orange='#d9622b', rubber='#1b1d24', red='#a03328')
P = dict(upper=(0, 40, 400, 290), fore=(410, 40, 1010, 320), cap=(0, 300, 330, 540), hand=(340, 330, 560, 530), fing=(570, 330, 760, 450),
         rib=(770, 330, 1010, 450), vert=(0, 550, 300, 760), wing=(310, 550, 520, 700), disc=(570, 460, 770, 660), hose=(780, 460, 1010, 560),
         conn=(530, 670, 760, 860), collar=(0, 770, 520, 860), core=(780, 570, 1010, 760))
def uv(role):
    i = SW[role]; return ((i * 40 + 20) / S, 1 - 20 / S)
def rect(name):
    x0, y0, x1, y1 = P[name]; return x0 / S, 1 - y1 / S, x1 / S, 1 - y0 / S
def build(path):
    im = Image.new('RGB', (S * K, S * K), HEX['ivory']); d = ImageDraw.Draw(im); L = '#14151b'
    for n, i in SW.items(): d.rectangle([i * 40 * K, 0, (i * 40 + 39) * K, 39 * K], fill=HEX[n])
    def T(n):
        x0, y0, x1, y1 = P[n]; return lambda u, v: ((x0 + u * (x1 - x0)) * K, (y0 + v * (y1 - y0)) * K)
    def fill(n, c): t = T(n); d.rectangle([*t(0, 0), *t(1, 1)], fill=HEX.get(c, c))
    def line(n, pts, w=3, c=L): t = T(n); d.line([t(*p) for p in pts], fill=HEX.get(c, c), width=int(w * K), joint='curve')
    def box(n, a, b, w=3, f=None, c=L): t = T(n); d.rectangle([*t(*a), *t(*b)], outline=c, width=int(w * K), fill=HEX.get(f, f))
    def screw(n, u, v, r=6, f='ivory2'):
        x, y = T(n)(u, v); r *= K; d.ellipse([x - r, y - r, x + r, y + r], fill=HEX.get(f, f), outline=L, width=2 * K); d.line([x - r * .6, y - r * .6, x + r * .6, y + r * .6], fill=L, width=int(1.6 * K))
    def wear(n, seed, k=26, c='ivory2'):
        r = random.Random(seed); x0, y0, x1, y1 = P[n]
        for _ in range(k):
            x, y = r.uniform(x0 + 4, x1 - 16), r.uniform(y0 + 4, y1 - 8); a = r.uniform(3, 13)
            d.line([x * K, y * K, (x + a) * K, (y + r.uniform(-2, 2)) * K], fill=HEX.get(c, c), width=int(r.uniform(1, 2.4) * K))
    def label(n, u, v, rows=3, w=.09, c=L):
        for j in range(rows): line(n, [(u, v + j * .05), (u + w * (1 - .25 * (j % 2)), v + j * .05)], 2, c)
    # u: w poprzek (po obwodzie), v: wzdłuż części, od ciała na zewnątrz; panele leżą v w poziomie obrazu
    # w panelach powłok: oś pozioma obrazu = wzdłuż, pionowa = po obwodzie
    fill('upper', 'ivory'); wear('upper', 1)
    line('upper', [(0, .5), (.18, .5), (.24, .36), (.62, .36), (.68, .5), (1, .5)]); line('upper', [(.24, .36), (.24, 0)]); line('upper', [(.68, .5), (.68, 1)])
    box('upper', (.32, .56), (.56, .80), 3, 'dark2'); [line('upper', [(.35 + i * .045, .6), (.35 + i * .045, .76)], 3, 'black') for i in range(5)]
    line('upper', [(.80, 0), (.80, 1)], 9, 'copper'); line('upper', [(.785, 0), (.785, 1)], 2); line('upper', [(.815, 0), (.815, 1)], 2)
    label('upper', .34, .16); [screw('upper', *q) for q in ((.08, .14), (.08, .86), (.92, .14), (.92, .86), (.72, .2), (.2, .74))]
    fill('fore', 'ivory'); wear('fore', 2, 40)
    line('fore', [(0, .32), (.12, .32), (.2, .42), (.74, .42), (.8, .32), (1, .32)]); line('fore', [(0, .72), (.3, .72), (.36, .62), (.9, .62), (1, .7)])
    line('fore', [(.2, .42), (.2, 0)]); line('fore', [(.36, .62), (.36, 1)]); line('fore', [(.62, .42), (.62, .62)])
    box('fore', (.42, .46), (.58, .58), 3, 'black'); line('fore', [(.44, .52), (.56, .52)], 5, 'glow')
    box('fore', (.46, .72), (.72, .92), 3, 'dark2'); [line('fore', [(.485 + i * .035, .75), (.485 + i * .035, .89)], 3, 'black') for i in range(7)]
    line('fore', [(.87, 0), (.87, 1)], 9, 'copper'); line('fore', [(.86, 0), (.86, 1)], 2); line('fore', [(.881, 0), (.881, 1)], 2)
    label('fore', .28, .14, 4); label('fore', .66, .2, 2, .06, 'red'); [screw('fore', *q) for q in ((.05, .12), (.05, .88), (.95, .12), (.95, .88), (.25, .3), (.7, .52), (.3, .82), (.8, .12), (.8, .82))]
    fill('cap', 'ivory'); wear('cap', 3); line('cap', [(.28, 0), (.28, .3), (.4, .42), (.4, .58), (.28, .7), (.28, 1)]); line('cap', [(.75, 0), (.75, 1)])
    line('cap', [(.4, .5), (.75, .5)]); [line('cap', [(.50 + i * .045, .36), (.545 + i * .045, .16)], 9, 'orange') for i in range(4)]; line('cap', [(.47, .39), (.71, .39)], 2); label('cap', .52, .64, 4, .15); [screw('cap', *q, 8) for q in ((.15, .12), (.15, .88), (.87, .14), (.87, .86), (.87, .5))]
    fill('hand', 'ivory'); wear('hand', 4, 12); line('hand', [(0, .5), (.35, .5), (.5, .3), (1, .3)]); line('hand', [(.5, .3), (.6, .72), (1, .72)]); [screw('hand', *q, 8) for q in ((.12, .14), (.12, .86), (.75, .5))]
    fill('fing', 'ivory'); line('fing', [(0, .3), (1, .3)], 3); line('fing', [(0, .7), (1, .7)], 3); line('fing', [(.75, 0), (.75, 1)], 4)
    fill('rib', 'dark'); [line('rib', [(i / 12, 0), (i / 12, 1)], 5, 'black') for i in range(13)]; [line('rib', [(i / 12 + .04, 0), (i / 12 + .04, 1)], 2, 'dark2') for i in range(12)]
    fill('vert', 'dark'); box('vert', (.06, .08), (.94, .92), 3, None, HEX['dark2']); line('vert', [(.3, .08), (.3, .92)], 3, 'black'); line('vert', [(.7, .08), (.7, .92)], 3, 'black'); [screw('vert', *q, 7, 'steel') for q in ((.16, .24), (.84, .24), (.16, .76), (.84, .76))]
    fill('wing', 'ivory'); wear('wing', 6, 8); line('wing', [(0, .5), (.55, .5), (.7, .25), (1, .25)]); screw('wing', .3, .24, 9); screw('wing', .8, .7, 9)
    fill('disc', 'ivory'); x, y = T('disc')(.5, .5)
    for r, c in ((96, 'ivory'), (74, 'black'), (69, 'ivory2'), (46, 'black'), (41, 'copper'), (16, 'black')): d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=HEX[c])
    import math
    for i in range(6): a = i * math.pi / 3; screw('disc', .5 + .285 * math.cos(a), .5 + .285 * math.sin(a), 6)
    fill('hose', 'rubber'); [line('hose', [(i / 20, 0), (i / 20, 1)], 3, 'dark2') for i in range(20)]
    fill('conn', 'ivory'); box('conn', (.12, .14), (.88, .86)); box('conn', (.24, .3), (.76, .62), 3, 'black'); [line('conn', [(.3 + i * .08, .36), (.3 + i * .08, .56)], 4, 'copper') for i in range(6)]; label('conn', .26, .7, 2, .3); [screw('conn', *q, 7) for q in ((.06, .07), (.94, .07), (.06, .93), (.94, .93))]
    fill('collar', 'ivory'); wear('collar', 7, 16); [line('collar', [(i / 8 + .03, 0), (i / 8 + .03, 1)], 4) for i in range(8)]; [screw('collar', i / 8 + .092, .5, 8) for i in range(8)]
    fill('core', 'dark2'); [line('core', [(0, i / 6), (1, i / 6)], 4, 'black') for i in range(7)]; [line('core', [(i / 5, 0), (i / 5, 1)], 5, 'black') for i in range(6)]
    im.resize((S, S), Image.LANCZOS).save(path)
if __name__ == '__main__': build('/tmp/x.png')

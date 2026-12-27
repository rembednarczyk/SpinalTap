"""Atlas v2: baza chłodniejsza i ciemniejsza, najwyżej dwie cienkie linie na skorupę, śruby przy krawędziach, jeden wąski odblask."""
import random, math
from PIL import Image, ImageDraw
S = 1024; K = 3
SW = {n: i for i, n in enumerate(('ivory', 'ivory2', 'dark', 'dark2', 'copper', 'black', 'glow', 'amber', 'steel', 'orange', 'rubber', 'red', 'blask', 'rubber2'))}
HEX = dict(ivory='#c9c1ab', ivory2='#a39c8c', dark='#272b33', dark2='#3d434d', copper='#c0713a', black='#0d0e13', glow='#7dffe4',
           amber='#ffb347', steel='#7f8992', orange='#cf5f2c', rubber='#1b1d24', red='#a03328', blask='#fdfbf2', rubber2='#2b2e38')
P = dict(upper=(0, 40, 400, 290), fore=(410, 40, 1010, 320), cap=(0, 300, 330, 540), hand=(340, 330, 560, 530), fing=(570, 330, 760, 450),
         rib=(770, 330, 1010, 450), vert=(0, 550, 300, 760), wing=(310, 550, 520, 700), disc=(570, 460, 770, 660), hose=(780, 460, 1010, 560),
         conn=(530, 670, 760, 860), collar=(0, 770, 520, 860), core=(780, 570, 1010, 760), krzyz=(0, 870, 300, 1010), panel=(310, 870, 520, 1010), ucho=(530, 870, 760, 1010), kark=(770, 770, 1010, 1010))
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
    def poly(n, pts, f): t = T(n); d.polygon([t(*p) for p in pts], fill=HEX.get(f, f))
    def screw(n, u, v, r=6, f='ivory2'):
        x, y = T(n)(u, v); r *= K; d.ellipse([x - r, y - r, x + r, y + r], fill=HEX.get(f, f), outline=L, width=2 * K); d.line([x - r * .6, y - r * .6, x + r * .6, y + r * .6], fill=L, width=int(1.6 * K))
    def wear(n, seed, k=14, c='ivory2'):   # ślady tylko przy krawędziach panelu
        r = random.Random(seed); x0, y0, x1, y1 = P[n]
        for _ in range(k):
            x = x0 + 5 + r.random() ** 2 * 26 if r.random() < .5 else x1 - 18 - r.random() ** 2 * 26; y = r.uniform(y0 + 4, y1 - 8); a = r.uniform(3, 11)
            d.line([x * K, y * K, (x + a) * K, (y + r.uniform(-2, 2)) * K], fill=HEX.get(c, c), width=int(r.uniform(1, 2.4) * K))
    def ring(n, u, v, q):
        x, y = T(n)(u, v)
        for r, c in q: d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=HEX.get(c, c))
    # osie: u wzdłuż części (od ciała), v po obwodzie (0 na górze obrazu = koniec kąta a1)
    fill('upper', 'ivory'); wear('upper', 1); line('upper', [(.84, 0), (.84, 1)], 3)
    box('upper', (.40, .62), (.66, .80), 3, 'dark2'); [line('upper', [(.445 + i * .057, .65), (.445 + i * .057, .77)], 4, 'black') for i in range(4)]
    [screw('upper', *q) for q in ((.92, .12), (.92, .88), (.06, .12), (.06, .88))]
    fill('fore', 'ivory'); wear('fore', 2, 18); line('fore', [(.86, 0), (.86, 1)], 7, 'copper'); line('fore', [(.851, 0), (.851, 1)], 2); line('fore', [(.869, 0), (.869, 1)], 2)
    box('fore', (.30, .60), (.46, .70), 3, 'black'); line('fore', [(.32, .65), (.44, .65)], 6, 'glow')
    poly('fore', [(.10, .515), (.16, .505), (.70, .505), (.76, .515), (.70, .528), (.16, .528)], 'blask')   # odblask przy krawędzi szczeliny
    [screw('fore', *q) for q in ((.94, .12), (.94, .88), (.05, .2), (.05, .8))]
    fill('cap', 'ivory'); wear('cap', 3); line('cap', [(.80, 0), (.80, 1)], 3); poly('cap', [(.80, 0), (.87, 0), (.87, 1), (.80, 1)], 'copper'); line('cap', [(.80, 0), (.80, 1)], 3); line('cap', [(.87, 0), (.87, 1)], 2)
    poly('cap', [(.755, .20), (.775, .26), (.775, .74), (.755, .80), (.735, .74), (.735, .26)], 'blask'); [screw('cap', *q, 7) for q in ((.93, .12), (.93, .88), (.93, .5))]
    fill('hand', 'ivory'); wear('hand', 4, 6); line('hand', [(.74, 0), (.74, 1)], 4); screw('hand', .16, .5, 9)
    fill('fing', 'ivory'); line('fing', [(.80, 0), (.80, 1)], 5)
    fill('rib', 'dark'); [line('rib', [(i / 12, 0), (i / 12, 1)], 5, 'black') for i in range(13)]; [line('rib', [(i / 12 + .04, 0), (i / 12 + .04, 1)], 2, 'dark2') for i in range(12)]
    fill('vert', 'dark'); line('vert', [(.12, .12), (.88, .12), (.88, .88), (.12, .88), (.12, .12)], 3, 'dark2'); [screw('vert', *q, 8, 'steel') for q in ((.2, .2), (.2, .8))]
    fill('wing', 'ivory'); wear('wing', 6, 5); line('wing', [(.72, 0), (.72, 1)], 4)
    fill('disc', 'ivory'); ring('disc', .5, .5, ((96, 'ivory'), (72, 'black'), (67, 'ivory2'), (44, 'black'), (39, 'copper'), (15, 'black')))
    fill('hose', 'rubber'); [line('hose', [(i / 10, 0), (i / 10, 1)], 7, 'rubber2') for i in range(10)]
    fill('conn', 'ivory'); box('conn', (.18, .24), (.60, .76), 3, 'black'); [line('conn', [(.25 + i * .07, .32), (.25 + i * .07, .68)], 6, 'copper') for i in range(5)]; line('conn', [(.76, .3), (.76, .7)], 7, 'glow'); [screw('conn', *q, 8) for q in ((.08, .1), (.92, .1), (.08, .9), (.92, .9))]
    fill('collar', 'ivory'); wear('collar', 7, 8); [line('collar', [(i / 4 + .03, 0), (i / 4 + .03, 1)], 4) for i in range(4)]; [screw('collar', i / 4 + .155, .5, 8) for i in range(4)]
    fill('core', 'dark2'); [line('core', [(0, i / 4), (1, i / 4)], 5, 'black') for i in range(5)]
    fill('krzyz', 'ivory'); wear('krzyz', 8, 8); line('krzyz', [(.0, .30), (.62, .30), (.80, .5), (.62, .70), (0, .70)], 4); [screw('krzyz', *q, 9) for q in ((.82, .14), (.82, .86), (.3, .12), (.3, .88))]
    fill('panel', 'ivory'); line('panel', [(.0, .5), (1, .5)], 1, 'ivory2')
    fill('ucho', 'ivory'); wear('ucho', 9, 6); [screw('ucho', *q, 8) for q in ((.09, .5), (.91, .5))]; ring('ucho', .55, .5, ((46, 'black'), (41, 'ivory2'))); line('ucho', [(.18, .22), (.18, .78)], 7, 'glow')
    fill('kark', 'ivory'); wear('kark', 10, 6); [screw('kark', *q, 9) for q in ((.13, .13), (.13, .87), (.87, .13), (.87, .87))]
    im.resize((S, S), Image.LANCZOS).save(path)
if __name__ == '__main__': build('/tmp/x.png')

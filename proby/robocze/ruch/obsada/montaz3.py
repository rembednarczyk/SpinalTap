# montaz.py: ulica dziś nad nowe z odległością nad głową, potem zbliżenia x3 osób przechodzących przez granicę
import json, glob, os
from PIL import Image, ImageDraw, ImageFont
O = os.path.dirname(os.path.abspath(__file__)); F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf', n)
tor = {'dzis': {}, 'nowe': {}}
for k in tor:
    for f in glob.glob(f'{O}/{"ulica3" if k == "nowe" else "ulica"}/{k}/tor-*.json'):
        for i, t in enumerate(json.load(open(f))): tor[k][int(f.split('-')[-1][:-5]) + i] = t
N = 150; b = tor['nowe']; assert len(b) == N, len(b)
wsp = [i for i in range(N) if i in tor['dzis']]
print('klatek wspólnych', len(wsp), 'największa różnica położeń (m):', max((abs(p[5] - q[5]) + abs(p[6] - q[6])) for i in wsp for p in tor['dzis'][i] for q in b[i] if p[0] == q[0]))
# Symulacja jest ta sama, więc gdzie dziś nie ma zapisu, położenia są z „nowe”.
for i in range(N): tor['dzis'][i] = [[*p[:3], 0, *p[4:]] for p in b[i]]
os.makedirs(f'{O}/ulica3/m', exist_ok=True); os.makedirs(f'{O}/ulica3/z', exist_ok=True)
for f in glob.glob(f'{O}/ulica3/[mz]/*.jpg'): os.remove(f)
def tekst(d, xy, s, n, kol='white', srodek=False):
    f = F(n); w = d.textlength(s, font=f); x = xy[0] - (w / 2 if srodek else 0); d.rectangle((x - 4, xy[1] - 1, x + w + 4, xy[1] + n + 4), fill=(0, 0, 0)); d.text((x, xy[1]), s, font=f, fill=kol)
kolor = lambda full: (120, 255, 120) if full >= 1 else (255, 220, 80) if full > 0 else (200, 200, 200)
img = lambda k, i: Image.open(f'{O}/{"ulica3" if k == "nowe" else "ulica"}/{k}/{i:04d}.png').convert('RGB')
Y0 = 190
for i in range(N):
    out = Image.new('RGB', (1280, 720)); d = ImageDraw.Draw(out)
    for r, k in enumerate(('dzis', 'nowe')):
        out.paste(img(k, i).crop((0, Y0, 1280, Y0 + 360)), (0, 360 * r))
        for id, off, sp, full, q, *_ in tor[k][i]:
            if sp > 0.2 and q and 0 < q[0] < 1 and off < 45: tekst(d, (q[0] * 1280, q[1] * 720 - Y0 - 20 + 360 * r), f'{off:.0f} m', 13, kolor(full), True)
        tekst(d, (12, 360 * r + 330), 'dziś' if k == 'dzis' else 'nowe: zielone = pełny ruch (do 18 m, najwyżej 6 idących naraz), żółte = przejście, szare = dawny ruch', 18)
    d.line((0, 360, 1280, 360), fill='black', width=3)
    out.save(f'{O}/ulica3/m/{i:04d}.jpg', quality=93)
# zbliżenia: kto w „nowe” przechodzi w drodze
n = 0
idzie = {}
for i in range(N):
    for id, off, sp, full, q, *_ in b[i]:
        if q and 0.05 < q[0] < 0.95 and sp > 0.2 and 0 < full < 1: idzie.setdefault(id, []).append(i)
print('przejścia:', {k: (v[0], v[-1]) for k, v in idzie.items()})
for id, kl in idzie.items():
    s = kl[0] if len(kl) < 30 else kl[0]
    for i in range(max(0, s - 22), min(N, s + 30)):
        out = Image.new('RGB', (1280, 720)); d = ImageDraw.Draw(out)
        for c, k in enumerate(('dzis', 'nowe')):
            o = next((p for p in tor[k][i] if p[0] == id), None)
            if not o or not o[4]: continue
            x, y = o[4][0] * 1280, o[4][1] * 720 + 50
            out.paste(img(k, i).crop((int(x - 107), int(y - 120), int(x + 107), int(y + 120))).resize((642, 720), Image.LANCZOS), (640 * c, 0))
            tekst(d, (640 * c + 320, 676), f"{'dziś' if k == 'dzis' else 'nowe'}, {o[1]:.1f} m", 24, kolor(o[3]) if k == 'nowe' else 'white', True)
        tekst(d, (16, 14), 'ulica, zbliżenie x3: pełny ruch do 18 m, najwyżej 6 osób naraz', 24)
        out.save(f'{O}/ulica3/z/{n:04d}.jpg', quality=93); n += 1
print('zbliżeń klatek', n)

# wizja | 73d7325da | 743986d7a | po
import os
from PIL import Image, ImageDraw, ImageFont
from turkus import m
W=640;H=360;T=26
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(F,16)
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/z/po/'
K=[('prog','Próg'),('koi','Neon Koi'),('ulica-wsch','Ulica na wschód'),('ulica-zach','Ulica na zachód'),('zdobienia','Zdobienia'),('tel-koi','Neon Koi, telefon (low)'),('low-prog','Próg, telefon (low)'),('w-bok','10 m od baru, z boku')]
P=[('wiz','wzór'),('zdj9/po','przed (73d7325da)'),('r3zs2/po','poprzednia runda (743986d7a)'),('r5zs/po','po')]
def q(p,k):
    for c in (f'{p}/{k}.png',)+((f'r5zl/po/{k}.png',) if p=='r5zs/po' else ())+((O+k+'.png',) if p=='r3zs2/po' else ()):
        if os.path.exists(c): return c
c=Image.new('RGB',(4*W,(len(K)+2)*(H+T)+6*T+2*(180+T)+10),'#15131a');d=ImageDraw.Draw(c)
t=lambda x,y,s,k='#e8e4f0':d.text((x+8,y+4),s,font=f,fill=k)
def wiersz(y,k,o,box=None):
    for j,(p,w) in enumerate(P):
        t(j*W,y,f'{o}, noc, deszcz: {w}');s=q(p,k)
        if s:
            i=Image.open(s).convert('RGB');c.paste((i.crop(box) if box else i).resize((W,H),Image.LANCZOS),(j*W,y+T))
        else: t(j*W,y+T+160,'wzór nie ma tej kamery' if j==0 else 'nie robiono','#8a8494')
y=0
for k,o in K: wiersz(y,k,o);y+=H+T
wiersz(y,'prog','Kałuża przed Neon Koi, powiększenie (próg)',(330,540,650,720));y+=H+T
wiersz(y,'w-bok','Karpie na mokrym kamieniu, powiększenie (z boku)',(860,520,1180,700));y+=H+T
t(0,y,'Wycinek x 330-830, y 600-718 kadru próg. Cel: turkus 18-23%, p90 L 0,58-0,64, najjaśniejsze 5% w granicach 15 od wzoru, cień co najmniej 34,8%')
for j,(p,w) in enumerate(P): t(0,y+T*(j+1),f'{w}: {m(p+"/prog.png")}'.replace('turkus','turkus L>0,35:').replace('p90','| p90 L').replace('naj5','| najjaśniejsze 5% RGB').replace('cien','| cień całego kadru L<0,12:').replace('.',','))
y+=6*T
for p,w in (('r3m2/przed','przed (73d7325da)'),('r5m/po','po')):
    t(0,y,f'Marsz przed akwarium, co druga klatka (0,2 s, 0,3 m): {w}')
    for j in range(6):
        s=f'{p}/{j*2:03d}.png'
        if os.path.exists(s): c.paste(Image.open(s).convert('RGB').resize((426,240)).crop((0,60,426,240)),(j*427,y+T))
    y+=180+T
c.save('ark4.png');print(c.size);c.resize((1600,c.height*1600//c.width),Image.LANCZOS).save('ark4-maly.png')

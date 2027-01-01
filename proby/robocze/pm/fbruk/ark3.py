# wizja | main | 73d7325da | po
import os
from PIL import Image, ImageDraw, ImageFont
from turkus import m
W=640;H=360;T=26
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(F,16)
K=[('prog','Próg'),('koi','Neon Koi'),('ulica-wsch','Ulica na wschód'),('ulica-zach','Ulica na zachód'),('zdobienia','Zdobienia'),('tel-koi','Neon Koi, telefon (low)')]
P=[('wiz','wizja'),('zdj1/przed','main'),('zdj9/po','73d7325da'),('r3zs2/po','po')]
n=len(K)+1
c=Image.new('RGB',(4*W,n*(H+T)+6*T+2*(180+T)+10),'#15131a');d=ImageDraw.Draw(c)
t=lambda x,y,s,k='#e8e4f0':d.text((x+8,y+4),s,font=f,fill=k)
for i,(k,o) in enumerate(K):
    for j,(p,w) in enumerate(P):
        t(j*W,i*(H+T),f'{o}, noc, deszcz: {w}');q=f'{p}/{k}.png'
        if os.path.exists(q): c.paste(Image.open(q).convert('RGB').resize((W,H),Image.LANCZOS),(j*W,i*(H+T)+T))
        else: t(j*W,i*(H+T)+T+160,'wizja nie ma tej kamery' if j==0 else 'BRAK','#8a8494')
y=len(K)*(H+T)
for j,(p,w) in enumerate(P):
    t(j*W,y,f'Kałuża przed Neon Koi, powiększenie (próg): {w}');c.paste(Image.open(p+'/prog.png').convert('RGB').crop((330,540,650,720)).resize((W,H),Image.LANCZOS),(j*W,y+T))
y+=H+T;t(0,y,'Wycinek x 330-830, y 600-718 kadru próg. Cel: turkus 18-23%, p90 L 0,58-0,64, najjaśniejsze 5% w granicach 15 od wizji, cień co najmniej 34,8%')
for j,(p,w) in enumerate(P): t(0,y+T*(j+1),f'{w}: {m(p+"/prog.png")}'.replace('turkus','turkus L>0,35:').replace('p90','| p90 L').replace('naj5','| najjaśniejsze 5% RGB').replace('cien','| cień całego kadru L<0,12:').replace('.',','))
y+=6*T
for r,(p,w) in enumerate((('przed','73d7325da'),('po','po'))):
    t(0,y,f'Marsz przed akwarium, co druga klatka (0,2 s, 0,3 m): {w}')
    for j in range(6):
        q=f'r3m2/{p}/{j*2:03d}.png'
        if os.path.exists(q): c.paste(Image.open(q).convert('RGB').resize((426,240)).crop((0,60,426,240)),(j*427,y+T))
    y+=180+T
c.save('ark3.png');print(c.size);c.resize((1600,c.height*1600//c.width),Image.LANCZOS).save('ark3-maly.png')

from PIL import Image, ImageDraw, ImageFont
import os
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
H='../hud/'
R=[[('wzór: telefon, spokój',H+'fin-tel-spacer.png'),('przed','przed-tel-spokoj.png'),('po','po-tel-spokoj.png')],
[('wzór: telefon, walka',H+'fin-tel-walka.png'),('przed','przed-tel-walka.png'),('po','po-tel-walka.png')],
[('wzór: telefon, akordeon',H+'fin-tel-walka2.png'),('po: akordeon','po-tel-akord.png'),('po: zdrowie 25%','po-tel-ranna.png')],
[('wzór: rozpoznanie',H+'fin-tel-skradanie.png'),('po: ! ? …','po-tel-wykryta.png'),('po: z oczu, dzień','po-fpp-walka.png')],
[('wzór: komputer, spokój',H+'fin-pc-spacer.png'),('przed','przed-pc-spokoj.png'),('po','po-pc-spokoj.png')],
[('wzór: komputer, walka',H+'fin-pc-walka.png'),('przed','przed-pc-walka.png'),('po','po-pc-walka.png')],
[('po: komputer, akordeon','po-pc-akord.png'),('po: 667x375, skala 0,8, daltonizm, dzień','po-maly-walka.png'),('po: 667x375, akordeon','po-maly-akord.png')]]
W=532; hs=[240,240,240,240,300,300,300]
im=Image.new('RGB',(1600,sum(hs)+26*len(hs)),(12,13,20)); d=ImageDraw.Draw(im); y=0
for r,h in zip(R,hs):
    for i,(t,p) in enumerate(r):
        d.text((i*534+4,y+3),t,fill=(246,241,230),font=f)
        if os.path.exists(p):
            a=Image.open(p).convert('RGB'); k=min(W/a.width,h/a.height); im.paste(a.resize((int(a.width*k),int(a.height*k)),Image.LANCZOS),(i*534,y+26))
        else: d.text((i*534+4,y+60),'BRAK KADRU',fill=(255,80,80),font=f)
    y+=h+26
im.save('ark1.png')

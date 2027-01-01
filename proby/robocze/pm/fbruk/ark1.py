# python3 -I ark1.py : arkusz wzor | przed | po
import os
from PIL import Image, ImageDraw, ImageFont
W=620;H=349;T=26
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
R=[('zdobienia','Zdobienia, noc, deszcz','zdobienia'),('prog','Próg, noc, deszcz','prog'),('mega','Mega, noc, deszcz','mega'),('klinika','Przed kliniką, noc, deszcz','klinika'),('koi','Neon Koi, noc, deszcz','koi'),('ulica-wsch','Ulica na wschód, noc, deszcz','ulica-wsch'),('ulica-zach','Ulica na zachód, noc, deszcz','ulica-zach'),('dzien-zdobienia','Zdobienia, 13:00',None),('dzien-prog','Próg, 13:00',None),('tel-zdobienia','Zdobienia, telefon (low), noc, deszcz','zdobienia'),('tel-koi','Neon Koi, telefon (low), noc, deszcz','koi'),('grodzka','Grodzka (poza fragmentem), noc, deszcz',None)]
os.chdir(os.path.dirname(os.path.abspath(__file__)))
c=Image.new('RGB',(3*W,len(R)*(H+T)),'#15131a');d=ImageDraw.Draw(c)
for i,(k,n,w) in enumerate(R):
    y=i*(H+T)
    for j,(p,t) in enumerate(((w and f'wiz/{w}.png','wzór'),(f'zdj1/przed/{k}.png','przed'),(f'zdj1/po/{k}.png','po'))):
        d.text((j*W+8,y+4),f'{n}: {t}',font=f,fill='#e8e4f0')
        if p and os.path.exists(p): c.paste(Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS),(j*W,y+T))
        else: d.text((j*W+8,y+T+150),'wizja nie ma odpowiednika tej kamery' if j==0 else 'BRAK',font=f,fill='#8a8494')
c.save('ark1.png');print(c.size)

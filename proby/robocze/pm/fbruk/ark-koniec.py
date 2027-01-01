# wzór | przyjęty | po poprawkach
import os
from PIL import Image, ImageDraw, ImageFont
W=620;H=349;T=26
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
R=[('zdobienia','Zdobienia, noc, deszcz',1),('prog','Próg, noc, deszcz',1),('mega','Mega, noc, deszcz',1),('klinika','Przed kliniką, noc, deszcz',0),('koi','Neon Koi, noc, deszcz',0),('ulica-wsch','Ulica na wschód, noc, deszcz',0),('ulica-zach','Ulica na zachód, noc, deszcz',0),('w-prog','Latarnia przed Koi, noc, deszcz',0),('grodzka','Grodzka (poza fragmentem), noc, deszcz',0),('dzien-zdobienia','Zdobienia, 13:00',0),('dzien-prog','Próg, 13:00',0),('tel-zdobienia','Zdobienia, telefon (low), noc, deszcz',0),('tel-koi','Neon Koi, telefon (low), noc, deszcz',0)]
os.chdir(os.path.dirname(os.path.abspath(__file__)))
c=Image.new('RGB',(3*W,len(R)*(H+T)),'#15131a');d=ImageDraw.Draw(c)
for i,(k,n,w) in enumerate(R):
    y=i*(H+T)
    for j,(p,t) in enumerate(((w and f'wiz/{k}.png','wzór'),(f'zdj8/po/{k}.png','przyjęty'),(f'zdj9/po/{k}.png','po poprawkach'))):
        d.text((j*W+8,y+4),f'{n}: {t}',font=f,fill='#e8e4f0')
        if p and os.path.exists(p): c.paste(Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS),(j*W,y+T))
        else: d.text((j*W+8,y+T+150),'wizja nie ma odpowiednika tej kamery' if j==0 else 'BRAK',font=f,fill='#8a8494')
c.save('ark-koniec.png');print(c.size)

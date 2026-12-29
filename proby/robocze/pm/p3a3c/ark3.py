# ark1.py: wzór | przed | po, wiersz na kadr; brakujące kadry to szare pole
import os
from PIL import Image, ImageDraw
W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
R=[('zdobienia noc',W+'zdobienia.png','zdobienia-22'),('portal 3 m noc',None,'portal3-22'),('kartusz 3 m',None,'kart-22'),('Neon Koi',None,'koi-22'),('prog noc',W+'prog.png','prog-22'),('klinika gora',None,'klin-gora-22'),('zdobienia 13:00',None,'zdobienia-13'),('portal 13:00',None,'portal3-13'),('telefon low',None,'tel/zdobienia-22'),('telefon portal',None,'tel/portal3-22'),('pion',W+'zdobienia-pion.png','zdobienia-pion-22')]
w,h=530,298; H=sum((h if n!='pion' else 942)+4 for n,_,_ in R); A=Image.new('RGB',(3*w+8,H),'#444'); d=ImageDraw.Draw(A); y=0
for n,a,k in R:
    hh=h if n!='pion' else 942
    for i,p in enumerate([a,f'przed/{k}.png',f'po/{k}.png']):
        if p and os.path.exists(p): A.paste(Image.open(p).convert('RGB').resize((w,hh)),(i*(w+4),y))
        d.text((i*(w+4)+6,y+4),f"{n} | {['wzor','przed','po'][i]}",fill='white')
    y+=hh+4
A.save('ark3.png')

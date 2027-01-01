# wzór | przyjęty (786ff7fc8) | po poprawkach
import os
from PIL import Image, ImageDraw, ImageFont
from turkus import m
W=532;H=300;T=24
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(F,14)
R=[('prog','Próg',1),('koi','Neon Koi',0),('ulica-wsch','Ulica na wschód',0),('ulica-zach','Ulica na zachód',0),('zdobienia','Zdobienia',1),('w-bok','10 m od baru, z boku',0),('full-prog','Próg, sam look=full',1),('low-prog','Próg, telefon (low)',1),('tel-koi','Neon Koi, telefon (low)',0),('low-bok','10 m od baru, telefon (low)',0)]
def src(j,k):
    if j==0: return f'wiz/{"prog" if "prog" in k else k}.png'
    if j==2: return f'd6/{k}.png'
    return next((p for p in (f'r5zs/po/{k}.png',f'r5zl/po/{k}.png') if os.path.exists(p)),'')
Z=[('prog','Kałuża (próg), powiększenie',(330,540,650,720)),('low-prog','Kałuża (próg), telefon, powiększenie',(330,540,650,720)),('w-bok','Karpie na kamieniu, powiększenie',(860,520,1180,700)),('low-bok','Z boku, telefon, powiększenie',(640,440,1138,720))]
rows=[(k,n,w,None) for k,n,w in R]+[(k,n,'prog' in k,b) for k,n,b in Z]
c=Image.new('RGB',(3*W,len(rows)*(H+T)+5*T),'#15131a');d=ImageDraw.Draw(c)
for i,(k,n,w,b) in enumerate(rows):
    y=i*(H+T)
    for j,t in enumerate(('wzór','przyjęty','po poprawkach')):
        p=src(j,k) if j or w else ''
        d.text((j*W+8,y+4),f'{n}: {t}',font=f,fill='#e8e4f0')
        if p and os.path.exists(p):
            im=Image.open(p).convert('RGB');im=im.crop(b) if b else im
            s=min(W/im.width,H/im.height);im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS);c.paste(im,(j*W,y+T))
        else: d.text((j*W+8,y+T+130),'wzór nie ma tej kamery',font=f,fill='#8a8494')
y=len(rows)*(H+T);d.text((8,y+4),'Noc, deszcz. Wycinek x 330-830, y 600-718 kadru próg; cel: turkus od 18%, p90 L 0,58-0,64, cień całego kadru co najmniej 34,8%',font=f,fill='#e8e4f0')
for i,(t,p) in enumerate((('wzór','wiz/prog.png'),('przyjęty','r5zs/po/prog.png'),('po poprawkach','d6/prog.png'),('telefon: przyjęty | po',None))):
    s=m(p) if p else m('r5zl/po/low-prog.png')+' | '+m('d6/low-prog.png')
    d.text((8,y+T*(i+1)+2),f'{t}: {s}'.replace('.',',').replace('naj5','najjaśniejsze 5%').replace('cien','cień'),font=f,fill='#e8e4f0')
c.save('ark-koniec.png');print(c.size)

# ark-koniec.py <katalog po>: ark-koniec.png, DZIŚ | PRZYJĘTY | PO POPRAWKACH (wzory użytkownika są BEZ-KOPII, więc w ich miejscu jest stan z gry)
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
P=sys.argv[1]; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
po={os.path.basename(p):p for p in glob.glob(P+'/**/r5-*.png',recursive=True)}
for p in glob.glob('k9ci/**/r5-*.png',recursive=True): po[os.path.basename(p)]=p
L=[('Kaito zza ucha 1,3 m','high-cien-kaito-u13',(440,100,800,440)),('Kaito zza drugiego','high-cien-kaito-v13',(480,100,840,440)),('Ume tył 10 m','high-rzadA-ume-t100',(560,280,720,440)),('Seki noc 1,5 m','high-kat-seki-p15',(440,120,840,560)),('Seki cień dnia 1,5 m','high-cien-seki-p15',(440,120,840,560)),('Seki tył, cień dnia','high-cien-seki-t15',(440,120,840,560)),('Seki klinika','high-klinika-seki-p15',(440,120,840,560)),('Ume szelki, klinika','high-klinika-m15b',(10,540,270,720)),('usta Kaito','high-cien-kaito-p13',(440,100,840,620)),('Mori skroń','high-cien-m-l',(340,60,940,660)),('obsada','high-rzadA-rzad',(0,190,1280,700)),('obsada i tłum','high-rzadB-rzad',(0,190,1280,700)),('postacie, cień 3 m','high-cien-m3',(0,130,1280,680)),('postacie, słońce 3 m','high-slonce-m3',(0,190,1280,680)),('low: Seki noc','low-kat-seki-p15',(440,120,840,560)),('low: obsada','low-rzadA-rzad',(0,190,1280,700))]
rows=[];brak=[]
for t,n,c in L:
    r=[]
    for z,p in (('DZIŚ',f'k6/w/dzis-{n}.png'),('PRZYJĘTY',f'k6/w/r5-{n}.png'),('PO',po.get(f'r5-{n}.png',''))):
        if not os.path.exists(p): brak.append(z+' '+n); im=Image.new('RGB',(c[2]-c[0],c[3]-c[1]),(70,70,70))
        else: im=Image.open(p).convert('RGB').crop(c)
        r.append((f'{t}  {z}',im))
    rows.append(r)
def blok(r,w):
    k=w/r[0][1].width; h=round(r[0][1].height*k); A=Image.new('RGB',(w*3+8,h+22),(20,20,24)); d=ImageDraw.Draw(A)
    for i,(t,m) in enumerate(r): d.text((i*(w+4)+4,3),t,font=F,fill='white'); A.paste(m.resize((w,h),0 if k>1.5 else 1),(i*(w+4),22))
    return A
b=[blok(r,530) if r[0][1].width>1000 else blok(r,262) for r in rows]
out=[];i=0
while i<len(b):
    if b[i].width>1000: out.append(b[i]); i+=1
    elif i+1<len(b) and b[i+1].width<1000: A=Image.new('RGB',(1600,max(b[i].height,b[i+1].height)),(20,20,24)); A.paste(b[i],(0,0)); A.paste(b[i+1],(804,0)); out.append(A); i+=2
    else: out.append(b[i]); i+=1
A=Image.new('RGB',(1600,sum(x.height for x in out))); y=0
for x in out: A.paste(x,(0,y)); y+=x.height
A.save('ark-koniec.png'); A.save('ark-koniec.jpg',quality=82); print(A.size,'brak',brak)

import os
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3b/';Z='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16);W=640;H=360;rows=[]
def row(t,cells):
    s=Image.new('RGB',(3*W,H+26),(16,16,20));d=ImageDraw.Draw(s)
    for i,(n,f) in enumerate(cells):
        if f and os.path.exists(f): s.paste(Image.open(f).convert('RGB').resize((W-6,H),Image.LANCZOS),(i*W+3,26))
        d.text((i*W+8,4),(t+' · ' if i==0 else '')+n,font=F,fill=(235,235,235))
    rows.append(s)
A='ci2/po/';B='ci3/po/'
for k in('dachy','mega','zdobienia','prog'): row(k,[('wzór',Z+k+'.png'),('przyjęty',P+A+k+'.png'),('po poprawkach',P+B+k+'.png')])
for k,t,w in(('polnoc-dach','z dachu na północ 22:00','dachy'),('dach','Neon Koi 22:00','mega'),('zbior4','zbiorniki 4,5 m',0),('akw4','Akwedukt 5 m',0),('jarz4','Jarzmo 5 m',0),('d50','z 50 m',0),('dzien-polnoc-dach','13:00 północ',0),('dzien-dach','13:00 Neon Koi',0),('dzien-zbior4','13:00 zbiorniki',0),('dzien-jarz4','13:00 Jarzmo',0),('tel-polnoc','telefon',0),('full-polnoc','samo look=full',0)):
    row(t,[('wzór '+w if w else 'bez wzoru',Z+w+'.png' if w else None),('przyjęty',P+A+k+'.png'),('po poprawkach',P+B+k+'.png')])
row('skrzynki',[('tył Jarzma 22:00',P+B+'skrz-jarz.png'),('tył Nawisu 22:00',P+B+'skrz-naw.png'),('tył Nawisu 13:00',P+B+'dzien-skrz-naw.png')])
s=Image.new('RGB',(3*W,sum(r.height for r in rows)));y=0
for r in rows: s.paste(r,(0,y));y+=r.height
s.save(P+'ark-koniec.png');s.resize((840,round(s.height*840/s.width)),Image.LANCZOS).save(P+'ark-koniec-m.png');print(s.size)

from k import *
from PIL import ImageDraw,ImageFont
F='/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
b=ImageFont.truetype(F%'-Bold',24);n=ImageFont.truetype(F%'',18);t=ImageFont.truetype(F%'-Bold',30)
rows=[('zdobienia','Klinika','Witryny za jasne i za różowe, zgaszone okna czarne, gładka korona drzewa z lewej.'),
('prog','Neon Koi','Mało ciepłych okien, cienki szyld za latarnią, dom z lewej za jasny, bruk za czarny.'),
('mega','Deptak w stronę Bramy','Brakuje pionowych szyldów na ścianach. Mroczniej niż w wizji i bez wachlarza: tak ustalone.'),
('dachy','Widok z dachu','Osobny, późniejszy etap: ciemne dachy, wieże ucięte nad pasem mgły, okna jak kreski.')]
W=1600;m=16;w=(W-3*m)//2;h=round(w*9/16)
H=100+len(rows)*(h+74)+m
c=Image.new('RGB',(W,H),(20,17,26));d=ImageDraw.Draw(c)
d.text((m,14),'Ulica od kliniki do Neon Koi: wizja obok gry',font=t,fill='white')
d.text((m,62),'WIZJA',font=b,fill=(255,170,215));d.text((2*m+w,62),'GRA DZIŚ (noc, deszcz, nowy wygląd)',font=b,fill=(120,235,235))
y=100
for k_,a_,s in rows:
    c.paste(v(k_).resize((w,h),Image.LANCZOS),(m,y));c.paste(g(k_).resize((w,h),Image.LANCZOS),(2*m+w,y))
    d.text((m,y+h+6),a_,font=b,fill='white');d.text((m,y+h+38),s,font=n,fill=(215,210,225))
    assert d.textlength(s,font=n)<W-2*m
    y+=h+74
c.save(S+'fragment/arkusz.jpg',quality=88);print(c.size)
from m import st
st('dzien Koi front',g('dzien-prog'),(365,250,800,440));st('noc Koi front',g('prog'),(365,250,800,440))
st('dachy pas mgly',g('dachy'),(100,500,300,515));st('drzewo koi',g('koi'),(900,20,1270,380))

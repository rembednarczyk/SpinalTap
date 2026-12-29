import subprocess
from PIL import Image, ImageDraw, ImageFont
B='/tmp/claude-0/s/999399459739/scratchpad/pm/'; K=B+'koi2/'
W=Image.open(B+'p4/karp.png').convert('RGB')
cz=lambda x,y0,y1:W.crop((x,y0,x+764,y1))
A={'10':cz(31,490,918),'40':cz(31,993,1421),'dach':cz(31,2043,2470),'dzien':cz(31,2546,2973)}
Cc={'10':cz(1603,490,918),'40':cz(1603,993,1421),'dach':cz(1603,2043,2470),'dzien':cz(1603,2546,2973)}
w,h,cap=520,293,24
f=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
o=lambda p:Image.open(K+p).convert('RGB')
z=lambda i,x,y,w:i.crop((x,y,x+w,y+w*9//16))
pe='przed-full-elewacje/';pf='przed-full/'
R=[('Rzeźba, 22:00, ?look=full,elewacje: wzór A, przed, po',[(A['10'],'wzór A, 10 m'),(o(pe+'k10-22.png'),'przed (bez karpia), 10 m'),(o('n6/k10-1320.png'),'po, 10 m')]),
('',[(A['40'],'wzór A, 40 m'),(o(pe+'k40-22.png'),'przed, 40 m'),(o('n6/k40-1320.png'),'po, 40 m')]),
('',[(A['dach'],'wzór A, z dachu'),(o(pe+'dach-22.png'),'przed, z dachu'),(o('n6/dach-1320.png'),'po, z dachu')]),
('Fala w neonie przed startem i dolna rurka',[(o('n6/k10-1332.png'),'fala, 10 m, full,elewacje'),(o('n7/dach-1332.3.png'),'fala, z dachu, full,elewacje'),(o('n3/k10-1332.png'),'fala, 10 m, samo full')]),
('Przelot z 80 m, 22:00, full,elewacje, kąt 22 stopnie: poprzednia runda i po, z dwóch miejsc w poprzek deptaka',[(o('e6/l80-1335.png'),'poprzednio: start (z -72)'),(o('n2/l80-1335.5.png'),'po: start, to samo miejsce (z -72)'),(o('n2/l80b-1335.5.png'),'po: start, 5 m w bok (z -67)')]),
('',[(o('e6/l80-1340.png'),'poprzednio: lot (z -72)'),(o('n2/l80-1338.5.png'),'po: lot (z -72)'),(o('n2/l80b-1338.5.png'),'po: lot (z -67)')]),
('',[(o('e6/l80-1345.3.png'),'poprzednio: rozproszenie (z -72)'),(o('n2/l80-1344.png'),'po: początek rozproszenia (z -72)'),(o('robocze2/a4/l80b-1345.png'),'po: rozproszenie 1 s później (z -67)')]),
('Przelot z 80 m: samo ?look=full, 22:00',[(o('n3/l80b-1335.5.png'),'start, z -67'),(o('n3/l80b-1338.5.png'),'lot, z -67'),(o('n3/l80b-1344.png'),'rozproszenie, z -67')]),
('Przelot z 80 m, zwykły kąt gry (50 stopni), telefon i dzień',[(o('n7/l80g-1338.5.png'),'lot, 80 m, kąt 50'),(o('n5/l80b-1338.5.png'),'low, lot, 80 m'),(o('n4/l80b-800.png'),'13:00, lot, 80 m')]),
('Przelot z 40 m, 22:00, full,elewacje: poprzednia runda, po, po bez elewacji albo następna faza',[(o('e1/l40-1335.png'),'poprzednio: start'),(o('n1/l40-1335.5.png'),'po: start'),(o('n1/l40-1345.png'),'po: rozproszenie')]),
('',[(o('e1/l40-1340.png'),'poprzednio: lot'),(o('n1/l40-1338.5.png'),'po: lot'),(o('n3/l40-1338.5.png'),'po: lot, samo full')]),
('Przelot z 10 m, 22:00: poprzednia runda, po, wzór C albo samo full',[(o('e4/l10-1340.png'),'poprzednio: lot, warstwice na brzuchu'),(o('n1/l10-1338.5.png'),'po: lot'),(Cc['40'],'wzór C')]),
('',[(o('e6/l10r-1345.3.png'),'poprzednio: rozproszenie'),(o('n1/l10r-1345.png'),'po: rozproszenie'),(o('n3/l10-1338.5.png'),'po: lot, samo full')]),
('',[(o('n1/l10-1335.5.png'),'po: start, 10 m'),(z(o('n1/l10-1338.5.png'),400,200,320),'po: lot, wycinek'),(z(o('n1/l10r-1345.png'),440,0,320),'po: rozproszenie, wycinek')]),
('Poświata na bruku i ścianie, 22:00, full,elewacje',[(o('n6/pod-1330.png'),'bez ryby'),(o('n6/pod-1338.5.png'),'z rybą nad deptakiem'),(o('robocze2/r3.png'),'różnica razy 4 (szare: bez zmian)')]),
('Dzień, 13:00: rzeźba (wzór A, po, z dachu) i hologram słaby, co trzecia godzina gry',[(A['dzien'],'wzór A, 13:00'),(o('n4/k10-780.png'),'po, 13:00, 10 m'),(o('n4/dach-780.png'),'po, 13:00, z dachu')]),
('',[(Cc['dzien'],'wzór C, 13:00'),(o('n4/l10-800.png'),'po, lot, 10 m'),(o('n4/l40-800.png'),'po, lot, 40 m')]),
('Telefon (low), 22:00',[(o('n5/k10-1320.png'),'rzeźba, 10 m'),(o('n5/dach-1320.png'),'rzeźba, z dachu'),(o('n5/l10-1335.5.png'),'start, 10 m')]),
('',[(o('n5/l10-1338.5.png'),'lot, 10 m'),(o('n5/l10r-1345.png'),'rozproszenie, 10 m'),(o('n4/k40-780.png'),'high, 13:00, rzeźba z 40 m')])]
paski=[('Film 3 z deptaka, 35 m od ryby, full,elewacje, co 1,1 s (film3.mp4, 17 s)','film-pasek3.png'),('Film 4 z dachu kliniki, full,elewacje (film4.mp4)','film-pasek4.png'),('Film 5 z 80 m, samo full, kąt 22 stopnie (film5.mp4)','film-pasek5.png')]
H=70+sum((34 if t else 6)+h+cap for t,_ in R)
P=[]
for t,p in paski:
    i=o(p); i=i.resize((3*w,int(i.height*3*w/i.width)),Image.LANCZOS); P.append((t,i)); H+=34+i.height
S=Image.new('RGB',(3*w,H),(16,14,24)); d=ImageDraw.Draw(S)
d.text((8,8),'Neon Koi: karp A i wypływający hologram, druga runda (ADR-0143 P4)',font=f(26),fill=(255,255,255)); y=52
for t,r in R:
    if t: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34
    else: y+=6
    for i,(im,c) in enumerate(r):
        S.paste(im.resize((w,h),Image.LANCZOS),(i*w,y)); d.text((i*w+6,y+h+3),c,font=f(14,False),fill=(120,230,240))
    y+=h+cap
for t,i in P: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34; S.paste(i,(0,y)); y+=i.height
S.crop((0,0,3*w,y)).save(K+'ark2.png'); print(S.size,y)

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
M='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/koi/'
m=lambda n:Image.open(M+n).convert('RGB')
R=[('Pysk w zwrocie, 22:00: poprzednia runda (dziura), po pod samym ?look=full, po pod ?look=full,elewacje',[(z(m('m-klinika.png'),330,0,500),'przed, spod kliniki, 18 m, s. 1336,5, wycinek'),(z(o('m1/kl-1336.5.png'),330,0,500),'po, samo full'),(z(o('m2/kl-1336.5.png'),330,0,500),'po, full,elewacje')]),
('',[(z(m('m-gra.png'),380,0,560),'przed, z deptaka, 30 m, s. 1342, wycinek'),(z(o('m1/g30-1342.png'),380,0,560),'po, samo full'),(z(o('m2/g30-1342.png'),380,0,560),'po, full,elewacje')]),
('',[(z(o('m1/g30-1340.6.png'),380,0,560),'po, 30 m, głowa na wprost, s. 1340,6, samo full'),(o('m1/l40-1339.5.png'),'po, 40 m, s. 1339,5, samo full'),(o('m2/l40-1339.5.png'),'po, 40 m, s. 1339,5, full,elewacje')]),
('Zwrot z 80 m, 22:00, samo full: poprzednia runda (głowa biała) i po',[(z(o('f5/095.png'),250,70,320),'przed, s. 1340,5, wycinek'),(z(o('f8/095.png'),250,70,320),'po, s. 1340,5, wycinek filmu 8'),(z(o('m1/l80b-1340.5.png'),400,112,512),'po, zdjęcie 1280 x 720')]),
('',[(z(o('f5/102.png'),250,70,320),'przed, s. 1341,2, wycinek'),(z(o('f8/102.png'),250,70,320),'po, s. 1341,2, wycinek filmu 8'),(o('m3/l80b-1340.5.png'),'po, cały kadr, full,elewacje')]),
('Start: hologram kryje rzeźbę mocniej (jedna ryba zamiast dwóch), full,elewacje',[(o('n1/l10-1335.5.png'),'przed, 10 m'),(o('m2/l10-1335.5.png'),'po, 10 m'),(o('m2/l40-1335.5.png'),'po, 40 m')]),
('Lot bokiem i linie hologramu, full,elewacje: przed, po, wzór C',[(o('n1/l10-1338.5.png'),'przed, 10 m'),(o('m2/l10-1338.5.png'),'po, 10 m'),(Cc['40'],'wzór C')]),
('Start, lot i rozproszenie z 80 m, full,elewacje',[(o('m3/l80b-1335.5.png'),'start'),(o('m3/l80b-1338.5.png'),'lot'),(o('m3/l80b-1344.5.png'),'rozproszenie')]),
('Rozproszenie z 10 i 40 m, full,elewacje; ryba przed ścianą widziana z dachu',[(o('m3/l10r-1345.png'),'rozproszenie, 10 m'),(o('m3/l40-1345.png'),'rozproszenie, 40 m'),(o('m6/f4-1341.png'),'z dachu kliniki, s. 1341, samo full')]),
('Telefon (low), 22:00, full,elewacje',[(z(o('m4/kl-1336.5.png'),330,0,500),'low, spod kliniki, wycinek'),(o('m4/l40-1339.5.png'),'low, 40 m'),(o('m4/l80b-1340.5.png'),'low, 80 m')]),
('',[(o('m6/l10-1342.png'),'high, samo full, 10 m, s. 1342'),(o('m4/f4-1342.png'),'low, z dachu'),(o('n5/k10-1320.png'),'rzeźba na low, bez zmian')]),
('Dzień, 13:00: hologram słaby (poprzednia runda) i tylko od zmierzchu (teraz)',[(o('n4/l10-800.png'),'wersja słaba, 10 m, poprzednio'),(o('m5/l10-800.png'),'teraz: bez hologramu, ta sama chwila'),(o('m5/l80b-800.png'),'teraz, 80 m')]),
('Rzeźba, bez zmian w tej rundzie: wzór A, przed (bez karpia), po, 22:00',[(A['10'],'wzór A, 10 m'),(o(pe+'k10-22.png'),'przed'),(o('n6/k10-1320.png'),'po, full,elewacje')]),
('',[(A['40'],'wzór A, 40 m'),(o(pe+'k40-22.png'),'przed'),(o('n6/k40-1320.png'),'po, full,elewacje')]),
('',[(A['dach'],'wzór A, z dachu'),(o(pe+'dach-22.png'),'przed'),(o('n6/dach-1320.png'),'po, full,elewacje')]),
('',[(A['dzien'],'wzór A, 13:00'),(o('n4/k10-780.png'),'po, 13:00, 10 m'),(o('m6/k10-1320.png'),'po, 22:00, 10 m, samo full')])]
paski=[('Film 6 z deptaka, 35 m od ryby, full,elewacje (film6.mp4, 17 s)','film-pasek6.png'),('Film 7 z dachu kliniki, full,elewacje (film7.mp4)','film-pasek7.png'),('Film 8 z 80 m, samo full, kąt 22 stopnie (film8.mp4)','film-pasek8.png')]
H=70+sum((34 if t else 6)+h+cap for t,_ in R)
P=[]
for t,p in paski:
    i=o(p); i=i.resize((3*w,int(i.height*3*w/i.width)),Image.LANCZOS); P.append((t,i)); H+=34+i.height
S=Image.new('RGB',(3*w,H),(16,14,24)); d=ImageDraw.Draw(S)
d.text((8,8),'Neon Koi: karp A i wypływający hologram, trzecia runda (ADR-0143 P4)',font=f(26),fill=(255,255,255)); y=52
for t,r in R:
    if t: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34
    else: y+=6
    for i,(im,c) in enumerate(r):
        S.paste(im.resize((w,h),Image.LANCZOS),(i*w,y)); d.text((i*w+6,y+h+3),c,font=f(14,False),fill=(120,230,240))
    y+=h+cap
for t,i in P: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34; S.paste(i,(0,y)); y+=i.height
S.crop((0,0,3*w,y)).save(K+'ark3.png'); print(S.size,y)

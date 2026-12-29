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
pe='przed-full-elewacje/';pf='przed-full/'
R=[('Rzeźba, 22:00, ?look=full,elewacje: wzór A, przed, po',[(A['10'],'wzór A, 10 m'),(o(pe+'k10-22.png'),'przed, 10 m'),(o('p4/k10-1320.png'),'po, 10 m')]),
('',[(A['40'],'wzór A, 40 m'),(o(pe+'k40-22.png'),'przed, 40 m'),(o('p1/k40-1320.png'),'po, 40 m')]),
('',[(A['dach'],'wzór A, z dachu'),(o(pe+'dach-22.png'),'przed, z dachu'),(o('p1/dach-1320.png'),'po, z dachu')]),
('Rzeźba, 22:00, samo ?look=full: przed, po, po',[(o(pf+'k10-22.png'),'przed, 10 m'),(o('p5/k10-1320.png'),'po, 10 m'),(o('p5/k40-1320.png'),'po, 40 m')]),
('Rzeźba, 13:00 i telefon (low)',[(A['dzien'],'wzór A, 13:00'),(o('e2/k10-780.png'),'po, 13:00, 10 m'),(o('e2/dach-780.png'),'po, 13:00, z dachu')]),
('',[(o('p5low/k10-1320.png'),'low, 22:00, 10 m'),(o('p5low/dach-1320.png'),'low, 22:00, z dachu'),(o('e5/k10-780.png'),'low, 13:00, 10 m')]),
('Przelot, 22:00, ?look=full,elewacje: start, lot, rozproszenie',[(o('e1/l10-1335.png'),'start, 10 m'),(o('e4/l10-1340.png'),'lot, 10 m'),(o('e6/l10r-1345.3.png'),'rozproszenie, 10 m')]),
('',[(o('e1/l40-1335.png'),'start, 40 m'),(o('e1/l40-1340.png'),'lot, 40 m'),(o('e1/l40-1345.3.png'),'rozproszenie, 40 m')]),
('',[(o('e6/l80-1335.png'),'start, 80 m'),(o('e6/l80-1340.png'),'lot, 80 m'),(o('e6/l80-1345.3.png'),'rozproszenie, 80 m')]),
('Kształt hologramu (wzór C) i poświata na bruku',[(Cc['40'],'wzór C, 40 m'),(o('e4/bruk-1330.png'),'bruk bez ryby'),(o('e4/bruk-1341.png'),'bruk z rybą')]),
('Przelot, samo ?look=full, 22:00',[(o('e3/l10-1340.png'),'lot, 10 m'),(o('e7/l10r-1345.3.png'),'rozproszenie, 10 m'),(o('e7/l80-1340.png'),'lot, 80 m')]),
('Dzień: wersja słaba i co trzecia godzina gry (druga wersja: w dzień sama rzeźba, jak wyżej 13:00)',[(Cc['dzien'],'wzór C, 13:00'),(o('e2/l10-801.png'),'po, 13:00, 10 m'),(o('e2/l40-801.png'),'po, 13:00, 40 m')]),
('Telefon (low), przelot, 22:00',[(o('e5/l10-1335.png'),'start, 10 m'),(o('e5/l10-1340.png'),'lot, 10 m'),(o('e8/l10r-1345.3.png'),'rozproszenie, 10 m')])]
paski=[('Film 1 z deptaka, 17 s, co 1,1 s (film1.mp4)','film-pasek1.png'),('Film 2 z dachu, 17 s (film2.mp4)','film-pasek2.png')]
H=70+sum((34 if t else 6)+h+cap for t,_ in R)
P=[]
for t,p in paski:
    i=o(p); i=i.resize((3*w,int(i.height*3*w/i.width)),Image.LANCZOS); P.append((t,i)); H+=34+i.height
S=Image.new('RGB',(3*w,H),(16,14,24)); d=ImageDraw.Draw(S)
d.text((8,8),'Neon Koi: karp A i wypływający hologram (ADR-0143 P4)',font=f(26),fill=(255,255,255)); y=52
for t,r in R:
    if t: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34
    else: y+=6
    for i,(im,c) in enumerate(r):
        S.paste(im.resize((w,h),Image.LANCZOS),(i*w,y)); d.text((i*w+6,y+h+3),c,font=f(14,False),fill=(120,230,240))
    y+=h+cap
for t,i in P: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34; S.paste(i,(0,y)); y+=i.height
S.crop((0,0,3*w,y)).save(K+'ark1.png'); print(S.size,y)

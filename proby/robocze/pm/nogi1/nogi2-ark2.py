import os
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
W=2000
def strip(d,s,v,fr,crop):
    ims=[]
    for k in fr:
        im=Image.open(f'{P}/{d}/{s}-{v}-{k:04d}.png').convert('RGB'); w,h=im.size
        ims.append(im.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h))))
    cw=(W-90)//len(ims); ch=int(ims[0].height*cw/ims[0].width)
    R=Image.new('RGB',(W,ch+4),(20,20,20)); g=ImageDraw.Draw(R); g.text((6,ch//2),d[3:].upper(),fill='white',font=F(18))
    for i,(k,im) in enumerate(zip(fr,ims)):
        R.paste(im.resize((cw-4,ch)),(90+i*cw,0)); g.text((96+i*cw,2),f'{k/60:.3f}',fill='yellow',font=F(13))
    return R
def head(t):
    R=Image.new('RGB',(W,34),(50,50,60)); ImageDraw.Draw(R).text((8,6),t,fill='white',font=F(18)); return R
ALL=(0.05,.12,.95,.97); BOOT=(0.05,.6,.95,.93)
HEAD=(.2,.08,.8,.38); FIGHT=(.02,.12,.98,.95)
S=[('Zatrzymanie z biegu, 8 kolejnych klatek (1/60 s), z boku','stop','bok',range(84,92),ALL),
('Zatrzymanie z biegu, kolejne 8 klatek, wysokość butów','stop','bok',range(88,96),BOOT),
('Zatrzymanie z biegu, z przodu, co 4 klatki (dosuw butów po dostawieniu)','stop','przod',range(84,113,4),ALL),
('Bieg do sprintu, co druga klatka','chod','bok',range(179,195,2),ALL),
('Sprint do biegu, co trzecia klatka','chod','bok',range(251,273,3),ALL),
('Sprint do biegu, głowa i włosy, co druga klatka','chod','bok',range(252,268,2),HEAD),
('Pierwszy cios Seki z opuszczonych rąk, 8 kolejnych klatek (trafienie 0,750 s)','cios','bok',range(38,46),(.05,.15,.75,.9)),
('NOWE: Seki, pałka, drugi cios, 8 kolejnych klatek (trafienie 1,433 s)','palka-seki','bok',range(77,85),FIGHT),
('NOWE: Seki, pałka, cios w biegu, 8 kolejnych klatek (trafienie 1,383 s)','palka-bieg','bok',range(74,82),FIGHT),
('NOWE: Seki, pięść w biegu, 8 kolejnych klatek','cios-bieg','bok',range(73,81),FIGHT),
('Pałka Hebi: zamach, trafienie, powrót, co 7 klatek','cios','przod',range(139,195,7),(.1,.1,.95,.9)),
('Strzelec trafiony za niską osłoną, co 3 klatki (arena: to ujęcie nie skakało też przed)','oslona','bok',range(84,108,3),(.5,.2,1,.95)),
('Ranny strzelec chowa się za niską osłonę, co 3 klatki (przed też bez skoku)','oslona-ranny','bok',range(352,376,3),(.05,.15,1,.95))]
rows=[]
for t,s,v,fr,c in S: rows+= [head(t),strip('kl-przed',s,v,fr,c),strip('kl-po',s,v,fr,c)]
A=Image.new('RGB',(W,sum(r.height for r in rows))); y=0
for r in rows: A.paste(r,(0,y)); y+=r.height
A.save(P+'/ark2.png'); print(A.size)
# film: przed | po, 15 kl./s = 4 razy wolniej
os.makedirs(P+'/f2',exist_ok=True); n=0
FW,FH=1280,560
for t,s,v,a,b in [('Zatrzymanie z biegu, z boku','stop','bok',80,112),('Zatrzymanie z biegu, buty','stop','buty',80,112),('Zatrzymanie z biegu, z przodu','stop','przod',80,112),('Bieg do sprintu','chod','bok',176,212),('Sprint do biegu','chod','bok',244,272),('Sprint do biegu, głowa','chod','glowa',244,272),('Cios Seki','cios','bok',34,80),('Pałka Seki, dwa ciosy','palka-seki','bok',46,85),('Pałka Seki w biegu','palka-bieg','bok',68,108),('Pięść Seki w biegu','cios-bieg','bok',68,104),('Pałka Hebi','cios','przod',138,200),('Trafiony za osłoną','oslona','bok',83,113),('Ranny za osłonę','oslona-ranny','bok',345,384)]:
    for k in range(a,b+1):
        C=Image.new('RGB',(FW,FH),(20,20,20)); g=ImageDraw.Draw(C)
        for i,d in enumerate(('kl-przed','kl-po')):
            im=Image.open(f'{P}/{d}/{s}-{"bok" if v in ("buty","glowa") else v}-{k:04d}.png').convert('RGB')
            if v=='buty': w,h=im.size; im=im.crop((0,int(h*.58),w,int(h*.95)))
            if v=='glowa': w,h=im.size; im=im.crop((int(w*.2),int(h*.08),int(w*.8),int(h*.38)))
            z=min((FW//2-6)/im.width,(FH-40)/im.height); im=im.resize((int(im.width*z),int(im.height*z)))
            C.paste(im,(i*FW//2+(FW//2-im.width)//2,38+(FH-38-im.height)//2)); g.text((i*FW//2+10,8),('PRZED' if i==0 else 'PO')+f'  {t}  {k/60:.2f} s  (4x wolniej)',fill='white',font=F(17))
        hold=8 if k==b else 1
        for _ in range(hold): C.save(f'{P}/f2/{n:05d}.png',compress_level=1); n+=1
print(n)

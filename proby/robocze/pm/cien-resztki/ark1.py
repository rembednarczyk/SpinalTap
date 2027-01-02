import math,re
from PIL import Image,ImageDraw,ImageFont
try: F=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",15)
except: F=ImageFont.load_default()
B=262
def cut(f,m,dx=0,dy=0):
    im=Image.open(f).convert("RGB"); q=re.search(r"-(\d+)\.png$",f); d=int(q[1])/10 if "film" not in f else 2; fov=48 if "film" not in f else 40
    ppm=720/(2*math.tan(math.radians(fov/2))*d); s=ppm*m; x,y=360+dx*ppm,360-dy*ppm
    return im.crop((round(x-s/2),round(y-s/2),round(x+s/2),round(y+s/2))).resize((B,B),Image.LANCZOS if s>B else Image.NEAREST)
R=[("1. Kaito, szczeliny i za uchem; 2. Ume, brzegi stroju (słońce, 2 m)",[("","slonce-A-kaito-l-20",.3,-.06,0),("","slonce-A-kaito-v-20",.34,.05,0),("","slonce-A-ume-p-20",.4,0,-.16)]),
("3. Światło z tyłu: Mei i brązowowłosa (słońce); Mei nocą pod neonem",[("","slonce-A-mei-t-20",.36,.03,0),("","slonce-D-t1-t-20",.36,0,0),("","noc-D-mei-t-20",.4,0,0)]),
("4. Hana: słońce 3 m, słońce 5 m, noc 3 m",[("","slonce-A-hana-p-30",.36,0,0),("","slonce-D-hana-p-50",.5,0,0),("","noc-D-hana-p-30",.4,0,0)]),
("5. Chód, film 10 kl./s: Kaito 0,8 s, Mei 0,8 s, Hana 0,8 s",[("M","kaito",.0,0,0),("M","mei",0,0,0),("M","hana",0,0,0)]),
("7. Tłum, granica światła; jakość low: Hana",[("","slonce-C-o1-r-30",1.0,0,-.05),("","slonce-C-o6-l-30",1.0,0,-.05),("L","slonce-A-hana-p-30",.36,0,0)]),
("6. Mori, look=full,elewacje: poświata miasta przez głowę ZOSTAJE; Ume i Kaito pod tym samym look",[("F","cien-D-mori-l-13",.45,0,0),("F","cien-D-ume-p-20",.45,0,-.05),("F","cien-D-kaito-l-20",.45,0,0)])]
H=sum(B+26 for _ in R)+26+420
A=Image.new("RGB",(6*B+5*4,H),"white"); D=ImageDraw.Draw(A); y=0
for t,k in R:
    D.text((4,y+4),t+"   (pary: przed | po)",fill=0,font=F); y+=24
    for i,(w,n,m,dx,dy) in enumerate(k):
        q="low" if w=="L" else "high"
        for j,d in enumerate(["przed","po"]):
            if w=="M":
                im=Image.open(f"{d}/film-high-slonce-A-{n}/008.png").convert("RGB").crop((200,220,540,560)).resize((B,B),Image.LANCZOS)
            else: im=cut(f"{d}{'-full' if w=='F' else ''}/{q}-{n}.png",m,dx,dy)
            ImageDraw.Draw(im).text((4,3),d,fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0),font=F)
            A.paste(im,((2*i+j)*(B+4),y))
    y+=B+2
D.text((4,y+4),"Cała obsada, słońce, 5 m   (przed | po)",fill=0,font=F); y+=24
for j,d in enumerate(["przed","po"]):
    im=Image.open(f"{d}/high-slonce-D-rzad-50.png").convert("RGB"); w=(6*B+20-4)//2; im=im.crop((0,140,720,140+round(720*400/w))).resize((w,400),Image.LANCZOS); A.paste(im,(j*(w+4),y))
A.crop((0,0,A.width,y+400)).save("ark1.png"); print(A.size)

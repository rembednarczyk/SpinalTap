import math,re,os
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",14); B=262
def cut(f,m,dx=0,dy=0):
    if not os.path.exists(f): return Image.new("RGB",(B,B),(90,90,90))
    im=Image.open(f).convert("RGB"); d=int(re.search(r"-(\d+)\.png$",f)[1])/10
    ppm=720/(2*math.tan(math.radians(24))*d); s=ppm*m; x,y=360+dx*ppm,360-dy*ppm
    return im.crop((round(x-s/2),round(y-s/2),round(x+s/2),round(y+s/2))).resize((B,B),Image.LANCZOS if s>B else Image.NEAREST)
N,A,D,C="high-noc-D-","high-slonce-A-","high-slonce-D-","high-slonce-C-"
K=[("Noc: Mei z tyłu 2 m",N+"mei-t-20",N+"mei-t-20",.5,0,-.03),("Noc: brązowowłosa z tyłu 3 m",N+"t1-t-20",N+"t1-t-30",.6,0,-.05),
("Noc: Hana 2 m (dziś z 3 m)",N+"hana-p-30",N+"hana-p-20",.42,0,0),("Noc: Hana 3 m",N+"hana-p-30",N+"hana-p-30",.42,0,0),
("Słońce: Kaito z ukosa 2 m",A+"kaito-l-20",A+"kaito-l-20",.45,0,0),("Słońce: Kaito od tyłu z boku 2 m",A+"kaito-v-20",A+"kaito-v-20",.45,0,0),
("Słońce: Ume z tyłu 2 m",A+"ume-t-20",A+"ume-t-20",.5,.05,-.2),("Słońce: Mei z tyłu 2 m",A+"mei-t-20",A+"mei-t-20",.5,0,0),
("Bryła z tyłu 3 m",C+"o1-t-30",C+"o1-t-30",1.0,0,.35),("Bryła z boku 3 m",C+"o3-b-30",C+"o3-b-30",1.0,0,.35)]
W=6*B+20; H=5*(B+22)+22+300+22+B; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im); y=0
for i,(t,a,b,m,dx,dy) in enumerate(K):
    x=(i%2)*(3*B+12); d.text((x+3,y+3),t+":  dziś (main) | przyjęty | po poprawkach",fill=0,font=F)
    for j,f in enumerate(["przed/"+a,"k-prz/"+b,"k-po/"+b]): im.paste(cut(f+".png",m,dx,dy),(x+j*(B+2),y+20))
    if i%2: y+=B+22
d.text((3,y+3),"Spódnice, słońce 5 m:  dziś (main) | przyjęty | po poprawkach",fill=0,font=F)
for j,p in enumerate(["przed","k-prz","k-po"]):
    f=p+"/high-slonce-D-rzad-50.png"
    if os.path.exists(f): im.paste(Image.open(f).convert("RGB").crop((210,360,560,560)).resize((525,300),Image.LANCZOS),(j*530,y+20))
y+=322; d.text((3,y+3),"Tylko po poprawkach:  low noc Hana 2 m, Mei z tyłu | samo look=full: Hana 2 m, brązowowłosa z tyłu 2 m, Mori z profilu (poświata zostaje)",fill=0,font=F)
for j,(f,m) in enumerate([("low-noc-D-hana-p-20",.42),("low-noc-D-mei-t-20",.5),("full/high-cien-D-hana-p-20",.42),("full/high-cien-D-t1-t-20",.5),("full/high-cien-D-mori-l-13",.45)]): im.paste(cut("k-po/"+f+".png",m),(j*(B+4),y+20))
im.save("ark-koniec.png"); print(im.size)

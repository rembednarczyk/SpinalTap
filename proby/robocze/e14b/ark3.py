from PIL import Image,ImageDraw,ImageFont
import numpy as np
W='/root/wzor-seki/e14b/';N=W+'po-poprawkach/';f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
ref=Image.open('/root/wzor-seki/cialo.jpg').convert('RGB');I=[0,1,2,3] # kolejnosc w orto: przod, ukos, bok, tyl
A=lambda d,n:Image.open(d+f'orto-{n}/orto.png').convert('RGB')
a,b=(np.asarray(A(d,'stroj-po')).astype(int) for d in (W,N));print('strój: różnych pikseli',int((abs(a-b).max(2)>0).sum()))
a,b=(np.asarray(A(d,'cz-kurtka')).astype(int) for d in (W,N));print('kurtka: różnych pikseli',int((abs(a-b).max(2)>0).sum()))
def crop(d,n,i,box,w,h): return A(d,n).crop((i*640+box[0],box[1],i*640+box[2],box[3])).resize((w,h),Image.LANCZOS)
# zwykle widoki, fragment z tym samym kadrem przed i po
rows=[('Bluzka','cz-bluzka',(150,230,490,690)),('Spodnie, dół','cz-spodnie',(200,780,440,1180)),('Buty','cz-buty',(200,900,440,1180))]
cw,H=200,0;g=Image.new('RGB',(1600,2250),(20,22,28));q=ImageDraw.Draw(g);y=0
def napis(x,y,t,s=18): q.text((x,y),t,font=f(s),fill='white')
# wzor: cale postacie
napis(10,8,'Wzór: przód, ukos, bok, tył');k=ref.crop((60,45,1000,520)).resize((1100,556),Image.LANCZOS);g.paste(k,(250,40));y=610
for t,n,b in rows:
    w=200;h=int(w*(b[3]-b[1])/(b[2]-b[0]))
    napis(10,y+6,t+': przyjęty');napis(810,y+6,t+': po poprawkach')
    for i in range(4):
        g.paste(crop(W,n,i,b,w,h),(i*w,y+36));g.paste(crop(N,n,i,b,w,h),(800+i*w,y+36))
    y+=h+44
h=350;napis(10,y+6,'Kurtka: przyjęta (bez zmian)');napis(810,y+6,'Pełny strój w grze: po poprawkach (bez zmian)')
for i in range(4): g.paste(crop(N,'cz-kurtka',i,(0,60,640,1190),198,h),(i*200,y+36));g.paste(crop(N,'stroj-po',i,(0,60,640,1190),198,h),(800+i*200,y+36))
g=g.crop((0,0,1600,y+36+h));g.save(W+'ark-koniec.png');print(g.size)

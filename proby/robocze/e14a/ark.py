from PIL import Image,ImageDraw,ImageFont
import numpy as np
W='/root/wzor-seki/e14a/';f=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
ref=Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')
# przód, bok prawy, tył, ukos
R=[(60,318),(640,750),(812,1068),(350,570)];I=[0,2,3,1];CW=400;H=560
def wzor(a,b):
    k=H/500;c=ref.crop(((a+b)//2-int(CW/k/2),40,(a+b)//2+int(CW/k/2),540));return c.resize((CW,H),Image.LANCZOS)
def gra(n,i):
    o=Image.open(W+f'orto-{n}/orto.png').convert('RGB');c=o.crop((i*640+0,60,i*640+640,1190));k=H/c.height;c=c.resize((int(c.width*k),H),Image.LANCZOS)
    g=Image.new('RGB',(CW,H),c.getpixel((c.width-4,20)));g.paste(c,((CW-c.width)//2,0));return g.crop((0,0,CW,H))
a,b=(np.asarray(Image.open(W+f'orto-stroj-{k}/orto.png').convert('RGB')).astype(int) for k in('przed','po'));d=int((abs(a-b).max(2)>0).sum())
rows=[('Wzór',[wzor(*r) for r in R]),('Przed: co plik ma dziś pod ubraniem',[gra('pod-przed',i) for i in I]),('Po: całe ciało z warstwą podstawową (gra jeszcze go nie pokazuje)',[gra('pod-po',i) for i in I]),
('Seki w grze przed zmianą',[gra('stroj-przed',i) for i in I]),(f'Seki w grze po zmianie: {d} pikseli z {a.shape[0]*a.shape[1]} różni się, najwięcej o {int(abs(a-b).max())}/255',[gra('stroj-po',i) for i in I])]
g=Image.new('RGB',(1600,len(rows)*(H+44)),(20,22,28));q=ImageDraw.Draw(g)
for r,(t,c) in enumerate(rows):
    y=r*(H+44);q.text((14,y+8),t,font=f(22),fill='white')
    for k,(x,n) in enumerate(zip(c,('przód','bok','tył','ukos'))): g.paste(x,(k*CW,y+44));q.text((k*CW+10,y+50),n,font=f(16),fill=(20,22,28))
g.save(W+'ark1.png');print(g.size,d)

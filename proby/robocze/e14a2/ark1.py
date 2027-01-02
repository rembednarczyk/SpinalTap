import sys;sys.argv=['x'];sys.path.insert(0,'.')
import zloz;from PIL import Image,ImageDraw,ImageFont
W=zloz.W;f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s);I=(0,2,3,1);CW=400
rows=[]
def row(t,c,h): rows.append((t,c,h))
y0,y1=-.02,1.62;H=800
row('Wzór: przód, bok, tył, ukos',[zloz.wz(i,y0,y1,CW,H) for i in I],H)
for t,n in(('Dziś (ciało bez rysunku), ta sama skala','pod-przed'),('Nowe, ta sama skala','pod-po')):
    o=Image.open(W+f'orto-{n}/orto.png').convert('RGB');row(t,[zloz.gra(o,i,y0,y1,CW,H) for i in I],H)
g=lambda n,w=CW,h=533:Image.open(W+f'gra/{n}.png').convert('RGB').resize((w,h),Image.LANCZOS)
row('Nowe w grze: Rynek, 13:00',[g('po-'+k) for k in('przod','bok','tyl','ukos')],533)
row('Nowe w grze: noc, 22:00, przy neonach',[g('po-noc-'+k) for k in('przod','bok','tyl','ukos')],533)
row('Zbliżenia, dziś i nowe: dłoń z przedramieniem, kolano z goleniem',[g(k) for k in('przed-dlon','po-dlon','przed-kolano','po-kolano')],533)
row('Zbliżenia, dziś i nowe: stopa, bark z obojczykiem',[g(k) for k in('przed-stopa','po-stopa','przed-bark','po-bark')],533)
p=Image.open(W+'pozy/pozy.png').convert('RGB');P=[p.crop((x,y,x+400,y+600)).resize((400,600)) for x,y in((1600,0),(0,600),(400,600))]
row('Pozy: kucanie, siad, ręce zgięte (telefon)',P,600)
row('Seki ubrana z 2 m, dziś i nowe dłonie (próba, nie w grze)',[g(k) for k in('stroj-ubrana','dlonie-ubrana','stroj-ubranabok','dlonie-ubranabok')],533)
T=40;A=Image.new('RGB',(1600,sum(h+T for *_,h in rows)),(20,22,28));d=ImageDraw.Draw(A);y=0
for t,c,h in rows:
    d.text((12,y+8),t,font=f(20),fill='white')
    for k,x in enumerate(c): A.paste(x.crop((0,0,CW-2,h)),(k*CW,y+T))
    y+=h+T
A.save(W+'ark1.png');print(A.size)

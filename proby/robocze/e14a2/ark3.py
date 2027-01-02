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
import re
src=open('para.py').read();ns={}
def wyc(path):
    sys.argv=['x','nic',path];e={};t=src[:src.index('n=6')];exec(t,e);return e
V=[(0,-.08,.06,.085),(1,0,.055,.13),(1,-.13,1.17,.12),(3,-.12,1.17,.12),(1,-.07,1.03,.11),(3,-.07,1.02,.1),(1,0,.5,.2),(2,.05,.83,.1)]
A1=wyc(W+'orto-r2/orto.png');A2=wyc(W+'orto-pod-po/orto.png')
for part in (V[:4],V[4:]):
    for t,fn in (('Zbliżenia z tych samych widoków: wzór',A1['ref']),('poprzednia runda',A1['gra']),('nowe',A2['gra'])): row(t,[fn(*v).resize((400,400),Image.LANCZOS) for v in part],400)
row('Nowe w grze: Rynek, 13:00',[g('po-'+k) for k in('przod','bok','tyl','ukos')],533)
row('Nowe w grze: noc, 22:00, przy neonach',[g('po-noc-'+k) for k in('przod','bok','tyl','ukos')],533)
row('Zbliżenia, dziś i nowe: dłoń z przedramieniem, kolano z goleniem',[g(k) for k in('przed-dlon','po-dlon','przed-kolano','po-kolano')],533)
row('Zbliżenia, dziś i nowe: stopa, bark z obojczykiem',[g(k) for k in('przed-stopa','po-stopa','przed-bark','po-bark')],533)
p=Image.open(W+'pozy/pozy.png').convert('RGB');P=[p.crop((x,y,x+400,y+600)).resize((400,600)) for x,y in((1600,0),(0,600),(400,600))]
row('Dzień, przód uda: nowe w grze | próba bez cienia własnego postaci | próba z progiem cienia własnego 0,3 zamiast 0,1 (shader, nie w zmianie)',[Image.open(W+f'gra/{n}.png').convert('RGB').crop((280,470,500,755)).resize((400,518),Image.LANCZOS) for n in('po-przod','bezcienia-przod','prog-przod')],518)
row('Pozy: kucanie, siad, ręce zgięte (telefon)',P,600)
row('Seki ubrana z 2 m, dziś i nowe dłonie (próba, nie w grze)',[g(k) for k in('stroj-ubrana','dlonie-ubrana','stroj-ubranabok','dlonie-ubranabok')],533)
T=40;A=Image.new('RGB',(1600,sum(h+T for *_,h in rows)),(20,22,28));d=ImageDraw.Draw(A);y=0
for t,c,h in rows:
    d.text((12,y+8),t,font=f(20),fill='white')
    for k,x in enumerate(c): A.paste(x.crop((0,0,CW-2,h)),(k*CW,y+T))
    y+=h+T
A.save(W+'ark3.png');print(A.size)

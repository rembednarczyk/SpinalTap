import sys;sys.argv=['x'];sys.path.insert(0,'.')
import zloz;from PIL import Image,ImageDraw,ImageFont
W=zloz.W;f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s);CW=400;rows=[]
def row(t,c,h): rows.append((t,c,h))
O={n:Image.open(W+f'orto-{n}/orto.png').convert('RGB') for n in('r3','pod-po')}
for t,i in(('przód',0),('bok',2),('tył',3),('ukos',1)):
    row(f'{t}: wzór | runda 3 | runda 4, ta sama skala',[zloz.wz(i,-.02,1.62,CW,800)]+[zloz.gra(o,i,-.02,1.62,CW,800) for o in O.values()],800)
def g(n,d='gra'): return Image.open(W+f'{d}/{n}.png').convert('RGB').resize((CW,533),Image.LANCZOS)
for t,p in(('dzień na Rynku, 13:00','po-'),('noc przy neonach, 22:00','po-noc-')):
    for k,n in(('przod','przód'),('bok','bok'),('tyl','tył'),('ukos','ukos')): row(f'{t}, {n}: (bez wzoru) | runda 3 | runda 4',[None,g(p+k,'gra-r3'),g(p+k)],533)
src=open('para.py').read();e={};sys.argv=['x','nic'];exec(src[:src.index('n=6')],e)
Z={'dlon':(2,0,.84,.13),'kolano':(0,-.08,.40,.15),'stopa':(1,0,.055,.13),'bark':(0,-.14,1.24,.13)}
for k,n in(('dlon','dłoń'),('kolano','kolano z goleniem'),('stopa','stopa'),('bark','bark')):
    v=Image.new('RGB',(CW,533),(20,22,28));v.paste(e['ref'](*Z[k]).resize((CW,CW),Image.LANCZOS),(0,66));row(f'zbliżenie, {n}: wzór | runda 3 | runda 4',[v,g('po-'+k,'gra-r3'),g('po-'+k)],533)
P=[Image.open(W+n).convert('RGB') for n in('gra-r3/pozy.png','pozy/pozy.png')]
for n,(x,y) in(('kucanie',(1600,0)),('siad',(0,600)),('ręce zgięte',(400,600))): row(f'poza, {n}: (bez wzoru) | runda 3 | runda 4',[None]+[p.crop((x,y,x+400,y+600)) for p in P],600)
for k,n in(('ubrana','przód'),('ubranabok','bok')): row(f'ubrana Seki z 2 m, {n}: (bez wzoru) | runda 3 | runda 4',[None,g('dlonie-'+k,'gra-r3'),g('dlonie-'+k)],533)
T=36;half=(len(rows)+1)//2;cols=[rows[:half],rows[half:]];A=Image.new('RGB',(2*3*CW+20,max(sum(h+T for *_,h in c) for c in cols)),(20,22,28));d=ImageDraw.Draw(A)
for j,c in enumerate(cols):
    y=0;X=j*(3*CW+20)
    for t,im,h in c:
        d.text((X+10,y+7),t,font=f(18),fill='white')
        for k,x in enumerate(im):
            if x: A.paste(x.crop((0,0,CW-2,h)),(X+k*CW,y+T))
        y+=h+T
A.save(W+'ark4.png');A.resize((1100,round(A.height*1100/A.width)),Image.LANCZOS).save(W+'ark4-maly.jpg',quality=88);print(A.size)

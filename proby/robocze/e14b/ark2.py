from PIL import Image,ImageDraw,ImageFont
import numpy as np
W='/root/wzor-seki/e14b/';f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
ref=Image.open('/root/wzor-seki/cialo.jpg').convert('RGB');I=[0,2,3,1];CW=400;H=560
def wzor(x,half):
    k=H/500;c=ref.crop((x-int(CW/k/2),35,x+int(CW/k/2),535));c=c.resize((CW,H),Image.LANCZOS);g=Image.new('RGB',(CW,H),(170,192,204));e=int(half*k);g.paste(c.crop((CW//2-e,0,CW//2+e,H)),(CW//2-e,0));return g
def gra(n,i):
    c=Image.open(W+f'orto-{n}/orto.png').convert('RGB').crop((i*640,60,i*640+640,1190));k=H/c.height;c=c.resize((int(c.width*k),H),Image.LANCZOS)
    g=Image.new('RGB',(CW,H),c.getpixel((c.width-4,20)));g.paste(c,((CW-c.width)//2,0));return g
a,b=(np.asarray(Image.open(W+f'orto-stroj-{k}/orto.png').convert('RGB')).astype(int) for k in('przed','po'));d=int((abs(a-b).max(2)>0).sum())
rows=[('Wzór',[wzor(*x) for x in ((188,126),(697,48),(940,124),(460,106))]),('Bluzka (nowa część, gra jej jeszcze nie pokazuje), po poprawce',[gra('cz-bluzka',i) for i in I]),('Kurtka',[gra('cz-kurtka',i) for i in I]),('Spodnie z ochraniaczami',[gra('cz-spodnie',i) for i in I]),('Buty',[gra('cz-buty',i) for i in I]),
 ('Pełny strój w grze: przed',[gra('stroj-przed',i) for i in I]),(f'Pełny strój w grze: po (różnych pikseli: {d})',[gra('stroj-po',i) for i in I])]
g=Image.new('RGB',(1600,len(rows)*(H+44)),(20,22,28));q=ImageDraw.Draw(g)
for r,(t,c) in enumerate(rows):
    y=r*(H+44);q.text((14,y+8),t,font=f(22),fill='white')
    for k,(x,n) in enumerate(zip(c,('przód','bok','tył','ukos'))): g.paste(x,(k*CW,y+44));q.text((k*CW+10,y+50),n,font=f(16),fill=(20,22,28))
g.save(W+'ark2.png');print(g.size,'różnych pikseli stroju',d)

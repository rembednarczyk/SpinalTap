import sys;sys.argv=['x'];sys.path.insert(0,'.')
import zloz;from PIL import Image,ImageDraw,ImageFont
W=zloz.W;f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s);CW,CH=520,1040
O={n:Image.open(W+f'orto-{n}/orto.png').convert('RGB') for n in('r3','pod-po')}
T=40;A=Image.new('RGB',(4*(2*CW+14),CH+T),(20,22,28));d=ImageDraw.Draw(A)
for j,(t,i) in enumerate((('przód',0),('bok',2),('ukos',1),('tył',3))):
    X=j*(2*CW+14);d.text((X+10,9),f'{t}: wzór | nowe',font=f(20),fill='white')
    A.paste(zloz.wz(i,-.02,1.62,CW,CH).crop((0,0,CW-2,CH)),(X,T));A.paste(zloz.gra(O['pod-po'],i,-.02,1.62,CW,CH).crop((0,0,CW-2,CH)),(X+CW,T))
A.save(W+'do-oceny-r4-wzor-nowe.jpg',quality=92);print(A.size)

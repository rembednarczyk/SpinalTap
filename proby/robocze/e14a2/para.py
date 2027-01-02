"""Wycinki wzoru nad wycinkami z gry w jednej skali. para.py <wyjście> [orto.png]"""
import sys;a=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
import zloz;from PIL import Image
W=zloz.W;o=Image.open(a[1] if len(a)>1 else W+'orto-pod-po/orto.png').convert('RGB');P=300;q_=Image.new('RGB',(o.width+2*P,o.height+2*P),(150,160,185));q_.paste(o,(P,P));H=o.height;o=q_
# widok (0 przód,1 ukos,2 bok,3 tył), środek od osi, środek wysokości, pół boku
R=[(2,.02,.07,.11),(0,0,.06,.13),(3,0,.08,.13),(1,0,.08,.16),(0,-.36,.82,.12),(2,0,.84,.12),(3,.36,.82,.12),(1,-.2,.85,.13),
 (3,0,1.03,.17),(2,0,1.02,.17),(1,0,1.05,.17),(0,0,1.24,.17),(2,.03,1.2,.13),(0,-.14,1.19,.09),(1,-.05,1.2,.17),(3,0,1.2,.17),
 (0,-.08,.45,.1),(3,-.08,.46,.1),(1,0,.46,.14),(2,.03,.47,.1),(0,0,.6,.17),(3,0,.6,.17),(2,.05,1.04,.08),(0,-.22,1.05,.08)]
S=330
def ref(i,x,y,r):k=.0035;return zloz.REF.resize((S,S),Image.LANCZOS,box=(zloz.CX[i]+(x-r)/k,512-(y+r)/k,zloz.CX[i]+(x+r)/k,512-(y-r)/k))
def gra(i,x,y,r):s=zloz.K*1.04;c=640*i+320+P;f=P+H-.05*zloz.K;return o.resize((S,S),Image.LANCZOS,box=(c+(x-r)*s,f-(y+r)*s,c+(x+r)*s,f-(y-r)*s))
n=6
for part in range(2):
    q=R[part*12:part*12+12];g=Image.new('RGB',(n*S+5*n,4*S+15))
    for k,v in enumerate(q):
        g.paste(ref(*v),((k%n)*(S+5),(k//n)*(2*S+10)));g.paste(gra(*v),((k%n)*(S+5),(k//n)*(2*S+10)+S))
    g.save(W+f'{a[0]}{part+1}.png')

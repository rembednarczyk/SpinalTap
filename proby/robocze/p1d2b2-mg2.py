import sys,colorsys,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
B={'mega':[('oś koniec',(590,505,690,560)),('oś przy ziemi',(590,555,690,575)),('oś lewo',(480,500,570,560)),('kurtyna',(500,440,680,500)),('prawo dal',(760,440,830,560))],'zdobienia':[('koniec ulicy',(0,560,60,620)),('koniec wyżej',(0,500,60,550))]}
def q(p,b):
    a=np.asarray(Image.open(p).convert('RGB').resize((1280,720),1)).astype(float)/255;a=a[b[1]:b[3],b[0]:b[2]].reshape(-1,3);c=np.median(a,0);h,s,_=colorsys.rgb_to_hsv(*c);l=a@[.2126,.7152,.0722]
    return f'L{c@[.2126,.7152,.0722]:.3f} h{h*360:3.0f} S{s:.2f} p10-90 {np.quantile(l,.1):.2f}-{np.quantile(l,.9):.2f}'
for k,r in B.items():
    for n,b in r:
        f=[S+'wizja/shots/mrok/'+{'mega':'deptak','zdobienia':'klinika'}[k]+'-szkic-mrok1.png',S+'pm/p1d2b/po/full/'+k+'-22.png']+[f'{S}pm/p1d2b/po2/{d}/{k}-22.png' for d in sys.argv[1:]]
        print(k[:4],f'{n:14}',' | '.join(q(p,b) for p in f))

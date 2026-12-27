import sys,colorsys,numpy as np
from PIL import Image
B={'mega':[('oś koniec',(590,505,690,560)),('oś przy ziemi',(590,555,690,575)),('kurtyna',(500,440,680,500)),('prawo dal',(760,440,830,560))],'zdobienia':[('koniec ulicy',(0,560,60,620)),('koniec wyżej',(0,500,60,550))]}
def q(p,b):
    a=np.asarray(Image.open(p).convert('RGB').resize((1280,720),1)).astype(float)/255;a=a[b[1]:b[3],b[0]:b[2]].reshape(-1,3);c=np.median(a,0);h,s,_=colorsys.rgb_to_hsv(*c);l=a@[.2126,.7152,.0722]
    return f'L{c@[.2126,.7152,.0722]:.3f} h{h*360:3.0f} S{s:.2f} p90 {np.quantile(l,.9):.2f}'
for k,r in B.items():
    for n,b in r: print(k[:4],f'{n:14}',' | '.join(q(f'{d}/{k}.png',b) for d in sys.argv[1:]))

from PIL import Image;import numpy as np
W='/root/wzor-seki/e14b/'
for d in ('','po-poprawkach/'):
    a=np.asarray(Image.open(W+d+'orto-cz-bluzka/orto.png').convert('RGB')).astype(int)
    for name,(x0,y0,x1,y1) in {'fałdy światło':(355,495,400,520),'dół szew':(320,550,400,562),'rękaw szew':(1920+405,305,1920+440,345),'dekolt przód':(300,292,345,304)}.items():
        r=a[y0:y1,x0:x1].reshape(-1,3);b=np.median(r,0);dist=np.abs(r-b).sum(1);o=np.argsort(-dist)[:25];print(d or 'przed',name,'tło',b,'najdalsze',r[o].mean(0).round(),'kontrast %.0f'%dist[o].mean())

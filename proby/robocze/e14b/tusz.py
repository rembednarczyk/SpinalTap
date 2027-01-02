from PIL import Image;import numpy as np
W='/root/wzor-seki/e14b/';R={}
for d in ('','po-poprawkach/'):
    a=np.asarray(Image.open(W+d+'orto-cz-bluzka/orto.png').convert('RGB')).astype(float)
    for name,(x0,y0,x1,y1) in {'fałdy':(355,495,400,548),'szew dołu':(300,549,400,560),'fałdy tył':(1920+340,495,1920+400,548),'szew rękawa':(378,300,398,330)}.items():
        r=a[y0:y1,x0:x1];b=np.median(r.reshape(-1,3),0);m=(b-r).sum(2);R.setdefault(name,[]).append(round(m[m<250].clip(0).sum()))
for n,(a,b) in R.items(): print(n,a,b,'%+.0f%%'%(100*(b/a-1)))

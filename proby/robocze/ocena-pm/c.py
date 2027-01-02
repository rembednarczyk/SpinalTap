import glob,os,numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter,minimum_filter
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={os.path.basename(x):x for z in ('zdj4','zdj5') for x in glob.glob(P+z+'/**/f-*.png',recursive=True)}
F.update({os.path.basename(x):x for x in glob.glob('f85/*.png')})
V=('1,zwykle','0.85,skala','0.7,skala')
L=lambda p:np.asarray(Image.open(p).convert('L'),float)
B={'caly':(0,120,1680,756),'kable/lampiony':(880,150,1400,300),'dalekie szyldy':(840,290,1060,440)}
for v in V:
    X=[L(F[f'f-{v}-{j:03d}.png']) for j in range(20,26)]
    for n,(x0,y0,x1,y1) in B.items():
        r=[]
        for a,b,c in zip(X,X[1:],X[2:]):
            hi=np.maximum(maximum_filter(a,9),maximum_filter(c,9));lo=np.minimum(minimum_filter(a,9),minimum_filter(c,9))
            r.append(((b>hi+12)|(b<lo-12))[y0:y1,x0:x1].mean()*1e4)
        print(v,n,np.round(r,1),round(np.mean(r),1))
o=Image.new('RGB',(1596,3*6*2*0+ 6*250))
for i in range(6):
    for j,v in enumerate(V):
        a=Image.open(F[f'f-{v}-{20+i:03d}.png']).convert('RGB').crop((840,260,1100,383+40))
        o.paste(a.resize((530,332),3).crop((0,40,530,288)),(j*533,i*250))
o.save('f85.png')

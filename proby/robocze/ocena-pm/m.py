import glob,os,numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter,minimum_filter
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={os.path.basename(x):x for z in ('zdj4','zdj5') for x in glob.glob(P+z+'/**/f-*.png',recursive=True)}
L=lambda p:np.asarray(Image.open(p).convert('L'),float)
for v in ('1,zwykle','0.7,skala'):
    fl=[];hf=[]
    for i in range(1,74):
        a,b,c=[L(F[f'f-{v}-{j:03d}.png']) for j in (i-1,i,i+1)]
        # migotanie: piksel poza zakresem otoczenia 9x9 obu sasiednich klatek
        hi=np.maximum(maximum_filter(a,9),maximum_filter(c,9)); lo=np.minimum(minimum_filter(a,9),minimum_filter(c,9))
        fl.append(((b>hi+12)|(b<lo-12))[120:].mean()*1e4)
    print(v,'migotanie na 10tys px: srednia',np.mean(fl).round(2),'mediana',np.median(fl).round(2),'max',np.max(fl).round(1))
G={}
for z in ('zdj1','zdj3','zdj4','zdj5','twarz'):
    G.update({os.path.basename(x):x for x in glob.glob(P+z+'/**/*.png',recursive=True)})
G.update({os.path.basename(x):x for x in glob.glob(P+'twarz/*.png')})
for k in ('telefon-high-deptak','telefon-high-rynek','telefon-high-poludnie','telefon-high-jazda','telefon-high-twarz','telefon-low-deptak','telefon-low-rynek','moj-high-deptak','moj-high-rynek','moj-high-twarz'):
    w=L(G[k+'-1,zwykle.png']);mx=maximum_filter(w,11);mn=minimum_filter(w,11);r=[]
    for v in ('0.85,skala','0.7,skala','0.6,skala','0.7,zwykle'):
        p=G.get(f'{k}-{v}.png')
        if p:
            x=L(p); dark=mn<40
            r.append((v,'jasne obok tuszu %.1f'%(((x>mx+15)&dark).mean()*1e4),'ciemne %.1f'%((x<mn-15).mean()*1e4)))
    print(k,r)

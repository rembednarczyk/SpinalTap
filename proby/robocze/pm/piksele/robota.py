import json,sys,subprocess,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
D='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/lok/'
J=[];P=[1680,756]
V=[('1 dzis','1','dzis',0,None),('0.7 zwykle','0.7','dzis',0,None)]
for a in sys.argv[2].split(','):
    way,sh,s=a.split(':'); V.append((f'{sh} {way} {s}',sh,way,float(s),P if way=='skala' else None))
for sc in sys.argv[1].split(','):
    for n,sh,way,s,pl in V: J.append(dict(z=f'{D}s-{sc}-{sh}.png',do=f'{D}w-{sc}-{n.replace(" ","_")}.png',sposob=way,sila=s,**({'plotno':pl} if pl else {})))
json.dump(J,open(D+'zad.json','w'))
subprocess.run(['node',D+'../proba.mjs',D+'zad.json'],check=True)
L=lambda p: np.asarray(Image.open(p).convert('RGB')).astype(float)@[.2126,.7152,.0722]
CROP={'deptak':[(1800,120,2000,220),(330,270,530,370),(1330,420,1530,520),(480,670,680,770)],'twarz':[(1060,800,1260,900),(1060,930,1260,1030),(1900,260,2100,360),(1560,210,1760,310)],'rynek':[(1100,400,1300,500)]}
if os.path.exists(D+'crop.json'): CROP.update(json.load(open(D+'crop.json')))
for sc in sys.argv[1].split(','):
    ref=L(D+f'w-{sc}-1_dzis.png'); gr=np.hypot(nd.sobel(ref,0),nd.sobel(ref,1)); edge=gr>120
    lo=nd.minimum_filter(ref,9);hi=nd.maximum_filter(ref,9)
    for n,*_ in V:
        im=L(D+f'w-{sc}-{n.replace(" ","_")}.png'); g=np.hypot(nd.sobel(im,0),nd.sobel(im,1))
        print(f'{sc:7} {n:16} blad na krawedziach {np.abs(im-ref)[edge].mean():6.2f} ostrosc {g[edge].mean()/gr[edge].mean():.3f} jasniej niz otoczenie {100*((im>hi+8)).mean():.3f}% ciemniej {100*((im<lo-8)).mean():.3f}%')
    C=CROP[sc]; W=600;H=300; o=Image.new('RGB',(W*len(C),(H+24)*len(V)),'white'); d=ImageDraw.Draw(o)
    for r,(n,*_) in enumerate(V):
        im=Image.open(D+f'w-{sc}-{n.replace(" ","_")}.png').convert('RGB')
        for c,b in enumerate(C): o.paste(im.crop(b).resize((W,H),Image.NEAREST),(c*W,r*(H+24)+24))
        d.text((4,r*(H+24)+4),n,fill='black')
    o.save(D+f'ark-{sc}.png')

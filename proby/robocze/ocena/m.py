exec(open('l.py').read().split("print(len(G)")[0])
B=[g for g in G if g['k'] in('piece','wild','throwup','buff','roller')]
W=[]
for g in B:
  for w in W:
    if any(math.dist((g['x'],g['z']),(q['x'],q['z']))<9 and abs(math.sin((q['yaw']-g['yaw'])/2))<.1 for q in w): w.append(g);break
  else: W.append([g])
for w in sorted(W,key=len,reverse=True):
  if len(w)>2: print(len(w),[q['n'] for q in w],round(w[0]['x']),round(w[0]['z']))
c=[w for w in W if len(w)>2];print('sciany',len(c),'NIE MALOWAC',sum(any(q['n']=='zamal-nie' for q in w) for w in c),'kleks/zamal',sum(any(q['n'] in('kleks','zamal') for q in w) for w in c))
for t in(25,45): print(t,sum(min(math.dist((g['x'],g['z']),p) for p in P)<t for g in G))
from PIL import Image
import numpy as np
def L(n,b):
  a=np.asarray(Image.open('/tmp/claude-0/s/999399459739/scratchpad/graffiti-zdj7/po/%s.png'%n).convert('RGB').crop(b)).astype(float)/255
  a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return float((a@[.2126,.7152,.0722]).mean())
a=L('akira4',(320,215,1000,480));w=L('akira4',(320,490,1000,560));print('akira4',a,w,a/w)
for n in('warstwy1','dzien-warstwy1'): print(n,'nana',L(n,(730,190,1010,300)),'tynk',L(n,(1060,220,1250,300)))
print('jutro mgla',L('jutro',(565,335,705,390)),'tynk',L('jutro',(760,335,900,390)))
im=[Image.open('moje/%s-13.png'%n).convert('RGB').crop(c) for n,c in(('sloncE1',(0,200,640,440)),('sloncE1',(560,200,1280,440)),('slonce2',(280,220,1280,480)),('hebi',(0,220,1280,560)))]
s=Image.new('RGB',(1300,1100));y=0
for i in im: i=i.resize((1300,int(i.height*1300/i.width)));i=i.crop((0,0,1300,i.height));s2=Image.new('RGB',(1300,y+i.height));s2.paste(s.crop((0,0,1300,y)),(0,0));s2.paste(i,(0,y));s=s2;y+=i.height
s.save('zoomx.png')

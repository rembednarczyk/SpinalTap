import sys, numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
SK={'zdobienia':S+'wizja/shots/mrok/klinika-szkic-mrok1.png','mega':S+'wizja/shots/mrok/deptak-szkic-mrok1.png','prog':S+'wizja/shots/pelna-moc-prog.png','dachy':S+'wizja/shots/pelna-moc-dachy.png'}
R={'zdobienia':[('klinika',(560,130,900,470)),('klinika 3p',(560,90,900,230)),('klinika 1p',(560,330,900,470)),('sasiad',(1000,120,1270,420)),('ramen',(400,230,540,470))],
'mega':[('lewa',(60,300,290,470)),('kosciol',(330,230,450,470)),('prawa',(1010,150,1270,360)),('prawa polowa',(640,0,1280,720)),('niebo',(330,20,900,60) )],
'prog':[('buks',(80,200,340,440)),('koi',(370,230,800,440)),('niebo',(640,2,1000,14))],
'dachy':[('niebo gora',(480,10,880,60)),('niebo dol',(560,250,800,300))]}
D=sys.argv[1:]
def A(p):
    a=np.asarray(Image.open(p).convert('RGB').resize((1280,720),3)).astype(float)/255; return a
def m(a,b):
    x,y,X,Y=b;c=a[y:Y,x:X].reshape(-1,3);l=c@[.2126,.7152,.0722]; mx=c.max(1);s=np.where(mx>0,(mx-c.min(1))/np.maximum(mx,1e-3),0); q=np.median(c,0)*255
    return f"L{np.median(l):.3f} S{np.median(s):.2f} ({q[0]:.0f},{q[1]:.0f},{q[2]:.0f}) cien{100*(l<.12).mean():.0f}%"
import os
for k,bs in R.items():
    ims=[('wzor',SK[k])]+[(d.rstrip('/').split('/')[-1],next((f for f in (f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(f)),None)) for d in D]
    ims=[(n,A(p)) for n,p in ims if p]
    for n,b in bs+[('caly',(0,0,1280,720))]: print(k,n,' | '.join(f'{t}: {m(a,b)}' for t,a in ims))

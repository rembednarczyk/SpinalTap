from PIL import Image
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/'
A=S+'pm/fszyldy/ark2-po/';W=S+'wizja/shots/pelna-moc-'
L=[(W+'prog.png',(200,320,760,635)),(A+'prog.png',(200,320,760,635)),
(A+'ulica-wsch.png',(0,280,420,516)),(A+'ulica-zach.png',(760,220,1180,456)),
(A+'butla.png',(0,240,1000,720)),(A+'dzien-ulica-wsch.png',(0,60,560,375)),
(A+'full-mega.png',(300,360,860,675)),(A+'full-mega.png',(860,100,1280,336)),
(A+'tel-koi.png',(300,180,1000,574)),(A+'tel-ulica-wsch.png',(0,60,560,375))]
o=Image.new('RGB',(1600,5*450))
for k,(p,b) in enumerate(L): o.paste(Image.open(p).convert('RGB').crop(b).resize((800,450),Image.LANCZOS),(k%2*800,k//2*450))
o.save('z2.png')
def lum(p,b=None):
    im=Image.open(p).convert('RGB'); im=im.crop(b) if b else im
    a=np.asarray(im)/255.; return a@[.2126,.7152,.0722],a
P=S+'fragment/zdj1/po/'
import os
for n in ['zdobienia','prog','mega']:
    for t,p in (('wzor',W+n+'.png'),('po',A+n+'.png')):
        l,a=lum(p); sat=(a.max(2)-a.min(2)); print(n,t,'med %.3f p90 %.3f sat>.5&max>.6 %.3f'%(np.median(l),np.percentile(l,90),((sat>.45)&(a.max(2)>.6)).mean()))
for t,p,b in (('wzor koi',W+'prog.png',(590,455,768,488)),('po prog koi',A+'prog.png',(575,420,765,447)),('po koi',A+'koi.png',(400,280,860,335)),('wzor 2 kurt',W+'mega.png',(570,420,800,540)),('po kurt',A+'mega.png',(570,420,800,540)),('tel kurt',A+'tel-mega.png',(570,420,800,540)),('full kurt',A+'full-mega.png',(570,420,800,540))):
    l,a=lum(p,b); s=a.max(2)-a.min(2);print(t,'med %.3f p90 %.3f sat %.3f'%(np.median(l),np.percentile(l,90),((s>.35)&(a.max(2)>.5)).mean()))

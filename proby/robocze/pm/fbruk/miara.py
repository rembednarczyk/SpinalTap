# python3 -I miara.py <katalog> ; L bruku i cieni, kropki
import sys,os
from PIL import Image
import numpy as np
def lum(f): return (np.asarray(Image.open(f).convert('RGB'))/255)@[.2126,.7152,.0722]
B={'bruk prog':('prog',(80,610,1200,715)),'bruk prog zakres 575':('prog',(80,575,1200,720)),'bruk zdob':('zdobienia',(280,640,1000,715)),'bruk klinika':('klinika',(160,600,1120,715)),'pas koi':('koi',(150,600,700,650)),'bruk koi':('koi',(100,620,900,715)),'bruk mega':('mega',(300,600,900,720)),'mgla mega':('mega',(590,520,760,590)),'bruk wsch':('ulica-wsch',(200,520,1100,720)),'bruk zach':('ulica-zach',(100,520,1200,720)),'pas prog pod sciana':('prog',(360,565,800,600)),'grodzka dol':('grodzka',(200,520,1100,720))}
def kropki(L):
    # grupa ciemnych 2x2 w odstepie 8 px: srodki cztery naroza, ciemniejsze od srodka i otoczenia
    g=L; r=4; n=0
    c=lambda dy,dx:np.roll(np.roll(g,-dy,0),-dx,1)
    b=sum(c(y,x) for y in(0,1) for x in(0,1))/4
    s=lambda dy,dx:np.roll(np.roll(b,-dy,0),-dx,1)
    kor=np.stack([s(-r,-r),s(-r,r),s(r,-r),s(r,r)]);mid=np.stack([s(-r,0),s(r,0),s(0,-r),s(0,r)]);zew=np.stack([s(-9,0),s(9,0),s(0,-9),s(0,9)])
    ok=(kor.max(0)<mid.min(0)*.88)&(kor.max(0)<zew.min(0)*.92)&(mid.min(0)>.06)
    ok[:12]=ok[-12:]=False;ok[:,:12]=ok[:,-12:]=False
    from collections import deque
    pts=list(zip(*np.nonzero(ok)));seen=[]
    for p in pts:
        if all(abs(p[0]-q[0])>6 or abs(p[1]-q[1])>6 for q in seen): seen.append(p)
    return seen
def kratka(L):
    # energia szachownicy o okresie 2-3 px wzgledem otoczenia
    d=np.abs(L-(np.roll(L,1,1)+np.roll(L,-1,1)+np.roll(L,1,0)+np.roll(L,-1,0))/4)
    return float((d/(L+.05))[1:-1,1:-1].mean())
for k in sys.argv[1:]:
    print('==',k[-40:])
    for n,(f,b) in B.items():
        p=f'{k}/{f}.png'
        if not os.path.exists(p): continue
        L=lum(p);x0,y0,x1,y1=b;C=L[y0:y1,x0:x1]
        print('%-22s med %.2f p10 %.2f p90 %.2f  L<.05 %4.1f%%  kratka %.3f'%(n,np.median(C),np.quantile(C,.1),np.quantile(C,.9),(C<.05).mean()*100,kratka(C)))
    for f in ('koi','prog','klinika','zdobienia','ulica-wsch','ulica-zach','mega'):
        p=f'{k}/{f}.png'
        if not os.path.exists(p): continue
        L=lum(p); y=440; s=kropki(L[y:]); print('%-11s cien L<.12 %4.1f%%  L<.05 %4.1f%%  kropki %d %s'%(f,(L<.12).mean()*100,(L<.05).mean()*100,len(s),[(int(a[1]),int(a[0]+y)) for a in s[:5]]))

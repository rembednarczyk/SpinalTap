"""Rysunek twarzy Seki: kreski, projektowane kształty cienia, tęczówka, włosy, ucho."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from gbr import hx
from canvas import smooth
import kob
ss=kob.ss
def paint(cv,H,st):
    """st: skin, ink, line, lipU, lipL, brow, lash (szerokość kreski), tony"""
    p=H.p;ex,ey=p['EYE'];E=p['EHW'];my=p['MY'];M=p['MHW'];INK=hx(st['ink']);LN=hx(st['line']);S=cv.stroke;t=np.linspace(-1,1,17);dn=p['NR'][6][0]-8.1;nx=p['nw']/.74;dy=ey-11.25;k=E/1.46
    red=hx(st['blush']);cv.ell((4.2,8.9+dy*.6),(1.0,.45),red,0,a=.16,blur=60,mirror=True);cv.ell((0,7.9+dn),(.5,.35),red,0,a=.12,blur=30)
    # projektowane cienie: spód nosa, górna warga, pod dolną wargą, oczodół
    cv.shade([(0,7.36+dn),(.55*nx,7.34+dn),(1.05*nx,7.42+dn),(.92*nx,7.20+dn),(.45*nx,7.04+dn),(0,7.0+dn),(-.45*nx,7.04+dn),(-.92*nx,7.20+dn),(-1.05*nx,7.42+dn),(-.55*nx,7.34+dn)],35)
    cv.shade([(-.45*M,my-1.06),(0,my-1.02),(.45*M,my-1.06),(.25*M,my-1.24),(0,my-1.30),(-.25*M,my-1.24)],45)
    cv.shade([(ex-1.45*k,ey+p['up']*.72),(ex-.9*k,ey+p['up']+.36),(ex+.1,ey+p['up']+.52),(ex+1.1*k,ey+p['up']+.38),(ex+1.75*k,ey+.28),(ex+1.0*k,ey+p['up']*.7),(ex,ey+p['up']*.95),(ex-.9*k,ey+p['up']*.8)],st.get('sock',45),mirror=True)
    # nos: kreska spodu, nozdrza, skrzydełko tylko w pełnym stylu
    S([(-.42*nx,7.06+dn),(0,6.98+dn),(.42*nx,7.06+dn)],.065,INK,.75,(0,0));cv.ell((.52*nx,7.19+dn),(.17*nx,.055),INK,-12,a=.8,mirror=True)
    if st.get('wing',1): S([(.98*nx,8.05+dn),(1.30*nx,7.82+dn),(1.22*nx,7.42+dn),(.98*nx,7.28+dn)],.075,LN,st.get('wing',1),(0,.1),True)
    # usta
    c=np.linspace(-1,1,15);yl=my+H.lip(c);w=M/1.72
    up=[(-.97*M,yl[0]),(-.55*M,my+.36),(-.20*M,my+.60),(0,my+.50),(.20*M,my+.60),(.55*M,my+.36),(.97*M,yl[-1]),(.5*M,my-.02),(0,my+.02),(-.5*M,my-.02)]
    lo=[(-.92*M,yl[0]-.04),(-.5*M,my-.04),(0,my),(.5*M,my-.04),(.92*M,yl[-1]-.04),(.60*M,my-.50),(.25*M,my-.76),(-.25*M,my-.76),(-.60*M,my-.50)]
    cv.fill(lo,hx(st['lipL']),st['lipa'],2);cv.fill(up,hx(st['lipU']),st['lipa'],2);cv.shade(up,70)
    S(np.stack([M*c,yl],1),.105,INK,1,(.35,.35));cv.ell((.98*M,yl[-1]),(.09,.06),INK,20,mirror=True)
    S([(-.42*M,my-.86),(0,my-.94),(.42*M,my-.86)],.055,LN,.8,(0,0));cv.fill([(-.42*M,my-.32),(-.12*M,my-.30),(-.05*M,my-.40),(-.35*M,my-.44)],hx('#fff1e6'),st['gl'])
    # oczy
    L=st['lash']
    for sg in(1,-1):
        u,l=H.lid(t,sg);X=ex+E*t;q=lambda a,b:np.stack([sg*np.asarray(a),ey+np.asarray(b)],1)
        S(q(np.append(X,[X[-1]+.20*k,X[-1]+.42*k]),np.append(u+L*.30,[u[-1]+.02,u[-1]+.14])),L,INK,1,(.35,.05),belly=.68)
        for a0,ln,an in((.70,.42,.62),(.88,.46,.42),(1.0,.44,.20)): # trzy kępki rzęs w zewnętrznym kąciku
            i=np.interp(a0,t,u);x0=ex+E*a0;S(q([x0,x0+ln*.6*k,x0+ln*k*1.15],[i+.10,i+.10+ln*an*.45,i+.12+ln*an*1.15]),.12,INK,1,(1,0),belly=.1)
        S(q(X[6:],l[6:]-.035),.055,INK,.85,(.0,.7));S(q(X[1:]+.02,u[1:]+.36*k+.03*t[1:]),.060,LN,.95,(0,.1))
        S(q([X[0]-.13,X[0]+.06,X[0]+.25],[u[0]-.05,l[1]+.02,l[2]-.02]),.06,INK,.8,(.2,0))
        if st.get('bag'): S(q(X[4:-3],l[4:-3]-.40),.045,LN,.5,(0,0))
    # brwi
    b=st['bw']
    for sg in(1,-1):
        by=ey+2.55*st.get('bh',1.)+(.06 if sg>0 else 0);tp=[(ex-1.45*k,by-.20),(ex-.3*k,by-.0),(ex+1.0*k,by+.10),(ex+2.15*k,by-.36)];bt=[(ex+2.15*k,by-.36),(ex+1.0*k,by+.10-b*.75),(ex-.3*k,by-b),(ex-1.42*k,by-.20-b*.9)]
        cv.fill([(sg*x,y) for x,y in np.vstack([smooth(tp),smooth(bt)])],hx(st['brow']),1,0,smoothed=False)
    if st.get('cheek'): S([(5.2,7.6),(4.9,6.6),(4.45,5.7)],.05,LN,.45,(0,0),True)
    if st.get('cheek'): cv.fill([(-.16,8.40+dn),(.03,8.55+dn),(0,8.15+dn),(-.18,8.05+dn)],hx('#fff4e8'),.5)
    for sg in(1,-1): cv.stroke([(sg*3.6,-2.0),(sg*2.8,-4.0),(sg*1.6,-6.8)],.055,LN,.55,(0,.1))
    S([(-.55,-6.0),(-.25,-5.6)],.05,LN,.4,(0,0))
    for q in(1,-1): cv.stroke([(.6,2.25),(-.3,2.9),(-1.1,4.6),(-1.4,6.2)],.06,INK,.6,(0,.2),view=q)
def under(sh,P):
    x,y,z=P[...,0],P[...,1],P[...,2];yj=np.interp(z,[-3,-1.3,-.4,2.2,5.2,7.6],[6.6,4.9,2.8,1.3,.05,-.3]);d=yj-y;wd=2.7*ss(-1.2,2.5,z)-.5*np.abs(x)/4
    m=(d>.08)&(d<np.maximum(wd,0))&(z>-3)&(y<5.5)&(z<8.3);from scipy.ndimage import gaussian_filter as g;return sh*(1-g(m.astype(np.float32),1.2))
def scalp(P,N):
    """Skóra pod włosami w kolorze włosów: linia włosów od czoła przez skroń za ucho."""
    x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];hl=np.interp(z,[-9,-4.5,-2.2,-1.2,1.0,3.2,5.0,6.4,8.2,9.6],[3.2,4.0,9.0,12.4,12.0,13.6,16.2,17.1,17.6,17.6]);return ss(-.12,.12,y-hl)
def iris(p,st,n=768):
    """Gałka: biel z cieniem powieki, pomarańczowa tęczówka z ciemną źrenicą, ostry błysk."""
    k2=2;m=n*k2;im=Image.new('RGB',(m,m),tuple(int(v*255) for v in hx(st['white'])));d=ImageDraw.Draw(im);k=m/4.4;X=lambda x:(2.2+x)*k;Y=lambda y:(2.2-y)*k;R=p['IR'];cy=p['irdy'];rx=R*st.get('oval',.90)
    d.rectangle([0,0,m,Y(p['up']*.62)],fill=tuple(int(v*255) for v in hx(st['white2'])))
    E=lambda r,c,dx=0,dy=0,q=1.:d.ellipse([X(dx-rx*r),Y(cy+dy+R*r*q),X(dx+rx*r),Y(cy+dy-R*r*q)],fill=c)
    E(1,(38,16,16));E(.88,(214,78,18));d.chord([X(-rx*.88),Y(cy+R*.88),X(rx*.88),Y(cy-R*.88)],196,344,fill=(110,36,24));d.pieslice([X(-rx*.88),Y(cy+R*.88),X(rx*.88),Y(cy-R*.88)],28,152,fill=(255,136,36));E(.46,(150,46,20),0,-.0);E(.40,(22,14,22))
    d.ellipse([X(-rx*.50),Y(cy-R*.52),X(rx*.50),Y(cy-R*.78)],fill=(255,186,92));E(.88 and .22,(255,253,246),-rx*.36,R*.40,1.15);E(.09,(255,235,215),rx*.42,-R*.30);return im.resize((n,n),Image.BOX)
def hairtex(st,size=(512,1024),seed=4):
    """Włosy: czarnogranatowa baza, ciemne rowki, jedno ostre, poszarpane pasmo błysku. v wzdłuż kosmyka."""
    W,H=size;k=2;im=Image.new('RGB',(W*k,H*k),tuple(int(v*255) for v in hx(st['h0'])));d=ImageDraw.Draw(im);r=np.random.default_rng(seed);C=lambda s:tuple(int(v*255) for v in hx(s))
    def lock(x,y,l,w,c): t=np.linspace(0,1,9);h=np.sin(np.pi*t**.8);d.polygon([((x+w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(9)]+[((x-w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(8,-1,-1)],fill=c)
    for _ in range(70): lock(r.random(),r.uniform(-.1,.8),r.uniform(.25,.7),r.uniform(.008,.03),C(st['h1']))
    for _ in range(26): lock(r.random(),r.uniform(-.1,.8),r.uniform(.25,.7),r.uniform(.006,.016),C(st['h2']))
    x=0
    while x<1: # pasmo błysku
        w=r.uniform(.010,.034)
        if r.random()<st.get('hd',.62): lock(x+w/2,st['hy']+r.uniform(-.035,.035),r.uniform(.06,.15),w*.95,C(st['h3']))
        x+=w
    return im.resize((W,H),Image.BOX)

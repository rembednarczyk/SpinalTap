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
    if st.get('sock'): cv.shade([(ex-1.45*k,ey+p['up']*.72),(ex-.9*k,ey+p['up']+.36),(ex+.1,ey+p['up']+.52),(ex+1.1*k,ey+p['up']+.38),(ex+1.75*k,ey+.28),(ex+1.0*k,ey+p['up']*.7),(ex,ey+p['up']*.95),(ex-.9*k,ey+p['up']*.8)],st.get('sock',45),mirror=True)
    # płat cienia przy grzbiecie nosa, po stronie dalszej od światła
    b=st.get('nos',1.);cv.shade([(.20*nx,7.9+dn),(.22*nx,8.8+dn),(.40,9.9+dn),(.72,11.0+dn),(.98,11.5+dn),(1.0,10.7+dn),(.80*b,9.6+dn),(.72*b,8.7+dn),(.92*b,7.95+dn),(.98*b,7.40+dn),(.80*b,7.16+dn),(.40*nx,7.08+dn),(.24*nx,7.35+dn)],64)
    # nos: kreska spodu, nozdrza, skrzydełko tylko w pełnym stylu
    S([(-.42*nx,7.06+dn),(0,6.98+dn),(.42*nx,7.06+dn)],.065,INK,.75,(0,0));cv.ell((.52*nx,7.19+dn),(.17*nx,.055),INK,-12,a=.8,mirror=True)
    if st.get('wing',1): S([(.98*nx,8.05+dn),(1.30*nx,7.82+dn),(1.22*nx,7.42+dn),(.98*nx,7.28+dn)],.075,LN,st.get('wing',1),(0,.1),True)
    # usta
    c=np.linspace(-1,1,15);yl=my+H.lip(c);w=M/1.72
    up=[(-.97*M,yl[0]),(-.55*M,my+.36),(-.20*M,my+.60),(0,my+.50),(.20*M,my+.60),(.55*M,my+.36),(.97*M,yl[-1]),(.5*M,my-.02),(0,my+.02),(-.5*M,my-.02)]
    lo=[(-.92*M,yl[0]-.04),(-.5*M,my-.04),(0,my),(.5*M,my-.04),(.92*M,yl[-1]-.04),(.60*M,my-.50),(.25*M,my-.76),(-.25*M,my-.76),(-.60*M,my-.50)]
    cv.fill(lo,hx(st['lipL']),st['lipa'],2);cv.fill(up,hx(st['lipU']),st['lipa'],2);0
    S(np.stack([M*c,yl],1),.105,INK,1,(.35,.35));cv.ell((.98*M,yl[-1]),(.09,.06),INK,20,mirror=True)
    S([(-.42*M,my-.86),(0,my-.94),(.42*M,my-.86)],.055,LN,.8,(0,0));cv.fill([(-.42*M,my-.32),(-.12*M,my-.30),(-.05*M,my-.40),(-.35*M,my-.44)],hx('#fff1e6'),st['gl'])
    # oczy
    L=st['lash'];LA=hx(st['lashc'])
    for sg in(1,-1):
        u,l=H.lid(t,sg);X=ex+E*t;q=lambda a,b:np.stack([sg*np.asarray(a),ey+np.asarray(b)],1)
        S(q(X,u+L*.45*np.clip(1.25-.70*t**2,0,1)),L*1.35,LA,1,(.22,.60),belly=.60);cv.fill([(sg*a,ey+b_) for a,b_ in((ex+E*.45,np.interp(.45,t,u)+L*.95),(ex+E*.75,np.interp(.75,t,u)+L*.95),(ex+E+.02,u[-1]+L*.95),(ex+E+.42,u[-1]+.42),(ex+E+.16,u[-1]+.06),(ex+E*.98,u[-1]-.06),(ex+E*.85,np.interp(.85,t,u)-.02),(ex+E*.45,np.interp(.45,t,u)))],LA,1,0,smoothed=False)
        for a0,ln,an in(): # trzy kępki rzęs w zewnętrznym kąciku
            i=np.interp(a0,t,u);x0=ex+E*a0;S(q([x0,x0+ln*.6*k,x0+ln*k*1.15],[i+.10,i+.10+ln*an*.45,i+.12+ln*an*1.15]),.12,INK,1,(1,0),belly=.1)
        S(q(X[6:],l[6:]-.035),.055,INK,.85,(.0,.7));S(q(X[1:]+.02,u[1:]+st.get('fald',.72)*(1.1-.45*t[1:]**2)),.055,LN,.8,(0,.1))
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
def under(sh,P,N,L=.4):
    x,y,z=P[...,0],P[...,1],P[...,2];yj=np.interp(z,[-3,-1.3,-.4,2.2,5.2,7.6],[6.6,4.9,2.7,1.25,.10+L*.8,-.1+L]);d=yj-y;wd=2.3*ss(-1.2,2.5,z)-.5*np.abs(x)/4
    m=((d>.08)&(d<np.maximum(wd,0))&(z>-3)&(y<5.5)&(z<8.3))|((N[...,1]<-.62)&(y<yj+1.0)&(y>-2)&(z>-2.5)&(y<4.5))|((N[...,1]<-.30)&(d>-.75)&(d<.6)&(z>-2.5)&(z<5.2)&(y<4.5));from scipy.ndimage import gaussian_filter as g,binary_closing as bc,binary_fill_holes as bf;m=bf(bc(m,iterations=7));return sh*(1-g(m.astype(np.float32),1.2))
def scalp(P,N):
    """Skóra pod włosami w kolorze włosów: linia włosów od czoła przez skroń za ucho."""
    x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];hl=np.interp(z,[-9,-4.5,-2.2,-1.2,1.0,3.2,5.0,6.4,8.2,9.6],[3.2,4.0,9.0,12.4,12.0,13.6,16.2,17.1,17.6,17.6]);return ss(-.12,.12,y-hl)
def iris(p,st,n=768):
    """Gałka: biel z cieniem powieki, tęczówka w układzie z seki.vrm: grafit, granatowy brzeg u góry, pomarańczowy klin na dole."""
    k2=2;m=n*k2;C=lambda c:tuple(int(v*255) for v in hx(c));im=Image.new('RGB',(m,m),C(st['white']));d=ImageDraw.Draw(im);k=m/4.4;X=lambda x:(2.2+x)*k;Y=lambda y:(2.2-y)*k;R=p['IR'];cy=p['irdy'];rx=R*st.get('oval',.90)
    d.rectangle([0,0,m,Y(p['up']*.50)],fill=C(st['white2']))
    bx=lambda r,dx=0,dy=0,q=1.:[X(dx-rx*r),Y(cy+dy+R*r*q),X(dx+rx*r),Y(cy+dy-R*r*q)]
    d.ellipse(bx(1),fill=(24,16,22));d.ellipse(bx(.89),fill=C('#332f4a'));d.chord(bx(.89),200,340,fill=C('#241f3c'));d.arc(bx(.89),205,335,fill=C('#3a2fc0'),width=int(.085*R*k))
    d.pieslice(bx(.87),32,148,fill=C('#c22f0c'));d.pieslice(bx(.87),42,138,fill=C('#ff6a18'));d.pieslice(bx(.87),64,116,fill=C('#ff8a30'))
    d.ellipse(bx(.40),fill=C('#1d1620'));t=np.linspace(0,2*np.pi,40);a,b,q=.13*R,.27*R,np.radians(-24);g=lambda s_:[(X(rx*.40+a*s_*np.cos(u)*np.cos(q)-b*s_*np.sin(u)*np.sin(q)),Y(cy+R*.26+a*s_*np.cos(u)*np.sin(q)+b*s_*np.sin(u)*np.cos(q))) for u in t]
    d.polygon(g(1.22),fill=C('#d8dc7a'));d.polygon(g(1.),fill=(255,255,250));return im.resize((n,n),Image.BOX)
def hairtex(st,size=(512,1024),seed=4):
    """Włosy z dużych płatów: baza, kilka szerokich ciemnych pasm, jeden zwarty pas błysku o zębatym dole. v wzdłuż kosmyka."""
    W,H=size;k=2;C=lambda s:tuple(int(v*255) for v in hx(s));im=Image.new('RGB',(W*k,H*k),C(st['h0']));d=ImageDraw.Draw(im);r=np.random.default_rng(seed)
    def lock(x,y,l,w,c): t=np.linspace(0,1,13);h=np.sin(np.pi*t**.8);d.polygon([((x+w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(13)]+[((x-w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(12,-1,-1)],fill=c)
    for x in(.06,.24,.43,.62,.80,.97): lock(x+r.uniform(-.03,.03),r.uniform(.30,.5),r.uniform(.45,.7),r.uniform(.05,.10),C(st['h1']))
    for x in(.14,.36,.70): lock(x,r.uniform(.42,.6),r.uniform(.3,.5),r.uniform(.03,.05),C(st['h2']))
    x=.02;y=st['hy'];w_=st.get('hw',.05);up=[];lo=[]
    while x<.98:
        w=r.uniform(.05,.12);up+=[(x,y-w_*.35),(x+w/2,y-w_*r.uniform(.5,1.)),(x+w,y-w_*.35)];lo+=[(x,y+w_*.2),(x+w*.5,y+w_*r.uniform(.8,1.8)),(x+w,y+w_*.2)];x+=w
    d.polygon([(a*W*k,b*H*k) for a,b in up+lo[::-1]],fill=C(st['h3']));return im.resize((W,H),Image.BOX)

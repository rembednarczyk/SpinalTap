def edit(f,L):
    s=open(f).read()
    for a,b in L:
        assert s.count(a)>=1,(f,a[:80]); s=s.replace(a,b)
    open(f,'w').write(s)
edit('po/kob.py',[
("EYE=(3.0,10.35),ER=1.75,EZ=6.02,EHW=1.58,up=.80,lo=.48,slant=.12,MY=4.02","EYE=(3.36,10.35),ER=1.75,EZ=5.92,EHW=1.60,up=.82,lo=.58,slant=.12,MY=4.15,lift=.5,cb=.42,muz=.45,orb=.30"),
("fx=[.88,.73,.61,.61,.65,.755,.80,.795,.85,.875,","fx=[.88,.73,.61,.60,.57,.665,.735,.775,.85,.880,"),
("irdy=.10,sig=5.","irdy=.17,sig=5."),("IR=.88","IR=1.00"),
("EYE=(3.18,9.75),ER=2.0,EZ=5.70,EHW=1.62,up=1.06,lo=.66,slant=.08,MY=3.75","EYE=(3.46,9.75),ER=2.0,EZ=5.58,EHW=1.66,up=.92,lo=.62,slant=.09,MY=3.95,lift=.4,cb=.42,muz=.45,orb=.26"),
("fx=[.86,.71,.59,.59,.64,.745,.815,.83,.905,.945,","fx=[.86,.71,.59,.58,.56,.655,.745,.805,.905,.945,"),
("IR=1.16,irdy=.12","IR=1.14,irdy=.22"),
# kość policzkowa, zagłębienie przy ustach, dołek przy skroni, wargi w przód
("    return R\nclass Sculpt","    L=p['lift'];R[3,:6,1]+=np.array([.9,.85,.75,.55,.3,.1]);R[4,:4,1]+=np.array([.30,.28,.18,.05])+L*np.array([1,1,.8,.4]);R[5,:4,1]+=L*np.array([1,1,.8,.4]);R[6,:3,1]+=L*.4;R[4,:3,2]-=.35\n    return R\nclass Sculpt"),
("fr=ss(1.0,3.0,z)*ss(-.3,.5,y)*ss(18,16,y);z=z+(face_ops(x,y,z,p)-z)*fr","fr=ss(1.0,3.0,z)*ss(-.3,.5,y)*ss(18,16,y);z=z+(face_ops(x,y,z,p)-z)*fr;a=np.abs(x);sx=np.sign(x);ey=p['EYE'][1];my=p['MY'];fz=ss(1.5,4,z)\n        bc=p['cb']*ga(a,y,4.7,ey-1.75,1.9,1.15)*fz-p['orb']*ga(a,y,5.5,ey+.35,1.1,.8)*fz;bm=p['muz']*ga(a,y,3.1,my+.3,1.15,1.7)*fz;x=x+sx*(bc*.8-bm*.45);z=z+bc*.7-bm+.24*ga(a,y,0,my,1.5,.75)*fz"),
("for g1,g2,gx in((0,0,1),(.20,.15,1.08),(.55,.42,1.26)):","for g1,g2,gx in((0,0,1),(.38,.16,1.12),(.80,.44,1.32)):"),
("q=q[~((np.abs(c_)<1.05)&(q[:,1]<ey+u_+.12)&(q[:,1]>ey+l_-.10))]","q=q[~((np.abs(c_)<1.28)&(q[:,1]<ey+u_+1.0)&(q[:,1]>ey+l_-.40))]"),
("zip(s.eyes[sg],(1.,.94,.40))","zip(s.eyes[sg],(1.,1.,.28))"),
("w=np.where(low,.10+.90*bow**.7,w)","w=np.where(low,.06+.94*bow**1.25,w)"),
])
edit('po/malo.py',[
("cv.shade([(ex-1.45*k,ey+p['up']*.72)","if st.get('sock'): cv.shade([(ex-1.45*k,ey+p['up']*.72)"),
("    # nos: kreska spodu","    # płat cienia przy grzbiecie nosa, po stronie dalszej od światła\n    b=st.get('nos',1.);cv.shade([(.22*nx,8.0+dn),(.24*nx,9.0+dn),(.55,10.0+dn),(1.25,10.65+dn),(1.55,10.2+dn),(1.15*b,9.3+dn),(1.02*b,8.5+dn),(1.10*b,7.75+dn),(1.0*b,7.25+dn),(.45*nx,7.1+dn),(.26*nx,7.35+dn)],45)\n    # nos: kreska spodu"),
("cv.shade(up,70)","0"),
("    L=st['lash']\n","    L=st['lash'];LA=hx(st['lashc'])\n"),
("S(q(np.append(X,[X[-1]+.20*k,X[-1]+.42*k]),np.append(u+L*.30,[u[-1]+.02,u[-1]+.14])),L,INK,1,(.35,.05),belly=.68)","S(q(X,u+L*.42*np.clip(1.25-.75*t**2,0,1)),L,LA,1,(.25,.55),belly=.62);cv.fill([(sg*a,ey+b_) for a,b_ in((ex+E*.62,u[-4]+L*.55),(ex+E*.92,u[-1]+L*.62),(ex+E+.40,u[-1]+.30),(ex+E+.10,u[-1]-.02),(ex+E*.95,u[-1]-.05),(ex+E*.62,u[-4]))],LA,1,0,smoothed=False)"),
("for a0,ln,an in((.70,.42,.62),(.88,.46,.42),(1.0,.44,.20)):","for a0,ln,an in():"),
("u[1:]+.36*k+.03*t[1:]),.060,LN,.95,(0,.1))","u[1:]+st.get('fald',.72)*(1.1-.45*t[1:]**2)),.055,LN,.8,(0,.1))"),
("wd=2.7*ss(-1.2,2.5,z)","wd=2.9*ss(-1.2,2.5,z)"),
("def under(sh,P):\n","def under(sh,P,L=.4):\n"),("[6.6,4.9,2.8,1.3,.05,-.3]","[6.6,4.9,2.7,1.25,.10+L*.8,-.1+L]"),
])
s=open('po/malo.py').read();i=s.index('def iris(');j=s.index('def hairtex(');s=s[:i]+'''def iris(p,st,n=768):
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
''';open('po/malo.py','w').write(s)
s=open('po/buduj.py').read();i=s.index('ST=dict(');j=s.index('HAIR=dict(');s=s[:i]+'''ST=dict(
 v2=dict(skin='#f8dac6',gskin='#f3cdb8',ink='#43201f',lashc='#46151d',line='#a8604f',blush='#ee9c84',lipU='#cf8577',lipL='#e6a093',lipa=.9,gl=.7,lash=.36,bw=.26,brow='#1c2136',white='#f2ece4',white2='#bdb1b8',wing=.45,sock=0,nos=1.,h0='#151d31',h1='#0d1322',h2='#1c2740',h3='#48637f',hy=.30,cheek=0),
 v3=dict(skin='#f3cfb9',gskin='#edc4ad',ink='#371a1c',lashc='#381219',line='#96574a',blush='#e58f78',lipU='#bd7468',lipL='#d58d80',lipa=.9,gl=.7,lash=.40,bw=.32,brow='#171a2b',white='#efe8df',white2='#b0a4ac',wing=.8,sock=0,nos=1.12,fald=.62,h0='#121a2c',h1='#0a101d',h2='#19243b',h3='#54708c',hy=.30,cheek=0))
'''+s[j:];open('po/buduj.py','w').write(s)
edit('po/buduj.py',[
("sh=malo.under(sb,TP)","sh=malo.under(sb,TP,par['lift'])"),
("col[ey0:ey0+es,ex0:ex0+es]=np.asarray(et);sh=sh.copy()","col[ey0:ey0+es,ex0:ex0+es]=np.asarray(et);sb=sh.copy();sh=sh.copy()"),
("game=col*(1-k_)+col*np.array(hx('#b9807c'))*k_;sk_=hx(st['skin'])*255;g1=sk_*(game/sk_).clip(1e-4,1.1)**.55","sk_=hx(st['skin'])*255;k_=np.clip(((128-np.clip(sb,0,128))/128)[...,None]*1.6,0,1);g1=hx(st['gskin'])*255*(col/sk_).clip(1e-4,1.1)**.55*(1-k_+k_*np.array([.76,.63,.64]))"),
("uj=np.repeat([[.25,.10],[.25,.30],[.25,.60],[.25,.95]],9,0)","uj=np.stack([np.tile(np.linspace(.03,.47,9),4),np.repeat([.10,.30,.60,.95],9)],1)"),
("mo.paste((150,72,72),(0,46,32,64))","ImageDraw.Draw(mo).ellipse((5,30,27,90),fill=(196,96,92))"),
("from PIL import Image,ImageFilter","from PIL import Image,ImageFilter,ImageDraw"),
# wariant 1
("def F(P):\n        x,y,z=P.T","eyv=np.zeros(len(C));eyv[np.unique(np.concatenate([v.A[q[i]['indices']].ravel() for i in(2,3,7)]))]=1;earv=np.zeros(len(C),bool);earv[np.unique(v.A[q[8]['indices']])]=1\n    def F(P):\n        x,y,z=P.T"),
("y2+=w*((ky-1)*(y-cy)+.45)","y2+=w*((ky-1)*(y-cy)+.75)-eyv*.30*ss(-.2,.8,y-cy)*ss(3.0,1.4,y-cy)*ss(3.4,2.2,np.abs(a-cx))"),
("x2+=a*.02*j*ss(2.6,5.0,a)","x2-=a*.085*j*ss(2.2,5.0,a)"),("y2-=1.0*ss(141.5,136,y)*ss(-1,4,z)","y2-=.5*ss(141.5,136,y)*ss(-1,4,z)"),
("z2+=f*(-.20*g(a,y,4.6,140.6,1.6,1.4)+.18*g(a,y,5.2,142.6,1.5,.9))","z2+=f*(-.20*g(a,y,4.6,140.6,1.6,1.4)+.30*g(a,y,5.2,142.8,1.5,.9));x2+=f*.25*g(a,y,5.4,142.8,1.4,.9);x2[earv]=np.where(1,8.6+(a[earv]-8.6)*.65,0);y2[earv]=143.6+(y[earv]-143.6)*.65;z2[earv]=-1.2+(z[earv]+1.2)*.65"),
("sm(nrm(Q,T))","sm(nrm(Q,T),9)"),
("cv.fill([(-1.0,141.55),(0,141.45),(1.0,141.55),(1.05,141.1),(.4,140.55),(0,140.5),(-.4,140.55),(-1.05,141.1)],hx('#e2a58f'),.60,9);","cv.fill([(-1.2,142.0),(1.2,142.0),(1.2,140.45),(-1.2,140.45)],hx('#f6d3bd'),.85,14);cv.fill([(.12,142.3),(.45,142.0),(.75,141.4),(.85,140.95),(.40,140.6),(0,140.55),(.08,141.2)],hx('#c98672'),.9,0);cv.stroke([(.12,143.1),(.10,142.3),(.06,141.6)],.05,L,.6,(0,.2));"),
("hx('#d58478'),.62,4)","hx('#cb7a6e'),.95,0)"),("hx('#ea9d90'),.62,4)","hx('#e39c8f'),.95,0)"),
("    v.A[ip]=(Q/[100,100,-100])","    Nn=J['nodes'];mv={i:v.wpos(i)+[0,.0075,0] for i,nn in enumerate(Nn) if 'FaceEye' in nn['name']};v.move(mv)\n    v.A[ip]=(Q/[100,100,-100])"),
])
edit('po/ark.py',[("skinF=(hx('#c08a88'),hx('#8f6270'))","skinF=(hx('#a6706d'),hx('#784c58'))"),("'obiegi/","os.path.dirname(os.path.abspath(__file__))+'/obiegi/"),("f'{n}.vrm'","HB+f'{n}.vrm'"),("open(f'{n}.pkl'","open(HB+f'{n}.pkl'"),("YC=dict(","HB=os.path.dirname(os.path.abspath(__file__))+'/'\nYC=dict(")])
edit('po/buduj.py',[("path=path or f'{name}.vrm'","HB=os.path.dirname(os.path.abspath(__file__))+'/';path=path or HB+f'{name}.vrm'"),("open(f'{name}.pkl','wb')","open(HB+f'{name}.pkl','wb')")])

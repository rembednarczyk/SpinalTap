def edit(f,L):
    s=open(f).read()
    for a,b in L:
        assert a in s,(f,a); s=s.replace(a,b)
    open(f,'w').write(s)
edit('kob.py',[
("fx=[.90,.80,.70,.68,.66,.735,.775,.76,.835,","fx=[.90,.80,.69,.67,.67,.755,.80,.795,.85,"),
("fx=[.88,.76,.66,.64,.62,.71,.775,.785,.89,","fx=[.88,.76,.65,.63,.64,.745,.815,.83,.905,"),
])
edit('malo.py',[
("cv.stroke([(4.4,.45),(2.3,1.35),(-.1,2.7),(-1.1,4.6),(-1.4,6.2)],.07,INK,.7,(0,.2),view=q)","cv.stroke([(.6,2.25),(-.3,2.9),(-1.1,4.6),(-1.4,6.2)],.06,INK,.6,(0,.2),view=q)"),
("hx('#fff4e8'),.9)","hx('#fff4e8'),.5)"),
])
edit('buduj.py',[
("v2=dict(skin='#f9dcc6'","v2=dict(skin='#fbe3d2'"),("v3=dict(skin='#f4d3ba'","v3=dict(skin='#f8dbc7'"),
("lipU='#cf7a6e',lipL='#e6978a',lipa=.70","lipU='#d98d80',lipL='#eda99c',lipa=.75"),("lipU='#b65f56',lipL='#d88578',lipa=.85","lipU='#c4756a',lipL='#e29b8e',lipa=.85"),
("h0='#141c30',h1='#0d1322',h2='#22304a',h3='#5b7fa3'","h0='#1b2540',h1='#121a2e',h2='#293a5a',h3='#5f7fa0'"),("h0='#121829',h1='#090d19',h2='#1f2b43',h3='#6f98b8'","h0='#172037',h1='#0d1424',h2='#253452',h3='#6b8ba8'"),
("sh=malo.under(sh.astype(np.float32),TP)","sb=sh.astype(np.float32);sh=malo.under(sb,TP)"),("sh=sh*(1-sc)+128*sc","sh=sh*(1-sc)+128*sc;sb=sb*(1-sc)+128*sc"),("k_=((128-np.clip(sh,0,128))","k_=((128-np.clip(sb,0,128))"),
("    f32=lambda a:","""    ref=np.sign(np.median((np.cross(P[H.T][:,1]-P[H.T][:,0],P[H.T][:,2]-P[H.T][:,0])*N[H.T].mean(1)).sum(1)))
    def orient(T): s_=(np.cross(P[T][:,1]-P[T][:,0],P[T][:,2]-P[T][:,0])*N[T].mean(1)).sum(1)*ref;T=T.copy();T[s_<0]=T[s_<0][:,::-1];return T
    TF[len(H.T):]=orient(TF[len(H.T):]);TE=orient(TE);TM=orient(TM);print('zwrot',ref)
    fr_=(ss(1.5,5,P[:nf,2])*ss(-.5,1.,P[:nf,1]))[:,None]*.22;N[:nf]=N[:nf]*(1-fr_)+np.array([0,.1,1.])*fr_
    f32=lambda a:"""),
# v1
("def v1(kx=.89,ky=.82)","def v1(kx=.88,ky=.80)"),
("    v.setimg(ti,col)","    v.setimg(ti,col)") if False else ("    kt=np.unique(","    lz=(np.abs(C[:,0])<1.6)&(np.abs(C[:,1]-138.67)<.05)&(C[:,2]>8.6);Q[lz&(C[:,1]>138.67),1]-=.035;Q[lz&(C[:,1]<138.67),1]+=.035\n    kt=np.unique("),
("Q[kt,2]-=.22","Q[kt,2]-=.55"),
("    n=1024;col=cv.im.resize","    cv.fill([(-2.2,yb),(0,yb+1.0),(2.2,yb),(0,yb-1.0)],185,1,30,tgt='s')\n    n=1024;col=cv.im.resize"),
])

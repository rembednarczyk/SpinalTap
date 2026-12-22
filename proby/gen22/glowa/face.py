"""Wspólny rysunek twarzy starszego mężczyzny na płótnie (s,y); L = punkty orientacyjne."""
from paint import *
from scene import hx
SKIN=hx('#cf9f7e');LINE=hx('#5a2f26');SH=hx('#a9755c');SH2=hx('#8c5648');GREY=hx('#9b9a99');DGREY=hx('#56555a');LIP=hx('#a8665a');LT=hx('#e2b896')
def draw(L,seed=3):
    c=Canvas(SKIN);e,ey=L['eye'];hw=L['ehw'];ny=L['nose'];mx,my=L['mouth'];by=L['brow'];ch=L['chin'];hl=L['hair'];nw=L['nw']
    rng=np.random.default_rng(seed)
    # plamy: policzki, skronie, oczodoły, broda
    c.ell((e*1.05,ny+.004),(.018,.012),hx('#c8876a'),.35,.006,True)
    c.fill([(e*1.55,ey-.018),(e*1.1,ny-.002),(e*.95,my-.004),(e*1.2,my-.014),(e*1.75,my+.006),(e*1.9,ny+.01)],SH,.45,.004,True)
    c.ell((e,ey+.001),(hw*1.25,.013),SH,.55,.003,True)
    # worki pod oczami
    c.fill([(e-hw*.95,ey-.008),(e,ey-.0125),(e+hw*.95,ey-.008),(e+hw*.7,ey-.0165),(e,ey-.02),(e-hw*.7,ey-.0165)],SH,.5,.001,True)
    c.stroke([(e-hw*1.0,ey-.010),(e-hw*.3,ey-.0185),(e+hw*.45,ey-.018),(e+hw*1.0,ey-.0125)],.0011,LINE,.75,0,(0,.0),True)
    c.stroke([(e-hw*.8,ey-.0085),(e-hw*.1,ey-.0135),(e+hw*.6,ey-.0125)],.0007,LINE,.45,0,(0,0),True)
    # zarost: strefa szara i kreski
    c.fill([(0,my+.0135),(mx*.9,my+.010),(mx*1.5,my-.004),(e*1.5,my+.004),(e*2.0,ny+.006),(e*2.3,ny+.008),(e*2.2,my-.012),(e*1.5,ch-.006),(0,ch-.02),(-e*1.5,ch-.006),(-e*2.2,my-.012),(-e*2.3,ny+.008),(-e*2.0,ny+.006),(-e*1.5,my+.004),(-mx*1.5,my-.004),(-mx*.9,my+.010)],hx('#8f8078'),.62,.0022)
    c.ell((0,my-.0095),(mx*.55,.004),SKIN,.45,.002)
    c.ell((mx*.98,my-.0004),(.0055,.0035),SH,.85,.0012,True)
    for _ in range(L.get('hairs',2600)):
        s=rng.uniform(-e*2.2,e*2.2);y=rng.uniform(ch-.012,my+.014)
        lim=my-.004+(abs(s)-mx*1.2)*.35 if abs(s)>mx*1.2 else my+.013
        if abs(s)>e*2.15-max(0,my-.004-y)*1.0 or y>lim or (abs(s)<mx*.95 and my-.0135<y<my+.0035): continue
        g=rng.uniform(-.0005,.0005)+s*.03;l=rng.uniform(.0010,.0021);col=GREY*rng.uniform(.75,1.35) if rng.random()<.7 else DGREY
        c.stroke([(s,y),(s+g,y-l)],.00042,col.clip(0,1),.62)
    # bruzdy nosowo-wargowe, kąciki, broda
    c.stroke([(nw*1.05,ny+.007),(nw*1.75,ny-.002),(mx*1.28,my+.006),(mx*1.38,my-.006)],.0019,LINE,.8,0,(.1,0),True)
    c.fill([(nw*1.1,ny+.007),(nw*1.8,ny-.002),(mx*1.3,my+.006),(mx*1.4,my-.005),(mx*1.65,my+.004),(nw*2.3,ny+.002)],SH,.45,.0015,True)
    c.stroke([(mx*1.12,my-.005),(mx*1.18,my-.013),(mx*1.0,my-.019)],.0012,LINE,.6,0,(.1,0),True)
    c.stroke([(-mx*.42,my-.0145),(0,my-.0165),(mx*.42,my-.0145)],.0012,LINE,.55,0,(0,0))
    # nos: skrzydełka, cień pod spodem, grzbiet
    c.fill([(-nw*.95,ny+.0005),(-nw*.4,ny-.0035),(0,ny-.0045),(nw*.4,ny-.0035),(nw*.95,ny+.0005),(nw*.3,ny+.001),(-nw*.3,ny+.001)],SH2,.75,.0005)
    c.stroke([(nw*.55,ny+.0095),(nw*1.02,ny+.006),(nw*1.0,ny+.0005),(nw*.6,ny-.0012)],.0013,LINE,.85,0,(0,.3),True)
    c.ell((nw*.45,ny-.0012),(.0026,.0013),hx('#3a1c1a'),.95,0,True)
    c.stroke([(-nw*.62,by-.012),(-nw*.5,ey-.008),(-nw*.62,ny+.012)],.0011,LINE,.55,0,(0,0))
    c.fill([(nw*.35,by-.01),(nw*.38,ny+.012),(nw*.95,ny+.008),(nw*1.0,ey-.004)],SH,.5,.0012)
    # usta
    a=L['smirk'];lip=[(-mx,my-.001),(-mx*.5,my+.0006),(0,my-.0004),(mx*.5,my+.0004),(mx*1.05,my+a)]
    c.fill([(-mx*.8,my-.0008),(-mx*.25,my+.0036),(0,my+.0026),(mx*.25,my+.0036),(mx*.85,my+a*.7),(0,my-.001)],LIP,.6,.0006)
    c.fill([(-mx*.75,my-.0012),(0,my-.0012),(mx*.8,my+a*.4),(mx*.4,my-.0062),(0,my-.0072),(-mx*.4,my-.0062)],LIP,.7,.0007)
    c.stroke(lip,.0019,hx('#40201d'),1,0,(.25,.25))
    c.stroke([(mx*1.02,my+a-.002),(mx*1.12,my+a+.001),(mx*1.1,my+a+.004)],.0012,LINE,.8)
    # brwi: prawa (s>0) uniesiona
    for sg,up,arch in((1,L['lift'],.006),(-1,0,.002)):
        base=[(sg*e*.36,by-.006),(sg*e*.75,by+.000+up*.6),(sg*e*1.08,by+arch*.9+up),(sg*e*1.36,by+arch*.62+up*.95),(sg*e*1.66,by-.005+up*.7)]
        c.stroke(base,.0085,DGREY,1,.0003,(.45,.08))
        cen=smooth(base,20)
        for _ in range(230):
            t=rng.uniform(0,1);i=int(t*(len(cen)-2));dr=cen[i+1]-cen[i];dr/=np.linalg.norm(dr);v=rng.uniform(-1,1);wd=.0036*(1-t*.55)
            p=cen[i]+[0,v*wd];q=p+dr*rng.uniform(.004,.009)+[0,-v*wd*.55+(1-t)**2*.004]
            col=GREY*rng.uniform(.9,1.4) if rng.random()<.45 else DGREY*rng.uniform(.7,1.1)
            c.stroke([p,(p+q)/2+[0,.0006],q],.0006,col.clip(0,1),.95,0,(.6,0))
        c.stroke([(sg*e*.4,by+up+arch+.0075),(sg*e*.95,by+up+arch+.011),(sg*e*1.5,by+up+arch+.007)],.0012,LINE,.6 if up else .3,0,(0,0))
    # czoło, lwia zmarszczka, kurze łapki
    for k,(dy,w,al) in enumerate(((.020,.8,.7),(.029,.95,.6),(.038,.7,.45))):
        c.stroke([(-e*w*1.15,by+dy-.002),(-e*.45,by+dy+.0012),(0,by+dy-.0012),(e*.5,by+dy+.0025+L['lift']*.5),(e*w*1.2,by+dy+.001)],.0012,LINE,al,0,(0,0))
    c.stroke([(e*.14,by+.008),(e*.17,by-.001),(e*.10,by-.008)],.0013,LINE,.75,0,(0,0));c.stroke([(-e*.17,by+.006),(-e*.15,by-.002),(-e*.18,by-.009)],.0011,LINE,.7,0,(0,0))
    for d,l in((.006,.012),(.000,.015),(-.006,.013)):
        c.stroke([(e+hw*1.22,ey-.002+d*.4),(e+hw*1.22+l*.5,ey-.002+d*1.0),(e+hw*1.22+l,ey-.004+d*2.0)],.001,LINE,.65,0,(.1,0),True)
    c.stroke([(e*1.75,ny+.012),(e*1.5,ny-.004),(e*1.42,my+.002)],.0012,LINE,.4,.0002,(0,0),True)
    # powieki: górna linia, fałd, dolna linia
    if L.get('lids',1):
        c.stroke([(e-hw*1.02,ey-.0035),(e-hw*.45,ey+.0052),(e+hw*.35,ey+.0055),(e+hw*1.1,ey-.0008)],.0022,hx('#2b1817'),1,0,(.3,.3),True)
        c.stroke([(e-hw*.95,ey+.0035),(e-hw*.2,ey+.0098),(e+hw*.6,ey+.0085),(e+hw*1.3,ey+.0005)],.0014,LINE,.8,0,(0,0),True)
        c.stroke([(e-hw*.8,ey-.0055),(e,ey-.0072),(e+hw*.95,ey-.0035)],.0009,LINE,.8,0,(0,0),True)
    return c

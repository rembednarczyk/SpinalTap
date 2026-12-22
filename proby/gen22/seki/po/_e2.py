import importlib.util
src=open('po/_e1.py').read().split("edit('po/kob.py'")[0];exec(src)
edit('po/kob.py',[
(".57,.665,.735,.775,.85,",".57,.60,.665,.765,.85,"),(".56,.655,.745,.805,.905,",".56,.58,.665,.79,.905,"),
("EHW=1.66,up=.92,lo=.62","EHW=1.76,up=.95,lo=.62"),("IR=1.14","IR=1.20"),
("lift=.4,cb=.42,muz=.45","lift=.4,cb=.34,muz=.42"),("lift=.5,cb=.42","lift=.5,cb=.36"),
("+.42*ga(a,y,0,1.45,1.35,.95)","+.36*ga(a,y,0,1.45+p['lift']*.7,1.05,.8)"),
("R[4,:3,2]-=.35","R[4,:3,2]-=.35;R[5,:3,2]-=np.array([.45,.45,.25]);R[5,:3,1]+=np.array([.05,.08,.12])"),
("1.9,1.15)*fz","2.0,1.5)*fz"),
])
edit('po/malo.py',[
("[(.22*nx,8.0+dn),(.24*nx,9.0+dn),(.55,10.0+dn),(1.25,10.65+dn),(1.55,10.2+dn),(1.15*b,9.3+dn),(1.02*b,8.5+dn),(1.10*b,7.75+dn),(1.0*b,7.25+dn),(.45*nx,7.1+dn),(.26*nx,7.35+dn)]","[(.20*nx,7.9+dn),(.22*nx,8.8+dn),(.40,9.9+dn),(.72,11.0+dn),(.98,11.5+dn),(1.0,10.7+dn),(.80*b,9.6+dn),(.72*b,8.7+dn),(.92*b,7.95+dn),(.98*b,7.40+dn),(.80*b,7.16+dn),(.40*nx,7.08+dn),(.24*nx,7.35+dn)]"),
("S(q(X,u+L*.42*np.clip(1.25-.75*t**2,0,1)),L,LA,1,(.25,.55),belly=.62)","S(q(X,u+L*.45*np.clip(1.25-.70*t**2,0,1)),L*1.35,LA,1,(.22,.60),belly=.60)"),
("((ex+E*.62,u[-4]+L*.55),(ex+E*.92,u[-1]+L*.62),(ex+E+.40,u[-1]+.30),(ex+E+.10,u[-1]-.02),(ex+E*.95,u[-1]-.05),(ex+E*.62,u[-4]))","((ex+E*.45,np.interp(.45,t,u)+L*.95),(ex+E*.75,np.interp(.75,t,u)+L*.95),(ex+E+.02,u[-1]+L*.95),(ex+E+.42,u[-1]+.42),(ex+E+.16,u[-1]+.06),(ex+E*.98,u[-1]-.06),(ex+E*.85,np.interp(.85,t,u)-.02),(ex+E*.45,np.interp(.45,t,u)))"),
("m=(d>.08)&(d<np.maximum(wd,0))&(z>-3)&(y<5.5)&(z<8.3)","m=((d>.08)&(d<np.maximum(wd,0))&(z>-3)&(y<5.5)&(z<8.3))|((N[...,1]<-.38)&(y<yj+1.0)&(y>-2)&(z>-2.5)&(y<4.5))"),
("def under(sh,P,L=.4)","def under(sh,P,N,L=.4)"),
])
edit('po/buduj.py',[("malo.under(sb,TP,par","malo.under(sb,TP,TN,par"),
("hx('#f6d3bd'),.85,14)","hx('#f6d3bd'),.8,45)"),
("cv.fill([(-1.75,yb+.12),(-1.62","cv.fill([(-2.3,yb+.45),(-1.64,yb+.40),(-1.64,yb-.40),(-2.3,yb-.45)],hx('#f3cfbb'),.8,22);cv.fill([(2.3,yb+.45),(1.64,yb+.40),(1.64,yb-.40),(2.3,yb-.45)],hx('#f3cfbb'),.8,22);cv.fill([(-1.75,yb+.12),(-1.62"),
])
if "nd.label" not in open('po/gbr.py').read():
    edit('po/gbr.py',[("    E[:2]=E[-2:]=0","    lb,nl=nd.label((E>0)&(grp==1),np.ones((3,3)))\n    if nl and not game: sz=np.bincount(lb.ravel());E[(sz[lb]<70*ss*size/560)&(lb>0)]=0 # drobne okruchy konturu na skórze\n    E[:2]=E[-2:]=0")])
s=open('po/obrys.py').read().replace("(0,35,90)","(0,35,60)");open('po/obrys.py','w').write(s)

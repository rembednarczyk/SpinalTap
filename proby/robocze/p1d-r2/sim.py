import sys,json,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
C=json.load(open(S+'p1d-r2/curves.json'))
L7=np.array([.2126,.7152,.0722])
def load(p):
    j=json.load(open(p+'.json')); w,h=j['w'],j['h']
    f=lambda e: np.frombuffer(open(p+e,'rb').read(),np.uint8).reshape(h,w,4)[::-1]
    return f('.in.rgba'),f('.out.rgba')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def contrast(x,k=.18): return x*(1-k)+k*x*x*(3-2*x)
def vig(h,w):
    y,x=np.mgrid[0:h,0:w]; X=(x+.5)/w*2-1; Y=(y+.5)/h*2-1; sy=np.tan(.25); t=1+(X*sy*w/h)**2+(Y*sy)**2
    v=t**-4.4; return np.array([.02,.05,.08])*(1-v[...,None])+v[...,None]
def grade(a,*_): return np.clip(a,0,1)
def grade_nieuzywane(a,pal='shinsekai-7',V=True,K=True,exp=1.08):
    x=np.clip(a,0,1)**2.2*exp
    if V: x=x*vig(*a.shape[:2])
    x=np.clip(x**(1/2.2),0,1)
    if K: x=contrast(x)
    c=C[pal]; l=x@L7; p=np.clip(l*3-1.5,0,1)[...,None]; n=np.clip(1.5-3*l,0,1)[...,None]
    q=np.array(c['N'])+p*np.array(c['P'])-n*np.array(c['S'])
    x=x*q[...,:3]; l=l[...,None]; return np.clip(l+(x-l)*q[...,3:],0,1)
def st(a,m=None):
    l=a@L7; m=np.ones(l.shape,bool) if m is None else m; l=l[m]; a=a[m]
    r='cien %.1f czern %.1f p5 %.3f'%(100*(l<.12).mean(),100*(l<.04).mean(),np.percentile(l,5))
    mx=a.max(1);s=(mx-a.min(1))/np.maximum(mx,1e-3)
    for lo,hi in ((.02,.06),(.06,.12),(.12,.25),(.25,.45)):
        k=(l>=lo)&(l<hi); c=a[k].mean(0); r+=' | %.1f%% %.2f %.2f s%.2f'%(100*k.mean(),c[0]/c[2],c[1]/c[2],s[k].mean())
    return r
def blur(l):
    from scipy.ndimage import gaussian_filter; return gaussian_filter(l,8)
def sample(a,x,y):
    h,w=a.shape[:2]; x=np.clip(x,0,w-1); y=np.clip(y,0,h-1); x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); x1=np.minimum(x0+1,w-1); y1=np.minimum(y0+1,h-1); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    return (a[y0,x0]*(1-fx)+a[y0,x1]*fx)*(1-fy)+(a[y1,x0]*(1-fx)+a[y1,x1]*fx)*fy
def brushed(al): return np.where(al>=254.5,1.,np.where((al>=251.5)&(al<252.5),.25,0.))
def brush(i,taps=6,radius=3.4,line=None,edge=660):
    """i: rgba 0..255; line=(a,b): próg zachowania ciemnej kreski"""
    h,w=i.shape[:2]; c=i.astype(float)/255; own=c[...,:3]; much=brushed(i[...,3].astype(float)); R=radius*max(.55,min(w,h*1.4)/720)
    reach=R*(.6+.4*much); Y,X=np.mgrid[0:h,0:w].astype(float); tot=np.zeros_like(own); al=np.zeros((h,w)); lo=np.full((h,w),9.); 
    T=[]
    for t in range(taps):
        tu=((t%2)*.5-.25+.12*(t%3))*np.pi/4; r=np.sqrt((t+1)/taps); T.append((np.cos(tu)*r,np.sin(tu)*r))
    side=[]; lum=lambda q:q.mean(2)
    for k in range(8):
        a=k*np.pi/4; m=own.copy(); s=own*own; n=np.ones((h,w))
        for (x,y) in T:
            q=sample(c,X+(x*np.cos(a)-y*np.sin(a))*reach,Y+(x*np.sin(a)+y*np.cos(a))*reach); on=(brushed(np.round(q[...,3]*255*4)/4)>=much)*1.
            m+=q[...,:3]*on[...,None]; s+=q[...,:3]**2*on[...,None]; n+=on
        side.append(np.where(n>1,lum(m-own)/np.maximum(n-1,1),lum(own)))
        m/=n[...,None]; v=np.abs(s/n[...,None]-m*m).sum(2); dim=.2/np.clip(m.mean(2),.05,.2); wgt=np.maximum(1/(1+(edge*dim*dim*v)**3),1e-6)
        tot+=m*wgt[...,None]; al+=wgt
    p=tot/al[...,None]
    if line:
        o=lum(own); r=np.zeros((h,w))
        for k in range(4):
            mn=np.minimum(side[k],side[k+4]); mx=np.maximum(side[k],side[k+4]); r=np.maximum(r,np.maximum(1-(o+.004)/(mn+.004),1-(mx+.004)/(o+.004)))
        keep=ss(line[0],line[1],r); p=p+(own-p)*keep[...,None]
    return own+(p-own)*much[...,None], much
LU=np.array([.27,.62,.11])
def curve(x):
    y=np.clip(x*(2.35*x+.1)/(x*(2.15*x+.72)+.13),0,1); return y+(y*y*(3-2*y)-y)*.3
def grey(l): return curve(l*l/(l+.017))
def hx(h): return np.array([int(h[k:k+2],16)/255 for k in (1,3,5)])
def rim(h,w):
    y,x=np.mgrid[0:h,0:w]; u=(x+.5)/w-.5; v=(y+.5)/h-.5; return 1-.5*ss(.3,1.05,np.hypot(u*1.2,v*1.32))
def film2(a,P):
    """wynik: kolor po jednej korekcji (przed krzywymi dzielnicy)"""
    h,w=a.shape[:2]; c=np.maximum(a,0)**2.2; l=c@LU; F=P.get('from',.03); T=P.get('to',.1008)
    sq=lambda q: contrast(q**(1/2.2),P.get('dark',0))**2.2
    r=rim(h,w) if P.get('rim',1) else 1; lit=np.where(l>F,F+(l-F)*r,l); c=c*(lit/np.maximum(l,1e-5))[...,None]; l=lit
    f0=sq(np.array(F)); g=(T-f0)/(grey(T)-grey(F)); li=f0-g*grey(F)
    b=np.where(l>F,g*grey(l)+li,sq(l))
    own=np.maximum(l[...,None]+(c-l[...,None])*1.1,0); deep=curve(own*(l/(l+.017))[...,None])
    keep=np.maximum(ss(.1,.3,b),1-ss(*P.get('deep',(-2,-1)),b))[...,None]
    c=deep*(b/np.maximum(deep@LU,1e-5))[...,None]*(1-keep)+own*(b/np.maximum(l,1e-5))[...,None]*keep
    c/=np.maximum(c.max(2),1)[...,None]
    amb=np.maximum(hx(P['shade']),.02)*np.array(P.get('lean',(1.25,.95,1))); amb=amb/(amb@L7)
    c=np.clip(c,0,1); c=c+(c*np.array([1.04,.985,1])-c)*ss(.35,.9,b)[...,None]
    q=np.clip(c,0,1)**(1/2.2); Ls=q@L7
    k=(P['share']*(1-ss(*P['sh'],Ls))*(1-ss(*P['warm'],1-q[...,2]/np.maximum(np.maximum(q[...,0],q[...,1]),1e-3))))[...,None]
    f,t=P['floor']; up=f*np.clip(1-Ls/t,0,1)**2
    return np.clip(q+(Ls[...,None]*amb-q)*k+up[...,None]*amb,0,1)
def film1(a):
    h,w=a.shape[:2]; c=np.maximum(a,0)**2.2; l=c@LU; F,T=.03,.1008; r=rim(h,w); lit=np.where(l>F,F+(l-F)*r,l); c=c*(lit/np.maximum(l,1e-5))[...,None]; l=lit
    g=(T-F)/(grey(T)-grey(F)); li=F-g*grey(F); b=np.where(l>F,g*grey(l)+li,l); own=np.maximum(l[...,None]+(c-l[...,None])*1.1,0); deep=curve(own*(l/(l+.017))[...,None]); keep=ss(.1,.3,b)[...,None]
    c=deep*(b/np.maximum(deep@LU,1e-5))[...,None]*(1-keep)+own*(b/np.maximum(l,1e-5))[...,None]*keep; c/=np.maximum(c.max(2),1)[...,None]
    t=np.array([.96,.94,1.1]); t=t/(t@LU); pl=hx('#14102c')**2.2*.05; d=(1-ss(0,.3,b))[...,None]; c=c+(c*t+pl-c)*d; c=c+(c*np.array([1.04,.985,1])-c)*ss(.35,.9,b)[...,None]
    return np.clip(c,0,1)**(1/2.2)
def out2(i,P,pal='shinsekai-7',br=None):
    a,much=br if br else brush(i,line=P.get('line')); w=(much>0)[...,None]; f=film2(a,P); g=grade(f,pal,False,False); g0=grade(i[...,:3]/255.,pal); return np.where(w,g,g0),much
def save(p,*ims): Image.fromarray((np.concatenate([np.clip(x,0,1) for x in ims],0)*255+.5).astype(np.uint8)).save(p)

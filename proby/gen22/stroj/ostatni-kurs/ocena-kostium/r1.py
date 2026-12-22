import sys
from pokaz import *
import pokaz;pokaz.PIERS=True
OUT=sys.argv[1]
RK=lambda a:Ry(-a)@KEY if abs(a)>90 else KEY
new=laduj('ok_doc' if len(sys.argv)>3 else 'ok');old=laduj('A_po')
def im(x): return x if isinstance(x,Image.Image) else Image.fromarray((np.clip(x,0,1)*255).astype('uint8') if x.dtype!=np.uint8 else x)
def row(L,fn):
    L=[im(x).convert('RGB') for x in L];W=sum(i.width for i in L);H_=max(i.height for i in L);c=Image.new('RGB',(W,H_));x=0
    for i in L: c.paste(i,(x,0));x+=i.width
    c.save(OUT+'/'+fn)
S=sys.argv[2]
if S=='a':
    row([render(p,a,pitch=12,size=850,w=520,ss=2,target=(0,.95,0),dist=2.8,h=1.75,sbox=2.0,bias0=.006,inkw=.9,key=RK(a)) for p in(old,new) for a in(150,-145)],'tyl_skos.png')
if S=='b':
    row([render(new,a,pitch=p,size=800,w=650,ss=2,target=(0,1.42,0),dist=2.,h=.42,sbox=1.1,bias0=.005,inkw=.8) for a,p in((0,0),(-40,0),(40,-8),(-90,0))],'twarz.png')
if S=='c':
    row([render(new,a,pitch=p,size=800,w=560,ss=2,target=t,dist=2.5,h=h,sbox=1.6,bias0=.005,inkw=.8) for a,p,t,h in((-90,0,(0,1.1,0),.75),(90,0,(0,1.1,0),.75),(-30,-15,(0,1.05,0),1.0),(30,0,(0,.75,0),.8))],'boki.png')

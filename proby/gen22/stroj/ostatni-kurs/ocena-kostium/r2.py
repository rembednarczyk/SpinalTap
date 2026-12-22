import sys
from pokaz import *
import pokaz,gbr2;pokaz.PIERS=True
new=laduj('ok');old=laduj('A_po')
bg0=gbr2.background
def im(x): return np.asarray(x.convert('RGB') if isinstance(x,Image.Image) else x).astype(float)
def cut(p,a,h=360,w=170,pitch=6):
    o=[]
    for c in(0.,1.):
        gbr2.background=lambda H,W,k,c=c:np.full((H,W,3),c,np.float32)
        r=im(render(p,a,pitch=pitch,size=h,w=w,ss=2,target=(0,.83,0),dist=5,h=1.8,sbox=2.0,bias0=.006,inkw=.9,key=Ry(-a)@KEY if abs(a)>90 else KEY));o.append(r/255 if r.max()>2 else r)
    A=1-(o[1]-o[0]).mean(-1).clip(0,1);return o[0],A[...,None]
city=np.asarray(Image.open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/shots/mrok/ark-mrok.png').convert('RGB')).astype(float)/255
# kafle 960x540: mrok 1 (prawy górny), mrok 2 (lewy dolny)
def L(c):
    c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);return c@np.array([.2126,.7152,.0722])
cuts=[(cut(p,a),n) for p,n,a in((old,'przed',180),(new,'po',180),(old,'przed',-30),(new,'po',-30))]
tiles=[('mrok1',city[0:540,960:1920]),('mrok2',city[540:1080,0:960]),('mrok2b',city[1620:2160,0:960])]
out=[]
for tn,t in tiles:
    t=np.asarray(Image.fromarray((t*255).astype('uint8')).resize((1440,810),3)).astype(float)/255
    for i,((c,a),n) in enumerate(cuts):
        x=150+i*300;y=430;h,w=a.shape[:2];y=min(y,810-h)
        mul=np.array([.50,.44,.62]) # przybliżenie nocy z silnika
        s=t[y:y+h,x:x+w].copy();t[y:y+h,x:x+w]=s*(1-a)+c*mul
        m=a[...,0]>.9;tor=m.copy();tor[:int(h*.20)]=0;tor[int(h*.46):]=0
        ring=(~m);ring[:int(h*.2)]=0;ring[int(h*.46):]=0
        print(tn,n,i,'jasność tors',round(L((c*mul)[tor]).mean(),4),'tło',round(L(s[ring]).mean(),4))
    out.append(t)
Image.fromarray((np.concatenate(out)*255).clip(0,255).astype('uint8')).save('miasto.png')
g=np.concatenate([np.concatenate([(c+(1-a)*.75).mean(-1,keepdims=True).repeat(3,-1) for (c,a),n in cuts],1),np.concatenate([(1-a).repeat(3,-1)*.8 for (c,a),n in cuts],1)])
Image.fromarray((g*255).clip(0,255).astype('uint8')).save('szarosc.png')
gbr2.background=bg0
# twarz v1 kontra nowa, ta sama kamera; zbliżenie lewego profilu i dekoltu
v1p=H+'../../seki/po/v1'
v1=wczytaj(v1p+'.vrm',STOI,over=pickle.load(open(v1p+'.pkl','rb')) if os.path.exists(v1p+'.pkl') else None)
R=[im(render(p,a,size=640,w=560,ss=2,target=(0,1.45,0),dist=2.,h=.30,sbox=1.1,bias0=.005,inkw=.8)) for p in(v1,new) for a in(0,-40,-80)]
R=[r if r.max()>2 else r*255 for r in R]
Image.fromarray(np.concatenate([np.concatenate(R[:3],1),np.concatenate(R[3:],1)]).astype('uint8')).save('v1_nowa.png')
R=[im(render(new,a,size=640,w=640,ss=2,target=t,dist=2.,h=h,sbox=1.1,bias0=.005,inkw=.8)) for a,t,h in((0,(0,1.29,0),.16),(-90,(0,1.40,-.05),.18),(-90,(0,1.42,-.05),.10))]
R=[r if r.max()>2 else r*255 for r in R]
Image.fromarray(np.concatenate(R,1).astype('uint8')).save('zblizenia.png')

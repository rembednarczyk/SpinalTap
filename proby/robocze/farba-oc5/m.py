import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
S='/tmp/claude-0/s/999399459739/scratchpad/'
D=[('przed',S+'farba-r4/zdj/przed/'),('a781',S+'farba-r4/p0/'),('teraz',S+'farba-r4/zdj/po/')]
W=np.array([.2126,.7152,.0722])
def A(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)
def st(a,b):
    a=np.stack([G(a[...,i],2) for i in range(3)],2);x,y,X,Y=b;c=a[y:Y,x:X];l=c@W
    r=(c[...,0]+4)/(c[...,1]+4);q=(c[...,0]+4)/(c[...,2]+4)
    return f"RG {r.mean():.2f}±{r.std():.3f} p5-95 {np.percentile(r,95)-np.percentile(r,5):.3f} RB {q.mean():.2f}±{q.std():.3f} L {l.mean()/255:.3f} zm {l.std()/l.mean():.2f} p5/p50 {np.percentile(l,5)/np.median(l):.2f}"
T={'kowalska-dzien':[('lewy dol',(20,200,340,420)),('lewy gora',(110,20,170,100)),('prawy gora',(1100,180,1215,300)),('prawy srodek',(1000,120,1080,200)),('prawy parter',(1125,350,1230,470)),('koniec ulicy',(515,340,615,425)),('sasiad niebieski',(690,250,770,340)),('jezdnia',(700,580,1200,700))],
'kowalska':[('lewy dol',(20,200,340,420)),('prawy gora',(1100,180,1215,300)),('prawy srodek',(1000,120,1080,200)),('jezdnia',(700,580,1200,700))],
'pierzeja-dzien':[('nad szyldem P',(1090,60,1160,220)),('gora',(900,20,1000,80)),('miedzy oknami',(870,130,890,260)),('czerwony wiezowiec',(410,80,550,180)),('daleka',(380,280,500,430))],
'pierzeja':[('nad szyldem P',(1090,60,1160,220)),('gora',(900,20,1000,80)),('wiezowiec',(410,80,550,180))],
'zdobienia-dzien':[('klinika',(750,280,830,400)),('klinika P',(930,60,945,420)),('fiolet',(1180,150,1240,330)),('fiolet L',(975,150,1020,330))],
'mega-dzien':[('kosciol',(300,230,430,300)),('fiolet',(185,330,300,460)),('dach ziel',(190,170,300,215)),('dach czer',(190,240,300,310))],
'dachy':[('dach zielony',(890,495,1000,515)),('czerw',(1080,560,1125,700)),('dachy srodek',(500,520,640,600)),('dachy lewe',(0,550,320,700)),('panorama P',(770,460,860,560))]}
for k,bs in T.items():
    for n,b in bs:
        print(k,n)
        for d,p in D: print('   ',d,st(A(p+k+'.png'),b))
# postacie
for k,b in [('zdobienia',(1110,600,1190,720)),('zdobienia-dzien',(1110,600,1190,720)),('mega-dzien',(50,575,120,690)),('mega',(30,560,130,700))]:
    a,c=A(D[0][1]+k+'.png'),A(D[2][1]+k+'.png');x,y,X,Y=b;d=np.abs(a-c).max(2)[y:Y,x:X];print(k,'postac: >0 %.1f%% >12 %.1f%% med %.0f'%(100*(d>0).mean(),100*(d>12).mean(),np.median(d)))
def tri(k,b,z,g,out):
    ims=[Image.open(p+k+'.png').convert('RGB').crop(b).resize((int((b[2]-b[0])*z),int((b[3]-b[1])*z)),3).point(lambda v:min(255,int(v*g))) for _,p in D]
    w,h=ims[0].size;q=Image.new('RGB',(w*3+16,h),(255,255,255))
    for i,m in enumerate(ims):q.paste(m,(i*(w+8),0))
    q.save(out)
tri('kowalska-dzien',(960,130,1280,560),2,1.3,'z1.png')
tri('kowalska-dzien',(0,0,360,560),1.8,2.2,'z2.png')
tri('pierzeja-dzien',(860,0,1240,400),1.8,1.6,'z3.png')
tri('dachy',(320,440,1280,720),.85,2.2,'z4.png')
tri('pierzeja',(900,40,1280,400),1.8,1.3,'z5.png')
tri('kowalska',(880,100,1280,560),1.7,1.8,'z6.png')
for n in['zdobienia','dachy','mega','prog']: 
    im=Image.open(S+f'wizja/shots/pelna-moc-{n}.png');print(n,im.size)

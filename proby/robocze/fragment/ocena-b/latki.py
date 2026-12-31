from PIL import Image
import numpy as np
B='/tmp/claude-0/s/999399459739/scratchpad/'
G=B+'fragment/zdj1/po/';V=B+'wizja/shots/pelna-moc-'
def L(p,name,box):
    a=np.asarray(Image.open(p+'.png').convert('RGB').crop(box)).astype(float).reshape(-1,3);l=a@[.2126,.7152,.0722]
    md=np.median(a,0).astype(int); mx=a.max(1);s=((mx-a.min(1))/np.maximum(mx,1)).mean()
    print(f"{name:46s} med #{md[0]:02x}{md[1]:02x}{md[2]:02x} L {l.mean():5.1f} p10 {np.percentile(l,10):.0f} p90 {np.percentile(l,90):.0f} std {l.std():.0f} L<20 {(l<20).mean()*100:.0f}% L<40 {(l<40).mean()*100:.0f}% nas {s:.2f}")
P=[
(V+'zdobienia','W front kliniki',(560,200,950,430)),(G+'zdobienia','G front kliniki',(560,200,950,440)),
(V+'zdobienia','W niebieska siec',(985,130,1270,440)),(G+'zdobienia','G siec',(985,150,1270,400)),
(V+'zdobienia','W witryna klinika',(870,520,950,640)),(G+'zdobienia','G witryna klinika',(815,520,960,635)),
(V+'zdobienia','W witryna siec',(1025,555,1170,650)),(G+'zdobienia','G witryna siec',(995,460,1185,640)),
(V+'zdobienia','W niebo',(0,0,250,90)),(G+'zdobienia','G niebo',(0,130,250,270)),
(V+'prog','W front koi pietra',(370,270,920,450)),(G+'prog','G front koi pietra',(370,270,800,430)),
(V+'prog','W akwarium',(370,500,415,570)),(G+'prog','G akwarium',(375,475,505,545)),
(V+'prog','W bruk (dolne 120px)',(0,600,1280,720)),(G+'prog','G bruk (dolne 120px)',(0,600,1280,720)),
(V+'prog','W parter lewo',(70,500,340,595)),(G+'prog','G parter lewo',(70,470,345,590)),
(V+'mega','W bruk',(300,590,900,720)),(G+'mega','G bruk',(300,600,900,720)),
(V+'mega','W prawa sciana',(1050,130,1280,650)),(G+'mega','G prawa sciana',(1050,130,1280,650)),
(V+'mega','W wylot ulicy (mgla)',(590,500,780,580)),(G+'mega','G wylot',(590,510,850,590)),
(V+'mega','W kurtyny',(560,420,830,520)),(G+'mega','G kurtyny',(580,420,840,500)),
(V+'mega','W niebo',(190,20,400,90)),(G+'mega','G niebo',(560,20,860,220)),
(V+'zdobienia','W bruk',(350,660,1100,720)),(G+'zdobienia','G bruk',(350,665,1100,720)),
(G+'koi','G drzewo czern',(960,20,1280,300)),(G+'ulica-wsch','G bruk',(200,520,1100,720)),(G+'ulica-zach','G bruk',(100,520,1200,720)),
(V+'dachy','W dachy',(0,520,1280,720)),(G+'dachy','G dachy',(0,520,1280,720)),(V+'dachy','W wieze',(0,60,1280,510)),(G+'dachy','G wieze',(0,60,1280,490)),
(G+'dzien-prog','G dzien front koi',(370,270,800,430)),(G+'dzien-prog','G dzien niebo',(880,20,1000,60)),
]
for p in P:L(*p)
# profil bruku od sciany w dol
for n,p,x in [('W prog aqua',V+'prog',(440,490)),('G prog aqua',G+'prog',(440,490)),('W zdob witr',V+'zdobienia',(880,940)),('G zdob witr',G+'zdobienia',(850,920))]:
    a=np.asarray(Image.open(p+'.png').convert('RGB')).astype(float); l=(a@[.2126,.7152,.0722])[560:720,x[0]:x[1]].mean(1)
    print(n,[int(v) for v in l[::10]])

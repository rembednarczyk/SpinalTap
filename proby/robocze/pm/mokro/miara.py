import sys,colorsys,numpy as np
from PIL import Image
# miara.py <katalog> [przyrostek]: liczby oceny w tych samych polach
d=sys.argv[1]; suf=sys.argv[2] if len(sys.argv)>2 else ''
B=[('zach','srodek deptaka',(650,420,850,500)),('zach','blisko',(640,560,880,700)),('klin','ramen drzwi',(330,470,500,560)),('klin','srodek',(560,620,760,710)),('koi','drzwi 1m',(590,435,640,480)),('koi','lewy',(110,540,400,700)),('kr','deptak',(300,350,900,700)),('kr','lata',(60,440,250,500)),('o0','roz 2-3m',(480,345,700,410)),('o0','ciemny',(560,520,900,700)),('o0','zielona',(20,560,140,620)),('p20','zielona',(20,440,200,510)),('p32','roz pas',(420,95,700,140)),('p32','zielona',(30,210,240,370)),('p32','dol',(300,500,1100,710)),('rynek','bruk',(300,450,1200,710)),('mega','mgla',(585,540,760,590)),('zdobienia','mgla koniec',(0,540,75,620)),('zdobienia','bruk',(250,640,1100,720)),('klin','mgla prawo',(1180,330,1280,360)),('mega','bruk',(150,610,1000,720)),('prog','bruk',(0,600,1280,720))]
for k,n,b in B:
    try: a=np.asarray(Image.open(f'{d}/{k}{suf}.png').convert('RGB').crop(b)).reshape(-1,3)/255.
    except FileNotFoundError: continue
    L=a@[.2126,.7152,.0722]; hv=colorsys.rgb_to_hsv(*a.mean(0)); print(f'{k:9s} {n:15s} L {L.mean():.3f} med {np.median(L):.3f} p90 {np.percentile(L,90):.3f} h{hv[0]*360:3.0f} S {hv[1]:.2f}')

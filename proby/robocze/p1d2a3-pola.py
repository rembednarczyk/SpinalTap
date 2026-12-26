import sys,os,colorsys;import numpy as np;from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
M=S+'wizja/shots/mrok/';W=S+'wizja/shots/pelna-moc-'
def A(p): return np.asarray(Image.open(p).convert('RGB').resize((1280,720),3)).astype(float)/255
def m(p,b):
    if not p or not os.path.exists(p): return '-'
    x,y,X,Y=b;c=A(p)[y:Y,x:X].reshape(-1,3);l=c@[.2126,.7152,.0722];c=c[l>=np.quantile(l,.4)];q=c.mean(0);h,s,v=colorsys.rgb_to_hsv(*q);return f'L{q@[.2126,.7152,.0722]:.3f} h{h*360:.0f} S{s:.2f}'
B=[('zdobienia','klin nad szyldem',(570,484,665,492)),('zdobienia','klin nad szyldem 1m',(640,455,690,480)),('zdobienia','klin 1p srodek',(765,390,830,450)),('zdobienia','klin 2p',(640,320,690,380)),('zdobienia','klin 3p',(745,150,820,190)),('zdobienia','klin opaska 1p',(722,376,748,381)),('zdobienia','sasiad',(1130,220,1230,370)),('zdobienia','ramen nad szyldem',(488,495,515,508)),('zdobienia','ramen wyzej',(490,400,515,440)),
('prog','koi nad',(655,435,705,470)),('prog','koi nad 2m',(660,395,690,430)),('prog','koi gora',(510,270,540,360)),('prog','koi latarnia',(510,380,540,440)),('prog','buks 2p',(150,300,190,380)),('prog','buks gora',(150,250,190,300)),
('mega','obr nad',(330,445,370,470)),('mega','lewa mediana',(180,330,430,470)),('mega','lewa daleko',(185,340,205,440)),('mega','kropla nad',(955,425,990,445)),('mega','slup',(938,300,952,420)),('mega','setka gora',(1100,120,1170,180)),('mega','setka nad',(1150,290,1230,330)),
('dachy','niebo',(480,10,880,60)),('mega','niebo',(330,20,900,60))]
for k,n,b in B: print(f'{k[:4]} {n:20}',*(f'| {m(next((q for q in(f"{d}/{k}.png",f"{d}/{k}-22.png") if os.path.exists(q)),None),b):22}' for d in sys.argv[1:]))

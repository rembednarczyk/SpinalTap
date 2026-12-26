import sys,os;import numpy as np;from PIL import Image
import colorsys
S='/tmp/claude-0/s/999399459739/scratchpad/'
def A(p): return np.asarray(Image.open(p).convert('RGB').resize((1280,720),3)).astype(float)/255
def m(p,b):
    if not p or not os.path.exists(p): return '-'
    a=A(p);x,y,X,Y=b;c=a[y:Y,x:X].reshape(-1,3);q=np.median(c,0);l=np.median(c@[.2126,.7152,.0722]);h,s,v=colorsys.rgb_to_hsv(*q);return f'L{l:.3f} h{h*360:.0f} S{s:.2f}'
M=S+'wizja/shots/mrok/';W=S+'wizja/shots/pelna-moc-'
B=[('ulica','1p',(235,300,470,335),S+'ocena_p1d2a/ulica.png'),('ulica','3p',(235,130,470,165),S+'ocena_p1d2a/ulica.png'),
('mega','setka dol',(1080,240,1240,290),M+'deptak-szkic-mrok1.png'),('mega','setka gora',(1100,120,1270,180),M+'deptak-szkic-mrok1.png'),('mega','lewa pierzeja',(180,340,235,390),M+'deptak-szkic-mrok1.png'),
('zdobienia','klin lewa',(600,340,690,420),None),('zdobienia','klin srodek',(720,330,800,400),None),('zdobienia','klin prawa',(930,220,990,380),None),('zdobienia','klin gora',(720,120,800,170),None),
('prog','koi',(370,230,800,440),W+'prog.png'),('prog','buks',(80,200,340,440),W+'prog.png'),('prog','za drzewem',(1010,300,1060,440),None),
('dachy','niebo',(480,10,880,60),W+'dachy.png'),('mega','niebo',(330,20,900,60),M+'deptak-szkic-mrok1.png')]
for k,n,b,w in B: print(k,n,'| wzor',m(w,b),*(f'| {d[-4:]} '+m(next((q for q in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(q)),None),b) for d in sys.argv[1:]))

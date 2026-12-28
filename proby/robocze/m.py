from PIL import Image
import numpy as np
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
def L(p,b):
    a=np.asarray(Image.open(p).convert('RGB').crop(b),float)/255; l=a@[.2126,.7152,.0722]
    return round(l.mean(),3),round(np.percentile(l,95),3),a.mean((0,1)).round(2)
for n,b in dict(okno1=(5,235,335,440),okno2=(380,235,655,440),okno3=(862,235,1113,440)).items():
    for p in ['przed/a10-22','po/a10-22','po/a10-13','low/a10-22']: print(n,p,L(p+'.png',b))
for n,b in dict(w1=(35,325,128,503),w2=(193,325,290,503),w4=(1047,320,1165,505)).items(): print('wzor',n,L('wzor/okna.png',b))
for n,b in dict(srodek=(365,420,480,570),prawe=(870,420,1120,550)).items():
    for p in ['przed/bruk-22','po/bruk-22','low-przed/bruk-22','low/bruk-22']: print('bruk',n,p,L(p+'.png',b))
print('wzor bruk',L('wzor/okna.png',(870,600,990,690)),L('wzor/okna.png',(1055,600,1180,690)))
print('sciana B/A nad oknami',L('przed/a10-22.png',(200,130,480,200)),L('po/a10-22.png',(200,130,480,200)))
ims=[('przed/k40-22',),('po/k40-karp-22',),('fala/k40-karp-22',),('po/k40-karp-13',)]
W=Image.new('RGB',(1600,1000))
for i,(p,) in enumerate(ims): W.paste(Image.open(p+'.png').convert('RGB').crop((560,400,760,525)).resize((800,500),3),((i%2)*800,(i//2)*500))
W.save(O+'k40.png')
W=Image.new('RGB',(1560,1200))
W.paste(Image.open('po/s10-22.png').convert('RGB').crop((320,290,970,440)).resize((1560,360),3),(0,0))
W.paste(Image.open('fala/s10-22.png').convert('RGB').crop((320,280,970,430)).resize((1560,360),3),(0,370))
W.paste(Image.open('po/s10-13.png').convert('RGB').crop((320,290,970,440)).resize((1560,360),3),(0,740))
W.save(O+'szyld.png')
W=Image.new('RGB',(1280,1450))
W.paste(Image.open('low-przed/a10-22.png').convert('RGB'),(0,0));W.paste(Image.open('low-przed/bruk-22.png').convert('RGB'),(0,725));W.save(O+'lowp.png')

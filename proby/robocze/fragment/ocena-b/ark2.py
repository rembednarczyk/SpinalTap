from PIL import Image, ImageChops
import numpy as np
B='/tmp/claude-0/s/999399459739/scratchpad/'
G=B+'fragment/zdj1/po/';W=B+'wizja/shots/';O=B+'fragment/ocena-b/'
def stack(ps,out,w=1280):
    im=[Image.open(p).convert('RGB') for p in ps]; im=[i.resize((w,i.height*w//i.width)) for i in im]
    c=Image.new('RGB',(w,sum(i.height+8 for i in im)));y=0
    for i in im: c.paste(i,(0,y));y+=i.height+8
    c.save(O+out)
stack([W+'mrok/klinika-szkic-mrok1.png',W+'mrok/deptak-szkic-mrok1.png'],'szkice.png',1080)
stack([G+'dzien-zdobienia.png',G+'dzien-prog.png'],'dzien.png')
stack([G+'dzien-ulica.png',G+'tel-mega.png'],'dz-tel.png')
stack([G+'tel-zdobienia.png',G+'tel-prog.png'],'tel.png')
stack([G+'farba-zdobienia.png',G+'farba-prog.png'],'farba.png')
# ruch: maks. roznica po trzech klatkach
for n in ['ulica','klinika']:
    a=[np.asarray(Image.open(G+f'ruch-{n}-{i}.png').convert('RGB')).astype(int) for i in range(3)]
    d1=abs(a[1]-a[0]).max(2);d2=abs(a[2]-a[1]).max(2)
    dd=abs(a[2]-2*a[1]+a[0]).max(2)
    print(n,[(t,round((d1>t).mean()*100,2),round((d2>t).mean()*100,2),round((dd>2*t).mean()*100,2)) for t in (24,48,96)])
    Image.fromarray(np.clip(dd,0,255).astype('uint8')).save(O+f'ruch-{n}-dd.png')

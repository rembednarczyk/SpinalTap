from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad'; K=S+'/pm/p3a3c'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
def fit(p,w,h):
    i=Image.open(p).convert('RGB'); r=max(w/i.width,h/i.height); i=i.resize((round(i.width*r),round(i.height*r)),Image.LANCZOS)
    x=(i.width-w)//2;y=(i.height-h)//2; return i.crop((x,y,x+w,y+h))
g=Image.new('RGB',(1820,1700),(20,20,24)); d=ImageDraw.Draw(g)
import os
L=[('wizja',K+'/ocena3/wz-portal.png'),('trzecia wersja',K+'/ocena3/portal-caly-22.png'),('czwarta wersja',K+'/po/portal-caly-22.png'),('czwarta wersja, z 3 m',K+'/po/kart3-22.png')]
for n,(t,p) in enumerate(L):
    x=(n%2)*915; y=(n//2)*560
    d.text((x+12,y+6),t,font=F,fill='white')
    if os.path.exists(p): g.paste(fit(p,905,509),(x,y+42))
    else: print('brak',p)
y=1125
for n,(t,p) in enumerate([('wizja z ulicy',S+'/wizja/shots/pelna-moc-zdobienia.png'),('czwarta wersja z ulicy',K+'/po/zdobienia-22.png')]):
    d.text((n*915+12,y+4),t,font=F,fill='white'); g.paste(fit(p,905,509),(n*915,y+42))
g.save(K+'/decyzja4.jpg',quality=88)

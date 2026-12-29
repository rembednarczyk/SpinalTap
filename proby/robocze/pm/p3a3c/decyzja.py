from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad'; K=S+'/pm/p3a3c'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for p in ['wz-portal','wz-kart','portal-caly-22','bok-22']: print(p,Image.open(f'{K}/ocena3/{p}.png').size)
def fit(p,w,h):
    i=Image.open(p).convert('RGB'); r=max(w/i.width,h/i.height); i=i.resize((round(i.width*r),round(i.height*r)),Image.LANCZOS)
    x=(i.width-w)//2;y=(i.height-h)//2; return i.crop((x,y,x+w,y+h))
W,H=600,1060; P=['wizja','teraz w grze','po trzeciej wersji']
g=Image.new('RGB',(3*W+20,H+50+50+640),(20,20,24)); d=ImageDraw.Draw(g)
for n,(t,p) in enumerate(zip(P,[S+'/wizja/shots/pelna-moc-zdobienia-pion.png',K+'/przed/zdobienia-pion-22.png',K+'/po/zdobienia-pion-22.png'])):
    d.text((n*(W+10)+12,10),t,font=F,fill='white'); g.paste(fit(p,W,H),(n*(W+10),50))
y=H+60; w2=905
for n,(t,p) in enumerate([('portal z bliska: wizja',K+'/ocena3/wz-portal.png'),('portal z bliska: trzecia wersja',K+'/ocena3/portal-caly-22.png')]):
    d.text((n*(w2+10)+12,y+2),t,font=F,fill='white'); g.paste(fit(p,w2,600),(n*(w2+10),y+38))
g.save(K+'/decyzja.png'); g.save(K+'/decyzja.jpg',quality=88); print(g.size)

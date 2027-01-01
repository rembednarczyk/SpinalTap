from PIL import Image,ImageDraw,ImageFont
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk/'
W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-prog.png'
def tq(p):
    a=np.asarray(Image.open(p).convert('RGB').resize((1280,720)))[600:718,330:830]/255.
    L=(a@[.2126,.7152,.0722]); return ((L>.35)&(a[...,2]>a[...,0]*1.25)&(a[...,1]>a[...,0]*1.25)).mean()*100
for p in [W,S+'r3zp-przed/prog.png',S+'zdj9/po/prog.png',S+'d6/prog.png']: print(p[-28:],round(tq(p),1))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
cols=[('wizja',W,),('przed wzmocnieniem',S+'r3zp-przed/prog.png'),('teraz',S+'d6/prog.png')]
w,h=853,480; out=Image.new('RGB',(w*3+20,2*(h//1)+80+40),(18,18,24)); d=ImageDraw.Draw(out)
for i,(t,p) in enumerate(cols):
    im=Image.open(p).convert('RGB').resize((1280,720)); x=i*(w+10)
    d.text((x+8,6),t,font=f,fill=(240,240,240)); out.paste(im.resize((w,h)),(x,38))
    out.paste(im.crop((330,560,830,720)).resize((w,273)),(x,38+h+44)); d.text((x+8,38+h+10),'bruk przed barem, powiększenie',font=f,fill=(200,200,200))
out=out.crop((0,0,out.width,38+h+44+273+6)); out.save(S+'akwarium-dla-uzytkownika.jpg',quality=90); print(out.size)

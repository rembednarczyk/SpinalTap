from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18); g2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
rows=[]
def lab(w,h,t,font=f,x=6):
    r=Image.new('RGB',(1600,h),(20,20,24)); ImageDraw.Draw(r).text((x,4),t,font=font,fill='white'); return r
for t in ['WZÓR (opis z briefu, bez obrazów wzorcowych): pas 3-4 cm wszędzie tak samo szeroki, na ubraniu, cały po wierzchu kurtki;',
          'kabura w obrysie pistoletu, na szlufce; pętla na pałkę przy pasie; pochwa przy plecach; pusta kabura zostaje.']: rows.append(lab(1600,26,t,g2))
R=[('sekiA','Seki: pistolet, ostrze, karabin'),('sekiB','Seki: pistolet, pałka, strzelba'),('ludzie','strażnik Tessen, Kagami, Hebi z pm'),('gang','Hebi: pistolet, pałka'),('ruch','bieg, kucanie')]
for n,t in R:
    a,b=[Image.open(f'{d}shots/{k}/{n}.png').convert('RGB') for k in('przed','k2')]
    W=797; h=round(a.height*W/a.width); r=Image.new('RGB',(1600,h+28),(20,20,24)); g=ImageDraw.Draw(r)
    r.paste(a.resize((W,h),Image.LANCZOS),(0,28)); r.paste(b.resize((W,h),Image.LANCZOS),(803,28))
    g.text((6,2),'PRZED (main)  '+t,font=f,fill='white'); g.text((809,2),'PO  '+t,font=f,fill='white'); rows.append(r)
for n,t in [('pm','PO, z bliska: Hebi z pm w rękach, pas nośny na kurtce'),('hebi','PO, z bliska: pas biodrowy na rozpiętej kurtce, kabura i pałka'),('lupa2','PO, z bliska: pusta kabura, pas na dole kurtki Seki, pochwa pod karabinem'),('lupa3','PO, z bliska: kucanie'),('wauto','PO: Seki w aucie, z zewnątrz (ostrze i pałka schowane razem z pochwą i pętlą)')]:
    a=Image.open(f'{d}shots/k2/{n}.png').convert('RGB'); h=round(a.height*1600/a.width); rows+= [lab(1600,28,t),a.resize((1600,h),Image.LANCZOS)]
o=Image.new('RGB',(1600,sum(r.height for r in rows))); y=0
for r in rows: o.paste(r,(0,y)); y+=r.height
o.save(d+'ark2.png',optimize=True); print(o.size)

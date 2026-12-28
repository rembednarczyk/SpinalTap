from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/'
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
a,b=[Image.open(O+f'r3/{n}/pdtelefon.png').convert('RGB') for n in('przed','po')]
w,h=a.size; r=h//3; W=1500; k=W/w; H=round(r*k)
c=Image.new('RGB',(W,60+6*(H+40)),'#15171c'); d=ImageDraw.Draw(c); d.text((14,14),'G-2032 telefon przy pisaniu: te same osoby i ujęcia przed i po',font=F(26),fill='white'); y=60
for i,who in enumerate(['kobieta (Akane)','mężczyzna (Takumi)','dziecko (Hina)']):
    for cap,im in((f'{who}, przed: telefon na zamkniętej pięści, kciuk przez ekran',a),(f'{who}, po: telefon na palcach, kciuk nad ekranem',b)):
        d.text((14,y+8),cap,font=F(20),fill='#ffd23a'); y+=38
        c.paste(im.crop((0,i*r,w,(i+1)*r)).resize((W,H)),(0,y)); y+=H+2
c.save(O+'G-2032.png')

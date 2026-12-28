from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/'
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
def sheet(out,title,rows,w=1700):
    ims=[]
    for cap,p in rows:
        im=Image.open(O+p).convert('RGB'); im=im.resize((w,round(im.height*w/im.width))); ims.append((cap,im))
    H=60+sum(i.height+44 for _,i in ims); c=Image.new('RGB',(w,H),'#15171c'); d=ImageDraw.Draw(c); d.text((14,14),title,font=F(26),fill='white'); y=60
    for cap,im in ims: d.text((14,y+8),cap,font=F(20),fill='#ffd23a'); y+=40; c.paste(im,(0,y)); y+=im.height+4
    c.save(O+out)
sheet('G-2032.png','G-2032 telefon w dłoni: kobieta, mężczyzna, dziecko',[('przed: telefon na zamkniętej pięści, kciuk przez ekran (6 mm)','przed/pdtelefon.png'),('po: telefon na palcach, kciuk nad ekranem','po32c/pdtelefon.png')],1500)
sheet('G-2033.png','G-2033 skaner: hełm, czapka, chusta (postać wskazana)',[('przed','przed/pdskaner.png'),('po: nakrycie głowy ma własny obrys i lekkie wypełnienie','po32c/pdskaner.png')])
sheet('G-2034.png','G-2034 czapka z wariantu wyglądu',[('przed: rozmiar ze wzrostu, 26-74 mm nad czaszką','przed/pdczapki.png'),('po: rozmiar z czaszki, ok. 3 mm','po34/pdczapki.png')])
sheet('G-2012.png','G-2012 kurtka Hebi po zmianie ubrania',[('przed','przed/pdubranie.png'),('po','po12/pdubranie.png')])
sheet('G-2014.png','G-2014 reszta skóry i stroju pod kurtką (kark)',[('przed','przed/pdkark.png'),('po','po12/pdkark.png')])

from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/'
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
f,g2=F(18),F(16); rows=[]; NEW={'pochyl','pm','hebi2','gang','ludzie'}
def lab(t,font=f,h=28):
    r=Image.new('RGB',(1600,h),(20,20,24)); ImageDraw.Draw(r).text((6,4),t,font=font,fill='white'); return r
def pair(a,b,ta,tb):
    W=797; h=round(a.height*W/a.width); r=Image.new('RGB',(1600,h+28),(20,20,24)); g=ImageDraw.Draw(r)
    r.paste(a.resize((W,h),Image.LANCZOS),(0,28)); r.paste(b.resize((W,round(b.height*W/b.width)),Image.LANCZOS),(803,28)); g.text((6,2),ta,font=f,fill='white'); g.text((809,2),tb,font=f,fill='white'); rows.append(r)
o=lambda p: Image.open(d+'shots/'+p+'.png').convert('RGB')
for t in ['WZÓR (opis z briefu, bez obrazów wzorcowych): pas 3-4 cm wszędzie tak samo szeroki, na ubraniu, cały po wierzchu kurtki;','kabura w obrysie pistoletu, na szlufce; pętla na pałkę przy pasie; pochwa przy plecach; pusta kabura zostaje.']: rows.append(lab(t,g2,26))
rows.append(lab('GRA: Hebi z pm przy myjni, miejsce wskazane w ocenie. PRZED = poprzednia runda (35219996c), PO = ta wersja'))
for n in ['g-tyl','g-bok','g-przod']: pair(o('g-przed/'+n),o('g-po/'+n),'PRZED '+n[2:],'PO '+n[2:])
B=(560,180,800,315); pair(o('g-przed/g-tyl').crop(B),o('g-po/g-tyl').crop(B),'PRZED, zbliżenie pasa','PO, zbliżenie pasa')
for n,t in [('sekiA','Seki: pistolet, ostrze, karabin'),('sekiB','Seki: pistolet, pałka, strzelba'),('ludzie','strażnik Tessen, Kagami, Hebi z pm'),('gang','Hebi: pistolet, pałka'),('ruch','bieg, kucanie')]: pair(o('przed/'+n),o(('k4a/' if n in NEW else 'k3/')+n),'PRZED (main)  '+t,'PO  '+t)
for n,t in [('pochyl','Hebi z pm, pochylona postawa z gry, z kilku stron'),('pm','Hebi z pm w rękach'),('hebi2','Hebi: pas biodrowy, kabura i pałka w pięciu postawach stania'),('lupa2','pusta kabura, pas na dole kurtki Seki, pochwa pod karabinem'),('lupa3','kucanie')]:
    a=o(('k4a/' if n in NEW else 'k3/')+n); rows+=[lab('PO, z bliska: '+t),a.resize((1600,round(a.height*1600/a.width)),Image.LANCZOS)]
w=o('k4b/wauto'); rows+=[lab('Seki w aucie, z zewnątrz'),w.resize((1600,round(w.height*1600/w.width)),Image.LANCZOS)]
im=Image.new('RGB',(1600,sum(r.height for r in rows))); y=0
for r in rows: im.paste(r,(0,y)); y+=r.height
im.save(d+'ark3.png',optimize=True); im.resize((1000,round(im.height*.625)),Image.LANCZOS).save(d+'ark3-maly.png'); print(im.size)

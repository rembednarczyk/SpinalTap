import sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/p4/robocze')
from PIL import Image,ImageDraw,ImageFont
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
W=2400;M=30;im=Image.new('RGB',(W,12000),(16,13,24));d=ImageDraw.Draw(im);y=M
f=lambda n,b=0:ImageFont.truetype(B if b else R,n)
def tekst(t,n=32,b=0,c=(240,238,245),x=M,w=W-2*M,yy=None):
    global y
    o=[];fo=f(n,b);l='';z=y if yy is None else yy
    for s in t.split():
        if fo.getlength((l+' '+s).strip())>w and l:o.append(l);l=s
        else:l=(l+' '+s).strip()
    for q in o+[l]:d.text((x,z),q,font=fo,fill=c);z+=int(n*1.3)
    if yy is None:y=z
    return z
def rzad(ks,crop=None):
    global y
    n=len(ks);w=(W-2*M-(n-1)*20)//n;dol=y
    for i,k in enumerate(ks):
        p,pod=k[:2];c=k[2] if len(k)>2 else crop
        a=Image.open(p+'.png').convert('RGB')
        if c:a=a.crop(c)
        h=round(w*a.height/a.width);x=M+i*(w+20);im.paste(a.resize((w,h),3),(x,y));d.rectangle((x,y,x+w-1,y+h-1),outline=(90,80,120),width=3)
        dol=max(dol,tekst(pod,28,1,(110,230,240),x,w,y+h+8))
    y=dol+18
def nag(t):
    global y
    y+=14;tekst(t,42,1,(255,196,84));y+=8
tekst('Neon Koi: akwarium w trzech oknach i podniesiony szyld',60,1)
tekst('Zdjęcia z gry (?look=full,elewacje). Rzeźba karpia A wstawiona ze szkicu tylko na zdjęciach, w grze jej jeszcze nie ma. Okna: średnia jasność nocą 0,63 (dziś 0,62-0,76, szkic 0,44), w dzień 0,44.',30,0,(196,190,210));y+=10
nag('Wzór, dziś, po: 10 m, 22:00 w deszczu')
rzad([('wzor/okna','wzór: wizja „pełna moc”'),('przed/a10-22','dziś'),('po/a10-22','po')])
nag('Dwie wersje szyldu')
rzad([('po/s10-22','A. Łuska: tablica z łusek, litery w koralu, karp przed napisem (rurki 0,5% ściany)'),('fala/s10-22','B. Fala: grzbiet z łusek, litery w różu, karp na końcu (rurki 0,6% ściany)')])
rzad([('po/s10-13','A, 13:00'),('fala/s10-13','B, 13:00')])
nag('Z karpiem i akwarium w jednym kadrze')
rzad([('przed/k10-22','dziś, ok. 10 m'),('po/k10-karp-22','A, ok. 10 m, 22:00'),('fala/k10-karp-22','B, ok. 10 m, 22:00')])
rzad([('przed/k10-13','dziś, 13:00'),('po/k10-karp-13','A, 13:00'),('fala/k10-karp-13','B, 13:00')])
rzad([('przed/k40-22','dziś, ok. 40 m, 22:00'),('po/k40-karp-22','A, ok. 40 m, 22:00'),('fala/k40-karp-22','B, ok. 40 m, 22:00')])
rzad([('przed/k40-13','dziś, ok. 40 m, 13:00'),('po/k40-karp-13','A, ok. 40 m, 13:00'),('fala/k40-karp-13','B, ok. 40 m, 13:00')])
Z=(450,400,790,590)
rzad([('przed/k40-22','dziś, wycinek z 40 m',Z),('po/k40-karp-22','A, wycinek z 40 m',Z),('fala/k40-karp-22','B, wycinek z 40 m',Z)])
nag('Akwarium z bliska i skosem z deptaka, 22:00')
rzad([('wzor/blisko','wzór, 4 m'),('przed/a4-22','dziś, 4 m'),('po/a4-22','po, 4 m')])
rzad([('przed/skos-22','dziś, skosem z deptaka'),('po/skos-22','po, skosem z deptaka')])
nag('Bruk pod oknami: jasność odbicia pod środkowym oknem '+sys.argv[1])
rzad([('przed/bruk-22','dziś'),('po/bruk-22','po')])
nag('Dzień, telefon i wnętrze')
rzad([('przed/a10-13','dziś, 10 m, 13:00'),('po/a10-13','po, 10 m, 13:00')])
rzad([('low-przed/a10-22','dziś, telefon (low)'),('low/a10-22','po, telefon (low)'),('low/bruk-22','po, bruk na telefonie')])
rzad([('po/bar-22','ze środka baru: ściana frontowa jest pełna, okien od środka nie ma, więc akwarium niczego tu nie zmienia'),('zwykly/s10-22','zwykły wygląd gry (bez ?look): dawna tablica w nowym miejscu, bez akwarium')])
im.crop((0,0,W,y+10)).save('ark1.png',optimize=True);print(W,y+10)

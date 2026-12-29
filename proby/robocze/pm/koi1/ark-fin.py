from PIL import Image,ImageDraw,ImageFont
import os
os.chdir('/tmp/claude-0/s/999399459739/scratchpad/pm/koi1')
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
W=1600;M=20;im=Image.new('RGB',(W,9000),(16,13,24));d=ImageDraw.Draw(im);y=M
F=lambda n,b=0:ImageFont.truetype(B if b else R,n)
def tekst(t,n,b,c,x,w,z):
    l='';o=[];fo=F(n,b)
    for s in t.split():
        if l and fo.getlength(l+' '+s)>w:o.append(l);l=s
        else:l=(l+' '+s).strip()
    for q in o+[l]:d.text((x,z),q,font=fo,fill=c);z+=int(n*1.3)
    return z
def nag(t):
    global y;y=tekst(t,26,1,(255,196,84),M,W-2*M,y+8)+4
def rzad(ks,skala=3):
    global y;n=len(ks);w=(W-2*M-(n-1)*12)//n;dol=y
    for i,k in enumerate(ks):
        a=Image.open(k[0]+'.png').convert('RGB')
        if len(k)>2:a=a.crop(k[2])
        h=round(w*a.height/a.width);x=M+i*(w+12);im.paste(a.resize((w,h),skala),(x,y))
        dol=max(dol,tekst(k[1],18,1,(110,230,240),x,w,y+h+5))
    y=dol+10
y=tekst('Neon Koi, finisz: szyld „fala”, odbicie akwarium, drzwi, ryby',34,1,(240,238,245),M,W-2*M,y)
y=tekst('Zdjęcia z gry (?look=full,elewacje). „Przed” to wybrana przez użytkownika wersja B z szyldem „fala”. Rzeźba karpia nad dachem jest wstawiona tylko na zdjęciach.',18,0,(196,190,210),M,W-2*M,y)
nag('10 m, 22:00 w deszczu')
rzad([('wzor/okna','wzór: wizja „pełna moc”'),('fin-przed/a10-22','przed'),('fin/a10-22','po')])
nag('Szyld z ok. 10 m')
Z=(300,230,1000,400)
rzad([('fala/s10-22','przed, 22:00: litery nad parapetami',Z),('fin/s10-22','po, 22:00: litery 3 cm pod parapetami, słowa dalej od siebie',Z)])
rzad([('fala/s10-13','przed, 13:00',Z),('fin/s10-13','po, 13:00',Z)])
nag('Szyld z ok. 40 m')
rzad([('fala/k40-karp-22','przed, 22:00'),('fin/k40-karp-22','po, 22:00')])
Z=(590,400,730,490)
rzad([('fala/k40-karp-22','przed, 22:00, litery do ściany 1,28',Z),('fin/k40-karp-22','po, 22:00: 1,62',Z),('fala/k40-karp-13','przed, 13:00: 2,28',Z),('fin/k40-karp-13','po, 13:00: 3,49',Z)],0)
rzad([('fala/k40-karp-13','przed, 13:00'),('fin/k40-karp-13','po, 13:00')])
nag('Cały dom z karpiem na dachu, ok. 10 m')
rzad([('fala/k10-karp-22','przed, 22:00'),('fin/k10-karp-22','po, 22:00'),('fala/k10-karp-13','przed, 13:00'),('fin/k10-karp-13','po, 13:00')])
nag('Akwarium z 4 m: płetwa grzbietowa i bąble')
rzad([('wzor/blisko','wzór: wizja „pełna moc”'),('po/a4-22','przed'),('fin/a4-22','po')])
nag('Skosem z deptaka, 22:00 w deszczu')
rzad([('fin-przed/skos-22','przed'),('fin/skos-22','po')])
nag('Bruk pod oknami, 22:00 w deszczu')
rzad([('po/bruk-22','przed: jasność odbicia 0,15 pod środkowym oknem, 0,20 pod prawym'),('fin/bruk-22','po: 0,17 i 0,23')])
nag('Drzwi z 4 m, 22:00')
rzad([('fin-przed/d4-22','przed: pasek wody nad drzwiami'),('fin/d4-22','po')])
nag('Dzień i telefon, 10 m')
rzad([('po/a10-13','przed, 13:00 (na tym ujęciu dawna wersja szyldu)'),('fin/a10-13','po, 13:00'),('fin-low/a10-22','po, telefon (low), 22:00')])
im.crop((0,0,W,y+10)).save('finisz1.png',optimize=True);print(W,y+10)

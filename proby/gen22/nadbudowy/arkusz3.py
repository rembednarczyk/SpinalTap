from PIL import Image,ImageDraw,ImageFont
SZ=2400;D='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=lambda n,b=0:ImageFont.truetype(D+('-Bold' if b else '')+'.ttf',n)
A=Image.new('RGB',(SZ,9000),(18,17,26));d=ImageDraw.Draw(A);y=14
def tyt(t,p=None):
    global y
    y+=14;d.text((12,y),t,font=f(34,1),fill=(255,232,190));y+=46
    if p:
        for l in p.split('\n'):d.text((12,y),l,font=f(21),fill=(205,205,215));y+=28
        y+=6
def pod(x,yy,t,k):
    w=d.textlength(t,font=f(20,1));d.rectangle((x,yy,x+w+16,yy+30),fill=(10,10,16));d.text((x+8,yy+3),t,font=f(20,1),fill=k)
KOL={'A':(150,220,255),'B':(255,214,90),'W':(130,240,190),'0':(235,235,235)}
def rzad(el,k):
    """el: lista (obraz, podpis) równej szerokości"""
    global y
    n=len(el);w=(SZ-8*(n+1))//n;mh=0
    for i,(im,t) in enumerate(el):
        x=8+i*(w+8)
        if im is None:continue
        h=round(w*im.height/im.width);A.paste(im.resize((w,h),1),(x,y));pod(x,y,t,KOL[k]);mh=max(mh,h)
    y+=mh+8
I=lambda s:Image.open(s+'.png').convert('RGB')
K=lambda v,n:I(f'kadry3/{v}-{n}')
WZ=I('wzor-uzytkownika')
d.text((12,y),'Nadbudowy 2077 nocą: wariant A, wariant B i wzór',font=f(42,1),fill=(255,232,190));y+=54
tyt('1. Z chodnika, te same kadry co w ark-po.png','Kadry szkicu i wzór w tej samej skali: 1280 px wzoru to tyle samo na arkuszu co 1280 px kadru.')
for v,o in(('A','oszczędny'),('B','bliższy wzorowi')):
    rzad([(K(v,'gA'),f'{v} ({o}): Gołębnik, Warsztat, Arkada, Jarzmo'),(K(v,'gB'),f'{v} ({o}): Kapsuły i Akwedukt')],v)
y0=y;rzad([(WZ.crop((0,0,1280,330)),'WZÓR: górny pas'),(WZ.crop((0,340,1280,1060)),'WZÓR: ulica')],'W')
T=[('Pomiar tą samą miarą','wzór','A','B'),('świecące pole domu z sercem*','13–48%','6–11%','9–22%'),('świecące pole, domy ciche*','brak','3,0–3,7%','3,4–4,5%'),('trzy największe plamy**','81–100%','73–100%','64–100%'),
 ('świecące piksele, 14 kadrów z ulicy','1,3% ***','0,55%','0,88%'),('jasność ściany / nieba (0–255)','31 / 39','14–22 / 19–28','14–26 / 19–28'),('barwy ciepłe w sercu','67–97%','22–100%','54–100%')]
ty=y0+330
for i,r in enumerate(T):
    for x,t in zip((14,560,790,990),r):d.text((x,ty),t,font=f(22,i==0),fill=(255,232,190) if i==0 else (215,215,222))
    ty+=33
for t in('* w najlepszym kadrze domu, w % pola nadbudowy','** udział trzech plam w świetle domu; Warsztat ma trzy szedy, więc najniżej','*** nadbudowy górnego pasa wzoru, przeliczone na kadr 1280 × 720'):d.text((14,ty),t,font=f(18),fill=(165,165,178));ty+=24
tyt('2. Pozostałe kadry z chodnika')
for v in'AB':rzad([(K(v,'gE'),f'{v}: Nawis'),(K(v,'oczy-kl'),f'{v}: pierzeja przy klinice'),(K(v,'gD'),f'{v}: Wodociąg (cichy)'),(K(v,'gH'),f'{v}: Arkada z tarasem')],v)
x0=Image.new('RGB',(1280,330),(18,17,26));rzad([(WZ.crop((0,0,1280,330)),'WZÓR, ta sama skala'),(WZ.crop((0,340,1280,670)),'WZÓR: ulica'),(None,''),(None,'')],'W')
tyt('3. Serca z bliska','Wycinki 2 × w tej samej skali: A, B i wzór.')
c=lambda v,n,x,yy,w=580,h=360:K(v,n).crop((x,yy,x+w,yy+h))
W=lambda x,yy,w=290,h=180:WZ.crop((x,yy,x+w,yy+h))
for v in'AB':rzad([(c(v,'oczy-kl',930,190),f'{v}: oranżeria kliniki'),(c(v,'oczy-kl',60,170),f'{v}: Gołębnik'),(c(v,'gH',980,560),f'{v}: Arkada'),(c(v,'gE',700,240),f'{v}: Nawis')],v)
rzad([(W(420,70),'WZÓR: oranżeria'),(W(650,40),'WZÓR: wieża z łukami'),(W(900,100),'WZÓR: arkada'),(W(150,20),'WZÓR: oranżeria lewa')],'W')
tyt('4. Z dachów')
for v in'AB':rzad([(K(v,'dachA'),f'{v}: Gołębnik, Kapsuły, Akwedukt'),(K(v,'dachC'),f'{v}: spod pomostu Wodociągu')],v)
tyt('5. Sylwetka na tle nieba','Trzecia kolumna: niebo przyciemnione do 40%.')
for n,t in(('gE','Nawis'),('gD','Wodociąg')):
    w=lambda i:i.crop((500,150,2060,1030)) if n=='gE' else i.crop((800,50,2360,930))
    rzad([(w(I('kadry2/n-'+n)),f'{t}: poprzedni szkic, bez rąbka'),(w(K('B',n)),f'{t}: B'),(w(K('Bc',n)),f'{t}: B, ciemne niebo')],'0')
tyt('6. Wersja średnia (telefon i reszta miasta), światło z wariantu B')
rzad([(K('S','gA'),'średnia: strona północna'),(K('S','gB'),'średnia: Kapsuły i Akwedukt'),(K('S','oczy-kl'),'średnia: pierzeja przy klinice')],'B')
A.crop((0,0,SZ,y+8)).save('ark-noc.png');print(y)

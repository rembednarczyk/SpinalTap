from PIL import Image,ImageDraw,ImageFont
SZ=2400;D='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=lambda n,b=0:ImageFont.truetype(D+('-Bold' if b else '')+'.ttf',n)
A=Image.new('RGB',(SZ,12000),(18,17,26));d=ImageDraw.Draw(A);y=14
def tyt(t,p=None):
    global y
    y+=16;d.text((12,y),t,font=f(34,1),fill=(255,232,190));y+=46
    if p:
        for l in p.split('\n'):d.text((12,y),l,font=f(21),fill=(205,205,215));y+=28
        y+=6
KOL={'P':(255,214,90),'W':(130,240,190),'D':(190,195,210)}
def rzad(el,k):
    """el: lista (obraz, podpis) równej szerokości; podpis nad obrazem, więc nic nie zasłania"""
    global y
    n=len(el);w=(SZ-8*(n+1))//n;mh=0
    for i,(im,t) in enumerate(el):
        if im is None:continue
        x=8+i*(w+8);h=round(w*im.height/im.width);d.text((x+2,y+2),t,font=f(20,1),fill=KOL[k]);A.paste(im.resize((w,h),1),(x,y+28));mh=max(mh,h)
    y+=mh+38
K=lambda v,n:Image.open(f'kadry4/{v}-{n}.png').convert('RGB')
WZ=Image.open('wzor-uzytkownika.png').convert('RGB')
d.text((12,y),'Nadbudowy 2077 nocą po ocenie: dziś, projekt, wzór',font=f(42,1),fill=(255,232,190));y+=54
tyt('1. Z chodnika','Kadr szkicu 1280 × 720 i wzór w tej samej skali. Wieże, chmury i ich światła są z danych gry (ADR-0143, ?look=wieze). Łuna nad horyzontem × 1,7 to propozycja dla P1b;\nbez niej patrz punkt 5. „Dziś”: ta sama kamera, niebo gry bez łuny. Dwa umowne kable przed Kapsułami i kliniką zdjęte w obu rzędach.')
rzad([(K('D','gA'),'DZIŚ: strona północna'),(K('D','gB'),'DZIŚ: Hotel Vanilla i Neon Koi')],'D')
rzad([(K('P','gA'),'PROJEKT: Gołębnik, Warsztat, Arkada z oranżerią, Jarzmo (ciche)'),(K('P','gB'),'PROJEKT: Kapsuły i Akwedukt')],'P')
y0=y;rzad([(WZ.crop((0,0,1280,330)),'WZÓR: górny pas'),(WZ.crop((0,340,1280,1060)),'WZÓR: ulica')],'W')
T=__import__('json').load(open('szkic4/tabela.json'));ty=y0+350
for i,r in enumerate(T):
    for x,t in zip((14,560,790,990),r):d.text((x,ty),t,font=f(21,i==0),fill=(255,232,190) if i==0 else (215,215,222))
    ty+=33
for t in('* najlepszy kadr domu z chodnika, w % pola nadbudowy','** udział trzech plam w świetle domu; najniżej Arkada z tarasem, bo ma pięć osobnych łuków','*** nadbudowy górnego pasa wzoru przeliczone na kadr 1280 × 720'):d.text((14,ty),t,font=f(18),fill=(165,165,178));ty+=24
tyt('2. Pozostałe kadry z chodnika')
Q=(('gE','Nawis'),('oczy-kl','pierzeja przy klinice'),('gD','Wodociąg (cichy)'),('gH','Arkada z tarasem'))
for v,t in(('D','DZIŚ'),('P','PROJEKT')):rzad([(K(v,n),f'{t}: {o}') for n,o in Q],v)
rzad([(WZ.crop((0,0,1280,330)),'WZÓR, ta sama skala'),(WZ.crop((0,340,1280,670)),'WZÓR: ulica'),(None,''),(None,'')],'W')
tyt('3. Serca z bliska','Projekt i wzór w tej samej skali, powiększenie 2 ×.')
c=lambda n,x,yy,w=580,h=360:K('P',n).crop((x,yy,x+w,yy+h));W=lambda x,yy,w=290,h=180:WZ.crop((x,yy,x+w,yy+h))
rzad([(c('oczy-kl',980,230),'PROJEKT: oranżeria kliniki'),(c('oczy-kl',480,270),'PROJEKT: Warsztat'),(c('oczy-kl',0,120),'PROJEKT: Gołębnik'),(c('gH',900,540),'PROJEKT: Arkada z tarasem')],'P')
rzad([(c('gE',760,250),'PROJEKT: Nawis'),(c('gB',0,60),'PROJEKT: Kapsuły'),(c('gB',850,300),'PROJEKT: Akwedukt, latarnia i sala'),(c('koi-15',950,20),'PROJEKT: sala Akweduktu, wzrok 15° w górę')],'P')
rzad([(W(420,70),'WZÓR: oranżeria'),(W(650,40),'WZÓR: wieża z łukami'),(W(900,100),'WZÓR: arkada'),(W(150,20),'WZÓR: oranżeria lewa')],'W')
tyt('4. Z dachów')
for v,t in(('D','DZIŚ'),('P','PROJEKT')):rzad([(K(v,'dachA'),f'{t}: z dachu przy Pachinko'),(K(v,'dachC'),f'{t}: spod pomostu Wodociągu')],v)
tyt('5. Sylwetka na tle nieba','Od lewej: niebo gry bez zmian, łuna × 1,7 (propozycja), niebo przyciemnione do 40%.')
for n,t in(('gE','Nawis'),('gD','Wodociąg')):
    w=lambda i:i.crop((500,150,2060,1030)) if n=='gE' else i.crop((800,50,2360,930))
    rzad([(w(K(v,n)),f'{t}: {o}') for v,o in(('N','niebo gry'),('P','łuna × 1,7'),('C','niebo 0,4'))],'P')
rzad([(K('N','gA'),'strona północna: niebo gry bez łuny'),(K('N','gB'),'Kapsuły i Akwedukt: niebo gry bez łuny'),(K('N','oczy-kl'),'pierzeja przy klinice: niebo gry bez łuny')],'P')
tyt('6. Wersja średnia (telefon i reszta miasta), do 145 trójkątów na dom')
rzad([(K('S','gA'),'strona północna'),(K('S','gB'),'Kapsuły i Akwedukt'),(K('S','oczy-kl'),'pierzeja przy klinice'),(K('S','gH'),'Arkada z tarasem')],'P')
tyt('7. Dzień, kontrola: serca i poświata gasną')
rzad([(K('d','gA'),'strona północna'),(K('d','gB'),'Kapsuły i Akwedukt'),(K('d','gE'),'Nawis'),(K('d','gD'),'Wodociąg')],'P')
A.crop((0,0,SZ,y+8)).save('ark-noc-po.png');print(y)

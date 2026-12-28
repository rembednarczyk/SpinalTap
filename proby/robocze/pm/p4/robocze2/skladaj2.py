from ark import *
from PIL import Image,ImageDraw
# przygotowanie wycinków
Image.open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-uzytkownik.png').convert('RGB').crop((302,612,598,834)).resize((1184,888),Image.LANCZOS).save('k/mori.png')
for w in('rzezba','plaska','mural'):
    im=Image.open(f'k/{w}-p40-22.png').convert('RGB'); d=ImageDraw.Draw(im); d.rectangle((424,292,494,372),outline=(255,196,84),width=4); im.save(f'k/{w}-p40r.png')
a=A()
a.tekst('Patronka kliniki, podejście 2: postać z gry, nie z bajki',64,1,ZO)
a.tekst('„Bronka od szwów”, ok. 50 lat, chirurżka z zaplecza. Ta sama postać w trzech wersjach. Ciało, twarz i koszula z generatora postaci gry, włosy, fartuch i proteza dorobione, poza, potem bryła do 2,5 tys. trójkątów z jednym obrazem 1024 px. Modyfikacje: proteza całej ręki z palcami-narzędziami, soczewka zamiast oka z płytką na skroni, szwy świecącą nicią na barku. Wszystkie kadry z żywej gry, w deszczu, 22:00 i 13:00.',36,0,BI)
a.y+=10
T={'rzezba':('1. Rzeźba przyścienna','Wychyla się 3,4 m nad ulicę ze stalowego kołnierza w murze, proteza z igłą nad chodnikiem. 2493 trójkąty, światło 0,97 m² (0,7 % ściany), dwa reflektorki. Ręka przecina 16 % górnego okna trzeciego przęsła.',(330,60,1010,570),('rzezba-twarz1-22',(260,120,1060,720)),('rzezba-reka1-22',(170,190,890,730)),'Z chodnika pod kliniką. Sylwetka na tle nieba',(330,110,970,590)),
 'plaska':('2. Płaskorzeźba w ramie technicznej','Stalowa rama 1,4 × 2,5 m, przewody, lampa zabiegowa na ramieniu. 2447 trójkątów, światło 0,61 m² (0,5 % ściany). Okien nie zasłania, łokieć dotyka parapetu. Najsłabsza: przy tej szerokości filara postać jest mała.',(330,170,1010,680),('plaska-twarz2-22',(330,60,1130,660)),('plaska-reka2-22',(300,240,1140,870)),'Z chodnika pod kliniką. Rama i lampiony zasłaniają twarz',(420,260,1060,740)),
 'mural':('3. Mural z elementami świecącymi (polecam)','Malunek 4,2 × 5,2 m na całe przęsło, omija okna, żadnego nie zasłania. Z muru wystają: soczewka, igła, nić i szwy. 646 trójkątów, światło 0,64 m² (0,5 % ściany), jeden reflektorek.',(330,170,1010,680),('mural-twarz3-22',(240,60,1140,735)),('mural-reka3-22',(60,40,1260,940)),'Z chodnika pod kliniką. Skrót, ale ręka i soczewka czytelne',(380,300,1020,780))}
for w,(tyt,op,c10,tw,rk,pod,cp) in T.items():
    a.d.rectangle((M,a.y,W-M,a.y+4),fill=(90,80,120)); a.y+=22
    a.tekst(tyt,54,1,ZO); a.tekst(op,36,0,BI); a.y+=8
    a.rzad([(f'{w}-p10-22',c10,'10 m, 22:00, deszcz (wycinek kadru)'),(tw[0],tw[1],'Zbliżenie twarzy'),(rk[0],rk[1],'Zbliżenie ręki')])
    a.rzad([(f'{w}-pod-22',cp,pod),(f'{w}-p10-13',c10,'10 m, 13:00'),(f'{w}-p40r',None,'40 m, kąt kamery gry; ramka: gdzie jest'),(f'{w}-p40z-22',(200,130,840,610) if w!='plaska' else None,'To samo miejsce z 40 m, powiększone')])
a.d.rectangle((M,a.y,W-M,a.y+4),fill=(90,80,120)); a.y+=22
a.tekst('Czy to ta sama gra? Mori obok patronki',54,1,ZO)
a.rzad([('mori',None,'Mori, model z gry'),('rzezba-twarz1-22',(330,130,930,580),'Patronka 1, rzeźba'),('mural-twarz3-22',(300,90,1100,690),'Patronka 3, mural')])
a.tekst('Uwagi: 1) sznury lampionów są zaczepione w tym samym filarze i z części miejsc przecinają postać; przy wdrożeniu przesunąć trzy kotwy poza postać. 2) Z 40 m w deszczu mgła gry zjada kolory ściany: rzeźbę widać jako sylwetkę, z muralu zostają soczewka, nić i igła. 3) Reflektorki to punkty światła gry (najwyżej 8 naraz), nie ręczne rozjaśnianie.',36,0,SZ)
a.zapis('../patronka2.png')

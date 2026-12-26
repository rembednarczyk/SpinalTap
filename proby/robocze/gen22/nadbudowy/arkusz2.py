import arkusz as X
X.L=lambda n:X.Image.open(n if '/' in n else 'kadry2/%s.png'%n).convert('RGB')
P='../../pm/elewacje/zrzuty/po6-'
A=X.Ark(2400);T='DZIŚ (szkic)'
A.tytul('Nadbudowy 2077 po krytyce: dziś i projekt','Oba stany to ten sam prosty szkic brył, ta sama kamera i światło. Drzew, szyldów i detalu elewacji w szkicu nie ma. Karp nad Koi to bryła zastępcza (etap P4).',38)
A.tytul('1. Noc z chodnika (oczy gracza, 80°)')
A.rzad([('t-gA',T+': strona północna'),('n-gA','PROJEKT: Gołębnik, Warsztat, Arkada, Jarzmo')],660)
A.rzad([('t-gB',T+': Hotel Vanilla i Neon Koi'),('n-gB','PROJEKT: Kapsuły i Akwedukt')],660)
A.rzad([('t-gE',T+': dom w67499280'),('n-gE','PROJEKT: Nawis'),('t-gD',T+': róg południowy'),('n-gD','PROJEKT: Wodociąg')],330)
A.rzad([('t-oczy-kl',T),('n-oczy-kl','PROJEKT: pierzeja przy klinice'),('./wzor-uzytkownika.png','WZÓR użytkownika','cale')],448)
A.tekst(['Warstwy (1 kable, 2 gzyms z neonem, 3 ciemny dach i oranżeria, 4 stalowe piętro, 5 maszty i reklamy, 6 dalekie wieże), liczone na oko:',
 'strona północna: dziś 3, projekt 6.     Neon Koi: dziś 3, projekt 5 (bez oranżerii).     Kamera pozioma (0°) widzi z chodnika tylko warstwy 1, 2 i 6: na nadbudowy trzeba podnieść wzrok o ok. 15°.'])
A.tytul('2. Dzień z ulicy')
A.rzad([('t-gA-d',T),('n-gA-d','PROJEKT'),('t-gB-d',T),('n-gB-d','PROJEKT')],330)
A.rzad([('n-pn-1-13','PROJEKT: Nawis'),('n-pn-2-13','PROJEKT: Gołębnik, Warsztat, Arkada, Jarzmo'),('n-pn-3-13','PROJEKT: Jarzmo')],448)
A.rzad([('n-pd-1-13','PROJEKT: Arkada z tarasem, Wodociąg'),('n-pd-2-13','PROJEKT: Kapsuły, Akwedukt'),('n-gD-d','PROJEKT: Wodociąg z rogu')],448)
A.tytul('3. Widok z dachu')
A.rzad([('t-dachC',T+': z dachu w67498760'),('n-dachC','PROJEKT: spod pomostu Wodociągu')],660)
A.rzad([('t-dachA',T+': z dachu przy Pachinko'),('n-dachA','PROJEKT: Gołębnik, Kapsuły, Akwedukt')],660)
A.rzad([('t-gora-z-d',T),('n-gora-z-d','PROJEKT'),('t-gora-w',T),('n-gora-w','PROJEKT')],330)
N=[('w67499280','Nawis'),('w67499274','Gołębnik'),('w67499276','Warsztat'),('w67499277','Arkada z oranżerią'),('w67499278','Jarzmo'),('w66330644','Akwedukt'),('w66330638','Kapsuły'),('w67498760','Wodociąg'),('r1156579','Arkada z tarasem')]
A.tytul('4. Dziewięć domów z bliska','Górny rząd: pełny szczegół, tylko te dziewięć domów. Środkowy: wersja średnia (reszta miasta i telefon). Dolny: daleka.')
for p,t in (('typ-','PROJEKT: '),('sre-',''),('dal-','')): A.rzad([(p+i,n if p=='typ-' else ('średnia' if p=='sre-' else 'daleka'),.12) for i,n in N],290)
A.tytul('5. Sylwetki w czerni','Rzędy: dziś z 20 m, projekt z 20 m, dziś z 50 m, projekt z 50 m. Kolejność domów jak w punkcie 4.')
for p in ('st20-','sn20-','st50-','sn50-'): A.rzad([(p+i,('dziś' if p[1]=='t' else 'projekt')+' '+p[2:4]+' m',.25) for i,n in N],262)
A.tytul('6. Ten sam zestaw na innych domach','Wersja średnia przy najmniejszym i największym domu, na jaki typ wolno postawić (n = liczba kondygnacji, W = szerokość).')
C=X.__dict__.get('json') or __import__('json');K=C.load(open('szkic2/kat.json'));K=[k if k[:2]!=['kapsuly',8] else ['kapsuly',6]+k[2:] for k in K]
NZ=dict(taras='Taras',arkada='Arkada',golebnik='Gołębnik',warsztat='Warsztat',kapsuly='Kapsuły',nawis='Nawis',jarzmo='Jarzmo',akwedukt='Akwedukt',wodociag='Wodociąg')
Q=[('kat-%d'%i,'%s n%d W%s'%(NZ[k[0]],k[1],str(k[2]).replace('.',','))) for i,k in enumerate(K)]
Q=[(a,b,.05) for a,b in Q];A.rzad(Q[2:10],296);A.rzad(Q[10:18],296)
A.zapis('ark-po.png')

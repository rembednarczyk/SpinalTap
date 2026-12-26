import re,sys
D=sys.argv[1]+'/scalenie/'
def zm(plik,pary):
    s=open(D+plik).read()
    for a,b in pary:
        assert s.count(a)==1,(plik,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+plik,'w').write(s)
def karta(s,i): a=s.index(f"('{i}',"); b=re.search(r"\n\n|\Z",s[a:]).start()+a; return a,b
def wk(plik,i,pary):
    s=open(D+plik).read(); a,b=karta(s,i); k=s[a:b]
    for x,y in pary:
        assert k.count(x)==1,(i,k.count(x),x[:90]); k=k.replace(x,y)
    open(D+plik,'w').write(s[:a]+k+s[b:])
C='dane_konczyny.py'; L='dane_elementy.py'
# --- ruch, który nie ma prawa się dziać
wk(C,'chwytak-trojpalczasty',[
 ("['J_Bip_*_Hand','J_Bip_*_{Thumb,Index,Ring}1-2']","['J_Bip_*_Hand (głowica i szczęka stała)','J_Bip_*_{Index,Ring}1 (szczęki ruchome)']"),
 ("Trzy szczęki co 120° na głowicy Ø 60 mm, na kościach kciuka, wskazującego i serdecznego, więc zaciska je zwykłe zginanie palców. Szczęka to dwa człony 26 × 18 mm z gumą, wszystkie ściska jeden pierścień. Kość palca środkowego zostaje pusta w pliku, bo gra liczy z niej chwyt.",
  "Układ szczypiec: dwie równoległe szczęki 60 × 26 × 18 mm, sztywne, na nasadach palca wskazującego i serdecznego, a naprzeciw jedna szczęka stała na kości dłoni, zagięta w stronę dłoni. Zwykłe zginanie palców zamyka prześwit z 64 mm do zera. Kciuk nie ma własnej części, bo jego kość ucieka w bok. Pierścień głowicy Ø 60 mm jest zamkniętą obudową i nic nie udaje. Kość palca środkowego zostaje pusta w pliku, bo gra liczy z niej chwyt."),
 ("nadgarstek 60°, szczęki 80°","nadgarstek 60°, szczęki 69° i 77° przy pełnej pięści gry (`P/katalog/poprawki/szczeki.txt`)"),
 ("trzy szczęki po 26 mm z prześwitem 30 mm","rozwarte szczypce: para szczęk szerokości ok. 58 mm i szczęka stała, między nimi 35–64 mm"),
 ("dlugosc_szczek_mm=[[70,82,64],[78,78,78],[78,78,78],[72,72,72]], szerokosc_szczeki_mm=[26,26,28,20]","dlugosc_szczek_mm=[[60,34],[60,60],[60,60],[60,60]], szerokosc_szczeki_mm=[26,26,26,20]"),
 ("szczęki różnej długości, jedna z klucza','trzy równe szczęki','szersze, z żółtą kreską udźwigu'","jedna szczęka ruchoma krótsza o 26 mm, stała z klucza','równe szczęki, gładka głowica','osłona 30 mm na głowicy i żółta kreska udźwigu'")])
wk(C,'reka-robocza',[
 ("'J_Bip_*_{Thumb,Index,Ring}1-2'","'J_Bip_*_{Index,Ring}1 (szczęki ruchome)'"),
 ("Na końcu chwytak trójpalczasty, przy głowicy dwa krótkie siłowniki, które ściskają szczęki.","Na końcu szczypce z karty `chwytak-trojpalczasty`. Napęd szczęk siedzi w zamkniętej obudowie przy głowicy, bez udawanego ruchu."),
 ("oslona_silownika=[0,1,1,1], ",""),
 ("przerobiona pneumatyka, spawy, siłownik na wierzchu','gładki szary walec z pomarańczowym pierścieniem','graniasty, napis udźwigu 60 mm'","przerobiona pneumatyka, spawy, skrzynka napędu 30 mm na wierzchu','gładki szary walec z pomarańczowym pierścieniem','graniasty, odbojnik 30 mm przy głowicy, napis udźwigu 60 mm'")])
wk(C,'noga-podporowa',[
 ("Dwa pionowe amortyzatory Ø 38 mm po bokach rury, od płyty pod lejem do stopy, więc nie przechodzą przez staw.","Rura nośna i dwie sztywne kolumny Ø 38 mm po bokach, od płyty pod lejem do stopy, ze śrubami regulacji wysokości. Nic się w nich nie rusza, bo stopa w grze jest sztywna z podudziem."),
 ("amortyzatory=['dwa-rozne','dwa-rowne','dwa-rowne','schowane']","kolumny=['dwie-rozne','dwie-rowne','dwie-rowne','schowane']"),("szerokosc_stopy_mm=[150,150,150,116]","szerokosc_stopy_mm=[150,150,180,116]"),
 ("stopa z żebrowanej blachy, dwa różne amortyzatory','komplet','żółte łapy i napis udźwigu','węższa, amortyzatory w obrysie łydki","stopa z żebrowanej blachy, dwie różne kolumny, jedna z przedłużką 40 mm','równy komplet, szare łapy','łapy żółte i dłuższe na zewnątrz, stopa 180 mm, napis udźwigu','węższa, kolumny w obrysie łydki")])
wk(C,'noga-plytowa',[
 ("w nim rdzeń i płaski amortyzator osadzony obiema końcami w podudziu","w nim sztywny rdzeń i wiązka trzech przewodów w uchwytach"),
 ("przesuniecie_plyty_mm=[20,0,0,0]","przesuniecie_plyty_mm=[30,0,0,0]"),("przykręcona 20 mm za wysoko","przykręcona 30 mm za wysoko"),
 ("'równa szara płyta z pomarańczową klamrą','zlana ze stopą, numer 60 mm'","'równa szara płyta, pomarańczowa klamra i przerwa 30 mm nad stopą','zlana ze stopą bez przerwy, numer 60 mm'")])
wk(C,'noga-kolek',[
 ("rura Ø 34 mm z krótką sprężyną w środku i gumowa stopka","rura Ø 34 mm bez części ruchomych i gumowa stopka"),("stopka_mm=[70,70,90,64]","stopka_mm=[70,70,110,64]"),
 ("rura rusztowania i korek","rura rusztowania z trójnikiem, który wystaje 40 mm, i korek"),("z małą płytą stopy 90 mm i numerem","z płytą stopy 110 mm i numerem")])
wk(C,'noga-ploza',[
 ("cofa się o 90 mm i wraca pod śródstopie, łuk 380 mm. Podłogi dotyka 50 mm gumy pod śródstopiem.","cofa się o 90 mm i wraca pod stopę, łuk 380 mm. Podłogi dotyka 90 mm łukowej gumy, której środek leży 60 mm przed osią kostki, a nie 120 mm jak w projekcie; przy pochyleniu 20° to 2 cm zamiast 4 cm różnicy wysokości."),
 ("szerokosc_mm=[60,60,76,56]","szerokosc_mm=[60,60,88,56]"),("szersza 76 mm, z otworem","szersza 88 mm, z otworem"),("resor piórowy z auta, dwie blachy na śrubach","resor piórowy z auta: druga, krótsza blacha 160 mm na śrubach")])
wk(C,'kolano-krazkowe',[("jeden kołnierz z innego kompletu, tarcza jak z drzwi','ciemny bęben, miedziany środek','ogranicznik i podziałka kąta'","bez osłony rzepki, jeden kołnierz z innego kompletu','osłona rzepki 70 mm, miedziany środek bębna','szyna ogranicznika 60 mm w dół piszczeli i podziałka kąta'")])
wk(C,'noga-schowkowa',[("bez klapki, w środku butelka i klucz","bez klapki, butelka wystaje 40 mm"),("plomba i numer","skrzynka dłuższa, 240 mm, plomba i numer")])
wk(C,'orteza-nogi',[("listwa z półki sklepowej, opaski z pasów bagażowych","listwa z półki sklepowej, kończy się w połowie łydki, opaski z pasów bagażowych"),("szersza, z białym pasem i numerem","szeroki pas biodrowy 64 mm, biały pas i numer")])
wk(C,'palce-mechaniczne',[("czarne tulejki bez przerw, numer na opasce","czarne tulejki bez przerw, szeroka opaska kłykci 26 mm z numerem")])
wk(C,'dlon-zebrowa',[("jeden promień z gwintowanego pręta i nakrętek","jeden promień z gwintowanego pręta, koniec wystaje 14 mm za nadgarstek")])
wk(C,'karwasz-plytowy',[("dwa kawałki blachy, jeden z tablicy rejestracyjnej","dwa kawałki blachy z przerwą 30 mm, jeden z tablicy rejestracyjnej"),("kanciasta, z numerem agencji","kanciasta i dłuższa, 200 mm, z numerem agencji"),("płytka w kolorze skóry, zdradza ją złota linia obrysu","skóra z wzorem trawy wyciętym jak tatuaż bez tuszu, zapięcie jak od zegarka")])
wk(C,'przedramie-listwowe',[("listwy z drzwi auta, dwa kolory","listwy z drzwi auta, dwa kolory, łata 40 mm w połowie"),("jedna szeroka płyta z otworem i numerem","jedna płyta 70 mm z otworem i numerem")])
wk(C,'przedramie-bebnowe',[("dwa gniazda puste, jedno zaklejone taśmą, narzędzia z różnych kompletów","dwa gniazda puste, jedno zaklejone, za długi wkrętak wystaje 34 mm"),("zamknięty kaptur z numerem","zamknięty kaptur 84 mm z numerem")])
wk(C,'reka-ciegnowa',[("skórzany lej i sznur, dłoń z wypchanej rękawicy","krótki skórzany lej i sznur, dłoń z wypchanej rękawicy"),("ręka zapasowa z punktu pomocy, jednolita, numer wypożyczenia","ręka zapasowa z punktu pomocy, długi lej 150 mm, numer wypożyczenia")])
wk(C,'gniazdo-barku',[("trzy przewody 60–120 mm","trzy przewody 30–120 mm"),("zaślepka z kodem, ręka czeka na wymianę","zaślepka z kodem i krótki wtyk 30 mm, ręka czeka na wymianę")])
wk(C,'stopa-plytowa',[("stalowy nosek i numer","stalowy nosek 30 mm przed palcami i numer")])
# --- trójkąty rąk po cięciach z rozdziału 6
wk(C,'reka-plytowa',[("traj=[3760,3360,2620,2020], pewnosc='rozpis; próba miała 5366/4776/3736/2475'","traj=[2770,2460,1920,2020], pewnosc='rozpis po cięciach z rozdziału 6 (przed nimi 3760/3360/2620); próba miała 5366/4776/3736/2475'"),
 ("traj=[2690,2400,1870,1440]","traj=[2070,1780,1350,1440]"),("rodzaj='proteza cała',traj=[3760,3360,2620,2020]","rodzaj='proteza cała',traj=[2770,2460,1920,2020]")])
wk(C,'reka-zebrowa',[("wym=(330,56), traj=[2500,2230,1740,1340], pewnosc='rozpis'","wym=(330,56), traj=[2240,1970,1500,1180], pewnosc='rozpis po cięciach z rozdziału 6'"),
 ("rodzaj='proteza cała',traj=[2500,2230,1740,1340]","rodzaj='proteza cała',traj=[2240,1970,1500,1180]"),("traj=[3250,2900,2260,1740]","traj=[2790,2440,1830,1440]")])
wk(C,'reka-harmonijkowa',[("Pierścienie co 27 mm","Pierścienie co 32 mm"),("wym=(560,72), traj=[3810,3400,2650,2040], pewnosc='rozpis'","wym=(560,72), traj=[2760,2350,1810,1480], pewnosc='rozpis po cięciach z rozdziału 6'"),
 ("traj=[3020,2700,2110,1620]","traj=[2260,1940,1480,1190]"),("rodzaj='proteza cała',traj=[3810,3400,2650,2040]","rodzaj='proteza cała',traj=[2760,2350,1810,1480]")])
# --- głowa, tułów
wk(L,'oko-oprawa',[("strona='L albo P; para tylko poziom 2'","strona='L albo P, nigdy para', warianty=['zwykły tubus','tubus z drona, w grubej oprawie; tylko Genzō, poziom 2 (ADR-0132)']"),
 ("wystaje_mm=[22,18,10,4]","wystaje_mm=[28,18,10,4]"),("tubus z drona, trzy różne śruby i przewód do skroni","tubus ze starego aparatu, wystaje 28 mm, trzy różne śruby i przewód do skroni"),
 ("powod='wypadek, dług; Genzō ma tubus z drona (ADR-0132)'","powod='wypadek, dług; Genzō: widzenie w nocy na rzece'")])
wk(L,'plyta-oczodolu',[("płyta z obudowy sprzętu, nity, soczewki od dwóch producentów','gładka łuska z jedną szczeliną','ścięte krawędzie, numer 12 mm','rzeźba odtwarza drugą połowę twarzy, zdradza ją złota linia obrysu'",
 "za szeroka płyta z obudowy sprzętu (104 mm), nity, soczewki od dwóch producentów','gładka łuska z jedną szczeliną','ścięte krawędzie, zachodzi na czoło (wysokość 88 mm), numer 12 mm','relief drugiej połowy twarzy, w zewnętrznym kąciku oka kamea 12 mm'")])
wk(L,'panel-skroni',[("jednej płytki brakuje, pod nią taśma styków','dwie równe płytki','jedna kanciasta z numerem','szew 3 mm po obrysie i trzy złote punkty; to jest złota linia skroni z przepisów'",
 "jednej płytki brakuje (dziura 44 mm), pod nią taśma styków','dwie równe płytki','jedna kanciasta ze skrzydełkiem 28 mm za płatkiem ucha, numer','relief kości skroniowej w kolorze skóry i mikrozawias z perłą 6 mm'"),("szew_mm=[0,2,0,3], punkty_zlote=[0,0,0,3]","szew_mm=[0,2,0,1], zawias_z_perla=[0,0,0,1]")])
wk(L,'pokrywa-ciemienia',[("płyta trochę za mała, cztery klamry, szrama przez włosy','owal z zawiasem i dwiema śrubami','sześciokąt z numerem 20 mm','włosy odrastają, widać tylko złotą linię w kształcie płyty'",
 "płyta za mała (84 mm), cztery klamry, szrama przez włosy','owal 112 mm z zawiasem i dwiema śrubami','sześciokąt schodzący niżej, 106 mm, z numerem 20 mm','płytka z wzorem włosów wyciętym w żłobkach, na zamku jedna złota spinka'"),("'szesciokat','linia'","'szesciokat','wzor-wlosow'")])
wk(L,'grzebien-chlodzacy',[("zebra=[5,5,5,3]","zebra=[4,5,5,3]"),("żebra z chłodnicy procesora, jedno wygięte, drut","cztery żebra z chłodnicy procesora, jedno wygięte, drut"),("niski ciąg pod osłoną z numerem","dłuższy niski ciąg pod osłoną 156 mm z numerem")])
wk(L,'plyta-barku',[("kanciasta, biały pas i numer 34 mm','skóra ze złotą linią obrysu'","kanciasta, schodzi 160 mm po ramieniu, biały pas i numer 34 mm','relief mięśnia w kolorze skóry, w bruździe perłowa inkrustacja 60 mm'")])
wk(L,'ucho-modul',[("obudowa po radiu na obejmie przez potylicę","obudowa po radiu na obejmie 30 mm przez potylicę"),("z numerem i zaczepem na kask","z numerem i zaczepem 30 mm na kask")])
wk(L,'szyna-skroniowa',[("szyna krzywo przykręcona, lupa zegarmistrza na drucie","szyna krzywo przykręcona, lupa zegarmistrza na drucie 120 mm"),("osłona i kod, zacisk na kask","krótkie ramię 60 mm w osłonie, kod, zacisk na kask")])
wk(L,'pole-gniazd',[("jedno prostokątne złącze pod klapką","jedno prostokątne złącze 30 mm pod klapką")])
wk(L,'zuchwa',[("prosta, numer na podbródku","prosta, ramię sięga 30 mm wyżej ku uchu, numer na podbródku")])
wk(L,'krtan-glosnia',[("głośnik z domofonu na opasce","głośnik z domofonu, za szeroki (60 mm), na opasce")])
wk(L,'wtyk-glowny',[("kwadratowe, zamykane, z numerem","kwadratowe pod klapką 52 mm, z numerem")])
wk(L,'obrecz-szyi',[("dwie połówki z różnych obręczy na zawleczce","dwie połówki z różnych obręczy, zawleczka wystaje 30 mm"),("zamknięta, biały pas i numer","zamknięta, kołnierz 30 mm na obojczyki, biały pas i numer")])
wk(L,'klapa-mostka',[("kod do odczytu przez ratownika","szersza o 12 mm, kod do odczytu przez ratownika")])
wk(L,'filtr-krwi',[("płaska z datą wymiany","płaska i dłuższa, 90 mm, z datą wymiany")])
wk(L,'kregoslup',[("segmenty z dwóch zestawów w różnych rozmiarach","segmenty z dwóch zestawów, najszerszy ma 90 mm"),("zakryta listwa, numer między łopatkami","zakryta listwa, między łopatkami tablica 90 mm z numerem")])
wk(L,'listwa-ledzwiowa',[("ciemny stelaż z białym pasem","wysoki ciemny stelaż 110 mm z białym pasem")])
wk(L,'chlodnica-lopatkowa',[("dwa różne wentylatory, jeden w siatce","dwa różne wentylatory, mniejszy 84 mm, w siatce"),("ukryte pod klapą z numerem","ukryte pod jedną klapą 150 mm z numerem")])
wk(L,'ucho-asekuracyjne',[("karabinek przyspawany do obcej płytki","karabinek 80 mm przyspawany do obcej płytki"),("numer i czerwono-biała taśma","dłuższa płytka 84 mm, numer i czerwono-biała taśma")])
wk(L,'uchwyt-narzedzi',[("ścisk stolarski i lutownica","ścisk stolarski, lutownica wystaje 90 mm")])
wk(L,'pokrowiec',[("+6–12 mm nad element","+6–12 mm nad element, na poziomie 1 do 46 mm"),("reklamówka i taśma albo resztki włóczki","za duża reklamówka z taśmą albo resztki włóczki"),("pasek odblaskowy i numer;","daszek 30 mm, pasek odblaskowy i numer;")])
wk(L,'kostka-danych',[("z numerem i smyczką do kołnierza","z numerem i smyczką 90 mm do kołnierza")])
wk(L,'malzowina',[("drut i siatka, otwory na wylot","drut i siatka, otwory na wylot, końce wystają 10 mm")])
# zawody zamożnej strony
wk(L,'malzowina',[("zawody=['kucharz','student','scena','gosc-z-wieniawy']","zawody=['kucharz','student','scena','gosc-z-wieniawy','urzednik','pracownik-kagami']")])
wk(L,'wtyk-glowny',[("zawody=['technik-sieci','technik-tessen','kierowca']","zawody=['technik-sieci','technik-tessen','kierowca','pracownik-kagami','urzednik']")])
wk(L,'kregoslup',[("zawody=['kierowca','doker','weteran']","zawody=['kierowca','doker','weteran','gosc-z-wieniawy']")])
# --- partie: nazwy zamiast liczb
part={'noga-ploza':'1','pokrywa-ciemienia':'1','stelaz-plecowy':'1','noga-kolek':'1b','grzebien-chlodzacy':'1b','przedramie-bebnowe':'1b','ucho-modul':'2','panel-skroni':'2','wtyk-glowny':'2','kregoslup':'2b','plyta-barku':'2b','antena':'2b',
 'dlon-plytowa':'3','palce-mechaniczne':'3','karwasz-plytowy':'3','dlon-zebrowa':'3b','chwytak-trojpalczasty':'3b','hak-dwudzielny':'3b','oko-soczewka':'5','oko-oprawa':'5','plyta-oczodolu':'5','ucho-cewka':'5b','malzowina':'5b','krtan-glosnia':'5b','porty-karku':'5b',
 'szyna-skroniowa':'6','pole-gniazd':'6','kostka-danych':'6','obrecz-szyi':'6b','lata-skory':'6b','przedramie-listwowe':'7b','reka-robocza':'7b','reka-ciegnowa':'7b','klapa-mostka':'11','filtr-krwi':'11','chlodnica-lopatkowa':'11','listwa-ledzwiowa':'11b','ucho-asekuracyjne':'11b','uchwyt-narzedzi':'11b','pokrowiec':'11b'}
for f in (C,L):
    s=open(D+f).read()
    s=re.sub(r"partia=(\d+)",r"partia='\1'",s); open(D+f,'w').write(s)
    for i,p in part.items():
        if f"('{i}'," not in s: continue
        a,b=karta(s,i); k=s[a:b]; j=k.rindex("partia='"); k=k[:j]+re.sub(r"^partia='\d+'",f"partia='{p}'",k[j:]); s=s[:a]+k+s[b:]
    open(D+f,'w').write(s)
# --- nowe karty
s=open(D+L).read()
nos='''E('nos-filtr','Filtr nosowy','Nasal filter','glowa', rodzina='port', nosnik='bryla', miejsce='nozdrza i skrzydełka nosa', gniazdo='nos', kosci=[H], strona='środek',
  opis='Mostek 34 mm na skrzydełkach nosa i dwa wkłady w nozdrzach. Do górnej wargi zostaje co najmniej 8 mm, więc mowa go nie rusza. Zwykła rzecz w mieście ze smogiem, dlatego jest na liście także u zamożnych.',
  staw='brak', warianty=['wkłady w nozdrzach','kaseta 46 × 40 mm w kształcie nosa, dla osoby po urazie'], wym=(46,34), traj=[180,150,140,60], pewnosc='szacunek', usuwa=0, z10='nie', drobiazg=True,
  par=dict(wystaje_mm=[20,10,10,2], wskaznik_zuzycia=[0,1,1,0]),
  cechy=['wkład z maski przemysłowej, wystaje 20 mm, trzyma go plaster','szary mostek z wymiennym wkładem i marką','dwa boczne wyloty 12 mm, numer i data wymiany','schowany w nozdrzach, widać złoty mostek 3 mm jak kolczyk'],
  wyk=['zuchwa'], ubr=dict(zakrywa=['maska','szal-golf']),
  zawody=['pracownik-kagami','urzednik','emeryt','turysta','kurier','doker','kierowca','gosc-z-wieniawy'], partia='5', zr=['dodane po krytyce'], powod='smog: „Kagami sprzedaje filtry” (ink/metro.ink:129), „filtry do płuc” (ink/sellers.ink:48)')

# ---------- SZYJA ----------'''
czu='''E('czujnik-ramienia','Czujnik i pompa leku','Arm sensor and pump','tulow', rodzina='oprawa', nosnik='bryla', miejsce='zewnętrzna strona ramienia i pas', gniazdo='ramie', kosci=['J_Bip_*_UpperArm (czujnik)',B+' (pompa)'], strona='L albo P',
  opis='Okrągły czujnik Ø 40 mm na ramieniu i płaska pompa 70 × 46 mm na pasie. Łączą się radiem, więc żaden przewód nie przechodzi przez staw.',
  staw='brak', wym=(70,46), traj=[240,200,190,90], pewnosc='szacunek', usuwa=0, z10='slabo', co10='jasny krążek na gołym ramieniu i kostka przy pasie',
  par=dict(wystaje_mm=[12,8,8,3], opaska_kliniki=[0,0,1,0]),
  cechy=['czujnik pod plastrem 64 mm, pompa w etui po telefonie','czujnik i pompa jednej marki','opaska kliniki 30 mm z numerem, czujnik pod nią','krążek w kolorze skóry ze złotą obwódką, pompa jako klamra paska'],
  wyk=['reka-plytowa','reka-powlokowa','reka-harmonijkowa','gniazdo-barku','reka-ciegnowa'], ubr=dict(zakrywa=['dlugi-rekaw']), rekaw='krótki',
  zawody=['urzednik','pracownik-kagami','emeryt','kucharz','student','pielegniarka','kierowca','turysta'], partia='6b', zr=['dodane po krytyce'], powod='cukrzyca, stałe leki, opieka po zabiegu')

# ---------- SKÓRA ----------'''
assert s.count('# ---------- SZYJA ----------')==1 and s.count('# ---------- SKÓRA ----------')==1
s=s.replace('# ---------- SZYJA ----------',nos).replace('# ---------- SKÓRA ----------',czu).rstrip()+'''

E('laska-kula','Laska i kula','Cane and crutch','noszone', rodzina='ciegno', nosnik='bryla', miejsce='w dłoni, do ziemi', gniazdo='nadgarstek', kosci=['J_Bip_*_Hand'], strona='L albo P',
  opis='Przedmiot noszony, a nie wszczep: drążek Ø 26 mm, wysokość 860 mm, uchwyt w dłoni, guma na końcu. Potrzebuje własnej pozy, w której koniec stoi na ziemi i idzie w rytmie kroku. Chód jest wolniejszy, bez przerysowanego utykania.',
  staw='brak', warianty=['laska','kula łokciowa'], wym=(860,26), traj=[220,200,240,160], pewnosc='szacunek', usuwa=0, z10='slabo', co10='ukośna kreska od dłoni do ziemi', wymaga_silnika=True,
  par=dict(trzon=['rura','aluminium','aluminium','ciemne-drewno'], uchwyt=['tasma','tworzywo','tworzywo','zlota-glowica']),
  cechy=['rura z uchwytem z taśmy, bez obejmy','aluminiowa kula z obejmą 90 mm','wypożyczona, cztery nóżki 120 mm, numer kliniki','laska z ciemnego drewna ze złotą głowicą'],
  wyk=['dlon-plytowa','dlon-zebrowa','chwytak-trojpalczasty','hak-dwudzielny','gniazdo-barku','reka-robocza','reka-ciegnowa'], ubr=dict(),
  czynn=['ta ręka nie trzyma nic innego','poza chodu i stania do zrobienia w grze, bez niej karta nie wchodzi do tłumu'], zawody=['emeryt','weteran','gosc-z-wieniawy','bezrobotny','turysta'], partia='13b', zr=['dodane po krytyce'], powod='wiek, uraz, rehabilitacja')
'''
s=s.replace("ubr=dict(),\n  czynn","ubr=dict(zakrywa=[]),\n  czynn")
open(D+L,'w').write(s)

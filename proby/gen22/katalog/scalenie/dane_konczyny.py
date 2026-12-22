# Dane kart: kończyny. K(...) zbiera kartę; listy czteroelementowe to poziomy 1..4.
KARTY = []
def K(id, pl, en, **k):
    k.update(id=id, pl=pl, en=en); KARTY.append(k)

# ---------- RĘKA ----------
K('palce-mechaniczne','Palce mechaniczne','Mechanical fingers', rodzaj='element', rodzina='zebro', nosnik='bryla',
  miejsce='jeden do trzech palców', gniazdo='nadgarstek', kosci=['J_Bip_*_{Thumb,Index,Middle,Ring,Little}1-3'], strona='L albo P',
  opis='Trzy człony o boku 11 mm na sworzniach w osiach kości palca, na opasce kłykci 14 mm. Cięgno po grzbiecie chowa się pod listwą. Dłoń zostaje zdrowa.',
  staw='sworzeń w osi kości palca, 86°', warianty=['dwa skrajne palce','kciuk, wskazujący i środkowy','sonda: długi wskazujący z końcówką 9 mm, ostatni staw sztywny'],
  wym=(80,24), traj=[420,380,290,230], pewnosc='rozpis', usuwa=432, drobiazg=True, z10='nie',
  par=dict(liczba_z_innego_zestawu=[1,0,0,0], skrocenie_mm=[12,0,0,0], przerwa_miedzy_czlonami_mm=[3,2,0,0], pierscienie_ze_zlota=[0,0,0,2]),
  cechy=['jeden palec krótszy i owinięty taśmą, drugi z innego zestawu','równe szare człony, miedziane opuszki','czarne tulejki bez przerw, szeroka opaska kłykci 26 mm z numerem','skóra i dwa złote pierścienie, perłowe opuszki'],
  wyk=['dlon-plytowa','dlon-zebrowa','chwytak-trojpalczasty','hak-dwudzielny'], ubr=dict(wyklucza=['rekawiczka']), rekaw='dowolny',
  czynn=['sonda w prawej ręce: bez broni krótkiej'], zawody=['technik-tessen','technik-sieci','sprzedawca','pielegniarka','scena','student'], partia='3', zr=['palce-szyny','palec-sonda'],
  powod='prasa, szkło, roleta straganu; pomiary w pracy')

K('dlon-plytowa','Dłoń płytowa','Plated hand', rodzaj='proteza częściowa', rodzina='blok', nosnik='bryla',
  miejsce='dłoń', gniazdo='nadgarstek', kosci=['J_Bip_*_Hand','J_Bip_*_{palce}1-3','J_Bip_*_LowerArm (kołnierz)'], strona='L albo P',
  opis='Cięcie 25 mm nad nadgarstkiem. Bęben nadgarstka Ø 44 mm, dłoń z dwóch płyt, pięć pełnych palców. Wnętrze dłoni zostaje w odległości zdrowej, bo punkt chwytu w grze jest stały (loadout.ts:36).',
  staw='bęben nadgarstka 80°, palce 86°', warianty=['zwykła','kuchenna: gładka, bez szczelin, ceramiczne wnętrze'],
  wym=(180,85), traj=[2280,2040,1590,1220], pewnosc='częściowo z próby', usuwa=1078, z10='slabo', co10='ciemniejsza dłoń z jasną płytą 60 × 70 mm',
  par=dict(oslona_grzbietu=['brak','jedna-plyta','zlana-z-klykciami','z-ciala'], ciegna_na_wierzchu=[3,0,0,0], pole_numeru_mm=[0,0,30,0]),
  cechy=['bez osłony grzbietu, widać trzy cięgna, jedna płyta z innej ręki','jedna szara płyta grzbietu i marka','płyta zlana z kłykciami, numer 30 mm','skóra bez linii papilarnych i złota opaska, porcelana u nielicznych'],
  wyk=['palce-mechaniczne','dlon-zebrowa','chwytak-trojpalczasty','hak-dwudzielny'], ubr=dict(wyklucza=['rekawiczka']), rekaw='do nadgarstka',
  zawody=['kucharz','mechanik','ochroniarz','ratownik'], partia='3', zr=['dlon-plytowa'], powod='oparzenie, maszyna')

K('dlon-zebrowa','Dłoń żebrowa','Ribbed hand', rodzaj='proteza częściowa', rodzina='zebro', nosnik='bryla',
  miejsce='dłoń', gniazdo='nadgarstek', kosci=['J_Bip_*_Hand','J_Bip_*_{palce}1-3','J_Bip_*_LowerArm (kołnierz)'], strona='L albo P',
  opis='Pięć promieni śródręcza Ø 8 mm zbiega się w kuli nadgarstka Ø 30 mm, palce bez osłon. Podkładka 40 × 30 mm w środku dłoni daje oparcie dla trzymanych rzeczy. W wersjach dalekich prześwity zamyka ciemna płytka.',
  staw='kula nadgarstka 80°, palce 86°', wym=(180,70), traj=[1420,1270,990,760], pewnosc='rozpis', usuwa=1078, z10='nie', co10='chuda ciemna dłoń, węższa o 15 mm; prześwity giną',
  par=dict(obce_promienie=[1,0,0,0], poprzeczka=[0,0,1,0], podkladka=['guma','guma','guma-z-numerem','skora']),
  cechy=['jeden promień z gwintowanego pręta, koniec wystaje 14 mm za nadgarstek','komplet równych promieni','promienie spięte poprzeczką z numerem','grzbiet w kolorze skóry, promienie widać tylko od spodu, złota opaska'],
  wyk=['palce-mechaniczne','dlon-plytowa','chwytak-trojpalczasty','hak-dwudzielny'], ubr=dict(wyklucza=['rekawiczka']), rekaw='do nadgarstka',
  czynn=['broń krótka i telefon do próby w grze'], zawody=['student','mechanik','sprzedawca'], partia='3b', zr=['dlon-zebrowa'], powod='własna budowa, praca zaliczeniowa')

K('chwytak-trojpalczasty','Chwytak trójpalczasty','Three-jaw gripper', rodzaj='proteza częściowa', rodzina='imadlo', nosnik='bryla',
  miejsce='dłoń', gniazdo='nadgarstek', kosci=['J_Bip_*_Hand (głowica i szczęka stała)','J_Bip_*_{Index,Ring}1 (szczęki ruchome)'], strona='L albo P',
  opis='Układ szczypiec: dwie równoległe szczęki 60 × 26 × 18 mm, sztywne, na nasadach palca wskazującego i serdecznego, a naprzeciw jedna szczęka stała na kości dłoni, zagięta w stronę dłoni. Zwykłe zginanie palców zamyka prześwit z 64 mm do zera. Kciuk nie ma własnej części, bo jego kość ucieka w bok. Pierścień głowicy Ø 60 mm jest zamkniętą obudową i nic nie udaje. Kość palca środkowego zostaje pusta w pliku, bo gra liczy z niej chwyt.',
  staw='nadgarstek 60°, szczęki 69° i 77° przy pełnej pięści gry (`P/katalog/poprawki/szczeki.txt`)', wym=(150,95), traj=[850,760,590,460], pewnosc='rozpis', usuwa=1078, z10='tak', co10='rozwarte szczypce: para szczęk szerokości ok. 58 mm i szczęka stała, między nimi 35–64 mm',
  par=dict(dlugosc_szczek_mm=[[60,34],[60,60],[60,60],[60,60]], szerokosc_szczeki_mm=[26,26,26,20], kreska_udzwigu=[0,0,1,0]),
  cechy=['jedna szczęka ruchoma krótsza o 26 mm, stała z klucza','równe szczęki, gładka głowica','osłona 30 mm na głowicy i żółta kreska udźwigu','smukłe szczęki z polerowanej stali, mankiet w kolorze skóry ze złotą opaską'],
  wyk=['palce-mechaniczne','dlon-plytowa','dlon-zebrowa','hak-dwudzielny'], ubr=dict(wyklucza=['rekawiczka']), rekaw='do nadgarstka',
  czynn=['papieros: druga ręka','telefon i broń krótka do próby w grze'], zawody=['doker','mechanik','kucharz'], partia='3b', zr=['chwytak-trojpalczasty'], powod='dźwiganie, prosty chwyt zamiast palców')

K('hak-dwudzielny','Hak dwudzielny','Split hook', rodzaj='proteza częściowa', rodzina='ciegno', nosnik='bryla',
  miejsce='dłoń', gniazdo='nadgarstek', kosci=['J_Bip_L_Hand','J_Bip_L_Index1 (ramię ruchome)','J_Bip_L_LowerArm (kołnierz)'], strona='L',
  opis='Dwa zagięte pręty Ø 9 mm, jeden stały, drugi na sworzniu. Zaciska guma, otwiera linka prowadzona do opaski na ramieniu. Bez prądu.',
  staw='jedno ramię, 0–40 mm rozwarcia', wym=(95,50), traj=[570,510,400,310], pewnosc='rozpis', usuwa=1078, z10='slabo', co10='brak dłoni, wąski rozwidlony koniec 95 mm',
  par=dict(gumki=[1,2,2,2], oslona_sworznia=[0,1,1,1], uchwyt=['brak','brak','klips-na-tasme','drewno']),
  cechy=['guma z dętki, pręty w dwóch kolorach','dwie równe gumki i osłona sworznia','klips na taśmę i numer wypożyczenia','ciemny brąz i drewno, mankiet w kolorze skóry ze złotą opaską'],
  wyk=['palce-mechaniczne','dlon-plytowa','dlon-zebrowa','chwytak-trojpalczasty'], ubr=dict(wyklucza=['rekawiczka']), rekaw='dowolny',
  czynn=['parasol tak, miska nie (eat)','bez broni'], zawody=['emeryt','sprzedawca','bezrobotny'], partia='3b', zr=['hak-dwudzielny'], powod='nie chce elektroniki, prosty w naprawie')

K('karwasz-plytowy','Karwasz płytowy','Plated bracer', rodzaj='element', rodzina='blok', nosnik='plytka',
  miejsce='przedramię, zewnętrzna strona', gniazdo='srodek-przedramienia', kosci=['J_Bip_*_LowerArm'], strona='L, P albo para',
  opis='Płyta 170 × 62 mm na zewnętrznej stronie zdrowego przedramienia, wszczepiona na dwóch kołkach, dłoń i łokieć zdrowe. Nie sięga strony zgięcia ani strony ciała.',
  staw='brak', wym=(170,62), traj=[340,300,250,140], pewnosc='szacunek', usuwa=60, z10='tak', co10='jasna krawędź płyty na skrzyżowanych rękach',
  par=dict(plyty=[2,1,1,1], wystaje_mm=[14,10,8,3], styk=['klamry','sruby','uszczelka','opaska'], pole_numeru_mm=[0,0,34,0]),
  cechy=['dwa kawałki blachy z przerwą 30 mm, jeden z tablicy rejestracyjnej','jedna szara płyta na czterech śrubach','kanciasta i dłuższa, 200 mm, z numerem agencji','skóra z wzorem trawy wyciętym jak tatuaż bez tuszu, zapięcie jak od zegarka'],
  wyk=['przedramie-bebnowe','przedramie-listwowe'], ubr=dict(zakrywa=['dlugi-rekaw'], wyklucza=[]), rekaw='do łokcia',
  zawody=['ochroniarz','ratownik','technik-tessen'], partia='3', zr=['przedramie-plyty/pancerna (mieszkańcy)','karwasz (technika)'], powod='noże, ostre krawędzie, wymóg agencji')

K('przedramie-listwowe','Przedramię listwowe','Twin-blade forearm', rodzaj='proteza częściowa', rodzina='resor', nosnik='bryla',
  miejsce='przedramię i dłoń', gniazdo='srodek-przedramienia', kosci=['J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_*_{palce}1-3'], strona='L albo P',
  opis='Dwie listwy 22 × 6 mm z prześwitem 26 mm na długości 110 mm, na końcu lekka dłoń z gołymi palcami. Zdrowy łokieć, po stronie zgięcia nie ma objętości, więc mieści się także telefon przy uchu.',
  staw='łożysko nadgarstka 80°', wym=(120,58), traj=[1600,1430,1120,860], pewnosc='rozpis', usuwa=1230, z10='slabo', co10='podłużny prześwit 26 × 110 mm, tylko z boku',
  par=dict(listwy=['dwie-rozne','dwie-rowne','jedna-szeroka-z-otworem','dwie-kompozytowe'], przeswit_mm=[26,26,26,26]),
  cechy=['listwy z drzwi auta, dwa kolory, łata 40 mm w połowie','dwie równe szare listwy','jedna płyta 70 mm z otworem i numerem','ciemny kompozyt, dłoń i mankiet w kolorze skóry ze złotą opaską'],
  wyk=['karwasz-plytowy','przedramie-bebnowe'], ubr=dict(wyklucza=['rekawiczka','dlugi-rekaw']), rekaw='do łokcia',
  zawody=['kurier','dostawca','student'], partia='7b', zr=['przedramie-listwowe'], powod='lekkość, wypadek w ruchu')

K('przedramie-bebnowe','Przedramię bębnowe','Drum forearm', rodzaj='proteza częściowa', rodzina='rewolwer', nosnik='bryla',
  miejsce='przedramię i dłoń', gniazdo='srodek-przedramienia', kosci=['J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_*_{palce}1-3'], strona='L albo P',
  opis='Rdzeń Ø 32 mm i bęben narzędzi Ø 96 × 55 mm, 170–225 mm od łokcia, przesunięty 20 mm na zewnątrz, więc od strony ciała ma tylko 28 mm. Pięć gniazd na obwodzie: latarka, wkrętak, szczypce, miernik, puste. Bęben stoi, nie wymaga animacji.',
  staw='zdrowy łokieć, bęben nadgarstka 80°', wym=(150,96), traj=[2790,2490,1940,1490], pewnosc='rozpis, dłoń z próby', usuwa=1230, z10='tak', co10='bęben Ø 96 mm, najgrubszy punkt ręki w połowie przedramienia; widać go też z 25 m',
  par=dict(gniazda_puste=[2,1,0,0], bebny_szer_mm=[55,55,60,24], kaptur=[0,0,1,1], zaklejone=[1,0,0,0]),
  cechy=['dwa gniazda puste, jedno zaklejone, za długi wkrętak wystaje 34 mm','pełny komplet pięciu narzędzi','zamknięty kaptur 84 mm z numerem','cienki pierścień 24 mm, narzędzia schowane, reszta w kolorze skóry ze złotem'],
  wyk=['karwasz-plytowy','przedramie-listwowe'], ubr=dict(wyklucza=['rekawiczka','dlugi-rekaw']), rekaw='ucięty nad łokciem',
  czynn=['broń długa w lewej do próby'], zawody=['technik-sieci','technik-tessen','mechanik','kucharz'], partia='1b', zr=['przedramie-bebnowe'], powod='narzędzia zawsze przy sobie')

K('reka-robocza','Ręka robocza','Work arm', rodzaj='proteza cała', rodzina='imadlo', nosnik='bryla',
  miejsce='ręka od łokcia', gniazdo='nad-lokciem', kosci=['J_Bip_*_UpperArm (kołnierz)','J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_*_{Index,Ring}1 (szczęki ruchome)'], strona='L albo P',
  opis='Walec Ø 92 mm bez zwężenia przy nadgarstku, wysunięty 18 mm na zewnątrz, po stronie zgięcia spłaszczony do 27 mm. Na końcu szczypce z karty `chwytak-trojpalczasty`. Napęd szczęk siedzi w zamkniętej obudowie przy głowicy, bez udawanego ruchu. Łokieć w zamkniętym bębnie.',
  staw='bęben łokcia 125°', warianty=['chwytak','imadło i klucz zamiast jednej szczęki'], wym=(330,92), traj=[1550,1380,1080,830], pewnosc='rozpis', usuwa=1385, z10='tak', co10='walec równej grubości do samego końca, bez dłoni',
  par=dict(srednica_mm=[92,92,88,72], napis_udzwigu_mm=[0,0,60,0], szew=['spaw','gladki','graniasty','ukryty']),
  cechy=['przerobiona pneumatyka, spawy, skrzynka napędu 30 mm na wierzchu','gładki szary walec z pomarańczowym pierścieniem','graniasty, odbojnik 30 mm przy głowicy, napis udźwigu 60 mm','węższy, ciemny kompozyt, kołnierz w kolorze skóry ze złotą opaską'],
  wyk=['karwasz-plytowy','palce-mechaniczne'], ubr=dict(wyklucza=['rekawiczka','dlugi-rekaw']), rekaw='ucięty nad łokciem',
  czynn=['telefon, papieros, picie, jedzenie: druga ręka','bez broni krótkiej'], zawody=['doker','mechanik','bezrobotny'], partia='7b', zr=['reka-robocza-lokiec'], powod='zgniecenie, praca w porcie i magazynie')

K('reka-ciegnowa','Ręka cięgnowa','Cable arm', rodzaj='proteza cała', rodzina='ciegno', nosnik='bryla',
  miejsce='ręka od łokcia', gniazdo='nad-lokciem', kosci=['J_Bip_*_UpperArm (lej)','J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_C_UpperChest (taśma)'], strona='L',
  opis='Lej na ramieniu, zewnętrzne zawiasy z krążkami Ø 40 mm po obu stronach łokcia, trzon Ø 30 mm i drewniana dłoń o stałym chwycie. Taśma 22 mm nawija się na krążek i biegnie po plecach do drugiego barku. Bez prądu.',
  staw='krążek łokcia 135°, blokada ręczna', warianty=['drewniana dłoń','hak'], wym=(300,60), traj=[1460,1300,1040,780], pewnosc='rozpis', usuwa=1385, z10='slabo', co10='cienki trzon zamiast przedramienia i taśma przez ramię',
  par=dict(lej=['skora','tworzywo','tworzywo-z-numerem','skora-osoby'], linka=['sznur','tasma','tasma','tasma-tkana'], dlon=['rekawica-wypchana','drewno','drewno-lakier','drewno-laka']),
  cechy=['krótki skórzany lej i sznur, dłoń z wypchanej rękawicy','lej z tworzywa, równa taśma','ręka zapasowa z punktu pomocy, długi lej 150 mm, numer wypożyczenia','drewno i czerniony metal, lej w kolorze skóry ze złotą opaską'],
  wyk=['karwasz-plytowy','stelaz-plecowy'], ubr=dict(zakrywa=['kurtka'], wyklucza=['rekawiczka','dlugi-rekaw']), rekaw='krótki',
  czynn=['jedzenie z miską: nie','bez broni'], zawody=['emeryt','bezrobotny','weteran'], partia='7b', zr=['reka-ciegnowa-lokiec'], powod='nie chce ani grama elektroniki')

K('reka-zebrowa','Ręka żebrowa','Ribbed arm', rodzaj='proteza cała', rodzina='zebro', nosnik='bryla',
  miejsce='ręka od łokcia albo od barku', gniazdo='nad-lokciem', kosci=['J_Bip_*_UpperArm','J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_*_{palce}1-3'], strona='L albo P',
  opis='Dwie szyny Ø 14 mm w rozstawie 42 mm, trzy poprzeczki i pusty środek 28 mm, palce bez osłon. W wersji od barku zostaje odkryty bęben Ø 84 mm bez naramiennika. Lewa ręka może mieć siłownik na zwykłych wagach (do 120°), prawa ma bęben w osi łokcia.',
  staw='bęben 150° albo siłownik na wagach 120° (tylko lewa)', wym=(330,56), traj=[2240,1970,1500,1180], pewnosc='rozpis po cięciach z rozdziału 6', usuwa=1385, z10='slabo', co10='dwie szyny i pusty środek 28 mm',
  ciecia=[dict(id='lokiec',gniazdo='nad-lokciem',rodzaj='proteza cała',traj=[2240,1970,1500,1180],partia='7'), dict(id='bark',gniazdo='bark',rodzaj='proteza cała',traj=[2790,2440,1830,1440],partia='9')],
  par=dict(szyny=['jedna-z-rury','dwie','rama','dwie-polerowane'], silownik=['drzwiowy','fabryczny','brak-beben','brak-beben'], poprzeczki=[2,3,3,2]),
  cechy=['tłok od siłownika drzwi, jedna szyna z rury','komplet szyn i miedziane sworznie','obie szyny w jednej ramie z numerem','smukłe polerowane szyny, dłoń i kołnierz w kolorze skóry ze złotem'],
  wyk=['karwasz-plytowy'], ubr=dict(wyklucza=['rekawiczka','dlugi-rekaw']), rekaw='krótki; od barku bez rękawa',
  czynn=['z siłownikiem: bez telefonu i papierosa w tej ręce'], zawody=['student','mechanik','sprzedawca'], partia='7', zr=['reka-zebrowa-lokiec','reka-zebrowa-bark'], powod='zbudowana albo kupiona w częściach')

K('reka-plytowa','Ręka płytowa','Plated arm', rodzaj='proteza cała', rodzina='blok', nosnik='bryla',
  miejsce='ręka od łokcia albo od barku', gniazdo='bark', kosci=['J_Bip_*_Shoulder (kołnierz, naramiennik)','J_Bip_*_UpperArm','J_Bip_*_LowerArm','J_Bip_*_Hand','J_Bip_*_{palce}1-3'], strona='L albo P',
  opis='Ręka z próby P1: gruba skorupa na rdzeniu, od barku z naramiennikiem 150 × 120 mm. Naramiennik stoi na kości obojczyka, a uniesione ramię chowa się pod nim z przerwą 14 mm. Od strony ciała osłona nie wystaje poza obrys zdrowej ręki.',
  staw='zamknięte bębny: łokieć 125°, bark 90° (kulenie 132° tylko w raporcie)', wym=(560,95), traj=[2770,2460,1920,2020], pewnosc='rozpis po cięciach z rozdziału 6 (przed nimi 3760/3360/2620); próba miała 5366/4776/3736/2475', usuwa=1856, z10='tak', co10='naramiennik i jasne płyty; z próby 619–784 px',
  ciecia=[dict(id='lokiec',gniazdo='nad-lokciem',rodzaj='proteza cała',traj=[2070,1780,1350,1440],partia='7'), dict(id='bark',gniazdo='bark',rodzaj='proteza cała',traj=[2770,2460,1920,2020],partia='9')],
  par=dict(naramiennik=['brak','polkula','zamkniety','brak'], beben_lokcia=['odkryty','odkryty','zamkniety','ukryty'], pole_numeru_mm=[0,0,60,0], plyty_z_innej_reki=[2,0,0,0]),
  cechy=['bez naramiennika, części z trzech rąk, brak dwóch członów palca','szare płyty, pomarańczowy naramiennik, marka','zamknięty bark, biały pas z numerem 60 mm','ta sama ręka co w karcie `reka-powlokowa`, domyślnie skóra ze złotą opaską, porcelana u nielicznych'],
  wyk=['plyta-barku','karwasz-plytowy'], ubr=dict(wyklucza=['rekawiczka','dlugi-rekaw','plecak']), rekaw='krótki; od barku bez rękawa',
  czynn=['telefon do próby (150°)'], zawody=['doker','ochroniarz','ratownik','weteran'], partia='7', zr=['reka-plytowa-bark'], powod='zerwana lina, sprzęt firmy; poziom 1 dla Oyajiego')

K('reka-powlokowa','Ręka powłokowa','Skinned arm', rodzaj='proteza cała', rodzina='powloka', nosnik='z ciała',
  miejsce='ręka od łokcia albo od barku', gniazdo='bark', kosci=['jak zdrowa ręka, wagi ze zdrowej siatki'], strona='L albo P',
  opis='Powstaje z siatki zdrowej ręki z jej wagami, więc zgina się jak skóra i nie ma szczelin. To także wspólny poziom 4 dla ręki płytowej.',
  staw='zakryty, jak zdrowa ręka', wym=(560,85), traj=[2480,2480,2480,2480], pewnosc='z próby (2475)', usuwa=1856, z10='slabo', co10='obcy odcień od barku w dół; na poziomie 4 opaska 30 mm',
  ciecia=[dict(id='lokiec',gniazdo='nad-lokciem',rodzaj='proteza cała',traj=[1820,1820,1820,1820],partia='10'), dict(id='bark',gniazdo='bark',rodzaj='proteza cała',traj=[2480,2480,2480,2480],partia='10')],
  par=dict(odcien_powloki=['obcy-3-stopnie','bliski-gladki','szary-techniczny','osoby-albo-porcelana'], rozdarcie_mm=[60,0,0,0], opaska_mm=[0,18,18,30], linia_podzialu=[1,1,1,0]),
  cechy=['pożółkła powłoka w cudzym odcieniu, rozdarcie 60 mm odsłania rdzeń','jednolita i trochę za gładka, inny odcień niż ciało','szara powłoka techniczna z numerem','skóra i złota opaska 30 mm; porcelana ze złotem u nielicznych'],
  wyk=['karwasz-plytowy'], ubr=dict(zakrywa=['dlugi-rekaw']), rekaw='dowolny; kończy się na opasce',
  zawody=['gosc-z-wieniawy','urzednik','pracownik-kagami','scena','pielegniarka'], partia='10', zr=['reka-powlokowa-bark'], powod='choroba, wypadek; ktoś chce wyglądać jak dawniej')

K('reka-harmonijkowa','Ręka harmonijkowa','Bellows arm', rodzaj='proteza cała', rodzina='harmonia', nosnik='bryla',
  miejsce='przedramię z dłonią albo ręka od barku', gniazdo='bark', kosci=['J_Bip_*_UpperArm','J_Bip_*_LowerArm (pierścienie, w łokciu wagi 25/50/75%)','J_Bip_*_Hand'], strona='L albo P',
  opis='Pierścienie co 32 mm na środkowej lince, między nimi szczelne fałdy. Łokieć nie ma osi: zgięcie dzielą trzy środkowe pierścienie. Jedyna karta z wagami mieszanymi na większej długości.',
  staw='trzy pierścienie, 150° rozłożone', wym=(560,72), traj=[2760,2350,1810,1480], pewnosc='rozpis po cięciach z rozdziału 6', usuwa=1856, z10='slabo', co10='karbowany zarys równej grubości',
  ciecia=[dict(id='przedramie',gniazdo='srodek-przedramienia',rodzaj='proteza częściowa',traj=[2260,1940,1480,1190],partia='12'), dict(id='bark',gniazdo='bark',rodzaj='proteza cała',traj=[2760,2350,1810,1480],partia='12')],
  par=dict(laty=[1,0,0,0], opaski_slimakowe=[2,0,0,0], oslona=['brak','brak','polpierscienie','brak'], falda=['guma','guma','guma','tkanina']),
  cechy=['łata z dętki i dwie opaski ślimakowe','równe szare fałdy','fałdy pod dwoma pancernymi półpierścieniami','jedwabista tkanina między złotymi pierścieniami, dłoń w kolorze skóry'],
  wyk=['karwasz-plytowy','plyta-barku'], ubr=dict(wyklucza=['dlugi-rekaw','rekawiczka']), rekaw='bez rękawa; przedramię do łokcia',
  zawody=['doker','technik-sieci','ratownik'], partia='12', zr=['przedramie-harmonijkowe','reka-harmonijkowa-bark'], powod='praca w wodzie i kanałach, szczelność')

K('gniazdo-barku','Gniazdo barku bez ręki','Open shoulder socket', rodzaj='proteza częściowa', rodzina='ciegno', nosnik='bryla',
  miejsce='bark, ręki nie ma', gniazdo='bark', kosci=['J_Bip_*_Shoulder','J_Sec_* (przewody, tylko postać nazwana)'], strona='L',
  opis='Płyta barku z gniazdem Ø 58 mm, klapka, trzy przewody 30–120 mm. Kości ręki zostają w pliku, bo bez nich gra odrzuca model (model-rig.ts:77-107). Na podstawie tekstu o Nobu.',
  staw='brak', wym=(560,90), traj=[810,720,560,430], pewnosc='rozpis', usuwa=1856, z10='tak', co10='brak ręki i przewody z barku',
  par=dict(przewody=[3,2,1,0], zaslepka=['tasma','klapka','klapka-z-kodem','krazek']),
  cechy=['trzy kable zwinięte w taśmę','zaślepka seryjna i dwa krótkie przewody','zaślepka z kodem i krótki wtyk 30 mm, ręka czeka na wymianę','gładki krążek w kolorze skóry ze złotą obwódką, ręka zdjęta na noc'],
  wyk=['plyta-barku','stelaz-plecowy'], ubr=dict(wyklucza=['dlugi-rekaw','plecak'], wyciecie=['kurtka']), rekaw='podpięty krótki rękaw',
  czynn=['tylko role bez rekwizytu w tej ręce','bez broni długiej, drabiny i skrzynki','bez parasola (parasol trzyma lewa)'], zawody=['bezrobotny','doker','weteran'], partia='9', zr=['gniazdo-barku'], powod='ręka przegrana, w naprawie albo oddana firmie')

# ---------- NOGA ----------
K('stopa-plytowa','Stopa płytowa','Plated foot', rodzaj='proteza częściowa', rodzina='blok', nosnik='bryla',
  miejsce='stopa', gniazdo='kostka', kosci=['J_Bip_*_LowerLeg','J_Bip_*_Foot'], strona='L, P albo para',
  opis='Cięcie 60 mm nad kostką. Pięta, śródstopie i palce jako trzy bryły 250 × 95 mm. Kostka w grze nie pracuje, więc bęben Ø 56 mm ma ograniczniki i wygląda na zablokowany. Płaska podeszwa na podłodze.',
  staw='kostka zablokowana, 0°', wym=(250,95), traj=[540,480,370,290], pewnosc='rozpis', usuwa=670, z10='slabo', co10='kanciasty blok bez buta przy drugim zwykłym bucie',
  par=dict(podeszwa=['stary-but','guma','guma-stal','guma'], nosek=['brak','brak','stalowy','brak'], wysokosc_mm=[80,72,72,60]),
  cechy=['stara podeszwa buta pod płytą','komplet szarych brył','stalowy nosek 30 mm przed palcami i numer','niska, w kolorze skóry, ze złotą opaską nad kostką'],
  wyk=['noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa'], ubr=dict(wyklucza=['but']), nogawka='podwinięta nad kostkę',
  zawody=['dostawca','ratownik','doker','kucharz'], partia='4', zr=['stopa-plytowa','przodostopie-listwowe (odrzucone jako osobna)'], powod='zgnieciona stopa')

K('noga-ploza','Noga z płozą','Running blade leg', rodzaj='proteza częściowa', rodzina='resor', nosnik='bryla',
  miejsce='podudzie albo noga od kolana', gniazdo='srodek-podudzia', kosci=['J_Bip_*_LowerLeg','J_Bip_*_UpperLeg (kołnierz przy cięciu od kolana)'], strona='L albo P; para tylko dla ruchliwych ról',
  opis='Lej z tyłu wycięty do 45 mm, dalej jedna listwa 60 × 16 mm (z projektu 9 mm, z boku tylko 1 piksel z 10 m): cofa się o 90 mm i wraca pod stopę, łuk 380 mm. Podłogi dotyka 90 mm łukowej gumy, której środek leży 60 mm przed osią kostki zamiast ok. 120 mm pod śródstopiem; przy pochyleniu 20° daje to 2 cm zamiast 4 cm różnicy wysokości.',
  staw='zdrowe kolano; od kolana krążek Ø 72 mm, 140°', wym=(380,60), traj=[720,640,500,380], pewnosc='rozpis', usuwa=1150, z10='tak', co10='pusty tył łydki i łuk 380 mm, najsilniejsza sylwetka za najmniej trójkątów',
  ciecia=[dict(id='podudzie',gniazdo='srodek-podudzia',rodzaj='proteza częściowa',traj=[720,640,500,380],partia='1'), dict(id='kolano',gniazdo='nad-kolanem',rodzaj='proteza cała',traj=[1140,1020,800,610],partia='8')],
  par=dict(listwy=[2,1,1,1], szerokosc_mm=[60,60,88,56], otwor=[0,0,1,0], brzeg=['zadzior','gladki','gladki','zloty']),
  cechy=['resor piórowy z auta: druga, krótsza blacha 160 mm na śrubach','jedna szara listwa i pomarańczowa klamra','szersza 88 mm, z otworem i numerem na leju','ciemny kompozyt ze złotym brzegiem, lej w kolorze skóry'],
  wyk=['stopa-plytowa','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['but','dlugie-spodnie']), nogawka='podwinięta albo krótka',
  czynn=['drabina i stołek do próby','kucnięcie 151°: 12 mm w udo, tylko raport'], zawody=['kurier','dostawca','scena','student'], partia='1', zr=['podudzie-ploza','noga-ploza-kolano'], powod='wypadek na skuterze; od urodzenia')

K('noga-kolek','Noga na trzpieniu','Pylon leg', rodzaj='proteza częściowa', rodzina='ciegno', nosnik='bryla',
  miejsce='podudzie', gniazdo='srodek-podudzia', kosci=['J_Bip_*_LowerLeg'], strona='L albo P',
  opis='Lej, rura Ø 34 mm bez części ruchomych i gumowa stopka Ø 70 mm pod osią kostki. Cieńsza od zdrowej nogi, więc nie koliduje w żadnej pozie. Najprostsza noga, bez prądu.',
  staw='zdrowe kolano', wym=(250,110), traj=[600,540,420,320], pewnosc='rozpis', usuwa=1150, z10='tak', co10='cienka rura zamiast łydki',
  par=dict(rura=['rusztowanie','anodowana','stalowa','drewno-toczone'], zaciski=[0,2,1,0], stopka_mm=[70,70,110,64]),
  cechy=['rura rusztowania z trójnikiem, który wystaje 40 mm, i korek','anodowana, z regulacją długości na dwóch zaciskach','z płytą stopy 110 mm i numerem','toczone ciemne drewno i mosiężna stopka, lej w kolorze skóry ze złotą opaską'],
  wyk=['stopa-plytowa','noga-ploza','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['but','dlugie-spodnie']), nogawka='podwinięta albo krótka',
  zawody=['emeryt','sprzedawca','weteran','bezrobotny'], partia='1b', zr=['podudzie-kolek'], powod='tania, każdy umie ją naprawić; bez kulawego chodu i bez komentarzy w dialogach')

K('noga-plytowa','Noga płytowa','Plated leg', rodzaj='proteza częściowa', rodzina='blok', nosnik='bryla',
  miejsce='podudzie albo noga od biodra', gniazdo='srodek-podudzia', kosci=['J_Bip_*_LowerLeg','J_Bip_*_UpperLeg','J_Bip_C_Hips (misa przy cięciu od biodra)'], strona='L albo P',
  opis='Pełna płyta piszczeli 90 × 260 mm z przodu i boków, tył otwarty, w nim sztywny rdzeń i wiązka trzech przewodów w uchwytach. Stopa płytowa. Od biodra dochodzą dwie płyty uda, misa pod kością biodrową i bęben po zewnętrznej stronie.',
  staw='zdrowe kolano; od biodra bębny: kolano 140°, biodro 118°', wym=(300,95), traj=[1010,900,700,540], pewnosc='rozpis', usuwa=1150, z10='tak', co10='jasna płyta piszczeli 90 × 260 mm; od biodra także płyta uda',
  ciecia=[dict(id='podudzie',gniazdo='srodek-podudzia',rodzaj='proteza częściowa',traj=[1010,900,700,540],partia='4'), dict(id='biodro',gniazdo='biodro',rodzaj='proteza cała',traj=[2140,1910,1490,1150],partia='12')],
  par=dict(przesuniecie_plyty_mm=[30,0,0,0], pole_numeru_mm=[0,0,60,0], zlana_ze_stopa=[0,0,1,1]),
  cechy=['płyta z innej nogi, przykręcona 30 mm za wysoko','równa szara płyta, pomarańczowa klamra i przerwa 30 mm nad stopą','zlana ze stopą bez przerwy, numer 60 mm','piszczel w kolorze skóry ze złotą linią, porcelana u nielicznych'],
  wyk=['stopa-plytowa','noga-ploza','noga-kolek','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['but','dlugie-spodnie','spodnica']), nogawka='podwinięta albo krótka; od biodra krótka',
  czynn=['od biodra: siad do próby'], zawody=['ochroniarz','ratownik','weteran','doker'], partia='4', zr=['podudzie-piszczelowe','noga-plytowa-biodro'], powod='służba, demobil')

K('noga-podporowa','Noga podporowa','Outrigger leg', rodzaj='proteza częściowa', rodzina='imadlo', nosnik='bryla',
  miejsce='podudzie', gniazdo='srodek-podudzia', kosci=['J_Bip_*_LowerLeg'], strona='L albo P, tylko jedna',
  opis='Rura nośna i dwie sztywne kolumny Ø 38 mm po bokach, od płyty pod lejem do stopy, ze śrubami regulacji wysokości. Nic się w nich nie rusza, bo stopa w grze jest sztywna z podudziem. Stopa 260 × 150 mm z dwiema łapami, do wewnątrz wystaje tylko 50 mm.',
  staw='zdrowe kolano', wym=(300,150), traj=[1270,1130,880,690], pewnosc='rozpis', usuwa=1150, z10='tak', co10='szeroka stopa 150 mm i dwa pionowe walce',
  par=dict(szerokosc_stopy_mm=[150,150,180,116], kolumny=['dwie-rozne','dwie-rowne','dwie-rowne','schowane'], lapy=['blacha','szare','zolte','brak']),
  cechy=['stopa z żebrowanej blachy, dwie różne kolumny, jedna z przedłużką 40 mm','równy komplet, szare łapy','łapy żółte i dłuższe na zewnątrz, stopa 180 mm, napis udźwigu','węższa, kolumny w obrysie łydki, lej w kolorze skóry ze złotą opaską'],
  wyk=['stopa-plytowa','noga-ploza','noga-kolek','noga-plytowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['but','dlugie-spodnie','spodnica']), nogawka='podwinięta albo krótka',
  czynn=['drabina: nie'], zawody=['doker','mechanik'], partia='4', zr=['podudzie-podporowe'], powod='dźwiganie w magazynie')

K('kolano-krazkowe','Wymienione kolano','Replacement knee', rodzaj='element', rodzina='blok', nosnik='bryla',
  miejsce='kolano', gniazdo='nad-kolanem', kosci=['J_Bip_*_UpperLeg','J_Bip_*_LowerLeg'], strona='L, P albo para',
  opis='Bęben Ø 96 × 88 mm w osi kolana, dwa kołnierze 90 mm nad i pod osią, osłona rzepki na podudziu, z tyłu nic. Stopa i but zdrowe.',
  staw='bęben 122°, dalej stykają się kołnierze', wym=(180,96), traj=[780,690,540,420], pewnosc='rozpis', usuwa=120, z10='tak', co10='ciemny bęben Ø 96 mm między dwoma odcinkami skóry',
  par=dict(kolnierze_z_kompletu=[1,2,2,2], skala_kata=[0,0,1,0], pierscien_mm=[20,18,18,14]),
  cechy=['bez osłony rzepki, jeden kołnierz z innego kompletu','osłona rzepki 70 mm, miedziany środek bębna','szyna ogranicznika 60 mm w dół piszczeli i podziałka kąta','złoty pierścień 14 mm w skórze, bęben zakryty'],
  wyk=['noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','orteza-nogi'], ubr=dict(wyklucza=['dlugie-spodnie']), nogawka='podwinięta albo krótka; but zostaje',
  czynn=['tylko cywile: bieg 136° i kucnięcie wykluczone'], zawody=['emeryt','doker','dostawca','kierowca'], partia='8', zr=['kolano-krazkowe','lokiec-krazkowy (rezerwa)'], powod='kolana po latach noszenia')

K('noga-zebrowa','Noga żebrowa','Ribbed leg', rodzaj='proteza cała', rodzina='zebro', nosnik='bryla',
  miejsce='noga od kolana', gniazdo='nad-kolanem', kosci=['J_Bip_*_UpperLeg (kołnierz)','J_Bip_*_LowerLeg'], strona='L albo P',
  opis='Dwie szyny Ø 16 mm w rozstawie 50 mm z prześwitem 34 mm na 250 mm, stopa z belek z dwoma palcami. Kolano w zamkniętym bębnie; siłownik dopiero po próbie na wagach.',
  staw='bęben 138°', wym=(330,66), traj=[1860,1660,1290,1000], pewnosc='rozpis', usuwa=1374, z10='tak', co10='dwie szyny i prześwit 34 × 250 mm',
  par=dict(szyny=['jedna-z-roweru','dwie','trzy','dwie-wygiete'], przeswit_mm=[34,34,34,38]),
  cechy=['jedna szyna z ramy roweru, części w trzech kolorach','dwie równe szyny','trzecia szyna i osłona kolana z numerem','dwie wygięte listwy, stopa i kołnierz w kolorze skóry ze złotem'],
  wyk=['stopa-plytowa','noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['but','dlugie-spodnie']), nogawka='podwinięta albo krótka',
  zawody=['sprzedawca','student','mechanik'], partia='8', zr=['noga-zebrowa-kolano'], powod='złożona samemu z części z koca')

K('noga-schowkowa','Noga ze schowkiem','Locker leg', rodzaj='proteza cała', rodzina='rewolwer', nosnik='bryla',
  miejsce='noga od kolana', gniazdo='nad-kolanem', kosci=['J_Bip_*_UpperLeg (kołnierz)','J_Bip_*_LowerLeg'], strona='L albo P',
  opis='Kolano w bębnie Ø 90 mm, na zewnętrznej stronie podudzia skrzynka 70 × 200 × 45 mm z klapką. Do środka obrys zdrowej nogi.',
  staw='bęben 140°', wym=(300,120), traj=[1280,1140,890,680], pewnosc='rozpis', usuwa=1374, z10='tak', co10='skrzynka 70 × 200 mm z boku łydki, widać ją od przodu i tyłu',
  par=dict(klapka=['brak','jest','plomba','szuflada-bez-szczeliny'], zawartosc=['butelka-i-klucz','zakryta','zakryta','zakryta']),
  cechy=['bez klapki, butelka wystaje 40 mm','klapka z zatrzaskiem i marką','skrzynka dłuższa, 240 mm, plomba i numer','szuflada bez szczeliny, widać tylko złoty zamek, reszta w kolorze skóry'],
  wyk=['stopa-plytowa','noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-powlokowa','kolano-krazkowe','orteza-nogi','uchwyt-narzedzi'], ubr=dict(wyklucza=['but','dlugie-spodnie']), nogawka='podwinięta albo krótka',
  zawody=['kurier','technik-sieci','mechanik'], partia='8', zr=['noga-schowkowa-kolano'], powod='serwisant nosi części w nodze')

K('noga-powlokowa','Noga powłokowa','Skinned leg', rodzaj='proteza cała', rodzina='powloka', nosnik='z ciała',
  miejsce='noga od biodra', gniazdo='biodro', kosci=['jak zdrowa noga, wagi ze zdrowej siatki'], strona='L albo P',
  opis='Obrys zdrowej nogi z jej wagami, stopa w zwykłym bucie. Wspólny poziom 4 dla nogi płytowej.',
  staw='zakryty, jak zdrowa noga', wym=(800,140), traj=[1900,1900,1900,1900], pewnosc='rozpis', usuwa=1955, z10='slabo', co10='obcy odcień nogi przy krótkim dole; na poziomie 4 opaska 30 mm',
  par=dict(odcien_powloki=['obcy-3-stopnie','bliski-gladki','szary-techniczny','osoby-albo-porcelana'], pekniecie_mm=[70,0,0,0], opaska_mm=[0,18,18,30]),
  cechy=['pożółkła, pęknięta za kolanem','równa, bez cieni i pieprzyków, inny odcień','szara z numerem na łydce','skóra i złota opaska 30 mm nad kolanem'],
  wyk=['stopa-plytowa','noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','kolano-krazkowe','orteza-nogi'], ubr=dict(wyklucza=['dlugie-spodnie','spodnica']), nogawka='krótka; but zostaje',
  zawody=['gosc-z-wieniawy','scena','urzednik'], partia='10', zr=['noga-powlokowa-biodro'], powod='choroba, wypadek; spódnica dopiero po naprawie szortów pod nią (model-shorts.ts)')

K('orteza-nogi','Szyna wspomagająca nogi','Leg brace', rodzaj='element', rodzina='imadlo', nosnik='bryla',
  miejsce='zdrowa noga, na spodniach', gniazdo='biodro', kosci=['J_Bip_C_Hips (pas)','J_Bip_*_UpperLeg','J_Bip_*_LowerLeg'], strona='L, P albo para',
  opis='Płaska listwa 34 mm po zewnętrznej stronie uda i łydki, bęben Ø 70 mm w osi kolana, cztery opaski i pas. Leży na nogawce, więc pasuje do zwykłych długich spodni i do buta. Dla kogoś po porażeniu albo dla dźwigającego.',
  staw='bęben w osi kolana 140°', wym=(760,40), traj=[760,680,560,420], pewnosc='szacunek', usuwa=0, z10='tak', co10='jasna listwa i opaski na ciemnej nogawce, od biodra do kostki',
  par=dict(opaski=[3,4,4,3], listwa_mm=[34,34,40,22], beben_mm=[70,70,70,50]),
  cechy=['listwa z półki sklepowej, kończy się w połowie łydki, opaski z pasów bagażowych','szara listwa i cztery równe opaski','szeroki pas biodrowy 64 mm, biały pas i numer','wąska listwa w kolorze spodni, złote zapięcia'],
  wyk=['noga-ploza','noga-kolek','noga-plytowa','noga-podporowa','noga-zebrowa','noga-schowkowa','noga-powlokowa','kolano-krazkowe','uchwyt-narzedzi'], ubr=dict(wyklucza=['spodnica']), nogawka='dowolna, także długa',
  czynn=['siad: listwa po zewnętrznej stronie, do próby'], zawody=['emeryt','doker','weteran','kierowca'], partia='4', zr=['dodane przy scalaniu'], powod='porażenie, praca w dźwiganiu, słabe kolana')

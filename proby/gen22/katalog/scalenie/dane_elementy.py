# Dane kart: elementy głowy, szyi, tułowia, skóra i rzeczy noszone. Te same pola co w dane_konczyny.py.
from dane_konczyny import K
H, N, U, S, B = 'J_Bip_C_Head', 'J_Bip_C_Neck', 'J_Bip_C_UpperChest', 'J_Bip_C_Spine', 'J_Bip_C_Hips'
def E(id, pl, en, grupa, **k): K(id, pl, en, rodzaj='element', grupa=grupa, **k)

# ---------- GŁOWA ----------
E('oko-soczewka','Wymienione oko','Replacement eye','glowa', rodzina='rysunek', nosnik='rysunek', miejsce='tęczówka jednego albo obu oczu', gniazdo='oczodol', kosci=['J_Adj_*_FaceEye'], strona='L, P albo para',
  opis='Tylko rysunek w polu oka: pierścienie przysłony, ząb zamka i prostokątny błysk. Powieka i mrugnięcie bez zmian. Drobiazg na rozmowę.',
  staw='brak', wym=(12,11), traj=[0,0,0,0], pewnosc='rysunek', usuwa=0, z10='nie', drobiazg=True, atlas='64 × 64 na oko', swiatlo='łuk 1 mm na poziomie 3, noc',
  par=dict(srednica_teczowki_mm=[8,11,11,11], para_jednakowa=[0,1,1,1], luk_mm=[0,0,1,0], przyslona=['pierscien','skala','dysk','listki']),
  cechy=['mniejsza tęczówka w innym kolorze niż drugie oko','jednakowe oczy z drobną skalą na obwodzie','ciemny dysk z cienkim łukiem','naturalna tęczówka, z 1 m widać przesłonę z listków i złoty pierścień'],
  wyk=['oko-oprawa','plyta-oczodolu'], ubr=dict(zakrywa=['wizjer']),
  zawody=['pielegniarka','kierowca','urzednik','emeryt','turysta','gosc-z-wieniawy'], partia='5', zr=['oko-soczewka'], powod='wzrok, praca, darmowa klinika; bez pary jednolitych jasnych krążków')

E('oko-oprawa','Tubus w miejscu oka','Eye tube','glowa', rodzina='oprawa', nosnik='bryla', miejsce='oczodół', gniazdo='oczodol', kosci=[H], strona='L albo P, nigdy para', warianty=['zwykły tubus','tubus z drona, w grubej oprawie; tylko Genzō, poziom 2 (ADR-0132)'],
  opis='Pierścień 44 mm na krawędzi oczodołu i tubus 30 mm, wystaje 18 mm. Zastępuje oko, mruga dwiema płytkami przesłony. W pliku postaci nazwanej ruszają je kształty blink, w tłumie dwie kości powieki tylko w wersji L0.',
  staw='brak', wym=(60,44), traj=[260,220,200,140], pewnosc='szacunek', usuwa=0, z10='slabo', co10='ciemna plama 44 mm w miejscu oka', swiatlo='soczewka 8 mm, noc',
  par=dict(wystaje_mm=[28,18,10,4], srednica_mm=[44,44,48,36], przewod_do_skroni=[1,0,0,0], ksztalt=['okragly','okragly','prostokat','okragly']),
  cechy=['tubus ze starego aparatu, wystaje 28 mm, trzy różne śruby i przewód do skroni','gładki pierścień, gumowa muszla, marka','prostokątny i płaski, numer na kołnierzu','cienki złoty pierścień i ciemne szkło w linii twarzy'],
  wyk=['oko-soczewka','plyta-oczodolu'], ubr=dict(wyklucza=['okulary','wizjer'], przesuwa=['dlugie-wlosy']),
  zawody=['sprzedawca','mechanik','bezrobotny'], partia='5', zr=['oko-oprawa'], powod='wypadek, dług; Genzō: widzenie w nocy na rzece')

E('plyta-oczodolu','Płyta oczodołu','Orbital plate','glowa', rodzina='blok', nosnik='plytka', miejsce='od brwi do kości policzkowej', gniazdo='oczodol', kosci=[H], strona='L albo P, nigdy obie',
  opis='Płyta 78 × 62 mm odtwarza łuk brwiowy i policzek, w niej jedna duża i jedna mała soczewka obok siebie. Dolna krawędź 46 mm pod osią oczu, nad strefą ruchu ust.',
  staw='brak', wym=(78,62), traj=[320,280,240,160], pewnosc='szacunek', usuwa=0, z10='tak', co10='jasna albo ciemna płyta na jednej czwartej twarzy', swiatlo='mniejsza soczewka, noc',
  par=dict(nity=[6,2,0,0], soczewki_z_kompletu=[0,1,1,1], pole_numeru_mm=[0,0,12,0], obrys=['prostokat','owal','ciety','lustro-twarzy']),
  cechy=['za szeroka płyta z obudowy sprzętu (104 mm), nity, soczewki od dwóch producentów','gładka łuska z jedną szczeliną','ścięte krawędzie, zachodzi na czoło (wysokość 88 mm), numer 12 mm','relief drugiej połowy twarzy, w zewnętrznym kąciku oka kamea 12 mm'],
  wyk=['oko-soczewka','oko-oprawa','panel-skroni','szyna-skroniowa'], ubr=dict(wyklucza=['okulary','wizjer'], przesuwa=['dlugie-wlosy']),
  zawody=['weteran','doker','bezrobotny'], partia='5', zr=['plyta-oczodolu'], powod='ciężki uraz twarzy; bez krwi i odsłoniętej tkanki')

E('ucho-modul','Moduł ucha','Ear module','glowa', rodzina='oprawa', nosnik='bryla', miejsce='zamiast małżowiny', gniazdo='ucho', kosci=[H], strona='L albo P',
  opis='Płytka 6 mm i puszka z jedną wyraźną siatką głośnika, 70 × 92 mm. W tłumie owalna i bez kabla do szyi, bo okrągły moduł z kablem jest znakiem Moriego.',
  staw='brak', wym=(92,70), traj=[520,420,360,260], pewnosc='szacunek; w próbie v2 cała głowa miała 1420', usuwa=0, z10='tak', co10='puszka wielkości dłoni z boku głowy', swiatlo='kreska 3 × 14 mm',
  par=dict(wystaje_mm=[28,24,16,8], obrys=['prostokat','owal','prostokat-plaski','dysk'], obejma=[1,0,0,0], pole_numeru_mm=[0,0,14,0]),
  cechy=['obudowa po radiu na obejmie 30 mm przez potylicę','owalna puszka z miedzianym pierścieniem 34 mm','płaski prostokąt z numerem i zaczepem 30 mm na kask','niski dysk w kolorze skóry ze złotym obrzeżem'],
  wyk=['ucho-cewka','malzowina'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta'], wyciecie=['helm','maska','okulary']),
  zawody=['doker','ochroniarz','emeryt','scena'], partia='2', zr=['ucho-modul'], powod='utrata słuchu, hałas portu')

E('ucho-cewka','Procesor słuchu z cewką','Hearing coil','glowa', rodzina='oprawa', nosnik='plytka', miejsce='za uchem i 45 mm nad nim', gniazdo='ucho', kosci=[H], strona='L, P albo para',
  opis='Zwykły aparat słuchowy: łuk za małżowiną, przewód 70 mm i okrągła cewka 34 mm na czaszce. Ucho zostaje. Zastępuje też odbiornik i słuchawkę z przepisów mieszkańców.',
  staw='brak', wym=(70,34), traj=[190,170,140,90], pewnosc='szacunek', usuwa=0, z10='nie', drobiazg=True,
  par=dict(cewka_mm=[34,34,30,0], przewod=[1,1,0,0], mocowanie=['plaster','magnes','magnes','spinka']),
  cechy=['cewka przyklejona plastrem, łuk po naprawie','kolorowa cewka z marką','cewka z kodem, bez przewodu','cienka złota spinka udająca kolczyk na górnej krawędzi ucha'],
  wyk=['ucho-modul','malzowina','pokrywa-ciemienia','antena','pole-gniazd'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta','helm']),
  zawody=['emeryt','pielegniarka','kurier','pracownik-kagami','urzednik','turysta','kierowca'], partia='5b', zr=['ucho-cewka','ucho-sluchawka','skron-odbiornik'], powod='wiek, łączność w pracy')

E('malzowina','Sztuczne ucho','Built ear','glowa', rodzina='zebro', nosnik='bryla', miejsce='małżowina', gniazdo='ucho', kosci=[H], strona='L albo P',
  opis='Kształt ucha 66 × 38 mm z listew albo jednej skorupy, więc obrys głowy zostaje ludzki. Pasuje pod wszystkie nakrycia jak zwykłe ucho.',
  staw='brak', wym=(66,38), traj=[240,220,180,160], pewnosc='szacunek', usuwa=0, z10='slabo', co10='ucho w obcym kolorze',
  par=dict(budowa=['drut','odlew','azur','rzezba'], antenka_mm=[0,0,20,0], zatrzaski=[2,1,1,0]),
  cechy=['drut i siatka, otwory na wylot, końce wystają 10 mm','miękki szary odlew z jednym zatrzaskiem','ażurowe ucho z antenką 20 mm','rzeźbione ucho ze złotą obrączką, trochę zbyt równe'],
  wyk=['ucho-modul','ucho-cewka'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta','helm']),
  zawody=['kucharz','student','scena','gosc-z-wieniawy','urzednik','pracownik-kagami'], partia='5b', zr=['malzowina'], powod='oparzenie, uraz, od urodzenia')

E('panel-skroni','Panel skroni','Temple panel','glowa', rodzina='blok', nosnik='plytka', miejsce='od skroni po kąt żuchwy, przed uchem', gniazdo='skron', kosci=[H], strona='L albo P',
  opis='Dwie płytki 90 × 33 mm ze szczeliną 2 mm. Kończą się nad strefą, którą rusza mowa. Górna krawędź niżej od zausznika okularów.',
  staw='brak', wym=(90,33), traj=[380,320,260,60], pewnosc='szacunek; budowane w próbie v2', usuwa=0, z10='tak', co10='jasny pionowy pas przed uchem', swiatlo='kreska 3 × 20 mm',
  par=dict(plytki=[1,2,1,0], tasma_stykow=[1,0,0,0], szew_mm=[0,2,0,1], zawias_z_perla=[0,0,0,1]),
  cechy=['jednej płytki brakuje (dziura 44 mm), pod nią taśma styków','dwie równe płytki','jedna kanciasta ze skrzydełkiem 28 mm za płatkiem ucha, numer','relief kości skroniowej w kolorze skóry i mikrozawias z perłą 6 mm'],
  wyk=['plyta-oczodolu','pole-gniazd','zuchwa'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta'], wyciecie=['maska']),
  zawody=['technik-tessen','technik-sieci','pracownik-kagami','urzednik','gosc-z-wieniawy','ochroniarz'], partia='2', zr=['panel-skroni','skron-linia'], powod='łącze do pracy')

E('szyna-skroniowa','Szyna skroniowa z osprzętem','Temple rail','glowa', rodzina='zebro', nosnik='bryla', miejsce='34 mm nad i przed uchem', gniazdo='skron', kosci=[H], strona='L albo P',
  opis='Prowadnica 46 × 14 mm z dwoma zatrzaskami. Pusta jest drobiazgiem, więc w tłumie występuje zawsze z osprzętem: ekran na ramieniu, lampa albo mikrofon.',
  staw='ramię w dwóch położeniach: przed okiem i na czole', wym=(90,46), traj=[340,290,260,140], pewnosc='szacunek', usuwa=0, z10='tak', co10='jasna szybka 46 × 34 mm przed okiem; lampa i mikrofon słabo', swiatlo='szkło lampy 20 mm, noc',
  warianty=['okular: szybka 46 × 34 mm na ramieniu 90 mm, nieprzezroczysta','lampa 52 × 30 mm','mikrofon: ramię 95 mm, koniec 15 mm poza strefą ust'],
  par=dict(osprzet=['lupa-na-drucie','ekran','celownik-technika','szklo-bez-ramki'], obrot_szyny_st=[9,0,0,0], zatrzaski=[2,2,2,0], magnesy_zlote=[0,0,0,2]),
  cechy=['szyna krzywo przykręcona, lupa zegarmistrza na drucie 120 mm','prosty ekran w ramce','krótkie ramię 60 mm w osłonie, kod, zacisk na kask','bez szyny: dwa złote magnesy 6 mm i szkło na cienkim ramieniu'],
  wyk=['plyta-oczodolu','pole-gniazd'], ubr=dict(wyklucza=['okulary','wizjer','kaptur','chusta','helm'], przesuwa=['dlugie-wlosy']),
  zawody=['sprzedawca','mechanik','technik-sieci','kurier','ochroniarz','pielegniarka'], partia='6', zr=['szyna-skroniowa','okular-na-szynie','lampa i mikrofon na szynie','sprzet-lupa'], powod='narzędzie na głowie')

E('pole-gniazd','Pole gniazd na skroni','Socket field','glowa', rodzina='port', nosnik='plytka', miejsce='wygolona skroń nad uchem', gniazdo='skron', kosci=[H], strona='L albo P',
  opis='Jedno gniazdo 14 mm i trzy po 7 mm na wygolonym polu 55 × 38 mm. Fryzura z wygolonym bokiem jest częścią karty i z 3 m działa mocniej niż same gniazda.',
  staw='brak', wym=(55,38), traj=[180,150,120,40], pewnosc='szacunek', usuwa=0, z10='slabo', co10='jasna plama wygolonej skóry w ciemnych włosach',
  par=dict(gniazda=[5,4,1,3], srednice_rowne=[0,1,1,1], klapka=[0,0,1,0], zaklejone=[1,0,0,0]),
  cechy=['pięć różnych gniazd, jedno zaklejone taśmą','cztery równe w ramce','jedno prostokątne złącze 30 mm pod klapką','trzy perły w rzędzie na linii włosów, bez wygolonego pola'],
  wyk=['panel-skroni','szyna-skroniowa','pokrywa-ciemienia','ucho-cewka'], ubr=dict(zakrywa=['kaptur','czapka','chusta','helm'], przesuwa=['dlugie-wlosy']),
  zawody=['student','technik-sieci','scena'], partia='6', zr=['pole-gniazd','port-zuchwa'], powod='nauka, własne projekty')

E('pokrywa-ciemienia','Pokrywa ciemienia','Cranial hatch','glowa', rodzina='blok', nosnik='plytka', miejsce='nad uchem i za nim', gniazdo='ciemie', kosci=[H], strona='L albo P',
  opis='Płyta 112 × 80 mm po krzywiźnie czaszki, jedna szczelina, zawias i zamek, wystaje 4–7 mm. Widać ją z tyłu i z góry, czyli z kamery gry.',
  staw='brak', wym=(112,80), traj=[340,280,240,120], pewnosc='szacunek', usuwa=0, z10='tak', co10='duża jasna płyta w ciemnych włosach',
  par=dict(obrys=['prostokat','owal','szesciokat','wzor-wlosow'], klamry=[4,0,0,0], wystaje_mm=[7,5,4,1], pole_numeru_mm=[0,0,20,0]),
  cechy=['płyta za mała (84 mm), cztery klamry, szrama przez włosy','owal 112 mm z zawiasem i dwiema śrubami','sześciokąt schodzący niżej, 106 mm, z numerem 20 mm','płytka z wzorem włosów wyciętym w żłobkach, na zamku jedna złota spinka'],
  wyk=['pole-gniazd','grzebien-chlodzacy','antena','ucho-cewka'], ubr=dict(zakrywa=['kaptur','czapka','chusta','helm'], przesuwa=['dlugie-wlosy']),
  zawody=['weteran','student','technik-tessen','bezrobotny','emeryt','kierowca'], partia='1', zr=['pokrywa-ciemienia'], powod='operacja, implant sterujący')

E('grzebien-chlodzacy','Grzebień chłodzący','Cooling crest','glowa', rodzina='zebro', nosnik='bryla', miejsce='środek głowy, od czoła do potylicy', gniazdo='ciemie', kosci=[H], strona='środek',
  opis='Pięć żeber co 26 mm, najwyższe (32 mm) drugie od przodu, na wygolonym pasie 40 mm. Zmienia sylwetkę głowy.',
  staw='brak', wym=(130,32), traj=[260,240,200,90], pewnosc='szacunek', usuwa=0, z10='tak', co10='ząbkowany zarys nad głową',
  par=dict(zebra=[4,5,5,3], wysokosc_mm=[36,32,18,10], oslona=[0,0,1,0], wygiete=[1,0,0,0]),
  cechy=['cztery żebra z chłodnicy procesora, jedno wygięte, drut','plastikowe w dwóch kolorach','dłuższy niski ciąg pod osłoną 156 mm z numerem','trzy cienkie złote grzebienie wpięte we włosy'],
  wyk=['pokrywa-ciemienia','antena'], ubr=dict(wyklucza=['kaptur','czapka','chusta'], wyciecie=['helm'], przesuwa=['dlugie-wlosy']),
  zawody=['technik-sieci','student','scena','doker'], partia='1b', zr=['grzebien-chlodzacy'], powod='chłodzenie wszczepu; nie jest fryzurą')

E('antena','Antena za uchem','Mast antenna','glowa', rodzina='ciegno', nosnik='bryla', miejsce='za uchem, wychylona 20° do tyłu', gniazdo='ucho', kosci=[H], strona='L albo P, tylko jedna',
  opis='Podstawa 34 × 44 mm i pręt do 160 mm. Pręt z projektu miał 10 mm, czyli 1 piksel z 10 m, dlatego ma teraz 14 mm i wyraźną podstawę.',
  staw='brak', wym=(160,34), traj=[150,130,120,60], pewnosc='szacunek', usuwa=0, z10='slabo', co10='kreska nad głową; płetwa poziomu 3 czytelna', swiatlo='punkt 6 mm na poziomie 3',
  par=dict(ksztalt=['teleskop','gumowa','pletwa','szpilka'], dlugosc_mm=[160,110,90,90], szerokosc_mm=[14,14,60,5], zgiecie_st=[12,0,0,0]),
  cechy=['teleskop od radia, zgięty, z taśmą','krótka gumowa 110 mm','płaska płetwa 60 × 90 mm z numerem','złota szpilka wzdłuż włosów'],
  wyk=['grzebien-chlodzacy','pokrywa-ciemienia','ucho-cewka'], ubr=dict(wyklucza=['kaptur','czapka','chusta','helm']),
  zawody=['student','kurier','technik-sieci','technik-tessen'], partia='2b', zr=['antena','skron-antena'], powod='łączność; dwie naraz wyglądają jak uszy, więc zakazane')

E('zuchwa','Wymieniona żuchwa','Replacement jaw','glowa', rodzina='blok', nosnik='bryla', miejsce='od kąta do kąta żuchwy, pod dolną wargą', gniazdo='szczeka', kosci=[H], strona='środek',
  opis='Skorupa przez podbródek, usta zostają żywe. Mowa rusza podbródek o 13–20 mm, więc skorupa dostaje własne kształty twarzy; w tłumie kość szczęki tylko w L0. Najwyższe ryzyko w katalogu.',
  staw='zawiasy 24 mm przy uszach, ruch z kształtów a, i, u, e, o', wym=(110,46), traj=[620,540,460,240], pewnosc='szacunek', usuwa=0, z10='tak', co10='dolna trzecia twarzy w innym kolorze',
  par=dict(platy=[2,1,1,1], pret_zawiasu=[1,0,0,0], krazki=['stal','miedz','kryte','brak'], pole_numeru_mm=[0,0,14,0]),
  cechy=['dwa niedopasowane płaty, śruby, widoczny pręt','gładka łuska z miedzianymi krążkami','prosta, ramię sięga 30 mm wyżej ku uchu, numer na podbródku','kształt i kolor skóry, zdradza go złota linia pod wargą'],
  wyk=['panel-skroni','obrecz-szyi'], ubr=dict(wyklucza=['maska','szal-golf'], zakrywa=['chusta']),
  zawody=['doker','weteran','bezrobotny'], partia='14', zr=['zuchwa'], powod='uraz, choroba; czeka na głowę B')

E('nos-filtr','Filtr nosowy','Nasal filter','glowa', rodzina='port', nosnik='bryla', miejsce='nozdrza i skrzydełka nosa', gniazdo='nos', kosci=[H], strona='środek',
  opis='Mostek 34 mm na skrzydełkach nosa i dwa wkłady w nozdrzach. Do górnej wargi zostaje co najmniej 8 mm, więc mowa go nie rusza. Zwykła rzecz w mieście ze smogiem, dlatego jest na liście także u zamożnych.',
  staw='brak', warianty=['wkłady w nozdrzach','kaseta 46 × 40 mm w kształcie nosa, dla osoby po urazie'], wym=(46,34), traj=[180,150,140,60], pewnosc='szacunek', usuwa=0, z10='nie', drobiazg=True,
  par=dict(wystaje_mm=[20,10,10,2], wskaznik_zuzycia=[0,1,1,0]),
  cechy=['wkład z maski przemysłowej, wystaje 20 mm, trzyma go plaster','szary mostek z wymiennym wkładem i marką','dwa boczne wyloty 12 mm, numer i data wymiany','schowany w nozdrzach, widać złoty mostek 3 mm jak kolczyk'],
  wyk=['zuchwa'], ubr=dict(zakrywa=['maska','szal-golf']),
  zawody=['pracownik-kagami','urzednik','emeryt','turysta','kurier','doker','kierowca','gosc-z-wieniawy'], partia='5', zr=['dodane po krytyce'], powod='smog: „Kagami sprzedaje filtry” (ink/metro.ink:129), „filtry do płuc” (ink/sellers.ink:48)')

# ---------- SZYJA ----------
E('krtan-glosnia','Sztuczna krtań','Voice box','szyja', rodzina='oprawa', nosnik='plytka', miejsce='pod jabłkiem Adama', gniazdo='krtan', kosci=[N], strona='środek',
  opis='Owal 46 × 34 mm z poziomą kratką głośnika, wystaje 6 mm. Zmiana głosu to osobny temat dźwięku.',
  staw='brak', wym=(46,34), traj=[200,170,140,70], pewnosc='szacunek', usuwa=0, z10='slabo', co10='plama na szyi, tylko od przodu',
  par=dict(mocowanie=['opaska','sruby','kryte','brak'], kratka=['obca','pozioma','pozioma','naciecia'], przycisk=[0,0,1,0]),
  cechy=['głośnik z domofonu, za szeroki (60 mm), na opasce','owal z kratką','płaska, z przyciskiem i numerem','trzy złote nacięcia po 14 mm w skórze'],
  wyk=['obrecz-szyi'], ubr=dict(zakrywa=['szal-golf']),
  zawody=['scena','ratownik','emeryt','sprzedawca'], partia='5b', zr=['krtan-glosnia','gardlo-glosnik'], powod='choroba, smog, scena')

E('porty-karku','Porty na karku','Neck ports','szyja', rodzina='port', nosnik='plytka', miejsce='kark pod linią włosów', gniazdo='kark', kosci=[N], strona='środek',
  opis='Drobne gniazda 15–20 mm. W tłumie jedno albo dwa obok siebie w poziomie, bo skośny układ dwóch jest znakiem Seki.',
  staw='brak', wym=(44,20), traj=[130,110,90,40], pewnosc='szacunek', usuwa=0, z10='nie', drobiazg=True,
  par=dict(liczba=[1,2,1,2], srednica_mm=[20,18,24,8], zaslepka=['korek','brak','klapka','brak']),
  cechy=['jedno gniazdo z innego zestawu, zaślepka z korka','dwa z miedzianym środkiem','płaskie prostokątne z klapką','dwa złote krążki 8 mm'],
  wyk=['wtyk-glowny','obrecz-szyi'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta','szal-golf']),
  zawody=['doker','technik-tessen','student','bezrobotny'], partia='5b', zr=['porty-karku','gniazdo-kark','port-kark'], powod='złącze do pracy, odczyt w klinice')

E('wtyk-glowny','Złącze podstawy czaszki','Occipital connector','szyja', rodzina='port', nosnik='plytka', miejsce='podstawa czaszki', gniazdo='potylica', kosci=[H], strona='środek',
  opis='Jedno duże gniazdo 36 × 42 mm na wygolonym karku, wystaje 14 mm.',
  staw='brak', wym=(42,36), traj=[260,220,190,60], pewnosc='szacunek; budowane w próbie v2', usuwa=0, z10='slabo', co10='jasny punkt na karku, tylko od tyłu',
  par=dict(obrys=['okragly','owal','kwadrat','perla'], kapsel_na_lancuszku=[1,0,0,0], wystaje_mm=[16,14,11,4]),
  cechy=['złącze przemysłowe z kapslem na łańcuszku','owalna płytka i miedziany pierścień','kwadratowe pod klapką 52 mm, z numerem','płaska perła 16 mm'],
  wyk=['porty-karku','obrecz-szyi'], ubr=dict(zakrywa=['dlugie-wlosy','kaptur','chusta','szal-golf'], wyciecie=['kurtka']),
  zawody=['technik-sieci','technik-tessen','kierowca','pracownik-kagami','urzednik'], partia='2', zr=['wtyk-glowny','kark-listwa'], powod='stałe łącze z siecią albo pojazdem')

E('obrecz-szyi','Podpora szyi','Cervical support','szyja', rodzina='harmonia', nosnik='bryla', miejsce='cała szyja', gniazdo='krtan', kosci=[N,H], strona='środek',
  opis='Trzy pierścienie 48 mm wysokości: dolny na szyi, środkowy pół na pół, górny na głowie, szczeliny 4 mm. Ma wyglądać jak sprzęt medyczny, więc bez kółka, kłódki i smyczy.',
  staw='trzy pierścienie, głowa +45°, −24°, bok 27°', wym=(110,48), traj=[560,480,420,120], pewnosc='szacunek', usuwa=0, z10='tak', co10='osobny kolor między głową a tułowiem', swiatlo='kontrolka 4 mm na poziomie 3',
  par=dict(pierscienie=[2,3,1,5], szczelina_mm=[6,4,2,1], wzmacniacz_glosu=[0,1,0,0], pas_numeru_mm=[0,0,20,0]),
  cechy=['dwie połówki z różnych obręczy, zawleczka wystaje 30 mm','trzy szare pierścienie z zatrzaskiem, wersja z głośnikiem dla sceny','zamknięta, kołnierz 30 mm na obojczyki, biały pas i numer','stos cienkich złotych obrączek'],
  wyk=['krtan-glosnia','porty-karku','wtyk-glowny','zuchwa'], ubr=dict(wyklucza=['szal-golf'], wyciecie=['kurtka','chusta'], przesuwa=['dlugie-wlosy']),
  zawody=['kierowca','scena','weteran','emeryt'], partia='6b', zr=['obrecz-szyi','gardlo-glosnik'], powod='operacja odcinka szyjnego, scena')

# ---------- TUŁÓW ----------
E('klapa-mostka','Klapka serwisowa','Sternal hatch','tulow', rodzina='blok', nosnik='plytka', miejsce='mostek pod wcięciem albo obojczyk', gniazdo='mostek', kosci=[U,'J_Bip_*_Shoulder (wariant obojczyk)'], strona='środek; obojczyk L albo P',
  opis='Prostokąt 58 × 76 mm z zawiasem i zamkiem powyżej linii biustu. Wariant obojczyk to płytka 124 × 30 mm. Bez okrągłego świecącego krążka na środku klatki.',
  staw='brak', warianty=['mostek 58 × 76 mm','obojczyk 124 × 30 mm'], wym=(76,58), traj=[180,160,140,50], pewnosc='szacunek', usuwa=0, z10='slabo', co10='plama w rozpięciu koszuli, tylko od przodu',
  par=dict(uszczelka=['tasma','guma','guma','brak'], znak=['brak','serce','kod-ratunkowy','zamek-zloty'], wystaje_mm=[7,5,4,1]),
  cechy=['klapka od licznika, uszczelka z taśmy','marka i symbol serca','szersza o 12 mm, kod do odczytu przez ratownika, u Kagami perłowe szkło','linia i jeden złoty zamek 8 mm'],
  wyk=[], ubr=dict(zakrywa=['kurtka']),
  zawody=['pracownik-kagami','emeryt','scena','urzednik'], partia='11', zr=['klapa-mostka','szyna-obojczyka','obojczyk-plyta'], powod='rozrusznik, zasilanie, potwierdzanie umów')

E('plyta-barku','Płyta barku','Shoulder plate','tulow', rodzina='blok', nosnik='bryla', miejsce='od obojczyka po bark i 60 mm na łopatkę', gniazdo='bark', kosci=[U,'J_Bip_*_Shoulder'], strona='L albo P',
  opis='Płyta 165 × 130 mm na barku zdrowej ręki, stoi na obojczyku, ramię chowa się pod nią. Poszerza sylwetkę po jednej stronie i czyta się z 25 m.',
  staw='ręka do 90° bez kolizji, krawędź 20 mm od szyi', wym=(165,130), traj=[420,360,300,110], pewnosc='szacunek', usuwa=0, z10='tak', co10='kanciasta masa na jednym barku',
  par=dict(obrys=['blacha','polkula','kanciasta','po-ciele'], pasy_pod_pacha=[2,0,0,0], wystaje_mm=[24,20,18,3], pole_numeru_mm=[0,0,34,0]),
  cechy=['wygięta blacha na dwóch pasach pod drugą pachą','skorupa z pomarańczowym polem','kanciasta, schodzi 160 mm po ramieniu, biały pas i numer 34 mm','relief mięśnia w kolorze skóry, w bruździe perłowa inkrustacja 60 mm'],
  wyk=['reka-plytowa','reka-harmonijkowa','gniazdo-barku','stelaz-plecowy'], ubr=dict(zakrywa=['kurtka'], wyciecie=['plecak','szal-golf']),
  zawody=['doker','ochroniarz','ratownik','mechanik'], partia='2b', zr=['plyta-barku','naramiennik-plytowy'], powod='rekonstrukcja barku, dźwiganie')

E('filtr-krwi','Filtr krwi','Blood filter','tulow', rodzina='port', nosnik='plytka', miejsce='bok nad pasem', gniazdo='bok', kosci=[S], strona='L albo P',
  opis='Kaseta 70 × 46 mm z okienkiem poziomu, wystaje 12 mm. Ubranie ma nad nią wycięcie z lamówką, więc widać ją na zapiętej bluzie.',
  staw='25 mm od linii zgięcia w talii', wym=(70,46), traj=[260,220,180,90], pewnosc='szacunek', usuwa=0, z10='slabo', co10='jasny prostokąt na boku, ręka często go zasłania', swiatlo='okienko 6 × 20 mm, bursztyn przy wymianie',
  par=dict(rurka_do_pasa=[1,0,0,0], okienko=[1,1,1,0], wystaje_mm=[16,12,8,2]),
  cechy=['obcy wkład na opasce i rurka do pasa','kaseta z okienkiem','płaska i dłuższa, 90 mm, z datą wymiany','dwa złote krążki 10 mm'],
  wyk=['listwa-ledzwiowa'], ubr=dict(wyciecie=['kurtka']),
  zawody=['emeryt','scena','ratownik','gosc-z-wieniawy'], partia='11', zr=['filtr-krwi'], powod='choroba nerek, praca w dymie')

E('kregoslup','Segmenty kręgosłupa','Spinal segments','tulow', rodzina='harmonia', nosnik='bryla', miejsce='plecy od krzyża po kark', gniazdo='kregoslup', kosci=[B,S,'J_Bip_C_Chest',U,N], strona='środek',
  opis='Rytm 4 + 5 + 3 segmentów; większość w teksturze, co trzeci dostaje garb 8 mm, żeby bok nie stracił zębów. Pełna geometria do 5500 trójkątów tylko u postaci nazwanej.',
  staw='segment ma jeden zestaw wag', wym=(420,60), traj=[1100,1000,900,420], pewnosc='szacunek; próba v2 miała 1892 w teksturze', usuwa=0, z10='tak', co10='jasny pas przez całe plecy',
  par=dict(segmenty_z_zestawu=[0,1,1,1], przeguby_odsloniete=[2,0,0,0], listwa_zakryta=[0,0,1,0], garb_mm=[10,8,6,2]),
  cechy=['segmenty z dwóch zestawów, najszerszy ma 90 mm','równy rytm z miedzią na co drugim','zakryta listwa, między łopatkami tablica 90 mm z numerem','rząd złotych punktów i delikatny relief'],
  wyk=['listwa-ledzwiowa','chlodnica-lopatkowa','ucho-asekuracyjne','stelaz-plecowy'], ubr=dict(wyklucza=['plecak'], zakrywa=['kurtka','dlugie-wlosy'], wyciecie=['plecy-bluzy']),
  zawody=['kierowca','doker','weteran','gosc-z-wieniawy'], partia='2b', zr=['kregoslup','kregoslup-segmenty'], powod='kręgosłup po latach siedzenia albo dźwigania')

E('listwa-ledzwiowa','Podpora lędźwiowa','Lumbar brace','tulow', rodzina='imadlo', nosnik='bryla', miejsce='dół pleców i boki, na ubraniu', gniazdo='kregoslup', kosci=[B,S], strona='środek',
  opis='Płyta krzyżowa pod pasem i cztery segmenty, 150 × 110 mm z tyłu, grubość do 25 mm. Leży na koszuli, więc pasuje prawie do każdego stroju.',
  staw='segmenty między miednicą a kręgosłupem', wym=(150,110), traj=[520,460,400,260], pewnosc='szacunek', usuwa=0, z10='tak', co10='szeroki pas i płyta na dole pleców',
  par=dict(pas=['transportowy','gorset','stelaz','skora'], listwy=[2,4,4,2], pas_bialy_mm=[0,0,30,0]),
  cechy=['pas transportowy i dwie listwy','plastikowy gorset z klamrami','wysoki ciemny stelaż 110 mm z białym pasem','wąski skórzany pas w kolorze stroju ze złotą klamrą'],
  wyk=['kregoslup','filtr-krwi','orteza-nogi'], ubr=dict(zakrywa=['kurtka'], wyciecie=['plecak']),
  zawody=['doker','dostawca','pielegniarka','mechanik','kierowca'], partia='11b', zr=['listwa-ledzwiowa'], powod='dźwiganie ludzi i skrzynek')

E('chlodnica-lopatkowa','Chłodnica łopatkowa','Scapular vents','tulow', rodzina='port', nosnik='plytka', miejsce='między łopatkami', gniazdo='lopatka', kosci=[U], strona='para',
  opis='Dwie kratki 118 × 56 mm po trzy szerokie lamele 14 mm, bo gęste żebra zlewają się z 10 m. Ubranie ma nad nimi dwa wycięcia z siatki.',
  staw='brak', wym=(118,56), traj=[340,300,260,60], pewnosc='szacunek', usuwa=0, z10='tak', co10='dwa ciemne pola na plecach',
  par=dict(kratki_rowne=[0,1,1,1], lamele=[3,3,1,1], klapa=[0,0,1,0]),
  cechy=['dwa różne wentylatory, mniejszy 84 mm, w siatce','równe kratki w ramkach','ukryte pod jedną klapą 150 mm z numerem','dwie skośne linie 60 mm ze złotą krawędzią'],
  wyk=['kregoslup','stelaz-plecowy'], ubr=dict(wyklucza=['plecak'], wyciecie=['kurtka','kaptur'], zakrywa=['dlugie-wlosy']),
  zawody=['ratownik','technik-sieci','kurier','scena'], partia='11', zr=['chlodnica-lopatkowa','zebra-chlodzenie'], powod='praca w gorącu; bluzy, w których chłodzenie nie paruje (ink/sellers.ink:744)')

E('ucho-asekuracyjne','Ucho asekuracyjne','Safety loop','tulow', rodzina='imadlo', nosnik='bryla', miejsce='u nasady karku, między łopatkami', gniazdo='lopatka', kosci=[U], strona='środek',
  opis='Kabłąk 62 × 40 mm na płytce, wystaje 30 mm, do przypięcia liny. Sylwetkę zmienia tylko z boku.',
  staw='brak', wym=(62,40), traj=[190,170,160,70], pewnosc='szacunek', usuwa=0, z10='slabo', co10='zadzior na karku, tylko z boku',
  par=dict(kablak=['karabinek','skladany','staly','plaski'], tasma_ostrzegawcza=[0,0,1,0], wystaje_mm=[30,30,30,6]),
  cechy=['karabinek 80 mm przyspawany do obcej płytki','składany kabłąk','dłuższa płytka 84 mm, numer i czerwono-biała taśma','płaski złoty zaczep w linii skóry, sama ozdoba'],
  wyk=['kregoslup','stelaz-plecowy'], ubr=dict(wyklucza=['plecak','kaptur'], zakrywa=['szal-golf'], wyciecie=['kurtka']),
  zawody=['doker','technik-sieci','ratownik'], partia='11b', zr=['ucho-asekuracyjne'], powod='praca na wysokości')

E('uchwyt-narzedzi','Uchwyt na udzie','Thigh clamp','tulow', rodzina='imadlo', nosnik='bryla', miejsce='zewnętrzna strona uda, na spodniach', gniazdo='nad-kolanem', kosci=['J_Bip_*_UpperLeg'], strona='L albo P',
  opis='Dwie obręcze i płytka 90 × 140 mm z zaciskiem na lutownicę, skaner albo butelkę. Leży na nogawce, więc pasuje do długich spodni.',
  staw='brak', wym=(140,90), traj=[420,360,320,160], pewnosc='szacunek', usuwa=0, z10='tak', co10='blok na udzie i coś, co z niego wystaje',
  par=dict(zawartosc=['lutownica','skaner','zestaw-z-plomba','futeral'], obrecze=[2,2,2,1], zacisk=['sruba-stolarska','plastik','stal','brak']),
  cechy=['ścisk stolarski, lutownica wystaje 90 mm','plastikowy uchwyt ze skanerem','zamknięty zestaw z plombą i numerem','płaski futerał w kolorze spodni ze złotym zapięciem'],
  wyk=['noga-schowkowa','orteza-nogi','noga-powlokowa'], ubr=dict(wyklucza=['spodnica'], zakrywa=[]),
  zawody=['mechanik','technik-sieci','kurier','dostawca','pielegniarka'], partia='11b', zr=['uchwyt-narzedzi (mieszkańcy)'], powod='wolne ręce')

E('stelaz-plecowy','Stelaż plecowy','Back frame','tulow', rodzina='imadlo', nosnik='bryla', miejsce='plecy, na ubraniu', gniazdo='lopatka', kosci=[U,B], strona='środek',
  opis='Rama 460 × 280 mm odstaje 45 mm: dwie szyny, poprzeczka nad barkami, zaczep na skrzynkę. Czytelna z 25 m od tyłu i z boku, na każdym ubraniu.',
  staw='brak; dziś tułów w grze jest sztywny', wym=(460,280), traj=[900,780,640,480], pewnosc='szacunek', usuwa=0, z10='tak', co10='rama wystająca nad barki',
  par=dict(rama=['turystyczna','plastik','stal','kompozyt'], ladunek=['skrzynka-z-targu','torba-termiczna','kontener-z-numerem','futeral-instrumentu'], spawy=[3,0,0,0], pas_bialy_mm=[0,0,60,0]),
  cechy=['rama od plecaka turystycznego ze spawem i skrzynką z targu','pomarańczowa poprzeczka i torba termiczna','biały pas i kontener z numerem 60 mm','cienka rama z futerałem instrumentu, złote zaczepy'],
  wyk=['kregoslup','chlodnica-lopatkowa','ucho-asekuracyjne','plyta-barku','gniazdo-barku','reka-ciegnowa'], ubr=dict(wyklucza=['plecak','kaptur'], przesuwa=['dlugie-wlosy']),
  czynn=['bez siedzenia i bez opierania się o ścianę','bez broni na plecach'], zawody=['dostawca','doker','kurier','sprzedawca','scena'], partia='1', zr=['stelaz-plecowy'], powod='noszenie towaru')

E('czujnik-ramienia','Czujnik i pompa leku','Arm sensor and pump','tulow', rodzina='oprawa', nosnik='bryla', miejsce='zewnętrzna strona ramienia i pas', gniazdo='ramie', kosci=['J_Bip_*_UpperArm (czujnik)',B+' (pompa)'], strona='L albo P',
  opis='Okrągły czujnik Ø 40 mm na ramieniu i płaska pompa 70 × 46 mm na pasie. Łączą się radiem, więc żaden przewód nie przechodzi przez staw.',
  staw='brak', wym=(70,46), traj=[240,200,190,90], pewnosc='szacunek', usuwa=0, z10='slabo', co10='jasny krążek na gołym ramieniu i kostka przy pasie',
  par=dict(wystaje_mm=[12,8,8,3], opaska_kliniki=[0,0,1,0]),
  cechy=['czujnik pod plastrem 64 mm, pompa w etui po telefonie','czujnik i pompa jednej marki','opaska kliniki 30 mm z numerem, czujnik pod nią','krążek w kolorze skóry ze złotą obwódką, pompa jako klamra paska'],
  wyk=['reka-plytowa','reka-powlokowa','reka-harmonijkowa','gniazdo-barku','reka-ciegnowa'], ubr=dict(zakrywa=['dlugi-rekaw']), rekaw='krótki',
  zawody=['urzednik','pracownik-kagami','emeryt','kucharz','student','pielegniarka','kierowca','turysta'], partia='6b', zr=['dodane po krytyce'], powod='cukrzyca, stałe leki, opieka po zabiegu')

# ---------- SKÓRA ----------
E('sciezki','Świecące ścieżki','Subdermal traces','skora', rodzina='rysunek', nosnik='rysunek', miejsce='szyja i obojczyk albo przedramię', gniazdo='kark', kosci=['jak skóra'], strona='L, P albo para',
  opis='Linie rysunkowe 3 mm, świecące odcinki jako wąskie taśmy w skórze. Dłoń zostaje dla Rena, więc tłum ma szyję i przedramię.',
  staw='jak skóra', wym=(180,30), traj=[60,60,40,30], pewnosc='szacunek', usuwa=0, z10='slabo', co10='w dzień nic, w nocy kreska światła', swiatlo='noc, do 0,8', wymaga_silnika=True,
  par=dict(ciaglosc=[0.6,1,1,1], kat_linii_st=['luzne','luzne',45,'luzne'], martwe_odcinki=[1,0,0,0], jasnosc_noc=[0.4,0.8,0.7,0.3]),
  cechy=['przerywane, jeden odcinek martwy, prześwitują jak siniec','równe, po jednej stronie','krótkie i proste pod kątem 45°','w odcieniu skóry, złote tylko w użyciu'],
  wyk=['panel-skorny','tusz-reaktywny'], ubr=dict(zakrywa=['szal-golf','kurtka','dlugi-rekaw']),
  zawody=['scena','student','technik-sieci','gosc-z-wieniawy'], partia='13', zr=['sciezki','sciezki-przedramie'], powod='moda, przewody pod skórą')

E('panel-skorny','Ekran pod skórą','Skin display','skora', rodzina='rysunek', nosnik='rysunek', miejsce='bok szyi, pod obojczykiem albo przedramię', gniazdo='kark', kosci=['jak skóra'], strona='L albo P',
  opis='Pole 46 × 26 mm z 3–4 cyframi albo słupkiem. Z 3 m rozpoznaje się ekran, bez czytania. Dłoń zostaje dla Rena.',
  staw='jak skóra', wym=(46,26), traj=[8,8,8,2], pewnosc='szacunek', usuwa=0, z10='nie', drobiazg=True, swiatlo='same cyfry, do 0,6', wymaga_silnika=True,
  par=dict(tresc=['pol-ekranu','zegar-bateria','numer-zmiany','tylko-w-uzyciu'], folia=[1,0,0,0], jasnosc=[0.4,0.6,0.6,0.3]),
  cechy=['pół ekranu martwe, przyklejona folia','zegar i bateria','numer zmiany i status','gładka skóra, ekran tylko w użyciu, złota ramka 1 mm'],
  wyk=['sciezki','tusz-reaktywny'], ubr=dict(zakrywa=['szal-golf','kurtka','dlugi-rekaw']),
  zawody=['kurier','technik-tessen','pracownik-kagami','pielegniarka'], partia='13', zr=['panel-skorny'], powod='zmiana, grafik, stan baterii')

E('tusz-reaktywny','Tusz reaktywny','Reactive ink','skora', rodzina='rysunek', nosnik='rysunek', miejsce='szyja, bark, ramię', gniazdo='bark', kosci=['jak skóra'], strona='L albo P',
  opis='W dzień ciemny rysunek, w nocy kolor. Najmocniejsza różnica dnia i nocy w katalogu. Wzory własne: fale, trawy, układ scalony, siatka ulic, ptaki; bez węży, bo wąż to znak Hebi.',
  staw='jak skóra', wym=(220,140), traj=[140,140,100,140], pewnosc='szacunek', usuwa=0, z10='tak', co10='w nocy kolorowe pole na barku, w dzień słabo', swiatlo='noc, zależnie od pory dnia', wymaga_silnika=True,
  par=dict(kolory=[1,1,1,2], dziura_po_wszczepie=[1,0,0,0], zasieg=['bark','szyja-bark','przedramie','bark-plecy'], wzor=['rozlany','gotowy','pasy-ostrzegawcze','na-zamowienie']),
  cechy=['rozlany, jeden kolor, dziura po usuniętym wszczepie','gotowy wzór z katalogu','służbowe pasy widoczne w dymie i nocą','wzór przez cały bark w dwóch kolorach'],
  wyk=['sciezki','panel-skorny'], ubr=dict(zakrywa=['kurtka','dlugi-rekaw']),
  zawody=['scena','student','kucharz','ratownik','gosc-z-wieniawy'], partia='13', zr=['tusz-reaktywny'], powod='moda (ink/sellers.ink:158), w służbie widoczność')

E('lata-skory','Łata skóry','Skin graft','skora', rodzina='rysunek', nosnik='rysunek', miejsce='policzek, szyja, ramię, ciemię albo noga', gniazdo='bark', kosci=['jak skóra'], strona='dowolna',
  opis='Wymieniony płat 70–130 mm w odcieniu liczonym z karnacji osoby. Najtańszy i najbardziej ludzki znak zamożności. Wariant linia to dawna karta szwów.',
  staw='jak skóra', warianty=['płat 70–130 mm','linia: szew albo blizna 2–6 mm, tylko z 3 m'], wym=(130,90), traj=[0,0,0,0], pewnosc='rysunek', usuwa=0, z10='slabo', co10='obca plama na ramieniu albo policzku', atlas='128 × 128',
  par=dict(roznica_odcienia_stopnie=[4,1,0,0], brzeg=['kwadrat','owal','ciety','po-ciele'], szew_mm=[6,2,2,1], podklad_techniczny=[0,0,1,0]),
  cechy=['odcień o 3–4 stopnie inny, kwadratowy brzeg, ślady szycia','bliski odcień, brzeg owalny','szary podkład z numerem partii','odcień idealny, bez porów i zmarszczek, złota linia 1 mm'],
  wyk=[], ubr=dict(zakrywa=['kurtka','dlugi-rekaw']),
  zawody=['kucharz','bezrobotny','doker','ratownik','sprzedawca','emeryt','gosc-z-wieniawy'], partia='6b', zr=['lata-skory','szwy'], powod='oparzenie, operacja')

E('plytki-podskorne','Płytki podskórne','Subdermal plates','skora', rodzina='rysunek', nosnik='rysunek', miejsce='czoło, kość policzkowa albo obojczyki', gniazdo='skron', kosci=['jak skóra'], strona='środek albo para',
  opis='Cztery do siedmiu wypukłości 24–40 mm: przesunięte wierzchołki skóry o 2–3 mm i rysunek. Czyta się z cienia, więc czeka na głowę B i cieniowanie arkuszowe.',
  staw='jak skóra', wym=(120,40), traj=[0,0,0,0], pewnosc='relief istniejącej siatki', usuwa=0, z10='nie', drobiazg=True,
  par=dict(plytki=[5,6,4,4], rowne=[0,1,1,1], przeswit_metalu=[1,0,0,0], relief_mm=[3,3,3,2]),
  cechy=['nierówne, jedna prześwituje metalem','równe rzędy','kanciaste i symetryczne','układ jak rzeźba kości policzkowych, złota kropka przy każdej'],
  wyk=[], ubr=dict(zakrywa=['maska']),
  zawody=['ochroniarz','weteran','scena'], partia='14', zr=['plytki-podskorne'], powod='osłona, moda; subdermal_weave gracza')

# ---------- NOSZONE ----------
E('kostka-danych','Kostka danych','Data cube','noszone', rodzina='port', nosnik='bryla', miejsce='w gnieździe karku albo podstawy czaszki', gniazdo='kark', kosci=[N,H], strona='środek',
  opis='Kolorowy wtyk 44 × 58 mm z zawieszką: praca, nauka, muzyka. Bez gniazda nie istnieje.', wymaga=['porty-karku','wtyk-glowny'],
  staw='brak', wym=(58,44), traj=[90,80,70,40], pewnosc='szacunek', usuwa=0, z10='slabo', co10='kolorowy punkt na karku, tylko od tyłu', swiatlo='punkt 4 mm',
  par=dict(obudowa=['tasma','marka','numer','wisior'], smycz=[0,0,1,0], grubosc_mm=[26,24,22,8]),
  cechy=['owinięta taśmą','z marką','z numerem i smyczką 90 mm do kołnierza','płaski złoty wisior'],
  wyk=['obrecz-szyi'], ubr=dict(wyklucza=['kaptur','chusta','szal-golf'], wyciecie=['kurtka'], przesuwa=['dlugie-wlosy']),
  zawody=['student','technik-sieci','technik-tessen','kurier'], partia='6', zr=['kostka-danych'], powod='zmienia się z pracą i porą dnia')

E('pokrowiec','Pokrowiec na wszczep','Implant cover','noszone', rodzina='harmonia', nosnik='bryla', miejsce='na innej modyfikacji', gniazdo='jak element pod spodem', kosci=['jak element pod spodem'], strona='jak element',
  opis='Worek z folii na deszcz albo pokrowiec z dzianiny na chłód, +6–12 mm nad element, na poziomie 1 do 46 mm. Wyklucza światło elementu pod spodem.',
  wymaga=['ucho-modul','pokrywa-ciemienia','grzebien-chlodzacy','stelaz-plecowy','obrecz-szyi','reka-plytowa','reka-robocza','przedramie-bebnowe'],
  staw='nie przechodzi przez staw', warianty=['folia na deszcz','dzianina'], wym=(150,90), traj=[140,120,120,100], pewnosc='szacunek', usuwa=0, z10='tak', co10='żółty worek z trzema fałdami; dzianina słabo',
  par=dict(material=['reklamowka','folia-zolta','folia-z-odblaskiem','jedwab'], faldy=[4,3,3,1], sciagacz=['tasma','gumka','gumka','brak']),
  cechy=['za duża reklamówka z taśmą albo resztki włóczki','żółty pokrowiec albo kupny splot','daszek 30 mm, pasek odblaskowy i numer; dzianiny brak, bo zakazuje regulamin','jedwab z haftem, dopasowany do ubrania'],
  wyk=[], ubr=dict(wyklucza=['kaptur','czapka','chusta','helm']),
  zawody=['emeryt','doker','dostawca','sprzedawca','gosc-z-wieniawy'], partia='11b', zr=['oslona-deszczowa','pokrowiec'], powod='deszcz i zimny metal; „folia na implanty” (ink/m4-ulica.ink:161)')

E('laska-kula','Laska i kula','Cane and crutch','noszone', rodzina='ciegno', nosnik='bryla', miejsce='w dłoni, do ziemi', gniazdo='nadgarstek', kosci=['J_Bip_*_Hand'], strona='L albo P',
  opis='Przedmiot noszony, a nie wszczep: drążek Ø 26 mm, wysokość 860 mm, uchwyt w dłoni, guma na końcu. Potrzebuje własnej pozy, w której koniec stoi na ziemi i idzie w rytmie kroku. Chód jest wolniejszy, bez przerysowanego utykania.',
  staw='brak', warianty=['laska','kula łokciowa'], wym=(860,26), traj=[220,200,240,160], pewnosc='szacunek', usuwa=0, z10='slabo', co10='ukośna kreska od dłoni do ziemi', wymaga_silnika=True,
  par=dict(trzon=['rura','aluminium','aluminium','ciemne-drewno'], uchwyt=['tasma','tworzywo','tworzywo','zlota-glowica']),
  cechy=['rura z uchwytem z taśmy, bez obejmy','aluminiowa kula z obejmą 90 mm','wypożyczona, cztery nóżki 120 mm, numer kliniki','laska z ciemnego drewna ze złotą głowicą'],
  wyk=['dlon-plytowa','dlon-zebrowa','chwytak-trojpalczasty','hak-dwudzielny','gniazdo-barku','reka-robocza','reka-ciegnowa'], ubr=dict(zakrywa=[]),
  czynn=['ta ręka nie trzyma nic innego','poza chodu i stania do zrobienia w grze, bez niej karta nie wchodzi do tłumu'], zawody=['emeryt','weteran','gosc-z-wieniawy','bezrobotny','turysta'], partia='13b', zr=['dodane po krytyce'], powod='wiek, uraz, rehabilitacja')

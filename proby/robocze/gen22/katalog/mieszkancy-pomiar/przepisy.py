# 24 przepisy: dane + sprawdzenie reguł łączenia + tabele md
# mody: (kod, rozmiar D/S/d, poziom, strona, opis)
P=[]
def p(*a): P.append(dict(zip("id nazwa kto miejsce strefa wszczep stroj mody powod ubranie postawa znak".split(),a)))
p("M01","Operatorka suwnicy z numerem","kobieta, 44 lata, krępa, barki szerokie","Nabrzeże, sektor W-3, 6:00–17:00","docks",3,"S3",
 [("reka-bark/pancerna","D",3,"prawa","zamknięty granatowy bark, biały pas z numerem T-1186 na ramieniu"),("gniazdo-kark","d",3,"środek","złącze do kabiny pod kołnierzem")],
 "Zerwana lina suwnicy. Tessen zapłacił za rękę i dopisał ją do umowy: przy odejściu wraca do magazynu.",
 "Granatowa bluza robocza z prawym rękawem odpiętym na zamku wokół barku, jasny pas 80 mm przez pierś, kask przy pasie, ciężkie buty.",
 "Stoi szeroko, zdrowa ręka na pasie, proteza opuszczona i lekko odsunięta. Czynność: guard, w przerwie eat.",
 "25 m: granatowy blok na barku i biały pas. 10 m: numer jako biała plama. 3 m: starty lakier na łokciu.")
p("M02","Zwolniony doker z firmową ręką","mężczyzna, 58 lat, wysoki, wychudzony","Podzamcze, ławka przy pawilonie metra, 20:00–2:00","street",3,"S1",
 [("reka-lokiec/robocza","D",3,"lewa","granat Tessen, numer zeszlifowany do metalu, blokada serwisu na nadgarstku"),("szew-naprawczy","d",1,"lewa","pomarańczowa taśma i obcy sworzeń przy łokciu")],
 "Zmianę zabrał mu algorytm, ręki nikt nie odebrał. Serwis nie wznowi licencji, więc dwa palce już się nie zginają.",
 "Rozciągnięty brązowy sweter z lewym rękawem uciętym nad łokciem, robocze spodnie po firmie z odprutym pasem, wełniana czapka.",
 "Siedzi pochylony, łokcie na kolanach, zdrowa dłoń przykrywa nadgarstek protezy. Czynność: sit, smoke.",
 "25 m: ciemna, zgarbiona sylwetka z czapką i nierówną nogawką. 10 m: granatowe przedramię, które nie pasuje do ubrania. 3 m: zeszlifowany numer.")
p("M03","Kurierka dronów z biegową nogą","kobieta, 24 lata, szczupła, długie nogi","Deptak Krakowskie, 10:00–20:00","evening",2,"S2",
 [("noga-podudzie/sportowa","D",2,"prawa","szara łydka z pomarańczową klamrą, wymienna stopa ze sprężyną"),("skron-odbiornik","d",2,"lewa","płaski guzik za skronią do rozmów z dyspozytornią")],
 "Wypadek na skuterze w pierwszym miesiącu pracy. Spłaca nogę w ratach i zarabia na raty dzięki tej nodze.",
 "Turkusowa kurtka kurierska z krótkim rękawem, plecak na drona, szorty na prawej nodze i legginsy na lewej, jasne buty.",
 "Lekki krok, ciężar na przodzie stopy, głowa podniesiona do nieba, bo wypatruje drona. Czynność: idzie, w postoju phone.",
 "25 m: jednolita turkusowa góra z kwadratem plecaka i jasna łydka. 10 m: pomarańczowa klamra pod kolanem. 3 m: marka na łydce.")
p("M04","Nocna pielęgniarka z czujnikami w palcach","kobieta, 37 lat, średnia budowa","wyjście z metra przy Placu Litewskim, 5:00–7:00 i 20:00–22:00","evening",2,"S2",
 [("palce-3/wielozadaniowa","S",2,"prawa","kciuk, wskazujący i środkowy w szarej skorupie z miedzianymi opuszkami"),("ucho-sluchawka","d",2,"prawa","zamknięta perełka do odsłuchu serca")],
 "Szkło przecięło jej ścięgna trzech palców na dyżurze. Szpital wstawił palce, które mierzą tętno i gorączkę, i potrąca za nie z pensji.",
 "Miętowa bluza zabiegowa do bioder, spodnie w tym samym kolorze, białe buty, identyfikator na piersi, bluza z kapturem przewieszona przez ramię.",
 "Barki opuszczone ze zmęczenia, plecy proste, trzyma kubek zdrową dłonią. Czynność: lean, idzie powoli.",
 "25 m: czysta miętowa plama i białe buty. 10 m: identyfikator. 3 m: trzy szare palce z miedzią.")
p("M05","Technik sieci miejskiej","mężczyzna, 31 lat, niski, szeroki w barkach","skrzynki na Krakowskim, 22:00–5:00","evening",3,"S3",
 [("kark-listwa/robocza","S",3,"środek","trzy gniazda w listwie i krótki kabel do testera przy pasie"),("palec-sonda","d",3,"prawa","wskazujący z odkrytą końcówką pomiarową")],
 "Miasto płaci za wszczep, bo skrzynki stoją w wodzie i ręczny tester pada po tygodniu. Numer ZT ma w legitymacji i na karku.",
 "Szaroniebieska kurtka służbowa z niskim kołnierzem, jasny pas na plecach, spodnie z kieszeniami, latarka na czole.",
 "Kuca albo stoi bokiem do ściany, głowa pochylona, listwa na karku widoczna od tyłu. Czynność: terminal.",
 "25 m: jasny pas na plecach i światło na czole. 10 m: kabel z karku do pasa. 3 m: numer ZT-0932.")
p("M06","Kucharz przy woku","mężczyzna, 49 lat, tęgi","Alchemia, food hall, 10:00–23:00","market",2,"S2",
 [("dlon/robocza","S",2,"lewa","matowa szara dłoń z ceramicznym wnętrzem, bez drobnych szczelin, żeby dała się umyć"),("szew-naprawczy","d",1,"lewa","wymieniona płytka kłykcia w kolorze kości")],
 "Zapalił się olej. Wybrał dłoń kuchenną, bo na skórę do gorących garów nie było go stać, a tę można trzymać nad ogniem.",
 "Biała kurtka kucharska z podwiniętymi rękawami, czerwony fartuch (dodatek `apron` z gry), chustka na głowie.",
 "Stoi blisko lady, lewa dłoń na rączce woka, prawa macha łyżką. Czynność: cook, w przerwie smoke.",
 "25 m: biało-czerwone dwie plamy. 10 m: szara dłoń na tle białego rękawa. 3 m: przebarwienia od żaru.")
p("M07","Lekarka z Niecałej","kobieta, 59 lat, wysoka, siwy kok","Niecała, przed klinikami, 7:30–16:00","street",4,"S4",
 [("oko-soczewka","d",4,"prawe","tęczówka w jej kolorze z cienkim złotym pierścieniem"),("skron-linia","d",4,"prawa","złota linia 60 mm od kącika oka do włosów")],
 "Zaćma na jednym oku. Chirurg nie może sobie pozwolić na oprawę, której boi się pacjent.",
 "Perłowoszary żakiet do bioder i spodnie w tym samym kolorze, miękkie buty, żadnej torby.",
 "Prosto, broda poziomo, ręce splecione przed sobą, ludzie schodzą jej z drogi. Czynność: talk, idzie.",
 "25 m: jasna jednolita kolumna od szyi do butów. 10 m: nic poza strojem. 3 m: złota linia przy oku.")
p("M08","Adwokat, który nie wszczepia nic","mężczyzna, 52 lata, szczupły","Chopina w dzień, deptak 18:00–21:00","street",0,"S4",[],
 "Bronił w sprawach o dane z cudzych implantów. Od tamtej pory nosi mechaniczny zegarek i papierowy notes.",
 "Butelkowozielony garnitur bez krawata, żakiet zapięty wysoko, skórzana teczka trzymana pod pachą.",
 "Prosto, wolny krok, patrzy na ludzi, bo nie ma ekranu w oku. Czynność: idzie, sit z notesem.",
 "25 m: ciemnozielona kolumna z jasną koszulą pod szyją. 10 m: teczka. 3 m: gołe skronie i zegarek ze wskazówkami.")
p("M09","Doradczyni Kagami Kredyt","kobieta, 34 lata, średnia budowa","deptak, stolik przy klinice, 11:00–19:00","evening",3,"S3",
 [("obojczyk-plyta/pancerna","S",3,"lewy","biała płyta z perłowym szkłem i numerem KB-20418, świeci tylko podczas rozmowy"),("ucho-sluchawka","d",3,"lewa","ukryty odsłuch skryptu sprzedaży")],
 "Płyta potwierdza umowy głosem i tętnem klienta. Firma zdejmie ją w dniu wypowiedzenia.",
 "Biała góra firmowa z wycięciem na lewy obojczyk, granatowa spódnica nad kolano, jasny pas z logo, czyste półbuty.",
 "Otwarte dłonie, lekki skłon do przodu, uśmiech, stopy razem. Czynność: talk.",
 "25 m: biała góra, granatowy dół, poziomy jasny pas. 10 m: płyta przy szyi. 3 m: numer i logo.")
p("M10","Kolekcjonerka z Wieniawy","kobieta, 66 lat, drobna","deptak przed Centrum Kultury, 19:00–23:00","evening",4,"S4",
 [("reka-lokiec/porcelanowa","D",4,"prawa","porcelana ze złotymi spoinami, złoty kołnierz pod łokciem")],
 "Rękę zabrała jej choroba. Mogła mieć taką w kolorze skóry i odmówiła: skoro zapłaciła, niech wszyscy widzą.",
 "Kremowa tunika kończąca się na biodrach z rękawem do łokcia, kremowe spodnie, krótki czarny szal, złote kolczyki.",
 "Stoi w wolnym miejscu, porcelanowa dłoń uniesiona na wysokość pasa. Czynność: watch, talk.",
 "25 m: kremowa kolumna z czarnym szalem. 10 m: biała ręka jaśniejsza od twarzy. 3 m: złote spoiny.")
p("M11","Zbieracz z pchlego targu","mężczyzna, 71 lat, przygarbiony","Plac Zamkowy, koc z częściami, 7:00–15:00","street",1,"S1",
 [("noga-kolano/szkieletowa","D",1,"lewa","rura, dwa siłowniki z różnych nóg, stopa z twardej gumy"),("uchwyt-narzedzi","d",1,"lewa","zacisk na udzie na lutownicę")],
 "Nogę stracił w zakładzie na Zemborzycach, zanim go zautomatyzowali. Każdą część znalazł sam i każdą umie wymienić na chodniku.",
 "Dwie kamizelki jedna na drugiej, spodnie z lewą nogawką uciętą w połowie uda i podszytą, czapka z daszkiem, plecak z rurką.",
 "Siedzi na skrzynce z wyprostowaną lewą nogą, wstaje sprawnie, bez laski. Czynność: sell, sit.",
 "25 m: szeroka, warstwowa góra i cienka ciemna noga. 10 m: obca zielona część przy kolanie. 3 m: trzy różne kolory śrub.")
p("M12","Straganiarka z lupą","kobieta, 55 lat, tęga","Targ na Ruskiej, 18:00–2:00","street",1,"S1",
 [("palce-2/szkieletowa","S",1,"lewa","serdeczny i mały z dwóch różnych zestawów, jeden mosiężny, jeden ciemny"),("sprzet-lupa","d",1,"prawe","lupa zegarmistrzowska na zawiasie, zdejmowana")],
 "Palce przycięła jej roleta straganu. Wzięła dwa z własnego koca, bo i tak nikt ich nie chciał kupić.",
 "Pikowana kamizelka w kolorze rdzy na zielonym swetrze, fartuch z kieszeniami, wełniana chusta.",
 "Pochylona nad towarem, dłonie na widoku, bo nimi sprzedaje. Czynność: sell.",
 "25 m: rdzawa plama z chustą i światło straganu. 10 m: lupa nad okiem. 3 m: dwa palce z różnych zestawów.")
p("M13","Ochroniarz galerii","mężczyzna, 29 lat, wysoki, barczysty","Alchemia, parter i wejście z alei, 14:00–24:00","market",3,"S3",
 [("przedramie-plyty/pancerna","S",3,"oba","płyty na zewnętrznej stronie przedramion, skóra dłoni zostaje"),("skron-odbiornik","d",3,"prawa","łącze z kamerami galerii, czerwona kropka przy nadawaniu")],
 "Płyty dostał po trzecim nożu w tym samym roku. Należą do agencji i zdaje je po zmianie kontraktu.",
 "Czarno-granatowy mundur bez naszywek, krótki rękaw, jasny pas przez pierś, pas z radiem.",
 "Ręce skrzyżowane tak, że płyty są z przodu, stopy na szerokość barków. Czynność: guard.",
 "25 m: ciemny blok z poziomym pasem. 10 m: dwie jasne krawędzie płyt na piersi. 3 m: numer agencji AO-77.")
p("M14","Weteran z demobilu","mężczyzna, 61 lat, żylasty","Podwale i ławki przy straży, 9:00–18:00","street",3,"S2",
 [("noga-biodro/pancerna","D",3,"prawa","piaskowa wojskowa noga, numer zamalowany farbą do płotu"),("zebra-chlodzenie","d",2,"prawe","wąska kratka pod koszulą, dołożona później")],
 "Noga z wojska, po odejściu odkupiona za jedną trzecią ceny. Chłodzenie dołożył w serwisie, bo oryginalne jest dla żołnierza biegnącego.",
 "Wyprasowana oliwkowa koszula, spodnie z prawą nogawką rozpinaną na zamku do biodra, wypastowane buty.",
 "Prosto mimo wieku, prawa stopa pół kroku z przodu. Czynność: sit, talk.",
 "25 m: porządna oliwkowa góra i jasna gruba noga. 10 m: zamalowany prostokąt na udzie. 3 m: ślady pędzla.")
p("M15","Student cybernetyki","mężczyzna, 22 lata, chudy","Stare Miasto, schody przy Trybunale, 16:00–1:00","evening",1,"S1",
 [("skron-antena/wielozadaniowa","S",1,"lewa","moduł z drukarki 60 mm z krótką anteną i odkrytą płytką pod folią"),("port-zuchwa","d",1,"lewa","gniazdo z odzysku, zaślepione gumowym korkiem")],
 "Praca zaliczeniowa, którą zamontował kolega z roku. Dostał za nią czwórkę i infekcję.",
 "Za duża bluza z naszywką koła naukowego, podarte dżinsy, plecak z kablami, z lewej wygolone włosy.",
 "Siedzi po turecku na schodach nad deckiem, kolana wysoko. Czynność: sit, phone.",
 "25 m: szeroka bluza i kolorowy plecak. 10 m: kanciasty moduł na skroni. 3 m: gumowy korek na żuchwie.")
p("M16","Akrobatka spod Centrum Kultury","kobieta, 28 lat, umięśniona","plac przed Centrum Kultury, 12:00–19:00","evening",2,"S2",
 [("noga-podudzie/sportowa","D",2,"para","dwa sprężyste ostrza na jednej siatce, przemalowane przez nią w paski")],
 "Urodziła się bez stóp i od dziecka nosi zdejmowane protezy, wymieniane co dwa lata. Ostrza to jej wybór na scenę, na co dzień ma zwykłe stopy.",
 "Żółta koszulka bez rękawów, czarne legginsy ucięte pod kolanem, taśmy na nadgarstkach.",
 "Ciężar na przodzie, ciągle w ruchu, ręce otwarte do widzów. Czynność: perform_circus, dance.",
 "25 m: żółta plama i sprężysty profil nóg. 10 m: paski na ostrzach. 3 m: ręcznie malowany wzór.")
p("M17","Wodzirej karaoke","mężczyzna, 40 lat, pulchny","Rynek przed KARAOKE, 19:00–4:00","evening",2,"S2",
 [("gardlo-glosnik/wielozadaniowa","S",2,"środek","szara obręcz z siatką głośnika, miedziany pierścień, świeci słabo przy mówieniu")],
 "Rak krtani. Głos z katalogu był za poważny, więc kupił estradowy i zrobił z niego zawód.",
 "Fioletowa marynarka do bioder, różowa koszula rozpięta pod szyją, białe buty.",
 "Szeroki gest zdrowych rąk, broda uniesiona, żeby obręcz była wolna. Czynność: talk, perform_music.",
 "25 m: fioletowa plama z białymi butami. 10 m: ciemna obręcz na szyi. 3 m: siatka głośnika i marka.")
p("M18","Tatuażystka z tuszem reaktywnym","kobieta, 33 lata, średnia budowa","Alchemia, studio na parterze, 12:00–22:00","market",2,"S2",
 [("sciezki-przedramie","S",2,"oba","ciemne linie pod skórą, w nocy bladoturkusowe na najwyżej 5% powierzchni ręki"),("palec-sonda","d",2,"prawa","opuszka z igłą chowaną w obudowie")],
 "Własna reklama. Klient widzi na jej ręce, co dostanie, i jak to się starzeje.",
 "Czarna koszulka bez rękawów, wysokie szare spodnie, winylowy fartuch, czerwone włosy ścięte równo.",
 "Oparta o futrynę, przedramiona odwrócone na zewnątrz. Czynność: lean, talk.",
 "25 m: czarno-szare dwie plamy i czerwona głowa. 10 m: linie na obu rękach. 3 m: igła w palcu.")
p("M19","Mechanik skuterów z garażu","mężczyzna, 45 lat, krępy","Dolina Czechówki, garaże, 8:00–18:00","street",1,"S1",
 [("przedramie/robocza","D",1,"prawa","gruba tuleja z wymienną końcówką: klucz, imadło albo zwykły chwytak"),("szew-naprawczy","d",1,"prawa","aluminiowa łata na nitach z puszki po farbie")],
 "Kupił używane ramię magazyniera i przerobił końcówkę, bo dłoń kosztowałaby więcej niż garaż.",
 "Kombinezon rozpięty do pasa z rękawami zawiązanymi na biodrach, szara koszulka w plamach, chusta na głowie.",
 "Proteza oparta na siedzeniu skutera, ciężar na lewej nodze. Czynność: lean, terminal przy skuterze.",
 "25 m: rękawy zawiązane na biodrach i masywne przedramię. 10 m: klucz zamiast dłoni. 3 m: nity i napis z puszki.")
p("M20","Kierowca nocnego autobusu","mężczyzna, 56 lat, ciężki","Dworzec, stanowiska odjazdów, 21:00–5:00","street",2,"S3",
 [("kregoslup-segmenty/pancerna","D",2,"środek","sześć szarych segmentów od karku do łopatek z miedzianymi łącznikami"),("oko-soczewka","d",3,"lewe","firmowa soczewka z podglądem lusterek")],
 "Trzydzieści lat za kierownicą. Kręgosłup kupił sam na raty, soczewkę dał przewoźnik.",
 "Granatowa koszula przewoźnika z wycięciem na plecach zapinanym pod szyją, jasny pas na rękawie, kamizelka przewieszona przez krzesło.",
 "Siedzi bardzo prosto, obraca się całym tułowiem. Czynność: drink, smoke, stoi przy drzwiach.",
 "25 m od tyłu: jasna linia wzdłuż pleców na granacie. 10 m: segmenty. 3 m: znak przewoźnika.")
p("M21","Dłużniczka z darmowymi oczami","kobieta, 41 lat, drobna","boczna ulica przy PACHINKO, 21:00–4:00","nightlife",2,"S1",
 [("oko-oprawa/wielozadaniowa","S",2,"oba","płaskie szare oprawy wokół oczodołów z białą lampką zgody Kagami"),("port-kark","d",2,"środek","gniazdo odczytu, zaklejone plastrem")],
 "Wzrok wrócił jej za darmo w klinice Kagami. Zgodę podpisała, zanim mogła ją przeczytać.",
 "Cienka kurtka w kolorze śliwki z za długimi rękawami, sprany podkoszulek, klapki ze skarpetami.",
 "Ramiona zwinięte, kciukiem zasłania lampkę, gdy ktoś podchodzi. Czynność: idle, smoke.",
 "25 m: drobna sylwetka w workowatej kurtce. 10 m: dwie jasne kropki przy oczach. 3 m: plaster na karku.")
p("M22","Pasażerka po odrzucie","kobieta, 78 lat, niska","Podzamcze, przystanek, 6:00–12:00","street",0,"S1",[],
 "Dwa razy odrzuciła zastawkę sterowaną i wszczep ucha. Lekarz rozłożył ręce, ona wróciła do aparatu na baterię.",
 "Wełniany kardigan w kratę, spódnica nad kolano na grubych rajstopach, chustka, koszyk, zwykły aparat słuchowy w uchu.",
 "Drobny krok, koszyk na łokciu, zatrzymuje się, żeby pogadać. Czynność: carry_bag, talk.",
 "25 m: krata, chustka i koszyk. 10 m: beżowy aparat w uchu. 3 m: gładka blizna za uchem.")
p("M23","Przewodnik po Starym Mieście","mężczyzna, 36 lat, wysoki","Brama Krakowska i Rynek, 9:00–17:00","evening",0,"S2",[],
 "Turyści mają mapę w oku. On ma głos i pamięć, a gołe skronie traktuje jak szyld.",
 "Czerwona kurtka do bioder, beżowe spodnie, duża odznaka, złożony parasol jako znak grupy, megafon na pasku.",
 "Wyprostowany, parasol w górze, idzie tyłem do grupy. Czynność: talk.",
 "25 m: czerwona plama z uniesionym parasolem. 10 m: odznaka. 3 m: megafon z naklejkami.")
p("M24","Pianistka z ręką na miarę","kobieta, 47 lat, szczupła","Centrum Kultury i deptak, 17:00–24:00","evening",4,"S2",
 [("reka-bark/na-miare","D",4,"lewa","kolor skóry, złota opaska przy barku, zero szczelin na dłoni"),("szew-naprawczy","d",2,"lewa","fabryczny plaster serwisowy pod łokciem, bo oryginał kosztuje pensję")],
 "Rękę opłaciła zbiórka po wypadku tramwaju. Reszta życia została taka, jak była, więc nosi najdroższą rzecz na placu do zwykłej sukienki.",
 "Granatowa sukienka nad kolano bez rękawów, rozpinany sweter na ramionach, płaskie buty, futerał na nuty.",
 "Lewa dłoń wolna i chroniona, futerał w prawej, palce grają o udo. Czynność: idzie, sit.",
 "25 m: jednolita granatowa sukienka. 10 m: cienka złota opaska przy barku. 3 m: tania łata na równej skórze.")

W={"D":"duża","S":"średnia","d":"drobna"}
if __name__=="__main__":
  import sys,collections
  assert len(P)==24
  assert len({x["nazwa"] for x in P})==24
  err=[]
  for x in P:
    c=collections.Counter(m[1] for m in x["mody"])
    if c["D"]>1 or c["S"]>1 or c["d"]>2: err.append((x["id"],"za dużo",c))
    if c["D"] and c["S"]: err.append((x["id"],"D+S"))
    if (x["wszczep"]==0)!=(not x["mody"]): err.append((x["id"],"brak?"))
    if x["mody"] and x["mody"][0][2]!=x["wszczep"]: err.append((x["id"],"poziom"))
  print("błędy:",err,file=sys.stderr)
  C=collections.Counter
  print("wszczep",sorted(C(x["wszczep"] for x in P).items()),"strój",sorted(C(x["stroj"] for x in P).items()),
        "płeć",C(x["kto"].split(",")[0] for x in P),"rozmiar głównej",C(x["mody"][0][1] if x["mody"] else "-" for x in P),
        "kody",len({m[0] for x in P for m in x["mody"]}), sorted({m[0] for x in P for m in x["mody"]}),
        "strój≠wszczep",[x["id"] for x in P if x["wszczep"] and int(x["stroj"][1])!=x["wszczep"]],file=sys.stderr)
  for x in P:
    lv="brak" if x["wszczep"]==0 else str(x["wszczep"])
    print(f"### {x['id']}. {x['nazwa']}\n- **Kto i gdzie:** {x['kto']}; {x['miejsce']}. Poziom wszczepu: {lv}. Strój: {x['stroj']}.")
    if x["mody"]:
      print("- **Modyfikacje:** "+"; ".join(f"`{m[0]}` ({W[m[1]]}, poziom {m[2]}, strona: {m[3]}): {m[4]}" for m in x["mody"])+".")
    else: print("- **Modyfikacje:** brak.")
    print(f"- **Powód:** {x['powod']}\n- **Ubranie:** {x['ubranie']}\n- **Postawa:** {x['postawa']}\n- **Co widać:** {x['znak']}\n")

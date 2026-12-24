# Archiwum glitchy

Pełne wpisy naprawionych, odrzuconych i zdublowanych glitchy, przeniesione z [rejestru](glitches.md), który trzyma tylko otwarte sprawy (ADR-0054).

### G-2052 Ogłuszenie w trakcie ciosu albo kopnięcia NPC ucina klip w jednej klatce
- Ważność: S3 · Zasięg: NPC trafiony w czasie własnego ciosu
- Opis: startStagger w character-animation.ts zeruje rig.swing: dłoń strzelca przeskakuje 63-84 cm, głowa 17-52 cm. ADR-0125 „Przypadki brzegowe” chce wygaszenia jak przy zwykłym ciosie. Pomiar z weryfikacji 4b2b1, kopnięcie tak samo na main.
- Status: naprawione (24.12, 2057 scalony); wcześniej: w PR (#2057); wcześniej: w naprawie (fix/postawy-walki)
- Pakiet właściciela: engine (character-animation.ts)

### G-2051 Postawa pięści („Fight Idle”) unosi postać nad ziemię i przechyla ją w bok
- Ważność: S2 · Zasięg: graczka w TPP z pięściami; od ADR-0125 4b2b1 także NPC bez broni przed ciosem i po nim
- Opis: Klip fightIdle jest wypieczony bez hipsFrom stand, a poseFists nie stawia stóp na ziemi: kostki ok. 18 cm nad podłożem. U mężczyzn obrót postawy mnoży się z pochyleniem klipu stania i tułów leci w bok. W kucki stopy schodzą 4,6-5,6 cm pod ziemię. Arkusze ciosów z 23.12 (ganger, kaito, civilian).
- Status: naprawione (24.12, 2057 scalony); wcześniej: w PR (#2057); wcześniej: w naprawie (fix/postawy-walki)
- Pakiet właściciela: engine (clips/fist-clips.ts, tools/animations)

### G-2035 Klipy postoju idleM4 i idleM5 mają klatkę piersiową skręconą o 163–171 stopni względem przodu postaci
- Ważność: S2 · Zasięg: mężczyźni w postoju, m.in. Mori
- Opis: Pomiar na danych klipów przy karcie Moriego (ADR-0132 E3): klatka piersiowa obrócona o 163–171 stopni względem przodu postaci. Nieobejrzane w grze; do sprawdzenia, czy to układ osi w danych, czy widoczny skręt tułowia.
- Status: naprawione (24.12, 2057 scalony); wcześniej: w PR (#2057); wcześniej: w naprawie (fix/postawy-walki); wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- Widać na ekranie (23.12, arkusze ciosów 4b2b1): bez celowania tułów obrócony o 170 (idleM4), 162 (idleM5) i 76 stopni (idleM), z idleM4 i pistoletem postać wisi ok. 0,5 m nad ziemią. Ważność podniesiona do S2, naprawa razem z G-2051 i G-2052.

### G-2046 Test gps-tiles-session wrażliwy na obciążenie maszyny
- Ważność: S4 · Zasięg: testy packages/app, waitFor 1 s
- Opis: Padł w pierwszym biegu test:related przy obciążonej maszynie (H1 P3+P4), potem 3 z 3 zielone sam i w całym biegu. waitFor czeka 1 s zegara ściennego.
- Status: naprawione (23.12, 2052 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/app

### G-1972 Z ciasnej zatoki po włamaniu nie da się wysiąść mimo podpowiedzi
- Ważność: S3 · Zasięg: mały
- Opis: Autor G-1933 (22.12): w 4 z 8 aut w ciasnej zatoce po włamaniu gra pokazuje podpowiedź wysiadania, a Seki zostaje w środku (exitSide i roomFor w vehicle-system.ts). Paczka z G-1088, G-1085, G-1086 i ADR-0136 etapy 1 i 11. Test przyjęcia: wysiada przodem, tyłem albo obok sąsiedniego auta, gdy obie strony są zastawione.
- Status: naprawione (23.12, 2052 scalony); wcześniej: potwierdzone (22.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Weryfikator #2006 (22.12): potwierdzone w kodzie, canGetOut nie woła exitSide, więc podpowiedź nie zna zastawionych stron.

### G-1086 Droga do drzwi auta przechodzi przez sąsiednie zaparkowane auto
- Ważność: S4 · Zasięg: 7 z 1192 prób (auta 134, 145, 287)
- Opis: Dojście do drzwi (door-approach.ts, PR #1312) omija tylko obrys własnego auta; przy wolnym miejscu przy drzwiach droga wokół auta czasem przecina sąsiednie auto (sonda weryfikatora, 3.12). Bryły miasta też jej nie zatrzymują (różnica opisana w ADR-0097).
- Status: naprawione (23.12, 2052 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim (world/vehicle)

### G-1085 Na parkingu miejsce startu klipu wsiadania wypada w sąsiednim aucie
- Ważność: S3 · Zasięg: parkingi z miejscami obok siebie (249 aut)
- Opis: Punkt przy drzwiach, w którym klip wsiadania stawia Seki (1,24 m od bioder kierowcy w lewo), leży w obrysie auta na sąsiednim miejscu w 580 z 996 prób (sonda weryfikatora PR #1312, 3.12). Seki dochodzi do drzwi przez blachę sąsiada. Było tak przed #1312.
- Status: naprawione (23.12, 2052 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim (world/vehicle)

### G-1088 Seki przechodzi przez własne auto z fizyką
- Ważność: S3 · Zasięg: auta gracza zostawione w mieście
- Opis: Ciało Seki nie zderza się z bryłą auta z fizyką, które zostawiła (zauważone przy pracy nad G-1084, 3.12).
- Status: naprawione (23.12, 2052 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Audyt kodu 22.12 (ruch-swiat): ten sam brak sprawia, że roomFor nie widzi drugiego własnego auta i Seki wysiada w jego środku (sonda: 0,69 m od osi).

### G-1994 Komunikat „Autozapis” ze starej gry pojawia się w nowej
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: flush woła view.saved() po await bez sprawdzenia gry (packages/app/src/controllers/autosave-controller.ts:140), a reset (94-101) nie unieważnia trwającego zapisu. Nieodtworzone. Plan H1: etap P4.
- Status: naprawione (23.12, 2049 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1993 Bilet metra kupiony przy braku kafli stacji trafia do gry wczytanej w międzyczasie
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: tiles.bring(stop).then(ride) czyta sim() dopiero po dojściu kafli (packages/app/src/controllers/metro-controller.ts:114, 124); reset zwalnia kafle, ale nie unieważnia obietnicy (156-168). Poza kioskiem symulacja odrzuca bilet z toastem i dźwiękiem odmowy, przy kiosku pobiera opłatę i rusza (packages/sim/src/world/metro-ride.ts). Wąskie okno, nieodtworzone. Plan H1: etap P4.
- Status: naprawione (23.12, 2049 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1990 Spóźniony odczyt slotu podmienia grę po wyjściu do tytułu albo po starcie nowej gry
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: loadAsync po await bezwarunkowo woła restore (packages/app/src/controllers/save-controller.ts:170-178); quitToTitle unieważnia tylko ekran ładowania (session-flow.ts:92-98). Przyciski w death-screen.tsx:17, 20 i pause-menu.tsx:44 nie patrzą na busy. To samo start-save-controller.ts:37-48, które podczas zapisu nie ustawia busy. Okno to czas odczytu z IndexedDB. Nieodtworzone. Plan H1: etap P4.
- Status: naprawione (23.12, 2049 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1520 Efekt heat w rendererze nie włącza się po wczytaniu pościgu
- Ważność: S4 · Zasięg: gra wczytana z heat > 0
- Opis: packages/app/src/main.tsx:388 gameplayFx({kind:'heat'}) bierze heat tylko z HeatChanged, jak HeatHud przed G-1515; po wczytaniu pościgu efekt pewnie się nie włącza (niepomierzone). Podpowiedzi hints.ts/hint-sync.ts po wczytaniu raczej celowo bez zmian. Znalezisko G-1515.
- Status: naprawione (23.12, 2049 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: app
- Podział na paczki 22.12: naturalne miejsce naprawy to HudSync.reset (jak przy overdrive); #2001 już scalony, więc idzie razem z następnym zleceniem w tym pliku.

### G-2031 Hełm założony przy bliskiej kamerze nie zanika razem z postacią
- Ważność: S4 · Zasięg: mały
- Opis: bodyFade.onChange (packages/engine/src/renderer/babylon-renderer.ts:234) działa tylko przy zmianie wartości, więc siatki dodane w trakcie zanikania zostają pełne do następnej zmiany. Dotyczy każdego ubrania z dodatkami. Weryfikator #2035, z kodu.
- Status: naprawione (23.12, 2041 scalony); wcześniej: w PR (#2041); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine

### G-2030 Skaner nie podświetla włosów pod hełmem
- Ważność: S4 · Zasięg: mały
- Opis: Skutek uboczny G-2015: scanTargets w packages/engine/src/renderer/character-views.ts:431 oddaje model.meshes, a siatek włosów przyciętych do hełmu (-under, hair-under.ts) tam nie ma. Weryfikator #2035, z kodu.
- Status: naprawione (23.12, 2041 scalony); wcześniej: w PR (#2041); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: packages/engine

### G-2029 Hełm za duży na Kaito i wysokich postaciach, odstaje z tyłu głowy
- Ważność: S4 · Zasięg: mały
- Opis: Jeden rozmiar skorupy (1,3) dla wszystkich głów. Do zrobienia: rozmiar z obwodu głowy modelu. Autor G-2015, 23.12.
- Status: naprawione (23.12, 2041 scalony); wcześniej: w PR (#2041); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine

### G-2028 Chusta Kiku: włosy i czoło przebijają przez materiał
- Ważność: S4 · Zasięg: mały
- Opis: Ta sama klasa co G-2015 (hełm), do sprawdzenia, czy cięcie włosów z hair-under.ts załatwia też chustę. Autor G-2015, 23.12.
- Status: naprawione (23.12, 2041 scalony); wcześniej: w PR (#2041); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine

### G-2027 Czapka z wariantu wyglądu zostaje pod hełmem, daszek wystaje
- Ważność: S4 · Zasięg: mały
- Opis: packages/engine/src/renderer/model-variant.ts:192 zdejmuje pod ubraniem tylko plecak. Strażnik W-3 z czapką i hełmem ma obie rzeczy naraz. Autor G-2015, 23.12.
- Status: naprawione (23.12, 2041 scalony); wcześniej: w PR (#2041); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine

### G-2017 Palce dłoni wszystkich postaci są zawsze wyprostowane, choć klipy mają ich ruch
- Ważność: S2 · Zasięg: wszystkie postacie z modelami VRM, stanie, chód, bieg, rozmowa, siad
- Opis: Zgłoszenie użytkownika 22.12. Import klipów (tools/animations/src/import.ts, POINTS) bierze z dłoni tylko nasadę środkowego palca, resztę wyrzuca; character-animation.ts:135 relaxHands ustawia rig.fist na 0, a FingerCurl.apply(0) daje pozę bazową modelu, czyli proste palce. Pięść i chwyt broni działają, bo ustawia je silnik (0 do 1). Pomiar źródeł (suma zgięć palca wskazującego do małego): idle 52 do 99 stopni, chód 39 do 136, bieg 163 do 206, pełna pięść w silniku ok. 210. Modele mają po 30 kości palców z wagami.
- Status: naprawione (23.12, 2039 scalony); wcześniej: w PR (#2039); wcześniej: w naprawie
- Pakiet właściciela: engine

### G-2023 Pieniądze i lekarz od wszczepów noszą słowa z Cyberpunka (eddies, €$, ripperdoc)
- Ważność: S3 · Zasięg: globalny
- Opis: Teksty w i18n, dialogi, HUD, sklepy, metro i skaner mówią eddies i €$, a polskie raz eddies, raz kredyty. Decyzja użytkownika 22.12: złote (zł) i felczer (ang. sawbones). Klucze w kodzie i zapisy zostają.
- Status: naprawione (23.12, 2037 scalony); wcześniej: w PR (#2037); wcześniej: w naprawie
- Pakiet właściciela: packages/ui, packages/narrative, packages/app

### G-2015 Włosy przechodzą przez hełm
- Ważność: S3 · Zasięg: Seki w hełmie, każda kamera z zewnątrz
- Opis: Grzywka i czubek włosów zakrywają prawie całą skorupę hełmu, z przodu zostaje wąski pasek. Dotyczy dzisiejszego i nowego modelu. Naprawa: chować włosy powyżej brzegu hełmu, gdy jest założony. Naprawić przed E8s ADR-0132.
- Status: naprawione (23.12, 2035 scalony); wcześniej: w PR (#2035); wcześniej: potwierdzone
- Pakiet właściciela: engine
- Łatka gotowa: proby/gen22/stroj/talia-3/helm_po.diff (włosy cięte na brzegu hełmu, obwódka hełmu i kamizelki 6 mm). Czarne skupiska na skorupie 0 z 8 kątów, 24 testy loadout i garment-assets zielone. Brakuje własnego testu i sprawdzenia w ruchu i na innych postaciach. Niezależna od nowego modelu Seki.

### G-1968 Cudze trafienie alarmuje gangera przeciw Seki i zdradza jej położenie
- Ważność: S3 · Zasięg: średni
- Opis: strike.ts blow() i combat-system.ts ustawiają ai.alerted niezależnie od sprawcy, a ganger-perception.ts track() daje zaalarmowanemu bez kontaktu bieżące położenie Seki (lastKnown). Potrącony radiowozem ganger rusza na nią, choć jej nie widział, a jej późniejszy cios nie jest już napaścią. Decyzja użytkownika 22.12: cudze trafienie każe szukać tam, gdzie stoi (jak Short Circuit), jej własne alarmuje jak dziś. Test przyjęcia: ganger potrącony cudzym autem nie dostaje położenia Seki za ścianą. Robić po H3.
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: sim

### G-1967 Wybuch pomija pancerz i poziom trudności, gdy rani Seki
- Ważność: S3 · Zasięg: średni
- Opis: sabotage-loud.ts blast() odejmuje pełne obrażenia (do 60 HP); strzał i cios liczą pancerz oraz damageTaken (0,5 / 1 / 1,4, ADR-0066). Decyzja użytkownika 22.12: wybuch uwzględnia jedno i drugie, upadek zostaje stały na każdym poziomie. Test przyjęcia: ten sam ładunek na trzech poziomach i w ubraniu z pancerzem; upadek bez zmian. Robić po H3.
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: sim

### G-1966 Wybuch ładunku Seki rani i zabija pracowników W-3 bez napaści i morderstwa
- Ważność: S3 · Zasięg: średni
- Opis: sabotage-loud.ts blast() nie woła noteViolence, więc ofiara, która z nią nie walczyła, nie jest skrzywdzona (wronged) i death-system.ts nie zapisuje morderstwa; strzał do tej samej osoby zapisuje. Decyzja użytkownika 22.12: przestępstwo jak strzał, przy świadku. Test przyjęcia: pracownik hali zabity ładunkiem to napaść i morderstwo, strażnik w walce nie. Robić po H3 (dealDamage).
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: sim

### G-1969 Śmierć bez sprawcy obniża reputację Seki
- Ważność: S3 · Zasięg: średni
- Opis: death-system.ts:177 daje member-killed także przy lastHitBy === undefined, czyli gdy członka frakcji zabije auto, którego ona nie prowadzi. Komentarz obok mówi, że cudza śmierć nie idzie na jej konto. Decyzja użytkownika 22.12 (ostatni cios): bez spadku reputacji. reputation.test.ts:38-48 opiera się na pustym sprawcy, więc musi go podać. Robić razem z G-1964.
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: sim

### G-1172 Wybuch bez sprawcy w sabotage-loud zostawia stare lastHitBy
- Ważność: S3 · Zasięg: packages/sim sabotage-loud; zwłoki od cudzego ładunku
- Opis: Weryfikacja #1490 (k1490): ładunek bez sprawcy nie czyści lastHitBy celu, więc gdy Seki trafiła wcześniej ten cel, zwłoki po wybuchu dostają byPlayer=true. Zachowanie sprzed E1, ale od E1 byPlayer decyduje też o zgłoszeniu zwłok (body-watch) i heat
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: test sim: cel trafiony przez Seki, potem zabity cudzym ładunkiem bez sprawcy, ma zwłoki z byPlayer=false
- 22.12: ta sama luka w potrąceniu przez cudze auto, G-1964; wspólna naprawa przy dealDamage (H3, docs/plany/god-object-hunt-22-12.md).

### G-1964 Cel trafiony przez Seki, a dobity przez cudze auto, liczy się jako jej zabójstwo
- Ważność: S3 · Zasięg: ranny przechodzień albo wróg potrącony śmiertelnie przez ruch lub radiowóz
- Opis: kill() i blow() w packages/sim/src/world/vehicle/strike.ts:176-204 ustawiają lastHitBy tylko, gdy prowadzi Seki, a nikt go nie czyści. Po cudzym potrąceniu zostaje sprawca wcześniejszego trafienia, więc death-system.ts:165 zapisuje jej morderstwo, XP, reputację i styl walki. Ta sama klasa co G-1172 (wybuch). Ślad w kodzie potwierdzony przez orkiestratora, bez sondy. Naprawa razem z G-1172. Źródło: docs/plany/god-object-hunt-22-12.md (H3).
- Status: naprawione (23.12, 2034 scalony); wcześniej: w PR (#2034); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Decyzja użytkownika 22.12: liczy się ostatni cios. Cudze auto kasuje jej udział (sprawca i styl), bez morderstwa, doświadczenia i reputacji. Trafienie już martwego w tym samym kroku nie zmienia sprawcy. Robić po H3, razem z G-1172.

### G-2022 Skaner nosi nazwę marki z cudzej gry (KIROSHI), a gabinet wszczepów nazwę istniejącej firmy (NEUROTEK)
- Ważność: S3 · Zasięg: miejscowy
- Opis: scan.brand w packages/ui/src/i18n/{pl,en}/world.ts to KIROSHI · SKAN, marka z Cyberpunka 2077; komentarze w scanner.tsx i styles.css oraz test wave1-hud mówią to samo. NEUROTEK (shops-plan.ts, content.ts, sellers.ink) to według katalogu wszczepów zarejestrowany znak firmy medycznej. Propozycja: HITOMI · SKAN i SPLOT, gabinet wszczepów (splot nerwowy); sprawdzić oba w wyszukiwarce przed zmianą. Test: strażnik listy zakazanych nazw w tekstach gry.
- Status: naprawione (23.12, 2033 scalony); wcześniej: w PR (#2033); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: packages/ui, packages/sim, packages/narrative

### G-1985 Szum repulsorów aut gra dalej, gdy zegar gry stoi
- Ważność: S4 · Zasięg: pauza, dialog i czekanie przy autach na repulsorach
- Opis: Z kodu: audio.hover.set w pętli klatki packages/app/src/main.tsx:285 dostaje auta także przy stojącym zegarze. Klasa G-1876, której poprawka ucisza silnik i czujnik, ale nie repulsory.
- Status: naprawione (22.12, 2032 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: app, engine (audio)

### G-1984 Enter w oknie czekania zamyka też kartę rozliczenia kontraktu pod nim
- Ważność: S4 · Zasięg: karta rozliczenia na ekranie i otwarte czekanie
- Opis: Odtworzone przez autora paczki G-1951: nasłuch Entera w contract-card.tsx:104 nie sprawdza, czy nad kartą jest okno. Klasa G-1956.
- Status: naprawione (22.12, 2032 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: ui

### G-1983 Klawisz I otwiera menu postaci nad telefonem i nad oknem włamania
- Ważność: S3 · Zasięg: telefon albo breach otwarty, klawiatura
- Opis: Odtworzone przez autora paczki G-1951: dwa okna naraz, klasa G-1977 (cechy paneli w packages/app/src/panels.ts nie blokują menu).
- Status: naprawione (22.12, 2032 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: app, ui

### G-1982 Klawisz B w aucie trąbi i jednocześnie przełącza stację radia
- Ważność: S3 · Zasięg: jazda, klawiatura; każde użycie klaksonu
- Opis: Z kodu: horn: ["KeyB"] (packages/engine/src/input/keymap.ts:77) i RADIO_KEY = "KeyB" (packages/ui/src/radio/radio.tsx:7), oba działają za kierownicą. Klawisz jest w RESERVED_KEYS (menus/key-label.ts:63), więc gracz go nie przestawi. Potrzebny inny klawisz dla jednej z czynności. Znalezisko paczki G-1951.
- Status: naprawione (22.12, 2032 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: engine (input), ui
- Decyzja użytkownika 22.12: Radio na N, klakson zostaje na B. Złoty hash tylko za osobną zgodą.

### G-2006 Kaito rysuje się bez zapisu głębi
- Ważność: S3 · Zasięg: kaito.vrm i osiem wpisów obsady na tym pliku; widoczne na main
- Opis: kaito.vrm jako jedyny ma kolory wierzchołków, loader ustawia mu hasVertexAlpha i materiał nie zapisuje głębi: znikają włosy z przodu i tęczówki. Poprawka z próby: hasVertexAlpha = false przy wczytaniu w packages/engine/src/renderer/model-library.ts. Potwierdzone w pełnej grze przez niezależną kontrolę próby cieniowania (22.12).
- Status: naprawione (22.12, 2027 scalony); wcześniej: w PR #2027; wcześniej: zgłoszone (22.12, próba ADR-0132)
- Pakiet właściciela: packages/engine (renderer: model-library)

### G-2005 Dzieci mają sprężyny ciała z plików dorosłych
- Ważność: S2 · Zasięg: pula child i postacie Hina, Nao; widoczne na main
- Opis: Pliki mori.vrm i civilian.vrm mają grupy sprężyn J_Sec_*_Bust*, a spring-bones.ts liczy je dla każdej postaci, także dla dzieci ze skalą 0,74–0,76. Dzieciom i dzisiejszemu modelowi Seki sprężyny trzeba wyłączyć w kodzie, z testem na całą obsadę. Znalezione w kodzie, nieoglądane w grze.
- Status: naprawione (22.12, 2027 scalony); wcześniej: w PR #2027; wcześniej: zgłoszone (22.12, orkiestrator)
- Pakiet właściciela: packages/engine (renderer: spring-bones)

### G-493 Magentowe piksele na twarzy Seki i klamrze paska `kaito.vrm`
- Status: naprawione (22.12, 2027 scalony); wcześniej: w PR #2027; wcześniej: zgłoszone (7.11, budowniczy ADR-0076 etap 2)
- Ważność: S2 (22.12, wcześniej S4) · Zasięg: widoczna też na main; klucz ALPHATEST razy jasny teksel w ścieżce bez odcienia (etap 2 naprawił tylko ścieżkę TINT)
- Pakiet właściciela: packages/engine (renderer: toon-shader)
- 22.12: ta sama przyczyna trafia w twarz Seki: w podglądzie na prawdziwym rendererze (gen22/seki/arkusz_magenta.png) magentowe białka obu oczu, skóra głowy przy spince i na karku. Tęczówka i włosy w seki.vrm mają tryb MASK, a toon-shader.ts:318 maluje wycięte piksele na magentę i nic ich nie wycina. Próba z discard w kopii podglądu usunęła magentę. Do potwierdzenia w pełnej grze; naprawa razem z E0 ADR-0132 jako osobny commit.
- 22.12: magentowe oczy Seki potwierdzone w pełnej grze (gen22/cien/arkusz_rozmowa_gra.png, klinika i ulica). Naprawia to jedna linia discard.

### G-1295 police: restoreUnit po wczytaniu zapisu ustawia drzwi radiowozu inaczej niż w grze ciągłej, drzwi skaczą
- Ważność: S3 · Zasięg: wczytanie zapisu w trakcie akcji policji z załogą (v60, 5b2)
- Opis: Znalezisko 5b2 (13.12): packages/sim/src/world/police-save.ts:60 restoreUnit; drzwi (car.door, car.doorR, linia 89 z crewDoors) nie są zapisywane i po wczytaniu skaczą względem klipu załogi. Do potwierdzenia sondą zapis/wczytanie w środku wsiadania.
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone (13.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zapis i wczytanie w środku klipu drzwi: kąt drzwi po wczytaniu równy grze ciągłej w tym samym kroku

### G-1892 Policjant chwycony przy drzwiach radiowozu znika graczce z rąk
- Ważność: S4 · Zasięg: obezwładnienie w klipie wsiadania; 2 z 2 w sondzie
- Opis: standing() w police-crew.ts nie sprawdza incapacitated, klip leci dalej i usuwa postać (TakedownBroken: gone). Źródło: audyt kodu 22.12 (A4, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1294 police-crew: goalOf zmienia pasażerowi drzwi, więc wsiadający przechodzi na drugą stronę auta
- Ważność: S3 · Zasięg: radiowóz z załogą w akcji policji (ADR-0116 5b2)
- Opis: Znalezisko przy 5b2 (13.12): packages/sim/src/world/police-crew.ts:98 goalOf wybiera cel załoganta z drzwi, które zależą od stanu auta (car/parked), więc pasażer zmienia drzwi w trakcie dojścia. Do potwierdzenia sondą.
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone (13.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: pasażer radiowozu idzie do tych samych drzwi od startu do wsiadki, ziarna 3, 404, 17

### G-1868 Radiowóz obławy z jednym policjantem: strzelec z okna strzela, choć w aucie jest sam kierowca
- Ważność: S3 · Zasięg: pościg heat z radiowozem obławy W-3 z jednoosobową załogą
- Opis: Po ADR-0116 6h (załogi 2 i 1) radiowóz obławy z 1 osobą, który wejdzie w pościg heat, dostaje window-gunner, choć w środku siedzi tylko kierowca. Zgłosił autor 6h.
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 21.12 weryfikator 6h: warunki heat ≥ 2, auto drugie według id, graczka za kierownicą i strzelała; wprowadzone w 6h (PR #1993); waga według weryfikatora S4

### G-1896 Radiowóz z zabitą załogą wypuszcza nową po powrocie do pościgu
- Ważność: S4 · Zasięg: jednostka po remount zawrócona do pościgu; rozszerza G-1391
- Opis: crewIn usuwa leżących, crew jest puste, a crewOut na dismount tworzy pełną załogę. Źródło: audyt kodu 22.12 (A8, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1893 Strzał w radiowóz z załogą w środku na wezwaniu nie jest napaścią
- Ważność: S4 · Zasięg: etap engage, gdy załoga nie wysiadła, bo graczka jedzie
- Opis: policeCarsOf (police-shots.ts:43) uznaje engage bez wysiadłych za auto z martwą załogą. Naprawiać razem z G-1391 jedną funkcją „załoga w środku”. Źródło: audyt kodu 22.12 (A5, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1391 Radiowóz z martwą załogą po remount liczy się jako obsadzony i widzi graczkę
- Ważność: S3 · Zasięg: policja, wzrok załogi
- Opis: Jednostka, której cała załoga zginęła poza autem, po remount ma crew=[] (crewIn odrzuca leżących) i liczy się jako radiowóz z załogą w unitSees, crewWitness i police-shots: puste auto widzi graczkę i kradzieże. police-crew.ts:126-145, police-sight.ts:40. Z czytania kodu, bez sondy. Weryfikator ADR-0116 8a, 17.12.
- Status: naprawione (22.12, 2023 scalony); wcześniej: zgłoszone
- Pakiet właściciela: AI / NPC (sim/src/systems)
- Test przyjęcia: radiowóz z martwą załogą nie zgłasza kradzieży ani nie strzela

### G-1992 Wyjątek w Simulation.fromSnapshot zamyka panele starej gry, która zostaje na ekranie
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: closePanels stoi przed fromSnapshot (packages/app/src/session-flow.ts:111-112); błąd łapie dopiero loadAsync (save-controller.ts:181). Dotyczy ścieżki z gotowymi kaflami. Nie sprawdzono, czy walidacja dopuszcza taki zapis. Plan H1: etap P1.
- Status: naprawione (22.12, 2025 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1991 Uszkodzony stan ink w zapisie: symulacja już podmieniona, narracja stara, komunikat o nieudanym wczytaniu
- Ważność: S4 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: narrative.loadState idzie po replaceSimulation (packages/app/src/session-flow.ts:112-115), a walidacja sprawdza tylko, że to napis albo null (packages/persistence/src/validate.ts:112). Skrypt na inkjs potwierdził, że LoadJson rzuca dla {}, pustego napisu i starej wersji. Możliwe przy imporcie pliku i po zmianie biblioteki ink. Plan H1: etap P1.
- Status: naprawione (22.12, 2025 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1988 Ekran ładowania bez żadnego przycisku, gdy wczytanie padnie z innego powodu niż brak kafla
- Ważność: S3 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: Przy dociąganych kaflach wyjątek ze start() trafia do failed() (packages/app/src/controllers/loading-controller.ts:107-109), a tilesNamed (6) daje pustą listę dla błędu bez nazwy kafla. packages/ui/src/menus/loading-screen.tsx:35 pokazuje ponowienie i powrót do tytułu tylko przy niepustej liście. Zostaje F9 albo przeładowanie strony. Nieodtworzone. Plan H1: etap P1.
- Status: naprawione (22.12, 2025 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app, ui

### G-1987 Nowa gra po śmierci zaczyna się z otwartym telefonem albo włamaniem z poprzedniej gry
- Ważność: S3 · Zasięg: wczytanie, nowa gra, wyjście do tytułu
- Opis: startNewGame nie zamyka paneli (packages/app/src/session-flow.ts:62-72), a robi to wczytanie (111) i tytuł (95). phone i breach mają closesOnScreenChange: false (panels.ts:41-42), więc ekran śmierci ich nie zamyka (session-screen.ts:38). Przycisk: packages/ui/src/menus/death-screen.tsx:17. Gracz może panel zamknąć sam. Nieodtworzone. Plan H1: etap P1.
- Status: naprawione (22.12, 2025 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1881 Autozapis po błędzie zapisu gubi wyzwalacz i czeka do następnego interwału
- Ważność: S4 · Zasięg: autozapis przy błędzie zapisu
- Opis: autosave-controller.ts flush() przesuwa sinceTick przed wynikiem zapisu; błąd przy hidden() jest połknięty. Źródło: audyt kodu 22.12 (D1, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2019 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1878 Jeden błąd IndexedDB psuje zapisy i odczyty do przeładowania strony
- Ważność: S3 · Zasięg: przeglądarki zrywające połączenie w tle (Safari); do potwierdzenia na urządzeniu
- Opis: indexed-db-store.ts zapamiętuje odrzuconą obietnicę openDB (this.db ??=) i nie obsługuje terminated; lista slotów pokazuje brak zapisów. Źródło: audyt kodu 22.12 (Z3, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2019 scalony); wcześniej: zgłoszone
- Pakiet właściciela: persistence

### G-1857 Objazd auta graczki po PASS_AFTER nie sprawdza jezdni ani ruchu z przeciwka
- Ważność: S3 · Zasięg: ruch uliczny, auta graczki zaparkowane na pasie
- Opis: traffic-system.ts:742–747: objazd auta graczki poza rampami nie sprawdza onRoad ani ruchu z przeciwka (objazd wraku sprawdza oba). Od ADR-0133 P2b1 (PASS_ROOM 1 m) bok auta wychodzi poza jezdnię częściej: z lewej 7,9% punktów pasów zamiast 5,8%, z prawej 44% zamiast 37% (sonda statyczna weryfikatora, 4086 punktów). Do P2b2.
- Status: naprawione (22.12, 2016 scalony); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1895 Znalazca budzi nieprzytomnego przez strop, a znalazca bez drogi blokuje ciało dla innych
- Ważność: S4 · Zasięg: piętra i galerie; budzenie przez strop prawdopodobne
- Opis: near() w body-watch-system.ts:95 mierzy odległość tylko w poziomie; znalazca nie ma limitu czasu. Źródło: audyt kodu 22.12 (A7, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2015 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim/ai
- Paczka 1 (22.12): w naprawie, gałąź fix/g1889-straznik-bez-wyjscia.

### G-1890 Strażnik z tropem bez drogi zostaje podejrzliwy na zawsze
- Ważność: S3 · Zasięg: krok za ścianą, kamera, hak rozpraszający, znalezione ciało; sonda z dostawionym murem, miejsce w mieście niewskazane
- Opis: ganger-perception.ts:161: niezaalarmowany z lastKnown kończy trop tylko po dojściu na 1,5 m, limit GIVE_UP dotyczy zaalarmowanych. Szersza przyczyna G-935. Poprawka: limit czasu drogi do tropu. Źródło: audyt kodu 22.12 (A2, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2015 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim/ai
- Paczka 1 (22.12): w naprawie, gałąź fix/g1889-straznik-bez-wyjscia.

### G-1889 Po przegranej ochronie Oyajiego fala Hebi zostaje w walce na zawsze: nie odpuszcza graczki, a strzały przy niej nie są przestępstwem
- Ważność: S3 · Zasięg: zlecenie „ochrona” po śmierci Oyajiego (sonda); z kodu także zasadzka eskorty po śmierci Miki
- Opis: ai.victim zostaje po failContract; isEngaged (street.ts:57) i track (ganger-perception.ts:153) nie sprawdzają, czy ofiara żyje. Poprawka: liczyć pole tylko przy żywej ofierze albo zdjąć je w failContract. Źródło: audyt kodu 22.12 (A1, docs/plany/audyt-kodu-22-12-ai-policja.md).
- Status: naprawione (22.12, 2015 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim/ai
- Paczka 1 (22.12): w naprawie, gałąź fix/g1889-straznik-bez-wyjscia.

### G-1978 Klawisz B zmienia stację radia pod telefonem, czekaniem, przejazdem metra i ekranem końca
- Ważność: S4 · Zasięg: mały
- Opis: Z kodu, nieodtworzone (weryfikator H10, 22.12): ui/src/radio/radio.tsx:12 ma własną listę okien bez tych czterech. Paczka z poprzednim wpisem i G-1951. Test przyjęcia: B pod każdym oknem z packages/app/src/panels.ts nie zmienia stacji.
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: ui

### G-1977 Telefon i menu postaci otwierają się nad oknem czekania, a Enter pod nimi przewija czas
- Ważność: S3 · Zasięg: średni
- Opis: Weryfikator H10 (#2003, 22.12), na main tak samo, odtworzone w jsdom na prawdziwej sesji: T w oknie czekania otwiera telefon, zegar stoi; Esc zamyka oba okna, Enter przeskakuje godzinę, a telefon zostaje. I otwiera menu postaci, Enter pod nim też przeskakuje godzinę. W packages/app/src/panels.ts to wait.blocksPhone i wait.blocksMenus = false; ui/src/phone/phone.tsx:101 ma własną listę okien. Paczka z G-1951, G-1952, G-1955, G-1876, G-1877. Test przyjęcia: przy otwartym czekaniu T i I nic nie otwierają, a Enter działa tylko dla okna na wierzchu.
- Status: naprawione (22.12, 2017 scalony); wcześniej: potwierdzone
- Pakiet właściciela: app

### G-1956 Okno czekania: Enter na Anuluj czeka godziny
- Ważność: S4 · Zasięg: obsługa okna z klawiatury
- Opis: Nasłuch okna woła waitHours przy każdym Enter bez względu na fokus (packages/ui/src/wait/wait-panel.tsx:35). Sonda potwierdza. Źródło: audyt kodu 22.12 (U6, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: ui

### G-1883 Wczytanie zapisu pieszo w trakcie jazdy gra zgaszenie silnika i drzwi
- Ważność: S4 · Zasięg: wczytanie w aucie
- Opis: car-audio.ts odczytuje podmianę sesji jako wysiadanie. Źródło: audyt kodu 22.12 (D3, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app
- Paczka z G-1876 (22.12): ten sam CarAudio.frame w car-audio.ts; idzie w zleceniu „okna i HUD” po H10.

### G-1877 Ekran końca gry zostaje po F9, a jego zamknięcie kasuje prawdziwe zakończenie we wczytanej grze
- Ważność: S3 · Zasięg: wczytanie na ekranie końca gry
- Opis: closePanels() (session-screen.ts:67) nie zamyka endScreen; zamknięcie wpisuje seen:end_screen do wczytanej gry. Źródło: audyt kodu 22.12 (Z9, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1876 Silnik, pisk opon i czujnik parkowania grają w pauzie i na ekranie tytułowym
- Ważność: S3 · Zasięg: pauza albo wyjście do tytułu podczas jazdy
- Opis: main.tsx woła carAudio.frame w każdej klatce bez względu na ekran; w menu postaci zostaje ostatni dźwięk. Poprawka: gdy sesja nie działa, engine.set(null) i bez czujnika. Źródło: audyt kodu 22.12 (Z8, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1955 Premia kontraktu znika z HUD po wczytaniu
- Ważność: S4 · Zasięg: wczytanie w trakcie zlecenia z premią
- Opis: reset() daje contractBonus: null (packages/app/src/presenters/contract-cards.ts:29), choć premia w domenie dalej obowiązuje. Sonda: 120 przed zapisem, null po wczytaniu. Źródło: audyt kodu 22.12 (U5, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1952 Kiosk metra zostaje otwarty pod ostrzałem
- Ważność: S3 · Zasięg: gracz trafiony przy otwartym kiosku
- Opis: interruptDialogue() (packages/app/src/session-screen.ts:60) nie sprawdza metro.isOpen: symulacja przerywa rozmowę, a panel zostaje i gracz obrywa bez sterowania, aż sam go zamknie (wbrew ADR-0016). Sonda potwierdza. Poprawka: warunek z metro.isOpen. Źródło: audyt kodu 22.12 (U2, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1951 HUD: licznik RAM zostaje z poprzedniej gry po wczytaniu i nowej grze
- Ważność: S3 · Zasięg: każde wczytanie i nowa gra po zużyciu RAM
- Opis: HackingHud.reset() nie ustawia ram (packages/app/src/presenters/hacking-hud.ts:76), a symulacja po wznowieniu nie wysyła RamChanged. Na dotyku przy pełnym RAM i starym niskim liczniku droższe hacki są wyłączone do przeładowania strony. Klasa G-1515. Sonda: sim 8, HUD 1. Poprawka: ram z domeny w reset(). Źródło: audyt kodu 22.12 (U1, docs/plany/audyt-kodu-22-12-app-ui.md).
- Status: naprawione (22.12, 2017 scalony); wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1916 osm:fetch nie ponawia zerwanego połączenia
- Ważność: S4 · Zasięg: pobieranie map; 21.12 przepadło 1605 s
- Opis: fetch.ts:44 get() ponawia tylko odpowiedzi HTTP. Źródło: audyt kodu 22.12 (N9, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 2007 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1904 Cotygodniowe odświeżenie mapy od 14.11 nie otworzyło żadnego PR-a i nikt tego nie widzi
- Ważność: S3 · Zasięg: workflow map-refresh; 4 gałęzie map-refresh/* na origin bez PR-ów
- Opis: Repozytorium nie pozwala GitHub Actions otwierać PR-ów (5 przebiegów), jeden przekroczył godzinę, ostatni padł na G-1906. Żaden skrypt orkiestracji nie czyta wyniku. Poprawka: przełącznik w ustawieniach (użytkownik) i wynik ostatniego przebiegu w pnpm status. Źródło: audyt kodu 22.12 (N1, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 2007 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools, .github
- 22.12: użytkownik włączył przełącznik w ustawieniach repozytorium; odczytu przez API proxy nie pozwala, sprawdzi przebieg po naprawie G-1906.

### G-1907 Zerwane pobieranie OSM zostawia mieszankę starych i nowych dzielnic, a raport pisze „dane z repo”
- Ważność: S3 · Zasięg: osm:fetch i map-refresh; widać na gałęzi map-refresh/2026-12-14
- Opis: fetch.ts:114 i 234 zapisuje dzielnica po dzielnicy. Poprawka: katalog tymczasowy i podmiana po całym pobraniu. Źródło: audyt kodu 22.12 (N3, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 2007 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1906 map:refresh nie piecze terenu ani mapy, a tablice pieczenia są poza jego commitem
- Ważność: S3 · Zasięg: każde odświeżenie zmieniające teren pod mostem; padło 21.12 w osm:props
- Opis: steps.ts ma tylko osm-build i osm-props; WATCHED_DIRS i paths nie obejmują tablic, które zna merge-main.sh. Poprawka: jedna lista kroków i tablic z map-przelicz. Źródło: audyt kodu 22.12 (N2, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 2007 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1934 Wsiadanie z drabiny zostawia wspinanie: po wysiadce Seki nie chodzi ani nie skacze
- Ważność: S3 · Zasięg: auto do 2,4 m od drabiny; przy ulicy jest jedna (pawilon Alchemii), dojazdu autem nie sprawdzono
- Opis: boarded() nie kasuje climb, a ladder-system.ts:194 wraca przed jego obsługą, gdy żadna drabina nie jest wczytana. Ta sama poprawka co przy podciąganiu na auto (R1). Źródło: audyt kodu 22.12 (R2, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: naprawione (22.12, 2006 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1933 Wsiadanie w trakcie podciągania na auto cofa Seki po wysiadce na miejsce sprzed jazdy
- Ważność: S2 · Zasięg: klawisz akcji w 0,5 s podciągania na zaparkowane auto; po dłuższej jeździe skok przez miasto z pominięciem ścian (sonda: 20 m)
- Opis: boarded() (vehicle-system.ts:281) nie kasuje player.mantle, które czeka zamrożone przez jazdę. Poprawka: kasować mantle i climb, jak metro-ride.ts:28. Źródło: audyt kodu 22.12 (R1, docs/plany/audyt-kodu-22-12-ruch-swiat.md).
- Status: naprawione (22.12, 2006 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1965 main-check zgłasza czerwony main, gdy test padł z braku pamięci albo czasu na przeciążonej maszynie
- Ważność: S3 · Zasięg: średni
- Opis: Po scaleniu #1991 (22.12 09:16) main-check dał kod 12: dwa testy vehicle-glass-plates po 33 i 22 s przy limicie 20 s i dwa procesy zabite SIGKILL (dmesg: brak pamięci w cgroup) przy obciążeniu 65 na 4 rdzeniach. Ten sam plik osobno 10/10, w CI najwolniejszy test 3,7 s. Fałszywy alarm wstrzymuje scalanie. Propozycja: przekroczony czas albo SIGKILL to wynik nierozstrzygnięty (kod 13), powtórka samych takich plików w jednym procesie, a dopiero jej porażka to czerwony main; prawdziwa asercja zostaje kodem 12 od razu. Strażnik: test main-check na atrapie z asercją, przekroczonym czasem i SIGKILL.
- Status: naprawione (22.12, 2009 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools
- Drugi raz 22.12 po #2002: alchemia-ramp-pass.test.ts przekroczył 20 s przy obciążeniu ok. 20 na 4 rdzeniach; osobno 6/6, cały plik 27 s, w CI #2002 zielony. Main bez błędu.

### G-1046 Wczytanie zapisu z przejazdu metrem nie pokazuje wagonu
- Ważność: S4 · Zasięg: lokalnie: wczytanie w trakcie przejazdu metrem
- Opis: Sim trzyma domain.metro.ride i parkuje gracza, ale po wczytaniu clear() zdejmuje widok wagonu, a MetroDeparted nie przychodzi ponownie: renderer pokazuje ulicę aż do MetroArrived. Stan sprzed #1202.
- Status: naprawione (22.12, 1359 scalony); wcześniej: zgłoszone (30.11, weryfikator #1202)
- Pakiet właściciela: packages/app (sesja, metro)
- Test przyjęcia: packages/app/test: wczytanie zapisu z przejazdu pokazuje wagon (setMetroRide)
- 30.11, orkiestrator: w obecnej grze nieosiągalne: canSave (controllers/compose.ts:202) blokuje zapis ręczny i autozapis przy travel.metro.riding, więc zapis z przejazdem może pochodzić tylko ze starego zapisu (migracja v11->v12, „a metro ride goes on”). Niski priorytet; poprawka tylko razem z inną zmianą wczytywania.
- Sprawdzone w kodzie 22.12 przed zamknięciem: reset() w packages/app/src/controllers/metro-controller.ts bierze domain.metro.ride i przez resume/board woła render.setMetroRide z resztą sekund. Test packages/app/test/metro-load-session.test.ts to dokładnie test przyjęcia (zapis po 2 s jazdy, wczytanie, wagon z 5 s reszty).

### G-1314 Broń (vE3b): letFall ogłuszonego, potem zabitego zostawia broń jako sam obraz; u egzekutora dubluje strzelbę z torby
- Ważność: S4 · Zasięg: packages/engine/src/.../character-views.ts:130 letFall
- Opis: Z vE3b (E3 cz.1): ogłuszony, a potem zabity NPC zostawia broń jako sam obraz (letFall), u egzekutora dubluje to strzelbę z torby.
- Status: naprawione (22.12, 1744 scalony); wcześniej: zgłoszone (16.12)
- Pakiet właściciela: packages/engine
- Test przyjęcia: ogłuszony, potem zabity egzekutor: jedna strzelba (z torby), bez obrazu-duplikatu
- Sprawdzone w kodzie 22.12 przed zamknięciem: move() w packages/engine/src/renderer/character-views.ts:284 woła letFall tylko przy !was.unconscious; test w packages/engine/test/fallen-weapons.test.ts:83 (ogłuszony, potem zabity: 0 broni) jest na gangerze, nie na egzekutorze. Gałąź despawn bez tego warunku nie grozi: death-system.ts zostawia ciało każdej postaci poza ukrytymi, więc śmierć idzie przez move().

### G-1693 Niedopałki i kubek przy kocu straganu Placu Zamkowego 1–5 mm pod brukiem (wyjątek OFF_RULE)
- Ważność: S4 · Zasięg: Plac Zamkowy, stragan rd-pz-stall 752,4/281,1
- Opis: PR #1903 (G-1517): koc Placu Zamkowego wyłączony z kontroli scene-models-paving (OFF_RULE), bo ślad obejmujący niedopałki i kubek łamie próg zwisu G-1507 (8,3 cm przy 8,0). Drobiazgi wokół koca leżą 1–5 mm pod brukiem. Do rozdzielenia śladu koca i drobiazgów.
- Status: naprawione (22.12, 1903 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Sprawdzone w kodzie 22.12 przed zamknięciem: Niedopałki i kubek to osobny model rd-pz-butts (draped) kładziony na surfaceY: buttsOf w packages/sim/src/content/plac-zamkowy-detail.ts:75. Wyjątku OFF_RULE nie ma już w kodzie, a packages/engine/test/plac-zamkowy-blanket.test.ts sprawdza każdy wierzchołek drobiazgów nad brukiem.

### G-1111 Basen W-3: grunt jazdy to dno (-31,56 m), nie lustro wody (-30,6 m)
- Ważność: S4 · Zasięg: basen W-3 przy Nabrzeżu; pojazdy zawisu (ADR-0116, od etapu 3)
- Opis: W basenie W-3 woda to blok na -30,6 m nad wykopanym dnem -31,6 m. driveHeightAt zwraca dno (-31,56 m), a waterAt zwraca fałsz, więc radiowóz zawisu (ADR-0116) zanurzyłby tam gondole w wodzie i nie dostałby tarcia jak nad wodą. Nad Bystrzycą jest dobrze: driveHeightAt daje lustro wody (-30,57 do -30,67 m) i waterAt prawdę. Dziś nic w grze nie jeździ zawisem, więc gracz tego nie widzi; ważne od etapu 3 (przejęcie radiowozu) i dla patroli NPC. Znalezione przy ADR-0116 etap 1 (#1373), potwierdzone przez weryfikatora.
- Status: naprawione (22.12, 1470 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim (content/lublin/roads, worldGround)
- Sprawdzone w kodzie 22.12 przed zamknięciem: OPEN_WATER z W3_BASIN_WATER w packages/sim/src/world/drive-surface.ts:41: driveHeightAt daje lustro -30,6 m, a overWater (waterAt pojazdu) prawdę nad basenem. Test w packages/sim/test/hover-lublin.test.ts od linii 128; to samo co zamknięty G-1141.

### G-957 Donice przy filarach arkad na placu C5 bez bryły
- Ważność: S4 · Zasięg: plac C5 Alchemii, donice (397,22; −2,55) i (402,92; −2,55) na podium −0,64
- Opis: Przegląd kuratora PR #816: dwie donice przy filarach arkad rysowane bez bryły, gracz przez nie przechodzi (zasada rysunek i bryła o tym samym kształcie). Donica przy x 397,22 stoi środkiem na filarze 2; drzwi NIGHT SILK i tak są za filarem, przęsło zwęża się z 2,10 do 1,88 m, wyjście z lokalu zostaje (sprawdzić test alchemia-front-rooms po zmianie).
- Status: naprawione (22.12, 1248 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (content/alchemia front-plaza)
- Sprawdzone w kodzie 22.12 przed zamknięciem: plazaCafeSolids (packages/sim/src/content/alchemia/front-plaza-cafe.ts:279) daje bryły donic przez modelBoxes i solidPrisms. Test alchemia-props-bodies.test.ts sprawdza na placu trzy pierwsze donice, w tym obie z wpisu (397,22 i 402,92; -2,55). Położenie donicy 397,22 na filarze 2 zostało bez zmian, wpis podaje je jako okoliczność.

### G-641 Po utknięciu ganger planuje z tego samego pola i bez kroku w bok
- Status: naprawione (22.12, 647 scalony); wcześniej: zgłoszone (12.11, naprawiacz G-625; potwierdzone w kodzie)
- Ważność: S4 · Zasięg: `ganger-walk.ts:157` `if (p && !p.plan && this.unsticking())`: gdy raster nie zgadza się z ruchem, ponowny plan daje tę samą drogę i ganger stoi bez końca zamiast spróbować prostej drogi albo kroku w bok
- Pakiet właściciela: packages/sim (systems/ai)
- Sprawdzone w kodzie 22.12 przed zamknięciem: checkProgress w packages/sim/src/systems/ai/ganger-walk.ts zachowuje nowy plan tylko wtedy, gdy jego krok różni się od poprzedniego o więcej niż SAME_STEP; inaczej plan = null i moveTowards robi krok w bok. Test w packages/sim/test/under-deck-ai.test.ts.

### G-640 Raster AI bierze koniec niskiego pomostu za płaski teren
- Status: naprawione (22.12, 490 scalony); wcześniej: zgłoszone (12.11, naprawiacz G-625; potwierdzone w kodzie)
- Ważność: S3 · Zasięg: `ledgesOf` liczy uskoki pomostu tylko w oknie ze schodami (`steering.ts:313` `const ledges = base && flight ? ledgesOf(...) : null;`, warunek w `:266`); w doku przy (2477,2; 407,8) teren −27,24, pomost −26,88 (`onLowDeck`), uskok 0,37 m, którego ruch nie pokonuje, a raster widzi płasko; ganger w pościgu przy dokach może tam utknąć; rodzina G-339
- Pakiet właściciela: packages/sim (systems/ai)
- Sprawdzone w kodzie 22.12 przed zamknięciem: packages/sim/src/systems/ai/nav-raster.ts:448 liczy ledgesOf w każdym oknie z pomostem (decksIn), nie tylko przy schodach, a próg LEDGE to 0,35 m, więc uskok 0,37 m jest ścianą. Moja próba rastra w doku przy (2477; 408) zaznaczyła 60 komórek krawędzi pomostu. Ruch wchodzi też teraz na pomost do 0,45 m (bank.ts, #655).

### G-364 Cywil napiera w miejscu na stojącą postać, bo sonda ucieczki nie widzi postaci
- Status: naprawione (22.12, 1280 scalony); wcześniej: zgłoszone (6.11, naprawiacz G-328)
- Ważność: S4 · Zasięg: ziarno 11, przechodzień 1002001, gracz (−2; 0): napiera na NPC `fixer` (id 287, ok. (317; −99,8)), prędkość 3,4 przy stałej pozycji · Koszt: średni
- Pakiet właściciela: packages/sim (`systems/ai`)
- Sprawdzone w kodzie 22.12 przed zamknięciem: standingNear i clearAim w packages/sim/src/systems/ai/flee-pursuit.ts:123-175 (#1278) prowadzą uciekającego wokół stojących postaci; komentarz opisuje dokładnie to miejsce (ziarno 11, fixer przy 317; -99,8). Od #1280 ta droga jest domyślna (FLEE_DESCENT = true, simulation.ts:89). Test flee-standing-passerby sprawdza samo wykrywanie stojących; przechodnie tła są pomijani celowo.

### G-1307 Policja: rowSpot (pamięć miejsca postoju) nie jest odtwarzana po wczytaniu zapisu
- Ważność: S4 · Zasięg: rowSpot w radiowozach po wczytaniu (packages/sim/src/world/police-save.ts)
- Opis: Z v1742c/d (#1742): rowSpot jest pamięcią miejsca postoju radiowozu, po wczytaniu zapisu ginie i radiowóz wybiera nowe miejsce.
- Status: naprawione (22.12, 1742 scalony); wcześniej: zgłoszone (16.12)
- Pakiet właściciela: packages/sim
- Test przyjęcia: zapis i wczytanie w trakcie dojazdu: ten sam rowSpot po wczytaniu
- Sprawdzone w kodzie 22.12 przed zamknięciem: rowSpot(path, at) w packages/sim/src/world/police-row.ts:41 liczy miejsce wyłącznie z drogi i metra na niej, SPOTS to tylko pamięć podręczna wyniku, a drogę zapisuje i odtwarza police-save.ts, więc po wczytaniu wynik jest ten sam. Tak było już w #1742. Osobnego testu na rowSpot po wczytaniu nie ma; police-save.test.ts porównuje tylko przebieg jednego radiowozu przez 600 kroków.

### G-1397 police-call-system.ts blisko limitu 500 linii (491)
- Ważność: S4 · Zasięg: code-health
- Opis: Po ADR-0116 8b police-call-system.ts ma 491/500 linii; następny etap policji musi go podzielić. Weryfikator 8b, 17.12.
- Status: naprawione (22.12, 1804 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: plik podzielony, każdy poniżej 450 linii
- 8c2 (17.12): podział crime-system → crime-report.ts (345+153), police-call-system → police-answer.ts (397, po 8c2 416); nowy etap policji znów blisko progu 450.
- Sprawdzone w kodzie 22.12 przed zamknięciem: Plik podzielony: packages/sim/src/systems/police-call-system.ts ma 441 linii, police-answer.ts 120, crime-system.ts 362, więc każdy jest poniżej progu 450 z testu przyjęcia. Zapas do progu to tylko 9 linii.

### G-534 Auto pojawia się tuż przy graczu poza jego widokiem i go spycha
- Status: naprawione (22.12, 812 scalony); wcześniej: zgłoszone (8.11, weryfikator #399)
- Ważność: S4 · Zasięg: `comeAndGo` nie ma minimalnej odległości od gracza; przykład: ziarno 77, ruch high, 11:00, gracz (413,25; −13,5), yaw 0: `alchemia-p1:in` pojawia się w kroku 1 przy (412,96; −13,72) i spycha gracza; najpewniej dotyczy też tras miasta (niesprawdzone)
- Pakiet właściciela: packages/sim (ruch aut)
- Sprawdzone w kodzie 22.12 przed zamknięciem: admit w packages/sim/src/systems/traffic-system.ts:562 odrzuca miejsce, gdy clearOfBodies (:636) widzi ciało w obrysie auta z marginesem albo na jego drodze hamowania; działa na wszystkich trasach, także w pierwszym kroku (fresh). Test packages/sim/test/traffic-appear-bodies.test.ts (G-951).

### G-1547 Plan pasów po metrze do Nabrzeża i z powrotem różni się od startowego po imporcie Chopiny
- Ważność: S4 · Zasięg: engine: lane-planner
- Opis: Test lane-planner „plans the same lanes after the metro to Nabrzeże and back” pada na gałęzi lublin-chopina; pierwszy test po zmianie liczb przechodzi. Do diagnozy.
- Status: naprawione (22.12, 1881 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- Diagnoza 18.12 (chopina-fix 16a40705): planer liczy dobrze; test robił stałe 30 synchronizacji, powrót z Nabrzeża z Chopiną potrzebuje 32. Pętla do braku nowych chunków (max 100), oczekiwania bez zmian.
- Sprawdzone w kodzie 22.12 przed zamknięciem: packages/engine/test/lane-planner.test.ts:85-107: pętla synchronizuje do braku nowych chunków (limit 100) zamiast stałych 30, oczekiwania planu bez zmian. Diagnoza w rejestrze: wadliwy był test, planer liczył dobrze. Testu nie uruchamiałem.

### G-1555 Bariera n4396149267 w Chopinie 0,4 m za brzegiem chunka
- Ważność: S4 · Zasięg: Chopina, chunk chopina-0-0, (-500,4; -94,3)
- Opis: barriers.test.ts pada na gałęzi lublin-chopina: bariera leży 0,4 m za brzegiem chunka przy progu 0,02 (zachodni brzeg mapy x -500). Znalezione przy naprawie G-1545/G-1547.
- Status: naprawione (22.12, 1881 scalony); wcześniej: częściowo (18.12, poprawka na gałęzi chopina-fix, bez PR); wcześniej: w naprawie (18.12, gałąź chopina-fix); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 naprawione na gałęzi chopina-fix (e0a610c3): chunkBarriers przycina otwory (furtki, szlabany) do prostokątów dzielnic, słupek poza mapą na brzeg; zmieniła się tylko furtka n4396149267 (−500,4 → −500,0). Dowód pada/przechodzi. Wejdzie z PR Chopiny.
- Sprawdzone w kodzie 22.12 przed zamknięciem: onMap i chunkBarriers w tools/osm-import/src/barriers.ts:338-358 przycinają otwór do mapy, test tools/osm-import/test/barriers.test.ts:172. W danych packages/app/public/map/-2_-1.chunks.json furtka n4396149267 zaczyna się na x -500 (było -500,4).

### G-1823 Auto po włamaniu stoi na biegu wstecznym, na postoju świeci lampa cofania
- Ważność: S4 · Zasięg: każde auto przejęte włamaniem, do pierwszego wciśnięcia gazu
- Opis: Po włamaniu do zaparkowanego sedana stan auta ma reversing = true przed jakimkolwiek klawiszem, więc lampa cofania z ADR-0134 E4 świeci na postoju. Znalezione przy specu e2e own-car-lamps (gałąź feat/adr-0134-e4-auto-graczki, 20.12); przyczyny w sim nie sprawdzano. Kierunek: auto przejęte startuje na biegu do jazdy w przód albo na luzie.
- Status: naprawione (22.12, 1983 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Sprawdzone w kodzie 22.12 przed zamknięciem: Ten sam błąd co zamknięty G-1841. endAct (packages/sim/src/systems/vehicle-system.ts:308) zeruje pedały i zdejmuje wsteczny, a automatic (world/vehicle/drivetrain.ts) nie bierze wstecznego przy zaciągniętym ręcznym; test packages/sim/test/vehicle-gear-on-entry.test.ts sprawdza bieg po włamaniu bez klawisza.

### G-1144 Auto ruchu po RESYNC ląduje na oczach gracza
- Ważność: S3 · Zasięg: każdy pas ruchu; po follow także radiowozy Tessenu (ADR-0116 etap 4, PR #1444)
- Opis: drive() w traffic-system sprawdza watched() tylko dla obecnej pozycji auta, nie dla miejsca lądowania lanePose(lane, tt.s); auto daleko za rozkładem przeskakuje w miejsce widoczne dla gracza (pop-in).
- Status: naprawione (22.12, 1514 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Sprawdzone w kodzie 22.12 przed zamknięciem: mayLand w packages/sim/src/systems/traffic-system.ts:669-675 sprawdza watched w miejscu startu i lądowania; dla radiowozu radiusOf daje PATROL_RADIUS. Pilnuje test traffic-resync-landing (skoki na oczach gracza 1,1,1 -> 0,0,0).

### G-1833 Cztery trójkąty nosa radiowozu w zakresie szkła
- Ważność: S4 · Zasięg: radiowóz, zbliżenie veh-*-hi, ADR-0131
- Opis: Radiowóz ma w zakresie glass 4 trójkąty o łącznej powierzchni 14 cm² na nosie (z 2,25 m, y 1,18 m, krawędź UV regionu tylnej szyby, city_vehicle_hover_table.REGIONS) z odcieniem 0,25; po etapie 3b staną się przezroczyste. Znalezisko weryfikatora ADR-0131 3a (20.12).
- Status: naprawione (22.12, 1991 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools
- Sprawdzone w kodzie 22.12 przed zamknięciem: tools/city_vehicle_glass.py bierze szyby radiowozu tylko za nose 2,0 m (przód 192 -> 188 trójkątów). Test vehicle-glass-range.test.ts:95 czyta plik veh-tessen-hi.glb i sprawdza, że 4 trójkąty nosa są poza zakresem glass.

### G-1617 Tablica ortho-widths.generated.ts nieaktualna na main (brak dróg Niecałej)
- Ważność: S4 · Zasięg: packages/sim lub tools (orto:widths), cały Lublin
- Opis: orto:widths --check na origin/main kończy się kodem 1: tablica szerokości z ortofoto nie zawiera dróg Niecałej (#1843). widths.test działa tylko z lokalną pamięcią orto, CI go pomija, więc main jest zielony. Poprawka: pnpm orto:widths i map:przelicz na gałęzi z main; zmieni szerokości ulic Niecałej. Znalezione przy scalaniu #1844.
- Status: naprawione (22.12, 1935 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools (orto)
- Sprawdzone w kodzie 22.12 przed zamknięciem: Tablica tools/osm-import/src/ortho-widths.generated.ts przeliczona z Niecałą i Chopiną. Test tools/orto/test/widths.test.ts „measures the city the same twice, as the committed table” uruchomiony na origin/main z lokalnym ortofoto (niepominięty): przechodzi. W CI nadal jest pomijany, to osobny wpis po G-1785.

### G-1472 scan:tiles niecala: kontrakty padają bez chunka podwale-1-1
- Ważność: S4 · Zasięg: pnpm scan:tiles niecala; contract-spawn-in-sight, contract-no-quiet-way, contract-no-loud-front (ground-plan.ts)
- Opis: Skan wycinka kafli Niecałej nie podaje chunka podwale-1-1, a plan gruntu go wymaga: „no chunk podwale-1-1 among the chunks given”. Pada tak samo na eaa97f33 (przed poprawkami), więc to wada wycinka skanu, nie zmian Niecałej.
- Status: naprawione (22.12, 1902 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools
- Sprawdzone w kodzie 22.12 przed zamknięciem: podwale-1-1 (kafel 4_0) jest w PLANNED_CHUNKS z GROUND_PLAN_TABLE, więc skan Niecałej zawsze go wczytuje (scan-tiles.ts:40, test scan-tiles.test.ts:57). To ta sama przyczyna co G-1609, zamknięte w #1902.

### G-1426 scan:tiles zgłasza błąd kontraktu dla podzbioru kafli
- Ważność: S4 · Zasięg: tools scan:tiles
- Opis: Uruchomienie scan:tiles na podzbiorze kafli kończy się błędem kontraktu, który nie występuje przy pełnym skanie. Autor Podwala, 17.12.
- Status: naprawione (22.12, 1902 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: scan:tiles na dowolnym podzbiorze kafli przechodzi kontrakt
- Sprawdzone w kodzie 22.12 przed zamknięciem: Jedyny znany błąd kontraktu na podzbiorze to brak chunka pomostu (ground-plan.ts:27); loadTiles dokłada PLANNED_CHUNKS dla dowolnego celu, test scan-tiles.test.ts:57 przechodzi po każdym kaflu indeksu. Opis #1902: contract-* przechodzą na dwóch podzbiorach, które wcześniej padały.

### G-1380 scan:tiles: rodzaje contract-* padają, gdy wczytane kafle nie mają wszystkich chunków z pomostami
- Ważność: S4 · Zasięg: narzędzia, skan per kafel
- Opis: scan:tiles <dzielnica> pada w contract-*: ground-plan.ts zgłasza „no chunk czechowka-0-1”, gdy wybrane kafle nie zawierają chunków z pomostami. Prawdopodobnie od B3c6d1; na main niesprawdzone. Import Podwala, 17.12.
- Status: naprawione (22.12, 1902 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: scan:tiles podwale przechodzi rodzaje contract-* albo pomija pomosty spoza wczytanych kafli
- Sprawdzone w kodzie 22.12 przed zamknięciem: PLANNED_CHUNKS w tools/glitch-scan/src/scan-tiles.ts:40 i loadTiles zawsze wczytują kafle wszystkich pomostów planu gruntu, także czechowka-0-1. Test scan-tiles.test.ts:57 sprawdza to dla każdego kafla; skan sam nie był puszczany.

### G-475 Na telefonie toasty w rozmowie leżą na dwóch pierwszych opcjach koła dialogowego
- Status: naprawione (22.12, 587 scalony); wcześniej: zgłoszone (7.11, naprawiacz G-466 runda 2)
- Ważność: S4 · Zasięg: 844×390, w rozmowie kolumna toastów x 464–724, y 76–200 nachodzi na opcje koła x 490–670, y 140–246; było tak już przed G-466 (kolumna 260 px); `e2e/dialogue-fit.spec.ts` nie sprawdza koła z toastami; przy okazji: e2e nie ma dostępu do `hooks.toastMs` (krótszy czas toastów w testach wymaga przeciągnięcia haka przez `pushToastTimed`)
- Pakiet właściciela: packages/ui (HUD)
- Sprawdzone w kodzie 22.12 przed zamknięciem: packages/ui/src/scale/zones.css:88-92: w rozmowie zostaje tylko najnowszy toast, jedna linia w górnym pasie (top ok. 8 px), poza opcjami koła. e2e/ui-scale.spec.ts sprawdza rozłączność .toast i .wheel__opt w rozmowie na 844×390 i 667×375, ale na kole rozmowy z Kaito, nie na pełnych sześciu opcjach.

### G-1396 PoliceJoined: dwa patrole w jednym kroku dają dwa jednakowe komunikaty radia
- Ważność: S4 · Zasięg: HUD, pościg
- Opis: heat-hud.ts:49 daje osobny toast na każde PoliceJoined; dwa dołączenia w jednym kroku to dwa jednakowe komunikaty. Weryfikator ADR-0116 8b, 17.12.
- Status: naprawione (22.12, 248 scalony); wcześniej: zgłoszone
- Pakiet właściciela: UI / HUD (app)
- Test przyjęcia: dwa PoliceJoined w jednym kroku dają jeden toast
- Sprawdzone w kodzie 22.12 przed zamknięciem: heat-hud.ts:49 nadal woła toast przy każdym PoliceJoined, ale pushToast (packages/ui/src/store/ui-store.ts:493 i 515) scala identyczne w jeden z licznikiem ×N, więc dwa zdarzenia dają jeden toast; działało to już przed zgłoszeniem. Test ogólny ui.test.tsx (3 identyczne = 1 toast ×3), osobnego testu dla dwóch PoliceJoined brak.

### G-1345 migrations.ts ma 534 linie, ponad limit 500
- Ważność: S4 · Zasięg: rzadki
- Opis: Plik packages/persistence/src/migrations.ts ma 534 linie, ponad limit 500 (ADR-0031). Źródło: znalezisko weryfikatora 17.12.
- Status: naprawione (22.12, 1796 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/persistence
- Sprawdzone w kodzie 22.12 przed zamknięciem: Migracje 1–17 wydzielone do packages/persistence/src/migrations-early.ts (295 linii), migrations.ts ma 264 linie, obie poniżej limitu 500.

### G-1315 LootTaken przy podniesieniu broni zamyka podpowiedź loot
- Ważność: S4 · Zasięg: podniesienie broni z ziemi (vE3, packages/ui i sim)
- Opis: Z vE3: zdarzenie LootTaken przy podniesieniu broni zamyka podpowiedź loot także dla pozostałego łupu przy ciele.
- Status: naprawione (22.12, 1744 scalony); wcześniej: zgłoszone (16.12)
- Pakiet właściciela: packages/ui
- Test przyjęcia: po podniesieniu broni podpowiedź loot zostaje, gdy w ciele jest jeszcze łup
- Sprawdzone w kodzie 22.12 przed zamknięciem: packages/app/src/hints.ts:127: LootTaken z pojemnika weapon:* nie zamyka podpowiedzi loot. Test hints.test.ts „a fallen weapon picked up does not count as the search” sprawdza dokładnie test przyjęcia.

### G-1192 Gracz w kinie przed CK siedzi na stołku-skrzynce zamiast na leżaku
- Ważność: S4 · Zasięg: kino plenerowe przed CK (ADR-0111 etap 2b2)
- Opis: Znalezisko G-1162 (#1524): scena kina nie ma leżaka jako siedziska sceny, więc renderer dokłada graczowi rekwizyt stołka z propsOf("sit").
- Status: naprawione (22.12, 1954 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Sprawdzone w kodzie 22.12 przed zamknięciem: babylon-renderer.ts:553 daje { seat: "scene" }, gdy postać siada na leżaku (ckStage.seatAt), a leżaki obejmują miejsce gracza CINEMA_SEAT (ck-stage-plan.ts:46). Testy ck-stage-seat-facade.test.ts i ck-stage.test.ts:115 pilnują braku stołka.

### G-1552 Dziury za szybami w Porsche, Datsunie i radiowozie widoczne przez throughGlass
- Ważność: S3 · Zasięg: zbliżenia veh-porsche-hi, veh-datsun-hi, radiowóz Tessenu
- Opis: Sonda throughGlass (ADR-0131 etap 1, gałąź worktree-agent-a4c832409ddb0ad73): Porsche hatchback 365 i sedan 373 znalezisk (84 z 348 trójkątów szyb; przez przednią szybę promień trafia w pokrywę silnika od środka, otwór pod tylną szybą), Datsun 21 (12 z 347; słupek C 1 cm za bocznymi tylnymi szybami), radiowóz 242 (97 z 263; boki dachu i słupków od środka). Komórka black wspólna dla deski i lakieru (jako lakier: 496/489/72/271). Blokuje etap 3b ADR-0131 (szyby na wszystkich).
- Status: naprawione (22.12, 1991 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- Sprawdzone w kodzie 22.12 przed zamknięciem: Ciemne płyty za szybami (tools/city_vehicle_glass_plates.py) w plikach Porsche, Datsuna i radiowozu. Test packages/engine/test/vehicle-glass-plates.test.ts uruchomiony na origin/main: 10 z 10, throughGlass bez znalezisk na sedanie, hatchbacku, Datsunie i radiowozie, przy ścisłym liczeniu każdej ściany jako nadwozia.

### G-1118 Kabura nie wraca po wczytaniu zapisu
- Ważność: S3 · Zasięg: wczytanie zapisu z bronią w kaburze
- Opis: Znalezisko przy starcie bez broni (feat/start-bez-broni): renderer nie synchronizuje stanu kabury (broń schowana albo dobyta) po wczytaniu zapisu; widok może pokazać inny stan niż domena do pierwszej zmiany.
- Status: naprawione (22.12, 1764 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine, app
- Test przyjęcia: test sesji z fałszywym RenderPort: zapis z bronią w kaburze, wczytanie, widok dostaje stan kabury
- Sprawdzone w kodzie 22.12 przed zamknięciem: render-sync.ts:194 i 227: syncHolster wysyła stan kabury przy każdym świeżym spawnie, także po reset() z wczytania. Test przyjęcia istnieje: packages/sim/test/render-holster.test.ts (zapis z bronią w kaburze, wczytanie, fałszywy RenderPort).

### G-468 Neon Hebi przy Arkadach czytany lustrzanie („ƎH”) z części ujęć
- Status: naprawione (22.12, 1060 scalony); wcześniej: zgłoszone (7.11, kurator przeglądu #357; było już w rundzie 1)
- Ważność: S4 · Zasięg: z kamery (437; 104) napis odwrócony, z ujęcia autora poprawny; do sprawdzenia strona billboardu
- Pakiet właściciela: packages/engine (renderer)
- Sprawdzone w kodzie 22.12 przed zamknięciem: buildNeon (packages/engine/src/renderer/props.ts:299) rysuje tył neonu z napisem ciemną płytą zamiast lustrzanych liter, test neon-sign.test.ts. Neon HEBI (devices.ts:35 i 92) idzie przez buildNeon i stoi dziś w schronie pod T2, nie na Arkadach; bez zrzutu.

### G-379 Winda targu: gracz staje na zamkniętej bramce 1,1 m i podciąga się na ściany szybu i barierki estakady
- Status: naprawione (22.12, 327 scalony); wcześniej: zgłoszone (6.11, autor windy Alchemii, sonda z #312)
- Ważność: S4 · Zasięg: skoki z estakady w zamkniętą bramkę (kabina na dole): stopy 1,05–1,20 m nad pomostem na wierzchu bramki, podciągnięcia na 2,20–2,37 m (ściany szybu, barierki), część prób wpada do szybu (do 2,6 m, bez obrażeń) · Koszt: mały (wzorem #312: bramka do nadproża i głowica) albo w ramach G-372. Dopisek 6.11 (G-372): po poprawce nikt nie staje na bramce, ale skok (szczyt 1,17–1,22 m) przenosi gracza nad bramką 1,1 m do szybu (do 9,9 m): 170 → 266 wejść w 396 próbach; potrzebna zmiana treści jak w #312 (bramka do nadproża)
- Pakiet właściciela: packages/sim (treść windy targu), G-372 (`ledgeAhead`)
- Test przyjęcia: test skoków w bramki jak w #312 (0–75° co 15°) dla windy targu: 0 wejść na bramkę i do szybu
- Sprawdzone w kodzie 22.12 przed zamknięciem: Windy targu nie ma w grze: #327 usunął halę i wiadukt z district-targ.ts, liftParts z bramką 1,1 m (builders.ts:251) woła już tylko fikstura packages/sim/test/fixtures/old-market.ts. Jedyna winda gry z bramkami (alchemia/lift.ts:191) ma bramki na wysokość otworu.

### G-1545 Auta w skośnym pasie w55897048 stoją pod złym kątem po imporcie Chopiny
- Ważność: S4 · Zasięg: Krakowskie Przedmieście, pas skośny przy x -170
- Opis: Test kerb-bay-cars: datsun (-169,52; -66,1) kąt ok. 0/120 zamiast 60. Pewnie streetBy wybiera inną ulicę po przejściu Krakowskiego przez szew z Chopiną albo zmienił się rozstaw aut. Gałąź lublin-chopina.
- Status: naprawione (22.12, 1881 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Naprawa 18.12 na gałęzi chopina-fix (aa1c2b5a): kerbCars sprawdzał zatokę przed zaokrągleniem do cm, stawiał po nim; teraz sprawdza zaokrąglone miejsce. Dowód pada/przechodzi.
- Sprawdzone w kodzie 22.12 przed zamknięciem: kerbCars (packages/sim/src/content/parked-kerb.ts, `const k0 = car(q)`) sprawdza zatokę w miejscu zaokrąglonym do cm, czyli tam, gdzie auto stanie. Test kerb-bay-cars.test.ts „stand aslant” dla w55897048 (60° ±10°) uruchomiony na origin/main: przechodzi.

### G-1588 Radiowozy nie strzelają w pościgu przy 12 m/s
- Ważność: S3 · Zasięg: pościg policji W-3, auto graczki szybciej niż ok. 10 m/s
- Opis: Sonda weryfikatora G-1530/G-1531 (scena Grafy, ziarno 3, 20 s): przy 6 m/s 11 strzałów z okna z 16-21 m, przy 12 m/s zero, tak samo na bazie ebcedb1e (stan sprzed zmiany). Prawdopodobnie kolumna nie nadąża albo traci graczkę z oczu (crewSight). Do sprawdzenia w etapach pościgu ADR-0116 (balans prędkości pościgu).
- Status: naprawione (22.12, 1897 scalony); wcześniej: częściowo (gałąź policji bcfffd4e, weryfikator PRZYJĘTE r3 19.12: czyste powietrze 0 → 5 strzałów przy 12 m/s, wezwania bez zmian; mgła 0 — decyzja o tempie kolumny ADR-0116 do użytkownika); wcześniej: częściowo (gałąź policji agent-a1b1d55d2e016d9f9 0f6a614f: CHASE_CHORD, przy 12 m/s w czystym powietrzu 0 → 5 strzałów; we mgle nadal 0 — tempo i kolejność kolumny to decyzja ADR-0116; czeka na weryfikatora); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi policji G-1530/G-1531, worktree agent-a1b1d55d2e016d9f9); wcześniej: zgłoszone
- Pakiet właściciela: sim (systems/ai)
- Przyczyna: kierowca radiowozu czytał skręt co 3 m, narożniki pasa jak ciasne zakręty (Grafy 84°: 2,7 m/s), kolumna ok. 10 m/s, 47-57 m za graczką poza wzrokiem 40 m. Poprawka: dalej niż 40 m łuki na cięciwie 12 m. Seed 3, 20 s: 13:00 12 m/s 0 → 5, 6 m/s 12 → 13; 10:00 (mgła) 6 m/s 3 → 6, 12 m/s 0 → 0 (wzrok 20-25 m, bliższy radiowóz ok. 26 m, drugi startuje 160 m). Poboczne: próg 8-14 m testu kolumny kruchy; po przestrzeleniu celu droga 300-470 m.
- 19.12 użytkownik: mgła pomaga uciec, kolumna zwalnia we mgle i nie strzela (decyzje.md, do ADR-0116).
- Część z PR #1897 scalona (5d6ef593): cięciwa pościgu, 0 → 5 strzałów przy 12 m/s w czystym powietrzu; mgła zgodnie z decyzją użytkownika.
- Sprawdzone w kodzie 22.12 przed zamknięciem: CHASE_CHORD w packages/sim/src/world/police-driver.ts:35 i police-call-system.ts:358; test police-pursuit.test.ts:183 (ziarno 3, 12 m/s, 20 s, czyste powietrze) wymaga strzałów. We mgle nadal 0 strzałów, ale to decyzja użytkownika z 19.12 (docs/decyzje.md:387).

### G-1874 Zapis nadpisuje slot bez walidacji: zepsuta migawka niszczy dobry zapis, a gracz widzi „zapisano”
- Ważność: S2 · Zasięg: każdy zapis i autozapis przy rozbieżności stanu z walidatorem
- Opis: SavePersistence.save (storage.ts:22) robi encodeSave i put bez findSchemaError; strata wychodzi przy wczytaniu. Poprawka: walidacja przed put, przy błędzie stary slot zostaje i jest komunikat błędu. Źródło: audyt kodu 22.12 (Z2, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2002 scalony); wcześniej: zgłoszone
- Pakiet właściciela: persistence

### G-1873 Zapis w kroku, w którym radiowóz kończy wezwanie na swoim pasie, nie wczytuje się (CorruptSaveError)
- Ważność: S1 · Zasięg: zapis i autozapis w 1 kroku (1/60 s) na wezwanie policji; 6 z 6 wezwań w sondzie
- Opis: wayBack() (police-lanes.ts) daje drogę o długości 0, a validate-police.ts isPath wymaga lineLength > 0; gracz traci cały zapis. Poprawka: droga zerowa kończy powrót od razu albo walidator dopuszcza 0 w etapie return. Źródło: audyt kodu 22.12 (Z1, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2002 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim, persistence

### G-1898 Wygląd dopalacza zostaje po wczytaniu, nowej grze i śmierci
- Ważność: S3 · Zasięg: wczytanie albo śmierć w trakcie dopalacza (4 s); wyprane kolory, linie prędkości i zwolniony deszcz do następnego użycia
- Opis: ScreenFx.clear() (screen-fx.ts:502) nie wyłącza gradacji, linii prędkości ani tempa deszczu, a AbilityEnded nie przychodzi z nowej symulacji; sonda: 20 s po clear() efekt na 100%. Poprawka: clear() wyłącza, app włącza po wczytaniu przy activeTime > 0. Klasa G-1875. Źródło: audyt kodu 22.12 (M1, docs/plany/audyt-kodu-22-12-miasto-npr.md).
- Status: naprawione (22.12, 2001 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine, app
- Potwierdzone niezależnie drugą sondą (K1, docs/plany/audyt-kodu-22-12-postacie-kamera.md): minutę po clear() nasycenie -67 zamiast -12. Bez wszczepu w wczytanej grze ustępuje dopiero po przeładowaniu strony.

### G-1875 Drony-duchy Tessen wiszą po wczytaniu w pościgu na 3 gwiazdkach
- Ważność: S2 · Zasięg: wczytanie, F9 lub nowa gra w trakcie pościgu z dronami, do przeładowania strony
- Opis: BabylonRenderer.clear() (babylon-renderer.ts:533) nie czyści DroneViews.scouts; do dwóch duchów zabiera sloty prawdziwym dronom, a despawn(id) trafia na ducha i zostawia postać o tym samym id. Źródło: audyt kodu 22.12 (Z4, docs/plany/audyt-kodu-22-12.md).
- Status: naprawione (22.12, 2001 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1915 Ponowione merge:main po padniętym kroku pomija przeliczenie, hashe i skan
- Ważność: S3 · Zasięg: drugie uruchomienie po czerwonym skanie albo hashes:check; łapie dopiero CI
- Opis: merge-main.sh:54 kończy „ma już origin/main”, kod 0. Poprawka: commit dopiero po kontrolach albo znacznik nieukończonego scalenia. Źródło: audyt kodu 22.12 (N8, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 2000 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1908 merge:main pisze „scalona” i kończy kodem 0, choć git odmówił scalenia
- Ważność: S3 · Zasięg: nieśledzony plik, który main dodaje; z --push wypycha gałąź bez main (sonda)
- Opis: merge-main.sh:60: błąd gita idzie do /dev/null, a pusta lista konfliktów przechodzi dalej. Poprawka: pusta lista po nieudanym scaleniu kończy błędem. Razem z G-1915. Źródło: audyt kodu 22.12 (N4, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 1998 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1913 merge-pr usuwa worktree i gałąź PR-a bez sprawdzenia niewypchniętych zmian
- Ważność: S3 · Zasięg: scalenie PR-a, gdy autor ma lokalny commit albo otwarte pliki
- Opis: merge-pr.sh:159: kontrola zawierania w scalonym head działa tylko dla worktree na innej gałęzi. Poprawka: ta sama kontrola dla każdej gałęzi, przy niezgodności ostrzeżenie i pozostawienie. Źródło: audyt kodu 22.12 (N6, docs/plany/audyt-kodu-22-12-narzedzia.md).
- Status: naprawione (22.12, 1998 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/orkiestracja

### G-1870 e2e touch.spec.ts:24 czasem wisi 180 s na stuknięciu opcji dialogu (shard 3)
- Ważność: S3 · Zasięg: CI e2e, shard 3, niedeterministyczne
- Opis: 21.12 na #1987 i #1988 touch.spec.ts:24 przekroczył 180 s: tap opcji dialogu (linia 85) 'performing tap action' bez końca. Po jednym ponowieniu oba zielone; main eac698cc, f0535968 e2e zielone. Przyczyna nieznana (element poza ekranem, przewijanie albo zasłonięcie podczas animacji kwestii?). Uwaga: #1992 (ADR-0124 E3) zmienia tempo kwestii w dialogu.
- Status: naprawione (22.12, 1997 scalony); wcześniej: w PR #1997; wcześniej: zgłoszone
- Pakiet właściciela: e2e
- Przyczyna: koniec czasu testu, klatka pod SwiftShaderem trwa 1-4 s, a każde zdarzenie dotyku na nią czeka. Shard 3 e2e dochodzi do 1476-1500 s z limitu 1500 s, gdy powtórzy się jeden test, więc dzielenie touch.spec na dwa testy mu zagraża.

### G-1862 test:related nie wybiera testów wypieczonych tabel (map:bake) przy zmianie danych mapy
- Ważność: S3 · Zasięg: bramki autora, tools/test-related
- Opis: ADR-0094 E5 (#1984) zmienił packages/app/public/map/*.props.json; baked-terrain.test.ts (tabela cięć barier barrier-cuts.generated.ts) padł dopiero w CI, bo test:related nie łączy plików danych mapy z testami 'is the table …' z pnpm map:bake. Ta sama klasa co G-1854 (zależność przez dane, nie import). Naprawa orkiestratora w gałęzi: pnpm map:bake, cf4d15f1.
- Status: naprawione (22.12, 1994 scalony); wcześniej: w PR #1994; wcześniej: zgłoszone
- Pakiet właściciela: tools (test-related)

### G-1838 Radiowóz po PIT-cie stoi w fazie wait na pasie przeciwnym, auto z naprzeciwka w niego wjeżdża
- Ważność: S3 · Zasięg: pościg Tessen, PIT (ADR-0116 6e/6f)
- Opis: Weryfikacja 6f r2 (20.12): Lubartowska, sedan bez hamowania D 150 m, 9 m/s uderza 6,7 s po PIT-cie w radiowóz stojący na pasie przeciwnym (faza wait z 6e). Sondy: scratchpad v-pit6f2-*.
- Status: naprawione (21.12, 1988 scalony); wcześniej: później: nie odtwarza się jako błąd gry (20.12, fixer): uderzenie w radiowóz stojący na swoim pasie, sedan sondy zjeżdża z pasa (G-1858); do zamknięcia razem z poprawką sceny G-1858; wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim
- Scena poprawiona w G-1858: 84 przebiegi, 0 dotknięć; zamknąć z PR G-1858

### G-1858 Sedan z naprzeciwka w scenie oncomingRun jedzie prosto i zjeżdża na pas radiowozu
- Ważność: S4 · Zasięg: testy sim, police-pit-oncoming-scene.ts
- Opis: Fixer G-1838/39 (20.12): kierowca sondy i oncomingRun (packages/sim/test/police-pit-oncoming-scene.ts) jedzie prosto w kierunku odcinka pasa, na którym go postawiono; na Lubartowskiej po 100 m jest 2,0–2,65 m za osią, na pasie radiowozu. Sceny pościgu z autem z naprzeciwka mierzą więc zderzenia, których w grze nie ma. Kontrola z sedanem trzymającym pas: 22 przebiegi, 0 uderzeń. Sondy: scratchpad g1838-sondy.
- Status: naprawione (21.12, 1988 scalony); wcześniej: w PR #1988; wcześniej: w naprawie; wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim
- Poprawka gotowa (worktree agent-a3885e2a29ffeb940, testy), czeka na miejsce PR

### G-1587 Dom w budowie w1248893204 (Niecała) z LoD1 etapu budowy: wierzch 6,5-15 m za nisko
- Ważność: S3 · Zasięg: Niecała, niecala-0-2 (-152; 653); klasa: building=construction ze źródłem LoD1
- Opis: LoD1 2024 (7 m) zmierzył etap budowy. NMPT pokazuje gotową bryłę w dwóch uskokach (pn. y 5,5..6,4, pd. y -2,5), OSM/BDOT building:levels=4. W grze wierzch y -9,0. Klucz height-under-nmpt niecala-0-2 -152,653 w bazie skanu (#1843) do poprawy. Naprawa: building=construction z building:levels spod LoD1 (lod1Exempt) albo wpis SURFACE_TOPS; kontrola skanu: construction ze źródłem lod1 i NMPT p50 ponad wierzch + 6 m. Kurator #1843, 18.12.
- Status: naprawione (21.12, 1990 scalony); wcześniej: w naprawie (gotowe na gałęzi worktree-agent-aa9bf5211a48cb6ad a4e6a613, kurator PRZYJĘTE Z UWAGAMI 19.12; czeka na PR przy < 8 otwartych; przy scalaniu T-425 tylko wiersz z gałęzi G-1587); wcześniej: w naprawie (gotowe na gałęzi worktree-agent-aa9bf5211a48cb6ad 15390f6c; kurator w toku); wcześniej: w naprawie (glitch-fixer 19.12, nowy worktree; g1587-gates); wcześniej: potwierdzone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: height-under-nmpt niecala-0-2 -152,653
- Wiersz topografii: T-425.
- Naprawa 19.12: built-sites.ts uznawał budowę z LoD1 za gotowy budynek; teraz budowa traci LoD1, gdy kondygnacje mapy nie mieszczą się pod LoD1 (levels × 2,6 m). w1248893204 10,1 → 19,7 m (4 kondygnacje), zmienia się 1 budynek w mieście. Nowa kontrola skanu site-under-nmpt; bazy -3 klucze. Dowód, mutacje 7/7, bramki ok (test:related po powtórce).
- Kurator: zmienia się tylko w1248893204, skan 7908 → 7905. Bryła jednym pudłem 19,7 m; NMPT ma trzy poziomy dachu (pn. 2/3 y ok. 6, pas z 643-655 ok. -1, skrzydło pd. ok. -2,6): pn. 5,6 m pod NMPT, pd. 2-3 m nad, poniżej progu 6 m. OSM bez building:part — reszta celowa w T-425.
- 21.12: scalenie main daje konflikty w index.json (generowany), bazie skanu height-vs-lod1 i topografia.md; trzeba przebudować mapę i przeliczyć bazę skanu (ciężki przebieg), scalenie przerwane; PR po wolnym slocie ciężkim
- 21.12 main scalony (map:przelicz, scan:update; zmienia się tylko w1248893204), PR #1990

### G-1864 e2e graphics-toggles na telefonie: HUD nie pokazuje się w 20 s pod obciążeniem CI
- Ważność: S3 · Zasięg: CI e2e shard 3, każdy PR
- Opis: e2e/graphics-toggles.spec.ts:107 (phone 844x390) pada na expect(getByTestId('hud')).toBeVisible() z limitem 20 s: 21.12 na #1981 (6604bdec, przed #1974) i #1985 (tools, po #1974), oba razy z retry; #1974 i #1983 przeszły ten sam shard. Lokalnie na main 5e700f03 przechodzi, ale trwa 2,2 min (jeden test). Do ustalenia: co wydłużyło start gry do HUD (profil, nie wyższy limit).
- Status: naprawione (21.12, 1989 scalony); wcześniej: w PR #1989; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: e2e (QA)
- Poprawka gotowa (worktree agent-a86d60a483cf1557b 350ca39a): city=off i waitForPlay jak w innych spekach (decyzje 21.12); lokalnie 1,9 → 1,1 min; czeka na PR
- 21.12 #1987: ten sam shard 3 też touch.spec.ts:24 (phone pad) przekroczył 180 s i job anulowany; sprawdzić po scaleniu #1989, czy touch.spec ma ten sam ogon startu
- 21.12 #1988 shard 3: touch.spec.ts:24 znów 180 s (tap opcji dialogu, linia 85, 'performing tap action' bez końca); main 0a82fd54 e2e zielone; czekam na e2e main dd5a7ed3/eac698cc

### G-1829 Kolejność id aut z fizyką przesuwa zderzenie łańcuchowe o krok
- Ważność: S4 · Zasięg: zderzenia aut z fizyką
- Opis: collideCars (sim/world/vehicle/car-pair.ts) rozwiązuje pary po kolei; przy aucie graczki stojącym w łańcuchu P→ona→Q zderzenie z Q przychodzi krok później zależnie od kolejności id. Słyszalne raz, bez zgubionych zdarzeń (sonda weryfikatora PIT, 24 układy). Znalezisko weryfikatora ADR-0116 6e (20.12).
- Status: naprawione (21.12, 1987 scalony); wcześniej: w PR #1987; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Poprawka gotowa (ta sama gałąź co G-1828), u weryfikatora
- Weryfikacja 21.12: PRZYJĘTE z zastrzeżeniem kosztu (korek 12 aut 63 → 423 µs); r2 bez alokacji przy braku kontaktu
- Weryfikacja r2: PRZYJĘTE z zastrzeżeniem kosztu (korek 12 aut 370–430 µs tylko w kroku zderzenia łańcuchowego)

### G-1828 Fazy PIT liczone bez worldTimeScale
- Ważność: S4 · Zasięg: PIT
- Opis: police-pit.ts liczy fazy (0,6 s skrętu, 20 s odstępu) jako tick razy dt bez worldTimeScale; w zwolnionym czasie fazy trwają inaczej niż reszta świata. Znalezisko weryfikatora PIT (20.12).
- Status: naprawione (21.12, 1987 scalony); wcześniej: w PR #1987; wcześniej: w naprawie; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Poprawka gotowa (worktree agent-a426248fb11d8ffec), u weryfikatora
- Weryfikacja 21.12: NIE PRZYJĘTE (skręt pod skanerem 1,67 raza dłuższy, twarde uderzenie); r2: tylko faza wait w czasie świata, flagsDirty bez zapisu co krok (decyzje 21.12)
- Weryfikacja r2: PRZYJĘTE; czeka na miejsce PR (pr-g1828-29.md)

### G-1778 Rząd radiowozów liczy jednostki z każdego wezwania, nie tylko z tego samego
- Ważność: S4 · Zasięg: lokalny
- Opis: rowPlace/lineUp (police-row.ts, police-call-system.ts): lista units to radiowozy w arrive, dismount, engage, remount z dowolnego wezwania. Radiowóz innego wezwania zaparkowany w oknie rzędu do LINE_SIDE od linii drogi przesuwa miejsce postoju; w pasie 4,5–5,5 m od linii łapie się też radiowóz z poprzecznej ulicy. Dotyczy main (okno 33 m). Znalazł weryfikator G-1776 r2.
- Status: naprawione (21.12, 1986 scalony); wcześniej: w PR #1986; wcześniej: w naprawie (20.12, PRZYJĘTE na fix/g1778-rzad-wezwania 40912aa2; PR przy < 5); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1854 test:related nie wybiera tile-ids-save przy zmianie SAVE_SCHEMA_VERSION
- Ważność: S3 · Zasięg: bramki lokalne, zapis
- Opis: Przy podniesieniu SAVE_SCHEMA_VERSION (ADR-0125 4b1, v69) test:related nie uruchomił packages/sim/test/tile-ids-save.test.ts, który wymaga bieżącej wersji w fiksturach saves-before-tile-ids; błąd wyszedł dopiero w CI #1974. Ta sama klasa co G-1312, G-1346. Znalezisko autora 4b1 (20.12).
- Status: naprawione (21.12, 1985 scalony); wcześniej: w PR #1985; wcześniej: w naprawie; wcześniej: zgłoszone (20.12)
- Pakiet właściciela: tools
- Ta sama klasa: ADR-0110 3a (#1977) psuje packages/app/test/m1-loop.test.ts, a test:related autora i weryfikatora go nie wybrał; wyszło w CI (20.12).
- Poprawka gotowa (krawędzie po nazwie przez wejście pakietu, reguła testów zamrożonych danych), czeka na miejsce na PR; raport g1854-raport.md

### G-1843 Prawy kierunkowskaz na zjazd z ronda nie gaśnie po zjeździe, po pełnym okrążeniu gaśnie od razu
- Ważność: S4 · Zasięg: auto graczki na rondzie
- Opis: Weryfikacja ADR-0134 E4 (v-e4b): prawy włączony w trakcie krążenia w lewo nie gaśnie po zjeździe (bilans kursu), a po ponad 326° krążenia z prawym zawinięcie kursu uzbraja i gasi go od razu.
- Status: naprawione (21.12, 1983 scalony); wcześniej: w PR #1983 (21.12); wcześniej: potwierdzone: poprawka PRZYJĘTA (21.12, G-1842 po r2), PR po zwolnieniu miejsca; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/engine

### G-1842 Kierunkowskaz auta graczki gaśnie w połowie zmiany pasa przy prędkości do 20 km/h
- Ważność: S4 · Zasięg: auto graczki, wolna jazda
- Opis: Weryfikacja ADR-0134 E4 (v-e4b): przy ≤20 km/h zmiana pasa klawiaturą na 3,5–4,5 m obraca kurs o 37–45°, ponad CANCEL_TURN 0,6 rad, i gasi kierunkowskaz w połowie manewru (15 km/h, tap 0,8 s: 2,9 m, 39°).
- Status: naprawione (21.12, 1983 scalony); wcześniej: w PR #1983 (21.12); wcześniej: potwierdzone: poprawka PRZYJĘTA (21.12, G-1842 po r2), PR po zwolnieniu miejsca; wcześniej: w naprawie: runda 2 po NIE PRZYJĘTE (20.12): CANCEL_RUN 3 m gasi zmianę pasa 22 km/h, tap 0,7 s, przerwa 0,7 s; 20 z 450 zmian pasa; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/engine

### G-1841 Auto graczki po włamaniu stoi w biegu R i świeci cofaniem na postoju
- Ważność: S4 · Zasięg: auto graczki po włamaniu
- Opis: ADR-0134 E4 (e4b-raport): po seatInNearestCar ownLamps.reversing jest true, zanim graczka naciśnie klawisz, więc świeci światło cofania na postoju. Przyczyna w sim niesprawdzona (bieg R przy wsiadaniu).
- Status: naprawione (21.12, 1983 scalony); wcześniej: w PR #1983 (21.12); wcześniej: potwierdzone: poprawka PRZYJĘTA (21.12, G-1842 po r2), PR po zwolnieniu miejsca; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim, packages/engine
- Weryfikacja 20.12: strona sim bez zastrzeżeń; zmiana skrzyni dotyczy też radiowozów (PARKED_INPUT: hamulec 1 i ręczny): radiowóz zaparkowany zostaje na biegu zamiast wchodzić na R (wcześniej hamulec pchał go do tyłu).

### G-1837 Załoga blokady schodzi ok. 18 m z jezdni i nie wraca przy remount
- Ważność: S3 · Zasięg: pościg Tessen, blokada (ADR-0116 6g)
- Opis: Autor 6g (20.12): przy blokadzie poziomu 3 załoga po wysiadaniu odchodzi ok. 18 m w bok (AI strażnika); przy remount nie wraca, więc radiowóz czeka CREW_WAIT 30 s. Obszar AI/NPC.
- Status: naprawione (21.12, 1981 scalony); wcześniej: w PR #1981 (20.12); wcześniej: potwierdzone, PRZYJĘTE; wcześniej: potwierdzone: poprawka PRZYJĘTA przez weryfikatora (20.12, HEAD 1829b198, dowód 13/13, mutacje 6/6), PR po zwolnieniu miejsca; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim/src/systems/ai
- Zastrzeżenie weryfikatora: po GIVE_UP przy remount w zwykłym wezwaniu 5b załoga wraca od razu do drzwi zamiast szukać jeszcze 6 s; zgodne z celem, bez pomiaru.

### G-1850 lookAhead z dłuższym zasięgiem dłużej trzyma auto zjechane obok graczki
- Ważność: S4 · Zasięg: ruch, auto przed graczką na pasie
- Opis: Weryfikacja ADR-0133 P2a: zasięg far = reach + v·T dłużej ustawia beside przy graczce przed autem, więc auto później wraca na środek pasa. Do P2b.
- Status: naprawione (21.12, 1982 scalony); wcześniej: w PR #1982 (20.12, ADR-0133 P2b1); wcześniej: w PR: ADR-0133 P2b1 PRZYJĘTE z zastrzeżeniami (20.12), PR po zwolnieniu miejsca; wcześniej: w naprawie (20.12, ADR-0133 P2b1 gotowe, weryfikacja); wcześniej: w naprawie (20.12, ADR-0133 P2b1); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim

### G-1849 Auto ląduje albo pojawia się obok w odstępie bez v·T i hamuje gwałtownie
- Ważność: S4 · Zasięg: ruch, lądowanie i pojawianie się aut
- Opis: Weryfikacja ADR-0133 P2a (v-0133-p2a): mayLand i pojawianie się obok (traffic-system.ts:622, :641) liczą odstęp bez v·T, więc nowe auto staje w odstępie krótszym niż wymaga Gipps i ostro hamuje. Najazdu nie widziano. Do P2b.
- Status: naprawione (21.12, 1982 scalony); wcześniej: w PR #1982 (20.12, ADR-0133 P2b1); wcześniej: w PR: ADR-0133 P2b1 PRZYJĘTE z zastrzeżeniami (20.12), PR po zwolnieniu miejsca; wcześniej: w naprawie (20.12, ADR-0133 P2b1 gotowe, weryfikacja); wcześniej: w naprawie (20.12, ADR-0133 P2b1); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim

### G-1401 holdLoad liczy macierze świata co klatkę także poza zasięgiem rysowania
- Ważność: S4 · Zasięg: wydajność, wielu nosicieli
- Opis: CharacterActivities.holdLoad robi 3x computeWorldMatrix(true) oraz clone i invert co klatkę także dla rekwizytów poza PROP_DRAW_DISTANCE (brak warunku near). Zmierzyć przy ADR-0128 e2. Weryfikator e1, 17.12.
- Status: naprawione (21.12, 1807 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine)
- Test przyjęcia: holdLoad pomija rekwizyty poza zasięgiem rysowania

### G-1400 Daleki tłum: idący nosiciel carry_* gubi ładunek
- Ważność: S3 · Zasięg: NPC z czynnością carry_* w dalekim tłumie
- Opis: crowd-pose.ts:36 woła stepBlend(..., speed > MOVING) bez wyjątku dla carry, więc idący nosiciel w dalekim tłumie macha rękami bez ładunku, a torba pojawia się nagle po wejściu w bliski obraz. Do zrobienia przed ADR-0128 e2. Weryfikator e1, 17.12.
- Status: naprawione (21.12, 1807 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Rendering / NPR (engine)
- Test przyjęcia: idący nosiciel w dalekim tłumie ma pozę noszenia

### G-1844 Pięści NPC nie przechodzą przez enemy-grade: elitarny ganger bije bazowymi statystykami
- Ważność: S4 · Zasięg: gangerzy z pustym magazynkiem, poziomy elitarne
- Opis: Weryfikacja ADR-0125 4a (v-0125-4a.md): NPC_FISTS nie przechodzi przez enemy-grade, więc elitarny ganger z pustym magazynkiem bije pięściami o bazowych statystykach (obrażenia, tempo), choć jego broń palna ma statystyki poziomu.
- Status: naprawione (21.12, 1974 scalony); wcześniej: w PR #1974 (20.12); wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12, ADR-0125 4b); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim

### G-1826 Złoty hash nie obejmuje zderzeń aut z fizyką ani PIT
- Ważność: S3 · Zasięg: determinizm
- Opis: determinism.test nie ma aut na podłodze, więc collideCars (car-pair.ts) i PIT (police-pit.ts) nie wpływają na złoty hash; regresja determinizmu w tych ścieżkach przejdzie niezauważona. Znalezisko weryfikatora PIT (ADR-0116 6e, 20.12).
- Status: naprawione (21.12, 1975 scalony); wcześniej: w PR #1975 (20.12); wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Dotyczy kodu z PR #1952 (ADR-0116 6e).

### G-1261 Ponowienie nieudanej części testów w CI nie zmienia wyniku zadania zbiorczego: scalanie bierze raport blob z pierwszej próby
- Ważność: S3 · Zasięg: .github/workflows/ci.yml, zadanie checks (download-artifact pattern blob-*), run 48955701828 #1646
- Opis: Unit tests (4) padło na czasie w próbie 1 (vehicle-high-centred 20,5/21,2 s), ponowienie nieudanych zadań przeszło (10,4/9,8 s, 337 plików zielonych), a zadanie Typecheck, lint, architecture, unit tests po ponowieniu znów pokazało 2 porażki z tego samego pliku (Per blob 961 s, jak w próbie 1). Jedyne dozwolone ponowienie nie może więc zazielenić PR-u; potrzebny nowy commit.
- Status: naprawione (20.12, 1976 scalony); wcześniej: w PR #1976 (20.12); wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12); wcześniej: zgłoszone
- Pakiet właściciela: infra
- Test przyjęcia: ponowienie nieudanej części w CI daje zadanie zbiorcze zgodne z wynikiem ponowionej części (np. nazwa artefaktu z run_attempt albo overwrite)

### G-1835 ModOverlay przechwytuje B, gdy nakładka nic nie rysuje
- Ważność: S4 · Zasięg: ekran postaci, mody
- Opis: Weryfikacja ADR-0107 E3 (20.12): useBackKey w ModOverlay działa także wtedy, gdy nakładka zwraca null, więc może zjadać B przeznaczone dla ekranu.
- Status: naprawione (20.12, 1973 scalony); wcześniej: w PR #1973 (20.12); wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: ui

### G-1834 Po zamknięciu arkusza fokus spada na body, A nic nie robi do pierwszej strzałki
- Ważność: S4 · Zasięg: ekwipunek, sklep (arkusze)
- Opis: Weryfikacja ADR-0107 E3 (20.12): po zamknięciu arkusza B fokus wraca na body zamiast na element, który arkusz otworzył; pad A nie działa, dopóki strzałka nie przeniesie fokusu.
- Status: naprawione (20.12, 1973 scalony); wcześniej: w PR #1973 (20.12); wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: ui

### G-1848 Brak testu drogi cichej do skrytki Hebi przy blokadzie (okna omiatania stożkiem)
- Ważność: S4 · Zasięg: zlecenie skrytki Hebi
- Opis: Weryfikacja ADR-0110 2c (v-0110-2c.md): przy blokadzie strażnicy omiatają stożkiem, a droga ma tylko okna do wyczekania; test sprawdza wariant bez blokady. Po 5 s przy skrzyni wszyscy czterej strażnicy są zaalarmowani (flaga jeszcze nie spadła), z cechą paranoid strażnik 0 widzi graczkę. Nie regresja (na main 0/26), ale istnienie okien nie jest zmierzone.
- Status: naprawione (20.12, 1972 scalony); wcześniej: w PR #1972; wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim
- Weryfikator ADR-0110 3a (20.12): po 3a czujka blokady south_gate (147; −49) stoi na cichej drodze za plecami załogi; ten sam przypadek.

### G-1846 Projektor kina na wózku stoi cały dzień ok. 1,5 m od grajka przed Centrum Kultury
- Ważność: S4 · Zasięg: plac przed Centrum Kultury, dzień
- Opis: Poboczne G-1830 (g1830-raport, zrzut po/dzien-tyl.png): projektor na wózku zostaje w siatce sceny przez cały dzień i stoi ok. 1,5 m od grajka z boku. Ta sama przyczyna co leżaki (siatka kina widoczna poza seansem), osobny element.
- Status: naprawione (20.12, 1971 scalony); wcześniej: w PR #1971; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/engine

### G-1832 Samotesty narzędzi wypieku aut w Pythonie nie biegną w CI
- Ważność: S3 · Zasięg: tools/city_vehicle_*.py, samotesty
- Opis: Samotesty narzędzi wypieku (city_vehicle_glass i pozostałe) biegną tylko ręcznie; warunek ADR-0131 3a „cały zakres szkła i nic poza nim” i podział po słupku B pilnuje tylko ręczny bieg. Znalezisko weryfikatora ADR-0131 3a (20.12). Luka całego systemu narzędzi.
- Status: naprawione (20.12, 1968 scalony); wcześniej: w PR #1968; wcześniej: w naprawie (20.12, gotowe, czeka na PR); wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1847 Bramka czasu testów nie wyrównuje wolnego runnera EPYC 7763: testy powyżej ok. 50% limitu migają
- Ważność: S3 · Zasięg: CI, Unit test time
- Opis: G-1845 (g1845-raport): ten sam test trwał 15,8 s przed 6f i 15,7 s po nim na EPYC 7763; przy tempie shardu 1,10 dało 72% (zielono), przy 1,04 dało 75,5% (czerwono). EPYC 7763 jest ok. 1,6 raza wolniejszy od innych runnerów, a tempo shardu tego nie wyrównuje. Kandydat: police-patrol „its crew sees her … (G-1147)” ok. 7 s na CI.
- Status: naprawione (20.12, 1969 scalony); wcześniej: w PR #1969; wcześniej: w naprawie (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: tools/test-time

### G-1830 Leżaki kina stoją cały dzień na płycie sceny obok grajka i sztukmistrza
- Ważność: S3 · Zasięg: plac przed Centrum Kultury
- Opis: Widok renderer/ck-stage (ADR-0111 3a, gałąź feat/adr-0111-e3-plac) stawia cztery leżaki na stałe; poza seansem kina stoją na płycie sceny 1,4–2 m od grajka i sztukmistrza. Znalezisko weryfikatora ADR-0111 3a (20.12, zrzuty w scratchpadzie v-plac-zrzuty/).
- Status: naprawione (20.12, 1965 scalony); wcześniej: w PR #1965; wcześniej: w PR (20.12); wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1845 Test police-patrol „keeps its gap behind a patrol” ponad 75% limitu czasu po etapie 6f
- Ważność: S2 · Zasięg: CI, każdy PR i main
- Opis: Bramka Unit test time czerwona na main po #1960 (9593b37b: 15,1 s w tempie maina, 75% limitu 20 s) i na #1961 (15,6 s, 78%). Przed 6f test nie trafiał do raportu (poniżej progu). Lokalnie pojedynczy test 4,2–4,3 s przed i po 6f, więc przyrost widać tylko na CI. Do zrobienia: profil (ADR-0083), koszt podjazdu PIT 6f (laneBeside, stripTaken, otherWayBeside co krok) w scenie patrolu, bez podnoszenia limitu i bez wyjątku bez powodu.
- Status: naprawione (20.12, 1966 scalony); wcześniej: w PR #1966; wcześniej: w PR (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: packages/sim

### G-1840 Partia E2E (1) na granicy limitu 25 min zadania
- Ważność: S3 · Zasięg: CI, każdy PR
- Opis: Partia 1 E2E (npr-perf 16 testów + touch + ui-scale) trwa ok. 24 min na wolniejszym runnerze i jest anulowana przy sprzątaniu mimo 21/21 zielonych (#1954, #1957 20.12). Pozostałe partie kończą się wcześniej. Do zrobienia: przenieść część specyfikacji (touch, ui-scale) do lżejszych partii albo ważyć podział czasem, bez podnoszenia limitu.
- Status: naprawione (20.12, 1962 scalony); wcześniej: w PR #1962; wcześniej: zgłoszone (20.12)
- Pakiet właściciela: .github, e2e

### G-1419 collideTraffic liczy uderzenie tylko z prędkości auta graczki
- Ważność: S4 · Zasięg: kolizje aut, VehicleHit, takeHit
- Opis: Przy ścianie collideTraffic, VehicleHit i takeHit liczą siłę uderzenia bez ruchu auta ruchu ulicznego (brak prędkości względnej). Autor ADR-0116 8c2, 17.12.
- Status: naprawione (20.12, #1887 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: zderzenie czołowe z jadącym autem silniejsze niż z autem stojącym
- 20.12: naprawione przez ADR-0130 etap 2 (#1887): collideTraffic liczy prędkość względną; test vehicle-traffic-crash (czołowe 50 + 50 km/h jak ściana przy 50) i crash-acceptance (stojące przy 50 km/h ok. 0,074 wraku na uderzenie).

### G-1790 Próg stopu aut ruchu liczony w sekundach klatki, nie w czasie auta
- Ważność: S4 · Zasięg: auta ruchu przy skanerze, overdrive i doganianiu rozkładu
- Opis: tail-lights.ts liczy opóźnienie hamowania (BRAKE_DECEL 1 m/s²) na sekundach klatki. Przy spowolnieniu 0,6 stop zapala dopiero hamowanie ponad ok. 1,67 m/s² czasu auta, przy overdrive 0,3 ponad ok. 3,3 m/s² (żaden z 12 epizodów w sondzie nie ginie, stop świeci krócej: 398 i 281 klatek wobec 560). Przy doganianiu 1,3 stop zapala się już od 0,77 m/s² i trzyma do 0,38 m/s²: 930 dodatkowych klatek przy łagodnym odpuszczaniu (mediana 0,59 m/s²). Naprawa: dzielić zmianę ownSpeed przez dt czasu auta (skala świata × HURRY). Znalazł weryfikator G-1773 (sonda 40 s, $S/v-g1773-*.log).
- Status: naprawione (20.12, 1942 scalony); wcześniej: w PR (#1942, 20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, worktree-agent-adee5b8877a1ca5d8 894fac0d, do weryfikacji); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: engine

### G-1831 Testy skanu glitchy i bank-between ponad 75% limitu czasu na wolnym shardzie
- Ważność: S2 · Zasięg: CI, bramka Unit test time; blokuje PR-y niezwiązane ze skanem
- Opis: PR #1942 (tylko engine/tail-lights) dwa razy czerwony na Unit test time (run 50641064003, próby 1 i 2): glitch-scan.test.ts walker-on-car-lane 15,9-17,6 s w tempie main (80-88% z 20 s), prop-in-cornice 76%, vehicle-closeup-off-body 75%, vehicle-skin-remnant 77%, sim bank-between.test.ts 79%. Testy nie zależą od zmiany PR-a; potrzebny profil i skrócenie (ADR-0083), nie wyższy limit ani wyjątek bez powodu.
- Status: naprawione (20.12, 1957 scalony); wcześniej: w PR #1957; wcześniej: potwierdzone
- Pakiet właściciela: tools

### G-1827 Zderzenia radiowozów daleko od graczki grają dźwięk uderzenia
- Ważność: S3 · Zasięg: dźwięk
- Opis: Listener VehicleHit w packages/app/src/presenters/world.ts nie filtruje zdarzeń bez jej auta; zderzenie dwóch radiowozów poza zasięgiem słychać jak jej uderzenie. Znalezisko weryfikatora PIT (20.12).
- Status: naprawione (20.12, 1959 scalony); wcześniej: w PR #1959; wcześniej: zgłoszone
- Pakiet właściciela: app

### G-1657 Test „takes turns at crossings” (seed 4, 10) przechodzi bez yieldAtCrossing i giveWayToBody
- Ważność: S3 · Zasięg: testy ruchu, packages/sim/test/traffic.test.ts
- Opis: Fixer G-1651 19.12: po wyłączeniu yieldAtCrossing i giveWayToBody test crossings by the market dla seed 4 i 10 nadal przechodzi, więc reguły ustępowania na skrzyżowaniu nie mają testu, który je chroni.
- Status: naprawione (20.12, 1958 scalony); wcześniej: w PR #1958; wcześniej: w PR; wcześniej: potwierdzone
- Pakiet właściciela: packages/sim

### G-1824 Czarna plansza nad ulicą przy Kapucyńskiej: ekran albo reklama bez obrazu
- Ważność: S3 · Zasięg: duża plansza na linkach nad ulicą przy Lody na Bosaka, widoczna z daleka w dzień
- Opis: Zgłoszenie użytkownika 20.12 ze zrzutem z telefonu (dzień 2, 16:00, okolice Kapucyńskiej, minimapa: Kapucyńska): wielka plansza zawieszona nad ulicą jest jednolicie czarna z kilkoma białymi kreskami zamiast obrazu. Hipoteza użytkownika: źle wypalona plansza neonów albo atlasu ekranów (ADR-0051 reklamy, ADR-0058 etap 5 szyldy i ekrany z atlasu). Zrzut: scratchpad orkiestratora zgloszenia/czarna-plansza-kapucynska.jpg.
- Status: naprawione (20.12, 1956 scalony); wcześniej: w PR #1956; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine (mapcity)

### G-1668 Neony gry KLINIKA i KARAOKE przecięte gzymsem fasady
- Ważność: S3 · Zasięg: 2 neony gry: klinika (gzyms kordonowy w67499277 na froncie lokalu, 3,21–3,35 m), KARAOKE (gzyms w66309787, 4,49–4,59 m)
- Opis: Kontrola sign-in-cornice (G-191, 19.12): płyta neonu wchodzi w bryłę pasa gzymsu, który mapcity rysuje do 0,42 m poza obrysem; widać ucięty róg napisu jak SAKE przed G-160.
- Status: naprawione (20.12, 1956 scalony); wcześniej: w PR #1956; wcześniej: potwierdzone
- Pakiet właściciela: packages/engine (mapcity)
- Klucze skanu: sign-in-cornice krakowskie-2-0 319,-73; sign-in-cornice stare-miasto-0-1 554,-34

### G-1822 rej.py g-new liczy numer tylko z rejestru bieżącej gałęzi, nie z gałęzi otwartych PR-ów
- Ważność: S3 · Zasięg: każdy nowy glitch, gdy inna sesja albo PR dopisuje wpisy
- Opis: next_number bierze najwyższy G z docs/glitches.md i archiwum w bieżącym katalogu. 20.12 dało to dwa zdublowane numery: G-1544 w #1944 (inna sesja) i G-1817 w rejestrze orkiestratora, nadany chwilę po tym, jak #1944 dostał G-1817 (poprawione na G-1821). Kierunek: przy g-new i t-new uwzględnić też najwyższy numer z gałęzi origin/* (git grep po ### G-NNN), test z gałęzią z wyższym numerem; strażnik w after-merge albo round: ten sam numer w dwóch gałęziach.
- Status: naprawione (20.12, 1950 scalony); wcześniej: w PR #1950; wcześniej: w naprawie (20.12, gałąź fix/g1822-numer-z-galezi gotowa, PR gdy zwolni się miejsce); wcześniej: zgłoszone
- Pakiet właściciela: tools/rejestry

### G-1543 Potrącenie pieszego, które robi z auta wrak, nie wysyła VehicleWrecked
- Ważność: S4 · Zasięg: sim: strike.ts, auto gracza i ruch
- Opis: packages/sim/src/world/vehicle/strike.ts ignoruje wynik takeHit: gdy potrącenie dobija auto do wraku, VehicleWrecked nie idzie (stan auta wrak, ale bez zdarzenia: dźwięk, HUD, wyrzucenie kierowcy). Błąd sprzed ADR-0130 E1, znaleziony przy nim. Poprawka razem z ujednoliceniem dzielnika pieszych z CRASH_SPEC (ADR-0130 §8).
- Status: naprawione (20.12, 1944 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-455 Nokaut przy przechodniu, dobicie na oczach patrolu przed końcem telefonu: −3 zamiast −2
- Status: naprawione (20.12, 1944 scalony); wcześniej: zgłoszone (7.11, weryfikator #355; także na main)
- Ważność: S4 · Zasięg: kanał świadka nie wywołuje `dropBodyCalls`, więc telefon o napaści dolicza −1 po zgłoszonym zabójstwie; niespójne z zasadą jednego czynu (ADR-0070); przy okazji nieścisłe komentarze `WitnessCall.body` (`components/ai.ts:174`) i `Offence.body` (`context.ts:108`)
- Pakiet właściciela: packages/sim (crime-system)

### G-1816 Testy ruchu ponad 75% limitu czasu już na main (traffic.test.ts, traffic-bodies-shifted, traffic-wreck dwa pasy)
- Ważność: S3 · Zasięg: CI, bramka Unit test time, testy ruchu sim
- Opis: Pomiar przy ponowieniu ADR-0134 E3 (20.12): na main bez etapu traffic.test.ts (Tysiąclecia 0,93 limitu; skrzyżowania 0,76–0,83) i traffic-bodies-shifted (0,81) przekraczają regułę 75%; traffic-wreck dwa pasy na CI 9,6–17,0 s przy limicie 20 s (4 z 14 przebiegów ponad 15 s). To był rzeczywisty powód czerwieni main po #1926, nie sygnał kierunkowskazów (0,3–0,4% profilu). Limitów nie podnosimy: krótsze przypadki przy tym samym dowodzie.
- Status: naprawione (20.12, 1949 scalony); wcześniej: w PR #1949 (20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, testy skrócone na gałęzi worktree-agent-a61b8566cce50cc08 z walk-areas, weryfikacja w toku); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 20.12: #1942 czerwony dwa razy na Unit test time przez idle-hands-model (G-1154), start-city (ADR-0115 B1) i police-chase seed 3 (15,0 s w tempie main, ponad 75%). Naprawa G-1816 obejmuje też te trzy; potem main do #1942.

### G-1815 Patrol trafiony, potem leaveBeat: drugi strzał nie daje czynu assault
- Ważność: S4 · Zasięg: ostrzał patrolu, który schodzi z rewiru
- Opis: leaveBeat (packages/sim/src/systems/police-answer.ts:106) zdejmuje trafiony patrol poza jej wzrokiem i w tym samym kroku wprowadza go jako jednostkę w innym miejscu. keepShotCars (po G-1809) traktuje to jako to samo auto, więc drugi strzał nie daje czynu; komentarz w kodzie mówi „where it drove”. Tak samo na main. Do decyzji, czy to to samo pojawienie się auta. Znalazł weryfikator G-1809 (20.12).
- Status: naprawione (20.12, 1948 scalony); wcześniej: w PR #1948 (20.12, weryfikator PRZYJĘTE); wcześniej: w PR (20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, test przypina decyzję, gałąź fix/g1789-g1815-patrol, weryfikacja w toku); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1789 rammedPolice liczy zderzenie po linii środków aut, nie po normalnej styku
- Ważność: S4 · Zasięg: pościg, każde taranowanie patrolu
- Opis: Weryfikacja G-1786 (sonda 46 scen, $S/v-g1786-out*.txt): (1) wjazd 30 km/h w bok tylnej połowy patrolu jadącego 40 km/h nie daje policeAssault (zbliżanie po linii środków 0,95–4,2 m/s, po normalnej 8,3 m/s), tak samo 50 na 60 km/h; (2) otarcie bokiem o stojący patrol (10°, 30 km/h, 1,45 m/s w bok) daje policeAssault i obławę poziomu 2. Było na main. Naprawa: rammedPolice bierze TrafficHit.own i speed (crashIsHers z ADR-0130 E6, PR #1932) po scaleniu #1932. Dolna strona progu zbliżania w police-ram.test.ts pokryta tylko przy 0,5×RAM_SPEED (mutacja ×0,6 przeżywa): przy naprawie test z obu stron.
- Status: naprawione (20.12, 1948 scalony); wcześniej: w PR #1948 (20.12, weryfikator PRZYJĘTE); wcześniej: w PR (20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, gałąź fix/g1789-g1815-patrol, weryfikacja w toku); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: sim

### G-1810 Cywilne auto rozbite na wrak serią uderzeń poniżej RAM_SPEED nie daje wandalizmu
- Ważność: S4 · Zasięg: wandalizm aut ruchu
- Opis: Odpowiednik G-1787 dla aut cywilnych: wandalizm auta ruchu liczy się tylko z uderzenia powyżej RAM_SPEED (4 m/s), a auto dostaje uszkodzenia od HIT_SPEED (2,5 m/s). Seria słabszych uderzeń rozbija auto bez czynu. Do oceny, czy to zamierzone. Znalazł weryfikator G-1787 (20.12).
- Status: naprawione (20.12, 1943 scalony); wcześniej: w PR (#1943, 20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, razem z G-1809); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1809 rammedCars i shotCars liczą się po id: patrol wracający z rozkładu nie daje drugiego policeAssault
- Ważność: S4 · Zasięg: pościg, patrol po powrocie z rozkładu
- Opis: Ten sam rodzaj błędu co G-1788: zbiory rammedCars i shotCars trzymają id auta, a patrol wraca z rozkładu z tym samym id i cały. Taranowanie albo ostrzał takiego patrolu nie daje drugiego policeAssault. Znalazł autor poprawki G-1787/G-1788 (20.12). ADR-0130 „Ryzyka” opisuje stary klucz po id (Architekt).
- Status: naprawione (20.12, 1943 scalony); wcześniej: w PR (#1943, 20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, worktree-agent-a5fe2e781805e7c7a 9cc68060, do weryfikacji); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 20.12: ADR-0130 linie 62 i 109 dalej opisują klucz po id dla aut ruchu; po #1941 do poprawy przez Architekta.
- 20.12: do Architekta po scaleniu: ADR-0130 linie 18, 62, 81, 109 i ADR-0116 linie 626, 968 opisują klucz po id; reguła teraz: raz na pojawienie się auta.

### G-1814 pnpm mutate --auto-progi dobiera za mało testów powiązanych (RAM_SPEED bez crash-deeds i police-ram-floor)
- Ważność: S3 · Zasięg: tools/dowod, każda poprawka z progami
- Opis: Przy G-1809 --auto-progi przepuścił mutacje RAM_SPEED ×0,5 i ×3, bo dobór testów powiązanych nie wziął crash-deeds.test.ts ani police-ram-floor.test.ts, które próg sprawdzają. Z ręcznym plikiem mutacji obie wersje padają. Fałszywa zieleń automatu progów: autor może uznać próg za niesprawdzony z jednej strony albo za sprawdzony, gdy nie jest.
- Status: naprawione (20.12, 1945 scalony); wcześniej: w PR (#1945, 20.12, narzędzia, bez weryfikatora); wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1509 Modele ON_SOLID z geometrią na ziemi poza bryłą pod brukiem
- Ważność: S3 · Zasięg: myjnia, Rynek, Dolna Panny Marii, T1
- Opis: Klasa G-1503: wpis ON_SOLID przepuszcza model po stopie bryły, a część geometrii leży na ziemi obok pod brukiem: rd-cw-gantry 30,5 cm, rd-cw-chem 23, rd-ry-table 10,5, rd-cw-machine 10, rd-dp-bar 8, rd-t1-cart 8. Znalezisko poboczne G-1503.
- Status: naprawione (20.12, 1903 scalony); wcześniej: w PR #1903; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 fixer: ae6b7039 + 2f1c4fbd na worktree-agent-ac2ff0213eed054a2 (baza b97f43a3), hash bez zmian, gates core/sim/engine zielone, dowód i mutacje 8/8; czeka na weryfikatora.
- 18.12 weryfikator PRZYJĘTE. Uwaga: wierzch bramownicy y 3,943, najniższe świetlówki rd-cw-tubes 3,950: 0,7 cm prześwitu (było ok. 25 cm), wyglądają jak oparte; do decyzji obniżenie bramownicy albo uniesienie świetlówek. Zrzutu myjni brak.

### G-1507 Sztywny koc straganu wchodzi w ziemię na pochyłym Placu Zamkowym
- Ważność: S4 · Zasięg: Plac Zamkowy, 6 straganów
- Opis: Po podziale rd-pz-blanket (G-1503) koc leży na surfaceY swojego środka; na pochyłym placu najgłębszy punkt 0-5 cm, przy 6 straganach 10-16 cm, stragan (753,1; 189,0) na zboczu (teren +-45 cm) do 56 cm w ziemi. Znalezisko poboczne G-1503.
- Status: naprawione (20.12, 1903 scalony); wcześniej: w PR #1903; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 G-1503 r2 (b97f43a3): koc nachylony do płaszczyzny bruku; stragan 6 (753,1; 189,0) stoi na skarpie zamkowej ok. 54 cm/m, bez koca; przesunięcie straganu zmienia rozstawienie mebli, potrzebny kurator.

### G-1503 Koc straganu rd-pz-stall pod brukiem, ukryty wpisem ON_SOLID
- Ważność: S3 · Zasięg: Plac Zamkowy, 21 straganów
- Opis: Model rd-pz-stall ma ladę (bryła) i koc 1,6 x 1 m z towarem 1,25-2,25 m przed nią na ziemi (y 0..0,024). Sonda: bruk 0,3-28,6 cm nad wierzchem koca, w 15 z 21 ponad 4 cm. Wpis ON_SOLID plac-zamkowy/rd-pz-stall (margines 0,31) w scene-models-paving.test.ts uznaje scenę za czystą. Weryfikator G-1492.
- Status: naprawione (20.12, 1903 scalony); wcześniej: w PR #1903; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12: r1 NIE PRZYJĘTE: płaski koc na surfaceY środka; 8 z 21 koców ponad 4 cm pod brukiem na spadku, stragan 6 (753,1; 189,0, spadek 36 cm/m) 55,7 cm (przed 48,0), stragan 18 12,5 cm; test sprawdza tylko środek. r2 razem z G-1507 w toku.
- 18.12: r2 PRZYJĘTE (b97f43a3: koc nachylony do bruku, pole laid w core, ścinanie w rendererze). PR razem z G-1501 i G-1507 po scaleniu #1837 (gałąź worktree-agent-a65e7d12be838c587).

### G-1501 Modele w halach W-3 do 11 cm pod rysowaną podłogą
- Ważność: S3 · Zasięg: hale W-3
- Opis: Modele w halach W-3 stoją na W3_Y, a silnik rysuje podłogę na W3_Y + FLOOR_TOP (11,2 cm), więc ich dół może być schowany w podłodze. Hale są wyłączone z testu scene-models-paving. Znalezisko poboczne G-1492.
- Status: naprawione (20.12, 1903 scalony); wcześniej: w PR #1903; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12: PRZYJĘTE (c160ce0d, 4460ae89; gałąź worktree-agent-a65e7d12be838c587, baza #1837). Weryfikator: scene-models-paving liczy FLOOR_TOP sam zamiast importować W3_FLOOR_TOP (świadomie niezależne, dwie kopie liczby).

### G-1799 Radiowóz nie wymija zaparkowanego radiowozu na swoim pasie
- Ważność: S4 · Zasięg: lokalny
- Opis: Sonda naprawiacza G-1778: radiowóz A z wezwaniem stoi za zaparkowanym radiowozem B innego wezwania na swoim pasie ponad 80 s, dopóki graczka patrzy. Rząd (G-1778) tylko to omija przez postój za B. Do sprawdzenia: wymijanie przeszkód przez radiowóz na wezwaniu.
- Status: naprawione (20.12, 1939 scalony); wcześniej: w PR (#1939, 20.12); wcześniej: w naprawie; PRZYJĘTE r2 (20.12) na 3af2e856, czeka na PR; wcześniej: w naprawie; wcześniej: w naprawie; gotowe na gałęzi worktree-agent-a55582c21f93e1375, do weryfikacji (20.12); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim
- 20.12: weryfikacja r1 NIE PRZYJĘTE (v-g1799-raport.md): passedBy aut bez limitu reach trzyma objazd do dalekiej jednostki; PASS_AFTER i okno z tyłu wayRoundFree bez testu z obu stron. Poprawka w toku.
- 20.12: poprawka r2 277bc0c9..3af2e856 (sonda B na 160 m: 22,50 s aside 0 jak main; mutacje 30/30; bramki 7/7), do weryfikacji r2.

### G-1785 Tabela ORTHO_WIDTHS nie zgadza się z pomiarem z lokalnego ortofoto (249 a 310 dróg)
- Ważność: S4 · Zasięg: lokalny
- Opis: tools/orto/test/widths.test.ts „measures the city the same twice” pada lokalnie przy ortofoto w cache: tabela szerokości różni się od zatwierdzonej (249 a 310 dróg). W CI pomijany (skipIf(!cachedImage())), więc rozjazd jest niewidoczny. Bez związku z G-1743. Znalazł naprawiacz G-1743.
- Status: naprawione (20.12, 1935 scalony); wcześniej: w PR (#1935, 20.12); wcześniej: w naprawie (20.12, kurator PRZYJĘTE Z UWAGAMI: changelog i powody HELD z ID glitchy; PR przy < 5); wcześniej: w naprawie (20.12, fix/g1785-tabela-szerokosci 7a4c36f2, u kuratora); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: tools/orto

### G-1788 Patrol z tym samym id po zniknięciu wraku daje drugie −5 przy ponownym rozbiciu
- Ważność: S4 · Zasięg: lokalny
- Opis: ADR-0130 E6: wrak znika poza wzrokiem, patrol wraca z rozkładu z tym samym id i cały; jego ponowne rozbicie daje drugie −5. Odwrotnie przy wandalizmie: cywilne auto z tym samym id nie daje drugiego czynu (ryzyko w ADR-0130). Zgłosił autor E6.
- Status: naprawione (20.12, 1941 scalony); wcześniej: w PR (#1941, 20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, razem z G-1787; wandalizm aut ruchu liczony na pojawienie się auta, nie po id); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1787 Patrol rozbity na wrak samymi słabymi uderzeniami nie daje −5 u Tessen
- Ważność: S4 · Zasięg: lokalny
- Opis: ADR-0130 E6: police-car-wrecked liczy się tylko z uderzenia powyżej RAM_SPEED, które robi wrak; seria uderzeń poniżej 4 m/s rozbija patrol bez kary. Zgłosił autor E6.
- Status: naprawione (20.12, 1941 scalony); wcześniej: w PR (#1941, 20.12, weryfikator PRZYJĘTE); wcześniej: w naprawie (20.12, fix/g1787-g1788-czyny-zderzen d86164d8, do weryfikacji); wcześniej: zgłoszone (20.12)
- Pakiet właściciela: sim

### G-1773 Stop świeci we wszystkich autach ruchu przy wejściu w skaner i na końcu doganiania rozkładu
- Ważność: S3 · Zasięg: szeroki
- Opis: Transform.speed aut ruchu to prędkość pozorna po spowolnieniu (traffic-system.ts:757-758, velocity liczone z dt*scale przez ctx.dt). Wejście w skaner albo spowolnienie umiejętnością daje skok prędkości do 0,6, koniec doganiania (HURRY 1,3) skok 1,3→1; lampy stopu (ADR-0134 E2, tail-lights.ts) świecą wtedy ok. 0,7 s. Naprawa w kontrakcie (prędkość własna obok pozornej), sprawa Architekta. Znalazł weryfikator ADR-0134 E2 r2.
- Status: naprawione (20.12, 1934 scalony); wcześniej: w PR (#1934, 20.12); wcześniej: w naprawie (20.12, PRZYJĘTE r2 na fix/g1773-stop-predkosc-wlasna 78340683; PR przy < 5, po G-1786); wcześniej: w naprawie (20.12, r1 NIE PRZYJĘTE: brak testów progu STANDING z obu stron; autor dopisuje); wcześniej: w naprawie (20.12, a4e66759 na worktree agent-a8be6026870af8f30, weryfikacja); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: sim

### G-1786 Patrol wjeżdżający w stojące auto graczki daje jej policeAssault
- Ważność: S3 · Zasięg: lokalny
- Opis: rammedPolice (police-ram.ts) liczy prędkość względną razem z prędkością patrolu, więc patrol 40 km/h w stojące auto graczki (jej prędkość 0) daje policeAssault, wbrew komentarzowi „a patrol driving into her is none”. Potwierdzone testem autora ADR-0130 E6; poprawka: jej własna prędkość wzdłuż normalnej (TrafficHit.own) powyżej RAM_SPEED, jak w crash-deeds.
- Status: naprawione (20.12, #1933 scalony); wcześniej: w PR (#1933, 20.12); wcześniej: w naprawie (20.12, PRZYJĘTE na worktree agent-acc795549118a8e8a 56e7c7b4; PR przy < 5 otwartych, po #1932); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: sim

### G-1750 Ściana i zaparkowane auto dotknięte w jednym kroku: całe uderzenie liczone jako zaparkowane
- Ważność: S4 · Zasięg: sim, zderzenia auta z bryłami przy zaparkowanych (klin przy ścianie parkingu)
- Opis: Weryfikator ADR-0130 E5: crashIntoParked (parked-crash.ts:24-43) przypisuje całe uderzenie z collideSolids zaparkowanemu, gdy okrąg nadwozia jest w 5 cm od jego obrysu, także gdy auto uderzyło jednocześnie w ścianę. Auto bierze wtedy ok. 1/4 uszkodzeń ściany (równe masy), zaparkowane dostaje fałszywy udział. Poprawka: zapamiętać vel przed collideSolids, prędkość uderzenia w zaparkowane = min(wall, prędkość zbliżania wzdłuż normalnej jego obrysu), reszta jak ściana. Po scaleniu ADR-0130 E5.
- Status: naprawione (20.12, 1931 scalony); wcześniej: w PR (#1931, 20.12); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1783 Test car-seat-model drive przy samym limicie czasu na main
- Ważność: S3 · Zasięg: szeroki
- Opis: packages/engine/test/car-seat-model.test.ts, test drive: mediana na main 14,1 s, na AMD EPYC 7763 19,1 s, w PR #1923 na 8370C 20,2 s przy limicie 20 s (ponad 75% limitu już na main). Bramka limitów zatrzymuje PR-y bez związku z silnikiem (#1923). Do przyspieszenia, bez podnoszenia limitu. Znalazł naprawiacz G-1782.
- Status: naprawione (20.12, 1930 scalony); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: engine

### G-1743 Ubytek trawy przy dojeździe w232674460 po G-1724
- Ważność: S4 · Zasięg: niecala-1-0 (22..30; 345..358), ok. 10 m²
- Opis: Kurator przy przeglądzie G-1724: 39 komórek trawy na zieleni z ortofoto (pas przy ogrodzeniu obok dojazdu w232674460) przechodzi w goły teren; skan tego nie łapie (bare-on-cover +0). Propozycja kontroli skanu fill-removed-on-green (komórki wypełnienia na klasie green, które między bazą a przeliczeniem stają się gołym terenem; baza 39 próbek).
- Status: naprawione (20.12, 1929 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1782 Bramka czasu testów jednostkowych porównuje czasy bez względu na model CPU runnera
- Ważność: S3 · Zasięg: szeroki
- Opis: PR #1923 (zmiana tylko engine): Unit test time padł, bo shardy trafiły na AMD EPYC 7763 (ok. 1,72× wolniej niż 9V45): suma +19%, kilkadziesiąt plików sim i tools +50..+124% wobec main 09e3a1e na szybszych runnerach. Ponowienie samego joba czasu czyta te same artefakty, więc nic nie zmienia. Poprawka: przeliczenie czasów przez współczynnik CPU z logu shardu (Unit shard N: … CPU, model) albo porównanie tylko z referencją na tym samym modelu.
- Status: naprawione (20.12, 1927 scalony); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: tools

### G-1776 Radiowóz na sygnale stoi 5–6 s za autem, które zjechało mu w prawo na miejscu parkowania
- Ważność: S3 · Zasięg: lokalny
- Opis: Seed 3 testu police-siren: pod koniec drogi do wezwania auto 3002784 zjeżdża w prawo (aside 2,8) i staje z v=0 na Grafa s≈196 m, dokładnie tam, gdzie radiowóz parkuje; radiowóz czeka za nim ok. 6 s. Respond kończy się 0,6 s przed końcem okna 26 s. Naprawa skraca seed 3 o ok. 25% (G-1771). Znalazł naprawiacz G-1771.
- Status: naprawione (20.12, 1925 scalony); wcześniej: w naprawie (20.12); wcześniej: potwierdzone (20.12)
- Pakiet właściciela: sim

### G-1771 police-siren seed 3 przekracza 20 s na runnerze AMD EPYC 7763
- Ważność: S3 · Zasięg: packages/sim/test/police-siren.test.ts (ADR-0116 5c), CI
- Opis: Main 9227b387 i 1cf40392: test „the traffic ahead in its lane pulls over and lets it by … (seed 3)” pada limitem 20 s na 7763 (plik 48,8 s, shard 3); na szybszych runnerach przechodzi. Ten sam wolny runner co G-1764. Przyspieszyć test (bez podnoszenia limitu), np. krótsze okno symulacji albo wspólne przygotowanie mapy; dowód: czas lokalny i ≤75% limitu w tempie 7763 (1,72× 9V45).
- Status: naprawione (20.12, 1925 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 20.12: naprawiacz przyspieszył plik police-siren z ok. 10,4 do 7 s (przemiatania ciał, droga radiowozu raz na krok), seed 3 o 10–20%, za mało do 75% limitu na 7763; dalej przez G-1776 w tej samej gałęzi.

### G-1724 Dojazdy service=driveway na podwórzach cofają kostkę w pasie 5 m jak jezdnia
- Ważność: S4 · Zasięg: tools/osm-import bare-kerbs.ts, podwórza w całym mieście; np. w1150789882, w1150789880, w1376120097 przy Sądzie Okręgowym
- Opis: Agent G-1667: po wyłączeniu parkingów-placów z zarodków krawężnika dojazd service=driveway dalej jest jezdnią, więc kostka i trawniki podwórza ustępują w pasie 5 m, choć krawężnika ulicy tam nie ma. Razem z asfaltem bez reguły z ortofoto zostawia szew nawierzchni dziedzińca Sądu na x −200 (T-430; po wschodniej stronie ręczna poprawka corrections-zn.ts, G-627).
- Status: naprawione (20.12, 1920 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools
- 20.12: poprawka na gałęzi fix/g1724-dojazdy (e66312df, f8856d93, ed16b3b0, od gałęzi G-1667); 225 nowych kluczy przyjętych w trybie nocnym, zarejestrowane jako G-1734..G-1742.
- 20.12 przegląd kuratora PRZYJĘTE (ed16b3b0): +13 900 komórek (ok. 3475 m²), kostka 94,5% na paving, trawa 96,6% na green/canopy; ubytek 64 komórki (16 m², w tym trawa przy w232674460, osobny glitch); zmienione meble generowane: kratka przy Królewskiej usunięta, słupek (475,4; −166,9) rozpadł się na dwa, warianty graffiti i drzwi w 1_-1 i 2_2.

### G-1749 tools/e2e.sh używa podglądu vite ze starym dist bez ostrzeżenia
- Ważność: S4 · Zasięg: tools/e2e.sh, playwright reuseExistingServer, lokalne e2e
- Opis: Agent #1894: na porcie 4403 wisiał podgląd vite z dist sprzed kilku godzin; Playwright z reuseExistingServer go użył, więc lokalna migawka pochodziła ze starego kodu i różniła się od CI o 23%. e2e.sh nie buduje i nie porównuje czasu dist z HEAD. Do zrobienia: ostrzeżenie albo odmowa przy dist starszym niż HEAD/zmiany w src, albo budowa przed biegiem.
- Status: naprawione (20.12, 1917 scalony); wcześniej: w PR #1917; wcześniej: zgłoszone
- Pakiet właściciela: tools
- 20.12 poprawka 78263b94: e2e.sh kończy kodem 4, gdy dist starszy niż wejścia builda (tools/czekaj/src/dist.ts); uwaga: pnpm gates usuwa dist, więc e2e po bramkach wymaga pnpm build

### G-1772 Zatoki postojowe otagowane jak parking-plac rysowane jako plac przy jezdni (16 obrysów)
- Ważność: S4 · Zasięg: tools/osm-import (parkingi surface przy jezdni), 16 obrysów w 6 dzielnicach
- Opis: Nowa kontrola skanu lot-hugs-carriageway (propozycja kuratora z przeglądu G-1667): obrys amenity=parking surface z ≥25% obwodu w 1,5 m od jezdni (lub na niej) to zatoka otagowana jak plac; gra rysuje ją jako plac zamiast pasa postojowego. 16 obrysów, m.in. w522499471, w227698440 (na jezdni Nadstawnej), w522482244 (69%). Do oceny kuratora: w174600668 (Plac Czechowicza) i w227679484 (Ciasna) przy ulicach service z jezdnią. w1261814243 (z bazy kuratora) nie łapie się: 21%, reszta boku przy deptaku Karmelickiej bez jezdni.
- Status: naprawione (20.12, 1922 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: lot-hugs-carriageway chopina-0-0 -460,-160; lot-hugs-carriageway czechowka-1-2 350,720; lot-hugs-carriageway krakowskie-0-0 -80,-180; lot-hugs-carriageway krakowskie-0-0 10,-100; lot-hugs-carriageway krakowskie-0-1 0,110; lot-hugs-carriageway krakowskie-1-0 140,-130; lot-hugs-carriageway podzamcze-0-1 660,460; lot-hugs-carriageway podzamcze-0-1 620,550; lot-hugs-carriageway podzamcze-0-2 600,630; lot-hugs-carriageway podzamcze-0-2 550,670; lot-hugs-carriageway podzamcze-1-1 730,440; lot-hugs-carriageway podzamcze-1-1 800,470; lot-hugs-carriageway podzamcze-2-0 1030,220; lot-hugs-carriageway podzamcze-2-2 970,750; lot-hugs-carriageway stare-miasto-0-1 470,60; lot-hugs-carriageway stare-miasto-0-1 460,80

### G-1744 test:related nie wybiera vehicle-traffic-struck przy zmianie traffic-system.ts
- Ważność: S4 · Zasięg: tools/test-related, sim (testy ruchu)
- Opis: Agent ADR-0130 E4: zmiana w packages/sim/src/systems/traffic-system.ts (nowy traffic-wrecks.ts); pierwszy bieg bramek nie wybrał vehicle-traffic-struck, spadek wyszedł dopiero w ręcznym biegu testów ruchu. Sprawdzić, czy reguła zdarzeń z G-1721 (#1913) to pokrywa (VehicleWrecked/VehicleHit), a jeśli nie, dlaczego (hub index.ts, głębokość 3, limit 40).
- Status: naprawione (20.12, 1919 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools
- 20.12 poprawka b871c00a+30f86582 (worktree agent-aa837d67a30434203): pomocnik jednego źródła wybiera testy zdarzeń tego źródła; PR po zwolnieniu limitu. Przyczyna w E4 także: gałąź sprzed #1913. Zostaje: pomocnik dwóch źródeł (traffic-body-stretches.ts)

### G-1764 Main: Unit tests (2) przekracza 20 min, traffic-junction-drive 255 s → 379 s po #1909 i nie kończy się
- Ważność: S2 · Zasięg: CI main (pełne testy z pokryciem, shard 2), packages/sim/test/traffic-junction-drive.test.ts
- Opis: Main czerwony od b7852153: Unit tests (2) anulowany limitem 20 min w trzech biegach (b7852153, a80fcff3 próby 1 i 2); jedyny plik, który nie kończy się w anulowanym biegu, to traffic-junction-drive.test.ts. Czas pliku na main: 3bb4a8d7 254,6 s, 9227b387 (#1909 ADR-0130 E3, licznik uszkodzeń aut ruchu) 379,4 s (shard 2 wtedy 15,8 min, zielony). Od #1913 i #1914 pakiety bez zmian, więc albo spowolnienie E3 plus rozrzut runnera, albo zawieszenie. Do ustalenia przyczyna i naprawa bez podnoszenia limitów.
- Status: naprawione (20.12, 1921 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- 20.12 przyczyna: wolny runner AMD EPYC 7763 (1,72× wolniej niż 9V45), nie zawieszenie ani #1909; poprawka: piąty shard (gałąź ci/piaty-shard), decyzja nocna w decyzje.md

### G-1723 e2e touch-layout „settings in the pause menu scroll” czasem nie doczekuje HUD-u w 20 s
- Ważność: S4 · Zasięg: e2e/touch-layout.spec.ts:325 (telefon 844×390), CI
- Opis: Main cfc62c9e (#1906, zmiana tylko w sim focusPrompt) czerwony w E2E (5): expect(getByTestId('hud')).toBeVisible() z limitem 20 s pada w obu próbach (1,2 i 1,0 min); następny main 0f0a7435 z tą samą zmianą zielony. Start gry na telefonie w CI czasem dłuższy niż 20 s oczekiwania na HUD. Do ustalenia: co trwa przy starcie (ładowanie kafli, SwiftShader), nie podnosić limitu bez przyczyny.
- Status: naprawione (20.12, 1915 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: e2e

### G-1667 keepKerbs cofa wypełnienie dziedzińca Sądu Okręgowego w pasie 5 m od prywatnego parkingu
- Ważność: S4 · Zasięg: tools/osm-import bare-kerbs.ts, cała mapa (ok. 1240 próbek bare-on-cover przy Sądzie)
- Opis: Agent Lublina 19.12: landuse=commercial w1306444439 wypełniany, ale keepKerbs cofa wypełnienia w pasie 5 m od kawałka road (parking w1150789881), za którym leży goły asfalt, którego reguła nie kładzie; w pudełku 20×20 m wypełnienia 460 → 99 komórek. Możliwa poprawka: parkingi nie są zarodkami krawężnika (zmiana reguły w całym mieście).
- Status: naprawione (20.12, 1912 scalony); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: tools/osm-import
- 19.12 kurator #1881 (T-430): w obrysie w1306444439 po stronie Chopina 1446 m² gołego terenu, na ortofoto 2025-04 asfalt 987 m², kostka 212 m²; parking w1150789881 wypełniony w całości. Ten sam obszar w krakowskie-0-1 (x > −200) wypełniony placem, więc nawierzchnia urywa się na szwie x −200. Zasięg większy niż pudełko 20 × 20 m ze zgłoszenia.
- 20.12: reguła parking-plac bez zarodka krawężnika (41a20602); dziedziniec na zachód od x −200: bare-on-cover 1367 → 714, pas 5 m przy parkingu 416 → 116; szew zostaje (asfalt, dojazdy driveway). Decyzja użytkownika: nowe klucze skanu przyjęte, do rejestru.
- 20.12: poprawka na gałęzi worktree-agent-aaf1a61e5d1f2c0b5 (41a20602, 83ed67ce); 101 nowych kluczy skanu przyjętych i zarejestrowanych jako G-1725..G-1731.
- 20.12 przegląd kuratora PRZYJĘTE (83ed67ce): zmieniają się tylko powierzchnie square i grass, krawężniki i jezdnie bez zmian; dodane komórki zgodne z ortofoto (kostka 99,1%, trawa 98,4%). Propozycja kuratora: kontrola skanu lot-hugs-carriageway (obrys amenity=parking surface z ≥25% obwodu w 1,5 m od jezdni, czyli zatoka otagowana jak plac; baza 20 obrysów, np. w1261814243, w522499471, w227698440). PR po zwolnieniu limitu 5 otwartych.

### G-1684 Plama reflektora płaska na wysokości auta
- Ważność: S4 · Zasięg: vehicle-headlight-plan.ts:197: plama na t.position.y + 0.04; na wzniesieniu chowa się pod jezdnią z ostrym cięciem, na spadku wisi nad nią, ucina się na wyższym krawężniku
- Opis: Weryfikator #1894 (19.12), wniosek z geometrii, bez sondy. Druga uwaga S4: po wczytaniu zapisu nocą wszystkie auta mrugają naraz; dach daje ciemność 0 albo 1, więc pod krótką bramą światła mrugną i zgasną (histereza nie działa).
- Status: naprawione (20.12, 1894 scalony); wcześniej: w naprawie
- Pakiet właściciela: packages/engine (renderer)
- Poprawki b3f02eda i 43034132 w PR #1894: plama i snop wzdłuż spadku z heightAt (poza mostami), MIN_ON 3 s, auto nowe w widoku bez rozruchu. Czeka na ponowną weryfikację.

### G-1683 Snop reflektora ucięty jezdnią daje twardy klin światła
- Ważność: S3 · Zasięg: Każde auto ze snopem nocą (ADR-0134 etap 1, #1894): od ok. 3 m przed lampą dolna połowa stożka jest pod asfaltem, test głębokości tnie go ostrą linią do 18·k m (do ok. 25 m); to samo na ścianach i karoserii
- Opis: Weryfikator #1894 (19.12), NIE PRZYJĘTE. vehicle-headlight-plan.ts:15-17, 197, vehicle-headlights.ts:53-59: facing gasi tylko brzegi widziane z boku. Zrzuty sondy: scratchpad/v-a134e1-shots (base-nobeam, top-all). Test przyjęcia: zrzut z góry bez ostrych krawędzi, nowa migawka noc-reflektory.
- Status: naprawione (20.12, 1894 scalony); wcześniej: w naprawie
- Pakiet właściciela: packages/engine (renderer)
- Poprawka b3f02eda w PR #1894: spód stożka 2 cm nad jezdnią, snop wygasa ku jezdni (smoothstep 0,02–0,5 m). Czeka na ponowną weryfikację.
- Ponowna weryfikacja 11c650d5: NIE PRZYJĘTE. Na przyczółku mostu gradeOf czyta teren bez pomostów (heightAt), punkt 12 m dalej wpada w dolinę: spadek do -0,3 na płaskim, plama pod pomostem, snop przecina pomost przy vOver 0,8–1,6 m (klin wraca), skok spadku -0,3→0 w jednym kroku. Autor poprawia: wysokość z pomostami, wygładzanie spadku, test przyczółka.
- Runda 3 (7b3932d5): NIE PRZYJĘTE. roadUnder przyjmuje boczne próbki siatki 6×3 poza obrysem wąskiego pomostu (8,4–13,1 m w danych) przy aucie na pasie; klin wraca (550–2040 wierzchołków pod pomostem), narożnik plamy skacze 1,4–4 m. Autor: boki z Decks.surfaceAt albo odrzucanie bocznych, test z sondy weryfikatora.

### G-1732 Test targu w npr-perf zależy od reszty sekund zegara po wait
- Ważność: S4 · Zasięg: e2e/npr-perf.spec.ts (test targu, wait do 10:21)
- Opis: Agent ADR-0134 E1 (#1894): między ekranem playing a zamrożeniem gra biegnie w czasie rzeczywistym, więc zegar zostaje kilka sekund po pełnej minucie, a wait przesuwa tylko o całe minuty. Test targu przechodzi, bo tłum nie jedzie po rozkładach, ale kadr zależy od tempa maszyny. Poprawka jak w #1894: s.jump({ clock: { seconds } }) po teleporcie.
- Status: naprawione (20.12, 1914 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: e2e

### G-1733 selectRelated pada z ENOENT na pliku śledzonym, a usuniętym z drzewa
- Ważność: S4 · Zasięg: tools/test-related (select.ts, lista z git ls-files)
- Opis: Agent G-1721: selectRelated czyta całą listę z git ls-files i pada z ENOENT, gdy plik śledzony przez gita jest usunięty z drzewa roboczego (wyszło przy pnpm dowod z nowym plikiem w --files). Pliki nieobecne na dysku powinny być pomijane.
- Status: naprawione (20.12, 1913 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1721 test:related nie wybiera police-ram, police-siren i vehicle-wall-crash przy zmianie vehicle-system i domain-events
- Ważność: S4 · Zasięg: tools/gates test:related, sim
- Opis: Weryfikator ADR-0130 E3: zmiana w packages/sim/src/systems/vehicle-system.ts i core domain-events.ts; test:related wybrał 45 plików bez tych trzech, które słuchają VehicleHit (police-ram filtruje other === patrolId). Puszczone ręcznie: zielone. Zapytać, jak test:related liczy zależności (import grafu vs zdarzenia przez bus).
- Status: naprawione (20.12, 1913 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools

### G-1699 pnpm dowod urywa przebieg vitest w kopii tymczasowej
- Ważność: S4 · Zasięg: tools/dowod
- Opis: Weryfikator G-1092: pnpm dowod packages/sim/test/m4-contracts.test.ts --files packages/sim/src/systems/interaction-system.ts --base origin/main kończy się ELIFECYCLE bez przyczyny; reports/dowod/head.log urywa się na RUN, kopie.log pusty (/tmp/seki-dowod-*). Dowód zrobiony ręcznie. Do sprawdzenia: brak node_modules w kopii albo pamięć.
- Status: naprawione (20.12, 1911 scalony); wcześniej: odłożone (nie glitch: dowód zabity przez pkill innego agenta, 19.12); wcześniej: zgłoszone
- Pakiet właściciela: tools
- 19.12: przyczyna znaleziona, to nie usterka narzędzia: agent ADR-0130 E3 zrobił pkill -f tools/dowod w tym samym czasie i zabił proces nadrzędny dowodu weryfikatora G-1092 (raport agenta). Do zamknięcia jako nie-glitch; lekcja dla briefów: nie zabijać procesów po wzorcu, tylko własne PID-y.

### G-1517 Modele scen wpuszczone w bruk poza G-1509 (sonda wszystkich scen)
- Ważność: S4 · Zasięg: kilka scen
- Opis: Sonda G-1509 (tolerancja -1 mm): rd-gr-litter 13,8 cm, rd-w3-ladder-board 8,5, rd-lit-skid 7,5, rd-bk-booth 6,6, rd-lit-wreck 6,3 pod brukiem; shop-dressing/rd-c-papers 46 i 120 cm prawdopodobnie fałszywy alarm (wnętrze). Do sprawdzenia testem z scene-models-paving (G-1509) rozszerzonym na wszystkie sceny.
- Status: naprawione (20.12, 1903 scalony); wcześniej: w PR #1903; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 19.12 weryfikator #1903 NIE PRZYJĘTE: podłoga myjni rd-cw-bay wisi 6–12 cm nad wklęsłym brukiem (restingPlane podnosi płaszczyznę do najwyższego punktu), test nie ogranicza zawisu; budka Bramy róg 17,2 cm nad jezdnią. Runda 2 u autora (drapowanie podłogi, próg zawisu 3 cm).

### G-1361 ADR-0067: liczby etapu 1 nieaktualne (47 wież i 88 mostów, nie 41 i 80)
- Ważność: S4 · Zasięg: dokumentacja · Koszt: mały
- Opis: W ADR-0067 liczby etapu 1 są nieaktualne: jest 47 wież i 88 mostów, a ADR podaje 41 i 80.
- Status: naprawione (20.12, 1908 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: docs/adr (Architekt)
- Test przyjęcia: ADR-0067 podaje 47 wież i 88 mostów
- 19.12: #1881 (megabloki Chopiny) zmienia bliski rząd na 50 wież i 97 kładek; poprawić liczby w ADR-0067 po scaleniu #1881.
- 19.12 kurator #1881: policzone w skyline-layout-data.ts na chopina-fix 2ce6b5c2: near 50 wież i 97 kładek (main 47 i 88), docks 14 i 28 bez zmian, ring 88 megabloków (main 82, ADR-0067 podaje 77). Kładek z ruchem 125 (97 + 28; ADR-0067 podaje 116). Najbliższa wieża near 264 m od chunka (ADR: ok. 270 m), zachodnie wieże (x −778..−865) poza prostokątem Chopina o 278 m i więcej. Poprawić w ADR-0067 wszystkie trzy liczby po scaleniu #1881.

### G-1092 Po zabraniu skrzynki zlecenia może wrócić stary napis podpowiedzi
- Ważność: S4 · Zasięg: zlecenia odzyskania i infiltracji
- Opis: takeContractCrate (packages/sim/src/systems/interaction-system.ts) czyści focusId i wysyła InteractionFocusChanged z prompt null, ale zostawia session.focusPrompt. Po zamknięciu panelu showPrompt (app/controllers/compose.ts) kładzie z powrotem napis z session.focusPrompt, czyli już nieaktualny (zauważone przy G-1083, 3.12).
- Status: naprawione (19.12, 1906 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim (systems)

### G-1691 Rekwizyt w futrynie drzwi na kaflu Chopiny (w55896992)
- Ważność: S3 · Zasięg: chopina-0-1
- Opis: Pełny skan na chopina-fix po scaleniu main: nowy klucz prop-in-door-frame chopina-0-1 -406,2 (w55896992). Padał już w CI gałęzi przed scaleniem.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (#1881)
- Pakiet właściciela: osm-import
- Klucze skanu: prop-in-door-frame chopina-0-1 -406,2

### G-1690 Radiowóz stojący 4 m przed wlotem Grafa w Turystyczną: drugi mija go o 0,95 m (police-chase seed 2)
- Ważność: S2 · Zasięg: policja na mapie z Chopiną
- Opis: Po scaleniu main do chopina-fix (#1881) test police-chase 'three cars at heat 3 (seed 2)' pada stale: worst 0,91 m przy wymaganym > 5. Radiowóz …004 czeka na Turystycznej (#95, 376 m), bo …005 przecina mu drogę (side 5), ale stoi 4 m przed miejscem, gdzie Grafa wpada w Turystyczną (380 m); …005 mija go z 9,6 m/s w odległości 0,95 m (tylko SIDE_ROOM). Przechodzi bez besideRoom (G-1597, #1880). Przyczyna: G-1597 wobec czasów dojazdu na mapie z Chopiną. Logi $S/1881m-*.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (#1881)
- Pakiet właściciela: sim

### G-1666 traffic-bodies-beside seed 11 pada na mapie z Chopiną
- Ważność: S3 · Zasięg: ruch; blokuje #1881
- Opis: Agent Lublina 19.12: nie zbadany.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w naprawie (#1881 chopina-fix b7a16966); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- 19.12: weryfikator #1881 (2ce6b5c2) PRZYJĘTE Z UWAGAMI; G-1662 i G-1664 sprawdzone mutacją

### G-1665 traffic.test:215: auto na pasie w861145536 (tylko street_side) stoi w poprzek zakrzywionej 3 Maja, kąt 0,11 > 0,1
- Ważność: S4 · Zasięg: ruch, Krakowskie/3 Maja; blokuje #1881
- Opis: Agent Lublina 19.12: pas w861145536 bez nazwy ulicy, najbliższa ulica gry 3 Maja 14 m dalej; test mierzy kąt w najbliższym punkcie 3 Maja, którą zakrzywiła poprawka G-1546; logika z main daje to samo.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w naprawie (#1881 chopina-fix 7e72e348); wcześniej: potwierdzone
- Pakiet właściciela: packages/sim
- 19.12: weryfikator #1881 (2ce6b5c2) PRZYJĘTE Z UWAGAMI; G-1662 i G-1664 sprawdzone mutacją

### G-1664 police-pursuit czyta odstęp końców dróg dokładnie w 10. sekundzie, wynik zależy od chwili przeplanowania
- Ważność: S4 · Zasięg: packages/sim/test police-pursuit; blokuje #1881 (17 m)
- Opis: Agent Lublina 19.12: na mapie z Chopiną odstęp 17 m; test zależy od chwili przeplanowania, prawdopodobnie przez zmianę geometrii ulicy Grafa (G-1546/T-424), niepotwierdzone.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w naprawie (#1881 chopina-fix 7503678e); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- 19.12: weryfikator #1881 (2ce6b5c2) PRZYJĘTE Z UWAGAMI; G-1662 i G-1664 sprawdzone mutacją

### G-1663 police-chase seed 2 pada na mapie z Chopiną (odstęp 4,8 m; z kodem #1880 1,0 m)
- Ważność: S3 · Zasięg: policja, pościg; blokuje #1881
- Opis: Agent Lublina 19.12: police-chase seed 2 pada na tablicach Chopiny; kod z fix/g1597-melgiewska daje gorzej (1,0 m zamiast 4,8). Sondowane bez przeliczenia tablic.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w naprawie (#1881: 82132baa scalone do chopina-fix 15665f20); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- 19.12: weryfikator #1881 (2ce6b5c2) PRZYJĘTE Z UWAGAMI; G-1662 i G-1664 sprawdzone mutacją

### G-1662 police-over-tiles CALL_REACH: droga powrotna z wezwania wychodzi poza pierścień CALL_REACH po dołączeniu Chopiny
- Ważność: S3 · Zasięg: policja, packages/sim zasięg wezwań; blokuje #1881
- Opis: Agent Lublina 19.12: droga powrotna z wezwania na (1024; 320) czyta trasy Chopiny (Ogrodowa, zachodni koniec Krakowskiego Przedmieścia); elipsa drogi powrotnej wychodzi poza pierścień CALL_REACH, dotąd ukrywał to brzeg mapy. Pada także bez rewirów Chopiny.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w naprawie (#1881: fix/g1662-call-reach 487615ed scalone do chopina-fix 15665f20); wcześniej: potwierdzone
- Pakiet właściciela: packages/sim
- 19.12: weryfikator #1881 (2ce6b5c2) PRZYJĘTE Z UWAGAMI; G-1662 i G-1664 sprawdzone mutacją

### G-1631 Trasa trolejbusu Krakowskie Przedmieście 0-0.3:bt kończy się na skrzyżowaniu z 3 Maja, nadwozie wchodzi w pas 3 Maja
- Ważność: S3 · Zasięg: Krakowskie Przedmieście / 3 Maja (-108; -59), gałąź chopina-fix po scaleniu main
- Opis: Scalenie main do chopina-fix (0b2dc53e): trasa krakowskie-0-0.3:bt (388,7 m, tylko z Chopiną) kończy się na x -111,94 bez kontynuacji; niewidziany trolejbus jedzie do końca i znika dopiero tam, nadwozie wchodzi w pas 3 Maja. Seed 3, t 12,08 s: zderzenie z autem 3 Maja>Kołłątaja (trasa wydłużona przez Niecałą 441 → 464 m). Padają traffic-bodies-bend (Karłowicza seed 3) i traffic-junction-drive (Peowiaków seed 3, 3 Maja tuzin). Błąd był na gałęzi, ujawnił go inny rozkład pojazdów; 4 warianty logiki ruchu dają te same porażki, przyczyna w tablicach. Pokrewne G-1614 (koniec trasy trolejbusu w środku mapy). Blokuje PR Chopiny.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (PRZYJĘTE Z UWAGAMI 19.12; chopina-fix 9a509331 + poprawka uwag; PR przy <8); wcześniej: w naprawie (chopina-fix 74220c98, 9a509331; weryfikacja); wcześniej: potwierdzone
- Pakiet właściciela: tools (osm-import)
- Weryfikacja: dowód OK, tylko pasy krakowskie-0-0.3 ft/bt zmienione, determinizm OK. Przy scaleniu z fix/g1597-melgiewska konflikt w traffic-net.ts (lineAlong vs trolleyLine w gałęzi jednokierunkowej) i w tablicach: rozwiązanie trolleyLine(offsetLine(...)) i osm:props, sprawdzone próbnie 22/22.
- Uwagi weryfikatora poprawione na chopina-fix 8cc5e7c7 (komentarz o tagach OSM, test początków pasów co 1 m po nadwoziu); bramki zielone.
- Przy G-1633: na liście scalenia klucz lane-dead-end niecala-0-0 (-94,230) przy 3 Maja; do sprawdzenia, czy to ten sam przesunięty klucz co 9a509331.

### G-1605 Chopina 6: trawniki z ortofoto przy zachodniej ścianie leżą jako chodnik
- Ważność: S4 · Zasięg: Chopina 6, dziedziniec (x -368..-361, z -184..-241), T-428
- Opis: Po G-1591 (ISLAND_MAX 420) wysepka idzie w całości chodnikiem; dwa trawniki ok. 122 m² (z -184..-199 i -218..-241) wyraźne na nalocie 2025-04 (w r3 79% zieleni) giną. Poprawka trwalsza niż próg: islands() kładzie wysepkę w całości i dokłada trawę na płatach zieleni z nakładki. Proponowana kontrola skanu island-green-paved (płat zieleni >= 4 m² pod chodnikiem wysepki; baza 1 miejsce). Zgłoszenie kuratora 18.12, scratchpad topo-chopina-r4-raport.md.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (gotowe na chopina-fix 125891c8..9368395f; przegląd kuratora); wcześniej: zgłoszone
- Pakiet właściciela: tools (osm-import)
- Naprawa 19.12: streets/island-lawns.ts kładzie trawę na płatach zieleni z nakładki na wysepce chodnikowej (płat >= 4 m², szwy do 1 m, szer. >= 1 m, 3,3 m od jezdni). Chopina 6: 0 → 123,1 m²; w mieście 32 wysepki, ok. 750 m². Baza +4 klucze (landuse-bare/bare-on-cover -360,-240; sidewalk-gap -359,-176, sidewalk-width-jump -362,-175). Kontrola island-green-paved nie powstała (wymagałaby kopii logiki importera). Dowód, bramki 7/7, złoty hash bez zmian.
- Kurator 19.12: PRZYJĘTE Z UWAGAMI (sam poprawił T-428, 1e2870b0). 41 płatów w 32 wysepkach, 769,5 m², 80-100% zieleni na ortofoto; brak kolizji z przejściami, przystankami, wejściami; Podzamcze 5,8 m² placu → trawa przy wylocie ścieżki, łączność zachowana; klucze bazy zasadne (Karłowicza: pas 2,75 m przy krawężniku). chopina-fix gotowa do PR (G-1546, G-1544, G-1578, G-1591, G-1605).

### G-1591 Chopina: goła ziemia zamiast kostki przed w67884896 po przeliczeniu G-1546
- Ważność: S3 · Zasięg: Chopina, blok między ul. Chopina a w67884896 (x -381..-350, z -246..-150)
- Opis: Po pierwszym pełnym przeliczeniu G-1546 (611a91d7/b0ea0e31) wypełnienie chodnikiem (405 m²) zastąpiła łata trawy i placu; trawa na zieleni z ortofoto (122 m²) jest poprawna, ale zostało 103 m² gołej ziemi tam, gdzie ortofoto pokazuje kostkę lub asfalt. Klucze: 4 bare-on-cover, 5 landuse-bare, 5 ground-strip-gap, 2 kerb-gap-bare. Przyczyna nieustalona. Do poprawy przed scaleniem gałęzi Chopiny (kurator chopina-fix 18.12, scratchpad topo-chopina-fix-raport.md). Proponowana kontrola skanu bare-in-fill (baza: Chopina 103 m²).
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (chopina-fix d106f114 PRZYJĘTE; PR po bazie skanu); wcześniej: w naprawie (chopina-fix d106f114, ISLAND_MAX 400 -> 420; weryfikacja i kurator po wolnym slocie); wcześniej: potwierdzone
- Pakiet właściciela: tools/osm-import
- Runda 4 18.12, d106f114: dziedziniec Chopina 6 po G-1546 ma 413,7 m², ponad ISLAND_MAX 400 w graph-bands.ts islands(), więc trafił do reguły okrywy (asfalt jako goła ziemia). Próg 420 (w mieście między 400 a 420 m² tylko ta wysepka, następna 431 m²); chodnik 262,6 + 142,6 m² wraca, przepada 122 m² trawy z ortofoto. Uwaga: sztywny próg jest kruchy; trwalsza reguła: wysepka w całości, trawa tam, gdzie okrywa pokazuje zieleń.
- Weryfikator r4 18.12: PRZYJĘTE. Zmienia się tylko kafel -2_-1, jeden rekwizyt, index.json; znika 14 kluczy gołej ziemi. Nowy klucz nie podany przez autora: sidewalk-gap chopina-0-0 -362,-175 (0,50 m bez chodnika w paśmie, zastępuje sidewalk-step). Baza skanu -2_-1: 24 nowe klucze (głównie G-1546) do decyzji przed PR. ISLAND_MAX 420 ma ok. 11 m² zapasu do następnej wysepki (431 m²); utrata 122 m² trawy zgodna z regułą (greenShare 0,30 < 0,5).
- Kurator 18.12: PRZYJĘTE Z UWAGAMI; chodnik zgodny z ortofoto (kostka 55%, asfalt 27%), ale 122 m² trawy przy zachodniej ścianie znika: G-1605 / T-428.

### G-1578 Dwa auta trasy Karłowicza f+b zderzają się przy zawracaniu
- Ważność: S3 · Zasięg: Chopina, Karłowicza (-296; -195)
- Opis: Bez przesunięcia pasów zderzenie w ziarnach 12, 15, 28, 31, 32, 38; stąd porażka traffic-bodies-shifted ziarno 28 również na bazie chopina-fix e0a610c3 (znalezione przy G-1546).
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (chopina-fix 6f1743dc PRZYJĘTE; PR po bazie skanu); wcześniej: w naprawie (chopina-fix 6f1743dc heldAtCrossing; weryfikacja po wolnym slocie); wcześniej: w naprawie (57b6e6c9 NIE PRZYJĘTE: zakleszczenie na Mełgiewskiej; runda 4 chopina-fix); wcześniej: w naprawie (chopina-fix 03cdd21d, 57b6e6c9; weryfikacja); wcześniej: w naprawie (18.12); wcześniej: potwierdzone (blokuje PR Chopiny, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 weryfikator: na chopina-fix traffic-bodies-shifted ziarno 28 pada (35/36), na origin/main 24/24 zielone. BLOKUJE PR Chopiny; fixer na chopina-fix po kuratorze.
- Weryfikator 18.12 (57b6e6c9): NIE PRZYJĘTE. Zderzenia przy (-108; -150), ziarna 1-40: 11 -> 1 (ziarno 37 = G-1579); testy nie osłabione. Usunięty strażnik apart w traffic-system.ts:344 (giveWayToBody bez strażnika w gałęzi ruchu poprzecznego): goesFirst może przeczyć yieldAtCrossing drugiego auta i oba stoją. Mełgiewska/Andersa, ziarno 1, gracz (2401; 257): auta 3003266 i 3003299 czekają na 3002977 z trasy 93, ono czeka na nie; trasa 93 stoi 64-96 s; stanie 88,6 -> 217 (ze strażnikiem 91,1). Ruska/Lwowska stanie 1,8 -> 7,7. traffic-junction-drive sprawdza Mełgiewską tylko na ziarnach 3 i 7. Poprawka: przywrócić strażnika albo ustępować nadwoziu tylko temu, kogo reguła skrzyżowania i tak zatrzyma; test postoju Mełgiewska ziarno 1 drive(1, 2401, 282).stood <= ok. 120. Sondy: scratchpad v-g1578-*.
- Runda 4 18.12, 6f1743dc: heldAtCrossing(o, self) czyta regułę skrzyżowania z pasa drugiego auta; nie ustępuje nadwoziu tego, kogo skrzyżowanie i tak zatrzymuje. Mełgiewska stanie ziarna 1-6: 88,0/49,1/214,1/13,3/50,8/5,2 (przed G-1578 88,6/48,9/214,1/15,2/47,9/4,4; 57b6e6c9 217/28,6/211,6/23,1/169,8/5,0). Ruska 1,8 jak baza. Zderzenia 1-40 przy (-108;-150): 3 (G-1589, G-1579), Karłowicza 0. Testy postoju Mełgiewska ziarna 1 i 5. Bramki 7/7 (scratchpad chopina-r4-gates), hash bez zmian.
- Weryfikator r4 18.12: PRZYJĘTE. 10 skrzyżowań, ziarna 1-6: bez nowego zakleszczenia; Kowalska/Świętoduska/Furmańska zderzenia 18 -> 11; test postoju Mełgiewskiej z zapasem (88/51 wobec progu 120). Hash stoi.
- Chopina r5 18.12: gałąź chopina-fix 546d5e36 (przywrócony wpis T-416), 9791a1e2 (topografia T-416 poprawione, T-428), 991c1bd0 (baza skanu kafli -2_-1 i -1_0 wg listy kuratora). Skan 0 nowych, bramki 7/7. Czeka na PR (limit 8 otwartych).

### G-1544 Chopina: grunt odstaje od pasma schodów w745330762 o 0,089 m
- Ważność: S4 · Zasięg: Chopina (surowy import), schody w745330762 w chopina-1-1
- Opis: Test flight-ramps: w (-289,3; -3,0) grunt różni się od pasma biegu o 0,089 m przy progu 0,05 (7 stopni na 4,3 m). Gałąź lublin-chopina (surowy import 18.12), test nie luzowany.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (18.12, gałąź chopina-fix); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Diagnoza 18.12: schody do Sądu Okręgowego, podest +1,6 m w węźle siatki 2,5 m, punkt 2,08 m od pasa dostaje +0,089 m z interpolacji. Kod obiecuje teren mapy od jednej komórki (2,5 m), test wymaga 2 m. Opcje: komórka 1,25 m pod schodami z rampą (map:przelicz) albo sprawdzenie danych przez kuratora. Czeka na decyzję.
- 18.12 decyzja użytkownika (a): komórka 1,25 m pod schodami z rampą.
- 18.12 b22cb911 STEPS_CELL 1,25 m (flightGrid z parametrem, laidWith); test flight-ramps padał 0,056; ground-cut stare-miasto-0-0 zmieniony 55fa529c. Weryfikator i kurator w toku.
- 18.12 weryfikator PRZYJĘTE: ground-cut stare-miasto-0-0 dalej 0 cięć, zmiana skrótu uzasadniona; rekwizyty 1–4 cm zgodnie z terenem.
- 18.12 kurator: stopnie na rampie, grunt obok schodów do NMT (odchyłka 0,80 → 0,11 m), zmiany terenu do 0,23 m przybliżają do NMT.

### G-1546 Zderzenie w ruchu na 3 Maja / Żołnierzy Niepodległej po imporcie Chopiny (powrót G-075)
- Ważność: S3 · Zasięg: skrzyżowanie 3 Maja / Żołnierzy Niepodległej (-105, 90)
- Opis: Test traffic-junction-drive: 1 zderzenie w 1 z 12 ziaren, przy większym ruchu z zachodu po dołożeniu Chopiny; ten sam objaw co zamknięty G-075. Gałąź lublin-chopina.
- Status: naprawione (19.12, 1881 scalony); wcześniej: w PR #1881; wcześniej: w naprawie (18.12, gałąź chopina-fix); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Diagnoza 18.12: zderzenie nie przy 3 Maja, tylko dwa trolejbusy z naprzeciwka na Krakowskim (-246; -68): pasy 3,2 m od siebie, uskok osi 0,6 m na 6 m (przesunięcie z orto drogi w154962958 schodzi do zera na węźle wspólnym z niepomierzoną w300663416); goesFirst przy remisie oddaje pierwszeństwo po id, ustępujący staje ciałem na drodze. Ziarna 1–30: 11, 14 (-112; -59) i 29 (miejsce G-075, 3 zderzenia). Opcje: rampa bez uskoku w imporcie (map:przelicz) albo zmiana reguły pierwszeństwa (pomiar G-744, G-999, G-1081). Czeka na decyzję.
- 18.12 decyzja użytkownika (a): rampa bez uskoku w imporcie (docs/decyzje.md).
- 18.12 diagnoza poprawiona: w300663416 pomierzona, obie drogi -0,6 m BDOT10k, rampa 0,1 do węzła x -242 dawała V pasa (zgięcie 0,216 rad). Poprawka b0ea0e31 runOnEnds (średnie przesunięcie na styku dróg tej samej nazwy, 51 końców); test traffic-lane-run-on. Weryfikator i kurator w toku.
- 18.12 weryfikator PRZYJĘTE (v1546-raport): 51 dróg/56 końców, wszystkie orthoPieces, koniec bitowo wspólny, skręt do 6,7°; ziaren z kolizją w przeglądzie shifted 1–40 tyle samo (9), Krakowskie x -242 czyste.
- 18.12 kurator ZGODNE Z UWAGAMI (k1546-raport, T-424 w 2889cce0): Krakowskie x -242 oś prosta (0,94 → 0,34 m od BDOT), średni błąd 51 końców 0,58 → 0,48 m; REGRESJA T-424: runOnEnds obejmuje 3 drogi dopasowane do chodników, uskok osi Grafa 0,95 m, Podzamcze 0,5 m, Grafa 0,22 m. Poprawka (tylko orthoPieces) i G-1578 w toku na chopina-fix; proponowana kontrola skanu street-end-jog.
- Sprostowanie kuratora 18.12: przegląd G-1546 podał scan:diff 0/0 błędnie; pełne przeliczenie 611a91d7/b0ea0e31 wnosi nowe klucze (G-1591, G-1592, reszta to przesunięcia do 12 m).
- Skutek uboczny runOnEnds (611a91d7) w #1881: krawężnik Prusa odsunięty o ok. 0,4 m, znak Prusa 02 (n1088932038) wypadał poza SPOT_REACH 6 m. d102522c: SPOT_REACH 6,5 m, znak wraca 0,5 m od pozycji z main; test props-stop-signs 35/17 (dwa przystanki Chopiny: Krakowskie Przedmieście 02 i 04).

### G-1648 Zderzenie na łuku Andersa (2369; 318) w ziarnie 4 na bazie #1880
- Ważność: S3 · Zasięg: łuk Andersa przed Mełgiewską, nabrzeze (2369; 318)
- Opis: Weryfikator G-1640 (sonda drive 60 s, ziarna 1–8): zderzenie brył w ziarnie 4 jest już na 6eea4c13 (#1880), także z G-1640. Dane: scratchpad v-g1640-sonda-base.txt.
- Status: naprawione (19.12, 1898 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- e5ebdf84 na fix/g1640-andersa: przyczyna na zjeździe z ronda Cybulskiego (2531; 263), tooLateFor czyta bryły każdego pojazdu spoza odcinka pasa; G-1597 suma 114,5 poj·s (limit 123); czeka na weryfikatora
- weryfikator: PRZYJĘTE (e5ebdf84; rondo Cybulskiego postoje +5%, bez nowych długich)

### G-1647 Najazd dwóch aut trasy Grafa > rondo > Mełgiewska przy (2378; 322) po tablicach G-1630
- Ważność: S3 · Zasięg: łuk Andersa / Mełgiewska, nabrzeze (2378; 322)
- Opis: Weryfikator G-1640/G-1630 (sonda drive, ziarno 8, t 54,4 s): auto najeżdża przy 0,93 m/s na stojące auto tej samej trasy. Na bazie 6eea4c13 nie ma; identyczne z samym G-1630 (bez G-1640), więc skutek zmiany tablic. Dane: scratchpad v-g1640-sonda-s8.txt.
- Status: naprawione (19.12, 1898 scalony); wcześniej: potwierdzone; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- 6f2ba0e4 na fix/g1640-andersa: freeFor przy RESYNC sprawdza drogę hamowania do pojazdu z przodu; dowód 0/190/187 → 0; czeka na weryfikatora
- weryfikator: PRZYJĘTE (6f2ba0e4)

### G-1646 Strażnik bodiesMeet w standsForBody bez testu: mutacja „każdy stojący pojazd innego pasa” przeżywa testy ruchu
- Ważność: S4 · Zasięg: packages/sim traffic-system.ts:283 (G-1458, G-1597, G-1640)
- Opis: Weryfikator G-1640: zastąpienie standsForBody przez o.vehicle.v === 0 przeżywa 26 plików testów ruchu i hash; reguła onItsWay łapie stojący pojazd na drodze patrzącego, więc żaden test nie odróżnia warunku. Potrzebny test, w którym stojący pojazd innego pasa nie ustępuje patrzącemu.
- Status: naprawione (19.12, 1898 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- 08b7f54f test w traffic-leader.test.ts; mutacja usuwająca samo bodiesMeet przeżywa (strażnik działa tylko przy niemal stykających się bryłach)
- weryfikator: PRZYJĘTE Z UWAGAMI (08b7f54f); reszta strażnika osobnym wpisem

### G-1640 Postój 16,5 s trolejbusu i auta na przejeździe Andersa przez Mełgiewską po G-1630
- Ważność: S4 · Zasięg: Andersa x Mełgiewska (nabrzeze, x ok. 2368)
- Opis: Z łatką G-1630 (scratchpad g1630-wip.patch: pas trolejbusu na wschód od wlotu Andersa) test G-1597 w ziarnie 3 daje najdłuższy postój 16,5 s przy progu 15: trolejbus na Andersa i auto z pasa :1 obok stoją razem ok. 16 s na przejeździe przez Mełgiewską na zachód, oba blocked 0, bez przystanków. Prawdopodobnie wzajemne ustępowanie jak G-1458. Blokuje G-1630.
- Status: naprawione (19.12, 1898 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Naprawione na fix/g1640-andersa 6dd81f31 (lookAhead pomija pojazd innego pasa, który stoi i ustępuje bryle patrzącego; test traffic-leader.test.ts, dowód pada/przechodzi); hash bez zmian; mutacja v===0 przeżywa (testy nie odróżniają warunku). Czeka na weryfikatora.
- Weryfikator 19.12: PRZYJĘTE Z UWAGAMI (dowód pada/przechodzi, hash 10/10, bez ścieżki do zderzenia; strażnik standsForBody bez testu = G-1646).

### G-1630 Trolejbus na wschód startuje na krawędzi mapy na odcinku Mełgiewskiej bez przewodu
- Ważność: S4 · Zasięg: Mełgiewska na zachód od Andersa (w849891711)
- Opis: Weryfikacja G-1614: trasa Mełgiewska 0-0.0:t na wschód zaczyna się na krawędzi mapy na odcinku Mełgiewskiej bez trolley_wire w OSM (849891711, ok. 108 m przed Andersa), a jej własny trolejbus tam startuje. Lustro końcówki, którą G-1614 ucięło na zachodzie.
- Status: naprawione (19.12, 1898 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools (osm-import)
- Kurator G-1614 19.12: to samo co T-429 (na gałęzi fix/g1597-melgiewska 84123767): trasa nr 88 na wschód 108 m Mełgiewską w172992308/w849891711 bez przewodu, było już na main. Poprawka: pas trolejbusu na wschód od włączenia Andersa (s 108). Propozycja kontroli skanu: pas trolejbusu >30 m nad drogą OSM bez trolley_wire.
- Łatka gotowa (scratchpad g1630-wip.patch), niezacommitowana: pogarsza test G-1597 (ziarno 3, 16,5 s > 15 s). Czeka na G-1640.
- Wprowadzone na fix/g1640-andersa d1fa14e9 (łatka) po G-1640: G-1597 8 ziaren najdłuższy 4,5 s, suma 103,0 poj·s (było 6,9/123,2); trolejbusów 14. Czeka na weryfikatora.
- Weryfikator 19.12: PRZYJĘTE Z UWAGAMI (przebieg zgodny z trolley_wire w OSM: Andersa 233288741 > 384643917 > węzeł 302585044 > Mełgiewska; 14 trolejbusów, tras 7 → 6). Uwaga: przy tablicach G-1630 nowy najazd w ziarnie 8 = G-1647.

### G-1526 Długi odcinek wody w dalekiej komórce znika razem z jej gruntem
- Ważność: S3 · Zasięg: Bystrzyca, długie cieki przypisane do jednej komórki
- Opis: Warunek d < lod.ground w packages/engine/src/renderer/cell-stream.ts:46 liczy odległość od granic komórki. Długi kawałek wody przypisany do dalekiej komórki, choć część leży blisko kamery, znika razem z jej gruntem. Po G-1522 jest Cell.waterBox z geometrii wody; mógłby zastąpić d także w tym warunku. Znalezione przy weryfikacji G-1522 (PR #1841).
- Status: naprawione (19.12, 1899 scalony); wcześniej: w PR #1899 (strażnik testowy, decyzja użytkownika 19.12; poprawka niepotrzebna); wcześniej: później (19.12: nie odtwarza się na 74fc1f08, do zamknięcia albo strażnika); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- Sonda fixera 19.12 (74fc1f08): import przycina grunt do prostokąta chunka (clipRingToRect), woda wystaje z komórki najwyżej 74 m (Czechówka), znika najwcześniej 246 m na low; pod mgłą udział koloru wody do 5% (low, rig dzienny), na high/medium 0,0003. Propozycja: zamknąć albo S4 ze strażnikiem w water-fog-reach.test.ts (wystawanie < MAP_LOD.low.ground − waterReach(DAY_RIG)). Poprzedni commit acbd5a0c błędnie podaje status niepotwierdzone (odrzucony przez rej.py).
- Użytkownik 19.12: strażnik testowy. PR #1899 (d1a59341): water-fog-reach.test.ts, udział koloru wody pod mgłą przy zgaśnięciu z gruntem komórki < 6% (dziś 5,2%, 74 m).

### G-1609 scan:tiles na wybranych kaflach wywraca kontrakty bez Podwala
- Ważność: S4 · Zasięg: narzędzie glitch-scan, skan części kafli
- Opis: scan:tiles -2_-1 -1_0 wywraca 3 rodzaje contract-* błędem no chunk podwale-1-1 among the chunks given: CORE_DISTRICTS w tools/glitch-scan/src/scan-tiles.ts nie ma dzielnicy podwale. Z kaflami Podwala (3_-1, 4_-1, 3_0, 4_0) przechodzą, bez nowych kluczy. Znalezione przez chopina-fix r5.
- Status: naprawione (19.12, 1902 scalony); wcześniej: w PR #1902; wcześniej: w naprawie (gotowe na gałęzi worktree-agent-a29fb7b2445738cdb 4e28b874; czeka na PR przy <8); wcześniej: zgłoszone
- Pakiet właściciela: tools
- Naprawa 19.12: contract-* tworzą Simulation nad WORLD_CHUNKS, a plan gruntu wskazuje chunk każdego pomostu (podwale-1-1 w 4_0, czechowka-0-1 w 0_1); PLANNED_CHUNKS z GROUND_PLAN_TABLE, loadTiles zawsze wczytuje ich kafle. Pełny skan 7025 → 7025 kluczy. Dowód, mutacje 4/4, bramki 7/7. Bez weryfikatora (narzędzie).

### G-1687 Tabliczki numeru w cokole budynków na stoku (21 miejsc): pas cokołu rośnie z bazą budynku
- Ważność: S4 · Zasięg: 21 kluczy prop-in-cornice: Stare Miasto 7, Podzamcze 6, Czechówka 5, Niecała 2, Krakowskie 1
- Opis: Skan G-1672 etap 2 (cokół jako bryła, plinthBand jak w rendererze). Na stoku baza budynku leży 2–3 m nad stopą, a cokół sięga do bazy + 0,55 m, więc obejmuje tabliczkę house-plate wiszącą ok. 2,2 m nad ulicą (np. w66293199: stopa -3,30, baza -1,10, tabliczka -0,84..-0,60). Jedna przyczyna: wysokość tabliczki liczona od ulicy, a cokół od bazy (albo odwrotnie). Wyglądu w przeglądarce nie sprawdzono.
- Status: naprawione (19.12, 1900 scalony); wcześniej: w PR #1900 (fałszywe trafienie skanu: tabliczka liczona modelem bliskim zamiast bakeDecal; gra poprawna); wcześniej: zgłoszone
- Pakiet właściciela: packages/engine (renderer, facade), tools/osm-import
- Klucze skanu: prop-in-cornice czechowka-0-0 299,232; prop-in-cornice czechowka-0-2 209,680; prop-in-cornice czechowka-0-2 248,734; prop-in-cornice czechowka-1-0 410,228; prop-in-cornice czechowka-1-1 456,507; prop-in-cornice krakowskie-1-0 45,-198; prop-in-cornice niecala-0-0 -190,336; prop-in-cornice niecala-1-0 93,353; prop-in-cornice podzamcze-0-1 527,489; prop-in-cornice podzamcze-0-2 692,622; prop-in-cornice podzamcze-1-2 855,623; prop-in-cornice podzamcze-1-2 790,732; prop-in-cornice podzamcze-1-2 828,735; prop-in-cornice podzamcze-1-2 843,739; prop-in-cornice stare-miasto-0-1 538,66; prop-in-cornice stare-miasto-1-1 669,77; prop-in-cornice stare-miasto-1-1 660,93; prop-in-cornice stare-miasto-1-1 662,96; prop-in-cornice stare-miasto-1-1 666,101; prop-in-cornice stare-miasto-1-1 680,118; prop-in-cornice stare-miasto-1-1 623,138
- Na chopina-fix pełny skan znajduje prop-in-cornice chopina-1-0 -317,-223 (tabliczka domu w cokole w67884891). Sprawdzić po scaleniu #1900 (wysokość wg wariantu); jeśli zostanie, osobny glitch.

### G-1689 Skan kerb-gap-bare przekracza limit 20 s na wolnym shardzie CI (20,4–20,6 s)
- Ważność: S3 · Zasięg: CI Unit tests (1): #1870 i #1898 czerwone 19.12; na main 12,5 s; frontage-bare 15,6–16,0 s blisko limitu
- Opis: glitch-scan.test.ts: 'finds no new place of kerb-gap-bare' padł na timeout 20 s w dwóch PR-ach (20381 ms i 20575 ms), na shardzie, na którym frontage-bare trwa 15,6–16 s. Na main ten sam test 12,5 s. Test powyżej 75% limitu na wolnym runnerze łamie regułę limitów; przyspieszyć kontrolę (indeks przestrzenny, wspólne liczenie z frontage-bare) bez podnoszenia limitu. Sprawdzić, czy wzrost z 12,5 s nie pochodzi z ostatnich zmian kafli.
- Status: naprawione (19.12, 1901 scalony); wcześniej: w PR #1901; wcześniej: zgłoszone
- Pakiet właściciela: tools/glitch-scan

### G-1573 Brak kontroli skanu lod1-over-nmpt dla wysokości z LoD1
- Ważność: S4 · Zasięg: skan glitchy, przyszłe importy
- Opis: Po G-1560 wysokość domyślna bierze LoD1 bez progu, a height-vs-lod1 porównuje z LoD1; kurator proponuje kontrolę: budynek lod1, wierzch − rozpiętość NMT pod obrysem − NMPT p50 > 4 m, baza 1 (r5601275/1 VIVO, T-395).
- Status: naprawione (19.12, 1870 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1572 Probostwo 19 o kondygnację wyżej niż sąsiedzi
- Ważność: S4 · Zasięg: jeden budynek (Krakowskie, 431,9; 609,7)
- Opis: Po G-1560 w227679344 bierze LoD1 18,7 m (6 kondygnacji) przy NMPT p50 17,0 m, a sąsiednie Probostwo 21 i 23 mają po 5; najpewniej 5 kondygnacji, nie sprawdzone w terenie (kurator, T-421).
- Status: naprawione (19.12, 1870 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1571 scan:tiles z częściowym zbiorem kafli pada w kontrolach contract-* na brakującym chunku
- Ważność: S4 · Zasięg: narzędzie skanu
- Opis: pnpm scan:tiles dla kafli -1_-1 -1_0 0_1 1_-1 1_2 3_2 pada w 3 rodzajach contract-* z błędem 'the ground's plan: no chunk podwale-1-1 among the chunks given', bo plan gruntu potrzebuje chunka spoza podanych kafli; w pełnym zakresie przechodzi. Nie sprawdzono, czy tak samo na main. Znalezione przy G-1560.
- Status: naprawione (19.12, 1870 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1560 Czwartek 20 w73833778 za niski o ok. 10 m
- Ważność: S3 · Zasięg: Podzamcze, (976; 778), jeden budynek
- Opis: Kontrola height-under-nmpt (G-1548, PR #1865): LoD1 20,1 m, NMPT p50 30,0 m, 91% oczek obrysu na 28–40 m (płaski dach), NMT płaski. Prawdopodobnie zły dobór obrysu LoD1. Przegląd kuratora 18.12.
- Status: naprawione (19.12, 1870 scalony); wcześniej: w PR #1870; wcześniej: w naprawie (18.12); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 poprawka 223d98bc+b39baca5 (worktree agent-aa4e0998df78a671b): próg LOD1_MAX_CHANGE tylko dla wysokości z building:levels; Czwartek 20 30,0 m (NMPT 30,0), 10 budynków w 6 kaflach bliżej NMPT. Bramki 7/7, dowód OK. Kurator w toku.
- 18.12 kurator ZGODNE Z UWAGAMI (k1560-raport): 10 budynków potwierdza NMPT, Probostwo 19 +1,7 m (G-1572); props.json deterministycznie; T-421 (T-407 zajęty); kontrola lod1-over-nmpt jako G-1573.

### G-1619 keptOnHunt zwraca true dla jednostki policji w stanie return
- Ważność: S4 · Zasięg: sim/systems/ai, pościg policji
- Opis: Funkcja keptOnHunt daje true także dla radiowozu wracającego (return), więc może utrzymywać go w obławie. Skutki niezbadane. Znalezione przy G-1588.
- Status: naprawione (19.12, 1897 scalony); wcześniej: w naprawie (gotowe na gałęzi policji fix/g1530-g1531 502ee0dd; bez skutku w grze — 24 653 wywołań, 0 dla return; poprawka kontraktu z testem, bramki 7/7; bez osobnego weryfikatora); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi policji; g1619-gates); wcześniej: zgłoszone
- Pakiet właściciela: sim (systems/ai)

### G-1531 Strzały wrogów trafiają cywilów i strażników na linii ognia
- Ważność: S3 · Zasięg: AI walki: strzelcy piesi i strzały z okna radiowozu
- Opis: hitscan bierze każdą postać z ciałem i zdrowiem; w AI nie ma kontroli ognia bratobójczego. Sonda: postać w połowie odcinka okno–graczka dostała 27 punktów z 3 strzałów. Do decyzji: sprawdzać linię przed strzałem (clearShot bez postaci) albo przyjąć jako zamierzone. Znalezione przy weryfikacji 6c2.
- Status: naprawione (19.12, 1897 scalony); wcześniej: w naprawie (fix/g1530-g1531 PRZYJĘTE, PR po scaleniu #1850); wcześniej: w naprawie (fix/g1530-g1531 na #1850, weryfikacja); wcześniej: w naprawie (nad #1850, 18.12); wcześniej: potwierdzone (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 decyzja użytkownika: Tessen nie strzela przez swoich i unika cywili, gangi bez kontroli (docs/decyzje.md). Naprawa po scaleniu #1850 (window-gunner).

### G-1530 Strzał z okna radiowozu idzie przez bryłę własnego auta
- Ważność: S3 · Zasięg: pościg Tessenu, strzały z okna (ADR-0116 6c2)
- Opis: Pasażer strzela zawsze z prawego okna (window-gunner.ts), a graczka w pościgu bywa zwykle po lewej: w scenariuszu Grafu 4 z 4 smug przechodziło przez własny radiowóz. Poprawka: okno po stronie graczki (windowOf ze znakiem strony). Znalezione przy weryfikacji 6c2.
- Status: naprawione (19.12, 1897 scalony); wcześniej: w naprawie (fix/g1530-g1531 PRZYJĘTE, PR po scaleniu #1850); wcześniej: w naprawie (fix/g1530-g1531 na #1850, weryfikacja); wcześniej: w naprawie (nad #1850, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 decyzja użytkownika (AskUserQuestion): zacząć przed scaleniem #1850, na jego gałęzi, osobny PR po scaleniu.

### G-1675 Skan: kolor narysowany niezgodny z kolorem i materiałem z OSM (uogólnienie green-wall-plastered i brick-plastered)
- Ważność: S4 · Zasięg: Wszystkie budynki i części z building:colour (38), roof:colour (23), building:material (6), roof:material (11) w data/osm; dziś kontrole tylko dla cegły w tynku (G-244) i zielonej miedzi w tynku (G-272, #1892), obie czytają wyłącznie frame.style.plaster
- Opis: Decyzja użytkownika 19.12 (uogólnić strażnika). Jedna kontrola osm-colour-drawn: kolor podany w OSM (ściany, dach) porównany z kolorem, który gra rysuje na ścianach, strefach upper, dachu i hełmach z przepisów zabytków, odległością ΔE w CIELAB (próg do ustalenia z rozkładu, start 25); materiał daje rodzinę kolorów (brick czerwono-brązowa, roof_tiles czerwona lub brązowa, metal szara albo zielona patyna, stone); wartości nieczytelne (np. roof:colour=ciemny) jako osobny rodzaj. brick-plastered i green-wall-plastered zostają jako przypadki szczególne w teście. Kolejka: feature-builder po G-1672.
- Status: naprawione (19.12, 1895 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools (glitch-scan)
- cafe68ad: osm-colour-drawn i osm-colour-unreadable (CIEDE2000, progi 25 i 12); brick-plastered i green-wall-plastered jako przypadki szczególne. Klucze w G-1685 i G-1686. Poboczne: 49 elementów ma tagi, rysowanych 28 (z 18 sklepów #DBC6AF na Podwalu gra ma 3); docs/topografia.md wymienia stare nazwy kontroli.

### G-1614 Trolejbus włącza się w trasę 89 kończącą się w środku mapy
- Ważność: S4 · Zasięg: Mełgiewska, trasa 89 (po scaleniu #1843)
- Opis: Trasa 89, w którą włącza się trolejbus, kończy się w środku mapy bez kontynuacji. Nie badane. Znalezione przy G-1597.
- Status: naprawione (19.12, 1880 scalony); wcześniej: w naprawie (PRZYJĘTE, kurator PRZYJĘTE Z UWAGAMI; gałąź fix/g1597-melgiewska 84123767; PR przy <8); wcześniej: w PR (gałąź fix/g1597-melgiewska 97d3c330, weryfikacja); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi G-1597 fix/g1597-melgiewska; g1614-gates); wcześniej: zgłoszone
- Pakiet właściciela: tools (osm-import)
- Weryfikacja 19.12: PRZYJĘTE Z UWAGAMI. U1 (ucięty pas liczy own z pełnej długości, trolejbusy 14→15, 4 pojazdy co 131 m) i U2 (opis commita) do poprawki w tej gałęzi (g1614b-gates).
- U1 i U2 poprawione 042874af (trolejbusy 14 jak przed, G-1597 359→123 poj·s); czeka na kuratora topografii i PR.
- Kurator topografii 19.12: PRZYJĘTE Z UWAGAMI (T-429 = G-1630). scan:diff 7948 → 7948, orto 0 m²; poza Nabrzeżem tylko numeracja tras. Po scaleniu main przeliczyć tablice tras.
- Po scaleniu main (b98f8cfa, 19.12): trolejbusy 14, Nabrzeże 6. Skan lane-dead-end pada (+2 klucze Andersa przy włączeniu w Mełgiewską, -4), już przed scaleniem (84123767): do poprawy kontroli przed PR (decyzja nocna).

### G-1597 Mełgiewska/Andersa: trasy 102-104 stoją ponad 100 s przy końcu pasa, korek rozlewa się na trasę 93
- Ważność: S3 · Zasięg: Mełgiewska/Andersa (2389; 293)
- Opis: Już na origin/main (baza chopina-fix 5455c6df): trasy 102, 103 i 104 stoją przy końcu pasa ponad 100 s w każdej wersji; w ziarnach 1 i 5 korek blokuje trasę 93. Ziarno 5 ze strażnikiem apart (03cdd21d): stanie 404 wobec 48 na bazie, mechanizm niezbadany. Zgłoszenie weryfikatora G-1578 18.12, sondy scratchpad v-g1578-melg-*.
- Status: naprawione (19.12, 1880 scalony); wcześniej: w naprawie (gotowe na gałęzi fix/g1597-melgiewska 844dde38, weryfikator PRZYJĘTE 19.12; czeka na PR przy < 8 otwartych); wcześniej: w naprawie (glitch-fixer 19.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Runda 4 chopina-fix 18.12: Mełgiewska ziarno 3 stanie ok. 214 na każdej wersji, także przed G-1578.
- Naprawa 19.12 (fix/g1597-melgiewska 844dde38): trzy przyczyny — koniec pasów Andersa bez kontynuacji (ontoLanes w traffic-merges.ts), wzajemne czekanie przy włączaniu (ustępujący przed bryłą nie zatrzymuje), drive() z opóźnieniem > RESYNC traktowane jak przed rozkładem. Postoje mediana 445 → 38 poj·s, najdłuższy 47 → 4 s. Test 32 s / 240 s; zmiana testu składu sieci tras do oceny. Weryfikator zlecony.
- Weryfikator 19.12 PRZYJĘTE: dowód 14/14 (bez zmiany padają G-1597 i G-1458); sonda RESYNC 3 ziarna × 5 punktów: 3 Maja, Peowiaków/Kołłątaja, Krakowskie, Tysiąclecia identyczne co do bitu, Mełgiewska suma 150/38/124 → 40/36/105, zderzenia 0; złoty hash bez zmian. Uwaga: test składu sieci tras dla 3 tras z ontoLanes sprawdza tylko początek punktów — do zacieśnienia przy okazji.
- weryfikator #1880: 87616c6e PRZYJĘTE, ce2469f5 PRZYJĘTE Z UWAGAMI (klincz G-1652), 753cf5cb PRZYJĘTE

### G-250 Pojazdy z paczki CC-BY bez przednich świateł, koła `-lite` stopione, NaN w UV przy wypieku
- Status: naprawione (19.12, 1891 scalony); wcześniej: w PR; wcześniej: w naprawie (glitch-fixer, fix/g250-swiatla-aut); wcześniej: zgłoszone (2.11, weryfikator ADR-0058 etap 4, PR #217)
- Ważność: S4 · Zasięg: `veh-koziol` i `veh-dirty` nie mają roli `headlight` (nocą tylko neon i bursztyn); modele `-lite` SUV-a i śmieciarki mają po uproszczeniu stopione koła (telefon); `tools/city_vehicles.py:230` (`ear_clip`): zdegenerowany wielokąt w Bus.obj daje zerową normalną i NaN w UV (`RuntimeWarning`), wynik powtarzalny
- Poprawka: rola `headlight` z przodu obu modeli; `-lite` z kołami jako osobnymi prostymi bryłami; pominięcie zdegenerowanych wielokątów w `ear_clip` z testem
- Pakiet właściciela: tools (city_vehicles), packages/engine (vehicle-models)
- 19.12: światła aut (reflektory z czujnikiem zmierzchu, stop, cofanie, kierunkowskazy) przeniesione do ADR-0134; G-250 zostaje przy roli headlight, kołach -lite i ear_clip
- 19.12: PR #1891 (reflektory Kozła i sedana); części -lite i ear_clip nieaktualne (modele nielosowane od 19.11, ear_clip usunięty 4.12); weryfikator w toku
- 19.12: weryfikator PRZYJĘTE Z UWAGAMI (#1891 3d09b630): dowód pada bez/przechodzi z, reflektory to lampy w 3 LOD, 22 inne węzły GLB bajt w bajt; uwaga: commit podaje 930 300 B, plik 930 328 B; części -lite i ear_clip nieaktualne (ear_clip nie ma w tools)

### G-191 Gzymsy wystają poza obrys OSM i przycinają płaskie płyty znaków
- Status: naprawione (19.12, 1889 scalony); wcześniej: w PR (#1889, PRZYJĘTE Z UWAGAMI); wcześniej: w naprawie (fix/g191-gzyms-szyld 779de828, e99730ea; klucze sign-in-cornice → G-1668, G-1669, G-1670; weryfikacja); wcześniej: w naprawie (glitch-fixer, fix/g191-gzyms-szyld); wcześniej: zgłoszone (1.11, autor G-160)
- Ważność: S4 · Zasięg: gzymsy w mapcity sięgają poza obrys budynku z OSM; płaska płyta (neon, szyld) na ich wysokości wchodzi w gzyms (tak był ucięty róg SAKE przed runda 2 G-160); kontrole oparte na `inBuilding` i obrysie tego nie widzą, a przy lokalach (`ROOM_SITES`, wycięta kondygnacja) dają fałszywe trafienia
- Poprawka: kontrola skanu „płyta znaku w bryle gzymsu” (geometria gzymsu z planu fasady); kontrole na obrysie uwzględniają fronty lokali
- Pakiet właściciela: tools/glitch-scan, packages/engine (mapcity)

### G-1551 Dodanie dzielnicy przestawia rekwizyty z reguł w całym mieście
- Ważność: S3 · Zasięg: całe miasto: włazy, szafki, naklejki, słupki, kosze, drzwi, tabliczki
- Opis: reach:equal po imporcie Chopiny: 83 różnice w rekwizytach stawianych regułami daleko od dzielnicy, m.in. znikają drzwi na Starym Mieście (744,6; −185,1) i dwa kosze, tabliczka ulicy w krakowskie-0-1 przeskakuje o 96 m. Tak samo przy Podzamczu 23.11. Generator reguł nie jest lokalny (zależy od globalnej kolejności/liczników). Gałąź lublin-chopina.
- Status: naprawione (19.12, 1872 scalony); wcześniej: w PR #1872; wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 poprawka gotowa (worktree agent-a8e126e65cf1e7c21, 17b0e9fc+ac7d14b9): faza ze skrótu kawałka ulicy, odstęp ze spacing, bez limitów na miasto; jednorazowo: włazy 191→202, kratki 610 przestawionych, szafki 34→32. Zostają zależności z samej reguły: tabliczka na początku całej ulicy (przedłużenie ulicy ją przenosi, skok 96 m w krakowskie-0-1), wygląd latarni lit per droga OSM. Weryfikator w toku.
- 18.12 weryfikator PRZYJĘTE (lokalność 0 różnic dla 5 dzielnic, dowód pada/przechodzi, limity bez wybuchu, cięcie BARRIER_CUTS płot 40 podzamcze-0-1 przez szafkę zamierzone). Regresje wyglądu do poprawy przed PR: pary włazów 3,3–5 m na stykach kawałków, kosze z kwiatami bez rytmu co druga latarnia; fixer w toku. Zostaje: chunki stykające się z nową dzielnicą zmieniają słupki, latarnie, drzewa z grup z punktami (osobne zjawisko).
- 18.12 runda 2 (75e6ee92..c16cf898): włazy i kosze z kwiatami co najmniej 15 m, kosz naprzemiennie po stronach rzędu, ostatni punkt w kluczu tylko na rozwidleniach; sim 360b86b1: kosz odchodzi z latarnią zdjętą przez grę. Włazy 185 (0 par <15 m), kosze 85 (0). Ponowna weryfikacja w toku.
- 18.12 weryfikator r2 PRZYJĘTE z uwagami (v1551b-raport): U1 lokalność w obrębie grupy kandydatów poniżej 15 m (Podzamcze ok. 59 m), U2 brak przypadku 10–15 m w teście, U3 PIECE_REACH bez BASKET_REACH, U4 scalić main. Poprawki U1–U4 w toku, potem kurator i PR.
- 18.12 U1–U4 zrobione (5e4ffbce merge main, 8884d971 PIECE_REACH, bee05b8f test 14,2 m, d8be73eb opis); bramki 7/7, mutacje 15→14 padają. Kurator w toku, potem PR.
- 18.12 sprostowanie: szafka z a90246df (890; 629,7) stała przy krawężniku obok pasa Słowikowskiego, nie za ślepym końcem (G-1570 nie odtwarza się; reguła szafek: G-1575).
- 18.12 kurator ZGODNE Z UWAGAMI (k1551-raport, T-422, T-423 w 9f61a19c): miejsca czyste, scan:diff 7015→7015; regresja Podwale: kosz na 17 z 19 latarni (main 9), everySecond w rzędzie jednostronnym. Poprawka w toku w tym samym PR.
- 18.12 Podwale poprawione (080cc0ee..176b9577): rząd jednostronny co druga latarnia, Podwale 9 koszy na 19 (main 9), łącznie 78; PR #1872.

### G-272 Miedziane zwieńczenia wież (`building:colour=green`) rysowane miętowym tynkiem
- Status: naprawione (19.12, nieaktualny: rozwiązany przez T-353 (#1030) i przepis nowy-ratusz; sprawdzone na main 9db7e5a2); wcześniej: w naprawie (glitch-fixer, fix/g272-miedz-wiez); wcześniej: zgłoszone (2.11, kurator, przegląd PR #237; T-143)
- Ważność: S4 (rozpoznawalny punkt orientacyjny, widoczny z daleka, ale mały element) · Zasięg: 3 części: Wieża Trynitarska w618268118 (50–55 m) i w617763432 (55–60 m), wieża Ratusza w619138854 · Koszt: mały
- Gdzie: Stare Miasto (591,3; −147,3), Krakowskie (415,0; −79,3)
- Dowód: od #237 `mappedWall` (`packages/engine/src/renderer/mapcity/facade-style.ts`) zamienia nasycony kolor z mapy na pastel i bierze najbliższy tynk: `green` → #a9c2a8, z jasnymi tynkowymi gzymsami (`lighten`). W OSM te części mają też `roof:colour=green` i nie mają `building:material`; w rzeczywistości to blacha miedziana z patyną (wiedza ogólna, zdjęcia niepotwierdzone: Commons 429)
- Przyczyna: reguła „kolor nasycony = pastelowy tynk” nie rozróżnia pokrycia metalowego na zwieńczeniu wieży
- Poprawka: ściana części z zielonym `building:colour` i zielonym `roof:colour` (albo części wieży ponad dachem korpusu) w kolorze miedzi z patyną z `ROOFS_COPPER`, z gzymsami ciemniejszymi (jak cegła), nie z tynkowych; reszta `building:colour` bez zmian. Przegląd `topography-curator`
- Pakiet właściciela: packages/engine (renderer/mapcity); ewentualnie tools/osm-import, gdyby materiał `metal`/`copper` miał przyjść z danych
- Test przyjęcia: test engine: część z `colour` zielonym i dachem zielonym ma ścianę z palety miedzi; kontrola skanu `green-wall-plastered` 3 → 0
- 19.12 fixer: na main nie występuje. Trynitarska: części building:part=no od T-353 (#1030), wieżę rysuje przepis landmarks/wieza-trynitarska.ts z SWATCH.patina; Ratusz w619138854: przepis nowy-ratusz, dolna kondygnacja piaskowa, upper patina (landmark-plan.ts:164), hełm miedziany. Robocza kontrola green-wall-plastered: 0 trafień (diff $S/g272-kontrola-skanu.patch, nie wdrożony). Słabość skanu: brick-plastered czyta frame.style.plaster, nie widzi stref upper zabytków.

- 19.12: strażnik skanu `green-wall-plastered` (zielona miedź w tynku) w PR #1892, baseline pusty.
### G-1656 ADR-0130 E2: po taranie auto graczki zostaje w styku z radiowozem, zapis i wczytanie się rozjeżdżają
- Ważność: S3 · Zasięg: sim/pojazdy, zapis
- Opis: police-ram 'saved and loaded just after the crew reported the ramming' pada na gałęzi ADR-0130 E2 (fe31ce06, aff5e0ed): odbicie względem radiowozu zostawia auto przy jego zderzaku, dalej w styku; ruch nie jest zapisywany (ADR-0050), więc po wczytaniu radiowozu nie ma i krok 1 daje inną prędkość (vel.z 7,73 vs 8,47). Na main auto odjeżdżało od radiowozu.
- Status: naprawione (19.12, 1887 scalony); wcześniej: w naprawie (agent-a4dfb355cb2be156c 423d4d55: be6a5bbc, 223e2b95, d9adc45b, 423d4d55; weryfikacja); wcześniej: w naprawie
- Pakiet właściciela: sim
- 223e2b95: rozdzielenie brył (jedno uderzenie, rosnący odstęp), mutacje 6/6; police-ram pada w kroku 49 (przejęcie żywego radiowozu vs embody) → decyzja nocna: przejęcie jak embody
- 19.12 fixer: radiowóz na czas odpowiada z punktu i prędkości rozkładu (Answer.due), jednostka dostaje ciało od razu; ON_TIME do police-patrol.ts; police-ram i police-takeover przechodzą, mutacje 4/4, 91 plików ruchu/policji 720 testów, gates 7/7, złoty hash bez zmian; skok przy przejęciu ≤3e-12 m w 64 przejęciach; dopisek w ADR-0116 etap 5a.
- 19.12 weryfikator: PRZYJĘTE Z UWAGAMI (dowód odtworzony, 164 pliki 1324 testy zielone, asercja -0.75 uczciwa wg ADR-0130 pkt 8); uwagi: start z plan.speed bez dowodu równości z v radiowozu poza pomiarem autora; dopisać zakres G-1656 w ADR-0130 etap 2.

### G-247 Skan i18n nie widzi tekstu w propsach, stałych i `toast`
- Status: naprawione (19.12, 1888 scalony); wcześniej: w PR (#1888, 8829d579, ca6ff136; dowód 5/5, mutacje 10/10, baza bez zmian); wcześniej: zgłoszone (2.11, weryfikator G-243)
- Ważność: S4 (luka w narzędziu) · Zasięg: `tools/i18n-scan` po #214 nie liczy literałów w propsach własnych komponentów (`<Button label="move">`), stałych i obiektach przekazanych do JSX (`{L}`, `{LABELS[k]}`), `.map` po tablicy literałów, `{"x" as string}`, `?:` w `${}` szablonu, `{["Open", x]}`, `toast("Saved")`; dziś w kodzie nic takiego nie ma (przegląd weryfikatora), ale reguła tego nie pilnuje
- Poprawka: śledzić literały płynące do propsów i do znanych funkcji tekstu (toast, notify); testy dodatnie i ujemne
- Pakiet właściciela: tools/i18n-scan

### G-1651 Testy blisko 75% limitu czasu: traffic crossings by the market (seed 4, 10) i tiles-leave-session B3c8a
- Ważność: S3 · Zasięg: QA, sim/traffic, app
- Opis: Bramka Unit test time w #1870 (PR bez zmian w sim) dwa razy czerwona: traffic.test.ts 'takes turns at crossings by the market' seed 4 i 10: 15,0–15,3 s w tempie main (75–77% z 20 s); packages/app/test/tiles-leave-session.test.ts B3c8a 15,2 s (76%). Czas na granicy na samym main, więc pada losowo każdemu PR-owi. Według ADR-0083 profil, nie wyższy limit.
- Status: naprawione (19.12, 1886 scalony); wcześniej: w PR (#1886, PRZYJĘTE Z UWAGAMI: zapas czasu w CI ok. 61–63%); wcześniej: w naprawie (fix/g1651-czas-testow f46bd4e5, 09b73267; weryfikacja); wcześniej: potwierdzone
- Pakiet właściciela: sim
- 19.12 fixer: traffic seed 4/10 −29%, sonda B3c8a −21% CPU i scenery:false −17%; jedno expect na listę par, pointOn bez atan2, sonda bez tłumu i ruchu, ink kompilowany raz; ślady aut i stateHash bit w bit z main, złoty hash bez zmian, gates 7/7.

### G-1001 Wyspa grafu przy (952; 458) jako trawnik na kostce chodnika
- Ważność: S4 · Zasięg: (950–953,8; 456,5–460), ok. 9 m², podzamcze-2-1
- Opis: Okrągły kawałek grafu zmienił się z sidewalk na grass przy tym samym obrysie z jednym wierzchołkiem więcej (fix/e4-wyjatki-szerokosci, zmiana zdalna): reguła wysp grafu ma udział zieleni na samym progu. Na ortofoto PZGiK 2025-04 kostka w cieniu budynku, donice z krzewami od ok. 955; w OSM i rekwizytach bez drzewa. Poprawka: margines progu (np. grass od 60% zieleni) i rozstrzygnięcie remisu nawierzchnią sąsiada. Przegląd kuratora wdrożenia wyjątków po E4.
- Status: naprawione (19.12, klucze zniknęły z bazy skanu main bez commitu z ID; audyt aktualności, użytkownik); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (streets/graph-bands)
- Klucze skanu: lawn-strip-on-paving podzamcze-2-1 950,450; lawn-strip-on-paving podzamcze-2-1 950,460
- 19.12 audyt aktualności, archiwum za zgodą użytkownika (szczegóły: audyt aktualności 19.12).

### G-439 Goły teren na zachód od domu w69672561 przy Placu Czechowicza
- Status: naprawione (19.12, klucze zniknęły z bazy skanu main bez commitu z ID; audyt aktualności, użytkownik); wcześniej: zgłoszone (7.11, naprawiacz G-436)
- Ważność: S4 · Zasięg: x −5…−2, z −123…−125, ok. 23 punkty `landuse-bare`
- Pakiet właściciela: tools/osm-import
- 19.12 audyt aktualności, archiwum za zgodą użytkownika (szczegóły: audyt aktualności 19.12).

### G-438 Goły teren w podwórku-wcięciu domu w69672561 za Sądem na Placu Czechowicza
- Status: naprawione (19.12, klucze zniknęły z bazy skanu main bez commitu z ID; audyt aktualności, użytkownik); wcześniej: zgłoszone (7.11, naprawiacz G-436)
- Ważność: S4 · Zasięg: x 3–4, z −121, kilka punktów; tył budynku, liczone tylko przez bliskość ściany sądu
- Pakiet właściciela: tools/osm-import
- 19.12 audyt aktualności, archiwum za zgodą użytkownika (szczegóły: audyt aktualności 19.12).

### G-1115 Drony renderera liczą czas z zegara klatek, nie z zegara gry
- Ważność: S4 · Zasięg: drony i patrole w powietrzu (engine), testy e2e z freeze i step
- Opis: Drony liczą czas z czasu klatek (time += dt), także w grze zamrożonej przez freeze + step. W ok. 19 s testu dron przelatuje 200–270 m, więc to, czy wleci w kadr, zależy od szybkości maszyny (CI #1382: graphics-toggles back 62 vs on 60, siatka drones 0 → 1). Obejście w #1382: w grze krokowanej ręcznie drony trzymają czas jak w kadrze wzorcowym (reference || loading.stepped). Docelowo czas dronów (i innych animacji renderera liczonych z czasu klatki) z zegara gry, tak żeby pauza i spowolnienie gry działały też na nie. Do sprawdzenia: które jeszcze animacje engine biorą dt klatki zamiast czasu gry.
- Status: naprawione (19.12, nieaktualny: reszta to G-254 zamknięty decyzją 18.11; audyt aktualności, użytkownik); wcześniej: częściowo naprawione w #1382 (drony stoją w grze krokowanej); zostaje czas z zegara gry; wcześniej: zgłoszone
- Pakiet właściciela: engine
- 5.12, #1382 (b7d0edc7) i weryfikacja r2: drony stoją, gdy `loop.paused` (kadr wzorcowy, `freeze` w e2e), gracz tej flagi nie ma. Błąd ±2 wywołań w graphics-toggles był na main w 5 z 33 pierwszych podejść E2E (1), schowany przez retry. Zostaje: czas dronów w chwili `freeze` zależy od ładowania; metro, tłum, auta, W-3 i parking Alchemii nadal liczą czas z klatki w grze krokowanej (możliwy ten sam błąd w budżetach innych scen).
- 19.12 audyt aktualności, archiwum za zgodą użytkownika (szczegóły: audyt aktualności 19.12).

### G-484 `npr-perf` „Rynek” przekracza 90 s przy load ok. 17
- Status: duplikat G-226 (19.12, audyt aktualności, użytkownik); wcześniej: zgłoszone (7.11, weryfikator #371)
- Ważność: S4 · Zasięg: lokalnie strona padła przy `page.evaluate` w czasie strojenia miasta, powtórka przy load 16–19 zielona; CI zielone; nie podnosić limitu, najpierw ślad (ADR-0046)
- Pakiet właściciela: e2e (QA)
- 19.12 audyt aktualności, archiwum za zgodą użytkownika (szczegóły: audyt aktualności 19.12).

### G-1370 Wczytanie zapisu z obudzonym strażnikiem alerted=true, search=0 daje alerted=false przy zachowanym lastKnown (do sprawdzenia)
- Ważność: S3 · Zasięg: lokalny · Koszt: mały
- Opis: Po wczytaniu zapisu ze strażnikiem alerted=true i search=0 wychodzi alerted=false przy zachowanym lastKnown. Do sprawdzenia, czy to zamierzone.
- Status: duplikat G-1375 (19.12, audyt aktualności); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (ai), packages/persistence
- Test przyjęcia: test: round-trip zapisu strażnika alerted=true, search=0
- 19.12 audyt aktualności: ten sam objaw co G-1375 (strażnik po wczytaniu alerted=false), G-1375 potwierdzony 17.12.

### G-1437 Strażnik dodany w scenie testowej nie trafia do zapisu
- Ważność: S4 · Zasięg: sim/test takedown-scenes.patrol
- Opis: Strażnik dodany przez takedown-scenes.patrol nie jest zapisywany, więc testy zapisu z tą sceną nie mogą porównać pełnego skrótu. Autor 8d1, 17.12.
- Status: duplikat G-1407 (19.12, audyt aktualności); wcześniej: duplikat G-1407; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: scena z dodanym strażnikiem przechodzi zapis i wczytanie z tym samym skrótem
- 19.12 audyt aktualności: duplikat G-1407.

### G-1104 Czarna płyta i trójkąty w kabinie auta sportowego (veh-koziol-hi)
- Ważność: S3 · Zasięg: każde przejęte auto sportowe, widok z fotela
- Opis: Z fotela auta sportowego przy słupku A widać dużą czarną płytę, a w oknie drzwi czarne trójkąty (zrzut cyber-wnetrze-dzien z e2e/vehicle-shots.spec.ts). Przyczyna ustalona przy Porsche (PR #1347): solidDoor kopiuje całe drzwi 6 cm do środka razem z szybą. Porsche ma już drzwi wyłożone w pliku (door.lined) i silnik pomija dla niego solidDoor; veh-koziol potrzebuje tego samego, ale jego źródła nie ma w kontenerze.
- Status: naprawione (19.12, 1864 scalony); wcześniej: zgłoszone; czeka na źródło veh-koziol (Kozioł GT; klucz do 9.12 veh-cyber, #1491)
- Pakiet właściciela: engine (renderer/mapcity, pojazdy), tools (wypiek aut)
- Test przyjęcia: packages/engine/test/vehicle-looks.test.ts: wzór testu „lines its own door” dla veh-koziol-hi
- 4.12 (#1352): skan zbliżeń ma kontrolę vehicle-closeup-window; klucze veh-koziol-hi w bazie tools/glitch-scan/test/baseline/vehicle-closeup-window.txt. Poprawka usuwa je z bazy.
- 18.12: ADR-0131 E1 w PR #1864 (kabina Kozła GT, sonda throughGlass); reszta aut w etapach 2–3.
- 19.12 audyt aktualności: poprawka w #1864 (door.lined Kozła GT), test vehicle-koziol-cabin „lines its own door” na main; klucz delivery:veh-koziol-hi ma inną przyczynę, przeniesiony do G-1106.

### G-1382 VIVO przycięte brzegiem Podwala traci część w Podzamczu i 2,7 m wysokości
- Ważność: S2 · Zasięg: każdy budynek ze środkiem poza mapą leżący w dwóch dzielnicach
- Opis: Po imporcie Podwala VIVO (r5601275) jest cięte brzegiem prostokąta Podwala: znika 1732 m² w Podzamczu (z 160–240), stopa spada z −23,7 do −26,4, dach 2,7 m za nisko (T-395). Poprawka: cięcie po sumie prostokątów dzielnic, stopa z LoD1/EGiB (building-edge.ts, buildings.ts). Proponowana kontrola skanu building-cut-loss (próg 20 m²). Kurator, przegląd Podwala 17.12.
- Status: naprawione (19.12, 1809 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Infra / Build (tools/osm-import)
- Test przyjęcia: building-cut-loss 0 na gałęzi Podwala; VIVO w całości z dachem na wysokości sprzed importu
- Klucze skanu: tree-in-structure podzamcze-2-0 1093,165; tree-in-structure podzamcze-2-0 1102,204
- 19.12 audyt aktualności: poprawka w #1809 (1d2cc011); klucze tree-in-structure zniknęły z bazy main.

### G-1643 Zbliżenie cyber: widok kierowcy na wprost zasłonięty ciemną płaszczyzną od deski w górę
- Ważność: S3 · Zasięg: veh-cyber-hi, widok kierowcy
- Opis: Weryfikator G-1636 (vehicle-shots, Chrome): od G-1627 prawie cały kadr kierowcy na wprost zasłania ciemna płaszczyzna od deski do góry; zrzut przed G-1636 cały czarny, zrzut G-1624-po był czysty. Wygląda na brak przedniej szyby na wysokości oczu (jak G-1636 z boku). Sonda okna sprawdza tylko bok (az 10–170°). Zrzuty: scratchpad v-g1636-shots/.
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools (city_vehicle)
- Naprawione 82184464: przód kopuły owiewki szkłem (WINDSCREEN); sonda patrzy też na wprost (21 promieni, przez karoserię 18 → 0); dowód i mutacje 3/3. Czeka na weryfikatora.
- weryfikator: PRZYJĘTE Z UWAGAMI (gałąź feat/adr0131-vehicle-closeups-glb)

### G-1639 Wersja daleka veh-cyber.glb bez okna bocznego: bok owiewki zmienia się z lakieru na szybę przy przełączeniu na zbliżenie
- Ważność: S4 · Zasięg: veh-cyber.glb / veh-cyber-hi.glb
- Opis: Po G-1636 (b0b1f406) zbliżenie cyber ma szybę boczną na wysokości oczu (1,39-1,84 m), a wersja daleka ma tam lakier. Decyzja w trybie nocnym (rekomendowana): dodać okno także w veh-cyber.glb, spójnie z decyzją użytkownika o oknie.
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: tools (city_vehicle)
- Naprawione 911f1941: veh-cyber.glb szkli boki i przód owiewki jak zbliżenie (196 568 → 199 928 B); dowód. Czeka na weryfikatora.
- weryfikator: PRZYJĘTE Z UWAGAMI (gałąź feat/adr0131-vehicle-closeups-glb)

### G-1636 Hovercar cyber bez szyby bocznej na wysokości oka kierowcy
- Ważność: S4 · Zasięg: veh-cyber-hi, kabina (ADR-0131 etap 3)
- Opis: Weryfikacja G-1627: z fotela kierowcy wokół jest tylko ciemne wyłożenie, ulica widoczna pasami przy elewacji 25-40° i nisko z tyłu; kula 13 140 promieni: 2909 przez szyby. Decyzja o bryle (czy cyber ma mieć okno boczne na wysokości oka).
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (gałąź ADR-0131 b0b1f406, 3dca50f9; weryfikacja razem z G-1635); wcześniej: w naprawie (gałąź ADR-0131, glitch-fixer 19.12; g1636-gates); wcześniej: potwierdzone (decyzja użytkownika 19.12: dodać okno boczne na wysokości oczu kierowcy; gałąź ADR-0131 po G-1635); wcześniej: zgłoszone
- Pakiet właściciela: tools (city_vehicle)
- Weryfikator 19.12: PRZYJĘTE Z UWAGAMI. Oko kierowcy (y 1,62) w środku szyby 1,393–1,832; sha256 zgodne w dwóch wypiekach; budżet 90,1%; dowód pada bez zmiany. Uwagi: okno tylko w zbliżeniu (dalekie veh-cyber.glb = G-1639), changelog obiecuje „z ulicy” za dużo; opis commita 20+19 trójkątów, jest 14+15; 3dca50f9 przeformatował cały plik testu.
- weryfikator: PRZYJĘTE (2c7be482)

### G-1635 Sonda windowHits ma stałe kierunki okna sedana i daje fałszywe trafienie na cyber
- Ważność: S4 · Zasięg: test vehicle-closeup-window, veh-cyber-hi
- Opis: Weryfikacja G-1627: 3 promienie sondy (az. 59/45/35,5°, el. 7,3/8,0/3,3° z oka x -0,449 y 1,62 z -0,306) trafiają w lakier ramy x ±0,68 y 1,65; za nim nie ma szyby. Przed G-1627 sonda widziała ulicę tylko przez dziurę w skorupie. Sonda powinna sprawdzać tylko promienie, które bez kabiny przechodzą przez szybę. Klucz 758b849f w bazie (cały cyber wyciszony) do zastąpienia tą poprawką.
- Status: naprawione (19.12, 1885 scalony); wcześniej: częściowo (obie sondy w skanie); wcześniej: w naprawie (gałąź ADR-0131 d77fa154: sonda po faktycznych szybach, klucz cyber usunięty z bazy; weryfikacja razem z G-1636); wcześniej: potwierdzone
- Pakiet właściciela: engine (test)
- Weryfikator 19.12: PRZYJĘTE Z UWAGAMI. Usunięcie klucza słuszne, ale sonda z kind jest słabsza: nie łapie szyby zamienionej na lakier, odwróconej (G-1104) ani body przed szybą. Do zrobienia: w tools/glitch-scan/test/vehicle-pieces.ts:231 puszczać obie sondy (stare promienie sedana i nowe z kind); na HEAD obie dają []. Dane: scratchpad v-g1635-sonda.txt.
- 19.12 bed41e0e/faf594a3 na gałęzi ADR-0131: skan woła closeUpWindow (obie sondy), test na veh-cyber-hi (odwrócone, zamalowane, podszycie za okiem), mutacje 2/2. Zostaje: część body przed szybą nie łapana; test nie przechodzi przez całe closeUpChecks.
- weryfikator: PRZYJĘTE Z UWAGAMI (gałąź feat/adr0131-vehicle-closeups-glb)

### G-1627 Hovercar cyber: z oka kierowcy poziomo widać na zewnątrz przez lakierowaną ramę owiewki
- Ważność: S4 · Zasięg: veh-cyber-hi, widok z fotela, kąty 0..±20°
- Opis: Po G-1624: przy patrzeniu poziomo z oka (kąty -10..20°) ok. 18 promieni wychodzi przez ramę owiewki i tył za z=-1,0 m. Rama nieprzezroczysta, szyby etapu 3 ADR-0131 jej nie zakryją; openRays nie sprawdza tych kątów. Liczba 18 od autora, niesprawdzona przez weryfikatora.
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (PRZYJĘTE Z UWAGAMI, gałąź ADR-0131 4621a1ff; klucz okna 758b849f do zastąpienia poprawką sondy G-1634); wcześniej: w naprawie (gałąź ADR-0131 4621a1ff; weryfikacja po wolnym slocie); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi ADR-0131; g1558-gates); wcześniej: zgłoszone
- Pakiet właściciela: tools (modele aut)

### G-1625 Wersja telefonowa hovercara rozciągnięta wszerz o 11%
- Ważność: S4 · Zasięg: veh-cyber (ruch), renderer
- Opis: Model 1,93 m szerokości ze środkiem przesuniętym o 3 cm; renderer rozciąga do 2,14 m, x sięga 1,10 przy granicy bryły 1,09 (vehicle-off-body w bazie skanu, traffic cyber-hover:veh-cyber). Znalezione przy G-1612.
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (gotowe na gałęzi ADR-0131 feat/adr0131-vehicle-closeups-glb 3b457594, weryfikator PRZYJĘTE 19.12; czeka na PR); wcześniej: w naprawie (gotowe na gałęzi ADR-0131 3b457594: szerokość 2,14 → 1,955 m; weryfikator w toku); wcześniej: zgłoszone
- Pakiet właściciela: engine (renderer)

### G-1624 Zbliżenie hovercara cywilnego otwarte wokół oka kierowcy
- Ważność: S3 · Zasięg: veh-cyber-hi, widok z fotela
- Opis: Skan vehicle-closeup-cabin-open (po G-1612): 16 z 48 promieni z oka kierowcy wychodzi z kabiny — 12 w górę (dach 0,25 m nad okiem, ściany tylko na zewnątrz), 4 w dół i w bok przez burtę na 1,3-1,4 m. Wzorzec G-1106. Klucz w bazie skanu (closeup cyber-hover:veh-cyber-hi).
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (gotowe na gałęzi ADR-0131 feat/adr0131-vehicle-closeups-glb 3b457594, weryfikator PRZYJĘTE 19.12; czeka na PR); wcześniej: w naprawie (gotowe na gałęzi ADR-0131 8e59ddd8: promienie z oka 16/48 → 0; weryfikator w toku); wcześniej: zgłoszone
- Pakiet właściciela: engine (renderer) / tools (modele aut)
- Poboczne autora: poziomo z oka 18 promieni wychodzi przez lakierowaną ramę owiewki i tył za z=-1,0 m (sprawa szyb etapu 3 ADR-0131, openRays nie sprawdza); szczelina 4 cm podłoga/przegroda zakryta.

### G-1612 Skan glitchy nie wczytuje veh-cyber.glb
- Ważność: S4 · Zasięg: narzędzie glitch-scan, kontrole brył aut (hovercar cywilny)
- Opis: Kontrole brył i zbliżeń aut w skanie nie ładują veh-cyber.glb, więc hovercar cywilny (i od ADR-0131 E2 jego zbliżenie veh-cyber-hi) nie jest sprawdzany. Znalezione przy ADR-0131 etap 2 (19.12).
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (gotowe na gałęzi ADR-0131 feat/adr0131-vehicle-closeups-glb 3b457594, weryfikator PRZYJĘTE 19.12; czeka na PR); wcześniej: w naprawie (gotowe na gałęzi feat/adr0131-vehicle-closeups-glb 7dbfdb4f, bramki 7/7; razem z ADR-0131 czeka na PR); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi ADR-0131 feat/adr0131-vehicle-closeups-glb; g1612-gates); wcześniej: zgłoszone
- Pakiet właściciela: tools
- Przyczyna: vehicle-pieces.ts miał listy brył i plików na sztywno (bez cyber-hover i veh-cyber); teraz z VEHICLE_VARIANTS. Skan w cyber: zawis wersji telefonowej 0,41 m przy 0,35 obsłużony w kontroli (hover do +8 cm); vehicle-off-body i vehicle-closeup-cabin-open dla cyber przyjęte do bazy z rejestrem G-1622, G-1623.

### G-1558 Środek siedziska Kozła GT w kolorze wykładziny zamiast skóry
- Ważność: S4 · Zasięg: veh-koziol-hi, widok przez otwarte drzwi
- Opis: Zrzut taxi przez otwarte drzwi (weryfikacja ADR-0131 E1c, scratchpad v-e1c3-shots/zoom-drzwi.png): środek siedziska szary jak wykładzina, brązowe tylko boczki. Może odwrócona albo odrzucona ściana góry (m.strip(..., _v(0,-1,0)) w _seat w tools/city_vehicle_cabin.py), może cień; sprawdzić inne kabiny z cabin().
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (PRZYJĘTE, gałąź ADR-0131 58c930be; PR przy <8); wcześniej: w naprawie (gałąź ADR-0131 58c930be; weryfikacja po wolnym slocie); wcześniej: w naprawie (glitch-fixer 19.12 na gałęzi ADR-0131; g1558-gates); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine

### G-1557 Poza jazdy: stopy kierowcy 1 cm pod biodrami
- Ważność: S3 · Zasięg: poza Driving (decyzja 3.12), car-seat-model, sonda seatFaults
- Opis: Kostki w pozie z 3.12 na 0,318 m przy biodrach 0,33 m; w prawdziwym aucie pięta 15–20 cm pod biodrem. Przez to car-seat-model wymaga podłogi 0,2–0,2156 m, a sonda seatFaults poniżej 0,18 m: nie da się spełnić obu, część podłogowa G-1106 zostaje otwarta. Propozycja weryfikatora ADR-0131 E1: car-seat-model mierzy podłogę pod stopami i porównuje z górą siedziska; podłoga pod siedziskiem ok. 0,17 m, siedzisko ok. 0,20 m. Zmiana pozy wymaga decyzji użytkownika (poza z 3.12).
- Status: naprawione (19.12, 1885 scalony); wcześniej: w naprawie (kabiny gotowe na gałęzi feat/adr0131-vehicle-closeups-glb 8ddf23af, weryfikator PRZYJĘTE r2 19.12; razem z ADR-0131 1a+E2 czeka na PR); wcześniej: w naprawie (19.12, ADR-0131 runda kabin na feat/adr0131-vehicle-closeups-glb); wcześniej: później (18.12, z etapem 2 ADR-0131); wcześniej: zablokowane (18.12, decyzja użytkownika A/B/C); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- 18.12 decyzja użytkownika: obniżyć stopy w pozie Driving.
- 18.12 pomiar (scratchpad g1557/): poza w packages/engine/src/renderer/clips/car-seat-pose.ts leg(), udo 10° w górę, goleń 8°; pięta dziś 7,8 cm pod biodrem. Pięta 15–20 cm (goleń 16–22°) wchodzi 2–8 cm w podłogi Kozła, Datsuna (0,21 m), Porsche i Tessena (rampa pedałów). Warianty: A goleń 16–22° + przebudowa 4 kabin (podłoga 0,13–0,15, siedzisko 0,19–0,20, rampa za piętą), B udo 22–25° w górę, C goleń 12° (pięta 11 cm, mieści się dziś). Czeka na decyzję użytkownika. Poboczne: pośladki 2–4,6 cm w siedziskach Porsche sedan, Datsuna, Kozła #1864 sedan/taxi; stopy w podłodze Kozła van 0,5 cm i delivery 4,6 cm na main.
- 18.12 decyzja użytkownika: pięta 15–20 cm razem z przebudową 4 kabin (Kozioł, Datsun, Porsche, Tessen) w etapie 2 ADR-0131; do tego czasu poza bez zmian.
- Runda kabin 19.12 (feat/adr0131-vehicle-closeups-glb 9042610f): goleń -19°, podłogi Kozioł/Porsche/Datsun/Tessen/cyber obniżone (pięta 17,5 cm pod biodrem), seatFaults 0 poza Kozłem w nadwoziu delivery (baza skanu 5 → 1); wycięte blacha podłogi Datsuna i 45 trójkątów podwozia cyber. Bramki 7/7, dowód, mutacje 4/4. Weryfikator zlecony.

### G-1522 Pasy cieków (G-1506) dokładają 2 wywołania rysowania przy Zielonej 5A
- Ważność: S3 · Zasięg: e2e npr-perf, budowa Zielona 5A w TPP
- Opis: PR #1841: npr-perf 'the building site at Zielona 5A in TPP stays within the perf budget' 186 wywołań rysowania przy budżecie 184 (main zielone). Poprawka w geometrii/materiałach pasów cieków (scalić z istniejącą siatką gruntu), bez podnoszenia budżetu.
- Status: naprawione (19.12, 1841 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- 18.12 fixer: woda komórki poza zasięgiem mgły (waterReach 2,5/gęstość), 8984de04 w #1841; lokalnie 181→179 wywołań; oczekiwane w CI 186→184 (bez zapasu). Weryfikator w toku. Znalezisko: map-ground rysowany do 650 m przy pełnej mgle od ok. 357 m (ta sama oszczędność).

### G-1506 Ciek pod trawą znika z kafli (Czechówka)
- Ważność: S3 · Zasięg: czechowka-0-1, czechowka-1-1, czechowka-1-0, podwale-1-1
- Opis: T-406 (kurator, cieki BDOT): partitionGround (ground-partition.ts, SURFACE_LIFT) wycina pas wody cieku spod landuse=grass (w1257512566, w1257512567) i natural=wetland (w338034666): w50733059 ma 10 m wody z ok. 404 m, w173070506 0 m z 50 m. W rzeczywistości strumień na powierzchni 3 m (BDOT 26780F24-26F6), OSM bez tunnel/covered. Kontrola: w40107880 bez trawy jest wodą na całej długości. Oczekiwane: pas cieku nad trawą (ranga wody z linii przed trawą). Proponowana kontrola skanu stream-hidden (baza 4 klucze, ok. 450 m). Stan ten sam na main 3be68373.
- Status: naprawione (19.12, 1841 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12: kurator ZGODNE, PR #1841. Uwaga nieblokująca: buriedStream działa na całą linię cieku przecinającego FILL_CLEARED (dziś tylko rów W-3). T-404 tej gałęzi i T-406 z #1839 do uzgodnienia przy scaleniu.

### G-1504 Słupki przystanków planu poza chodnikiem: Nabrzeże na trawie, Brama Krakowska 04 na gołej ziemi
- Ważność: S4 · Zasięg: przystanki Lublina
- Opis: 18 słupków planu stoi na węzłach OSM, nie przy krawędzi jezdni; dwa nie na chodniku: Nabrzeże (2676; 388,7) na trawie i Brama Krakowska 04 na gołej ziemi. Reguła withStopSigns (BDOT etap 2) dotyczy tylko przystanków bez słupka. Znalezisko poboczne BDOT etap 2.
- Status: naprawione (19.12, 1859 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 kurator (słupki BDOT, ZGODNE): 17 z 18 starszych słupków planu stoi 2,2-8,8 m od jezdni; Turystyczna - Leclerc 02 (2676; 388,7) na zieleni, Brama Krakowska 04 (513,2; -208,1) bez nawierzchni, przy Brama Krakowska 01 (454,1; 16,2) brak jezdni w 12 m. Proponowana kontrola skanu bus-stop-off-kerb (bus-stop poza nawierzchnią pieszą albo dalej niż 1,5 m od jezdni), baza 17, nowe 13 dają 0. Poprawka po scaleniu reguły withStopSigns (BDOT etap 2).
- 18.12 a1e36042: kerbSpot pomija komórki dalej niż 0,81 m od zarysów jezdni; test 6,4 s → 0,16 s z pokryciem, wynik bez zmian; wypchnięte do #1859 (9d9b1b9d).

### G-1599 Wskrzeszone komórki z tytułu trzymają szczegółowe siatki spoza pierścienia gry
- Ważność: S3 · Zasięg: gałęzie z MapCitySlot.park/revive (#1854 fix/g1121-tytul, fix/g1121-rozruch)
- Opis: Po revive zostaje 9 siatek zbudowanych za tytułem, 7 wyłączonych (props--1:-1, props--1:0, props-2:-1, props-2:0 po 1,3-2,1 mln wierzchołków, map-near--1:*); aktywne props-1:-1 i props-1:0 mają 4% i 7% więcej indeksów niż na main. Przy tym fpp-hands desktop zwalnia ok. 1,6 raza (34-38 s na zrzut wobec 24 s na main), telefon nie. Hipoteza: stare uniqueId zmieniają kolejność rysowania albo pamięć. Zgłoszenie agenta #1854 18.12, scratchpad g1121t-dump-{pr,main}.json.
- Status: naprawione (19.12, 1854 scalony); wcześniej: w PR (#1854, PRZYJĘTE; czeka na czas fpp-hands w CI); wcześniej: w PR (#1854, 63dfbe71..2a8cd9e2; pomiar czasu w CI, weryfikacja po wolnym slocie); wcześniej: w naprawie (fixer na fix/g1121-tytul, #1854); wcześniej: potwierdzone
- Pakiet właściciela: engine (renderer)
- Fixer 18.12: przyczyna histereza detalu (siatki bliskie do 2x lod.near, upieczony blok propsów nigdy nie zwalniany, zapas 15 m i 10 m, kafle drzew 10 m) przeniesiona przez park/revive. Po clear w pierwszej klatce bez kamery stałej: forgetNear i StreetProps.forgetDetail. Scena przy pierwszym zrzucie fpp-hands: siatki 862 -> 855, trójkąty 11 009 015 -> 10 886 491, lista identyczna z main. Test renderer-title-revive (5,5 s i 3,4 s przy obciążeniu, limit 20 s). Mutacje 7/7. Niewykluczone: starsze uniqueId siatek z tytułu (kolejność rysowania). Kandydat: po wczytaniu zapisu w grze czyszczenie też rusza (drobny koszt przebudowy).
- Weryfikator 18.12: PRZYJĘTE. Dowód 66/64 i 67/63 siatek na 7a3ec2b9; mutacje 7/7. Szybki start zostaje: clear i pierwsza klatka 7-17 ms (main 1514-1869 ms). Po szybkim ruchu włączonych siatek tyle co na main, bez dziur. Do merge: odczytać czas fpp-hands desktop na 4eb37f12 z CI.
- 18.12 CI na 4eb37f12 zielone 13/13 (fpp-hands desktop w limicie).

### G-1538 Podgląd Lublina buduje komórki po ruchu kamery w jednej klatce, bez cięcia czasu
- Ważność: S4 · Zasięg: narzędzie deweloperskie lublin-preview
- Opis: Po G-1121 cz. 2 stała kamera podglądu idzie ścieżką cell-queue.within, która ignoruje slice. Po przesunięciu kamery orbitalnej (klawisze, api.view) wszystkie komórki wchodzące w promień 1500 m budują się w jednej klatce; na main były cięte po kawałku. Gracza nie dotyczy; nie mierzone. Znalezione przy weryfikacji G-1121 cz. 2.
- Status: naprawione (19.12, 1854 scalony); wcześniej: w PR #1854 (PRZYJĘTE r2, wcielone 8332e0fa); wcześniej: w naprawie (runda 2 95cc3969, 3e712ed3, 8332e0fa; weryfikacja po wolnym slocie; potem do #1854); wcześniej: w naprawie (fix/g1538-podglad-slice na fix/g1121-tytul; weryfikacja; do wcielenia w #1854); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- Weryfikator 18.12: NIE PRZYJĘTE. map-city.ts:267 dzieli na plastry także przebudowę po pierwszym wyborze nazw tablic na nieruchomym tytule; CellQueue.nearest (cell-queue.ts:68, letGoOfNames) zdejmuje wtedy siatki napisów komórkom w kolejce: kamera EYE (146; 2,2; -49), zegar 1 komórka/klatkę, klatki 2-8 bez napisów 3 komórek (326-374 m), baza 0. Poprawka: plastry tylko po ruchu kamery stałej, przebudowa samych signsDirty w zasięgu całością; test, że na nieruchomym tytule żadna komórka nie traci signs (renderer-title-city tego nie sprawdza). Sondy: scratchpad v-g1538-probe2-*.txt.
- Runda 2 18.12: plastry tylko po ruchu stałej kamery (FixedEye pamięta poprzednią pozycję), stojąca kamera buduje całością. Nieruchomy tytuł: komórki bez napisów w klatkach 1-12 z 3,3,3,3,2,1,1,0.. na 0. Skok 300 m: 8+4 komórki w dwóch klatkach (bez zmian wobec 9fdaf4e5). G-1596 bez zmian. Dowód, mutacje 6/6, bramki 7/7 (scratchpad g1538r2-*).
- Weryfikator r2 18.12: PRZYJĘTE. Dowód pada/przechodzi, nieruchomy tytuł 0 zdjętych napisów w 10 klatkach, skok 300 m tnie jak main przed G-1121 cz. 2, gra/metro/ładowanie bez FixedEye. Uwaga: JSDoc FixedEye.moved nieścisły (kończy plastry tylko przy at = null). Wcielone fast-forward do fix/g1121-tytul, #1854 709c0211.

### G-1121 beforeAll e2e z nową grą przekracza 90 s na wolnym runnerze CI
- Ważność: S4 (test, nie gra); priorytet niski, bo powtórka przechodzi, ale czerwony shard kosztuje cykl · Zasięg: e2e startujące nową grę w beforeAll: smoke.spec.ts:148 (#1393, run na 03301a2d, powtórka 217 ms), npr-perf.spec.ts:95 (runy 47520950476 i 47490235675)
- Opis: Weryfikacja r2 #1393: start strony i nowa gra w beforeAll czasem nie mieszczą się w 90 s na runnerze CI, przed jakimkolwiek krokiem testu; w powtórce ten sam test przechodzi. Ten sam wzór w innych PR-ach, niezwiązany z ich zmianą. Do ustalenia: co trwa długo przy rozruchu nowej gry na wolnym runnerze (ślad Playwright, długie zadania), bez podnoszenia limitu (ADR-0046). Pokrewne: G-132.
- Status: naprawione (19.12, 1854 scalony); wcześniej: częściowo (PR #1853, 18.12); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (weryfikator #1393, 5.12)
- Pakiet właściciela: e2e (QA), możliwa przyczyna w app (rozruch nowej gry)
- Test przyjęcia: ślad rozruchu nowej gry z wolnego runnera z rozbiciem na fazy; po poprawce kilka przebiegów shardu bez przekroczenia, limit bez zmian
- 9.12: odtworzone lokalnie poza CI. Grupa „the city in TPP” w npr-perf przekracza 90 s w `beforeAll` na main ffc4e2fe przy obciążeniu maszyny 1,4 (raport B3c3, #1494), a także u autorów #1480 przy obciążeniu 6–10. W CI te same grupy przechodzą (#1480, #1494). Wolny rozruch nie wymaga więc przeciążonej maszyny, więc do śladu rozruchu wystarczy przebieg lokalny.
- 18.12 #1829 (run 50251448873, job 154988221021): smoke.spec.ts:108 IndexedDB padł 2/2 na waitForFunction screen=playing (90 s), quicksave flaky w tym samym shardzie. Naprawa zlecona 18.12.
- 18.12 pomiar (fix/g1121-rozruch): ładowanie Start→playing 22,7 → 13,1 s po a26d1694 (clear nie przebudowuje miasta). Zostaje faza tytułu ok. 20 s: pierwsza klatka to jedno zadanie 16–19 s (MapCity.flush buduje wszystkie komórki naraz, queue.all przed pierwszym update). Smoke beforeAll pada lokalnie także na main przy load ok. 3 na kliknięciu Start. Dalsza poprawka (budowa tła tytułu plastrami albo w START_REACH) do decyzji wyglądu.
- 18.12 decyzja użytkownika: tło tytułu tylko komórki w kadrze (START_REACH), docs/decyzje.md.
- 18.12 cz. 1 PRZYJĘTE → PR #1853. Uwagi weryfikatora: revive wraca przed props.settleGround() (dziś nieszkodliwe); zysk zależy od kolejności clear → synchronizacja scenerii przed następną klatką i przepada po cichu, gdy klatka wpadnie między nie (żaden e2e nie pilnuje czasu poza 90 s).
- 18.12: cz. 2 PRZYJĘTE po poprawce zasięgu max(700 m, maxZ) (2e314bf7); PR po #1853.
- Poprawka #1853 19.12 (51009142, f18219fb, HEAD a184911c): park() przy clear zwalnia upieczony detal mebli (forgetNear); wierzchołki po jump 22,9 → 15,5 mln jak na main; fpp-hands przekraczał limit. Weryfikator PRZYJĘTE; e2e CI w toku.
- #1853 (rozruch) scalony 19.12 93a2898d; archiwum po #1854 (tytuł, z G-1538 i G-1599).

### G-1565 Rybna 13 w66293276 o ok. 11 m za niska: SURFACE_TOPS z nieaktualnego NMPT (KRON86)
- Ważność: S3 · Zasięg: stare-miasto-1-1 (613,5; 95,6), jeden budynek, widoczny od Podwala i Zamku
- Opis: W grze płyta 5,1 m (stopa y −4,6, wierzch 0,5) wśród sąsiadów 12–14 m; powinno być ok. 16 m, wierzch y ok. 11,5 (LoD1 2024, NMPT EVRF p50 11,6; ortofoto 2025-04: jeden dach z lukarnami, bez podwórza). Pomiar T-269 z 12.11 brał starsze pokrycie DSM_PL-KRON86-NH. Poprawka: usunąć wpis w66293276 z tools/osm-import/src/corrections-surface.ts (budynek wraca do LoD1). Proponowana kontrola: każdy wpis SURFACE_TOPS porównany z data/gugik/nmpt, mediana wierzchu w obrysie zgodna z top do 1,5 m (baza 1). Kurator 18.12, sondy w scratchpadzie topo-rybna13/.
- Status: naprawione (19.12, 1867 scalony); wcześniej: w PR (#1867); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1610 Zdrowa Seki na postoju celuje kilka stopni obok celu
- Ważność: S4 · Zasięg: postać gracza i NPC, celowanie na postoju
- Opis: Kołysanie idle przechyla tułów po wycelowaniu rąk: odchyłka lufy od celu 10 m 3,6° (pistolet) i 4,1° (karabin) u zdrowej. Na main, przed G-1594. Znalezione w rundzie 4 G-1594 (scratchpad g1594r4).
- Status: naprawione (19.12, 1878 scalony); wcześniej: w PR (#1878); wcześniej: w naprawie (gotowe na gałęzi fix/g1610-celowanie-idle 07dc6613, weryfikator PRZYJĘTE 19.12; czeka na PR; pytanie: ranna przy celowaniu traci boczne pochylenie 5,1° → 0°); wcześniej: w naprawie (gotowe na gałęzi fix/g1610-celowanie-idle 07dc6613; weryfikator w toku); wcześniej: w naprawie (glitch-fixer 19.12, nowy worktree; g1610-gates); wcześniej: zgłoszone
- Pakiet właściciela: engine (renderer)
- Naprawa 19.12: poseIdle obracał tułów o ok. 4° po wycelowaniu rąk; przy celowaniu tułów wraca do obrotu celowania. Odchyłka 10 m: Seki pistolet 3,43 → 0,83°, karabin 4,02 → 0,52°, ranna 0,6-0,8°, NPC 0,3-0,55°. Mutacje 4/4, bramki 7/7.

### G-1633 Szczeliny i skoki chodników po złożeniu G-1546/T-424 z G-1350 i #1844
- Ważność: S4 · Zasięg: Podzamcze (Al. Tysiąclecia, Lubartowska, Plac Zamkowy), Podwale (Al. Unii), Czechówka i Niecała (Al. Solidarności), Krakowskie (Bernardyńska, Cicha, Karmelicka)
- Opis: Scalenie main do chopina-fix (0b2dc53e): ok. 72 klucze chodników poza Chopiną (sidewalk-gap 16, sidewalk-width-jump 13, sidewalk-step 13 i inne) z połączenia przedłużeń osi G-1546/T-424 z gałęzi z szerokościami G-1350 i #1844 z main. Klucze przyjęte do bazy z tym wpisem (baza w scaleniu: +159/-175). Lista: scratchpad chopina-main-scan-nowe.txt.
- Status: odrzucone: nie glitch (19.12, skany wariantów na chopina-fix 8cc5e7c7): klucze to przesunięcia istniejących znalezisk o 0,25–0,5 m (21 z przedłużeń osi G-1546/T-424; po ich wyłączeniu 26 innych w tych samych miejscach) i 11 trawników z ortofoto G-1605 (zamierzone). Liczba kluczy 4 rodzajów chodników bez Chopiny: main 1461, HEAD 1456. Przyczyna z opisu („złożenie z main”) nieprawdziwa: 28 z 32 kluczy bez pary było w skanie gałęzi przed scaleniem. Dane: scratchpad g1633-*; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools (osm-import)

### G-1595 e2e: __seki.ready nie zapala się na main, waitForGame czeka do limitu
- Ważność: S3 · Zasięg: lokalne e2e na tej maszynie (glitch-shots.spec.ts, fpp-hands); main 0fc37d0e
- Opis: waitForGame w e2e/glitch-shots.spec.ts czeka na __seki.ready, która nie wstaje nawet po 240 s (5 przebiegów z modelami i bez, load 4-9; scratchpad g1540-e2e-przed..przed5). Gra działa: tytuł i New Game widoczne, wszystkie żądania 200, bez błędów. Ten sam limit 60 s waitForFunction blokował przebiegi fpp-hands (g1121t-e2e-*). ready zapala się w scene.executeWhenReady (packages/app/src/main.tsx:425). Obejście do zrzutów: czekanie na przycisk New Game (scratchpad g1540-tmp.spec.ts.txt). Może łączyć się z G-1121 (wolny rozruch), ale tu flaga nie wstaje wcale. Zgłoszenie autora G-1540.
- Status: naprawione (19.12, 1877 scalony); wcześniej: w PR (#1877); wcześniej: w naprawie (PRZYJĘTE, fix/g1595-seki-ready 09b1c398; czeka na PR przy <8); wcześniej: w naprawie (gotowe na gałęzi fix/g1595-seki-ready 09b1c398; czeka na weryfikatora i PR); wcześniej: w naprawie (glitch-fixer 19.12); wcześniej: potwierdzone
- Pakiet właściciela: app / e2e
- Agent #1854 18.12: waitForGame (limit 60 s) pada lokalnie na main i wielu gałęziach, tytuł gotowy po 68-92 s przy obciążeniu (load do 45).
- Naprawa 19.12: Babylon 9.32 po onReadyTimeoutDuration (domyślnie 2 min) czyści onReadyObservable, więc callback __seki.ready ginie. whenSceneReady (stage.ts) ustawia onReadyTimeoutDuration = 0. Test NullEngine pada bez poprawki; mutacje 2/2; bramki zielone; Chrome: bez poprawki ready=false przy gotowej scenie po 237 s, z poprawką ready w 146 s. Poboczne: waitForGame 60 s pada pod obciążeniem (wolny rozruch, G-1121); budżet glitch-shots 60 s + 40 s/miejsce ciasny przy load 20.
- Weryfikator 19.12: PRZYJĘTE. Test na udawanym zegarze (59 ms), dowód z właściwego powodu (wariant bez onReadyTimeoutDuration=0 pada), scene.pure.js:2171 potwierdzone; błąd tekstury nie blokuje gotowości. Zastrzeżenie: shader, który nigdy się nie skompiluje, oznacza sprawdzanie co 100 ms przez całą grę (stan już zepsuty). waitForGame 60 s dalej za krótki pod obciążeniem (G-1121).

### G-1487 Drzewa z wysokością GUGiK wyższe niż korona w NMPT (14, w tym 5 z #1824)
- Ważność: S3 · Zasięg: tools/osm-import measureTree, drzewa 3D GUGiK etap 1
- Opis: Kurator #1824 (18.12): 11 drzew zmieniło wysokość o ≥3 m; w 5 NMPT nie widzi wysokiej korony, np. (724,3; 49,9) 9,4→18,1 m, ortofoto trawa. Poprawka: strażnik (GUGiK tylko gdy max NMPT−NMT w 3 m ≥ 0,6 jego wysokości) w PR #1824; kontrola skanu tree-gugik-over-nmpt (drzewo > NMPT o >3 m i >1,5×) osobno, baza 14 → 0 ze strażnikiem.
- Status: naprawione (19.12, 1824 scalony); wcześniej: w PR
- Pakiet właściciela: tools/osm-import

### G-1626 police-over-tiles: hook beforeAll przekracza 10 s na wolnych runnerach CI (AMD EPYC 7763)
- Ważność: S3 · Zasięg: CI, packages/sim/test/police-over-tiles.test.ts, shard 4
- Opis: Hook budujący graf z tras ruchu trwa lokalnie 1,6-2,6 s, ale na runnerach AMD EPYC 7763 (mediana plików 1,6× wolniej) przekroczył 10 s w #1870, #1872, #1844 (2×); main na tym CPU: shard 4 1143 s, plik 38 s, na Xeonie 678 s. Cały plik z zimną pamięcią miasta ok. 57 s lokalnie. Narusza zasadę testu ≤ 75% limitu na części runnerów. Naprawa: przyspieszyć hook (wspólna pamięć grafu, mniejszy zasięg), bez podnoszenia limitu.
- Status: naprawione (19.12, 1876 scalony); wcześniej: w PR (#1876, weryfikator PRZYJĘTE 19.12); wcześniej: w naprawie (gotowe na gałęzi fix/g1626-police-over-tiles-hook 4f27105e: hook 1,8-2,0 → 0,4 s, graf identyczny; weryfikator w toku); wcześniej: w naprawie (glitch-fixer 19.12, nowy worktree; g1626-gates); wcześniej: zgłoszone
- Pakiet właściciela: sim (testy) / QA

### G-1514 Al. Unii Lubelskiej w227651579: jezdnia BDOT10k 10,4 m zamiast 14-16 m z ortofoto
- Ważność: S4 · Zasięg: Podwale, 53 m jezdni wschodniej
- Opis: Spór BDOT10k z ortofoto ponad 1 m (log osm:build). Wyjątek KERBS_CHECKED (decyzja 27.11, jak T-365): szerokość ok. 15 m i offset z przekrojów (ortofoto -7,75…+8,25). Poprawka zmienia kafle, potrzebny scan:diff. T-407. Ryzyko: ortofoto 2025-04, aleja przebudowywana w 2026 (OSM opening_date=2026-06-01). Kandydat na kontrolę skanu: spór BDOT10k/ortofoto >1 m bez KERBS_CHECKED ani wiersza T (12 sporów w logu). Przegląd kuratora G-1512.
- Status: naprawione (19.12, 1844 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import
- 18.12 lublin-rozrost: KERBS_CHECKED 16 m offset -0,25 (sonda przekrojów), gałąź fix/g1514-unii-lubelskiej na #1844; scan:diff -18/+9 w podwale-1-1. Uwaga: opening_date=2026-06-01 jest na jezdni zachodniej (w216204918, w1410899654), nie na w227651579; w227651579 bez lanes/oneway, placement=left_of:4.

### G-1512 Tablica szerokości dróg z ortofoto nieprzeliczana od #976
- Ważność: S4 · Zasięg: import dróg, 7 dróg w dostępnych komórkach
- Opis: Przeliczenie orto:widths dodałoby w komórkach z pamięci podręcznej 7 dróg (w1004768547, w1410899654, w1411192100, w154656415, w216204918, w227651579, w438384687). Pełne pnpm orto:widths nie działa offline: brak 13 komórek (krakowskie 6, stare-miasto 4, czechowka 3). Znalezisko poboczne G-1505.
- Status: naprawione (19.12, 1844 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 lublin-rozrost: tablica z pełnego zasięgu (249 dróg, 16 wstrzymanych), kafle bez zmian, gates zielone; gałąź fix/g1512-orto-szerokosci 436d5b24. w227651579: ortofoto 16 m vs BDOT10k 10,4 m (wygrywa BDOT, decyzja 26.11) do decyzji kuratora; w216204918 wstrzymana (G-1513).
- 18.12: po Niecałej (#1843) i Podwalu dane dają 265 dróg; tools/orto/test/widths.test.ts lokalnie pada (CI pomija bez obrazu w pamięci). Przeliczyć tablicę ponownie po scaleniu #1843 i #1844.

### G-1518 Nowe klucze chodnika i gruntu po dopasowaniu krawężnika do chodników OSM (G-1350)
- Ważność: S4 · Zasięg: Probostwo, Łęczyńska, Radziwiłłowska, Prusa, Ruska, Sierocej
- Opis: 25 nowych kluczy z rodzin chodnika i gruntu przy zwężonych ulicach oraz przy Prusa, Ruskiej i Sierocej (graf dzielnicy zaokrąglony na nowo), w tym kerb-jag 1,07 m w podzamcze-0-2; przyjęte do bazy decyzją użytkownika 18.12. Pary kluczy: scratchpad g1350-pairs.txt (do przeniesienia do PR).
- Status: naprawione (19.12, 1847 scalony); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools/osm-import

### G-1350 Import footway=sidewalk daje chodniki na jezdni
- Ważność: S2 · Zasięg: szeroki
- Opis: Import footway=sidewalk daje chodniki na jezdni (29 kluczy footway-on-carriageway na Czechówce). Źródło: znalezisko weryfikatora 17.12, PR #1771.
- Status: naprawione (19.12, 1847 scalony); wcześniej: w PR (#1847, 18.12); wcześniej: w naprawie; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import

### G-1527 Ślad stołu Tetsu dla tłumu nie obraca się ze stołem
- Ważność: S4 · Zasięg: Kanał, stół Tetsu; inne obrócone stoły ze śladem z view.size
- Opis: Ślad w scene-blocks.ts (footprintOf z view.size, tabela scene-blocks.generated.ts) jest prostokątem 1,4 x 0,7 m w osiach świata, choć stół stoi obrócony o ok. 141°. Trasy tłumu trzymają 0,9 m odstępu, więc dziś tego nie widać. Poprawka wymaga map:bake. Znalezione przy G-1516.
- Status: naprawione (19.12, 1869 scalony); wcześniej: w PR (#1869); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 poprawka 67dacb17 (worktree agent-a084109b8cfe2f60a): ślad z obwiedni rogów pryzmatów; stół Tetsu 1,53 × 1,42 m, w3 szyb 5×5 → 8×8 (w śladzie sali). Złoty hash bez zmian. Weryfikator w toku.

### G-1608 Ranna Seki na postoju celuje za nisko
- Ważność: S3 · Zasięg: postać gracza i NPC, celowanie przy ranach
- Opis: poseIdle z idleHurt pochyla tułów po pointPistol (body-pose.ts:128): odchyłka lufy od celu przy hurt 0,57 13,7° średnio, hurt 1 22,8° (pistolet) i 26,2° (karabin). Jest na main. Zgłoszenie weryfikatora G-1594 18.12, scratchpad v-g1594r3/.
- Status: naprawione (19.12, 1875 scalony); wcześniej: w naprawie (PRZYJĘTE r4 4838e7a2 na fix/g1594-chod-rannej; razem z G-1594); wcześniej: w naprawie (fix/g1594-chod-rannej 4838e7a2; weryfikacja); wcześniej: w naprawie
- Pakiet właściciela: engine (renderer)

### G-1594 Ranna Seki ma animację cierpienia, ale chodzi normalnie zamiast powłóczyć nogą
- Ważność: S3 · Zasięg: Seki ranna, chód; regresja (wcześniej działało: #732 chód rannego z Male Injured Pack, ADR-0090; #749 ranna zwalnia)
- Opis: Zgłoszenie użytkownika z gry 18.12: przy ranach Seki ma animację cierpienia, ale chód jest zwykły, a powinna powłóczyć nogą; według użytkownika wcześniej było poprawnie. Do ustalenia, który commit po #732/#749 zgubił chód rannego (git bisect albo log character-animation, leg-pose, render-sync).
- Status: naprawione (19.12, 1875 scalony); wcześniej: w naprawie (scalone do #1875 7b99eeec, weryfikacja scalenia); wcześniej: w naprawie (runda 2 728913f0: tułów i ręka; runda 3 pochylenie o połowę wg decyzji użytk. 18.12); wcześniej: w naprawie (nogi c6c59768 PRZYJĘTE; runda 2 tułów i ręce); wcześniej: w naprawie (wariant A c6c59768, weryfikacja); wcześniej: w naprawie (wariant A: engine, waga rannego min(1, h/0,5), decyzja użytkownika 18.12); wcześniej: potwierdzone (regresji brak, decyzja użytkownika A/B 18.12); wcześniej: potwierdzone
- Pakiet właściciela: engine (renderer)
- Fixer 18.12: brak regresji. Klipy walkHurt/runHurt i legWeights bez zmian od #732; HEAD i 647eaca0 (przed #1768/#1769) dają te same pozycje stóp. Symetria uniesienia kostek L/P: 100% zdrowia 0,86; 40% 0,77; 30% 0,63; 20% 0,40; 10% 0,43. Przy lekkich ranach (50-35%) kulenia prawie nie widać, bo ranna idzie 2,45-3,5 m/s (zakres biegu), a postój rannego (injured stumble idle z #1769) widać już przy małym h. Warianty: A (engine) waga nóg rannego min(1, h/0,5); B (sim) ranna zwalnia do tempa chodu. Test hurt-gait 'walking ... moves otherwise' jest słaby (sprawdza tylko różnicę stawów). Szczegóły: scratchpad g1594-raport.md.
- Fixer A 18.12: c6c59768, LIMP_FULL 0,5 w legWeights (leg-pose.ts); stosunek kostek h 0,29 0,77 -> 0,57, h 0,57 0,63 -> 0,36; bramki 7/7, hash bez zmian. Kandydaci: w chodzie i biegu rannej tułów i ręce nie biorą klipu rannego (body-pose.ts stosuje hurt tylko w postoju), więc ranna idzie wyprostowana; runBackHurt prawie nie kuleje (stosunek ok. 0,9).
- Decyzja użytkownika 18.12: tułów i ręce rannej z klipu rannego także w chodzie i biegu, w tym samym PR (runda 2 po weryfikacji wariantu A, tylko engine, hash bez zmian).
- Weryfikator 18.12 (c6c59768): PRZYJĘTE. Pełne kulenie od 32,5% zdrowia; test 0,25 -> 0,5 to nowa specyfikacja; skoki ud na klatkę naprzód 11,93° -> 11,88°, wstecz 18,81° -> 15,24°; przy hurt 0 identycznie jak main. Sondy scratchpad v-g1594-*.
- Runda 2 18.12 (774c0066..728913f0): warstwa hurt-move.ts z klipów Male Injured (chód, bieg, wstecz), samo pochylenie w fazie kroku, lewa dłoń przy boku, ręce przy broni zostają; hurt 0,57: 37,6° średnio, do 55° w kroku. Użytkownik: zmniejszyć pochylenie o połowę. Kandydat: tools/animations --only kasuje źródła w linii Sources pliku body-clips (szuka kropki na końcu).
- Runda 3 18.12, 35c8762c: HURT_MOVE_LEAN 0,5; hurt 0,57: 37,6/49,8° -> 18,8/24,9° (średnio/szczyt), hurt 0,29: 11,0/14,8°. Bramki 7/7, mutacje 6/6. Weryfikacja rund 2-3 zlecona.
- Weryfikator r2-3 18.12: NIE PRZYJĘTE. Ranna celująca w ruchu trzyma broń ok. 20° poniżej celu (pistolet hurt 0,57 2,9 m/s 21,2/28,6° wobec 0,8/1,4° na c6c59768; karabin hurt 1 22,1/30,3°): pointPistol przed poseBodyFromClips, layHurtMove pochyla rig.body z rękami. Reszta bez uwag (progi 10-28° sensowne, import klipów OK, wyłączenia OK). Brak asercji głowy. Konflikt tekstowy z G-1593 (#1875) w body-pose.ts (BodyState, stateOf, linia shift), proste rozwiązanie. Runda 4 zlecona razem z G-1608 (celowanie rannej na postoju).
- Runda 4 18.12 (4838e7a2, razem z G-1608): aimShare = drawn × wygładzone aim; w ruchu pochylenie × (1-aimShare), na postoju idleHurt bez pochylenia i skrętu przy celowaniu. Lufa w ruchu 20-21° → 0,6-1,1° (szczyt <2°), postój 13,7-26,2° → 3,5-3,9° (zdrowa 3,6-4,1°). Asercja głowy, mutacje 6/6, bramki zielone, changelog.d. body-pose.ts: tylko import i blok hurt w poseIdle (konflikt z #1875 mniejszy). Weryfikator zlecony.
- Weryfikator r4 18.12: PRZYJĘTE (4838e7a2 z G-1608). Lufa w ruchu 0,6-1,6° (szczyt 2,7°), postój jak zdrowa, odchyłka pionowa -0,1..0,4°; bez celowania i przy hurt 0 bez zmian; pięści i wręcz aimShare 0. Skutki uboczne do rundy 5: głowa zadarta 5-12° przy celowaniu w ruchu (kompensacja z pełnego klipu), ranny NPC bez posture prostuje tułów o ok. 21° w jednej klatce (render-sync.ts:40). Konflikt z #1875: 3 miejsca w body-pose.ts, mechaniczne (były już w 35c8762c). Sonda v-g1594r4/out.txt. Runda 5 zlecona.
- Runda 5 18.12 (ebdfe60d): głowa przy celowaniu w ruchu jak u zdrowej (7,6-12,3° → ok. 0°), wygładzenie prostowania 0,15 s (skok NPC 21° → 5,2°/klatkę na postoju). Koszt: gracz przy hurt 1 ma 1 klatkę opóźnienia lufy po strzale. Decyzja użytkownika: limit tempa 14/s zamiast stałej czasowej (gracz bez opóźnienia, NPC ok. 5°/klatkę); runda 6. Poza zakresem: głowa rannej na postoju 1,8-4,8° wyżej niż u zdrowej; karabin u zdrowej skacze 25,8°/klatkę przy skoku aim.
- Runda 6 18.12 (16bf0f45): prostowanie z limitem tempa AIM_RISE 14/s; gracz po strzale bez opóźnienia (13,2/4,5° jak 4838e7a2), skok NPC 21° → ok. 10°/klatkę (5° wyklucza się z brakiem opóźnienia u gracza; przyjęte w trybie nocnym). Mutacje 7/7, bramki 7/7. Scalone do fix/g1593-bieg-piesci (#1875) 7b99eeec wg decyzji użytkownika; weryfikator scalenia zlecony.

### G-1593 Bieg Seki w trybie walki na pięści przechyla postać pod kątem
- Ważność: S3 · Zasięg: Seki, tryb walki wręcz (pięści), bieg; pozostałe animacje walki bez uwag
- Opis: Zgłoszenie użytkownika z gry 18.12: w trybie walki na pięści psuje się animacja biegania, Seki przechyla się pod kątem. Reszta animacji walki bez uwag. Do ustalenia: klip biegu w postawie walki (Mixamo) albo przechył z character-animation/leg-pose nakładany na bieg w walce.
- Status: naprawione (19.12, 1875 scalony); wcześniej: w PR (#1875); wcześniej: w naprawie (PRZYJĘTE 927503fa; PR po spadku otwartych poniżej 8); wcześniej: w naprawie (runda 2 69b0721a, 927503fa; weryfikacja po wolnym slocie); wcześniej: w naprawie (1a47f44b NIE PRZYJĘTE: skok 30° przy starcie/stopie w gardzie, ciosy w ruchu bez pochylenia; runda 2); wcześniej: w naprawie (fix/g1593-bieg-piesci 1a47f44b, weryfikacja); wcześniej: potwierdzone
- Pakiet właściciela: engine (renderer)
- Fixer 18.12: layFight (fist-clips.ts) kładł obrót klatki postawy na rig.body po pochyleniu biegu, nogi obracały się z ciałem. W ruchu zostaje skręt wokół kręgosłupa, uda w układzie korzenia. Kąty przy speed 7: pięści przed 18-24° w przód / 22-29° w bok, garda 1-7° / 29-36°, pałka 20-26° / 14-19°; po 13,7° / 0° jak bieg bez walki. Kandydaci: przy sprincie bez gardy pięści nie są podniesione (zamierzone?); warstwy pięści mnożą obroty klatki bez over, inaczej niż broń biała.
- Weryfikator 18.12: bieg prosty we wszystkich trybach (0-0,4° względem zwykłego biegu), kucanie 25-33° -> 0, stanie identyczne co do bitu; zmieniony test nie osłabiony. NIE PRZYJĘTE: still = 1 - speed/0,3 przełącza się w jednej klatce (prędkość na ziemi natychmiastowa), garda: skok tułowia 29,4° start i 31,5° stop (zwykły bieg 13,7°); chestOnTheMove zdejmuje też pochylenie ciosów w ruchu (cross 22-26°/25-39° -> 0, pałka do 30°/56°, ostrze do 24°/62°). Uda przy ruszeniu z postawy walki skaczą 53-60° już na main (zwykły bieg 22°), naprawiane razem w rundzie 2. Sondy scratchpad v-g1593/.
- Runda 2 18.12, 69b0721a: wygładzone fightStill (0,2 s) dla klatki i ud; ciosy i parowanie w ruchu kładą sam obrót ponad postawą (blowOnTheMove). Skok na klatkę 0->7->0: tułów w gardzie 31,4° -> 14,6°, uda z pięściami 64,1° -> 49,3° (zwykły bieg 13,8° i 53°); dodatek ciosu w ruchu względem stojącego 8-36° -> 0,0°. Sonda 108 scenariuszy: stanie i ruch bez ciosu identyczne z 9b8f2e84. Bramki 7/7, mutacje 5/5, hash bez zmian.
- Weryfikator r2 18.12: PRZYJĘTE. Skok tułowia w gardzie 34,8° -> 14,8° (60 kl./s), 35,1° -> 15,6° (30 kl./s); 48 wariantów: tułów najwyżej +1,8° ponad zwykły bieg; cios w ruchu bez gardy 0,0° różnicy względem stojącego; stan wygładzania per rig (WeakMap); stanie bit w bit jak main (852 scenariusze). Zastrzeżenia: próg testu 'tułów ponad biegiem < 14°' na styk (13,5-13,7°), może paść po niezwiązanej zmianie klipu idle; cios w biegu z gardą różni się od stojącego o 21° (pięści) z założenia poprawki; naturalności ciosów w biegu nikt nie ocenił na oko. Sondy scratchpad v-g1593r2/.

### G-1467 Karta Niecałej: adres Collegium Medicum i odstępstwa
- Ważność: S4 · Zasięg: karta dzielnicy Niecała
- Opis: Collegium Medicum to Radziwiłłowska 11, nie „przy Staszica”. Punkt „Odstępstwa: do oceny kuratora” zastąpić odsyłaczem do T-401.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: docs

### G-1465 Dół w jezdni 3 Maja (rów z NMT)
- Ważność: S3 · Zasięg: Niecała, 3 Maja (−95…−90; 240–253), zebra w300663418
- Opis: Teren do 2,3 m poniżej sąsiedniej jezdni (−6,7 wobec −4,4). NMT ma tu rów do 5 m, NMPT pokazuje poziom ulicy: błąd danych NMT. Poprawka: wyrównać do sąsiadów i dopisać wpis T. Kurator proponuje kontrolę skanu road-terrain-pit (punkt nawierzchni niższy o >1 m od obu sąsiadów w 5 m; baza 14, w tym 6 na 3 Maja).
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: dane mapy (Niecała)
- 17.12 kurator: korekta NMT_FILLS przyjęta (UWAGI tylko do T-401). Propozycja kontroli skanu: węzeł terenu >1 m niżej od niższego z sąsiadów w 5 m przy NMPT−NMT ≥ 1 m, pokryciu asfalt/kostka i bez budynku w pobliżu.

### G-1430 Dziura w gruncie krakowskie-0-1 przy krawędzi z Niecałą
- Ważność: S4 · Zasięg: krakowskie-0-1, x -60..-40, z 155..160
- Opis: 291 z 800 próbek gołego gruntu na dawnym brzegu mapy (tak samo na Podwalu e733e675); z Niecałą 232 próbki przy progu 136, 203 z nich do 5 m od budynku w523488898. Ortofoto bez wpływu; krawędź do scalenia (decyzja 4.12) albo kuracja gruntu. Agent Lublina, 17.12.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: landuse-bare-krakowskie-0-1 zielony bez zmiany progu

### G-1429 Dojazd do rewiru przekracza WAY_BACK po zszyciu grafu miasta
- Ważność: S3 · Zasięg: policja, police-over-tiles:516, ADR-0114
- Opis: Niecała łączy Al. Solidarności z Prusa i Chmielną; Podzamcze dociera do Czechówki i zachodu Krakowskiego. Najdroższy dojazd: rewir Niecała 403 s, Szewska 361 s przy progu 300 s. Niezmiennik nie utrzyma się przy dalszym rozroście. Agent Lublina, 17.12.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie; wcześniej: w PR (lublin-niecala, po Podwalu); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: police-over-tiles:516 zielony na mapie z Niecałą bez podnoszenia progu
- 17.12 weryfikator: NIE PRZYJĘTE, test zawężony bez poprawki w sim; wraca do autora (poprawka w sim, limit 300 s zostaje).
- 17.12 autor: przesunięcie rewiru nie wystarczy (Krakowskie min. 326 s w głównej sieci); użytkownik wybrał skręt Al. Solidarności → Wodopojna/Świętoduska (b), hash zatwierdzony z góry.
- 18.12 weryfikator delty Niecałej: komentarz w packages/sim/test/police-over-tiles.test.ts ok. l. 520 podaje 295 s z Niecałą, pomiar autora 273,7 s; ujednolicić przy następnej zmianie testu. PR #1843.

### G-1428 Rewiry policji przeskakują na ślepe pętle sąsiedniej dzielnicy przy rozroście mapy
- Ważność: S3 · Zasięg: policja, rewiry Krakowskiego (beatsOf), pościg w Starym Mieście
- Opis: Po imporcie Niecałej rewiry Krakowskiego przechodzą z Kapucyńskiej i pierścienia Bajkowskiego na ślepe pętle Niecała i Cicha; police-patrol traci rewir Kapucyńskiej, police-lanes krok 153 m przy progu 120 m, tessen-hunt-trail załoga wysiada po 42 s (G-911: 20–40 s). Agent Lublina, 17.12.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w PR (lublin-niecala, po Podwalu); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: rewiry dzielnicy nie zmieniają się po imporcie sąsiedniej dzielnicy; pościg w Starym Mieście w oknie G-911

### G-1447 Krok drogi A* 124,5 m na Ruskiej po zszyciu grafu
- Ważność: S4 · Zasięg: police-lanes, Ruska, mapa z Niecałą
- Opis: Kawałek Ruskiej bez węzła pośredniego (124,5 m przy progu kroku 120 m) był już na Podwalu e733e675 (obok Turystycznej 227 m, Mełgiewskiej 229 m), ale po zszyciu grafu przez Niecałą droga Plac Zamkowy → Bajkowskiego/Szewska przez niego biegnie. Agent Simulation (G-1428), 17.12.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: police-lanes „A* finds the quickest way” zielony przy progu 120 m
- OSM w1004769663 ma tu odcinek 113 m bez węzłów; poprawki importu nie umieją wstawiać węzłów. Plan: reguła importu dzieląca długie kawałki linii ulicy (17.12).
- 17.12: podział kawałków >100 m przy imporcie cofnięty (mikrozałamania, 7 miejsc w skanie, 3 testy policji). Plan: dzielić długie kawałki w pasach ruchu w sim, na prostej, bez zmiany tablic.
- Poprawka na lublin-niecala (G-1458 6b756c2b, G-1447 8c623dfd), weryfikacja w toku.

### G-1458 Kolizje aut na zakręcie Chmielna × Dolna 3 Maja
- Ważność: S3 · Zasięg: ruch uliczny, Niecała (ADR-0114), węzeł (−87; 299)
- Opis: Po imporcie Niecałej trasy Prusa → Dolna 3 Maja → Chmielna i odwrotna dają kolizje: Chmielna jest wąska i dwukierunkowa z ostrym zakrętem (pasy przeciwne 2,4 m), auto czekające przed lewym skrętem stoi na łuku, skręcające w prawo w nie wjeżdża. Czerwone: traffic-bodies-beside 10, traffic-junction-drive 4. Klasa G-744. Agent Lublina, 17.12.
- Status: naprawione (19.12, 1843 scalony); wcześniej: w naprawie; wcześniej: potwierdzone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: traffic-bodies-beside i traffic-junction-drive zielone z Niecałą
- Poprawka na lublin-niecala (G-1458 6b756c2b, G-1447 8c623dfd), weryfikacja w toku.
- 17.12 weryfikator: NIE PRZYJĘTE, zakleszczenie na Mełgiewskiej × Andersa (2394; 280), ziarno 5; wraca do autora.
- 18.12 zakleszczenie usunięte (1c466dd3, 7aa506a9): heldOnEnd w goesFirst, standsForBody przy przecięciu; sonda 5×240 s: stoi ≥150 s 36→18 (main 15), dystans −1,1% wobec main; ziarno 3 −2,5% bez cyklu, niewyjaśnione.
- #1843 18.12 ~00:15: czerwone npr-perf zielona-budowa-tpp (188 > 184 wywołań; main 184 na granicy) naprawione bez zmiany budżetu: 0c1c10c7 dodatkowe odcinanie siatek mapy po pudełku względem kadru (frustum-box.ts), a002ed19 sygnatura isInFrustum. Lokalnie 176 wywołań, migawki bez zmian, bramki 7/7, npr-perf zielony. Wypchnięte 75fbdb73 (z main); weryfikator zlecony.
- Weryfikator #1843 18.12: PRZYJĘTE (geometria frustum-box poprawna, sonda 3750 kamer × 150 tys. pudełek: 0 widocznych odciętych; cienie, odbicia i G-bufor bez zmian; 0,33 µs na wywołanie). Luka w teście: mutacje 5/8 (osie x, y, brak rogów). Runda testów zlecona autorowi. CI 75fbdb73 w toku.

### G-1566 test:related nie uznaje za asset pliku .json czytanego z dysku poza public/ i data/
- Ważność: S4 · Zasięg: tools/test-related; np. tools/assets/sources.json czytany przez packages/app/test/credits.test.ts
- Opis: isAsset (G-1556) obejmuje pliki w packages/*/public/ i data/ oraz rozszerzenia binarne; .json poza tymi folderami czytany readFileSync nie wiąże się z testem, więc zmiana sources.json nie wybiera credits.test.ts. Znalezione przy G-1559.
- Status: naprawione (18.12, 1871 scalony); wcześniej: w PR #1871; wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1494 Skrytka KANAL_ALLEY_STASH i para BAY_DRAIN pod podniesionym brukiem
- Ważność: S4 · Zasięg: packages/sim district-kanal.ts:179 (skrytka), myjnia BAY_DRAIN
- Opis: Weryfikator G-1490 (18.12): skrytka KANAL_ALLEY_STASH stoi na groundY, 9 cm pod kartonem rd-bk-behind, na którym wg modelu leży torba; para z odpływu myjni BAY_DRAIN startuje 10 cm pod posadzką, która po G-1490 leży na surfaceY.
- Status: naprawione (18.12, 1837 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1492 Modele bez bryły w innych scenach stoją na groundY pod podniesionym brukiem
- Ważność: S3 · Zasięg: ok. 25 modeli w kilku scenach (t1, t2, ryokan, garaż, dzielnica pizzy, hebi, po-far)
- Opis: Po G-1490 (myjnia, brama) ten sam błąd w innych scenach: modele bez bryły na groundY, bruk rysowany na surfaceY 4-16 cm wyżej, część modelu schowana. Przykłady: t2 (4), t1 butts i stools, rd-ry-sake, rd-gr-litter, rd-dp-ramen, rd-pz-metro-lamp, latarnie hebi-bulbs (16 cm), teleskop po-far. Lista: raport fixera G-1490. Poprawka: wzorzec laid z brama-detail.ts i test scene-models-paving rozszerzony na wszystkie sceny.
- Status: naprawione (18.12, 1837 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Weryfikator G-1490 (18.12): overSolid w scene-models-paving.test.ts liczy prostokąt otaczający wszystkie pryzmaty bryły, na Bramie warunek dumpster-nad-bryłą zawsze prawdziwy; rd-cw-bay (płaski 7 × 5,4 m) na krawędzi z=-2,6 nadal ok. 21% śladu pod brukiem (teren +12–15 cm). Przy poprawce G-1492 zaostrzyć overSolid do pryzmatów.
- 18.12 fixer: rd-kb-crates, rd-kb-scooter (koi-back) i rd-lit-bent-lamp stoją na surfaceY nad własną bryłą, wbrew regule dla modeli z bryłą; do decyzji, czy reguła ich dotyczy. W tessen-office ławka i krzesło na groundY pod blokiem biura, niesprawdzone.
- 18.12 weryfikator: NIE PRZYJĘTE. laid(rd-t1-stools) podnosi też rzeczy na ladzie okienka (bryła fumiko-p0.ts:26): wiszą 8 cm nad ladą; trzeba podzielić model. Do obejrzenia: koi-back/rd-kb-canopy na groundY-1,2 cm pod brukiem 8 cm (test bierze tylko modele do 1 cm od groundY), rd-w3-barrel (sink pod trawą +4 cm), rd-gr-downpipe (8 cm względem rynny kładki), siedzący NPC (Fumiko na stołku, czujka Hebi, Kiku) na groundY przy siedziskach 8 cm wyżej.
- 18.12: r2 PRZYJĘTE, PR #1837. Weryfikator r2: rd-kb-crates i rd-kb-scooter (koi-back) 8 cm nad własną bryłą potwierdzone sondą (nierozstrzygnięte); rd-gr-downpipe 8 cm ponad rynnę kładki na 4,6 m, do obejrzenia na zrzucie Grodzkiej.

### G-1540 Ławka Nobu na Deptaku obrócona według ściany oddalonej o 5,4 m
- Ważność: S4 · Zasięg: Deptak, deptak-detail.ts:30 PACHINKO_FRONT (306; -77), NOBU_SEAT
- Opis: Z wyniku againstWall dla PACHINKO_FRONT użyty jest tylko yaw; ławka Nobu stoi przy NOBU_SEAT (306; -76,3), 5,4 m od fasady, z kątem z odległej ściany. Czy wygląda źle: do oceny zrzutem. Znalezione przy pomiarze G-1539.
- Status: odrzucone: nie glitch (18.12, sonda i zrzuty bez zmian w kodzie); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Sonda i zrzuty 18.12 (scratchpad g1540-probe.txt, g1540-shots-przed/): fasada PACHINKO jest najbliższą ścianą i dla NOBU_SEAT (5,47 m), i dla środka ławki (4,80 m), oba dają yaw -172,875°; ławka stoi przodem do deptaku, równolegle do fasady, płyt i sąsiedniej ławki. Nie glitch.

### G-1539 againstWall poza Rynkiem: nominalne punkty mogą leżeć daleko od ściany, do której przykleja się element
- Ważność: S4 · Zasięg: Kanał, Grodzka, Deptak: posty patroli, stoły, rury, przystanki, miejsca tłumu
- Opis: Ta sama klasa co G-1528 i G-1537, poza tabelami Rynku. Do zmierzenia: kanal-patrols.ts (654; 80,5) i (543; -60), grodzka-detail.ts (CHIPS_TABLE, BRIDGE_DOWNPIPE, TESSEN_STOP), deptak-detail.ts, crowd-spots.ts, activity-spots.ts. Propozycja: ogólna kontrola w skanie (przesunięcie againstWall > ok. 1 m) zamiast punktowych testów. Znalezione przy naprawie G-1528.
- Status: naprawione (18.12, 1858 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Pomiar 18.12 (c114d37a, bez #1856; dane scratchpad g1539-wynik.json): 36 punktów poza tabelami #1856, przesunięcie >1,0 m: 21, >1,5 m: 16, >2 m: 12, >3 m: 8. Najgorsze: crowd-spots.ts:74 (590,-42) 7,54 m; kanal-patrols.ts:98 post Rynek (543,-60) 6,93 m; deptak-detail.ts:30 PACHINKO_FRONT 5,45 m (yaw ławki Nobu); crowd-spots.ts:71 5,40; :64 4,68; activity-spots.ts:154 3,96; :132 3,75; :153 3,61; TESSEN_STOP 1,91. W normie: CHIPS_TABLE, BRIDGE_DOWNPIPE, post Grodzka, UME_GATE 1,3, ramen, Koi, kiosk Lubartowska. Propozycja: againstWall z opcjonalnym maxShift (domyślnie 1,5 m, ostrzeżenie poza wnętrzami budynków) i test przekrojowy wymuszający wszystkie lazy.
- PR #1858 (po #1856; PRZYJĘTE). Poza testem: againstWall w engine robodogs.ts:59,63; grep callers() daje głośny fałszywy alarm na komentarzu z againstWall(.

### G-1567 Test czekaj „ends after 2 s”: sonda widzi koniec procesu 0,5 s przed jego zapisem końca
- Ważność: S4 · Zasięg: CI: tools/czekaj/test/czekaj.test.ts:122
- Opis: Po G-1525 (#1852): w CI #1854 (job 155206109481, Unit tests (2)) polls[gone].at 1797607932081 < endedAt 1797607932620, czyli pierwsza próba z alive=false ma znacznik Date.now() o 539 ms wcześniejszy niż czas zapisany przez date w procesie. at jest brany po sondzie (kill 0 i /proc/pid/stat bez Z), więc albo zegar w workerze vitest jest przestawiony (fałszywe timery innego testu w pliku?), albo sonda myli proces (pid, exec). Kod czekaj i #1854 nietknięte. Uodpornić bez luzowania po ustaleniu przyczyny.
- Status: naprawione (18.12, 1868 scalony); wcześniej: w PR (#1868); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- 18.12 16:00 drugi przypadek: #1824 (job 155252511629, Unit tests (2)), at 1797609192026 < endedAt 1797609192205 (179 ms). Powtarzalne na shardzie 2, blokuje scalanie PR-ów.
- 18.12 przyczyna: uutils coreutils 0.10.0 na ubuntu-26.04, date +%3N bez zer wiodących nanosekund (0,1–0,9 s błędu w pierwszych 100 ms sekundy). Poprawka testu: /proc/uptime. Inne użycia %N w tools/, .github/ i skryptach: brak (grep 18.12).

### G-1559 test:related pomija import .json w źródłach
- Ważność: S4 · Zasięg: tools/test-related, bramki autora
- Opis: resolveImport w tools/test-related dopisuje tylko .ts, więc import "./x.json" nie trafia do grafu: zmiana samego pliku .json importowanego przez kod nie wybiera testów tego kodu. Ta sama klasa co G-1556; znalezione przy jego naprawie.
- Status: naprawione (18.12, 1866 scalony); wcześniej: w PR (#1866); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1556 test:related pomija testy czytające assety .glb przez readFileSync
- Ważność: S3 · Zasięg: tools/test-related, bramki autora
- Opis: Zmiana samego vehicle-props.glb nie uruchamia testów, które go czytają (car-seat-model, vehicle-props, vehicle-wheels i inne): ADR-0131 E1 przeszedł bramki autora, a car-seat-model.test.ts:370 padał. Wybór testów powinien wiązać pliki .glb (i inne assety czytane z dysku) z testami, które je otwierają.
- Status: naprawione (18.12, 1866 scalony); wcześniej: w PR (#1866); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1499 Maszyny hali W-3 chodzą na zegarze klatek, nie na simClock
- Ważność: S4 · Zasięg: engine hala W-3 (taśmy, ramiona, suwnica), migawki e2e
- Opis: Fixer G-1482 (18.12): jednostki na taśmie, ramiona, suwnica i strażnicy na alejce ruszają się przy zamrożonej grze (ok. 1,2% pikseli klatki); każda migawka W-3 potrzebuje maski. Przy okazji: dwaj strażnicy Tessenu na alejce poza falą bez tagu kontraktu (sprawdzić, czy zamierzone).
- Status: naprawione (18.12, 1836 scalony); wcześniej: w PR #1836; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: engine
- Fixer 18.12 (7691d3ae): W3View.update na figures; ruch w zamrożonej klatce 1,70% → 0. Maska w #1833 zostaje: faza linii zależy od sekund klatek sprzed simClock(true) (W3View.time od startu renderera); usunięcie wymaga podawania czasu symulacji do frame (Infra). Iskry spawania (ParticleSystem) dalej na zegarze Babylona. Strażnicy na alejce to W3_TECHNICIANS (ADR-0082 §3.6), zamierzone. W specu #1833 c1-w1 i c1-w2 wracają po sim.world.remove (opis „dwaj usunięci” nieprawdziwy).

### G-1515 Po wczytaniu w trakcie pościgu HUD pokazuje heat 0 do następnego HeatChanged
- Ważność: S3 · Zasięg: HUD heat, każda gra wczytana z heat > 0
- Opis: HeatHud bierze poziom i sylwetkę tylko ze zdarzeń HeatChanged; po wczytaniu gry z heat 2 w domenie HUD ma poziom 0 (sonda: 30 kroków), a krąg szukania 6d (z domain.heat) już jest. Poprawka: HeatHud na starcie i po wczytaniu czyta domain.heat jak searchAreaVm. Znalezisko etapu 6d ADR-0116.
- Status: naprawione (18.12, 1845 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: app
- 18.12 przy naprawie CI #1845 (4201b607): na main pościg na żywo (heat > 0 bez szukania) dawał w oknie czekania powód „combat” zamiast „wanted”, bo inCombat liczył też hunted. Rozdzielone fightOn i hunted. Brak testu, który podnosi heat na żywo zdarzeniem i sprawdza „wanted” (dziś tylko droga przez wczytanie).

### G-1491 CI pomija E2E dla zmian wysokości rysowanych elementów w packages/sim/src/content
- Ważność: S4 · Zasięg: .github CI, filtr ścieżek E2E
- Opis: Weryfikator #1827 (18.12): PR zmieniający wysokość rysowanych śmieci w scenach (sim/content) ma E2E pominięte przez filtr ścieżek; tak samo #1821 (stragan). Sprawdzić, czy filtr celowo pomija sim/content (ADR-0046) i czy migawka NPR nie powinna łapać takich zmian.
- Status: naprawione (18.12, 1829 scalony); wcześniej: w PR #1829; wcześniej: zgłoszone
- Pakiet właściciela: .github
- Fixer 18.12: wszystkie 5 grup e2e dla zmian treści (+ok. 16% przebiegów e2e na PR). Tańszy wariant: wyjście e2e_shards z ci-scope, macierz fromJSON, tylko grupa 1 (npr-perf) dla samej treści; wymaga zmiany isFull.

### G-1542 spotNear przesuwa punkty bez kontroli odległości od nominału
- Ważność: S4 · Zasięg: sim: wywołania spotNear
- Opis: Jak againstWall przed G-1539: spotNear odsuwa punkt z kodu do najbliższego wolnego miejsca, a żaden test nie sprawdza, o ile. Niemierzone. Propozycja: pomiar jak w G-1539 i ewentualnie ten sam test przekrojowy z limitem. Znalezione przy naprawie G-1539.
- Status: naprawione (18.12, 1862 scalony); wcześniej: w PR (#1862, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Pomiar 18.12 (origin/main 13bb425a): 71 wywołań z 18 miejsc; >0,5 m: 1 (devices.ts:121, (775,366)→(775,18;367,44), 1,45 m), >1,5 m: 0; hideoHome (district-kanal.ts:88) 0,10 m; reszta ≤0,002 m. Błędu w grze nie widać. Poprawka: przenieść nominał devices.ts:121 (bit w bit) i test przekrojowy jak wall-places z progiem 0,5 m (po przeniesieniu 0,15 m), bez maxShift. Dane: scratchpad g1542/out.json.

### G-1533 test:related może odciąć złote testy przy zmianie samego core/src/index.ts
- Ważność: S4 · Zasięg: bramki: test:related, zmiana packages/core/src/index.ts
- Opis: Przy zmianie samego packages/core/src/index.ts (1163 testy zależne, limit --max 40) złote testy z rangą 1 (G-1532, #1851) mogą zostać odcięte przez --max. Do rozważenia: złote testy poza limitem --max. Znalezione przy G-1532.
- Status: naprawione (18.12, 1857 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- PR #1857: złote poza limitem --max (core/src/index.ts 0/5 → 5/5 złotych, 45 testów).

### G-1537 Nominalne punkty frontów Rynku daleko od ściany, do której przykleja się element
- Ważność: S4 · Zasięg: Kanał/Rynek: KARAOKE, GRODZKA_LANTERN, RYNEK_VENDING
- Opis: Ta sama klasa co G-1528: againstWall przyciąga element do najbliższej ściany bez limitu odległości, więc pozycja w kodzie rozjeżdża się z faktyczną. Pomiar nearestWall z nominalnych punktów: KARAOKE (556; -36,5) 3,52 m, lampa GRODZKA_LANTERN (577; -23) 3,41 m, automat RYNEK_VENDING (590; -10) 2,46 m; SAKE 0,01 m w porządku. Nie sprawdzono, czy gracz widzi rozjazd. Propozycja: poprawić punkty na faktyczne razem z G-1528 albo ostrzeżenie w againstWall powyżej ok. 1 m. Znalezione przy G-1528.
- Status: naprawione (18.12, 1856 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- PR #1856 (weryfikator PRZYJĘTE; pozycje bitowo bez zmian).

### G-1528 Front DENKI za Tetsu nie leży na ścianie
- Ważność: S4 · Zasięg: Kanał, stoisko Tetsu i neon DENKI (571; −29,5)
- Opis: Komentarz w rynek-detail.ts mówi, że Tetsu stoi przed frontem DENKI za nim, ale nearestWall(571,5; −31) daje 7,46 m do najbliższej ściany. Sprawdzić, czy DENKI i jego neon leżą na ścianie z WALLS, czy ściana ze źródła map jest gdzie indziej (neon w powietrzu?). Stan sprzed G-1516. Znalezione przy weryfikacji G-1516.
- Status: naprawione (18.12, 1856 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: potwierdzone; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Zbadane 18.12 (c114d37a): neon DENKI przyklejony przez againstWall do ściany z WALLS (567,36; -24,96), 0,16 m od ściany, dół ok. 4,1 m nad gruntem; nie lewituje. Nominalny punkt (571; -29,5) leży 5,98 m od ściany, Tetsu 7,46 m, stół 8,74 m: stoją na placu, komentarze „in front of DENKI” w rynek-detail.ts i district-kanal.ts są nieprecyzyjne. Poprawka najtańsza: RYNEK_FRONTS.denki na (567,4; -25,0) i komentarze; przesunięcie Tetsu tylko na decyzję projektu (ruszy dialog, patrole, złoty hash). #1837 nie dotyka tego miejsca.
- PR #1856 (weryfikator PRZYJĘTE; pozycje bitowo bez zmian).

### G-1521 Test G-1497 w w3-cover-picture za wolny dla bramki czasu nowego testu
- Ważność: S4 · Zasięg: CI: Unit test time na wszystkich PR-ach po #1840
- Opis: packages/sim/test/w3-cover-picture.test.ts 'loaded on its way in, it goes on in as it would have, staggered too (G-1497)': 11,8 s przy limicie 20 s (nowy test do 50%); cały plik 21,7 -> 47-67 s. Czerwone Unit test time na #1820 i #1829. Skrócić test (mniej kroków, wspólne przygotowanie świata), bez podnoszenia limitów.
- Status: naprawione (18.12, 1846 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1535 Bramka build w pnpm gates usuwa packages/app/dist pod równoległym e2e
- Ważność: S4 · Zasięg: narzędzia: pnpm gates, pnpm e2e
- Opis: Bramka build w pnpm gates czyści packages/app/dist. Równoległe pnpm e2e (inny agent albo ten sam w drugim terminalu) traci wtedy podgląd i pada niezależnie od zmiany. Do rozważenia: build do katalogu tymczasowego albo blokada współdzielona z e2e. Znalezione przy G-1121.
- Status: naprawione (18.12, 1855 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools
- PR #1855 (build do <out>/dist; --keep-dist bez zmian). Uwaga: --keep-dist dalej nadpisuje podgląd e2e w tym samym drzewie (z założenia).

### G-1534 Pozostałe testy czekaj mają górne progi zegara ściennego
- Ważność: S4 · Zasięg: CI: tools/czekaj/test/czekaj.test.ts
- Opis: Po G-1525 (#1852) inne przypadki w tym pliku nadal mają górne progi zegara ściennego, np. „hits the limit”: o.s < 2 przy limicie 1 s. Na obciążonym runnerze mogą padać tak samo (zatrzymana pętla workera). Uodpornić tym samym sposobem: znaczniki procesu i zapis prób sondy.
- Status: naprawione (18.12, 1852 scalony); wcześniej: w PR (#1852, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1525 Test czekaj mierzy czas zegarem ściennym i pada na obciążonym runnerze
- Ważność: S4 · Zasięg: CI: tools/czekaj/test/czekaj.test.ts
- Opis: 'ends with a process that ends after 2 s, not before': sleep 2 zakończony po 7,16 s przy progu 5 s w CI #1819 (job 154987866146), kod czekaj bez zmian. Uodpornić bez luzowania: np. mierzyć opóźnienie wykrycia końca procesu względem jego faktycznego końca (exit event), a nie od spawn.
- Status: naprawione (18.12, 1852 scalony); wcześniej: w PR (#1852, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1532 Test hashy reinforcement-sidestep poza test:related dla zmian w systemach walki
- Ważność: S4 · Zasięg: bramki: test:related
- Opis: reinforcement-sidestep (test hashy pościgu Tessenu na poziomach 2 i 3) nie trafia do test:related przy zmianach w packages/sim/src/systems/index.ts i combat-system.ts; autor 6c2 go nie puścił, weryfikator tak (2/2). Zmiana hasha mogłaby wyjść dopiero w CI.
- Status: naprawione (18.12, 1851 scalony); wcześniej: w PR (#1851, 18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: tools

### G-1529 Stół Tetsu zasłania widok i strzały całym obrysem
- Ważność: S4 · Zasięg: Kanał, stół Tetsu
- Opis: Bryła stołu Tetsu nie ma seeThrough, a stół z Grodzkiej (tableSolid w grodzka-detail.ts) ma. Blat 0,9 m blokuje linię wzroku i strzały nad całym obrysem, choć pod blatem jest pusto. Stan sprzed G-1516; do decyzji projektowej (spójność z Grodzką). Znalezione przy weryfikacji G-1516.
- Status: naprawione (18.12, 1849 scalony); wcześniej: w PR (#1849, 18.12); wcześniej: w naprawie (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12 decyzja użytkownika: przepuszcza jak Grodzka (seeThrough). Naprawa na gałęzi #1849.
- 18.12 sprostowanie: opis był błędny. seeThrough (hitscan.ts passes) przepuszcza tylko kanał camera; wzrok i strzały nad blatem przechodziły już wcześniej na obu stołach, a pod blatem (do 0,67 m Grodzka, 0,9 m Tetsu) oba stoły je zatrzymują. Poprawka 890c26f0 (#1849): seeThrough jak Grodzka, czyli kamera TPP nie zatrzymuje się na stole.

### G-1516 Bryła stołu Tetsu nie obraca się ze stołem (141°), nogi poza bryłą
- Ważność: S4 · Zasięg: Rynek, stół Tetsu (rd-ry-table)
- Opis: Bryła stołu to prostokąt w osiach świata, a stół jest obrócony o 141°, więc nogi wystają poza bryłę (przechodzenie przez nogi). Znalezisko G-1509.
- Status: naprawione (18.12, 1849 scalony); wcześniej: w PR (18.12); wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim

### G-1485 Wyrzucony autem strzelec w trakcie wyjścia z osłony: coverExit gra obok klipu wyrzucenia
- Ważność: S4 · Zasięg: engine character-views.ts:385, ADR-0129
- Opis: Weryfikator delty #1823 (18.12): down w stepCover obejmuje unconscious i grab, nie Transform.struck; potrącenie w fazie wyjścia z niskiej osłony może grać coverExit do 1,2 s obok klipu wyrzucenia. Mało prawdopodobne w hali W-3.
- Status: naprawione (18.12, 1831 scalony); wcześniej: w PR #1831; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine

### G-1489 flight-walk „keeps the flight's sides a wall” zależy od kolejności testów; część pchnięć zablokowana od 1. kroku
- Ważność: S3 · Zasięg: packages/sim/test/flight-walk.test.ts
- Opis: Weryfikator #1825 (18.12): uruchomiony sam (-t) test ma gracza przy spawnie (321,-65), bryły wiaduktu niewczytane, trajektorie inne w 57 z 220 pchnięć. W pełnym przebiegu część pchnięć ze strony -1 w odcinku 1 nie rusza w stronę osi (koniec -4,6 przy starcie -4), więc niczego nie sprawdza. Test powinien sam postawić gracza przy schodach i odrzucać pchnięcia bez kontaktu.
- Status: naprawione (18.12, 1825 scalony); wcześniej: w PR #1825; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1484 flight-walk „keeps the flight's sides a wall” na progu 75% limitu (rozrzut 8,6-17,3 s na main)
- Ważność: S3 · Zasięg: packages/sim/test/flight-walk.test.ts, CI Unit test time
- Opis: Pomiar G-1478 (18.12): w #1819/#1820 16,6 s, czyli 15,0 s przy tempie main, dokładnie 75%; mediana na main 11,7 s. Do przyspieszenia (ADR-0083), bez podnoszenia limitu.
- Status: naprawione (18.12, 1825 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1498 Osłona w obrazie gaśnie w czasie ogłuszenia, choć postać zostaje w kucu
- Ważność: S4 · Zasięg: sim cover-system i ganger-ai-system think (stagger), ADR-0129
- Opis: Weryfikator G-1481 (18.12): przy ogłuszeniu wręcz think wraca przed easeCover, kuc stoi, a cover-system dalej zmniejsza t; obraz wychodzi zza osłony, postać wciąż w kucu. Tak samo na main 0ce5bbd3.
- Status: naprawione (18.12, 1835 scalony); wcześniej: w PR; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- 18.12: PRZYJĘTE, wcielone do PR #1835 (be8f10f0).

### G-1481 Wczytanie zapisu w fazie peek: obraz skacze z częściowej osłony do żadnej
- Ważność: S4 · Zasięg: ADR-0129 e2, wczytanie gry
- Opis: Weryfikator #1823: komponent cover poza zapisem odtwarza się tylko z fazy hide; w peek go nie ma, przy wejściu t = kuc zamiast wartości sprzed zapisu. Różnica poniżej 0,4 s.
- Status: naprawione (18.12, 1835 scalony); wcześniej: w PR #1835; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1486 vehicle-righting-solids „high-centred on a 0.3 m ridge…” 15,7 s, 78% limitu 20 s
- Ważność: S3 · Zasięg: packages/sim/test/vehicle-righting-solids.test.ts, CI Unit test time
- Opis: 18.12 #1819 (tylko skrypty) na d234c43d: test przekracza próg 75% przy tempie main. Kolejny po G-1483 i G-1484 test na granicy; do przyspieszenia (ADR-0083), bez podnoszenia limitu.
- Status: naprawione (18.12, 1830 scalony); wcześniej: w PR #1830; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Fixer 18.12 (aad5fd48): test ściany −43..−48%, plik 22→14 s, wyniki bit w bit; weryfikacja w toku. Dalsze kandydatury: testy fence i hemmed-in liczą te same światy z tymi samymi ziarnami (2 × 1,5 s, wspólne przygotowanie), G-1203 r2 i G-1212 na ziemi bez ograniczenia wysokości (1–1,3 s).

### G-1495 Powalenie ciosem w osłonie: klip osłony może leżeć pod poseKnockdown
- Ważność: S4 · Zasięg: sim cover-system (down bez stagger), engine character-views, ADR-0125 3b, ADR-0129
- Opis: Fixer G-1485 (18.12): cover-system nie zdejmuje osłony przy staggerze z MELEE_KNOCKDOWN (rig.knockedAt, startStagger), a down w stepCover nie obejmuje powalenia; jeśli gangera w osłonie da się powalić ciosem, klip osłony gra pod pozą powalenia. Najpierw sprawdzić, czy taki stan jest osiągalny.
- Status: naprawione (18.12, 1832 scalony); wcześniej: w PR #1832; wcześniej: zgłoszone (18.12)
- Pakiet właściciela: sim
- Fixer 18.12: nieosiągalne (strzelec z bronią wręcz nie bierze osłony, powalenie tylko po sparowanym własnym ciosie); strażnik w teście w3-cover-knockdown, mutacje 3/3. Zamknąć przy scaleniu #1832.

### G-1490 Rysowane modele room-detail na groundY w myjni (10 cm) i bramie (8 cm) mogą siedzieć w bruku
- Ważność: S4 · Zasięg: car-wash-detail.ts, brama-detail.ts
- Opis: Fixer G-1479 (18.12): modele room-detail tylko rysowane stoją na groundY, gdzie surfaceLiftAt 8-10 cm; modele z bryłą mogą zostać. Do zmierzenia (ile tylko rysowanych, ile w bruku).
- Status: naprawione (18.12, 1834 scalony); wcześniej: w PR #1834; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1482 ADR-0129: brak e2e W-3 ze strzelcem w osłonie i obejrzanej migawki
- Ważność: S4 · Zasięg: ADR-0129 Test przyjęcia
- Opis: Weryfikator #1823: etap 2 nie dodał e2e ani migawki postaci w osłonie (twarzą do taśmy po usunięciu obrotu klipu); E2E pominięte przez filtr ścieżek.
- Status: naprawione (18.12, 1833 scalony); wcześniej: w PR #1833; wcześniej: zgłoszone
- Pakiet właściciela: e2e

### G-1479 Śmieci tylko rysowane na groundY w car-wash, bramie i Lubartowskiej (mogą siedzieć pod brukiem)
- Ważność: S4 · Zasięg: car-wash-detail.ts:28, brama-detail.ts:92, lubartowska-detail.ts:33
- Opis: Weryfikator delty #1821 (18.12): clutter tylko rysowany stoi na groundY; gdzie surfaceLiftAt > 0, siedzi pod rysowanym brukiem (na Placu Litewskim 8 cm, poprawione w #1821 przez surfaceY). Nie zmierzone.
- Status: naprawione (18.12, 1827 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1464 Mundur Tessenu założony w trakcie ostrzeżenia gasi je bez zgłoszenia
- Ważność: S4 · Zasięg: ADR-0116 8d1, police-armed.ts settle
- Opis: Graczka bez przebrania z bronią dostaje ostrzeżenie; w ciągu 4 s zakłada mundur Tessenu, nadal z bronią. settle nie znajduje świadka, ostrzeżenie wygasa bez zgłoszenia brandishing i bez kontroli. Wynika z reguły „nikt jej nie widzi”, ale nie ma tego w ADR. Do decyzji, czy tak ma zostać. Autor i weryfikator G-1455, 18.12.
- Status: naprawione (18.12, 1828 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: zachowanie zgodne z decyzją i zapisane w ADR-0116

### G-1480 Obezwładniony strzelec w osłonie: renderer dogrywa coverExit (1,2 s) obok pozy nokautu lub chwytu
- Ważność: S3 · Zasięg: ADR-0129 e2, NPC W-3 w osłonie
- Opis: Weryfikator #1823: komponent cover po obezwładnieniu znika dopiero po 0,4 s (EXIT_COVER_TIME), a renderer gra coverExit do końca; poseCover sumuje się z innymi pozami w body-pose.ts:255. Propozycja: zdjąć komponent od razu jak przy śmierci.
- Status: naprawione (18.12, 1823 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-1478 Skan glitchy po #1815: paving-overlap-step ponad 85% limitu, skany bruku +50%
- Ważność: S3 · Zasięg: CI Unit test time na wszystkich PR-ach
- Opis: 18.12 na #1819 (tylko skrypty) i #1820: glitch-scan.test paving-overlap-step 17,1 s przy tempie main (limit 20 s, próg 85%); grass-under-paving 2,6→4,2 s, paving-coplanar 4,5→6,9 s względem main ba65301. Jedyna zmiana main po ba65301 to #1815 (ADR-0119 E5, 4ed0c04a). Do ustalenia profilem (ADR-0083), bez podnoszenia limitu.
- Status: naprawione (18.12, 1826 scalony); wcześniej: duplikat; wcześniej: potwierdzone; wcześniej: zgłoszone
- Pakiet właściciela: tools/glitch-scan
- 18.12 pomiar (agent G-1478): to nie #1815 ani kod skanu. W obu czerwonych przebiegach shard 1 trafił na EPYC 7763 (wszystkie pliki shardu ×1,30 względem ba65301), a estymator tempa w tools/test-time ocenił tempo shardu na 1,10-1,11, więc przeliczony czas najcięższego testu przekroczył próg. Lokalnie ba65301 i 4ed0c04a w granicach szumu obciążenia. Poprawka: estymator tempa shardu (Infra, tools/test-time), bez podnoszenia limitów. Dane: scratchpad g1478/.
- 18.12 drugi pomiar (estymator, tools/test-time): estymator działa poprawnie (mediana tempa względem 5 przebiegów main); czerwień prawdziwa: paving-overlap-step ma przy tempie main medianę 15,7 s = 78% limitu 20 s (próg 75%). Poprawka w G-1483 (przyspieszenie skanu), ten wpis jako duplikat.

### G-1483 Skan paving-overlap-step: 13,1 s na szybkim runnerze, 66% limitu 20 s, mały zapas
- Ważność: S3 · Zasięg: tools/glitch-scan, CI Unit test time
- Opis: Pomiar G-1478 (18.12): na EPYC 9V74 test trwa 13,1 s, na EPYC 7763 ok. 17 s. Kandydat do przyspieszenia skanu (ADR-0083), bez podnoszenia limitu.
- Status: naprawione (18.12, 1826 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: tools/glitch-scan
- 18.12: ważność podniesiona do S3; mediana przy tempie main 15,7 s (78% limitu), czerwieni PR-y z shardem 1 na wolnym runnerze (#1819, #1820). Dane: scratchpad g1478-tt-raport.md.

### G-1474 start-city.test ponad 75% limitu, Unit test time czerwone na main
- Ważność: S3 · Zasięg: packages/engine/test/start-city.test.ts „ends the city stage … flush of everything builds them, their ground and water too” (ADR-0115 B1)
- Opis: Na main 9048c9f6 job Unit test time czerwony: start-city 16,6 s (pace 1,02), ponad 75% limitu 20 s; na #1815 e31186d9 15,3 s w tempie maina (76%). Blokuje każdy PR. Do przyspieszenia testu (bez podnoszenia limitu). Inne bliskie progu na main: bridge-edges-ai 16,9 s, traffic-junction-drive 53,2 s i 30,4 s (własne limity).
- Status: naprawione (18.12, 1822 scalony); wcześniej: w PR; wcześniej: potwierdzone
- Pakiet właściciela: engine
- 18.12 też timeout (20,98 s > 20 s) w Unit tests (3) na #1819 f986313c — test pada już nie tylko na progu czasu.
- 18.12 PR #1822: stackTiers z pamięcią na ramę, przygotowanie startu raz; lokalnie porównanie 7,66 → 4,14 s.

### G-1457 Zwłoki nazwanej postaci znikają, gdy warunek obecności (when) przestaje działać
- Ważność: S3 · Zasięg: presence-sync.ts:30-40, ADR-0119 E5, Kurosawa, Ren
- Opis: syncPresence usuwa byt i stan uśpienia, gdy when przestaje być spełniony (Kurosawa: KAGAMI_AMBUSH_FLAG, ACT_TWO_ENDING_FLAG; Ren: koniec kagami), także zwłoki z corpse: keep. Zwłoki z imieniem mogą zniknąć na oczach gracza, wbrew ADR-0119 §1 i §7. Działało tak przed E2. Weryfikator E5, 17.12.
- Status: naprawione (18.12, 1815 scalony); wcześniej: odłożone; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: zabita postać z keep zostaje po zmianie flagi warunku obecności
- Decyzja użytkownika 17.12: zwłoki Kurosawy mogą zniknąć po zmianie flagi obecności. Zostaje do sprawdzenia Ren i inne nazwane postacie z warunkiem when.
- Decyzja użytkownika 17.12: Ren też może zniknąć. Zachowanie zamierzone dla obu postaci z warunkiem when; wpis do archiwum razem z PR rejestru.

### G-1421 layCarryClip ignoruje rig.leftHold
- Ważność: S3 · Zasięg: postacie proceduralne z parasolem i ładunkiem
- Opis: layCarryClip (activity-clips.ts:137-142) nadpisuje lewą rękę bez sprawdzenia rig.leftHold, więc parasol wyglądał jak kij wbity w ziemię. Poprawka w toku u autora ADR-0128 e2 (9554950e). Weryfikator, 17.12.
- Status: naprawione (18.12, 1807 scalony); wcześniej: w PR; wcześniej: w naprawie
- Pakiet właściciela: Rendering / NPR (engine)
- Test przyjęcia: postać z parasolem i ładunkiem trzyma parasol w górze lewą dłonią

### G-1455 Załoga radiowozu ostrzega graczkę w przebraniu Tessenu od razu, bez miernika podejrzeń
- Ważność: S3 · Zasięg: policja, ulica, ADR-0116 8d1, ADR-0033
- Opis: Poprawka G-1442 wyłącza ostrzeżenie strażnika zwiedzionego przebraniem do czasu, aż miernik przejrzy przebranie. Załoga radiowozu (crewWitness) na ulicy nadal ostrzega graczkę w mundurze Tessenu z bronią w ręku w pierwszym kroku. Autor G-1442, 17.12.
- Status: naprawione (17.12, 1818 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: graczka w przebraniu Tessenu z bronią przy radiowozie: ostrzeżenie dopiero po przejrzeniu przebrania
- Poprawka 12b1885b (tessenEye: coveredFrom → bez crewWitness), weryfikacja w toku. Uwagi autora: założenie munduru w trakcie 4 s ostrzeżenia kończy je bez zgłoszenia (jak strażnik po G-1442); załoga nie ma miernika ADR-0033, więc sama nie przejrzy przebrania (ewentualny etap ADR-0116).

### G-1460 Cytaty z numerem linii w kartach mapy psują CI przy każdej zmianie pliku źródłowego
- Ważność: S4 · Zasięg: docs/mapa, tools/mapa (ADR-0121 (d)), CI Unit
- Opis: Karta docs/mapa/auta/drive-car.md:18 cytuje vehicle-system.ts:NNN symbol. Każda zmiana tego pliku przesuwa linie i test mapy pada w CI (17.12 dwa razy: #1804 i #1814), choć symbol dalej istnieje. Reguła 15.11: powtórzone drugi raz przestaje być pracą ręczną.
- Status: naprawione (17.12, 1816 scalony); wcześniej: w PR; wcześniej: potwierdzone
- Pakiet właściciela: Infra / Build (tools)
- Test przyjęcia: zmiana linii w pliku źródłowym nie psuje testu mapy, gdy symbol nadal istnieje w pliku; brak symbolu dalej pada
- PR #1816: cytaty plik symbol bez numeru linii, ADR-0121 (d) dopisek.

### G-1456 Karta kiosku na parkingu Alchemii obiecuje trwałe ciała czyścicieli, a od ADR-0119 E2 znikają z pulą
- Ważność: S4 · Zasięg: docs/lokacje/alchemia-parking-kiosk.md, ADR-0119
- Opis: Karta mówi, że ciała czyścicieli „zostają jak ciała z flagami dead:”. Od E2 zwłoki bez imienia podlegają puli i odległości, a E5 daje corpse: keep tylko postaciom z imieniem. Karta albo treść do uzgodnienia. Autor E5, 17.12.
- Status: naprawione (17.12, 1813 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: karta i zachowanie ciał czyścicieli są zgodne
- PR #1813 (b89b8384): karta opisuje reguły zwłok ADR-0119, flagi dead: zostają.

### G-1442 Ostrzeżenie o broni może zdradzić strażnika Tessenu w kontrakcie
- Ważność: S3 · Zasięg: kontrakty w budynkach Tessenu, ADR-0116 8d1
- Opis: patrolSees daje od razu tak/nie bez miernika podejrzenia, więc komunikat „schowaj broń!” może się pojawić, zanim AI skradania wykryje graczkę. 8d1 tego nie sprawdził. Weryfikator 8d1, 17.12.
- Status: naprawione (17.12, 1812 scalony); wcześniej: w PR; wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: w kontrakcie Tessenu ostrzeżenie dopiero po wykryciu przez miernik podejrzenia
- Poprawka fix-g1442 f0e0e39e (onDuty: !coveredFrom), weryfikacja w toku. Tekst ADR-0116 8d1 o przebraniu do dopisania.

### G-1436 Wczytanie zapisu po dołączeniu radiowozu do pościgu rozjeżdża pełny skrót
- Ważność: S3 · Zasięg: policja, ADR-0116 8b, zapis
- Opis: Po wczytaniu zapisu z radiowozem, który dołączył do pościgu, pierwszy punkt drogi jednostki różni się na ostatnich cyfrach (146.9054207652098 wobec …8672); pełny skrót stanu się rozjeżdża. Autor 8d1, 17.12.
- Status: naprawione (17.12, 1811 scalony); wcześniej: w PR; wcześniej: w PR (fix-g1436, weryfikacja); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: zapis i wczytanie z jednostką dołączoną (8b) dają identyczny pełny skrót
- PR #1811, weryfikator PRZYJĘTE (541/541 testów ruchu i policji).

### G-1412 Test „stops before Seki” nie wykrywa mutacji mijania gracza
- Ważność: S3 · Zasięg: testy ruchu ulicznego, app/sim
- Opis: alchemia-ramp-traffic „stops before Seki” przechodzi przy 3 mutacjach traffic-system.ts (mniejszy margines mijania, mniejszy odstęp omijania, pomijanie gracza w lookAhead), przed i po G-1398. Albo chroni inna warstwa (wypychanie ciała), albo asercja inside jest za słaba. Fixer G-1398, 17.12.
- Status: naprawione (17.12, 1808 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: każda z 3 mutacji powoduje czerwony test

### G-1398 Test alchemia-ramp-traffic przekracza limit czasu pod obciążeniem
- Ważność: S4 · Zasięg: testy
- Opis: W test:related pod obciążeniem (load 24) test app alchemia-ramp-traffic przekracza limit czasu; osobno przechodzi 2/2 w 21 s. Bramki ADR-0128 e1, 17.12.
- Status: naprawione (17.12, 1808 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: QA (testy przekrojowe)
- Test przyjęcia: test mieści się w 75% limitu przy obciążeniu bramek

### G-1410 Strażnik Tessen zgłasza własne potrącenie autem, a uderzony pieszo nie zgłasza
- Ważność: S4 · Zasięg: policja, strażnicy Tessen
- Opis: Po ADR-0116 8c strażnik potrącony autem jest świadkiem (hitAndRun, heat 1); uderzony pieszo tylko walczy. Asymetria do decyzji w 8c2 (policeAssault). Weryfikator 8c, 17.12.
- Status: naprawione (17.12, 1804 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: decyzja 8c2 i spójna reguła dla obu przypadków

### G-1409 Strzał zza kierownicy w obsadzony radiowóz daje dwa zgłoszenia i dwa toasty
- Ważność: S4 · Zasięg: policja, strzał z auta w radiowóz
- Opis: Jeden strzał zza kierownicy trafiający obsadzony radiowóz daje w tym samym kroku assault (police-shots.ts) i driveBy od tej samej załogi: dwa toasty „Patrol widział…”. Reputacja nie liczy się podwójnie (driveBy bez kosztu). Weryfikator ADR-0116 8c, 17.12.
- Status: naprawione (17.12, 1804 scalony); wcześniej: zgłoszone
- Pakiet właściciela: Simulation / ECS (sim)
- Test przyjęcia: jeden strzał w radiowóz: jedno zgłoszenie załogi

### G-1299 tools/orkiestracja ci-stan.test.ts:157 niestabilny: oczekuje „po 0 s”, dostaje „po 1 s”
- Ważność: S3 · Zasięg: test jednostkowy tools/orkiestracja, losowo w CI i lokalnie
- Opis: tools/orkiestracja/test/ci-stan.test.ts:157 (stop z kodem 4 bez check-runów): wynik zależy od zegara ściennego, na granicy sekundy komunikat ma „po 1 s” zamiast „po 0 s”. Poprawka: zegar wstrzyknięty albo asercja bez liczby sekund.
- Status: naprawione (17.12, 1810 scalony); wcześniej: w PR; wcześniej: zgłoszone (13.12)
- Pakiet właściciela: tools
- Test przyjęcia: test przechodzi 100 razy z rzędu, także z opóźnionym startem na granicy sekundy

### G-1297 Sceny metra 9 i 25 dostępne tylko po killed:hebi_courier, a kurier może być ogłuszony przed met_fixer
- Ważność: S4 (13.12, wcześniej S1: wątek nie stoi, M0 kończy też down:courier; brakuje tylko plotek metra) · Zasięg: wątek Narrative: sceny metra 9 i 25 po ogłuszeniu kuriera Hebi przed spotkaniem z fixerem (po #1718)
- Opis: Znalezisko z v1718 (13.12): sceny metra 9 i 25 w packages/narrative mają warunek killed:hebi_courier; kurier ogłuszony (nie zabity) przed met_fixer nie ustawia flagi, więc sceny nie odpalają i wątek stoi. Do potwierdzenia przejściem wątku.
- Status: naprawione (17.12, 1735 scalony); wcześniej: w naprawie (13.12, gałąź fix/g1297-metro-ogluszony: decyzja użytkownika 13.12, sceny 9 i 25 zostają przy zabiciu, nowe neutralne sceny 39 i 40 z warunkiem down:courier bez killed:hebi_courier, pl i en; test packages/app/test/metro-scenes.test.ts); wcześniej: zgłoszone (13.12)
- Pakiet właściciela: packages/narrative
- Test przyjęcia: ścieżka: kurier ogłuszony przed met_fixer, potem metro: sceny 9 i 25 dostępne (warunek także dla stanu ogłuszony)
- Test przyjęcia po decyzji użytkownika 13.12: po samym down:courier pula metra ma sceny 39 i 40, po killed:hebi_courier nie; sceny 9 i 25 tylko po zabiciu (bez zmiany kontraktu core, pole when.without).

### G-1291 Fixture tile-registry pada pod jsdom
- Ważność: S4 · Zasięg: testy app w środowisku jsdom, które ładują rejestr kafli
- Opis: Znalezisko G-1277 (13.12): fixture tile-registry nie działa pod jsdom, więc testy rozruchu musiały ominąć rejestr kafli własnym portem.
- Status: naprawione (17.12, 1724 scalony); wcześniej: w PR (fix/g1291-fixture-jsdom, 94f9340e); wcześniej: zgłoszone
- Pakiet właściciela: app (packages/app/test)
- Test przyjęcia: test app pod jsdom ładuje fixture tile-registry
- Przyczyna: fixture packages/sim/test/fixtures/tile-registry.ts brał katalog mapy przez new URL(…, import.meta.url), który w transformacji web Vitesta (test app pod jsdom) Vite przepisuje na adres strony http://localhost:3000/app/public/map, a readFileSync go odrzuca (The URL must be of scheme file). Poprawka g1291 (13.12): odczyt ścieżką (fileURLToPath + join); flaky-port testów rozruchu G-1277 czyta mapę przez fixture; test packages/app/test/tile-registry-jsdom.test.ts, pnpm dowod: pada bez zmiany, przechodzi z nią.

### G-1278 LanePlanner trzyma plan kanionu po samej liście chunków far: plan nad częściową pamięcią nie odświeża się, gdy kafel dojdzie
- Ważność: S4 · Zasięg: drony kanionu na krawędzi pierścienia far, gdy ulica wchodzi w grunt kafla bez jego CONTENT_REACH
- Opis: Źródło: v1706b. Od B3c8d (80ce26bf) planer bierze grunt tylko nad treścią w pamięci (pointHeld), a gdzie jej nie ma, próbka nie daje pasa. Plan kanionu jest trzymany po kluczu listy chunków far (canyon, kept) i liczony od nowa tylko, gdy kafel wyjdzie (tilesLeftCheck); gdy brakujący kafel dojdzie przy tych samych pierścieniach, plan zostaje krótszy (mniej dronów). Tylko wygląd. Na scenie W-3 z mostu plan jest równy planowi nad całym miastem (test sesji tiles-hold-session). Poprawka: planować od nowa po mapTilesEntered, gdy plan trafił na grunt poza treścią.
- Status: naprawione (17.12, 1723 scalony); wcześniej: w PR (fix/g1278-plan-kanionu, f2c396c7); wcześniej: zgłoszone
- Pakiet właściciela: engine
- Naprawa (13.12, fix/g1278-plan-kanionu): próbka gruntu bez treści (pointHeld) znaczy plany, dla których jest (kanion, plan pierścieni lub zadanie w toku, plan trzymany); po wzroście mapTilesEntered LanePlanner puszcza oznaczony kanion i plan trzymany i planuje od nowa przy tych samych pierścieniach. Test lane-planner.test.ts (2 nowe), dowód: pada bez zmiany; mutacje docs/mutacje/g1278.json 6/6.

### G-1273 Van na załomie w zbocze 30% w górę na gazie 0,3 obracany dwa razy
- Ważność: S4 · Zasięg: van na dachu przy załomie zbocza 30% w górę, kierowca na gazie 0,3 (krawędzie 0 i 0,6), także na main
- Opis: Źródło: v1707 (13.12), sonda weryfikatora G-1271 (A, gaz 0,3 na 2 krawędziach). Van postawiony na koła przy załomie w zbocze 30% w górę jest obracany drugi raz w 14 s; ten sam wynik na main (nie z G-1271). Szczegóły: scratchpad v1707-raport.md i v1707/.
- Status: naprawione (17.12, 1716 scalony); wcześniej: w PR (fix/g1273-van-zalom); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: van na dachu przy załomie w zbocze 30% w górę, gaz 0,3, krawędzie 0 i 0,6: najwyżej jeden obrót
- Przyczyna: po pierwszym obrocie van jedzie pod zbocze, którego gaz 0,3 nie wciąga, i staje przednimi kołami na zboczu, ogonem podłogi na płaskim (zwis tylny, nos 15° w górę); podłoga niesie 28% ciężaru, więc pushedInVain (pedał, < 0,2 m/s, koła < 75% ciężaru) uznawał go za zatrzymanego podłogą, choć opony (poślizg 4%) pchały 1960 N wobec 3400 N zbocza: podłoga trzymała go przed stoczeniem. Obrót 1 m w górę zbocza, stoczenie na ogon, drugi obrót. Poprawka (g1273, 13.12): pushedInVain tylko, gdy opony pchają w stronę biegu mocniej, niż zbocze ciągnie, albo koło napędzane buksuje za szczytem (PEAK_SLIP 0,12). Van 2/2 krawędzi -> 0; sonda brzegowa 288 przebiegów (zbocza 20-40%, 6 modeli, 20 s): >1 obrót 85 -> 78, gorzej 1 (hatchback wstecz pod 40%, pętla 3 -> 4 obroty w 20 s, też na main). Nie ta sama przyczyna co G-1274 i G-1275 (sonda v1707 A/B na HEAD: te wiersze co do bitu jak przed zmianą).
- Runda 2 (v1716 NIE PRZYJĘTE, 13.12): crawlsAlong w podkroku czytał pushedInVain przed tyreForces, czyli w.fx i w.slipRatio z podkroku wcześniej, których zapis nie trzyma (mechanizm G-1267): sonda weryfikatora 21/2520 rozjazdów zapisu na zboczu 40-50%. Poprawka: crawlsAlong po tyreForces; 21 -> 0, test zapisu w trakcie pełzania w vehicle-righting-slope. Poboczne: PEAK_SLIP 0,12 dubluje TC_SLIP w tyre.ts (wspólna stała po G-1268).

### G-1266 Dach i górna bryła auta wchodzą w lico stopnia terenu przy czołowym uderzeniu
- Ważność: S4 · Zasięg: auta przy czołowym albo skośnym uderzeniu w stopień terenu wyższy niż zderzak (2 m), także na main
- Opis: Z G-1235 r3 (sonda lica v1668): dach i górna bryła stojącego auta nie są punktami kontaktu nadwozia, więc przy uderzeniu czołowym w stopień 2 m (skos albo hatchback prosto) wchodzą w lico na 0,17-0,26 m przez chwilę, na main i po E4. Kandydat do kontaktu górnej bryły z licem w ADR kontaktu nadwozia.
- Status: naprawione (17.12, 1729 scalony); wcześniej: w naprawie (gałąź fix/g1266-dach-w-licu, 13.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sonda lica v1668 (stopień 2 m, v 15-35 m/s, skos 0-0,3): narożniki dachu w licu najwyżej 5 cm
- g1266 (13.12): przyczyna: groundContacts pytał dach tylko przy up.y < UPRIGHT, auto na kołach pochylone nosem w dół przy uderzeniu w stopień wsuwało narożniki dachu w lico. Dach jest kontaktem w każdej pozie; dach auta na kołach widzi grunt z wysokości podłogi (seenLower), bo z własnej brał pokład do 0,5 m nad autem za grunt (driveHeightAt STEP). Sonda lica 2 m (7 modeli, 15-35 m/s, skos -0,3..0,3, gaz 0 i 1, 420 przebiegów): dach > 5 cm 309 -> 0, najgłębiej 0,310 -> 0,001 m; stopnie 1,5 i 3 m: 0,256 i 0,310 -> 0,029 i 0,001 m. car:probe all wobec main: 0 zmian co do bitu z 13 768. Koszt: znaczniki meeting raz na poziom, jezdnia -11% wobec main. Poza zakresem: przód nadwozia między podłogą a dachem przy stopniu 1-1,5 m wchodzi w lico do 0,17-0,23 m (też na main), do osobnego zgłoszenia.

### G-1324 Wczytanie gry albo zmiana miejsca pokazuje Seki z wyciągniętą bronią, choć była schowana
- Ważność: S3 · Zasięg: wczytanie zapisu, zmiana lokalizacji (powrót postaci do świata: metro, kafel), każda postać z bronią
- Opis: Symulacja zapisuje i przywraca schowanie broni (stance.holstered, G-883), ale model postaci i kamera FPP startują z bronią w ręce i o schowaniu słyszą tylko ze zdarzenia WeaponToggled. Po wczytaniu (renderSync.reset) i po każdym ponownym spawnie postaci (przyjazd metrem, near/far) broń widać wyciągniętą; kamera FPP trzyma stan sprzed wczytania. Zgłoszenie użytkownika 16.12.
- Status: naprawione (17.12, 1764 scalony); wcześniej: w naprawie
- Pakiet właściciela: sim (presentation/render-sync)
- Test przyjęcia: packages/sim/test/render-holster.test.ts
- Poprawka 16.12 (gałąź worktree-agent-a10a231f04dc413cc): RenderSync po spawnie postaci i podpięciu kamery wysyła efekt weapon ze stanem broni (gracz zawsze, inni schowaną); test packages/sim/test/render-holster.test.ts (dowód: pada bez zmiany 3/3, mutacje 3/3). Zapis bez zmian. Zostaje: schowanie przy wczytaniu animowane 0,4 s (rig startuje z bronią w ręce, engine).
- Ciąg dalszy 16.12: efekt weapon z opcjonalnym polem instant (kontrakt core/ports, bez zmiany granic); RenderSync wysyła instant przy spawnie, engine ustawia rig.drawn i draw FPP od razu (test packages/engine/test/weapon-instant.test.ts). Animacja 0,4 s po metrze i wczytaniu usunięta.

### G-1334 Kuc w miejscu z dobytymi pięściami: stopy pod podłogą
- Ważność: S3 · Zasięg: wąski (gracz i NPC z pięściami, kuc w miejscu)
- Opis: Seki kuca w miejscu z dobytymi pięściami (weryfikacja #1769, błąd z #1768). poseFists (layFight przy still = 1, packages/engine/src/renderer/clips/fist-clips.ts) kładzie na wierzch nogi postawy walki i nadpisuje nogi klęku (layCrouch, kneel-legs.ts): biodra schodzą jak w kucu, nogi zostają proste, stopy ok. 0,13 m pod podłogą (sonda weryfikatora: kolano 0,286, kostka −0,13; stanie z pięściami: kostka 0,247). Przyczyna: nogi walki ważone tylko przez still, nie przez kuc; skręt tułowia walki przechyla nogi klęku, które wiszą na ciele.
- Status: naprawione (17.12, 1774 scalony); wcześniej: w naprawie
- Pakiet właściciela: packages/engine
- Test przyjęcia: fist-clips.test.ts „crouched still with the fists up (G-1334)”: po 2 s kucu kostki ≥ −0,01 m, tylne kolano jak w klęku bez pięści, pięści w gardzie; skok bioder ≤ 0,11 m na klatkę

### G-1112 Zaparkowane auto pchnięte tyłem na stromym zboczu dostaje NaN i wpada pod grunt
- Ważność: S3 · Zasięg: auta na kołach na zboczach od ok. 20% (rampy, strome ulice), po potrąceniu
- Opis: Sonda weryfikatora #1373 (fizyka aut z ADR-0097, test na podłodze testowej): sedan zaparkowany (bez kierowcy) na zboczu 20% pchnięty tyłem w dół z 3 m/s po ok. 19 s ma NaN w pozycji, prędkość kątowa rośnie do 1e252, auto spada pod grunt. Na zboczu 25% już od 0,3 m/s. Tak samo na main c181616c, więc nie z PR #1373. Do ustalenia, ile takich zboczy jest w Lublinie (rampy parkingów, Zamkowa) i czy potrącenie przez ruch to wywołuje. Sondy: scratchpad sesji v1373r4-out/.
- Status: naprawione (16.12, 1756 scalony); wcześniej: w naprawie (gałąź worktree-agent-a3fa9025e1a833a94, 14.12: nie odtwarza się na main, test strażnik); wcześniej: zgłoszone
- Pakiet właściciela: sim (world/vehicle: step, suspension)
- g1112 (14.12): nie odtwarza się na main fad7f2ea: sonda zgłoszenia (sedan postawiony poziomo na zboczu, 2 s, pchnięty tyłem w dół, 40 s) 0 NaN i 0 pod gruntem dla 4 modeli, zboczy 15-30% i pchnięć 0,3-8 m/s (80 przebiegów), sonda brzegowa (zbocza 10-50%, pchnięcia do 12 m/s, trzy kursy, oba kierunki) 0 z 480. Na c181616c sedan na 20% przy 3 m/s traci koła po 1,5 s, spada i ma NaN po ok. 19 s, na 25% wpada już przy postawieniu. Bisekcja: pierwszy zielony b9ace2be (G-1158, #1492, kontakt nadwozia z gruntem); dziś trzyma także odbój (bottomOut), każde z osobna. Bez zmiany kodu: test packages/sim/test/vehicle-slope-push.test.ts (6 przebiegów; c181616c i ff53b12c pada 6 z 6, b9ace2be i main 0); pnpm dowod z bazą bez kontaktu nadwozia i bez odboju naraz: pada 4 z 6; mutacje docs/mutacje/g1112.json 3/3 zgodne (bez ręcznego pada, bez jednej z dwóch ochron przechodzi). Do zamknięcia (g-archive) po scaleniu.

### G-1183 Opona z niezerowym kątem poślizgu przy prędkości bliskiej zera rozpędza auto bez gazu
- Ważność: S3 · Zasięg: model opony tyre.ts, każde auto
- Opis: Raport G-1158 runda 6: wheel.alpha zostawał z upadku i auto stojące bez gazu pełzło 0,03 → 0,26 m/s w 8 s, także na płaskim; z alpha 0 stoi. Runda 6 zeruje alpha przy obrocie na koła, ale ten sam stan może powstać inną drogą (model poślizgu przy v≈0 bez relaksacji).
- Status: naprawione (16.12, 1753 scalony); wcześniej: w PR (worktree-agent-af12ea503b0c96244, 81cd9d9e); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto na płaskim z niezerowym alpha i bez gazu stoi
- 14.12 (naprawiacz): przyczyna w tyreForces: koło bez gruntu w zasięgu zachowywało alpha z poślizgu lub upadku; teraz je zeruje. Test packages/sim/test/vehicle-tyre-air.test.ts (auto upuszczone z 0,4 m z alpha 0,3-1,4: przed 0,12-3,7 m bokiem do 6,1 m/s, po < 5 cm). Zostaje osobno: pełzanie w bok na zboczu poprzecznym z kierowcą bez pedałów (alpha 0, przeciek relaksacji v0) i odbicie ok. 1 m/s po poślizgu bokiem do zatrzymania.

### G-1182 Auto nad uskokiem zasypia zawieszone: na brzuchu na krawędzi albo przechylone ok. 40° bokiem
- Ważność: S3 · Zasięg: uskoki ok. 1 m, krawędź 0,3–1,2 m; van przodem przy uskoku 2,25 m
- Opis: Raport G-1158 runda 5 i v1492d: przodem nad uskokiem 1 m (krawędź 1,2 m) auto śpi na brzuchu, koła w powietrzu, przechył ok. 25°; bokiem nad uskokiem 1 m (krawędź 0,3–0,8 m) śpi przechylone ok. 40° i nie liczy się jako przewrócone; van przodem nad uskokiem 2,25 m (krawędź 0,15 m) z pełnym gazem wisi 120 s oparty o ścianę (up 0,89). Stan sprzed rundy 5.
- Status: naprawione (16.12, 1754 scalony); wcześniej: w naprawie (gałąź worktree-agent-a20d8084b7887aaee, 14.12: nie odtwarza się na main, test strażnik); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto nad uskokiem nie zasypia z kołami w powietrzu ani przechylone ponad próg przewrócenia
- g1182 (14.12): nie odtwarza się na main 3a2495b7. Sonda (4 modele, 124 przebiegi): bez kierowcy nad uskokiem 0,75-1,25 m przodem (krawędź 1-1,4 m) i bokiem (0,2-0,8 m), 20 s, śpi przechylone (up < 0,95) albo z kołem w powietrzu: b9ace2be (#1492) 52 z 84 (sedan przodem 1/1,2: up 0,90, koła 0000; bokiem 1/0,5: up 0,77, jak w raporcie rundy 5), main 0, każde śpi na czterech kołach z up 1,00; pełny gaz przodem nad uskokiem 1,25-2,75 m, 120 s, stoi przechylone ponad 30 s: b9ace2be 5 z 40 (118-119 s), main 0. Van 2,25/0,15 z v1492d nie wisiał już na b9ace2be (runda 6). Bisekcja testu strażnika: przed #1542 pada 10 z 10, na 0b354c37 (G-1195) 8, od 3f91295d (G-1198, #1549: gęste punkty podłogi i highCentred) 0. Bez zmiany kodu: test packages/sim/test/vehicle-ledge-sleep.test.ts (10 przebiegów, które padały na b9ace2be); mutacje docs/mutacje/g1182.json: overturned bez highCentred, overturned z samego przechyłu i rzadkie punkty podłogi pada. Do zamknięcia (g-archive) po scaleniu.

### G-1180 Auto jadące pełnym gazem wzdłuż ściany uskoku przewraca się co ok. 50 m
- Ważność: S3 · Zasięg: auto przy ścianie uskoku terenu, kontakt bokiem
- Opis: Weryfikacja #1492 (v1492e, ślad datsuna 45°, spadek 2,46 m, gaz 1): kontakt boku nadwozia ze ścianą uskoku przewraca auto, które po obrocie jedzie dalej i przewraca się ponownie co ok. 50 m.
- Status: naprawione (16.12, 1754 scalony); wcześniej: w naprawie (gałąź worktree-agent-a20d8084b7887aaee, 14.12: nie odtwarza się na main, test strażnik); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto jadące wzdłuż ściany uskoku bokiem do niej nie przewraca się
- g1180 (14.12): nie odtwarza się na main 3a2495b7. Sonda (4 modele, 300 przebiegów, gaz 1): zjazd z uskoku 2,46/3,08 m pod kątem 30/45/75/90° przez 120 s, 3+ przewrotki: b9ace2be (#1492) 12 z 192 (datsun 45° 2,46/0,62: 3, jak w v1492e), main 0; jazda dolnym poziomem przy licu 1-3,7 m (bok 0,05-0,8 m od lica, zbieżność 0-5°, 30 s), choć jedna przewrotka: b9ace2be 25 z 108 (do 23, raz NaN), main 0. Ten sam mechanizm co G-1179: bisekcja testu strażnika: przed #1542 pada 10 z 10, na 0b354c37 (G-1195) 1, od bd4a5157 (ADR-0120 E4, #1668) 0. Bez zmiany kodu: test packages/sim/test/vehicle-ledge-wall.test.ts (10 przebiegów, które padały na b9ace2be); mutacje docs/mutacje/g1180.json: bez kontaktu nadwozia i bez lica jako ściany (FACE.reach 0) pada. Do zamknięcia (g-archive) po scaleniu.

### G-1179 Auto z kierowcą na pełnym gazie przy uskoku 2,5–3,7 m tuneluje pod dolną podłogę, czasem NaN
- Ważność: S2 · Zasięg: uskoki terenu ≥2,5 m, auto gracza z gazem 1 po upadku lub obrocie
- Opis: Weryfikacja #1492 (v1492e, sonda E3, 1152 przypadki, 40 s, gaz 1): środek auta pod dolną podłogą w 92, NaN w 6 (np. hatchback 30°, odchylenie 0,4 rad, spadek 2,46 m, krawędź 0,08 m). Mechanizm wg autora rundy 6: auto po obrocie jedzie dolnym poziomem ok. 120 km/h i pod ok. 7° wchodzi w podnóże ściany uskoku na 0,8 m, dalej niż FACE.reach 0,5 m; koło przy ścianie dostaje poziomą normalną (groundNormal w suspension) i auto osiada 0,5–0,65 m pod podłogą. Stan sprzed rundy 6 (9765328a: NaN 203, c6ce6ec2: pod podłogą 94).
- Status: naprawione (16.12, 1751 scalony); wcześniej: w naprawie (gałąź worktree-agent-af724f583cdaccff5, 14.12: nie odtwarza się na main, test strażnik); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sonda uskoku z gazem 1: 0 przypadków pod dolną podłogą i 0 NaN
- g1179 (14.12): nie odtwarza się na main 288f6831: sonda E3 (4 modele, kąty 90/30/45/75, odchylenie 0 i 0,4, spadek 0,6-3,7 m, krawędź 0,08-1,43 m, 40 s, gaz 1) 0 z 1152 pod podłogą i 0 NaN; na 29940ee0 ta sama sonda dla sedana 24 pod podłogą i 2 NaN ze 144 (linie jak v1492e). Sonda mechanizmu (dolnym poziomem w podnóże lica, 432 przebiegi): 29940ee0 6, main 0. Bisekcja: pierwszy zielony 0b354c37 (G-1195, #1542), reszta po kontaktach nadwozia ADR-0120 i dachu G-1266. Bez zmiany kodu: test packages/sim/test/vehicle-ledge-throttle.test.ts (9 przebiegów, które padały na 29940ee0; przed #1542 pada 9 z 9, na 0b354c37 2 z 9, na main 0, najgłębiej 0,035 m przy progu 0,25 m); mutacje docs/mutacje/g1179.json: bez kontaktu nadwozia i bez dachu jako kontaktu pada. Do zamknięcia (g-archive) po scaleniu.

### G-1277 Start gry bez ponowienia ani ekranu błędu, gdy openMapTiles odrzuci: pusta strona
- Ważność: S3 · Zasięg: przeglądarka, start gry, gdy dowolne żądanie kafli mapy przy rozruchu się nie powiedzie (sieć, serwer, limit czasu)
- Opis: Z v1706 i v1706b (13.12): await najwyższego poziomu w packages/app/src/boot.ts czeka na openMapTiles (packages/sim/src/content/lublin/tiles.ts:68-73, ok. 41 plików, 4,2 MB); pierwsze odrzucenie zatrzymuje rozruch bez ponowienia i bez komunikatu, gracz widzi pustą stronę. Było przed B3c8d; limit czasu żądania z B3c8d (#1706) dokłada ścieżkę przez wolne łącze. W grze (po starcie) są ponowienia z odstępem i ekran z przyciskiem ponowienia.
- Status: naprawione (13.12, #1715 scalony); wcześniej: w PR (fix/g1277-start-ponowienie, bc034a0f); wcześniej: zgłoszone
- Pakiet właściciela: app (packages/app/src/boot.ts)
- Test przyjęcia: rozruch z portem, którego pierwsze żądanie pada raz: gra startuje po ponowieniu; port stale niedostępny: ekran błędu z przyciskiem ponowienia zamiast pustej strony
- Przyczyna: await najwyższego poziomu w packages/app/src/boot.ts brał openMapTiles bez ponowienia, więc pierwsze odrzucenie zatrzymywało moduł wejścia przed załadowaniem gry. Poprawka g1277 (13.12): openAtBoot (boot-start.ts) ponawia po 1 s i 4 s, potem ekran na stronie z przyciskiem ponowienia (boot.failed, boot.retry w katalogach ui, ścieżka @seki/ui/boot-text); testy packages/app/test/boot.test.ts i boot-start.test.ts, mutacje docs/mutacje/g1277.json 8/8.

### G-1276 HeldScenery nie zwalnia gruntu o obrysie poniżej 3 punktów po despawn: chunk trzymany na zawsze, z release strona pada po skoku
- Ważność: S3 · Zasięg: chunki z gruntem o zdegenerowanym obrysie (m.in. stare-miasto-0-1, podzamcze-0-1); przy zwalnianiu kafli skok na nabrzeże kończy się błędem krakowskie-2-1: its tile is not loaded
- Opis: Znalezione pomiarem w przeglądarce przy B3c8d (13.12), istniało przed tym krokiem: grunt z obrysem poniżej 3 punktów zostawał w HeldScenery po despawn, więc jego chunk liczył się jako trzymany. Naprawione w PR B3c8d (commit 12077e94).
- Status: naprawione (13.12, #1706 scalony); wcześniej: w PR (feat/mapa-kafle-b3c8d)
- Pakiet właściciela: engine
- Test przyjęcia: lane-wiring.test.ts: despawn chunku z gruntem o obrysie poniżej 3 punktów zwalnia go z HeldScenery

### G-1271 Auto dostawcze na dachu w poprzek wału 0,4×1 m obracane dwa razy
- Ważność: S4 · Zasięg: auto dostawcze na dachu w poprzek wału 0,4 m wysokości i 1 m szerokości, także na main
- Opis: Z #1703 (G-1269, autor i v1703, 13.12): delivery 6/7 przebiegów sondy dachu z dwoma obrotami, tak samo na main (wszystkie modele na main 12/28, po G-1269 6/28). Postawione okrakiem nad wałem siada podłogą na wał po ugięciu sprężyn, przód wisi w powietrzu; mechanizm inny niż G-1269 (rów). Uwaga v1703: car:probe all nie ma rodziny auta na dachu (obrót na koła), więc nie łapie regresji w righting*.
- Status: naprawione (13.12, #1707 scalony); wcześniej: w PR (fix/g1271-dach-na-wale); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: sonda dachu w poprzek wału 0,4×1 m, 4 modele × 7 położeń × 2 kierunki: najwyżej jeden obrót w każdym przebiegu
- Przyczyna i poprawka (dcbc5f3d): przy każdym miejscu, gdzie stoi cała podłoga, obrót przemiatał nadwozie przez wał (sweeps), więc szukanie kończyło się bez obrotu czystego; atCap na limicie odczytów brał miejsce z samych rzędów podłogi (wał między rzędami), a koniec szukania (wał 0,8x2) najbliższe miejsce. Sprężyny opuszczały auto podłogą na wał i było obracane drugi raz. Teraz atCap (także na końcu szukania) bierze najpierw miejsce z całą podłogą (floorUnder), potem rzędy, potem najbliższe; obrót przejeżdża nad wałem przez liftOut. Przebiegi z więcej niż jednym obrotem (4 modele x 7 x 2 kierunki w poprzek): wał 0,4x1 13/56 -> 0, 0,3x1 6 -> 0, 0,5x1 18 -> 0, 0,4x0,6 28 -> 0, 0,8x2 21 -> 0; pozostałe grunty sondy v1703 identyczne co do wiersza. Test vehicle-righting-ditch (wał 0,4x1 i 0,8x2, oba kierunki). Nowa rodzina car:probe roof (420 przebiegów): na main 46 z więcej niż jednym obrotem, po 0. Złoty hash bez zmian.
- CI #1707: test ponad 50% limitu; zawężony (3061255a) do krawędzi, które padały przed poprawkami: wał -0,6/-0,3 kierunek -1 oba wały, rów G-1269 -0,3/0,3/0,6 oba rowy; pełna siatka w car:probe roof. Poboczne z v1707: G-1272..G-1275.

### G-1268 Auto zrzucone przodem na płaski grunt przesuwa się 4-20 m
- Ważność: S4 · Zasięg: auto zrzucone przodem z 1,5-2,5 m na płaski grunt
- Opis: Znalezisko poboczne rundy 3 E1 ADR-0120 (12.12): auto kończy 4-20 m za punktem startu na płaskim gruncie, także na gałęzi przed rundą 3 (defefdd0). Na main nie sprawdzone. Do zbadania: odbicie po zderzeniu przodem i tarcie po lądowaniu.
- Status: naprawione (13.12, #1714 scalony); wcześniej: w PR (gałąź fix/g1268-zrzut-przodem); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: zrzut przodem z 1,5-2,5 m na płaski grunt: przesunięcie najwyżej ok. 1 m (próg do ustalenia przy naprawie)
- Przyczyna (13.12): tyreForces liczyła obrót koła jednym krokiem na zboczu krzywej przy starym poślizgu (za szczytem 0,1 BCD), a siłę na nadwozie czytała z krzywej przy nowym poślizgu. Tył siadający na kołach przy 3x obciążeniu dostawał 45-59 N·s na podkrok, których obrót wolnego koła nie oddał: auto z kierowcą toczyło się wstecz 1,1-2,4 m/s, 4-19 m. Poprawka (decyzja 13.12, wariant a): wheel-spin.ts rozwiązuje obrót koła wstecz do pierwiastka z siłą przy nowym poślizgu, siła na nadwozie to ta, na którą odpowiedział obrót; przy pełzaniu kontrola trakcji czyta poślizg po kroku (G-1201). Po: bez kierowcy 0,32-0,43 m (było 0,43-1,13), z kierowcą 0,35-0,70 m/s po 2 s, 2,2-4,0 m po 10 s (reszta to toczenie: G-1281). Koszt przyjęty decyzją 13.12: sonda ditch 17 -> 22 przewrotek (przez maskę 1 -> 10; koła w powietrzu G-1279), field najgłębiej 2,54 -> 3,08 cm (kroki > 2 cm 5 -> 5 po zmianie miary od kroku 1).

### G-1265 Auto w przejściu węższym od siebie o kilka mm między ścianami ponad 0,5 m wjeżdża na nie albo wisi nosem w górę
- Ważność: S3 · Zasięg: sedan i hatchback, dwie ściany z heightAt 0,6-1,2 m, przejście węższe od auta o 2-20 mm, wjazd prosto
- Opis: Z v1665 (weryfikacja G-1256, ADR-0120 E2): para przeciwna wychodzi wzdłuż twarzy bryły (alongFace, body-ground.ts:325-332) na głębokość do wierzchu gruntu bez progu WALL 0,5 m, którego wayOut pilnuje dla pojedynczego punktu (body-ground.ts:121). Przy wysokiej ścianie oś rozdzielająca z najmniejszym nachodzeniem biegnie wzdłuż auta (cofnięcie), nie w górę. Sonda: gaz 0,5 bez rozbiegu, d 0,002: sedan i hatchback H 1,2 wiszą nosem w górę (up 0,77-0,80), hatchback H 0,6 na ścianach; gaz 1 z rozbiegiem 14 m: sedan H 1,2 d 0,005 na ścianach (y 1,795). Na main przed E2 ten układ rzucał autem (skok do 1,6 m, na dachu). Zgodne z literą D3: luka w ADR-ze, kandydat do E4 albo poprawki D3 (oś wzdłuż auta albo próg WALL).
- Status: naprawione (13.12, #1711 scalony); wcześniej: w PR (fix/g1265-waskie-przejscie); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sonda szczeliny z v1665: dwie ściany H 0,6 i 1,2 m, d 0,002-0,02, gaz 0,5 i 1: żadne auto na ścianie ani z up < 0,99 po zatrzymaniu
- Przyczyna i poprawka (607f6378): para przeciwna (opposed, ADR-0120 D3) wychodziła zawsze w górę bryły (alongFace) na głębokość do wierzchu gruntu, bez porównania z innymi osiami, więc przednie narożniki auta w przejściu węższym od niego szły 0,3-0,9 m w górę. Teraz alongFace wybiera oś z najmniejszym nachodzeniem: w górę bryły albo wzdłuż auta (outAlong, do FACE.reach); końce ścian zatrzymują auto jak lico. Sonda szczeliny (sedan, hatchback; ściany 0,6 i 1,2 m; d 2-20 mm; gaz 0,5 i 1 z rozbiegiem 14 m; prosto i skos 5 st., 64 przebiegi): na ścianie albo up < 0,99 na końcu 11 -> 0. Sonda brzegowa (6 modeli, ściany 0,4-2 m, d 2-50 mm, przód i tył, przesunięcie 3 mm, skos; 864): 52 -> 3 (wszystkie przy ścianie 0,4 m, tak samo na main), żadnego nowego. Test vehicle-narrow-gap (32 przebiegi prosto). car:probe all: 0 zmian co do bitu (rodziny nie mają pary przeciwnej z bliższą osią wzdłuż auta). Złoty hash bez zmian. Odstępstwo od litery D3 (oś wzdłuż auta) do wpisania w ADR-0120 przez architekta.

### G-1235 Auto z lekko niesymetrycznym startem przewraca się na bok w symetrycznej niecce 0,6 m przy 20-25 m/s
- Ważność: S3 · Zasięg: sedan, taxi, van, delivery, datsun w niecce 0,6 x 6-8 m; sonda 1440 z 9 ziarnami: 8 przebiegów na main, 25 po G-1230
- Opis: Po G-1230 (#1605) część przewrotek przez maskę (120 -> 10 przy 9 ziarnach) zamienia się w przechył na bok; sedan 0,6x6@20 przewraca się w 5 z 9 ziaren (na main 2), van i delivery 0,6x7@25 nowe. Lustrzane starty w niecce rozjeżdżają się o więcej niż 0,4: 1 -> 4 pary. Weryfikator v1605.
- Status: naprawione (13.12, #1668 scalony); wcześniej: w PR (12.12: E4 na E2, gałąź fix/g1235-miekki-kontakt-r2; test przyjęcia przechodzi); wcześniej: w naprawie (12.12: E4 wstrzymane do E2 ADR-0120, blokada G-1256 i próg podłogi E1; kopia fix/g1235-miekki-kontakt aa9d1840); wcześniej: w naprawie (12.12: E4 ADR-0120 przed E1, gałąź fix/g1235-miekki-kontakt); wcześniej: przyczyna ustalona (samotny narożnik w kontakcie nadwozia, g1235 12.12), czeka na decyzję o kontakcie nadwozia; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sonda 1440 z 9 ziarnami: przewrotki na bok w rodzinie niecki nie więcej niż na main przed G-1230 (8)
- Po G-1232 (docisk na środku osi, gałąź fix/g1232-przechyl-symetria): sonda 1440 x 9 ziaren, przewrotki na bok niecka 28 -> 26, rów 142 -> 134, pary lustrzane z różnicą przechyłu > 0,4: 41 -> 0. Resztkowa asymetria lustra w niecce 0,6x7@20 bez skrętu: sedan, hatchback, taxi do 1,6e-3 po 2 s (na płaskim i terenie symetrycznym w x 1e-15), źródło w kontakcie nadwozia albo trzymaniu punktu styku.
- g1235 (12.12, pomiar na main c181d77d, po G-1232): test przyjęcia nadal pada, sonda 1440 x 9 ziaren: przewrotki na bok niecka 26 (próg 8), rów 134, przez maskę rów 16. Wszystkie przewrotki na bok w niecce i rowie są z ziaren z lekko niesymetrycznym startem (0,007-0,021 m, 0,011-0,02 rad, bez skrętu), ziarno prosto ani razu: wszystkie to glitch, żadna nie jest fizycznie uzasadniona. Próg 8 (main przed G-1230) też liczył tylko takie przewrotki; proponowany test: niecka 0 na bok i 0 przez maskę, rów nie więcej niż main (134 na bok, 16 przez maskę). Przyczyna (sonda śladu, 26 z 26 przypadków niecki): kontakt nadwozia z ziemią (groundContacts, body-ground.ts). Auto po wyskoku uderza narożnikiem zderzaka albo progu w przeciwległy brzeg; narożnik z wyprzedzeniem 1-4 cm dotyka sam, jego lustro jest ok. 1 cm nad gruntem (ponad SLOP 5 mm), więc impuls jednego punktu bez odbicia zatrzymuje narożnik i daje skok prędkości przechyłu 1,0-1,9 rad/s w jednym podkroku (suma z kontaktów samotnych 1,0-3,1 rad/s na przebieg, z ogranicznika zawieszenia 0,01). Próby bez commitu: SLOP 0,02 m: niecka 10, rów przez maskę 16 -> 30; SLOP 0,05 m: niecka 0, przez maskę 40; kontakt spekulacyjny lustra (margines prędkość x 1/240 albo 1/60 s): niecka 18, rów na bok 132 albo 110. Poprawka dotyczy kontaktu nadwozia, więc bez kodu, czeka na decyzję (razem z G-1209 r2, highCentred). Resztkowa asymetria lustra (do 1,6e-3) ma inne źródło: kolejność kół w bottomOut (suspension.ts); jej usunięcie nie zmienia liczby przewrotek (26 -> 26).
- v1641: wzrost przewrotek przez maskę po G-1232 (11 -> 16) to jedna grupa, rów 0,6x8@25 sedan, ziarna 1, 2, 5, 6; start prosto przewracał się przez maskę już na main, lekko odchylone starty ratowała dotąd asymetria docisku. Przewrotki razem 181 -> 176.
- Po G-1255 (fix/odboj-osi-naraz): resztkowa asymetria lustra usunięta (poniżej 1e-9), przewrotki na bok bez zmian (niecka 26, rów 134), więc przyczyną zostaje samotny narożnik w kontakcie nadwozia.
- Decyzja użytkownika 12.12 (docs/decyzje.md): poprawka przez miękki kontakt nadwozia (Box2D v3 soft step), sprawdzony sondą obok kontaktu spekulacyjnego, w ADR-ze kontaktu nadwozia razem z G-1254. Nowy test przyjęcia: sonda 1440 x 9 ziaren, niecka 0 przewrotek na bok i 0 przez maskę, rów nie więcej niż na main 215316bb (134 na bok, 16 przez maskę).
- g1235 r2 (12.12, E4 na E2 6bb0466a): car:probe dip na bok 26 -> 0, przez maskę 0 -> 0; ditch 134 -> 20 i 16 -> 1; mirror, save, ledge bez zmian wyniku, field leżące 0 -> 0, obroty 93 -> 88, podłoga w bloku 0,261 -> 0,295 m. Odstępstwo REST 0,05 m/s opisane w ADR-0120 „Wykonanie E4”. Z E1: test podłogi G-1254 2,2-2,8 cm (próg 2 cm), propozycja progu 3 cm; G-1209 r2 3-4 obroty z E4 i bez niego. Raport: scratchpad g1235-r2-raport.md.
- g1235 r3 (12.12, po v1668): lico stopnia terenu (normalna bardziej płaska niż 60°) sztywne, bo czołowo koła pchały auto w lico, a dach wchodził w nie 0,12-0,60 m; sonda v1668 nadmiar ponad main 0,561 -> 0 m. Punkt pary odchodzący bez zmiękczenia. car:probe wobec main 3b08a3e0: dip 26 -> 0, ditch 134 -> 16 i 16 -> 1. Test podłogi G-1254 na E1 bez zmian (2,2-2,8 cm). Raport: scratchpad g1235-r3-raport.md.

### G-1222 Poza sklepieniami wąski próg nie trzyma potrąconego ciała, bo foothold rzutu nie bierze sąsiednich brył
- Ważność: S4 · Zasięg: wąskie progi i paski brył na ulicy, poza sklepieniami (niezmierzone)
- Opis: Z G-1213 runda 2 (#1580): w sklepieniu foothold strikeWorld.floor bierze bryły w promieniu 1 m (BESIDE), poza sklepieniami dalej tylko bryły nad punktem, więc ciało na progu 0,25 m spada na teren tuż pod nim; ruch pieszych uznaje taki próg.
- Status: naprawione (13.12, #1638 scalony); wcześniej: w PR (fix/g1222-prog-poza-sklepieniem, 8b3ec527); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut na próg 0,25 m z podestem obok poza sklepieniem: spoczynek na progu albo podeście, nie na terenie pod nimi
- Odtwarza się na main 6b4e0174 (po G-1215, G-1216 i G-1219): próg 0,25 m między podestami 0,6 m nad ziemią, poza sklepieniem; strikeWorld.floor nad progiem daje ziemię (warunek stopy widzi poza sklepieniami tylko bryły nad punktem), ciało w ślizgu wpada w próg na ziemię i dostaje cios z wypchnięcia (1,4-9,7 m/s): 110/900 rzutów układu syntetycznego. Naprawione w 8b3ec527: warunki stopy i leżącego pytają o bryły w promieniu BESIDE 1 m także poza sklepieniami (najpierw bryły nad punktem, potem leniwie promień; wzorzec FindFloor i perch z Unreal CharacterMovementComponent, faza szeroka Ericson RTCD 7.1); 110 -> 0. Sondy Alchemii r1 i r2, rampy P-1, W-3, Zamku i Shinsekai A: 0 zmian; rzuty celowane przy 8 wąskich wierzchach: zmiany tylko przy krawężniku Zamku (48/1080, suma ciosów 1255,6 -> 1247,1, ryzyko od -1,47 do +1,56 pp). Złoty hash bez zmian.

### G-1221 Przykrycie rampy P-1 schodzi stopniami 0,3 m co 2 m, ciało lecące wzdłuż stropu dostaje czołowe ciosy
- Ważność: S4 · Zasięg: rzuty ok. 90-100 km/h na wylocie rampy P-1 w Alchemii
- Opis: Z v1580: spód przykrycia rampy P-1 to segmenty schodzące po 0,3 m co 2 m, więc lot wzdłuż pochyłego stropu uderza czołowo w kolejne progi (do 17,9 m/s) zamiast muśnięcia. Zgodne z bryłami, ale groźniejsze niż pochyły strop.
- Status: naprawione (13.12, #1634 scalony); wcześniej: w PR #1634; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut 90 km/h wzdłuż rampy P-1: brak czołowego uderzenia w próg przykrycia ponad 5 m/s
- Przyczyna: stopnie przykrycia co 2 m po 0,33 m, wall() liczył czoło stopnia jak ścianę (do 26,3 m/s). Poprawka (#1634): stopnie co 0,5 m (0,08 m) i krawędź wewnętrzna stropu w torze (DUCK 0,1 m, normalna spadku stopni); granicę DUCK pilnuje test w strike-solid-top (lico od strony nieba i stopień 0,2 m zostają ścianą). Sonda wylotu 3900 rzutów: czoło > 5 m/s 370 -> 0, ryzyko w górę 0, w dół 362.
- k1634 kurator: NIE PRZYJĘTE za szwy ścian rampy. Geometria zgodna (prześwit 2,2 m pod każdym stopniem, belka i słup spójne, przykrycie gruntem lepsze), orto:diff 0, scan:diff 4809 -> 4809, rooms:write bez zmian. Ściany rampy dzielone co 0,5 m razem ze stopniami: zrzut wylotu pokazuje 26 zamiast 6 jasnych przerywanych szwów pionowych na każdej ścianie (styki współpłaszczyznowych brył). Do poprawy: ściany rampy w modułach 2 m jak na main (wierzch z najwyższego stopnia modułu) albo inny podział bez nowych styków na licu; zrzut przed i po.
- k1634 poprawka (7726407e): ściany rampy pod przykryciem z powrotem w modułach 2 m jak na main (wierzch z najwyższego stopnia modułu), płyty stopni nadal co 0,5 m; zrzut wylotu (414; 8) przed i po: tyle samo szwów na ścianach co na main; test alchemia-parking pada na 6a5984ba, przechodzi po; scan:diff 4809 -> 4809.

### G-1211 Po zapisie i wczytaniu w trakcie wezwania policji radiowozy po 120 krokach stoją gdzie indziej niż w grze ciągłej
- Ważność: S3 · Zasięg: zapis i wczytanie w trakcie wezwania policji daleko od gracza
- Opis: Z weryfikacji #1564 (v1564, sonda w scratchpadzie v1564/): 3 gry z wezwaniem policji daleko od gracza, zapis i wczytanie w trakcie wezwania, po 120 krokach pozycje radiowozów różne od gry bez zapisu (ziarna 3 i 404). Tak samo na main 7ebe7bd8, więc sprzed B3c5c4. Nie wiadomo, czy to zamierzone (np. radiowóz poza zasięgiem odtwarzany z planu); determinizm zapisu wymaga równości.
- Status: naprawione (13.12, #1709 scalony); wcześniej: w PR (feat/adr0116-5b-zapis-zaloga, ADR-0116 etap 5b, v59); wcześniej: odłożone do etapu 5b ADR-0116 (zapis session.police i załogi, wersja zapisu v59, migracja; g1211 10.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: wezwanie policji daleko od gracza, zapis i wczytanie w kroku wezwania: hash jednostek i pozycje radiowozów po 120 i 600 krokach równe grze ciągłej, ziarna 3, 404 i trzecie
- Przyczyna (g1211, 10.12): pozycje radiowozów różnią się przez ruch uliczny poza zapisem (ADR-0050; tak samo bez wezwania, ziarna 3 i 404; stateHash równy), a jednostka w akcji ginie po wczytaniu, bo session.police nie jest zapisywane (ADR-0116, odstępstwo etapu 5a odłożone do 5b). Wstrzyknięcie session.police po wczytaniu daje 0 różnic jednostek w 600 krokach (ziarna 3, 17, 404). Część o ruchu ulicznym zamierzona; test przyjęcia zawężony do session.police i encji police po 120 i 600 krokach, bez radiowozów z rozkładu. Poboczne: zapis po teleportPlayer przed pierwszym krokiem (ziarno 17) daje inny stateHash przez 210 kroków, niezbadane.
- p5b (13.12): session.police w zapisie v59 (etap, droga z A*, postęp, liczniki, bryła radiowozu, klucze załogi), migracja 58->59 z pustą listą. Test przyjęcia sim/test/police-save: wezwanie daleko (bez ciała) i 20 m od gracza (z ciałem i załogą), zapis po 1 s respond i w engage: police i stany załogi po 120 i 600 krokach równe grze ciągłej, ziarna 3, 404, 17 (ruch wyłączony, ADR-0050); pnpm dowod: pada na origin/main 5e45a57b, przechodzi na gałęzi. Złoty hash determinism zmienia się tylko przez numer wersji (8bf0ead5 -> 1d4e735c; z wersją 58 na gałęzi 8bf0ead5), czeka na decyzję użytkownika.
- p5b (13.12): złoty hash determinism zmieniony na 1d4e735c decyzją użytkownika 13.12 (sama wersja v59; po scaleniu main z wersją 58 nadal 8bf0ead5).

### G-1270 Hatchback na dwóch kołach po przekątnej na polu bloczków ma punkt podłogi 14 cm w bloczku
- Ważność: S4 · Zasięg: auto po pełzaniu (G-1267) na polu bloczków 0,35 m co 1,5 m, punkt wewnętrzny podłogi
- Opis: Znalezisko G-1267 (13.12): po pełzaniu hatchback stoi na dwóch kołach po przekątnej, a wewnętrzny punkt podłogi siedzi 14 cm w bloczku; reguła INSIDE w groundContacts (body-ground.ts) ten punkt pomija. Szczegóły: scratchpad g1267-raport.md (poza repo).
- Status: odrzucone (13.12, #1705): artefakt miary. floorUnder mierzy w pionie; narożnik oparty o lico bloczka jest 0,3-0,5 cm za licem, punkt wewnętrzny nie wystąpił, droga wyjścia do 2,4 cm (próg G-1254 3 cm); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/body-ground.ts)
- Test przyjęcia: sonda pól G-1267: żaden punkt podłogi, także wewnętrzny, nie głębiej niż 3 cm w bloczku (mediana), skok 5 cm
- Po G-1267 r2 (13.12): na zboczu w poprzek sedan i van bez podłogi głębiej niż 1 cm (8-14 cm z v1699 znikło). Zostaje hatchback na zboczu 30% przodem pod górę pod hamulcem: punkt podłogi 17,2 cm w bloczku. Na polach najgłębiej 14 cm (1,2 m) i 8,4 cm (1,5 m) w pojedynczych krokach; mediana <= 1,8 cm.
- Pomiar 13.12 (naprawiacz G-1270, main 4e51b460): nie odtwarza się jako wejście podłogi w bloczek. Wszystkie kroki z floorUnder > 3 cm (pola 0,3/1,2, 0,35/1,2 i 0,35/1,5 m, 6 modeli, 3 przesunięcia, 30 s; zbocze 15/30% przodem w górę i w dół, hamulec i gaz) to narożniki rzędu przodu albo tyłu (żaden punkt wewnętrzny, reguła INSIDE pominęła 0 kroków) oparte o pionowe lico bloczka: 14,0 cm (hatchback 1,2 m), 8,4 cm (datsun 1,5 m), 17,2 cm (hatchback na zboczu 30%, tył oparty o bloczki za nim) to wysokość lica nad punktem, a punkt jest 0,3-0,5 cm za licem (najkrótsza droga wyjścia jak w wayOut, ta, którą kontakt wypycha). Najkrótsza droga wyjścia we wszystkich przebiegach najwyżej 2,4 cm (próg G-1254 3 cm). Przyczyna liczby: floorUnder mierzy w pionie, więc dotyk bokiem lica liczy jak podłogę w bloku; ta sama miara w car:probe field (kroki z podłogą > 2 cm). Do decyzji: zamknąć jako artefakt miary albo zmienić miarę testów i sondy (tools, QA) na najkrótszą drogę wyjścia; floorUnder w righting.ts zostaje (pytanie o miejsce postawienia).

### G-1269 Auto na dachu w poprzek rowu 0,4×1 m obracane 2-3 razy
- Ważność: S4 · Zasięg: auto na dachu w poprzek rowu 0,4 m szerokości i 1 m głębokości, także na main
- Opis: Z weryfikacji v1681b (E1 ADR-0120, 12.12): sonda auta na dachu, 4 modele × 7 położeń krawędzi × 2 kierunki: w poprzek rowu 0,4×1 m więcej niż jeden obrót w 13/28 przebiegów na main i 10/28 po E1 (39 obrotów zamiast 54). Szczegóły: v1681b-raport.md (scratchpad, poza repo).
- Status: naprawione (13.12, #1703 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: sonda dachu v1681b w poprzek rowu 0,4×1 m: najwyżej jeden obrót w każdym przebiegu
- Przyczyna (13.12): standsAt (righting.ts) przyjmował miejsce z przednimi kołami 5-11 cm za dalszą krawędzią rowu; normalna koła z różnicy centralnej ±0,25 m (groundNormal, jak G-1225) czytała tam zbocze 39°, sprężyny cofały auto (0,2 m/s w 2 krokach, ponad trzymanie po postawieniu), koła wpadały do rowu, podłoga siadała na bliższej krawędzi i auto było obracane znowu. Poprawka: miejsce odpada, gdy normalna któregoś koła odchyla się od nachylenia pod środkiem bardziej niż stopień DRIVE_OVER na rozpiętości odczytu (27°, readsLevel). Sonda v1681b w poprzek rowu 0,4x1 m: >1 obrót 10/28 -> 0/28; rowy 0,35-0,6 m x 0,6-1,5 m 2-15/28 -> 0/28; test vehicle-righting-ditch. Gałąź fix/g1269-dach-w-rowie.

### G-1267 Auto z kierowcą na polu gęstych bloczków bez wolnego miejsca nie wyjeżdża
- Ważność: S3 · Zasięg: auta prowadzone na polu bloczków bez miejsca z kołami na gruncie i wolną podłogą (siatka 1,2 m, bloczki 0,3×0,4 m; pole 1,5 m, bloczki 0,35 m)
- Opis: Wydzielone z E1 ADR-0120 decyzją użytkownika 12.12 (v1681, warunek 3). Po E1 (G-1254, G-1263) podłoga nie wchodzi w bloczki, a obrót nie stawia auta drugi raz w tym samym miejscu, więc auto z kierowcą na polu bez wolnego miejsca stoi: 18/18 utknięte (<2 m). Na main 12-13/18, a te, które ruszają, ruszają tylko przez podłogę w bloczkach albo obroty w miejscu. Warianty rundy 3 (koła podnoszą auto, średnia z kół, zasięg 10-20 m po STAYS) nie pomagają albo przywracają G-1263. Kierunek: ratunek dla auta z kierowcą, np. obrót z podniesionym torem albo wyjazd po wierzchach bloczków. Raport: g1254-e1-r3-raport.md.
- Status: naprawione (13.12, #1699 scalony); wcześniej: w PR (fix/g1267-ratunek-pole, 13.12): auto z kierowcą po poddaniu się pełznie na pedale, podłoga bez tarcia poniżej 0,7 m/s (crawls); sonda: utknięte 18/18 -> 4/18 (pole 1,2 m) i 11/18 (1,5 m, 0,35), 0 obrotów w miejscu; wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: sonda pól z rundy 3 E1 (g1263r3): pole 1,2 m i 1,5 m, 18 przebiegów: utknięte <2 m najwyżej jak na main, 0 obrotów w miejscu
- Poprawka 13.12: righting.ts crawls i CRAWL, step.ts slides, body-ground.ts bez tarcia przy slides; test vehicle-stuck-field.test.ts; mutacje docs/mutacje/g1267.json 7/7. car:probe field: kroki z podłogą > 2 cm 1 -> 4 (najgłębiej 2,44 -> 2,54 cm, auta teraz jadą po bloczkach). Auta z kołami w powietrzu (bloczki 0,35 m) stoją dalej: nic ich nie pcha.
- Runda 2 (13.12, po v1699): tarcie podłogi zdjęte tylko w kierunku napędu kół (body-ground.ts freed, step.ts crawlsAlong), w poprzek i pod prąd zostaje; bez pełzania przy ręcznym; pełzanie liczone w każdym podkroku po sprężynach (obciążeń kół nie ma w zapisie). Zbocze 15/30% w poprzek: 0,8-2,2 m -> 0,02-0,14 m jak main. Sonda pól (utknięte, main w nawiasie): f03x12 6 (12), f035x15 13 (13), f03x15 4 (9), 0 obrotów w miejscu, mediana podłogi <= 1,8 cm, skok <= 4,4 cm. Mutacje 11/11. car:probe field: wypchnięcia > 5 cm 16 -> 17, kroki z podłogą > 2 cm 1 -> 6 (najgłębiej 2,54 cm; decyzja: próg 3 cm). Test vehicle-stuck-field.test.ts podzielony po modelu, każdy przypadek <= 1,1 s lokalnie (limit CI 20 s).

### G-1263 Obrót na koła stawia auto drugi raz w tym samym miejscu
- Ważność: S3 · Zasięg: auta na polu bloczków (G-1209 r2)
- Opis: Po E1 ADR-0120 (gałąź fix/g1254-highestin) podłoga nie wchodzi w bloczki. Auto, które startuje podłogą na bloczkach i nie ma miejsca na polu, obraca się co 4,4 s w tym samym miejscu: sedan, hatchback i van mają 4 obroty zamiast najwyżej 2 (test G-1209 r2). Na main test przechodzi tylko dlatego, że podłoga wchodzi w bloczki o 0,07-0,16 m. Obrót powinien wybrać miejsce, w którym auto nie wróci od razu do tej samej sytuacji. Decyzja użytkownika 12.12. Raport: g1254-raport.md.
- Status: naprawione (12.12, 1681 scalony); wcześniej: w PR (gałąź fix/g1254-highestin, c2f8ea83, razem z E1 ADR-0120); wcześniej: zgłoszone
- Pakiet właściciela: sim (packages/sim/src/world/vehicle/righting.ts)
- Test przyjęcia: packages/sim/test (G-1209 r2) na gałęzi fix/g1254-highestin
- Przyczyna i poprawka (c2f8ea83): auto już na kołach (zawieszone na podłodze) bez miejsca, gdzie stoi cała podłoga, dostawało obrót na miejsce z luźnej miary rzędów (rowsUnder), czyli tam, gdzie już stało. Teraz auto na kołach (up >= UPRIGHT) jest obracane tylko na miejsce, gdzie stoi cała podłoga (floorUnder); bez takiego miejsca turnFor zwraca STAYS i auto od razu się poddaje (nieprowadzone zasypia, prowadzone szuka znowu po odczekaniu). G-1209 r2: 4/4/3 -> 0 obrotów; auto zrzucone na dach na pole: 3-4 -> 1; zamknięte murkiem i płotem na grzbiecie: 1-2 -> 0. Testy: vehicle-high-centred (pole: na dachu, nieprowadzone), vehicle-righting-solids (hemmed). Złoty hash bez zmian.
- Runda 3 (v1681, 12.12): miejsce obrotu z gruntem pod najniższym kołem (`standsAt`), pole 1,2 m: obroty w miejscu 46 -> 0, test `vehicle-high-centred` (1,2 m). Auto z kierowcą na polu bez wolnego miejsca stoi 18/18 (main 9-13/18 utknięte <2 m, ruch przez podłogę w bloczkach i obroty w miejscu); decyzja o wyjściu z utknięcia u orkiestratora.
- Decyzja użytkownika 12.12: wyjście z utknięcia na polu bez wolnego miejsca wydzielone do G-1267; E1 idzie z poprawką rundy 3.
- Z v1699 (G-1267, 13.12, do oceny): trzeci obrót na koła (n=3) auta z kierowcą stawia je na tarasie 2 m nad ścianą i przenosi o 2,5-3 m. Nie wiadomo, czy to dozwolone miejsce postawienia (zasięg szukania), czy błąd wyboru pozy; wpis zamknięty, więc ewentualnie nowy glitch.

### G-1254 Podłoga auta nie widzi bloczka między rzędami swoich punktów: wchodzi w niego na 0,05-0,3 m i wraca skokiem pozycji w jednym podkroku
- Ważność: S4 · Zasięg: auto jadące kołami po bloczkach, słupkach albo progach węższych niż rozstaw rzędów punktów podłogi (2,25 m); pole bloczków G-1209 r2
- Opis: Z G-1225 runda 2: meeting w body-ground czyta punkty boku podłogi tylko przy gruncie blisko końców odcinka, a wnętrza podłogi wcale. Bloczek 0,3 m między rzędami wchodzi w podłogę na 0,12-0,32 m, a groundContacts wypycha nadwozie o 0,07-0,3 m w jednym podkroku (koła w powietrzu). Na polu bloczków (9 przesunięć, 18 s, gaz 0,3) skoki pozycji > 5 cm: main 28, z G-1225 40. Czytanie boków zawsze daje 9, ale wnętrze dalej 0,05-0,10 m i wynik G-1202 oraz G-1209 r2 przestawia się losowo. Decyzja użytkownika 12.12: naprawa przed G-1225, z ADR-em kontaktu nadwozia (port CarGround, np. maksimum pola na odcinku; Ericson rozdz. 4, maximum mipmaps Tevs i in. 2008), wspólnym z miękkim kontaktem G-1235.
- Status: naprawione (12.12, 1681 scalony); wcześniej: w PR (12.12: gałąź fix/g1254-highestin, E1 po E2 i E4 z rundą 2 rowu, 3fff3c7f; G-1263 w tej samej gałęzi); wcześniej: w naprawie (12.12: E1 scalone z main po E2 i E4 na fix/g1254-highestin, testy przyjęcia i G-1209 r2 zielone; car:probe ditch 16 -> 88 na bok i 1 -> 16 przez maskę wobec main, do decyzji); wcześniej: w naprawie (gałąź fix/g1254-highestin); wcześniej: zgłoszone (12.12, naprawiacz G-1225); blokuje G-1225
- Pakiet właściciela: sim
- Test przyjęcia: auto przejeżdżające kołami po parze bloczków 0,3 m przy gazie 0,3 i 0,6: podłoga (floorUnder) nie głębiej niż 0,03 m w bloczku (mediana; przy miękkim kontakcie E4, decyzja 12.12, wcześniej 0,02 m), bez skoku pozycji ponad 5 cm, trzy ziarna; z poprawką G-1225 test G-1209 r2 zielony
- 12.12: gałąź fix/g1254-highestin wypchnięta jako kopia (bez PR), czeka na E4 (G-1235) i G-1263. Znaleziska: właściwość „heightAt nie maleje z from” nie ma testu (agent E3 ADR-0121); przy P-1 driveHeightAt maleje, gdy rośnie from, test ma jawny wyjątek (agent E1). Raport: scratchpad g1254-raport.md.
- E1 po E2 i E4 (12.12, gałąź fix/g1254-highestin): podłoga przy najeździe 2,1-2,9 cm (mediana, próg 3 cm, decyzja 12.12), skok do 3,7 cm; odczyt z main 4,5-7,7 cm. Hatchback z szerszym bloczkiem: 0 obrotów (decyzja 12.12). car:probe wobec bd4a5157: field obroty 84 -> 0, podłoga w bloku 0,293 -> 0,026 m; dip, hump, ledge, save bez zmian wyniku; ditch 16 -> 88 na bok, 1 -> 16 przez maskę (punkty wnętrza podłogi; bez nich 16/1, ale wraca ślepota G-1254). Koszt bench:ab origin/main HEAD (8 par): jezdnia −27,7%, stok 10% −37,6%, krawężniki −20,3%, pole bloczków +82,8% (limit 2×).
- Runda 2 (3fff3c7f): punkty wnętrza rzędów pośrednich wchodzą do kontaktów tylko ponad niższym końcem rzędu o INSIDE 0,05 m. car:probe wobec bd4a5157: ditch 16/1 -> 16/1 (te same przebiegi co main), dip, hump, ledge, save bez zmian wyniku, mirror pary > 1e-9: 0, field obroty 84 -> 0, podłoga w bloku 0,293 -> 0,024 m. bench:ab bd4a5157 HEAD: jezdnia −24,7%, stok −43,5%, krawężniki −25,5%, pole bloczków +68,8%. Test vehicle-floor-inside. Sonda miasta (150 aut × 30 s losowej jazdy): obroty 11 i STAYS 0 z G-1263 i bez niego, wynik identyczny.
- Runda 3 (v1681): strażnik przodu, środka i tyłu w `INSIDE` z testem zrzutu przodem (bez niego 1,7-2,1 cm), opis `bodyUnder` poprawiony; `pnpm mutate` 6/6.
- v1681b (12.12): `lines()` w body-ground.ts:175 nie jest symetryczne w x co do ostatniego bitu (`xs[k] != -xs[n-k]` dla 18246 z 20000 szerokości, jak interpolacja na main); `xs[k] = -xs[n-k]` prawdopodobnie zmniejszy liczbę par mirror > 1e-12 w car:probe. Kandydat do najbliższej zmiany body-ground.

### G-1259 bottomOut zakłada k12 > 0 dla kół osi bez testu; trolleybus tylna oś ma 0,5% zapasu
- Ważność: S4 · Zasięg: packages/sim/src/world/vehicle/suspension.ts bottomOut, wszystkie modele, obecnie bez objawu
- Opis: Z v1644b: bottomOut (G-1255 r2) bierze do bloku tylko koła za odbojem, bo przesunięcie jednego mocowania podnosi drugie (k12 > 0). Sonda: k12 dodatnie przy każdym pochyleniu i przechyle do 80 st. we wszystkich 7 modelach, minimum w poziomie; trolleybus tylna oś 1,38e-5 przy k11 2,8e-3. Przy k12 < 0 (nowy model, zmiana rozstawu lub bezwładności) koło przed odbojem może zostać wepchnięte za odbój i nie wróci w tym podkroku. Brak testu założenia.
- Status: naprawione (12.12, #1665 scalony); wcześniej: w PR (12.12: naprawione w PR E2 ADR-0120, test vehicle-axle-k12, gałąź fix/g1256-blok-pary, 3b947624); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: dla każdego VehicleModel z czterema kołami k12 obu osi w poziomie > 0 z zapasem, albo bottomOut z kołem przed odbojem w bloku
- E2 (3b947624): test vehicle-axle-k12, 7 modeli, pochylenie x przechył -80..80° co 5°: k12 > 0 kół każdej osi; pada przy rozstawie +0,1 m (trolejbus -1,1e-4). k12 w układzie bryły nie zależy od pozy, więc minimum jest to samo przy każdym kącie.

### G-1256 Auto wciśnięte podłogą między dwa bloki przeskakuje 2-9 m w jednym kroku i ląduje na dachu
- Ważność: S3 · Zasięg: auto na polu bloków 0,3 m stojące środkiem między dwoma rzędami (punkty podłogi w przeciwległych licach)
- Opis: Z v1644 i rundy 2 G-1255, na origin/main (contact.ts i suspension.ts z main): sonda pola bloków 0,3 m (6 modeli x 64 przesunięcia, gaz 0,3, 18 s): 7 przebiegów ze skokiem ponad 0,5 m w jednym kroku (2,0-8,8 m), 6 z nich kończy na dachu (up -1,0 przez 4-6 s), wszystkie przy przesunięciu x 0. Ślad (sedan, przesunięcie 0; 0,375, podkrok 63): groundContacts łączy dwa punkty podłogi (∓0,91; -0,6; 1,91) w przeciwległych licach bloków, normalne (∓1; 0; 0), głębokość 0,036 i 0,045; block w contact.ts ma det/(k11 k22) 6,5e-6, tuż nad progiem 1e-6, więc pełne rozwiązanie daje pseudo-impulsy ok. 1,2e4/k11, a pushOut przesuwa auto o 3,7 m i obraca na dach (up -0,93). To nie przeniesienie righting (flaga righting false). Sprawa do ADR kontaktu nadwozia (z G-1235, G-1255).
- Status: naprawione (12.12, #1665 scalony); wcześniej: w PR (12.12: naprawione w PR E2 ADR-0120, gałąź fix/g1256-blok-pary, 3b947624); wcześniej: w naprawie (12.12: E2 ADR-0120, gałąź fix/g1256-blok-pary); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: pole bloków 0,3 m, 6 modeli x 64 przesunięcia, gaz 0,3, 18 s: żaden krok ponad 0,5 m, żadne auto na dachu
- v1644b: odtworzone na origin/main (sedan przesunięcie 0; 0,375 skok 3,71 m, up -1,00; hatchback 0; 0,02 skok 24,0 m) i na HEAD #1644 (taxi 0; 0,5625 skok 1,38 m, up -0,58). Ziarna testu G-1209 r2 (rząd x 0) leżą 2 cm od skoku na main: test skoku w vehicle-high-centred może zaczerwienić się przez G-1256 przy niezwiązanej zmianie trajektorii.
- E2 (3b947624): próg bloku 1e-3, para przeciwna wzdłuż twarzy poziomu (alongFace), para zgodna jako jeden kontakt w środku, MAX_CORRECTION 0,2 m na narożnik. Sonda 6 modeli x 64 przesunięcia (+ hatchback 0; 0,02), 18 s: przebiegi ze skokiem > 0,5 m albo na dachu 3 -> 0, największy skok 1,722 -> 0,115 m, najniższy up -0,584 -> 0,971. car:probe dips, mirror, save, ledge równe co do bitu z main; field skok 1,552 -> 0,124 m. Test vehicle-block-pair.

### G-1262 GPS czyta wysokość części chunka nad kaflem, którego CONTENT_REACH nie jest w pamięci (wczytanie nad QUAY z koi_back: loading 'failed 2_1' na stałe)
- Ważność: S3 · Zasięg: dziś tylko rozruch nad QUAY w testach; w grze po B3c8 (wyładowanie kafli)
- Opis: walk-pages.ts:63 sprawdza holds() środka chunka, walk-paint.ts:122 czyta ground().y części w (459.2;-15.1), której kafel ma w CONTENT_REACH brakujący 2_1; stos route.ts:134 nearestOpenSteps < GpsController.track < HudSync.mapFrame < SessionFlow.replaceSimulation; sonda /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1650b-sonda-wraca.test.ts.txt (V_ONLY=koi_back, it pkt 6), v1650 runda 2
- Status: naprawione (12.12, 1657 scalony); wcześniej: w PR #1657 (B3c7, 12.12, do archiwum po scaleniu); wcześniej: zgłoszone
- Pakiet właściciela: app
- 12.12, B3c7: strona GPS czeka na swoje kafle (`lacks`: chunki w PAINT_REACH, potem grunt pod środkiem każdej części sięgającej strony, punkt po punkcie) i prosi o nie przez SessionTiles.bring; grunt części czytany tylko dla części sięgających strony (wcześniej wszystkich części chunka). Wczytanie nad QUAY z każdym z 13 zleceń przechodzi do gry bez odczytu ducha (gps-tiles-session.test.ts; koi_back pada bez zmiany); trasy z QUAY są null, równość tras niepustych pokazują przypadki z rundy 2 (Nabrzeże, start na róg Podzamcza nad kaflami QUAY).
- 12.12 (k1657): QUAY (2800; 400) leży 100 m za wschodnią krawędzią siatki GPS (x ≤ 2700), więc 13 tras jest null przed wyszukiwaniem; równość tras niepustych pokazuje test z punktem na mapie (runda 2).

### G-1117 Cel bez drogi pieszo szukany od nowa co 4 m marszu, zalew części mapy po stronie startu (cel za luką T-022) 46–71 ms w klatce
- Ważność: S3 · Zasięg: trasy GPS do celów bez drogi pieszo (doki, cele w części mapy za luką T-022); tak samo na main
- Opis: Weryfikacja #1387 (B2): trasa do celu, do którego nie ma drogi pieszo, jest liczona od nowa co 4 m marszu gracza, a każde szukanie zalewa całą osiągalną część siatki (część mapy po stronie startu, cel za luką T-022: 46–71 ms w jednej klatce, node, load 12–16; pierwsza taka trasa po B2 maluje 66 stron, 291–349 ms). Na telefonie 2–4 razy dłużej. Kandydat: pamięć wyniku null dla celu do zmiany komórki startu albo zalewu, Time Slicing jak LanePlanner (dług B3).
- Status: naprawione (12.12, 1657 scalony); wcześniej: w PR #1657 (B3c7, 12.12, do archiwum po scaleniu); wcześniej: zgłoszone (do B3 albo osobno)
- Pakiet właściciela: app (gps)
- Test przyjęcia: test sesji: marsz 40 m w stronę celu bez drogi pieszo liczy zalew najwyżej raz na zmianę strony; pomiar klatki przed i po
- 5.12, B3a (#1391): wyszukiwanie w plasterkach klatki rozkłada zalew (doki: najdłuższy krok 9–62 ms zamiast 46–71 ms), ale liczy go nadal od nowa co 4 m marszu. Naprawa planowana w B3c przez etykiety spójnych obszarów liczone przy imporcie (ADR-0115 „Wykonanie (B3a)”).
- 6.12, B3c1 (#1453): naprawa (etykiety spójnych obszarów stron GPS) zaplanowana w B3c7, razem ze stroną jako źródłem ładowania (ADR-0115 „Plan B3c”).
- 12.12, B3c7: etykiety obszarów z zalewów (connected component labeling leniwie, `AREAS` w gps/route.ts): wyszukiwanie bez drogi, które opróżniło kolejkę, etykietuje obszar startu, a następne z obszaru do celu poza nim kończy się bez zalewu. Marsz 40 m ze startu w stronę doków (node, bez zegara, 3 przebiegi): przed 9 zalewów, klatki po pierwszej do 73–109 ms, razem 495–543 ms; po 1 zalew, klatki po pierwszej do 0,1 ms. Test gps-areas.test.ts. Etykiety liczone przy imporcie (pierwszy zalew bez dociągania całej części mapy po stronie startu przy większej mapie) to B3c7b.

### G-1260 Testy zjazdu z półki 1,5 i 3 m (G-1198 r2) zużywają 13-14 s z limitu 20 s; na wolniejszym runnerze CI padają na czasie
- Ważność: S3 · Zasięg: packages/sim/test/vehicle-high-centred.test.ts:39, it.each([1.5, 3]); CI #1646 Unit tests (4) 9b15f8cb
- Opis: Na main 5efb16fa (CI 08:55Z) testy trwały 12,9 s i 13,9 s, cały plik 74,6 s. Na #1646 z tym samym kodem sim 20,5 s i 21,2 s (limit 20 s), plik 104,9 s; runner wolniejszy 1,35-1,6 raza. Limitu nie podnosimy (ADR-0046): przyczyna to długość symulacji w teście (16 s gry na przypadek); do ustalenia, co jest kosztowne (profil) i czy test może krokować mniej albo dzielić przypadki.
- Status: naprawione (12.12, #1651 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: oba przypadki poniżej 10 s na runnerze CI (mediana 3 przebiegów), ta sama asercja

### G-1255 Ogranicznik zawieszenia przesuwa koła osi po kolei od lewego: lustrzane starty rozjeżdżają się do 5e-3
- Ważność: S4 · Zasięg: auto z obu kołami osi za odbojem w tym samym podkroku (lądowanie w niecce, rowie)
- Opis: Z G-1235 (g1235): bottomOut w suspension.ts przesuwa koła za odbojem jedno po drugim od FL; drugie koło osi dostaje resztę po ruchu pierwszego (Gauss-Seidel w jednym przebiegu). Lustrzane starty: sedan w niecce 0,6x7@20 różnica stanu 1,6e-3 po 2 s, rów 0,6x6@15 przechył 5e-3. Rozwiązanie obu kół osi naraz (solve, LCP 2x2) daje 1e-12..1e-10, liczby przewrotek bez zmian, testy twarde i determinism zielone (łatka g1235/e1-bottomout-axle.diff).
- Status: naprawione (12.12, #1644 scalony); wcześniej: w PR #1644; wcześniej: naprawione na gałęzi fix/odboj-osi-naraz (3eed3601), czeka na PR; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: para lustrzana w niecce 0,6x7@20 i rowie 0,6x6@15 bez skrętu, 6 modeli: pełny stan symetryczny do 1e-9 po 2 s
- Przyczyna i poprawka (fix/odboj-osi-naraz, 3eed3601): pierwszy podkrok, w którym para lustrzana przestaje być lustrzana (206, sedan w niecce 0,6x7@20), to bottomOut z obu tylnymi kołami za odbojem: lewe przesuwane pierwsze dostawało całą swoją nakładkę, prawe resztę. Teraz oba koła osi razem (solve, blokowy solver Box2D, LCP 2x2), przód przed tyłem; block w contact.ts przy złym uwarunkowaniu dzieli impuls zamiast oddawać go pierwszemu punktowi. Różnica lustra po 2 s: niecka do 4,0e-3, rów do 2,9e-1 (mediana 3 par) -> poniżej 1e-9; G-1227 mirrored apart 5,0e-3 -> 1,7e-14. Sonda 1440 x 9: przewrotki bez zmian (niecka 26, rów 134 na bok, 16 przez maskę). Testy: vehicle-bank (G-1255), dwa opisy. Złoty hash bez zmian.
- v1644 (12.12): NIE PRZYJĘTE za zmianę block w contact.ts (połówki przy złym uwarunkowaniu): przy k12 = -k11 i równych głębokościach zero netto, zaklinowane auto nie było wypychane (G-1209 r2: 495 takich wywołań zamiast 1, hatchback overTheField(0,0) podłoga 0,21 m w blokach i skok 17,7 m na dach w kroku 302; main 0,05 m). Runda 2 (eff57980): contact.ts jak na main, testy solve usunięte; bottomOut bierze do bloku tylko koła za odbojem (koło przed odbojem z zapasem nigdy nie działało, k12 > 0 we wszystkich modelach, wynik bit w bit ten sam); test G-1209 r2 sprawdza też największe przesunięcie w kroku (< 0,5 m) i najmniejsze „w górę” (> 0,5) każdego ziarna, block z rundy 1 daje czerwień. Lustro dalej poniżej 1e-9, sonda niecki i rowu bez zmian, złoty hash bez zmian. Do ADR kontaktu nadwozia (z G-1235): block przy złym uwarunkowaniu oddaje wszystko pierwszemu (lewemu) punktowi pary, a tuż nad progiem 1e-6 daje pseudo-impulsy rzędu 1e4 razy głębokość (osobny wpis o skoku na dach).
- v1644b PRZYJĘTE (3ac910b3): contact.ts równy main, testy solve usunięte; test lustra pada na main (niecka do 4,0e-3, rów do 0,288 datsun), przechodzi na HEAD. Test pola bloków: block z 3eed3601 czerwony (hatchback 0,0 skok 17,74 m, up -1,00), LEAP 1 i LEAP 20 czerwone, bez warunku w górę czerwony, oba warunki naraz zdjęte zielony; zapas HEAD skok 0,067 m, up 0,981. bottomOut r2 równy r1 bit w bit (390 przebiegów, 7 modeli z trolleybusem, krawężniki, rampy, zrzuty z przechyłem, tarka); k12 > 0 przy każdym pochyleniu i przechyle do 80 st. (najmniej trolleybus tył 1,38e-5). Main vs HEAD 350 przebiegów: przewrotki 14/14, min up bez zmian, krawężnik 0,25@8 wraca do lustra; determinism zielone.

### G-1223 Potrącony zsuwający się w ślizgu z krawędzi dachu spada skokowo w jednym kroku zamiast lotu
- Ważność: S4 · Zasięg: dach pawilonu Shinsekai A (65,5; 28,4), daszek w Alchemii (415; 25), rzuty 90 km/h somersault (także na main)
- Opis: Z G-1220 (#1586): ciało w ślizgu przy krawędzi dachu spada w jednym kroku na niższą podłogę bez fazy lotu; odcinek toru między próbkami tnie róg bryły. Zastane na main.
- Status: naprawione (12.12, #1645 scalony); wcześniej: w PR (fix/g1223-spadek-z-krawedzi, 1d4798a0); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty 65,5,28,4 a7 i 415,25 a4, 90 km/h somersault, ziarno 207: spadek z krawędzi jako lot, najwyżej 0,5 m w dół na krok
- Z naprawy (1d4798a0): ślizg nie miał przejścia z powrotem w lot (p.y = floor + LYING po pierwszym lądowaniu). Teraz zejście głębsze niż DROP = 2*LYING (0,3 m) odrywa ciało od krawędzi, leci ono pod grawitacją i ląduje jak z lotu (impuls tarcia Searle'a). Rzuty z rejestru (ziarna 203, 207, 208): spadek na próbkę 3,08-3,25 -> 0,25-0,35 m. Sondy: spadki > 0,5 m na próbkę Alchemia r1 14 -> 0, r2 98 -> 7 (reszta to szybki ślizg po schodach, bez krawędzi), Shinsekai A 21 -> 0, Zamek 12 -> 0; ciosy w ścianę rosną w 54 rzutach (lot z krawędzi bez tarcia, ryzyko do +9,65 pp), maleją w 15; do decyzji, bo brief stawiał ciosy bez wzrostu.
- Decyzja użytkownika 12.12 (docs/decyzje.md): poprawka przyjęta mimo mocniejszego ciosu w ścianę w 54 rzutach.
- v1645 PRZYJĘTE (f11d531e): testy padają na main 3/3, przechodzą na HEAD; mutacje DROP 0,4/0,33/0,2/0,27 i bez strażnika czerwone. Sonda weryfikatora (ziarna 11-13, 10632 rzuty: Krakowskie Przedm., Śródmieście 100,-240, Plac Zamkowy, rampa P-1, Alchemia, Shinsekai A): spadki > 0,5 m na próbkę 57 -> 0, odcinki przez bryłę 25 -> 2 (oba zastane na main), w bryle/pod terenem/zawieszone/skok w górę 0; zmieniają się tylko rzuty z lotem z krawędzi (74), maks. 3 lądowania, bez lotu po stopniach do 0,29 m. Ciosy w ścianę: rosną w 17 (+20,8 m/s), maleją w 4; liczby autora (54/15, +59,7/-50,3) zgodne z jego surowymi plikami. 5 odcinków r2 autora zastanych na main (plan identyczny).

### G-1238 Test G-1227 mirrored apart na granicy progu: sedan w rowie 0,3994 przy progu 0,4
- Ważność: S4 · Zasięg: packages/sim/test/vehicle-bank.test.ts, rów 0,6 m 6 m przy 15 m/s, sedan
- Opis: Z weryfikacji G-1204 (v1610): wartość identyczna na main i po #1610; każda niezwiązana zmiana kontaktów może przesunąć ją ponad próg. Ustalić przyczynę asymetrii lustrzanych startów sedana, nie podnosić progu.
- Status: naprawione (12.12, #1641 scalony); wcześniej: naprawione przez G-1232 (#1641): 0,3994 -> 5,0e-3 (g1235 12.12); wcześniej: zgłoszone
- Pakiet właściciela: sim
- g1235 (12.12): wartość testu (sedan, rów 0,6 x 6 m przy 15 m/s, max |przechył(+) + przechył(-)|) na c181d77d~1 przed G-1232: 0,39943; na main c181d77d po G-1232: 5,0e-3 (pozostałe modele i niecka 0,6 x 7 przy 20 m/s do 2,5e-4). Przyczyna spadku: G-1232 (docisk aero nad lewym kołem przechylał każde auto w lewo; podmiana samego step.ts przywraca 0,3994). Reszta 5e-3 to kolejność kół w bottomOut (suspension.ts, osobny glitch): z rozwiązaniem obu kół osi naraz 1,7e-14. Próg 0,4 ma teraz zapas ok. 80 razy.

### G-1236 Odliczanie przewracania auta zaczyna od nowa po dotknięciu koła
- Ważność: S4 · Zasięg: auta po zjeździe z uskoku, np. van z 2 m przy kursie ±0,3
- Opis: Auto przechylone i nieruchome czeka na przewrócenie; gdy koło dotknie gruntu albo auto drgnie, odliczanie zaczyna od nowa i auto stoi przechylone dłużej. Znalezione przy G-1204 (sonda zawis), potwierdzone przez v1610.
- Status: naprawione (12.12, #1642 scalony); wcześniej: w PR (fix/g1236-odliczanie-przewrotu, beeea194); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Przyczyna (g1236, pomiar): watchOverturn kasował licznik overturned do zera przy każdym kroku ponad STILL albo bez overturned(); sonda zawis 240 zjazdów z uskoku: 389 kasowań (225 prędkość, 66 obrót, 98 prawdziwe stanięcie), 164 z 291 przerw trwało 1-6 kroków; van 2 m ±0,3 gaz 0,5: poślizg na krawędzi 0,5-0,8 m/s przez 1 krok skasował 2,77 s, obrót po 9,93 s. Poprawka: licznik całkujący z upływem (Ganssle, integrating debouncer), krok bez leżenia w bezruchu odejmuje LEAK 4 kroki; obrót nadal tylko w kroku leżenia w bezruchu; bez nowego pola i zmiany schematu zapisu. Sonda 240: obroty 238 -> 238, 38 wcześniej (do 2,4 s), żaden później, van 9,93 -> 7,52 s; sonda 340 (przechył, zsunięcie, krawężnik, blok, tarka, rów): obroty 179 -> 179, obroty auta, które nie leży, 0 -> 0. Testy w vehicle-righting.test.ts (wstrząsy co 0,5/0,7/0,9 s, mediana 3,48 s < 4 s, na main brak obrotu; granica LEAK >= 3,4: LEAK 3 i 0 dają czerwień). Złoty hash bez zmian.

### G-1232 Auto jadące prosto po płaskim dostaje stały przechył (ok. 0,0004 w 0,6 s przy gazie 0,5), ten sam dla lustrzanych startów
- Ważność: S4 · Zasięg: każde auto na kołach; samo niewidoczne, rozstrzyga, który narożnik pierwszy dotyka ziemi
- Opis: Sonda g1227-slad (agent G-1227): sedan i hatchback, start x ±0,013 i kurs ±0,02, przechył +0,0001..+0,0004 w obu, a powinien mieć przeciwne znaki. Źródła nie ustalono (napęd, opony, kolejność kół).
- Status: naprawione (12.12, #1641 scalony); wcześniej: naprawione na gałęzi fix/g1232-przechyl-symetria (be0545b6), czeka na PR; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: lustrzane starty na płaskim dają przechył przeciwnego znaku z dokładnością 1e-6
- Przyczyna (g1232, pomiar): aeroForces w step.ts przykładało docisk przodu i tyłu w mocowaniu lewego koła (mountOf 0 i 2, x = -track/2) zamiast na środku osi; moment rósł z v² i przechylał każde auto w lewo bez względu na start. Poprawka: axleOf w step.ts. Przechył prosto 3,6e-4 -> 0, suma pary lustrzanej 7,3e-4 -> 1e-17 (20 m/s, 0,6 s); sonda niecki 1440 x 9 ziaren: rozjazd par lustrzanych > 0,4 41 -> 0, przewrotki na bok niecka 28 -> 26, rów 142 -> 134. Test: vehicle-physics „rolls a mirrored start the other way…”. Złoty hash bez zmian.

### G-1219 Ślizg potrąconego wspina się po skosie stromszym niż 0,5 m/m w wykopie W-3
- Ważność: S4 · Zasięg: rzuty w wykop W-3, np. 2484,414,6; 2499,429; 2474,424 (także na main)
- Opis: Z G-1213 (#1580): w przeglądzie wykopów W-3 ciało w ślizgu wspina się po skosie powyżej 0,5 m/m; klasa G-1197. Zastane na main.
- Status: naprawione (11.12, 1630 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty sondy G-1213 w W-3 (2484,414,6 i dwa pozostałe), ziarna 3: ślizg nie wznosi się ponad 0,5 m na metr
- Przyczyna: hitBank (G-1197) sprawdza skarpę próbką 1 m przed ciałem i gradientem ±0,5 m; pod mostem przy W-3 pomost bez prześwitu (G-062, DECK_HEADROOM 2 m) robi pas 0,5..0,75 m z uskokiem 2 m, sonda trafiała za pas, w schodek ukośnej krawędzi albo gradient obejmował szew pomostu przy brzegu 0,75 m/m. Naprawione w #1630 (f195f888, poprawka 0735e88a, test spoczynku b87fbcc2): granica nachylenia na samym kroku ślizgu (SlideClimb, minimum w oknie przesuwnym), krok ponad nią cofany. Sonda wykopów W-3: wznoszenia 3 -> 0. Weryfikacja v1630 PRZYJĘTE (2886 rzutów: 5 zmian, wszystkie prawdziwe przekroczenia, ryzyko śmierci do +1,2 pp).

### G-1216 Wypchnięcie z dużej płyty, w którą ciało weszło od spodu, przesuwa je o kilka metrów w bok
- Ważność: S4 · Zasięg: rzuty autem pod płytą, w którą ciało weszło od spodu (wypchnięcie z płyty); garaż P-1, parter Alchemii
- Opis: Z v1574 (runda 1): wypchnięcie z dużej płyty, w którą ciało weszło od spodu, może przesunąć je o kilka metrów w bok. Zastane na main. Strop w locie (G-1205, #1574) zatrzymuje ciało pod płytą w locie w górę, ale wypchnięcie z bryły po wejściu od spodu zostaje.
- Status: naprawione (11.12, 1627 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut 100 km/h pod płytą 1. piętra Alchemii (429,25) i w garażu P-1: przesunięcie przy wypchnięciu z płyty najwyżej 0,5 m
- Odtwarza się na main 3ce04d01: 100 km/h pod 1. piętrem Alchemii 4/3000 rzutów z wypchnięciem z płyty > 0,5 m (do 4,61 m: 419,30 a7 somersault s116; 419,20 a7 roof s114, somersault s115, s117), P-1 0/2400 (najwięcej 0,24 m). Mechanizm inny niż w opisie: ciało ląduje na płycie 424,2-427,8 x 12,3-22,7 (y 1,41..1,56) 0,39 m pod stropem 1. piętra (spód 1,95), leżące ciało 0,45 m się nie mieści, wall wypycha je z płyty w bok do krawędzi stropu.
- Naprawione w #1627 (70f50323): płyta to dach budki schodów do P-1 (P1_STAIR, wierzch 1,56) 0,39 m pod płytą L2 (spód 1,95), dane poprawne. strikeWorld.wall brał wierzch do 0,1 m nad plecami za stopień bez sprawdzenia prześwitu, więc ciało wchodziło na dach z koroną w płycie i było wypychane do krawędzi płyty. Teraz stopień wymaga miejsca na ciało nad wierzchem (roomOver, step up z prześwitem jak StepUp w Unreal), inaczej jest ścianą. Pod 1. piętrem wypchnięcia > 0,5 m 4/3000 -> 0 (najwięcej 4,61 -> 0,25 m), tor w bryle 4 -> 0; P-1, Alchemia r1/r2, W-3, Zamek, Shinsekai bez pogorszeń; ryzyko śmierci przy budce +1 pp najwyżej; złoty hash bez zmian. Weryfikacja v1627 PRZYJĘTE (sonda 14340 rzutów przy niskich stropach Alchemii i W-3: 0 zmian wall).

### G-1215 Potrącony leży na wierzchu kosza albo słupka 0,4 m obok podestu
- Ważność: S4 · Zasięg: rzuty na podest placu Alchemii, 2/2960
- Opis: Z G-1205: podłoga rzutu bierze wierzch bryły według foothold chodzącego, a mała bryła 0,42 m przy podeście 0,42 m niżej uchodzi za stopień; ciało 1,7 m leży na niej środkiem.
- Status: naprawione (11.12, 1624 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut 404,-10 a2 s5 i 404,0 a6 s6 sondy G-1205: ciało nie leży na wierzchu bryły węższej niż 0,5 m bez sąsiedniej podłogi na tej wysokości
- Odtwarza się na main 3ce04d01 bez zmian: 404,-10 a2 s5 plecy na wierzchu bryły 0,42 x 0,49 m (y -0,69..-0,22), 404,0 a6 s6 na bryle 0,42 x 0,42 m (y -0,69..-0,19), podest -0,64 obok.
- Naprawione w #1624 (aaf60057): to siedziska krzeseł kawiarni (0,42 m) 0,42-0,45 m nad placem; foothold chodzącego brał plac jako stopień, a stolik obok jako ścianę. Podłoga rzutu wymaga teraz też podparcia leżącego ciała (Hold: wierzch od 0,5 m, węższy z podłogą obok do 0,3 m niżej / 0,1 m wyżej, para wąskich wierzchów razem od 0,5 m). Przemiatanie Alchemii: zawieszone na wąskim wierzchu 2/2960 -> 0, 9/16960 -> 0; w bryle i pod terenem 0; W-3, Zamek, Shinsekai bez zmian. Rzut 454,-10 50 km/h nie jest już wynoszony na skrzynkę 0,36 m, uderza w bok wózka yatai (cios 4,6 -> 9,3 m/s). Weryfikacja v1624 PRZYJĘTE.

### G-1214 Ciało rzucone autem kończy w bryle przy (347,6; -20,0) i (355,8; 43,4) w Alchemii
- Ważność: S4 · Zasięg: 2/2960 rzutów przemiatania przy Alchemii
- Opis: Z G-1205: spoczynek wewnątrz bryły (pryzmat 345,6-352,6 y -2,1..1,4; drugi przy 355,8; 43,4), identyczne na main; mechanizm nieustalony.
- Status: naprawione (11.12, 1586 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzuty 354,-20 a4 s8 i 354,40 a1 s6 sondy G-1205: spoczynek poza bryłą
- Nie odtwarza się na main 3ce04d01: oba rzuty kończą poza bryłą; przemiatanie Alchemii 2960 rzutów: w bryle 3 -> 0, r2 16960 rzutów: 0. Naprawił G-1220 (#1586): niesienie zatrzymane na ścianie. Test przypinający w strike-solid-top.test.ts (gałąź fix/g1214-cialo-w-bryle, c2455606).

### G-1212 Szukanie miejsca obrotu trzyma kurs auta: auto ukośnie w wąskiej alejce zostaje narożnikami w ścianach
- Ważność: S4 · Zasięg: auto na dachu albo boku w przejściu niewiele szerszym od auta, obrócone względem ścian
- Opis: Z G-1202: spotsIn sprawdza tylko kurs, z jakim auto leży. Auto na dachu obrócone o kilka stopni w alejce o 0,1 m szerszej z każdej strony nie mieści się w 5 m, więc ostatnie rozluźnienie stawia je jak main: 2 narożniki w ścianach, collideSolids pcha je tam i z powrotem (7-12 m łącznie w 20 s). Tak samo na main.
- Status: naprawione (11.12, 1619 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto na dachu z kursem 0,1 rad w alejce szerszej o 0,1 m z każdej strony: po obrocie 0 narożników w ścianie, pchnięcia <= 0,1 m (3 modele, mediana trzech kursów)
- Z weryfikacji #1570: ta sama rodzina, ridgeL alley 0,6 m hatchback: pchnięcie po obrocie 0,73 m (main) -> 2,05 m (po G-1202), ostatnie rozluźnienie bez wolnego miejsca.
- Przyczyna (g1212): przy kursie auta 0/81 miejsc w 5 m wolnych od brył, przy kursie osi alejki 21/81; szukanie kończyło na miejscu w ścianie, collideSolids pchał auto w tę i z powrotem. Poprawka: gdy żadne miejsce przy własnym kursie nie jest wolne od brył, szukanie czyta miejsca przy kursie najbliższej ściany (CarGround.wallBy, ściana w zasięgu półprzekątnej, środek 0,05 m od niej), przed miejscami w ścianie. Alejki 72: narożniki 55 -> 0; sonda brzegowa bez grzbietu (76): narożniki 48 -> 0, pchnięcia po obrocie 2554 -> 0 m; G-1202 264: obroty 331 -> 309, pchnięcia 747 -> 69 m, gorszych 0; miasto 54, sonda 96, uskoki, 9/0/0, krawężnik, płasko i koszt na otwartym terenie bajtowo równe; koszt w alejce 2000-2300 -> 2500-2750 odczytów na krok. Zostaje: grzbiet wzdłuż alejki (ridgeL alley), żaden kurs nie zdejmuje auta z grzbietu.
- v1619: PRZYJĘTE; spadek pchnięć 747 -> 69 m w G-1202 bierze się głównie z limitu odczytów (ledge 1.5 wall-low-level hatchback: przejścia z kursem ściany zużywają limit 48, szukanie wybiera wolne miejsce przy własnym kursie na górze), nie z kursu ściany; ridgeA murek-both kończy do 2,3 m od miejsca zamiast 0,1 m, ale 1-2 obroty zamiast 6. Sondy v1619 (słupki, ogrodzenie z przerwą, ściana z dwóch pryzmatów, koniec i zbieżna alejka, uskok): narożniki 46 -> 17, pchnięcia 1521 -> 549 m, gorszych 0. Najgorszy krok szukania 2449 -> 3326 odczytów heightAt (bent 0,1 delivery). wallBy liczy gap od prostej krawędzi, nie odcinka (koniec muru, słup): przesunięcie w bok do half.x+0,05 m, bez skutku w sondach.

### G-1210 Auto obrócone na koła przy krawędzi uskoku stacza się przez nią znowu i dostaje drugi obrót
- Ważność: S4 · Zasięg: auto zdjęte z krawędzi uskoku na ziemi pochylonej ku krawędzi, kierowca bez hamulca
- Opis: Z G-1201 (sonda v1549, ziemia miasta 70,-50 z uskokiem 1,5/3 m): w 21 z 54 przypadków auto po pierwszym obrocie stoi ok. 1,9 m od krawędzi na spadku ok. 4% w jej stronę, stacza się (bez hamulca) i zawisa przodem za krawędzią, potem drugi obrót. Bez zmiany przez G-1201.
- Status: naprawione (11.12, 1616 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: ta sama sonda: jeden obrót w 54/54 przypadkach, auto stoi po nim na kołach
- Przyczyna (g1210): obrót stawia auto 2-2,5 m wstecz, przód 0,4-0,7 m od krawędzi, na spadku 1,5-2,7% ku niej (w 5 m wszędzie 1,5-4%); po obrocie nic go nie trzyma (kotwica holdStill tylko z hamulcem), kierowca bez pedałów toczy się za krawędź. Poprawka: auto postawione obrotem (setDown) trzymane kotwicą postoju do pedału, kotwica idzie z odepchnięciem przez bryły. Sonda miasta 54 (main 5b0548a1): drugi obrót 9 -> 0, w trakcie drugiego 5 -> 0; spadek 2/3/5/8%: 2+ obroty 17/13/10/5 -> 0; sonda 96, uskoki 1188/360, 9/0/0, krawężnik, płasko i koszt szukania bajtowo równe; G-1202 obroty 336 -> 331, pchnięcia 860 -> 747 m, gorszych 0; złoty hash bez zmian.

### G-1209 Obrót „unstuck” pod gazem stawia auto 0,5 m od bloku, na który kierowca wjeżdża znowu
- Ważność: S4 · Zasięg: auto z kołem na bloku 0,3 m pchane gazem w przód
- Opis: Z G-1201: auto, którego podłoga zaczepia o blok, dostaje obrót po 3 s pedału bez postępu, ale najbliższe pasujące miejsce leży 0,5 m dalej (fitsAt próbkuje 8 punktów obrysu, blok pod autem niewidoczny), więc przy wciśniętym gazie wjeżdża na blok znowu. Sonda 96 przypadków, gaz 0,3, 12 s: utknięte 19 (main 14, wszystkie 14 utykają dalej; 5 nowych wychodziło na main tylko dzięki fałszywemu obrotowi G-1201, z poprawką wyjeżdżają wstecz). Próbkowanie wnętrza obrysu 5x5 daje tylko 19 -> 17. Auto prowadzone przy stałym słabym gazie wpada w pętlę: obrót co ok. 3-4 s i powrót na blok (limit prób gaveUp nie dotyczy auta prowadzonego; v1561).
- Status: naprawione (11.12, 1612 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: blok 0,3 m pod kołem FR, gaz 0,3 przez 12 s, 4 modele, trzy ziarna: auto po jednym obrocie odjeżdża > 3 m (mediana)
- Z G-1202: miejsce obrotu wolne od brył po drugiej stronie grzbietu 0,3 m (pod kołami jednej strony, niewidoczny dla fitsAt): auto przewraca się na bok i dostaje kolejny obrót; sonda G-1202 2/264 (grzbiet wzdłuż auta, ściana 0,6 m z boku). Też więcej obrotów w 6/264 (mniej w 10), gdy wolne miejsce zostawia grzbiet pod autem.
- Z weryfikacji #1570: porzucone auto (bez kierowcy) przy ścianie 0,3 m z grzbietem 0,3 m wzdłuż auta po G-1202 zostaje na boku na stałe (gaveUp po 2 obrotach), hatchback 1/16 przypadków; na main stało na kołach z narożnikiem w ścianie. Też: filtr jezdni w solidIn sprawdzany w środku obrysu, w collideSolids w środku koła (do sprawdzenia przy rampach P-1).
- Przyczyna (g1209): blok pod podłogą między środkowym a przednim rzędem, poza odczytami fitsAt i standsAt; miejsce 0,5 m wstecz z blokiem pod podłogą przed środkowym rzędem, gaz wjeżdża znowu. Poprawka: standsAt czyta podłogę całym obrysem (raster 0,3 m), potem miejsca wolne od brył starą miarą, przed miejscami z bryłą; przy limicie SWEEP.reads miejsce stojące starą miarą zamiast gołego nearest (runda 2, v1612). Sonda 96 gaz 0,3: utknięte 28 -> 4 (main 8eb8ecfe), 2+ obroty 23 -> 0; wstecz 16 -> 4; pole kostek 96: obroty 124 -> 113, 2+ 28 -> 23; G-1202 264: obroty 350 -> 336, na boku 1 -> 0; uskoki 1188/1188, 9/0/0, krawężnik 144/144, płasko bajtowo równe; złoty hash bez zmian.

### G-1204 Auto wisi na krawędzi uskoku pod kątem ok. 45 st. bez kół na ziemi: kontakt krawędzi z podłogą bierze normalną ziemi, nie ściany pudła
- Ważność: S4 · Zasięg: auto zawieszone podwoziem na krawędzi uskoku
- Opis: Z G-1198: hatchback z uskoku 1,5 m, gaz 0,5, kurs -0,3: auto balansuje na krawędzi z up 0,67 (ok. 48 st.), wszystkie koła w powietrzu, aż do obrotu na koła (po G-1198 nie utyka, rightings 1). Tarcie SCRAPE 0,5 nie powinno utrzymać ciała na podłodze pochylonej ponad 27 st.; normalna kontaktu krawędź-ściana (SAT) to normalna ściany pudła, a wayOut daje pion albo bok.
- Status: naprawione (11.12, 1610 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto na krawędzi z podłogą pochyloną ponad atan(SCRAPE) zsuwa się z niej w ciągu 2 s, trzy kursy
- Przyczyna: punkt podłogi pod krawędzią uskoku brał normalną gruntu, więc podłoga pochylona o 44° miała tarcie płaskiej; poprawka (#1610): normalna ściany bryły (SAT, Box2D b2CollidePolygons) poza stożkiem tarcia. Spoczynki niefizyczne 149 -> 18 z 1050, uskoki 1188/1188, krawężnik 144/144, rowy 9/0/0 bez zmian, hash bez zmian. Weryfikator v1610: kryterium przyjęcia z rejestru (gaz 0,5, zsuwa się w 2 s) jest niefizyczne dla dwóch styków (krawędź i zderzak na dolnym poziomie, drabina); po poprawce auto stoi fizycznie przy ok. 35 st. ok. 2,9 s do obrotu, test przyjęcia przeniesiony na gaz 0,35 (kursy ±0,3, LP na main niewykonalne).

### G-1231 Hatchback przy 3 i 12 m/s zawisa przodem na czole krawężnika 0,3 m na stałe
- Ważność: S4 · Zasięg: krótkie auta na krawężniku 0,3-0,35 m przy małym gazie; 3 ze 144 przypadków sondy krawężnika
- Opis: Po G-1227 (#1597, restytucja pary nadwozia) nadwozie uderza w czoło krawężnika 0,3 m i zatrzymuje się, auto wisi przodem; przed #1597 nadwozie odskakiwało i auto wjeżdżało. Sonda 576 przypadków (weryfikator v1597): wjazd 140/144 -> 137/144, przy 0,35 m 43 -> 41, wywrotek brak. Auto zawieszone stoi na 1. biegu z 900 obr./min przy gazie 0,4 i kołach w miejscu (to samo przed #1597).
- Status: naprawione (11.12, 1605 scalony); wcześniej: naprawiane w PR #1605 razem z G-1230 (krawężnik 0,3 m 144/144); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: hatchback przy 3 i 12 m/s, gaz 0,4, wjeżdża na krawężnik 0,3 m; sonda krawężnika co najmniej 140/144

### G-1230 Krótkie auta (hatchback, datsun) przewracają się przez maskę w niecce, rowie albo na garbie 0,6 m przy 15-25 m/s
- Ważność: S3 · Zasięg: auta gracza i NPC w niecce, rowie albo na garbie >= 0,6 m na 6-7 m przy 15-25 m/s
- Opis: Po G-1227 (#1597) wywrotki w nieckach to pochylenie, nie przechył: hatchback w niecce 0,6 x 7 m przy 20 m/s z każdego ziarna (minUp -1, przechył < 0,12), datsun w rowie 0,6 x 6 m przy 15 m/s z ziarnami ±(0,021; 0,011), hatchback na garbie 0,6 x 7 m przy 25 m/s we wszystkich 3 ziarnach (na main przed #1597 zostawał na kołach). Zderzak uderza w przeciwległe zbocze (pochylenie ok. -3 rad/s), potem tył i tylne zawieszenie dają +2 rad/s. Weryfikator v1597: z restytucją pary 0 hatchback dalej przewraca się w 5 z 7 ziaren (mechanizm to symetryczne uderzenie zderzaka), u datsuna restytucja współprzyczynia (z e = 0 nie przewraca się). Na main przed #1597 przewrotkę zasłaniał przechył na bok.
- Status: naprawione (11.12, 1605 scalony); wcześniej: w PR #1605 (fix/g1230-przewrotka-przez-maske, 944e05ac), weryfikacja w toku; wcześniej: w naprawie (fix/g1230-przewrotka-przez-maske, 672cb6db); czeka na poprawkę G-1233 (test G-1198 3 m van); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: hatchback w niecce 0,6 x 7 m przy 20 m/s i na garbie 0,6 x 7 m przy 25 m/s oraz datsun w rowie 0,6 x 6 m przy 15 m/s zostają na kołach (mediana minUp >= 0,5, 3 ziarna, w tym ±(0,021; 0,011)); sonda 1440 bez wzrostu w żadnej rodzinie

### G-1233 Van zawieszony nosem na krawędzi uskoku ok. 3 m kołysze się bez końca i nie zostaje odwrócony
- Ważność: S3 · Zasięg: auta spadające przodem z uskoku 2,9-3,1 m przy gazie ok. 0,8 (van); na main 3 z 1188 przypadków siatki, stają po 17-34 s
- Opis: Promień tylnego koła wzdłuż pochylonej osi nadwozia ześlizguje się z krawędzi (groundHit oscyluje między poziomami i zwraca brak trafienia; traci trafienie, gdy promień przechodzi 1-2 cm od krawędzi uskoku), tył opada, promień wraca na górę 0,24 m w głąb skoku i sprężyna z ogranicznikiem oddają ok. 1,3 kJ, których nie zebrały. Cykl co ok. 1 s; watchOverturn czeka na postój, więc auto nie jest odwracane. Mniej sprężyste zawieszenie z poprawki G-1230 czyni cykl trwałym: test G-1198 'off a 3 m ledge' (van, kurs 0, gaz 0,8) pada (9 z 1188 nie stoi po 16 s, 5 nie staje w 120 s). Sondy g1230-uskok i g1230-uskoki w scratchpadzie sesji.
- Status: naprawione (11.12, 1602 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: van z uskoku 2,5-3,5 m, kursy 0..±0,02, gaz 0,6-1 stoi na kołach po 16 s we wszystkich przypadkach; test G-1198 przechodzi z poprawką G-1230
- Poprawka w #1602: koło zachowuje punkt styku z poprzedniego kroku, gdy promień chybia, dopóki tarcza koła go sięga i podłoże pod nim nie opadło (trwałość kontaktu Box2D, sweep koła PhysX Vehicles). Siatka uskoków 1188: 1185 -> 1188 stoi po 16 s. Weryfikator: runda 1 odrzucona (koło wisiało po zniknięciu garbu leżącego ciała), runda 2 przyjęta. Auto dojeżdżające wolno do krawędzi częściej z niej zjeżdża zamiast siadać brzuchem (decyzja orkiestratora: poprawne toczenie).

### G-1227 Kontakty nadwozia z ziemią (groundContacts) rozwiązywane po kolei od lewego narożnika: auto wjeżdżające prosto w symetryczny rów albo nieckę dostaje przechył i ląduje na boku
- Ważność: S3 · Zasięg: auto gracza, radiowozy i auta porzucone lądujące przodem w rowie, niecce albo za garbem 0,3-0,6 m przy 15-25 m/s; w terenie Lublina ok. 12 miejsc z niecką >= 0,6 m na 5-10 m
- Opis: Z weryfikacji G-1203 (#1593): body-ground.ts groundContacts robi jeden przebieg Gaussa-Seidla bez akumulacji, od lewej do prawej; pierwszy punkt zderzaka bierze 861 N·s z ok. 2000. Przy symetrycznym starcie odwrócenie kolejności zmienia znak przechyłu w 33/36 przypadków; w parach lustrzanych ziaren na main przewraca się jedno auto z pary w 13/36. Sonda 1440 grup: main 128 wywrotek, z symetrycznym rozwiązaniem (diagnostycznie) 35; po #1593 121 -> 20. Akumulowany GS daje main 128 -> 94, ale garby 21 -> 52 (strojenie). Po #1593 niecki i rowy 5-7 m: 70/46 wobec 66/41 na main; reszta po samym dobiciu: sedan w niecce 0,6 x 6 m przy 20 m/s 3/5 ziaren.
- Status: naprawione (11.12, 1597 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto wjeżdżające prosto z x 0 i kursem 0 w nieckę 0,6 x 7 m przy 20 m/s i w rów 0,6 x 6 m przy 15 m/s zostaje na kołach (mediana minUp >= 0,5, 6 modeli x 3 ziarna), a pary lustrzanych ziaren dają lustrzany przechył
- Poprawka w #1597: pary lustrzane punktów nadwozia rozwiązywane razem (blokowy solver dwóch punktów styku, Box2D), SLOP 5 mm, restytucja pary 0,4 od 1 m/s; sonda 1440 grup: 70/5/46 -> 14/1/6 (rów/garb/niecka). Weryfikator: 30 z 4320 przebiegów gorszych (18 przechył w rowie przy niesymetrycznym starcie, 12 przewrotka przez maskę), krawężnik 0,3 m 140/144 -> 137/144 wjazdów; zgłoszone osobno.

### G-1229 Tłum nie przychodzi z chunkiem po powrocie, gdy chunk był pusty o swojej godzinie (crowd-system, B3c6d1)
- Ważność: S3 · Zasięg: każdy chunk z crowdCount 0 przy wczytaniu, np. doki w nocy
- Opis: Z weryfikacji B3c6d1 (v1594): wczesny return w crowd-system.ts pomijał resident.delete, więc fresh=false po ponownym wczytaniu; main 17 mieszkańców od razu, gałąź 0 przez 9 kroków, potem tylko poza wzrokiem. Błąd tylko w gałęzi, nie trafił na main.
- Status: naprawione (11.12, #1594 scalony); wcześniej: naprawione w #1594 (0dcdbe51)
- Pakiet właściciela: sim
- Test przyjęcia: crowd.test.ts: seed 21, puste doki o 21:00, odejście, powrót o 10:00: ponad 10 mieszkańców od pierwszego kroku

### G-1226 Obrót na koła stawia auto kołami jednej strony na krawędzi grzbietu 0,3 m, z którego zsuwa się z powrotem na podwozie
- Ważność: S4 · Zasięg: auto obrócone na koła przy grzbiecie albo stopniu 0,3 m pod podłogą
- Opis: Z G-1203: fitsAt czyta ziemię tylko na obrysie (narożniki i środki boków), sweeps ma luz 0,1 m; grzbiet 0,3 m pod podłogą przechodzi, auto staje kołami na krawędzi grzbietu i podłogą 0,05 m w nim, zsuwa się (normalna koła) i dostaje 2-4 obroty w 16 s; na main zasłaniał to wyrzut z dobitego zawieszenia.
- Status: naprawione (11.12, #1593 scalony); wcześniej: naprawione w #1593 (standsAt w righting.ts)
- Pakiet właściciela: sim
- Test przyjęcia: po obrocie z grzbietu 0,3 m wzdłuż pod podłogą: jeden obrót, podłoga po obrocie poza ziemią, 3 modele x 3 ziarna

### G-1203 Auto przewraca się przy ok. 2 m/s na krawężniku 0,3 m
- Ważność: S4 · Zasięg: auto najeżdżające wolno krawężnik albo stopień 0,3 m (skręt na krawężnik, okrakiem)
- Opis: Z sond G-1198 (v1542, v1549): wywrotki (minUp < 0,5) przy prędkości maks. 1,3-2,7 m/s na krawężniku 0,3 m: main 7, po G-1198 6, przesunięte między modelami (van skręt e=-0,6 i okrakiem e=0,6). Przy tej prędkości prawdziwe auto się nie wywraca. Krawężniki 0,12-0,2 m bez wywrotek. Stan sprzed G-1198.
- Status: naprawione (11.12, #1593 scalony); wcześniej: naprawione w #1593: dobite koło tylko rzutem pozycji (ograniczenie zawieszenia PhysX, solver pozycji NGS Catto), tłumik z prędkości ciała (Bullet); sonda krawężnika 0,3 m 23 -> 0 wywrotek; lądowania rów/garb/niecka (576 grup) nie gorsze od main w żadnej rodzinie; test G-1201 w nowym układzie; złoty hash bez zmian; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: sonda krawężnika 0,3 m, 5 modeli, prędkość do 3 m/s: brak wywrotek (minUp >= 0,5), mediana trzech ziaren

### G-1217 Potrącone ciało drga między pchnięciami dwóch sąsiednich brył przy ścianie P-1 i kończy w obrysie bryły
- Ważność: S4 · Zasięg: rzuty przy ścianie P-1 ok. (400,65; z 40-44,5)
- Opis: Z v1574 (runda 2): rzut 401,5,45, kierunek a5, 50 km/h, somersault: ciało drga między dwoma pchnięciami ściany (kolejne bryły wypychają je na przemian) i spoczywa na posadzce -6,17 w obrysie bryły. Drgania są w r1 G-1205 i według kodu ściany najpewniej na main. Wypychanie po kolei po bryłach bez łącznego rozwiązania (Gauss-Seidel).
- Status: naprawione (11.12, #1586 scalony); wcześniej: naprawione (#1586); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut 401,5,45 a5 50 km/h somersault, ziarna 3: spoczynek poza bryłą, bez skoku pozycji ponad 0,5 m na krok

### G-1220 Kolejne wypchnięcia przepychają ciało przez wschodnią ścianę P-1 obok filaru w Alchemii
- Ważność: S3 · Zasięg: rzuty przy filarze ściany P-1, Alchemia ok. 434,40 (także na main)
- Opis: Z G-1213 (#1580): seria wypchnięć z brył przesuwa ciało za wschodnią ścianę P-1 obok filaru; rodzina G-1217 i G-1214. Zastane na main.
- Status: naprawione (11.12, #1586 scalony); wcześniej: naprawione (#1586); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut sondy G-1213 przy 434,40, ziarna 3: spoczynek po tej samej stronie ściany P-1 co start

### G-1218 Trafienie w strop może zostać wzięte za ścianę przez zaokrąglenie (u-0,3)+0,3 > u w hitCeiling i hitWall
- Ważność: S4 · Zasięg: rzuty autem w górę pod stropem (teoretyczne, 0/1156 trafień w sondzie v1574)
- Opis: Z v1574 (runda 2): hitCeiling ustawia p.y = under - CROWN, a hitWall liczy high = p.y + CROWN; przy (u-0,3)+0,3 > u (ok. 1,6% wartości na siatce 0,01) strop wypada jako ściana i ciało jest wypychane w bok do krawędzi płyty. Wprowadzone w #1574, dotąd 0 wystąpień. Poprawka: porównanie z tolerancją.
- Status: naprawione (11.12, #1580 scalony); wcześniej: naprawione (#1580); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: test jednostkowy hitCeiling+hitWall dla spodu płyty u z siatki 0,01 (wszystkie u w [0,10]): brak wypchnięcia w bok

### G-1213 Ciało w locie wpada w pionową ścianę gruntu bez bryły i ląduje na jej koronie kilka metrów wyżej
- Ważność: S3 · Zasięg: rzuty autem w wykop albo bieg schodów w dół bez bryły ściany, np. Alchemia 425,4; 22,6
- Opis: Z G-1205: lot nie zna ścian gruntu (hitBank tylko w ślizgu); gdy podłoga przed ciałem rośnie ponad nie, lądowanie stawia je na koronie (424,10 a1 s4: skok 3,0 m). 1/2960 rzutów przemiatania przy Alchemii, identyczne na main.
- Status: naprawione (11.12, #1580 scalony); wcześniej: naprawione (#1580); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut z (424,10) na płn.-wsch. 40 km/h, ziarna 4..6: wysokość po szczycie lotu nie rośnie ponad 0,5 m na metr

### G-1205 Ciało rzucone w szczelinę przy zachodniej krawędzi rampy P-1 skacze 4 m między wykopem a krawędzią placu
- Ważność: S3 · Zasięg: rzuty autem przy rampie P-1, x 409,4-410, z -5..2
- Opis: Z G-1197: ciało w wykopie terenu (-5,11) między ścianą rampy a placem; hitWall wypycha je na krawędź (-1,03), a p.y = floor + LYING podnosi je o 4 m, potem wraca do wykopu, do końca rzutu. 3/3640 rzutów przemiatania przy Alchemii, było przed G-1197. Pokrewne G-1200.
- Status: naprawione (10.12, #1574 scalony); wcześniej: w PR #1574 (fix/g1205-szczelina-p1, 210792af); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut z (414,-10) na płd.-zach. i z (404,-10) na płn.-wsch.: wysokość ciała w ślizgu nie skacze ponad 0,5 m na metr
- Po G-1206 (#1565, v1565 runda 2): ślizg płaci za wznios, więc rzuty ze szczeliny przy P-1 (404,-10 a1 s7; 414,-10 a3 s7) nie skaczą już w ślizgu (skoki >0,5 m/m 3 -> 0), ale ciało leży na krawędzi placu (y ok. -0,9) zamiast na dnie wykopu (y -4,96 na main), czyli 4 m wyżej. Przyczyna zostaje: wypchnięcie przez ścianę rampy (hitWall) i wyskok 1,4 m w locie przy lądowaniu.

### G-1202 Szukanie miejsca obrotu na koła patrzy tylko na ziemię, auto przy stopniu obok budynku może wylądować w bryle
- Ważność: S4 · Zasięg: auto obracane na koła albo zdejmowane z podwozia przy murku, donicy, budynku
- Opis: Z weryfikacji G-1198 (v1549): szukanie miejsca obrotu i test drogi biorą tylko heightAt; bryły i budynki odpycha potem collideSolids w vehicle-system. Mechanizm sprzed G-1198, ale od G-1198 obrót wyzwala się w większej liczbie sytuacji (auto na podwoziu przy stopniu), z przesunięciem do 2,5-5 m. Niesprawdzone w przeglądarce.
- Status: naprawione (10.12, #1570 scalony); wcześniej: w PR #1570: miejsce obrotu i droga do niego sprawdzane na bryłach (solidIn, te same zderzacze co collideSolids, SAT obrysu i odcinka), miejsca z bryłą jako ostatnie rozluźnienie; sonda 264: pchnięcia > 0,1 m 42 -> 21, narożniki w bryle 16 -> 5; złoty hash bez zmian; weryfikacja w toku; wcześniej: zgłoszone (do sprawdzenia w grze)
- Pakiet właściciela: sim
- Test przyjęcia: auto na podwoziu przy stopniu 0,3 m obok bryły: po obrocie żaden narożnik nie jest w bryle, a collideSolids nie przesuwa auta więcej niż 0,1 m

### G-1206 Ślizg potrąconego bez grawitacji na zboczu
- Ważność: S4 · Zasięg: rzuty na zboczach do 0,5 m/m
- Opis: Z G-1197: ślizg trzyma ciało na podłodze bez składowej ciężaru wzdłuż zbocza: pod górę nie hamuje szybciej, w dół nie przyspiesza. Było przed G-1197.
- Status: naprawione (10.12, #1565 scalony); wcześniej: w PR #1565: ślizg z ciężarem wzdłuż zbocza (Coulomb na równi), wznios > 1:1 na kroku to stopień; zbocze 0,3: płasko 5,45 m, w dół 12,05 m, w górę 3,94 m; złoty hash bez zmian; weryfikacja w toku; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut w dół zbocza 0,3 m/m sięga dalej niż ten sam rzut na płaskim, w górę krócej

### G-1201 Obrót „unstuck” wyzwala się dla auta z jednym kołem na stopniu 0,3 m, które samo by wyjechało
- Ważność: S4 · Zasięg: auto prawie nieruchome z jednym kołem na stopniu albo bloku 0,3 m; auto pełznące poniżej 0,5 m/s
- Opis: Z weryfikacji G-1198 (v1549, runda 2): wykrycie utknięcia bierze nacisk kół < 0,75·m·g·up (BEARS) i prędkość < 0,5 m/s (STILL.v). Jedno koło na bloku 0,3 m daje nacisk 53-66%, więc wszystkie 4 modele dostają po 3 s obrót na koła (1-2 razy) i przesuwają się o 0,3-0,6 m, choć wstecz wyjechałyby same. Auto pełznące poniżej 0,5 m/s też dostaje obrót. Podwójny obrót wystąpił w 22/54 przypadków sondy. Kandydat: test postępu pod gazem albo nacisk tylko kół napędzanych zamiast samego nacisku.
- Status: naprawione (10.12, #1561 scalony); wcześniej: w PR #1561: utknięcie = ciało niesie ciężar i (koło w powietrzu albo przyczepność kół napędzanych < tarcie podłogi albo pedał bez postępu < 0,2 m/s); blok 0,3 m pod kołem: obrót w postoju 17/24 -> 0/24; złoty hash bez zmian; weryfikacja w toku; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: jedno koło na stopniu 0,3 m, gaz wstecz: auto wyjeżdża bez obrotu na koła; pas 0,3 m między kołami nadal daje obrót, trzy kursy

### G-1199 Koniec ciała leżącego wzdłuż stromego spadku nie daje garbu ani ciosu koła
- Ważność: S4 · Zasięg: ciało leżące wzdłuż pochyłości powyżej ok. 0,6 (brzeg basenu W-3, skarpy)
- Opis: Z weryfikacji G-1196 (v1546): bumpyGround i runOverLying porównują podłogę koła z l.y, czyli wysokością środka ciała. Na spadku 0,7 koło nie trafia od 0,85 m od środka, na spadku 1,13 (brzeg W-3) od 0,5 m. Garb i cios są spójne (24/24 przypadków sondy), ale koniec ciała jest dla auta niewidoczny. Tak było przed G-1196.
- Status: naprawione (10.12, #1558 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: ciało wzdłuż spadku 1,13: koło na każdym odcinku ciała daje garb i cios

### G-1197 Ślizg potrąconego wjeżdża po stromym brzegu bez limitu wzniosu
- Ważność: S4 · Zasięg: rzut potrąconego przy uskoku lub stromym brzegu (basen W-3, nabrzeże, krawężniki wysokie)
- Opis: Z weryfikacji G-1185 (v1537): ślizg rzutu trzyma ciało na podłodze bez limitu wzniosu (p.y = floor + LYING w strike-track.ts ok. l. 226), więc ciało wjeżdża po brzegu basenu W-3 2,5-3 m w górę na odcinku 1,5 m. Tak było też przed G-1185. Oczekiwane: stromy wznios (ściana) zatrzymuje albo odbija ciało jak krawędź.
- Status: naprawione (10.12, #1554 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: rzut z dna W-3 w stronę nabrzeża: ciało nie wznosi się ponad 0,5 m na metr ślizgu

### G-1200 Wysokość ciała ogłuszonego na rampie P-1 może brać grunt bez brył (GroundField) zamiast nawierzchni rampy
- Ważność: S3 · Zasięg: ciała ogłuszone ciosem albo strzałem na rampie P-1 i innych bryłach nad gruntem (podejrzenie)
- Opis: Z weryfikacji G-1196 (v1546), niesprawdzone: GroundField.heightAt leży pod rampą P-1 o 2,6-6 m niżej niż jej powierzchnia. Rzut autem kładzie ciało dobrze (sinkHeightAt), ale nie wiadomo, czy ogłuszenie ciosem albo strzałem przelicza wysokość przez sam GroundField. Jeśli tak, ciało wpada pod rampę, a od G-1196 auto przestaje je najeżdżać. Do potwierdzenia sondą (sonda weryfikatora na żywej symulacji w Alchemii się zawiesiła).
- Status: odrzucone (10.12, sonda łowcy): obalone. Cios i strzał nie ogłuszają w sim; takedown nie zmienia y (różnica z nawierzchnią rampy P-1 0,000 m, takedown-system.ts:144, :173); rzut autem ląduje na nawierzchni rampy (strike-run.ts:89 feetUnder, różnica 0,00); auto najeżdża ciało na rampie (koła 0-3, zdrowie 0), a ciało 2,5 m pod rampą nie jest najeżdżane (G-1196 działa). Poboczne, niezmierzone: crime-scenes.ts:85, street-scenes.ts:28,61 i micro-events.ts:44 stawiają ciała na heightAt bez brył; brak dowodu, że sceny trafiają na wiadukt albo rampę. Do rozważenia: przypadek rampy P-1 w run-over-level.test.ts; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: ciało ogłuszone ciosem i strzałem na rampie P-1 leży na nawierzchni rampy (|Δ| < 0,1 m), auto je najeżdża

### G-1198 Auto zjeżdżające przodem z uskoku przyjmuje krawędź w pudło między rzędami punktów nadwozia, obrót na koła przeciąga je przez uskok
- Ważność: S3 · Zasięg: auto na kołach zjeżdżające przodem z uskoku (krawędź tarasu, nabrzeże, rampa)
- Opis: Z G-1195: sedan w ugięciu statycznym, uskok 1,5 i 3 m, gaz 0,2-0,5 przez 1 s: krawędź uskoku w pudle 0,63-0,68 m (na main i po G-1195), bo rzędy punktów skidPoints są tylko z przodu, w środku i z tyłu (2,25 m); potem stepRighting (kinematyczny, bez kontaktów) przeciąga narożniki przez uskok na 0,14-0,57 m. Przy poprawce: skidPoints liczone raz na model (dziś 24-48 punktów w każdym podkroku), koszt gęstych punktów ok. +70 µs na auto na ziemi miasta (v1542).
- Status: naprawione (10.12, #1549 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: zjazd przodem z uskoku 1,5 i 3 m: krawędź w pudle < 0,3 m, narożniki w uskoku < 0,3 m, trzy kursy osobno

### G-1196 runOverLying zalicza najechanie leżącego bez sprawdzenia wysokości (auto na wiadukcie albo na tafli W-3 nad ciałem niżej)
- Ważność: S4 · Zasięg: każde leżące ciało pod pomostem albo na dnie W-3
- Opis: Z G-1185: lyingNear/runOverLying (run-over.ts) porównują tylko x,z; koło nad ciałem 1 m niżej (dno W-3) albo pod wiaduktem zalicza VehicleRanOverBody i cios. bumpyGround już pomija ciała ponad 0,5 m od podłogi koła. Z czytania kodu, niezmierzone.
- Status: naprawione (10.12, #1546 scalony); wcześniej: naprawiony w #1546 (380aab08): runOverLying pomija koło, którego podłoga (z mocowania sprężyny) leży ponad 0,5 m od podłogi ciała, ten sam próg co bumpyGround; test run-over-level.test.ts; weryfikacja PRZYJĘTE (v1546); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1195 Auto zsuwające się bokiem z uskoku bez podskoku wchodzi nadwoziem w uskok
- Ważność: S3 · Zasięg: auto na kołach stojące kołami jednej strony nad uskokiem (krawędź tarasu, nabrzeże, rampa)
- Opis: Znalezisko G-1168: vehicle-bank.test.ts (G-1158 rundy 4-5, auto zsuwające się bokiem z uskoku 3 m i 2,5 m) przechodzi tylko dzięki podskokowi ze startu newCar (sprężyny od zera, tłumik wyrzuca auto 0,46 m/s). Ze sprężynami w ugięciu statycznym nadwozie wchodzi w uskok na 0,54 m (3 m, krawędź 0,3 m) i 0,45 m (2,5 m, krawędź 0,9 m, z kierowcą), próg 0,3 m. Po naprawie newCar może startować w ugięciu statycznym (reszta G-1168).
- Status: naprawione (10.12, #1542 scalony); wcześniej: w naprawie (fix/g1195-auto-w-uskoku); wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: vehicle-bank side-tip z newCar w ugięciu statycznym (kompresja kół = staticSag): intoStep < 0,3 m, lowest > -drop

### G-1194 Ekran drona reklamowego wisi bez połączenia z kadłubem
- Ważność: S4 · Zasięg: drony reklamowe, wszystkie LOD
- Opis: Słupki ekranu drona reklamowego kończą się na 2,19 m, a spód płatowca nad nimi jest na 2,72-2,74 m (przerwa ok. 53 cm, model z bliska, tools/city_drones.py gear). W boxDrone (daleko i bez pliku) ekran nie ma słupków, a do dna kadłuba brakuje ok. 39 cm. Znalezisko przy G-1163 (PR #1527); poprawka jak tam: punkt zaczepienia szukany promieniami (hanger_top). Test: jak drone-parcel.test.ts, słupki sięgają spodu kadłuba ±1 cm na każdym LOD.
- Status: naprawione (10.12, #1539 scalony); wcześniej: w PR #1539 (słupki ekranu do gniazda szukanego promieniami, glb przebudowany, boxDrone ze słupkami; test drone-screen.test.ts; v1539 PRZYJĘTE); wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1165 barrier-models pada po metro-roof-plain w tym samym wątku vitest
- Ważność: S4 · Zasięg: testy engine, wspólny wątek vitest bez izolacji (pnpm test:rerun engine app)
- Opis: metro-roof-plain.test.ts mockuje @seki/sim; w tym samym wątku platform-view, platform-plan i pavilion-bake wczytują się pod mockiem i zostają w pamięci modułów, więc barrier-models.test.ts uruchomiony po nim pada na METRO_ENTRANCES read in the rain's roof check. Odtworzone wymuszoną kolejnością na gałęzi B3c2b i na plikach sim z main fb09f615; osobno oba pliki zielone. Wynik zależy od rozkładu plików na wątki. Test: packages/engine/test/metro-roof-plain.test.ts.
- Status: naprawione (10.12, #1531 scalony); wcześniej: w PR #1531; wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1185 Potrącony wpadający do basenu W-3 ląduje, ślizga się i wstaje na tafli
- Ważność: S4 · Zasięg: basen W-3 (x 2505..2595, z 452..480), każdy potrącony wyrzucony nad taflę
- Opis: strikeWorld.floor (strike.ts) to driveHeightAt, który nad basenem daje lustro -30,6 (G-1141), więc tor rzutu ląduje i ślizga się po wodzie z tarciem jezdni; feetUnder (strike-run.ts) zostawia podłogę, gdy grunt jest ponad 0,3 m niżej, więc pieszy wstaje na tafli 1 m nad dnem -31,6. Sonda (G-1157): pieszy z (2503, 460) potrącony na wschód 40 km/h, ziarna 1..3, spoczynek x 2513,5..2515,5, stoi na -30,60. Po #1509 pas ok. 1–1,5 × 23 m przy x 2507..2508 doszedł (v1509). Decyzja użytkownika 10.12: ciało tonie (floor bez otwartej wody: rzut opada na dno, żywy wstaje po pas w wodzie); wariant z pływaniem po tafli odrzucony.
- Status: naprawione (10.12, #1537 scalony); wcześniej: w PR #1537 (podłoga rzutu sinkHeightAt bez otwartej wody, ciało tonie do dna -31,56, żywy wstaje po pas; test strike-water.test.ts); wcześniej: potwierdzone (decyzja użytkownika 10.12: tonie); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1168 Auto postawione na groundY podskakuje na starcie z pochyleniem 0,3-0,5 rad
- Ważność: S4 · Zasięg: testy i miejsca stawiające auto newCar na terenie pod nawierzchnią (player-car-p1-ramp place)
- Opis: newCar na groundY zamiast driveHeightAt: auto startuje pod nawierzchnią, sprężyny wyrzucają je (v.y 2 m/s, pitch 0,49 rad na main); wynik testów z takim startem zależy od podskoku. Znalezisko G-1158.
- Status: naprawione (10.12, #1534 scalony); wcześniej: w PR #1534 (carOn na driveHeightAt w płaszczyźnie podłogi, sprężyny w ugięciu statycznym; addCar i testy w mieście); wcześniej: w naprawie; wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1163 Wieszak paczki drona kuriera nie sięga kadłuba
- Ważność: S4 · Zasięg: drony kurierskie (delivery), wszystkie LOD
- Opis: Wieszak paczki kończy się 12-24 cm pod kadłubem, paczka wisi w powietrzu bez połączenia. Znalezisko przy naprawie G-1155 (PR #1480), tools/city_drones.py.
- Status: naprawione (10.12, #1527 scalony); wcześniej: w PR #1527; wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1162 Siedzący NPC na ławce i w trawie na stołku-skrzynce
- Ważność: S3 · Zasięg: siedzący przechodnie na zewnątrz: ławki (np. Krakowskie, Plac Litewski), punkt (62, -31) w trawie
- Opis: Pod postacią siedzącą na ławce widać stołek-skrzynkę, a przy (62, -31) postać siedzi na samym stołku w trawie. Przyczyna wg G-1154: renderer dokłada rekwizyt z propsOf("sit"), a seat: "scene" ustawia się tylko w metrze. Zrzut użytkownika z G-1154 i zrzuty scratchpad g1154-shots (lawka-118, lawka-62).
- Status: naprawione (10.12, #1524 scalony); wcześniej: w PR #1524; wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1191 Unit test time czerwony na main: loot, contract-raid, kairos-traffic, content-culling-near ponad 75% limitu
- Ważność: S4 · Zasięg: CI, kontrola Unit test time na main i każdym PR z testami sim
- Opis: Main 6beb3289 (#1511): loot „bag disappears after 300 s” 19,6 s, contract-raid raid_east 16,0 s, kairos-traffic „hour's number of cars” 17,0 s; #1513 71eeb835: content-culling-near byLane 16,4 s w tempie main. Żaden nie rośnie wobec mediany main (brak w raporcie wzrostów), więc to testy od dawna przy progu 75% limitu 20 s, nie skutek jednej zmiany. Do ustalenia profilem (ADR-0083), co kosztuje, albo wyjątek z uzasadnieniem w tools/test-time/src/exceptions.ts.
- Status: naprawione (10.12, #1526 scalony); wcześniej: w PR #1526; wcześniej: w naprawie (polecenie użytkownika 10.12); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1166 E2E na krawędzi limitu 90 s: start TPP w npr-perf i touch layout w smoke-play
- Ważność: S4 · Zasięg: CI E2E, wolniejsze runnery (tempo ok. 1,45)
- Opis: Na main 2603a383 smoke-play „touch layout keeps the weapon strip off the pad and the minimap” trwa 1,2 min przy limicie 90 s. Na #1478 (693112c3, runner ok. 1,45× wolniejszy: fpp-hands 5,1 min wobec 3,5) padł na boundingBox po 90 s, a beforeAll grupy „the city in TPP” (startTpp ?seed=3&models=off, waitForPlay 90 s) przekroczył 90 s; oba przeszły w ponowieniu, ponowienia wypchnęły shard 1 ponad limit joba 25 min. Lokalnie pod obciążeniem ok. 18 ten sam beforeAll nie doszedł do pomiaru (raport G-1155). Do ustalenia przyczyna czasu startu (ślad), bez podnoszenia limitów (ADR-0046).
- Status: naprawione (10.12, #1519 scalony); wcześniej: w PR #1519; wcześniej: zgłoszone
- Pakiet właściciela: e2e (QA)

### G-1164 Radiowóz zablokowany przez gracza na pasie znika w pierwszej klatce, gdy spojrzy w bok
- Ważność: S4 · Zasięg: gracz albo ciało na pasie przed radiowozem na wezwaniu, gracz patrzy dłużej niż 6 s, potem odwraca kamerę
- Opis: police-call-system.ts:233-236: licznik stuck rośnie podczas patrzenia, przy pierwszym kroku bez wzroku jednostka traci ciało i przez 5 s przejeżdża przez miejsce gracza; po powrocie wzroku pusty pas 6 m przed nią, auto wraca 40 m za nią. Ruch w tej sytuacji objeżdża gracza (PASS_AFTER). Propozycja: 1-2 s bez wzroku przed trybem bez ciała albo objazd jak w ruchu. Sonda weryfikatora v1477b (ziarna 3, 5, 9). PR #1477.
- Status: naprawione (10.12, #1511 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1187 RESYNC ruchu skacze w stojące auto gracza
- Ważność: S3 · Zasięg: auto gracza zostawione na pasie ruchu poza wzrokiem gracza
- Opis: Raport B3c5a (10.12): freeFor i clearOfBodies (traffic-system.ts, drive) nie widzą bytów car: furgonetka 3001608, trasa 50, ziarno 3 (gałąź feat/mapa-kafle-b3c5): s 92,4 -> 132,5 w jednym kroku, w auto gracza; admit niesprawdzony
- Status: naprawione (10.12, #1514 scalony); wcześniej: w PR #1514; wcześniej: zgłoszone
- Pakiet właściciela: sim
- Test przyjęcia: auto ruchu nie ląduje skokiem RESYNC w aucie gracza (traffic-player-car z ziarnem 3)

### G-1157 Ujście basenu W-3: woda OSM i teren ok. 0,6 m pod lustrem basenu, uskok tafli na x 2508
- Ważność: S4 · Zasięg: basen W-3, ujście x 2506..2508, z 468..480
- Opis: Woda OSM w ujściu leży na terenie 0..0,57 m pod lustrem basenu (W3_WATER_Y -30,6): x 2507,5 z 470 teren -31,20, jazda -31,17, x 2508 tafla -30,60; x 2507 z 471..477 jazda -31,00..-31,17. Na rysunku uskok wody, w jeździe uskok 0,57 m na krawędzi bloku (od G-1141, #1470). Rzeka na zachód (x 2500..2505) leży -30,5..-30,2, więc w ujściu jest rynna. Przy okazji (v1470, niesprawdzone w grze): potrącony, który wpadnie do basenu, ląduje i wstaje na tafli, bo feetUnder w strike-run.ts zostawia taflę, gdy dno jest ponad 0,3 m niżej.
- Status: naprawione (10.12, #1509 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1176 Światła drona tylko w dół: z dachów niewidoczne
- Ważność: S4 · Zasięg: drony patrolu i reklamowe nad ulicą (47-56 m), widok z dachu albo wyżej niż dron
- Opis: Weryfikacja #1480 (k1480c): po G-1155 wszystkie lampy drona patrzą w dół, brak górnego beacona (lotnictwo ma górny i dolny), więc gracz wyżej niż dron nie widzi świateł pozycyjnych. Decyzja użytkownika 9.12: dodać górny beacon (docs/decyzje.md). Poboczne: wybór stopy dla pasków reklamy pozwala przesunąć pasek wzdłuż ekranu bez czerwonego testu (sprzed G-1155)
- Status: naprawione (10.12, #1506 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine (drones), tools/city_drones.py
- Test przyjęcia: drone-lights.test.ts: dron ma co najmniej jedno światło widoczne z góry (soczewka patrzy w górę)

### G-1167 Auto na kołach dachuje przy pełnym hamowaniu na rampie P-1 i przewrócone przenika pod rampę
- Ważność: S3 · Zasięg: rampa P-1 (x 411..417, start z -20 przy gazie 0,8-1); każde auto na boku albo dachu
- Opis: Przegląd 50 startów jak w player-car-p1-ramp: main 7/50, z poprawką G-1158 (runda 1) 3/50 kończy pod rampą (sink 2,9-4,6 m). Przy 17 m/s pełne hamowanie, obrót, dachowanie (roll -1,4), auto na boku przenika, bo poza kołami i podłogą nie ma kontaktu z ziemią. Rozwiązanie wg decyzji 6.12 (przewrócone auto): w PR G-1158 runda 2.
- Status: naprawione (10.12, #1492 scalony); wcześniej: w naprawie
- Pakiet właściciela: sim

### G-1158 Auto na kołach wjeżdżające w stromy brzeg basenu W-3 przenika pod teren
- Ważność: S3 · Zasięg: basen W-3, brzeg północny z 478..480; każdy stok terenu ponad 0,5 m na długości koła
- Opis: Sedan jadący na północ z basenu (x 2550, z 466..470, gaz 0,6..1) wjeżdża w brzeg (teren -31,06 -> -28,9 na 2 m) i spada pod mapę: na main y -67..-90 przy podłodze -29, z G-1141 y -42..-64. groundHit (suspension.ts) odrzuca trafienie, gdy grunt jest ponad 0,5 m nad mocowaniem koła (t < -0,5), więc koła tracą kontakt; ratuje dopiero catchFallen. Na main i z poprawką G-1141 (znalezione przy weryfikacji v1470).
- Status: naprawione (10.12, #1492 scalony); wcześniej: zgłoszone
- Pakiet właściciela: sim

### G-1155 Diody drona wiszą obok modelu jako kwadraty i nie błyskają
- Ważność: S3 · Zasięg: drony w całym mieście (zrzut użytkownika 6.12: Krakowskie Przedmieście, dron z czerwonym pancerzem)
- Opis: Zgłoszenie użytkownika 6.12 z telefonu (zrzut docs/img/zgloszenia/dron-diody-6-12.jpg): światła drona (zielone i czerwone diody) są osobnymi kwadratami odsuniętymi od bryły, a nie częścią modelu, i świecą stale. Oczekiwane: diody wkomponowane w model (w ramiona i obudowę silników, kadłub), światła pozycyjne błyskają (lotnictwo: stałe czerwone i zielone na burtach plus białe lub czerwone błyski antykolizyjne). Dziś drone-lenses.ts wycina światła modelu i rysuje je jako soczewki, a błyska tylko pasek patrolu; światła na wentylatorach są stałe. Do sprawdzenia: przesunięcie soczewek względem bryły (skala, LOD blisko i daleko, model tools/city_drones.py). Test przyjęcia: każda soczewka leży na powierzchni swojej części modelu (odległość od siatki poniżej kilku cm), światła antykolizyjne błyskają (test fazy w czasie), zrzut drona blisko i z ulicy przed i po.
- Status: naprawione (9.12, #1480 scalony); wcześniej: w PR #1480; wcześniej: zgłoszone
- Pakiet właściciela: engine

### G-1154 NPC chodzą i siedzą na ławkach z ręką podniesioną do twarzy
- Ważność: S3 · Zasięg: całe miasto, tłum na telefonie (zrzut użytkownika 6.12: deptak przy klinice, Plac Litewski)
- Opis: Zgłoszenie użytkownika 6.12 z telefonu (zrzut docs/img/zgloszenia/reka-w-gorze-deptak-6-12.jpg): postacie tłumu idą i siedzą na ławkach z jedną ręką podniesioną przy twarzy, jakby trzymały telefon albo papierosa, także gdy nie wykonują czynności. Podobne do G-731 (archiwum, #711: proceduralne pozy lean, phone i smoke na modelach VRM zastąpione klipami Mixamo), więc możliwa regresja albo poza czynności (phone, smoke) nakładana na chód i siad na ławce. Do ustalenia: które czynności i modele, czy ręka zostaje po końcu czynności. Test przyjęcia: test renderera, że postać w chodzie i w siadzie na ławce bez czynności nie ma dłoni nad barkiem ani przy twarzy (na modelach z manifestu), zrzut tłumu przed i po.
- Status: naprawione (6.12, #1478 scalony); wcześniej: w PR #1478; wcześniej: w naprawie, zgłoszone
- Pakiet właściciela: engine

### G-1141 Radiowóz nad basenem W-3 wisi pod lustrem wody (dno zamiast lustra w driveHeightAt)
- Ważność: S3 · Zasięg: basen W-3, Nabrzeże
- Opis: driveHeightAt nad blokiem wody basenu W-3 daje dno wykopu (-31,56 m), a nie lustro (-30,6 m); gondole radiowozu wisiałyby ok. 0,36 m pod lustrem, waterAt nie widzi wody (ADR-0116, notatka etapu 1). Od etapu 3 gracz może prowadzić radiowóz.
- Status: naprawione (6.12, #1470 scalony); wcześniej: w naprawie; wcześniej: nowy
- Pakiet właściciela: sim

### G-1143 Brak kontroli skanu: auto z fizyką postawione przez treść na pasie drogi
- Ważność: S4 · Zasięg: skan glitchy, całe miasto
- Opis: Propozycja kuratora k1440: rodzaj static-car-on-lane w tools/glitch-scan; obrys auta z fizyką postawionego na stałe przez treść gry nachodzi na pas drogi dla aut z OSM (także bez nazwy; pas = oś ± lanes × 3,25/2 albo szerokość BDOT10k), wyjątki: parkingi z mapy i drogi parking:*. Dziś 0 miejsc (radiowóz przeniesiony na parking w #1440), na łącznicy w40052407 był 1.
- Status: naprawione (6.12, #1469 scalony); wcześniej: w naprawie; wcześniej: nowy
- Pakiet właściciela: tools

### G-1147 Ruch off wyłącza patrole Tessenu i reakcję na widok gracza
- Ważność: S4 · Zasięg: ustawienie gęstości ruchu off (TRAFFIC_RANGE.off radius 0), po PR #1444
- Opis: Patrole jadą tylko w zasięgu ruchu; przy off nie ma ich wcale, więc heat od widoku patrolu (ADR-0116 §5 pkt 2) zależy od ustawienia wydajności. Do decyzji w ADR (v1444).
- Status: naprawione (6.12, #1457 scalony); wcześniej: w PR; wcześniej: zgłoszone
- Pakiet właściciela: sim
- 6.12, decyzja użytkownika („Tak, mają jeździć”, docs/decyzje.md): patrole jeżdżą także przy ruchu off; poprawka po scaleniu #1444, osobny PR.
- 6.12, poprawka (fix/g1147-patrole-ruch-off): ruch prowadzi patrol w stałym promieniu PATROL_RADIUS 260 m przy każdej gęstości (AI LOD z osobnym zasięgiem dla aktorów fabularnych, ADR-0116 dopisek do etapu 4); test sim/test/police-patrol (ziarna 3, 5, 9) pada bez poprawki: przy off 0 m jazdy i brak heat, z nią jazda pasem i heat 1 po tylu krokach co przy pełnym ruchu.

### G-1129 Wysiadanie z auta przesuwa kamerę całkiem na bok
- Ważność: S2 · Zasięg: każde wysiadanie Seki z auta (ADR-0097), kamera TPP po wyjściu
- Opis: Zgłoszenie użytkownika 6.12: wysiadanie z samochodu wciąż psuje kamerę, przesuwa ją całkiem na bok. Wcześniej #906 (kamera wraca do tej sprzed wsiadania) i #869; od tego czasu doszło płynne wysiadanie (drzwi, animacja wyjścia) i zbliżenia na wygląd (#1347). Do ustalenia: odtworzenie w teście sesji (wysiadanie, pozycja i kierunek kamery względem Seki po wyjściu), czy przyczyną jest kąt kamery zapamiętany przy wsiadaniu, przejście kamery pościgu (car-chase.ts) w TPP, czy pozycja Seki przy drzwiach.
- Status: naprawione (6.12, 1431 scalony); wcześniej: w PR #1431 (6.12); wcześniej: w naprawie (6.12, gałąź fix/g1129-kamera-wysiadanie); wcześniej: zgłoszone (6.12, użytkownik)
- Pakiet właściciela: packages/engine (camera/camera-rig.ts, camera/car-chase.ts), packages/app (sterowanie kamerą przy wysiadaniu)
- Test przyjęcia: test sesji: po wysiadaniu kamera stoi za Seki w odległości TPP, bez przesunięcia w bok; pada na main
- Przyczyna (6.12): klip wyjścia (`poseAtCar`) wynosi biodra na ciele rigu (`rig.body.position.x`) do 1,9 m za drzwi, a pieszo nic nie ustawia x ciała wprost (`body-pose.ts` dokłada tylko przyrost przesunięcia). Figura stała ok. 1,9 m w lewo od pozycji symulacji, a kamera TPP szła za pozycją symulacji: wyglądało, jakby kamera uciekła w bok. Odtworzone sondą e2e (wyjście lewymi drzwiami przez klip; wyjście prawą stroną bez klipu nie ma błędu). Wyciągnięty z auta kierowca zostawał 0,1 m obok. Test: `packages/engine/test/car-leave-pose.test.ts`.
- Dowód przyjęcia (6.12): test figury w engine (car-leave-pose.test.ts) zamiast testu sesji kamery, bo kamera stała poprawnie (0,55 m w prawo, 2,2 m za Seki); przesunięta była figura. Zrzut przed i po sondą e2e w PR #1431.

### G-1119 Pasażerowie metra bez broni w pozie z dobytą bronią
- Ważność: S3 · Zasięg: każdy przejazd metrem
- Opis: Znalezisko przy starcie bez broni (feat/start-bez-broni): postacie w wagonie (metro-ride.ts, wygląd NO_WEAPONS) stoją w pozie trzymania broni bez broni w dłoni. Do zrobienia razem z obsadą generatora scen metra albo osobno.
- Status: naprawione (6.12, 1416 scalony); wcześniej: w PR (feat/metro-etap2); wcześniej: nowe
- Pakiet właściciela: engine
- Test przyjęcia: zrzut wagonu: pasażer bez broni w pozie bez broni

### G-1126 Czerwone kałuże deszczu wyglądają jak krew
- Ważność: S2 · Zasięg: kałuże i stojąca woda na ulicach w deszczu (ADR-0084, ADR-0112), zwłaszcza nocą przy czerwonych neonach
- Opis: Zgłoszenie użytkownika 5.12: kałuże deszczu mają czerwony kolor i wyglądają jak plamy krwi, co myli z walką i ranami. Odcień dzielnicy wetTint jest prawie biały (district-palette.ts, mnożnik 0,2 albedo w toon-shader.ts:372), więc czerwień idzie najpewniej z odbicia sondy mokrego asfaltu (neony i szyldy, toon-shader.ts:410-436) albo z innego źródła (krew z walki ADR-0075, znaczniki). Do ustalenia zrzutem i pomiarem koloru: która składowa daje czerwień, w jakich dzielnicach i porach. Kierunek: woda pokazuje odbicie z jasnym brzegiem i połyskiem, nasycenie odbicia ograniczone w ciemnej plamie, kolor kałuży nie wchodzi w odcienie krwi (hue i jasność), krew zostaje rozpoznawalna (inny kształt i matowa)
- Status: naprawione (6.12, 1418 scalony); wcześniej: w PR (fix/g1126-kaluze); wcześniej: zgłoszone (5.12, użytkownik)
- Pakiet właściciela: packages/engine (npr/toon-shader.ts, npr/water-mask.ts, npr/toon-wet-ground.ts)
- 5.12, orkiestrator: przyczyna potwierdzona zrzutami (High czerwone, Low i High bez odbicia sondy czarne): odbicie sondy cięte o 0,18 i kwantyzowane w 6 stopniach osobno na każdym kanale zamieniało ciepłą poświatę nieba (0,40; 0,25; 0,20) w czystą czerwień (1/6; 0; 0). Poprawka: próg i stopnie na jasności (max kanałów), barwa jako proporcja kanałów, słabe odbicie szare (npr/wet-reflection.ts)

### G-1122 Latarnia na linii murku przerywa murek zamiast stać na nim krótsza (schody pod zamkiem)
- Ważność: S3 · Zasięg: każda latarnia z OSM albo reguł, która wypada na linii niskiego murku (balustrady schodów, murki oporowe, ogrodzenia murowane); zgłoszony przykład: schody pod Zamkiem Lubelskim
- Opis: Zgłoszenie użytkownika 5.12 ze zdjęciem schodów pod zamkiem: gdy latarnia stoi na drodze murku, w grze latarnia ma pierwszeństwo (murek ustępuje albo latarnia stoi w nim). W prawdziwym Lublinie w takim miejscu latarnia jest krótsza i stoi na murku (cokół na balustradzie schodów, słup niższy niż latarni na chodniku). Reguła użytkownika: jeśli latarnia wypada na murku, murek idzie ciągle, a latarnia staje na jego koronie w krótszej wersji (wysokość słupa pomniejszona o wysokość murku albo osobny wariant „na murku”, z cokołem). Do ustalenia przy naprawie: gdzie dziś rozstrzyga się spotkanie latarni i murku (tools/osm-import props-gen i barriers, treść lublin, engine mapcity), próg „niski murek” (np. do ok. 1,2 m) i co z murem wyższym (latarnia obok, nie na).
- Status: naprawione (5.12, 1408 scalony); wcześniej: w PR #1408 (fix/latarnia-na-murku); wcześniej: przyjęte do naprawy (decyzja użytkownika 5.12); kolejka slotu ogólnego po G-1120
- Pakiet właściciela: tools/osm-import (props), engine mapcity (model latarni), przegląd topography-curator
- Test przyjęcia: test importu: latarnia na linii niskiego murku stoi na jego koronie, murek bez przerwy, słup krótszy o wysokość murku; skan glitchy: nowa kontrola „latarnia w murku” z bazą, która tylko spada; zrzut schodów pod zamkiem przed i po
- (runda 2, #1408) Podstawa latarni na murku to filar balustrady w materiale murku od ziemi (0,04 m poza lico, czapa 0,05 m, wierzch 0,2 m nad koroną i 0,1 m nad najwyższą koroną pod filarem), latarnia bez własnego postumentu; mury miejskie i fundamenty Fary poza regułą. Skan: lamp-plinth-overhang 5 -> 0, lamp-on-monument-wall 0, lamp-near-low-wall baza 2 (grobla Zamkowej, T-232).

### G-1120 Hebi poza trasą atakują nieuzbrojoną Seki przed rozmową z Kaito
- Ważność: S3 · Zasięg: nowa gra po #1393 (start bez broni), przed met_fixer, tylko gdy gracz sam podejdzie
- Opis: Pomiar agenta pistoletu (ziarno 77): kurier i ochroniarz m0 (DISTRICT_M0_ACTORS, podwórko za myjnią, 84 m na NE od kliniki) mają agresję 17 m, z 8 m strzelają (16 pkt w 4 s), 3 m przez 10 s to ok. 52 HP. hebi-lookout przy Alchemii (ok. 185 m) tak samo (42 pkt z 6 m w 10 s). Członkowie terytoriów Hebi tolerują nową Seki. Trasa z kliniki do Neon Koi (35 m na S) ich nie mija. Warianty: (a) obecność pary po met_fixer (ADR-0023), ok. 50 plików testów, bo testy używają pary jako wroga od startu; (b) reguła AI: Hebi spoza terytorium nie zaczyna walki z nieuzbrojoną Seki przed met_fixer; (c) zostawić.
- Status: naprawione (5.12, 1402 scalony); wcześniej: w PR #1402; wcześniej: w naprawie: reguła AI na gałęzi fix/hebi-wobec-nieuzbrojonej (Hebi spoza terytorium oszczędzają Seki bez broni palnej przed met_fixer, do pierwszego ciosu); wcześniej: przyjęte do naprawy: wariant (b) reguła AI (decyzja użytkownika 5.12); kolejka slotu ogólnego po G-1116; wcześniej: do decyzji użytkownika
- Pakiet właściciela: sim (ai, content)
- Test przyjęcia: test sesji: nowa gra, Seki bez broni podchodzi na 3 m do kuriera m0 przed met_fixer i nie traci HP; po met_fixer walka jak dziś
- 5.12, decyzja użytkownika „Reguła w AI”: Hebi spoza swojego terytorium nie zaczynają walki z nieuzbrojoną Seki przed met_fixer (najwyżej ostrzegają); obejmuje parę m0 i hebi-lookout przy Alchemii. Odrzucone: obecność pary po met_fixer, zostawić. Osobny PR w packages/sim/src/systems/ai po scaleniu #1393.

### G-1116 Podsumowanie zlecenia dopiero po wyjściu z rozmowy, po nowym zleceniu
- Ważność: S3 · Zasięg: każda wypłata zlecenia z tablicy u Kaito, Hany i Genzō
- Opis: DebriefCard (packages/ui/src/hud/contract-card.tsx) pokazuje się tylko poza rozmową (shown = debrief !== null && !talking), a ink po complete_contract() w contract_payday (m0.ink, także m4-doki.ink, m4-targ.ink) przechodzi do contract_offer i menu. Gracz może wziąć następne zlecenie, zanim zobaczy podsumowanie poprzedniego. Oczekiwane (zgłoszenie użytkownika 5.12): karta w chwili wypłaty, nad rozmową, rozmowa czeka do zamknięcia karty.
- Status: naprawione (5.12, #1398 scalony); wcześniej: w PR (gałąź fix/podsumowanie-w-rozmowie); wcześniej: w naprawie (gałąź fix/podsumowanie-w-rozmowie, po pistolecie od Kaito)
- Pakiet właściciela: ui, app
- Test przyjęcia: test komponentu i test sesji: karta widoczna w trakcie rozmowy zaraz po complete_contract, wybory zablokowane do jej zamknięcia
- 5.12: karta w chwili wypłaty nad rozmową (warstwa modalna), wybory i pożegnanie zablokowane do zamknięcia (UI + DialogueController), w rozmowie bez zamknięcia po 15 s; ink bez zmian. Poza rozmową pad nie zamyka karty (feedPadMenu przy inControl nie wysyła Enter), zachowanie sprzed zmiany.

### G-1095 FIGURE_HEIGHT kamery 1,85 m po zmniejszeniu Seki do 1,68 m
- Ważność: S4 · Zasięg: kamera TPP i kolizje kamery z sufitem
- Opis: Weryfikator PR #1315 (3.12): camera-rig.ts:34 FIGURE_HEIGHT 1,85 m, Seki od 3.12 ma 1,68 m (skala 1,04). Kamera liczy prześwit nad postacią o 17 cm za wysoko; skutki do pomiaru (ciasne wnętrza, kadr TPP). Razem z EYE_HEIGHT w sim (osobny PR, ADR).
- Status: naprawione (4.12, 1326 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine (camera)
- Test przyjęcia: test kamery: prześwit liczony od wysokości modelu Seki
- 3.12, gałąź feat/oczy-seki: FIGURE_HEIGHT 1,68 m i FIGURE_CROUCHED 1,30 m w body-fade.ts (model Seki 1,678 i 1,300 m), oczy gracza w sim 1,50 i 1,13 m (model 1,504 i 1,126 m), NPC bez zmian 1,62 i 1,14 m; test przyjęcia engine seki-eyes.test.ts (pada na 1,85 m: postać 17,2 cm nad modelem, prześwit nad głową). ADR-0097, sekcja „Oczy Seki”.

### G-1097 Uciekający omijają przechodniów tła, których zapis nie trzyma
- Ważność: S3 · Zasięg: zapis i wczytanie w trakcie ucieczki cywila obok przechodnia tła
- Opis: standingNear (flee-pursuit.ts) liczy stojących przechodniów tła (ADR-0040). Nie ma ich w zapisie, a gra wczytana stawia ich kilka cm dalej, więc uciekający idzie inną drogą: save-load-crowd-panic, ziarno 9, krok 412 (hash 72cc8654 wobec 12bdae25), odsłonięte przez oczy Seki na 1,50 m (feat/oczy-seki).
- Status: naprawione (4.12, 1322 scalony); wcześniej: w naprawie (fix/uciekajacy-przechodnie)
- Pakiet właściciela: sim (systems/ai)
- Test przyjęcia: flee-standing-passerby: przechodzień tła nie jest przeszkodą uciekającego; save-load-crowd-panic z oczami 1,50 m

### G-1093 Najwyższy z tłumu (1,92 m) za kierownicą przebija dach niskiego auta
- Ważność: S3 · Zasięg: każde niskie auto (sedan zbliżenia) z kierowcą wyglądu 4 (1,92 m), akt drive
- Opis: Wierzchołki po skinningu (car-seat-model, pomiar 3.12 przy PR #1315): czubek głowy do 1,035 m; gdy klip Driving odchyla głowę w tył, pod opadający dach (1,004–1,018 m), wychodzi do 2,3 cm ponad dach w chwilach 1,0–2,0 s. Wygląd 3 (1,84 m) i Seki mieszczą się. underRoof trzyma głowę 2 cm pod wysokością przy odchyleniu, ale wysokość ta dla 1,92 m jest już przy dachu.
- Status: naprawione (3.12, 1320 scalony); wcześniej: zgłoszone
- Pakiet właściciela: engine (renderer/clips)
- Test przyjęcia: car-seat-model: akt drive, wygląd 3 i 4, czubek głowy pod dachem w każdej chwili klipu
- Po #1315 (fotel 6,5% długości za środkiem, 3.12): w jeździe wyglądy 3 i 4 wychodzą do 3,1 i 3,2 cm ponad dach (wszystkie wierzchołki), wygląd 2 1,5 cm; Seki pod dachem. Decyzja użytkownika „Podział”: w osobnym zadaniu razem z nowym wpisem o górze drzwi.
- 3.12: decyzja użytkownika „w sportowych niscy”: kierowcy aut ulicznych z puli `driver` (tylko civilian.vrm, 1,59 m), PR feat/kierowcy-niscy; wpis do archiwum po teście wszystkich plików puli pod dachem (po #1315).
- 3.12: naprawione decyzją „w sportowych niscy” (#1319, pula driver) i poprawką wyciągania (#1315); test car-seat-model sprawdza każdy plik puli kierowców pod dachem w jeździe i przy wyciąganiu (pada, gdy pula kierowców = pula przechodniów: 3,2 cm).

### G-1084 Wsiadanie do auta: Seki zamiera przy drzwiach podczas porwania i przeskakuje do drzwi
- Ważność: S3 · Zasięg: każde wsiadanie (porwanie auta z ruchu, włamanie, własne auto) i wysiadanie
- Opis: Zgłoszenie użytkownika 3.12: przy porwaniu auta animacja się zawiesza, po czym nagle rusza, a kierowca jest wyrzucony poprawnie. Przyczyna: przy porwaniu bohaterka stała 1,5 s w jednej klatce klipu wsiadania (JACK_WAIT, 89 kroków), przy włamaniu 2,2 s (BREAK_IN_WAIT); do tego klip zaczynał się zawsze przy drzwiach, więc z miejsca, z którego wzięła auto (do 2,4 m od jego obrysu), przeskakiwała do drzwi (5,1 m w teście porwania), a po wysiadaniu stawała 0,74 m od miejsca, gdzie kończy ją klip.
- Status: naprawione (3.12, 1312 scalony); wcześniej: w PR #1312
- Pakiet właściciela: sim (vehicle-system, car-act, door-approach)
- Test przyjęcia: packages/sim/test/vehicle-carjack.test.ts („getting in and out without a freeze or a jump”)

### G-1083 Prompt interakcji znika po zamknięciu panelu i nie wraca, w aucie znika przycisk „Get out” na telefonie
- Ważność: S3 · Zasięg: szeroki (każdy prompt po każdym panelu, który chowa prompt: czekanie, menu postaci, telefon, breach; pieszo i w aucie) · Koszt: mały
- Opis: Panele aplikacji przy otwarciu ustawiają w HUD prompt: null, a interaction-system wysyła InteractionFocusChanged tylko przy zmianie fokusu (session.focusId/focusPrompt). Gdy fokus pod panelem się nie zmienił, po zamknięciu HUD zostaje bez promptu. W aucie (ADR-0097) znika „Get out”, a z nim przycisk „Use” na telefonie, jedyna droga wysiadania z dotyku (DriveControls nie ma innej); prompt wraca dopiero po ruszeniu powyżej 3 m/s i zatrzymaniu, czego gracz się nie domyśli. Na klawiaturze E działa bez promptu. Pieszo znika np. „Talk to Kaito” do odejścia i powrotu. Ten sam błąd ma „Stand up” z leżaka kina (PR #1310). Zgłoszone z weryfikacji PR #1310.
- Status: naprawione (3.12, 1311 scalony); wcześniej: w naprawie (gałąź fix/prompt-po-panelu)
- Pakiet właściciela: packages/app
- Test przyjęcia: packages/app/test/prompt-after-panel.test.ts: po zamknięciu czekania i menu postaci w aucie HUD znów pokazuje „Get out”, pieszo przy Kaito „Talk to Kaito”; pada bez poprawki
- Leżak kina (PR #1310 w main): packages/app/test/cinema-ticket-session.test.ts sprawdza „Stand up” po czekaniu i menu postaci w siedzeniu; pada bez poprawki.

### G-1063 Strona obejścia wroga zależy od parzystości identyfikatora: każda nowa treść w mieście zmienia walki W-3
- Ważność: S3 · Zasięg: wrogowie bez numeru posterunku (fale W-3, kontrakty bez security.n), cała gra
- Opis: PR #1250 (30.11): firstSide (packages/sim/src/systems/ai/ganger-walk.ts:75) bierze stronę pierwszego obejścia z id % 2. Trzy nowe identyfikatory z alokatora odwróciły parzystość wszystkiego po katalogu i mediana zdrowia w korytarzu S W-3 (w3-start-save-session, ziarna 75–79) spadła z 0,639 do 0,579 przy progu 0,6. Strona z hasza klucza (stała) daje na main też 0,579: próg przechodzi tylko przy jednym układzie stron. #1250 obchodzi to osobną pulą identyfikatorów przechodniów (PASSERBY_ID_BASE). Do decyzji: stała strona z klucza i przegląd balansu korytarza S albo progu z pomiaru obu układów.
- Status: naprawione (3.12, 1301 scalony); wcześniej: w naprawie (3.12, gałąź fix/g1063-strona-z-klucza); wcześniej: zgłoszone (30.11, #1250)
- Pakiet właściciela: packages/sim (systems/ai/ganger-walk.ts), balans W-3
- Test przyjęcia: w3-start-save-session korytarz S niezależny od przesunięcia identyfikatorów (np. +1 encja w katalogu)
- Decyzja użytkownika 3.12: wariant 1, strona obejścia ze stałego klucza wroga zamiast parzystości id; próg korytarza S w w3-start-save-session z pomiaru z zapasem (np. 0,55), bez zmiany korytarza. W kolejce przed pałką NPC.
- 3.12 (naprawiacz): strona pierwszego obejścia z klucza wroga (security.n, inaczej górny bit FNV-1a klucza treści). Korytarz S W-3, ziarna 75–79: mediana zdrowia 0,639 w obu układach identyfikatorów (wcześniej 0,639 / 0,579), wyniki co do ziarna te same; próg 0,55. Złoty hash determinism bez zmian.
- 3.12: weryfikator #1301 NIE PRZYJĘTE dla górnego bitu FNV-1a (klucze jednej grupy różnią się ostatnią cyfrą, cała załoga i fala szły w jedną stronę). Poprawione: parzystość numeru z końca klucza (-g<n>, -w<n>, -<n>), klucz bez numeru przez hasz z finalizatorem fmix32. Korytarz S ziarna 75–79: 0,729/0,639/0,639/0,579/0,579 jak na main, mediana 0,639, identycznie z przesuniętymi id. Złoty hash podłogi ad166038 → 319fc2dc.

### G-1081 Na Ruskiej 55 m na zachód od Lwowskiej łuk trasy 76 jedzie pod prąd po pasie trasy 77; dwa auta naprzeciw siebie stają na stałe
- Ważność: S3 · Zasięg: Ruska ok. (1000–1034; 461–464), poranny szczyt; zakleszczenie na ziarnach 5, 8 i 9 z 2–9 (w teście przyjęcia 8 i 9, plus 10 jako straż G-999) (minuta testu traffic-junction-drive), auta stoją do końca minuty i dalej
- Opis: Łuk trasy 76 (id Podzamcze#111:1>Ruska#113:1~Podzamcze#120:b>…, arcs s 194,3–224,1) prowadzi na zachód od końca Ruska#113:1 w (1033,7; 461,4) do początku Podzamcze#120 w (1004,4; 463,8), 30 m wzdłuż ulicy, o 0,3–0,7 m od pasu trasy 77 (Ruska#112:1>Lwowska…, start (1000,0; 463,8), na wschód). Auto trasy 77 na s ≈ 26 i auto trasy 76 na s ≈ 194 stają nos w nos 7,5 m od siebie (giveWayToBody dla ruchu z naprzeciwka: każde czeka na drugie) i stoją całą minutę; za nimi kolejka trasy 76. Na ziarnie 9: 3 auta, 144 s z 207 s postoju w teście; ziarno 8 z graczem poza jezdnią 175 s. Znalezisko przy ustalaniu przyczyny rozrzutu testu Ruskiej (decyzja użytkownika 3.12, wariant 1).
- Status: naprawione (3.12, 1299 scalony); wcześniej: w naprawie (fix/g1081-ruska-pod-prad); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (content/traffic.ts, traffic-junctions.ts, ADR-0055)
- Test przyjęcia: traffic-junction-drive: z graczem poza jezdnią ziarna 8, 9 i 10: żadne auto nie stoi dłużej niż 20 s, suma postoju do 20 auto-sekund, bez aut w jednym miejscu, do 5 zderzeń w promieniu 60 m
- Przyczyna (3.12): w węźle, gdzie Ruska rozchodzi się na dwie jezdnie (x = 1000), osie obu jezdni się zbiegają, a lewy pas każdej (1,6 m od osi) leżał na pasach drugiej; to samo na Podzamczu (1085; 600) i Turystycznej (2680; 375): 8 odcinków tras wzdłuż trasy z naprzeciwka bliżej niż 2 m. Poprawka (41a45cac): lewy pas zaczyna się i kończy tam, gdzie jezdnie się rozchodzą (traffic-sides.ts); 8 -> 0, z graczem obok jezdni ziarna 2-29 postój jednego auta ponad 20 s na 11 z 28 -> 1 z 28 (ziarno 14, inny zator na wjeździe na rondo Mohyły).

### G-1080 Podciągnięcie przechodzi przez przerwę w płocie lub barierce na krawędzi węższą niż ciało
- Ważność: S3 · Zasięg: płot albo barierka 1,2 m na krawędzi z przerwą 0,4–0,6 m (ciało 0,76 m); kąty 0,35–1,0 rad; jest tak na main przed G-1079
- Opis: crossesSolid (movement-system.ts) sprawdza tylko linię środka postaci, więc podciągnięcie przez przerwę węższą niż ciało przechodzi, a ciało wchodzi w płot do 0,34 m. Znalezisko weryfikatora #1289 (G-1079); nowych osiągalnych miejsc nie daje (za płot da się dojść innym kątem).
- Status: naprawione (3.12, 1291 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (movement-system)
- Naprawa (fix/g1080-przerwa-plot): droga podciągnięcia sprawdzana kołem ciała (swept circle co 0,1 m), nie linią środka; sztuczny przegląd 495->0 ciał w bryle, miasto P-1 102->0, podciągnięcia 1699->1598 (98 przez bryłę, 5 przypadków brzegowych: narożnik 1,6 cm, kabina windy P-1, pochyły krawężnik przy rampie P-1)

### G-1079 Brak podciągnięcia w narożniku przy ścianie bocznej, gdy postać biegnie pod kątem do krawędzi
- Ważność: S4 · Zasięg: narożnik krawędzi przy ścianie bocznej, kąt ok. 40° do krawędzi
- Opis: Po G-1076 (#1284) punkt celu podciągnięcia wypada w ścianie bocznej i roomOnLedge od razu odrzuca, zamiast przesunąć cel wzdłuż krawędzi; po stronie postaci jest miejsce. Ustawienie się prosto do krawędzi wystarcza. Znalezisko weryfikatora #1284.
- Status: naprawione (3.12, 1289 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (movement-system)
- 3.12 naprawa (#1289): cel podciągnięcia odcięty ścianą boczną przechodzi na krawędź naprzeciw postaci (sideInTheWay, wzorzec mantle check wzdłuż normalnej jak w ALS), kontrole G-1076 bez zmian; test mantle.test.ts pada bez poprawki; narożnik P-1 0/4608. Drobiazgi S4 bez osobnych wpisów (polityka C przeglądu 1.12): wąska skrzynia 0,9–1,2 m pod kątem 0,7 rad bez podciągnięcia (cel poza blatem); w fazie przejścia ciało przez chwilę ociera się o koniec ściany na krawędzi do ok. 0,2 m (tak samo na main).

### G-1077 safestTurn nie działa dla strzałów: punkt strzału na wysokości wylotu lufy, mapa bezpieczeństwa poza piętrem
- Ważność: S3 · Zasięg: tłum spłoszony strzałem (każdy strzał gracza i NPC)
- Opis: Punkt strzału to wylot lufy ok. 1,4 m nad stopami; safetyFrom traktuje go jako inne piętro, więc mapa bezpieczeństwa nie powstaje i remis skosów (G-980) nie jest rozstrzygany dla ucieczek po strzale. Znalezisko etapu 1 ADR-0113 (flee-descent liczy zagrożenie do 2 m nad stopami jako to samo piętro).
- Status: naprawione (3.12, 1280 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- 3.12: nieaktualne po przełączeniu ucieczki (ADR-0113, #1280): safestTurn usunięty; flee-descent liczy zagrożenie do 2 m nad stopami biegacza (wylot lufy ok. 1,4 m) jako to samo piętro, więc tłum spłoszony strzałem schodzi po mapie bezpieczeństwa.

### G-1074 Attyka rampy P-1 Alchemii poniżej progu siatki GPS: trasa prowadzi nad wykopem rampy
- Ważność: S4 · Zasięg: trasa T1 ziarna 2 przy (418; 1…9), postoje 3–8 s
- Opis: Attyka rampy P-1 ma 1,05 m i segmenty po 1 m, poniżej progu wierzchu 1,5 m w siatce GPS (G-1071, walk-grid paintSolids), więc linia GPS idzie nad wykopem rampy i gracz przystaje przy attyce. Znalezisko naprawiacza G-1071.
- Status: naprawione (3.12, 1274 scalony); wcześniej: zgłoszone (T1, 1.12)
- Pakiet właściciela: packages/app (gps/walk-grid.ts)
- 1.12 G-1072 (#1274): siatka GPS blokuje teraz cięcia gruntu (paintCuts: wykopy, szyby schodów i wind), w tym wykop rampy P-1; trasa T1 ziarna 2 już nie prowadzi nad wykopem. Sprawdzić przy następnym pomiarze T1, czy postoje przy attyce zniknęły, i wtedy zamknąć.
- 3.12 pomiar T1 ziarno 2 na main (po #1274 paintCuts): brak postojów przy attyce rampy P-1 (418; 1…9); zostają tylko krótkie postoje 3–4 s gdzie indziej (ławki deptaka 321,-89, 404,1, 365,-24, 531,-50). Naprawione przez blokadę cięć gruntu w siatce GPS (G-1072, #1274).

### G-1076 Postać przepchnięta przez cienką ścianę klatki schodowej P-1 krokiem w bok i skokiem
- Ważność: S3 · Zasięg: ściana klatki P-1 przy Alchemii, grubość 0,2 m: z (428,1; 22,4) na (426,6) i spadek na schody (y −4,5); do potwierdzenia w zwykłej grze
- Opis: Bot trasy T1 (ziarno 2, przed G-1072/paintCuts) utknięty przy ścianie klatki zrobił krok w bok i skok i przeszedł przez ścianę 0,2 m. Możliwe przenikanie przez cienkie bryły w kolizjach ruchu (znalezisko naprawiacza G-1072).
- Status: naprawione (2.12, 1284 scalony); wcześniej: zgłoszone (do potwierdzenia)
- Pakiet właściciela: packages/sim (ruch i kolizje)
- Potwierdzone w zwykłej grze: skok przy cokole pawilonu metra B, 176/4608 prób przegląd narożnika na main, 0 bez skoku. Przyczyna: podciągnięcie (ledgeAhead) kończyło się w bryle pawilonu albo w klinie 0,29 m przy ścianie domku klatki, rozpychanie wypychało przez ścianę 0,2 m. Poprawka (#1284): roomOnLedge + droga środka (crossesSolid); 0/4608 po, inne cienkie ściany 0/90; testy mantle.test.ts i app stair-house-wall.test.ts; złoty hash bez zmian.

### G-1075 GPS bez celu w trakcie dostawy do Hany
- Ważność: S3 · Zasięg: każde zlecenie delivery
- Opis: minimap: delivery nie ma znaczników target ani quest; gpsGoal null do oddania paczki (znalezisko naprawiacza G-1072)
- Status: naprawione (2.12, 1279 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/app
- 2.12 naprawa: entryTarget (app/quest-target.ts) daje dla trwającej dostawy postać Hany; minimapa i GPS biorą ją jak każdy znacznik quest (także z expectedSpot, gdy jej chunk śpi). Test m4-loop: trasa GPS „quest” po przyjęciu dostawy; bez poprawki pada (undefined).

### G-1073 Dalekie miejsce zlecenia bez znacznika celu i bez GPS do czasu wczytania chunka
- Ważność: S3 · Zasięg: zlecenia poza wczytanymi chunkami; T1 ziarno 2 (pod kładką, 382 m)
- Opis: minimap.ts bierze cele z encji świata; śpiący chunk nie ma encji, więc nie ma obszaru celu ani trasy GPS
- Status: naprawione (1.12, 1275 scalony); wcześniej: zgłoszone (T1, 1.12)
- Pakiet właściciela: packages/app
- 1.12 naprawa (fix/g1073-dalekie-zlecenie): minimapa i GPS biorą miejsce zlecenia z danych zlecenia (sim contractSiteSpot: przedmiot do zabrania albo terminal, Oyaji dla napadu, pierwszy posterunek), dopóki żaden cel zlecenia nie jest w świecie; trasa T1 ziarna 2: noga contract-site bez własnego znacznika bota (GPS 510 m). Test gps-session G-1073 (ziarna 2, 3, 6) i route-act-one.

### G-1072 GPS nie prowadzi do fixera po zabiciu celów zlecenia
- Ważność: S3 · Zasięg: każde zlecenie po Targets down; T1 ziarno 77/1/3
- Opis: gpsGoal (controllers/gps-controller.ts) prowadzi tylko do znacznika quest i obszaru target; po celach zlecenia cel to Kaito ze znacznikiem fixer, trasy brak (route-act-one: krok powrotu z własnym znacznikiem)
- Status: naprawione (1.12, 1274 scalony); wcześniej: zgłoszone (T1, 1.12)
- Pakiet właściciela: packages/app
- Poprawka (fix/g1072-gps-fixer): jeden selektor celu kroku (quest-target.ts): krok zadania wskazuje swoją postać, wykonane zlecenie (cleared) swojego zleceniodawcę (Kaito/Hana/Genzō); GPS bierze go jak znacznik quest. Test gps-session „G-1072” i quest-target; T1 ziarno 77/1/3: krok powrotu do Kaito bez własnego znacznika bota (route-act-one pilnuje).

### G-1071 Trasa GPS prowadzi przez szklany pawilon Alchemii: siatka chodzenia nie blokuje jego bryły
- Ważność: S3 · Zasięg: każda trasa GPS przez narożnik Bajkowskiego i Lubartowskiej (pawilon ADR-0074, ok. 423–436; -9…6); w teście T1 droga do zlecenia „pod kładką” (ziarno 2) z deptaka
- Opis: Siatka chodzenia GPS (ADR-0106, app/src/gps/walk-grid.ts) blokuje budynki z mapy i bryły gry o widoku block, a pawilon Alchemii (bryła z pryzm: trójkąt i aneks 424,5–428,5 × -3,5…1) jest w niej wolny (koszt 2 we wszystkich komórkach). Trasa do zlecenia pod kładką idzie z (427; -4) prosto na (467; 35) przez aneks; gracz idący za linią opiera się o ścianę aneksu (z = -3,5). Znalezione testem trasy T1 (packages/app/test/route-act-one.test.ts, it.fails): utknięcie 10 s w (427; -4).
- Status: naprawione (1.12, 1273 scalony); wcześniej: zgłoszone (T1, 1.12)
- Pakiet właściciela: packages/app (gps/walk-grid.ts)
- Test przyjęcia: route-act-one.test.ts: przypadek ziarna 2 przechodzi pieszo do końca aktu I (zdjąć it.fails); siatka blokuje komórki pawilonu
- Naprawa na fix/g1071-pawilon-gps (od feat/trasa-2h-t1): siatka chodzenia brała tylko bloki z chunk.props, a pawilon to pryzmy wśród chunk.rooms. Teraz siatka zajętości z geometrii kolizji symulacji (propEntity) ze wszystkich list strumienia (props, street, rooms, wejścia metra), bez brył ruchomych; blokuje część stojącą na gruncie (spód do STEP_HEIGHT nad gruntem, wierzch od 1,5 m), więc tarasy Alchemii nad food hallem zostają otwarte. Wynik: komórki pawilonu zablokowane (gps-route), T1 ziarno 2 przechodzi akt I pieszo bez it.fails (328 s gry, 25 s testu), ziarno 77 bez zmian; +576 komórek zablokowanych w mieście, 727 komórek zamkniętego podwórza (701-761; -45..33) odcięte: było osiągalne tylko przez szparę w śladzie muru, który w symulacji stoi.
- 1.12 orkiestrator: skutki uboczne — zamknięte podwórze (701–761; −45…33, 727 komórek) nieosiągalne po GPS (wcześniej przez szparę w śladzie muru, który w symulacji stoi; bez celów tam); linia może ściąć narożnik bryły o pół komórki (ziarno siatki). Attyka rampy P-1 osobno.

### G-1070 Uciekający przy końcu biegu przełącza drogę co krok, gdy ani prosto, ani skos nie są otwarte na sondę z marginesem
- Ważność: S4 · Zasięg: scena flee-wall 17:1002008 z pościgiem (G-338), kroki 291–296; każde miejsce, gdzie warunek !open(held, far) w fleeTurn zachodzi przez kilka kroków
- Opis: Gałąź fleeTurn: gdy held nie jest otwarty na FLEE_PROBE + FLEE_SWITCH_MARGIN, zwraca best; przy granicy otwarcia wybór przełącza się co krok. Istniało przed G-1069 (skok w kroku 296); po G-1069 scena G-338 ma 4 skoki przy progu testu 4 (bez zapasu). Zgłoszone przez naprawiacza G-1069.
- Status: naprawione (1.12, 1265 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: flee-wall G-338 (17:1002008, pościg): skoki wyraźnie pod progiem 4, bez przełączeń w krokach 291–296
- 1.12 weryfikator #1263: test G-338 liczy jeden przebieg i stoi na progu (4/4); przejść na medianę ≥ 3 wariantów pościgu (4,5 m/s stop 2,5 m: 4 → 2; stop 1,5 m: 5 w obu wersjach). walkedWay stoi przed regułami G-343 (FLEE_REVERSAL) i G-317 (bendsBack) i je omija; odwrót ogranicza tylko turnBetween(course, away) > π/2.
- 1.12 naprawiacz: dwie przyczyny. (1) fleeTurn trzymał drogę biegu tylko do FLEE_PROBE + marginesu, tym samym progiem, którym przejmuje droga bliższa prosto; gdy żadna tam nie sięgała, wygrywała lista i droga prosto migająca na sondzie przy ścianie przełączała co krok. Teraz próg Schmitta: trzymana do sondy, przejmowana od far (droga, której obejście wraca ku zagrożeniu, nadal tylko do far). (2) safestTurn wybierał skos we wnękę 3 m przy (240; -96,5) (koniec sondy 0,5–1,1 m dalej od gracza), skąd biegacz wybiegał obok gracza (9–11 kroków ku niemu przy stop 1,5/2,5). Teraz kieszeń mapy bezpieczeństwa (zejście w dół mapy z końca sondy kończy się w 12 komórkach) przegrywa ze skosem bez kieszeni, poza trzymanym skosem. G-338 (mediana 3 pościgów 3,5/1,5, 4/2, 4,5/2,5): skoki 4 → 2, ku graczowi 0 w każdym (przed 9/0/11). Złoty hash bez zmian.
- 1.12 orkiestrator: zostaje zaułek ziarna 11 przy graczu 1 m (65 skoków, 39 w drugiej połowie; test sprawdza tam tylko kroki ku graczowi i odległość) i 2 kroki ku graczowi przy fasadzie (gracz 1,5 m SW, stop 2,5 m); oba do ADR-0113 (ucieczka po mapie bezpieczeństwa) zamiast kolejnej łatki.
- 1.12 weryfikator #1265: PRZYJĘTE; 25 wariantów pościgu i 8 przesunięć startu bez pogorszenia. Scena 17:1002008 nadal wbiega we wnękę (241,9; −97,3) i wraca ku graczowi przy pościgu 3 m/s (9 kroków, każde zatrzymanie) i przy zatrzymaniu 3 m (10 kroków, 3,5–5 m/s), bez zmian względem main; kieszeń sprawdzana tylko między skosami w safestTurn. Resztki do ADR-0113 (lista scen do pomiaru).

### G-063 Zadaszenia `building=roof` pominięte (perony dworca, daszki Targu na Ruskiej, studnia)
- Status: naprawione (1.12, 1003 scalony); wcześniej: naprawione na gałęzi `fix/g063-zadaszenia` (23.11): każde z 8 zadaszeń to płyta od prześwitu na stalowych słupach, we własnej liście chunku (`canopies`), z bryłami na końcu ulicznej puli; testy `tools/osm-import/test/canopies.test.ts` i `packages/sim/test/canopies.test.ts`. Do archiwum po scaleniu.
- Ważność: S3 (proponowana) · Zasięg: 8 w mieście · Koszt: średni
- Gdzie: w458862470 (837, 386), w1547216433/35/36/37 (747..813, 529..577), w828763988 (859, 226), w175886790 (2619, 207), w1382568876 (340, −16); T-025
- Dowód: `SKIP_BUILDING` w `tools/osm-import/src/generate.ts`
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity)
- Test przyjęcia: każde z 8 zadaszeń jest daszkiem na słupach, przez który da się przejść; kontrola `osm-roof-skipped` 8 → 0
- 1.12 porządek rejestru (przegląd planu, punkt E): zadaszenia scalone w #979 (23.11) i #1003 (24.11); wpis został w otwartych przez pomyłkę.

### G-053 Plac po Farze bez fundamentów fary; ruiny z OSM pominięte
- Status: naprawione (1.12, 981 scalony); wcześniej: ruiny `building=ruins` naprawione na gałęzi `fix/g053-ruiny` (23.11): cztery obrysy (w232362881, w1330433247, w813194693, w67498742) to mury barier wzdłuż obwodu, wysokie jak blok LoD1 nad nimi (w1330433247 3,3 m, w232362881 przycięta do 4 m), bez LoD1 1,5 m; test `tools/osm-import/test/ruins.test.ts`. Fundamenty fary jako bariery 0,5 m od #418 (T-251). Do archiwum po scaleniu.
- Ważność: S4 (proponowana) · Zasięg: lokalny (Plac po Farze na trasie Grodzkiej) · Koszt: średni (nowa bryła niskiego muru w imporcie i rendererze)
- Gdzie: w173519315 (672.8, 43.2) i 3 budynki `building=ruins` (T-015); ile w mieście: 4 w dwóch dzielnicach
- Dowód: `SKIP_BUILDING` w generate.ts; `props-kinds.ts` „ruins: structures (later)”
- Przyczyna (przypuszczalna): ruiny nie mają reprezentacji
- Pakiet właściciela: tools/osm-import i packages/engine (renderer/mapcity)
- Test przyjęcia: zarys fundamentów fary jest w danych chunku stare-miasto-1-1 jako niski mur (≤ 1 m) i nie ma kolizji z nawierzchnią placu
- 1.12 porządek rejestru (przegląd planu, punkt E): ruiny scalone w #981 (23.11); wpis został w otwartych przez pomyłkę.

### G-1069 Uciekający przechodzień skacze co krok między lustrzanymi skosami ucieczki
- Ważność: S3 · Zasięg: Narutowicza przy rzędzie słupków (267,3; −153,4), scena flee-wall 17:1002005 na tablicach #1262 (G-1056); każde miejsce, gdzie prosta ucieczka jest zamknięta, a oba skosy ±π/4 otwarte i podobnie bezpieczne
- Opis: safestTurn (G-980) trzymał margines MIRROR_MARGIN przy pierwszym skosie listy (+π/4), nie przy skosie, którym biegacz biegnie: na skosie −π/4 musiał być bezpieczniejszy o margines, żeby go zatrzymać. Przy słupku na Narutowicza po zdjęciu łańcucha (G-1056) wybór przeskakiwał co krok: 8 skoków po 1,56 rad (flee-wall seed 17, dx 2). Drugi mechanizm w tej samej scenie (dx 1, 4 skoki po 0,42–0,68 rad): bieg wzdłuż rzędu słupków z przerwami, linia prosto od gracza na zmianę przechodzi przez przerwę i trafia w słupek.
- Status: naprawione (1.12, 1263 scalony); wcześniej: w naprawie
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: flee-wall.test.ts: an escape past a corner (G-326), seed 17 walker 1002005, dx 2 i dx 1, na tablicach z #1262: najwyżej 2 skoki
- Część dx 1 (1.12): fleeTurn trzymał drogę z kierunku, w który biegacz patrzy (skos), choć biegł obejściem drogi prosto, a sonda prosto na zmianę przechodziła przez przerwę i trafiała w słupek. Poprawka walkedWay (civilian-ai-system.ts): droga, której obejście biegacz już biegnie, jest trzymana przed resztą reguł (histereza jak heldCourse, podążanie ścieżką Reynoldsa). Skoki na tablicach #1262: dx 1 4 → 1, dx 2 2 → 2; na main dx 1 1 → 0, dx 2 1 → 0. Test flee-wall „an escape along a row of posts with gaps (G-1069)” (scena bez dwóch łańcuchów na tablicach main, mediana z 1; 1,25; 1,5 m: 3 → 2). Korytarz W-3: 1042 → 953 jednostek na krok. Złoty hash podłogi bez zmian.
- 1.12 weryfikator #1263: PRZYJĘTE; 24 warianty odległości gracza z poprawką 0–2 skoki (bez niej do 23); przy zdjętych łańcuchach zostają 2 skoki po 0,7–0,97 rad (na main 0), dokładnie na progu G-326.

### G-1056 Łańcuchy słupków w wylotach zebr i w poprzek dróg pieszych spoza reguły G-1034
- Ważność: S4 · Zasięg: 4 miejsca: zebra w814972373 Narutowicza/Wróblewskiego (273,2; −155,2), zebra skośna w444114992 Zesłańców Sybiru (−100,6; −176,6), chodnik w814972375 (267,8; −147,8), most Lutosławskiego (2485,6; 409,2)
- Opis: Przegląd kuratora #1230: reguła bierze tylko footWays (bez sidewalk, crossing, mostów). Zebra w814972373 ma w grze 2,9 m, na ortofoto 6,1 m, więc łańcuch zamyka zachodnią część wylotu; na w444114992 prostokąt T-312 nie obejmuje ok. 2/3 skośnego wylotu; przy moście (path bridge=yes width=9) zostaje 1 z 2 łańcuchów, a na ortofoto 3 słupki są bez łańcuchów. Proponowana kontrola skanu chain-across-way (baza 2–3).
- Status: naprawione (1.12, 1262 scalony); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: żaden łańcuch nie przecina pod kątem ≥ 30° osi drogi pieszej OSM (także sidewalk, crossing, most) ani korytarza szerokość/2 przy końcu drogi
- 1.12 (orkiestrator): plan. Cztery miejsca mają różne przyczyny: zebra w814972373 wąska w danych (2,9 m wobec 6,1 m na ortofoto, szerokość crossing), skośny wylot w444114992 poza prostokątem T-312, chodnik w814972375 i most (path bridge=yes) poza footWays. Reguła łańcuchów (props-rows crossesWalk) bierze tylko chunk.footWays; dodanie sidewalk/crossing/bridge do footWays zmieni też parkowanie (G-143) i słupki krawężnikowe, więc osobne pole tablic (np. chainWays z chunkFootWays dla tych tagów) albo osobna lista w props-gen. Do zrobienia w jednym PR z przeglądem kuratora i kontrolą skanu chain-across-way.
- 1.12: w PR (fix/g1056-lancuchy-chodniki) reguła łańcuchów bierze wszystkie drogi piesze OSM (loadWalkWays: footway/path poza obszarami, także chodniki, przejścia, mosty i footway w690580254 przy Narutowicza, które import czyta jako chodnik ulicy) i nowa kontrola skanu chain-across-way (przed 3, po 0). Usunięte łańcuchy: skośny wylot w444114992 (−100,6; −176,6), Narutowicza (266,6; −153,5), chodnik w814972375 (267,8; −147,8). Zostaje most Lutosławskiego (2485,6; 409,2): łańcuch nie przecina osi ścieżki, tylko jej wylot przy końcu (korytarz szerokość/2), oraz szerokość zebry w814972373 w danych (2,9 m wobec 6,1 m).
- 1.12 PR #1262: reguła łańcuchów bierze wszystkie drogi piesze OSM i korytarz width/2 drogi z tagiem width (most w58643325); skan chain-across-way 4 → 0, kurator: usunięcia zgodne z ortofoto. Wyloty zebr szerszych niż w grze przeniesione do osobnego glitcha.

### G-1066 Krzewy Alchemii dają oparcie stopie (modelBoxes bez noFoothold)
- Ważność: S4 · Zasięg: krzewy Alchemii: pokoje frontu, rabaty dachu (wierzch ok. 0,81 m)
- Opis: Weryfikator #1257 (1.12): modelBoxes buduje krzewom Alchemii twardą bryłę Piece bez flagi noFoothold, więc da się na nich stanąć, niespójnie z regułą G-1060 (choć poniżej progu 1 m z jej testu przyjęcia). Pieces nie niosą flag na StaticProp: potrzebna droga dla flagi przez tiledSolidProps albo osobne StaticProp dla krzewów.
- Status: naprawione (1.12, 1259 scalony); wcześniej: nowy
- Pakiet właściciela: packages/sim (content/alchemia/shops.ts modelBoxes, tiledSolidProps)
- Test przyjęcia: skok na krzew Alchemii: stopy nie wyżej niż 0,3 m nad jego stopą

### G-1060 Podciąganie na wąskie bryły mebli z wierzchem do ok. 2,5 m (krzewy, słupki)
- Ważność: S3 · Zasięg: bryły ciała mebli szersze niż FOOTHOLD_WIDTH 0,45 m przekrojem, a wąskie dla ciała: krzewy (r do 0,72 m, wierzch do 1,32 m), możliwe inne słupki
- Opis: Weryfikator #1247 (30.11): ledgeAhead sprawdza podparcie w jednym punkcie 0,88 m przed graczem, a foothold tylko przekrój bryły (G-372), więc po skoku gracz kończy podciągnięcie na wierzchu wąskiej bryły i stoi na niej. Potwierdzone na słupie figury r 0,3 (342/720 prób, naprawione w #1247 kształtem postaci); krzewy i słupki niesprawdzone.
- Status: naprawione (1.12, 1257 scalony); wcześniej: zgłoszone (30.11, weryfikator #1247)
- Pakiet właściciela: packages/sim (movement-system.ts ledgeAhead/foothold albo treść BODY_PARTS)
- Test przyjęcia: skok z biegu w krzew z czterech stron: stopy nigdy wyżej niż 1 m nad stopą krzewu
- 30.11 (weryfikator #1248): na krzewy Alchemii (wierzch 0,81 m) i donice (0,6 m) da się teraz wskoczyć i stać; poniżej progu 1 m z testu przyjęcia, tak samo jak krzewy mapy po #1227.

### G-1061 Hale stacji metra pod pawilonami grają pełną ulicą (interiorAt ich nie zna)
- Ważność: S4 · Zasięg: hale stacji 2,6–30 m pod ulicą, biletomaty wejść B przy Kanale i Targu
- Opis: Weryfikator #1249 (30.11): interiorAt zna perony (metro-<stacja>, ulica 0,35), ale nie hale stacji pod pawilonami (null), więc tam deszcz, grzmot i ruch grają poziomem 1, głośniej niż na peronie niżej.
- Status: naprawione (1.12, 1255 scalony); wcześniej: zgłoszone (30.11, weryfikator #1249)
- Pakiet właściciela: packages/sim (INTERIORS, treść metra) albo engine (streetLevelAt)
- Test przyjęcia: packages/engine/test/street-indoors.test.ts: poziom ulicy w hali każdej stacji poniżej 1

### G-1052 Pochmurne niebo prawie jak pogodne: ławice na 16–23% kopuły, zenit bez zmian
- Ważność: S4 · Zasięg: miasto: niebo przy pogodzie overcast
- Opis: Po #1225 (weryfikator, runda 2): cloud 0,7 daje progi ok. 0,50–0,69; GPU 16–23% pikseli z chmurą na 10–60°, 3–4% na 60–90°; widok pochylony o −1,1 o 22:00: jasność 7,4 przy pochmurnym i 7,3 przy pogodnym. Pochmurno nie może przekroczyć deszczu (ok. 45%, kadr referencyjny), ale punkt tabeli CLOUD_BANKS przy 0,7 da się obniżyć.
- Status: naprawione (1.12, 1254 scalony); wcześniej: nowy
- Pakiet właściciela: engine
- Test przyjęcia: packages/engine/test/sky-cloud.test.ts

### G-1064 Krzewy przy Zaułku Hartwigów wchodzą bryłą w ścianę budynku
- Ważność: S4 · Zasięg: 5 krzewów, Stare Miasto (565,9; 114,7) … (570,5; 138,3)
- Opis: Kurator #1252 (1.12): zewnętrzny wschodni rząd krzewów z natural=scrub w895572838 ma środki 0,2–0,3 m od obrysu budynku, bryła r 0,72 m wchodzi 0,4–0,5 m w ścianę; krzewy nie mają WALL_ROOM w props-kinds.ts. Jedyne 5 z 297 krzewów z bryłą ≥ 0,3 m w budynku. Proponowana kontrola skanu shrub-in-wall (bryła ≥ 0,3 m w obrysie), baza 5.
- Status: naprawione (1.12, 1253 scalony); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: tools/glitch-scan/test/glitch-scan.test.ts: shrub-in-wall 0

### G-1055 Krzewy na biegu schodów (555–567; 104–140)
- Ważność: S4 · Zasięg: Stare Miasto: jeden bieg schodów
- Opis: 10 krzewów stoi częściowo na powierzchni steps; od #1227 z bryłą zwężają bieg do ok. 2 m, nie zamykają go (weryfikator 30.11)
- Status: naprawione (1.12, 1252 scalony); wcześniej: nowy
- Pakiet właściciela: osm-import
- Test przyjęcia: tools/glitch-scan/test/glitch-scan.test.ts, rodzaj shrub-on-steps (przed poprawką 17 miejsc: 15 na Starym Mieście, 2 przy Nabrzeżu; po niej 0)

### G-1054 Krzewy z bryłą poza kontrolą prop-blocks-entrance
- Ważność: S4 · Zasięg: miasto
- Opis: KEEPS_OFF_ENTRANCES (tools/osm-import/src/props-entrances.ts) nie ma shrubs; od #1227 krzew ma bryłę ciała, a skan nie sprawdza krzewu przed drzwiami (dziś 0 w 1,2 m, weryfikator 30.11)
- Status: naprawione (1.12, 1251 scalony); wcześniej: nowy
- Pakiet właściciela: tools
- Test przyjęcia: tools/glitch-scan/test/glitch-scan.test.ts

### G-1048 Deszcz i grzmot grają pełną głośnością ulicy w metrze, w Alchemii i w pokojach
- Ważność: S4 · Zasięg: miasto
- Opis: setStreetLevel ścisza szynę ulicy (deszcz, ruch, a od #1212 grzmot) tylko pod dachem W-3. W wagonie metra, w Alchemii i w małych pokojach deszcz i grzmot grają jak na ulicy. Stan deszczu sprzed #1212; grzmot dziedziczy szynę.
- Status: naprawione (30.11, 1249 scalony); wcześniej: zgłoszone (30.11, weryfikator #1212)
- Pakiet właściciela: packages/engine (audio/soundscape-clock, ambience setStreetLevel)
- Test przyjęcia: packages/engine/test: setStreetLevel dla wnętrz z ADR-0082 i metra (ADR-0036)
- 30.11: poprawka w PR (fix/g1048-ulica-we-wnetrzach): poziom ulicy 0,35 we wnętrzach z INTERIORS (interiorAt pozy słuchacza, soundscape-clock.ts), W-3 bez zmian. Wagon metra zostaje: dźwięk nie dostaje przejazdu (AudioPort bez metra), osobno.
- 30.11: #1216 scalony (wnętrza z INTERIORS 0,35, W-3 bez zmian). Zostaje wagon metra: dźwięk nie dostaje przejazdu; wpis otwarty tylko dla metra.

### G-1059 Pojazdy na skrzyżowaniu przy targu (al. Tysiąclecia) wjeżdżają w siebie na innych ziarnach
- Ważność: S3 · Zasięg: skrzyżowanie przy targu, al. Tysiąclecia (820; 352), ruch w szczycie
- Opis: Przegląd ziaren 30.11: test traffic.test.ts „takes turns at crossings by the market” (ziarno 3) przechodzi, ale na ziarnach 5, 6 i 7 dwa pojazdy przecinające sobie drogę zbliżają się na mniej niż suma pół szerokości: 1,66 m przy 1,90 (ziarno 5, krok 312, pojazdy 3002220 i 3002223), 1,73 przy 1,75 (ziarno 6, krok 300), 0,93 przy 1,885 (ziarno 7, krok 750, 3002466 i 3002476). Ziarna 3, 4 i 8 czyste; skrzyżowanie przy Rondzie Dmowskiego czyste na 5–7. Błąd ustępowania na skrzyżowaniu (ADR-0055), nie próg testu.
- Przyczyna: pojawianie się pojazdu, nie ustępowanie. `crowded` i `tooLateFor` mierzyły pojazdy tej samej trasy tylko po łuku, a trasy 69 (Biernackiego, 1058; 333; ziarna 5, 6, 10) i 77 (1059; 329; ziarno 7) przecinają same siebie, więc pojazd pojawiał się na innym z tej samej trasy. Poprawka: dalej niż 50 m po łuku pojazd tej samej trasy jest sprawdzany jak pojazd innego pasa (weryfikator: gęstość ruchu w 11 miejscach bez zmian, przy targu −0,7%).
- Status: naprawione (30.11, 1246 scalony); wcześniej: nowy
- Pakiet właściciela: sim
- Test przyjęcia: packages/sim/test/traffic.test.ts › takes turns at crossings by the market, ziarna 3–8 i 10

### G-1058 Strażnicy Tessen nie rozchodzą się wokół gracza na 35° na innych ziarnach (attack-tokens)
- Ważność: S3 · Zasięg: walki z grupą wrogów (ADR-0089 etap 4)
- Opis: Przegląd ziaren 30.11 (docs/plany/przeglad-ziaren-30-11.md): test attack-tokens „rest part round her to 35° or more” przechodzi na ziarnie 2, a na ziarnie 3 najmniejszy rozstaw osiadłego strażnika to 0,572 rad (33°), na ziarnie 4 0,532 rad (30°), poniżej SPREAD 0,611. Reguła gry, nie próg testu: do zbadania, czemu obchodzenie gracza staje przed SPREAD.
- Status: naprawione (30.11, 1244 scalony); wcześniej: nowy
- Pakiet właściciela: sim (systems/ai/ganger-tokens.ts)
- Test przyjęcia: packages/sim/test/attack-tokens.test.ts
- 30.11 wieczorem: nie błąd gry. Sonda na ziarnach 2–7: posiadacze tokenów sami robią uniki (8–10° na 17 m), więc oczekujący ustawieni 40° od nich na chwilę spadają poniżej 35° i ruszają dalej; na ziarnach 3 i 4 ostatni krok złapał strzelca w ruchu (pozostało 2,0 i 2,9 m) albo w pauzie przed krokiem. Najdłuższe stanie bez ruchu poniżej 35°: 0,32–0,33 s na wszystkich ziarnach, czyli SPREAD_REST (0,3 s). Test sprawdza teraz tę regułę zamiast rozstawu w ostatnim kroku (#1244).

### G-1057 Trasy tłumu bez kontroli przecięcia z łańcuchami słupków
- Ważność: S4 · Zasięg: miasto
- Opis: Od #1230 łańcuchy są bryłą tylko w furnitureProps, nie w solidPrisms ani w indeksie tłumu (okręgi wokół słupków zapętlały trasy placów); dziś 0 tras przez łańcuch (weryfikator 30.11), ale brak testu: nowa trasa albo rząd słupków w poprzek trasy przejdzie bez czerwonego testu. Dodać asercję w crowd.test.ts albo kontrolę skanu.
- Status: naprawione (30.11, 1239 scalony); wcześniej: nowy
- Pakiet właściciela: sim
- Test przyjęcia: packages/sim/test/crowd.test.ts

### G-1034 Łańcuchy rzędów słupków bez bryły: gracz przechodzi między słupkami
- Ważność: S3 · Zasięg: całe miasto: 1608 odcinków łańcucha, 2848 m, np. (−95,1; −53,6), (−20,4; −188,1), (−96,2; −65,4), (−86,0; −253,8)
- Opis: Audyt G-1028 (29.11): słupki (2590 w scenerii) mają bryły, ale łańcuch między nimi (wisi na 0,75 m, ponad STEP_HEIGHT 0,45) nie ma: w próbie ruchu 23 z 24 odcinków gracz przeszedł między słupkami.
- Status: naprawione (30.11, 1230 scalony); wcześniej: zgłoszone (29.11, audyt G-1028)
- Pakiet właściciela: packages/sim (content/lublin/furniture.ts chainSegments, content/street-props.ts)
- Test przyjęcia: próba ruchu poprzecznie do odcinka: gracz zatrzymany; kontrola skanu chain-walkable, baza 0
- Gałąź fix/g1034-lancuchy-slupkow (29.11 w nocy, orkiestrator): cienki pryzmat wzdłuż każdego łańcucha w furnitureProps (bez zmiany furniturePrisms, więc rozstawienie mebli bez zmian), test bollard-chain-solid.test.ts pada bez, przechodzi z nim; żaden łańcuch nie przecina tras tłumu (0 z 1608). Przed PR-em dwie sprawy: (1) w3-site: łańcuch słupków (2484,5; 407,6) wisi w poprzek drogi pieszej na wschodnim końcu mostu Lutosławskiego i z bryłą zamyka prosty marsz z mostu na brzeg; reguła importu (props-rows.ts, blocked) nie zna drogi pieszej (dane ulic chunków mają 9 footway), więc potrzebna lista dróg bez łańcuchów albo sieć chodników OSM w Site; (2) flee-wall G-326: przechodzień 17:1002005 na deptaku (269,6; −148,2) omija nowy łańcuch (skręt 0,9 rad 0,5 m od niego) i potem waha się (5 i 3 skoki przy progu 2): ucieczka AI do poprawy przy nowych przeszkodach.

### G-1053 Burza za dnia jaśniejsza od pogodnego nieba
- Ważność: S4 · Zasięg: miasto: niebo w dzień przy burzy
- Opis: Po #1225 (weryfikator, runda 2): pokrywa burzy w kolorze DAY_CLOUDS (#a3a9b4 · 0,7) zakrywa całe niebo; widok pochylony o −1,1 o 12:00 ma jasność 117,3 przy burzy i 105,6 przy pogodnym, a prawdziwa burza za dnia jest ciemniejsza. Propozycja: kolor chmur przyciemniany z zachmurzeniem.
- Status: naprawione (30.11, 1228 scalony); wcześniej: nowy
- Pakiet właściciela: engine
- Test przyjęcia: packages/engine/test/sky-cloud.test.ts

### G-1050 Ławice chmur kopuły nieba niewidoczne w grze: niebo jednolite od horyzontu po zenit
- Ważność: S3 · Zasięg: miasto: całe niebo, w dzień i w nocy
- Opis: Zrzuty z Krakowskiego (30.11, scratchpad haze/sky2 i sky3: pochylenie −0,35 i −1,1, pogodnie i burza, 12:00 i 22:00) pokazują niebo jednolite w kolorze mgły dnia (#6f7e8c), bez ławic chmur, choć shader nieba miesza cloudLit #a3a9b4 z zenitem #5d6b7c tam, gdzie fbm przekracza próg. Kopuła (średnica 600, maxZ 320) jest tworzona; coś ją zasłania (pas skyline, mgła dalekiego miasta, kolejność rysowania) albo uv chmur przy zenicie zlewa się w jedną próbkę. Gałąź feat/adr0112-chmury (8f74388e, zachmurzenie według pogody: progi cloudBanks) czeka na wyjaśnienie, bo bez widocznych ławic nie zmienia obrazu.
- Status: naprawione (30.11, 1225 scalony); wcześniej: w naprawie (30.11, feat/adr0112-chmury); wcześniej: zgłoszone (30.11, orkiestrator przy ADR-0112)
- Pakiet właściciela: packages/engine (renderer/atmosphere.ts, far-city, skyline)
- Test przyjęcia: e2e/zrzut nieba: odchylenie jasności górnej części kadru różne dla pogodnego i burzy
- 30.11, łowca: przyczyna w shaderze, nie zasłonięcie. Zenit na zrzucie = DAY_ZENITH, kopuła się rysuje. SKY_FRAGMENT: uv = d.xz / max(d.y, 0.08) * 0.35 mieści półkulę nad 25° w 1–2 komórkach najniższej oktawy fbm (średnia ok. 0,43 < progu 0,48), a za dnia cloudLit*(0.45+0.55*lit) ma prawie kolor nieba (różnica < 15/255). Render shadera: chmury zmieniają < 10/255 i 0% pikseli nad 40°. Poprawka: skala uv ok. 1,4, smoothstep(0.42, 0.62), jasność 0.7+0.3*lit, waga 0,9 (37–52% pikseli zmienionych o ≥ 8/255 na 10–60°); zmienia migawkę NPR. Gałąź feat/adr0112-chmury dopasować do nowych progów. Pliki łowcy: scratchpad haze/g1050-*.

### G-1049 Świetlik Alchemii znika z daleka: bryła zastępcza pokazuje otwarty otwór atrium
- Ważność: S4 · Zasięg: lokalnie: dach Alchemii widziany z ponad 135 m (wieże, wyższe piętra)
- Opis: Bryła zastępcza Alchemii z daleka (alchemia-far) powstaje tylko z części kolizyjnych, a świetlik #1214 jest niekolizyjny, więc ponad 135 m widać otwór atrium w zielonym dachu jak przed zmianą. Z ulic niewidoczne (kurator: linia nad balustradą sięga wierzchu dopiero z ok. 190 m), widać z wież i wyższych pięter.
- Status: naprawione (30.11, 1217 scalony); wcześniej: zgłoszone (30.11, weryfikator #1214)
- Pakiet właściciela: packages/engine (renderer/alchemia/alchemia-far.ts)
- Test przyjęcia: packages/engine/test/alchemia-far.test.ts: bryła zastępcza ma płytę albo ramę nad atrium
- 30.11: poprawka w PR (fix/g1049-swietlik-z-daleka): bryła zastępcza dostaje jedną taflę szkła (DRESS_FLAG.glass) skierowaną w górę na wierzchu świetlika; z dołu tylna ściana odrzucona, atrium dalej widzi niebo.

### G-1047 Kałuże dekoracji na suchej ulicy zostają ciemną matową plamą
- Ważność: S4 · Zasięg: miasto
- Opis: Od #1204 wetFlag * wetness gasi połysk i odbicie kałuż dekoracji (flaga mokrości 0,5 w alfie wierzchołka), ale ich albedo zostaje, więc przy wetness 0 na ulicy leżą ciemne plamy bez połysku. Kierunek: kałuża znika z mokrością (discard z ditheringiem progu wetness), jak wysychająca woda.
- Status: naprawione (30.11, 1210 scalony); wcześniej: zgłoszone (30.11, weryfikator #1204)
- Pakiet właściciela: packages/engine (npr/toon-shader.ts, DRESS_FLAGS)
- Test przyjęcia: packages/engine/test: tekst shadera i zrzut suchej ulicy z kałużą dekoracji
- 30.11, weryfikator #1210: w obecnym mieście nie ma kałuż dressGround (0 niskich bloków asfaltowych w WORLD_CHUNKS), więc glitch nie miał widocznego skutku; poprawka działa dla przyszłych bloków.

### G-1044 Zrzuty: glitch-shots i shots:compare bez ?weather=, pogoda startu z ziarna (seed 7 mżawka)
- Ważność: S4 · Zasięg: debug
- Opis: Po #1195 ?weather= działa, ale spec e2e/glitch-shots.spec.ts i pnpm shots:compare go nie podają. Pełnego deszczu sprzed ADR-0112 (rainShare 1) nie da się wymusić: burza daje 0,87. Do zrobienia z migawkami etapu 2b ADR-0112.
- Status: naprawione (30.11, 1206 scalony); wcześniej: zgłoszone (30.11, weryfikator #1195)
- Pakiet właściciela: e2e
- Test przyjęcia: e2e/glitch-shots.spec.ts z ?weather=rain
- 30.11: SHOT_WEATHER w e2e/glitch-shots.spec.ts (PR #1199); shots:compare dalej bez pogody, pełny deszcz (rainShare 1) dalej nieosiągalny.
- 30.11: shots:compare przekazuje SHOT_WEATHER do speca i liczy go w kluczu pamięci zrzutów (fix/g1044-shots-pogoda). Pełny deszcz sprzed ADR-0112 (rainShare 1) świadomie pominięty: burza 0,87 wystarcza do zrzutów.

### G-1045 Mgła i smog pogody w wagonie metra
- Ważność: S4 · Zasięg: lokalnie: przejazd metrem
- Opis: Przejazd metrem włącza tylko setIndoor (gasi deszcz), nie światło wnętrza, więc mgła sceny zostaje: przy mgle 0,8 toon fog zasłania ok. 26% na 12 m w wagonie. Inne wnętrza (69 z INTERIORS) mają własne światło i mixRig zabiera mgłę.
- Status: naprawione (30.11, 1202 scalony); wcześniej: zgłoszone (30.11, weryfikator #1199)
- Pakiet właściciela: packages/engine (renderer/screen-fx.ts, setMetroRide)
- Test przyjęcia: packages/engine/test: wagon metra bez mgły ulicy przy ?weather=fog

### G-1043 Skan: furniture-in-car-lane i prop-blocks-entrance nie widzą brył tylko dla ciał (BODY_PARTS z G-1036)
- Ważność: S4 · Zasięg: miasto
- Opis: Obie kontrole filtrują furnitureRadius > 0, więc donice Krakowskiego 0,01–0,20 m od osi trasy dostaw (np. (351,8; -91,0)) i potykacze w wejściach nie trafiają do skanu. Tłum widzi je od #1193 (indeks bodyClearance w furniture-index.ts).
- Status: naprawione (30.11, 1198 scalony); wcześniej: zgłoszone (30.11, weryfikator #1193)
- Pakiet właściciela: tools/glitch-scan
- Test przyjęcia: tools/glitch-scan/test/glitch-scan.test.ts: kontrole liczą solidPrisms
- 30.11: prop-blocks-entrance nie jest ślepa (czyta KEEPS_OFF_ENTRANCES, potykacz 0,4 m, donica 0,6 m); ślepa była tylko furniture-in-car-lane. Poprawka liczy solidRadius (wszystkie bryły, solidPrisms); skan nie znalazł nowych miejsc (donice przy osi tras dostaw są poza tą kontrolą, bo cars pomija dostawy).

### G-1042 Pogoda: brak wymuszenia pogody w debugu (ADR-0112 pkt 5)
- Ważność: S4 · Zasięg: debug, zrzuty i migawki
- Opis: Weryfikator #1191 (30.11): pole WeatherDeps.forced (?weather=) nie jest podłączone w main.tsx; pogoda startu zależy od ziarna (seed 3 i 11 sucho, 7 mżawka, 42 deszcz), więc zrzuty seed 7 (glitch-shots, shots:compare) pokażą rzadszy deszcz niż przed #1191.
- Status: naprawione (30.11, 1195 scalony); wcześniej: zgłoszone (30.11, weryfikator #1191)
- Pakiet właściciela: packages/app (main.tsx, controllers/weather.ts)
- Test przyjęcia: weather-session.test.ts: ?weather=rain wymusza deszcz; zrzuty z wymuszoną pogodą
- W PR #1195 (30.11): ?weather= z typicalWeather; migawki NPR i e2e bez zmian, przestawienie ich na wymuszoną pogodę osobno.

### G-1024 Alarm gangu budzi strażników po odległości poziomej, przez piętra i ściany
- Ważność: S3 · Zasięg: wszystkie miejsca zleceń z ekipą na kilku poziomach (np. skrytka Hebi: schron i przekop P-2)
- Opis: Znalezisko weryfikatora #1171 (29.11): alertNearbyGangers budzi gangerów w promieniu liczonym w poziomie, bez względu na piętro i ściany, więc zasadzka w przekopie P-2 (3 m nad schronem) budzi się od strzałów w schronie. Psuje regułę 4 ADR-0110 (droga cicha) i ominięcie zasadzki (reguła 3).
- Status: naprawione (30.11, 1182 scalony); wcześniej: w PR (29.11, gałąź fix/g1024-alarm-przez-pietra); wcześniej: zgłoszone (29.11, weryfikator #1171)
- Pakiet właściciela: packages/sim (systems/ai, alarm gangu)
- Test przyjęcia: strzał w schronie skrytki Hebi nie budzi zasadzki w przekopie P-2; strzał w tym samym pomieszczeniu budzi jak dziś

### G-1022 Auto gracza pod wiaduktem Zamkowej i mostami Mełgiewskiej bierze pomost za podłoże
- Ważność: S3 · Zasięg: Podwale pod wiaduktem Zamkowej (758,7; 155 → 728,3; 183,8), bulwar pod mostami Mełgiewskiej (2453; 352 → 2438; 248)
- Opis: Znalezisko weryfikatora G-1016 (#1168): roadHeightAt (world/drive-surface.ts:15) pyta g.heightAt bez reach, więc pomost nad autem zawsze jest jego podłożem. Na main auto spada pod mapę (rel −20 m); od #1168 catchFallen łapie je dwa razy w 8 s i cofa, auto staje na skraju wiaduktu (along 15 z 42 m, 1 m/s). Kandydat: reach = from + STEP; ryzyko na końcach pomostów (G-339), więc osobny PR.
- Status: naprawione (29.11, 1184 scalony); wcześniej: w PR (29.11, gałąź fix/g1022-auto-pod-wiaduktem); wcześniej: zgłoszone (29.11, weryfikator #1168)
- Pakiet właściciela: packages/sim (world/drive-surface.ts, vehicle/suspension.ts)
- Test przyjęcia: auto gracza jedzie Podwalem pod wiaduktem Zamkowej i bulwarem pod Mełgiewską po jezdni (y w ±0,3 m od drogi), bez catchFallen

### G-1017 Kolumna pasażu Alchemii przebija strop rampy P-1
- Ważność: S3 · Zasięg: rampa P-1 Alchemii, (414; 15)
- Opis: Bryła i rysunek kolumny PASSAGE_COLUMNS (content/alchemia/front.ts, P1_RAMP.minX+4, z 15) od FOOT −3, a spód stropu rampy −2,3…−2,6: kolumna przebija strop o 0,4–0,7 m; auto gracza jadące osią x 414 staje przy z 12,4 (naprawiacz G-1016). Otwór schodów do P-2 osobno: G-1021.
- Status: naprawione (29.11, 1181 scalony); wcześniej: w PR (29.11, gałąź fix/g1017-kolumna-rampy); wcześniej: zgłoszone (29.11, naprawiacz G-1016)
- Pakiet właściciela: packages/sim (content/alchemia/front.ts, parking.ts)
- Test przyjęcia: auto gracza na osi x 414 zjeżdża rampą do P-1 bez zatrzymania; kolumna kończy się pod stropem rampy

### G-1019 Rower przy Farze unosi się do 0,28 m nad pochyłym gruntem
- Ważność: S4 · Zasięg: jeden stojak, Grodzka przy Farze (665,5; 72,7)
- Opis: Sonda łowcy (29.11, zgłoszenie rowerów przy Bramie Grodzkiej): rower stojaka na spadku stoi płasko na wysokości stojaka, więc jego dalszy koniec wisi do 0,28 m nad gruntem. Przyczyna do ustalenia: wysokość stojaka z jednego punktu w tools/osm-import albo osadzenie modelu roweru bez dopasowania do gruntu w packages/engine. Zrzutu brak (G-1012).
- Status: naprawione (29.11, 1174 scalony); wcześniej: w PR (29.11, gałąź fix/g1019-rower-spadek); wcześniej: zgłoszone (29.11, łowca)
- Pakiet właściciela: tools/osm-import (wysokość stojaka) albo packages/engine (osadzenie modelu)
- Test przyjęcia: sonda wysokości kół nad gruntem dla każdego roweru stojaka: najwyżej 0,05 m

### G-1018 Skaner trzymany ponad ok. 10 s: auta zwalniają do 0,78 zamiast 0,6
- Ważność: S4 · Zasięg: ruch uliczny przy długim skanowaniu (SCAN_TIME_SCALE 0,6, ADR-0029); Kairos nie dotyczy (okno najwyżej 3,92 s opóźnienia, poniżej BEHIND_MAX 4 s)
- Opis: Znalezisko weryfikatora #1165: po osiągnięciu BEHIND_MAX (traffic-system.ts:437) auta odstają od rozkładu jak w korku, a GAIN popycha je do HURRY (:588), więc w spowolnionym czasie jadą 0,6 × 1,3 = 0,78. Sonda, kolejne okna po 4 s skanowania: 0,599, 0,600, 0,650, 0,782, 0,780. Niezgodne z ADR-0029 („zwalnia świat do 0,6”); dopisek w ADR-0050 tego nie opisuje. Propozycja: w spowolnieniu nie doganiać rozkładu (want najwyżej tt.v) albo opisać w ADR.
- Status: naprawione (29.11, 1173 scalony); wcześniej: w PR (29.11, gałąź fix/g1018-skaner-ruch); wcześniej: zgłoszone (29.11, weryfikator #1165)
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)
- Test przyjęcia: kairos-traffic.test.ts: 20 s skanera: stosunek drogi aut w każdym 4-sekundowym oknie 0,6 ± 0,02
- Weryfikator #1173: w oknie Kairosa auto z korka nie nadrabia (warunek slowed zamiast opóźnienia równego BEHIND_MAX); pomiar ziarna 77 i 5 bez różnicy (1e-12 m), ściśle ADR-0010 dałby warunek limitu. Kairos ze skanerem naraz: po poprawce 0,299–0,300 w oknie (na main psuło się do 0,78).

### G-1016 Auto gracza spada pod mapę na rampie do garażu P-1 Alchemii
- Ważność: S2 · Zasięg: jedyny garaż z wjazdem dla auta gracza: rampa P-1 Alchemii przy Bajkowskiego (414; −8,8), pas x 410–418, z −8,8…24,5
- Opis: Zgłoszenie użytkownika 29.11: „nie da się wjechać do garażu, samochód spada za mapę”. Sonda łowcy (sim, bez renderera): sedan z gazem od z −14 (3–6 m/s) i −20 (14 m/s), każdym pasem (x 412, 414, 416), spada do y ≈ −650 w 14 s. Przy z ≈ −8,8 grunt auta spada z −0,94 do −5,19 (płaskie dno wykopu P1_RAMP_CUT), 4 m pod rampą (−1,0); za z 12 grunt to teren nad stropem (−1,5…−2,0), a podłoga P-1 −6,4. Przyczyna: worldGround (world-car.ts:19) bierze ground.heightAt bez zasięgu i bez rampy; rampa i podłoga P-1 (p1DriveFloor, parking.ts:62) są tylko dla aut ruchu (traffic-system.ts:86); zawieszenie (suspension.ts) szuka podłoża tylko w dół od koła, więc auto pod gruntem spada bez końca. Nie wyjaśnione: co cofa auto z −8,4 na −11 (prawdopodobnie collideSolids na wlocie).
- Status: naprawione (29.11, 1168 scalony); wcześniej: w PR (29.11, gałąź fix/g1016-rampa-p1; test packages/sim/test/player-car-p1-ramp.test.ts, 6 przypadków); wcześniej: zgłoszone (29.11, użytkownik; potwierdzone sondą)
- Pakiet właściciela: packages/sim (world/vehicle/world-car.ts, suspension.ts; źródło content/alchemia/parking.ts)
- Test przyjęcia: test w packages/sim/test: auto gracza z (414; −14) z gazem 0,5 zjeżdża rampą i staje na podłodze P-1 (y ≈ −6,4); dziś y < −20 po 5 s; na całej rampie y auta w zakresie p1DriveFloor ± 0,6 m

### G-1015 Kairos: ruch uliczny nie zwalnia w oknie zdolności (opis obiecuje spowolnienie świata do 30%)
- Ważność: S3 · Zasięg: wszczep kairos_overclock (reflex_overdrive, enemyTimeScale 0,3): auta TRAFFIC i wahadłowce jadą pełną prędkością; wrogowie i piesi zwalniają poprawnie
- Opis: Zgłoszenie użytkownika 29.11: „efekt wszczepu Kairos nie działa”. Sonda łowcy: strażnik w oknie Q przechodzi 0,465 m zamiast 1,550 (0,30, zgodnie z obietnicą), także przy puli 15/12; auta: średnio 13,889 m na sekundę z Kairosem i bez (19 aut). traffic-system.ts:546 bierze ctx.dt bez worldTimeScale, a rozkład jazdy (timetable) liczy z zegara świata; shuttle-system.ts tak samo. Gracz na ulicy widzi pełny ruch i może uznać, że efekt nie działa. Uwaga: Kairos i wzmacniacz synaps dzielą gniazdo nervous; z wzmacniaczem Q nic nie robi.
- Status: naprawione (29.11, #1165 scalony); wcześniej: w PR (29.11, gałąź fix/g1015-kairos-ruch; test packages/sim/test/kairos-traffic.test.ts: 1,000 → 0,298 w oknie, 1,000 po oknie); wcześniej: zgłoszone (29.11, użytkownik; potwierdzone dla ruchu aut)
- Pakiet właściciela: packages/sim (systems/traffic-system.ts, shuttle-system.ts)
- Test przyjęcia: packages/sim/test/kairos-traffic.test.ts: streetSim z ruchem high i kairos_overclock, Q, 59 kroków: średnia droga aut ≈ 0,3 drogi bez wszczepu (dziś 13,889 i 13,889)
- 29.11: wahadłowce (shuttle-system.ts: podnośnik aut i roboty P-2) zostają bez spowolnienia, jak windy i drzwi (maszyny wożące auto gracza); decyzja naprawiacza, opisana w commicie #1165.

### G-375 `elevatorSystem` przesuwa bramki windy bez sprawdzenia, czy ktoś stoi na ich linii
- Status: naprawione (29.11, #1159 scalony); wcześniej: w naprawie (29.11, gałąź fix/g375-bramka-windy; test packages/sim/test/lift-gate-obstruction.test.ts); wcześniej: zgłoszone (6.11, weryfikator #312)
- Ważność: S4 · Zasięg: windy ADR-0020 (targ, Alchemia); zgniatanie sprawdza tylko platforma przy zjeździe · Koszt: mały
- Pakiet właściciela: packages/sim (`elevator-system`)

### G-356 `__seki.capture()` zwraca klatkę spóźnioną o jedną
- Status: naprawione (29.11, kontrakt capture()/frames(), G-031 i G-054 scalony); wcześniej: zgłoszone (5.11, weryfikator PR #297)
- Ważność: S4 (narzędzia testowe) · Zasięg: zrzuty w e2e i w skryptach zrzutów pokazują stan sprzed ostatniego kroku · Koszt: mały
- Pakiet właściciela: packages/app (debug API), e2e
- Test przyjęcia: zrzut po `step` pokazuje stan po tym kroku
- 29.11: rozwiązane kontraktem, nie zmianą capture(): captureFrame (babylon-renderer.ts) celowo czyta ostatnią narysowaną klatkę bez rysowania własnej (G-031: klatka narysowana w capture stawiała przed odczytem całą klatkę SwiftShadera), a wywołujący czekają na klatkę po kroku przez frames(): glitch-shots.spec (frames() > n, potem +2, G-054), fpp-hands.spec (frames() > n po citySettled i modelach), npr-perf.spec (still klatki referencyjnej). Wszystkie trzy wywołania w e2e trzymają się tego kontraktu.

### G-363 Pawilon metra w komórce bez szyldów (Nabrzeże) bez nazwy stacji i litery wejścia
- Status: naprawione (29.11, #1019 scalony); wcześniej: zgłoszone (6.11, weryfikator PR #303)
- Ważność: S4 · Zasięg: litery pawilonu trafiają tylko do komórki, która ma już siatkę szyldów (`cell-builder.ts:70`); pylon i „M” są · Koszt: mały
- Pakiet właściciela: packages/engine (`renderer/metro`, `cell-builder`)
- Test przyjęcia: każdy pawilon ma nazwę na blendzie i literę wejścia, bez nowego wywołania rysowania w komórce z szyldami
- 29.11: naprawione w #1019 (24.11, szklane pawilony ADR-0071): cell-builder.ts woła planPavilionSigns w każdej komórce (szkło i litery dołączają do siatki szyldów komórki, bez warunku !signs.empty, bez nowego wywołania rysowania); pavilion-bake.test.ts sprawdza nazwę stacji i literę wejścia każdego pawilonu.

### G-388 `Site.byLot(p, 2)` obejmuje 44 z 62 parkingów; generator pomija tam `offRoad` dla latarni
- Status: naprawione (29.11, #1155 scalony); wcześniej: w PR (29.11, gałąź test/g388-latarnie-przy-parkingu): test props.test.ts zwalnia lamp-road przy parkingu tylko poza pasem aut (oś trasy dalej niż 1,1 m); dziś żadna latarnia miasta nie stoi na pasie; wcześniej: zgłoszone (6.11, weryfikator #318)
- Ważność: S4 (narzędzia/generator) · Zasięg: `lamp-road` i `lamp-modern-pole` w 2 m od parkingu `surface` nie są spychane z jezdni; przed latarnią w pasie ruchu chroni dziś tylko skan `furniture-in-car-lane` (0), `props.test.ts` jej nie złapie · Koszt: mały
- Pakiet właściciela: tools/osm-import (`props-gen`, `props-site`)
- Test przyjęcia: test `props.test.ts` łapie latarnię w pasie ruchu także przy parkingu

### G-659 30 samoprzecinających się obrysów nawierzchni bez kontroli w skanie
- Status: naprawione (29.11, #1096 scalony); wcześniej: częściowo naprawione: ground-ring-self-cross 30 → 1 (#509, #559); zostaje stare-miasto-1-0 742,-97; wcześniej: kontrola w main (#453, baza 30); wcześniej: kontrola w main (#453, `ground-ring-self-cross` baza 30); naprawa w etapach 2–3 ADR-0078
- Klucze skanu: ground-ring-self-cross stare-miasto-1-0 742,-97
- Ważność: S4 · Zasięg: place przycięte na krawędzi kawałka mapy przy (20; −20), pętle zamkniętych ścieżek w Podzamczu i Nabrzeżu; skan nie liczy tego rodzaju; poprawka: kontrola w `tools/glitch-scan` z bazą z przebiegu (i wpis w `docs/mapa-pokrycie.json`), potem naprawy; propozycja kuratora (przegląd #433): `ground-ring-self-cross`, baza 30 (Krakowskie 15, w tym 6 placów przy (20; −20), Nabrzeże 5, Podzamcze 5, Stare Miasto 5); podzamcze-2-1 (12.11): `ground-ring-self-cross` 3 kwadraty (4 trafienia), pętle ścieżek (footway) w (961; 538) 37 punktów, (1057; 504) 34, (1046; 424) 42 i (1045; 424) 46; ta sama klasa.; nabrzeze-0-0 (12.11): `ground-ring-self-cross` 2 pętle ścieżek (footway): (2483; 137) 20 punktów i (2488; 144) 17 punktów.; nabrzeze-0-1 (12.11): `ground-ring-self-cross` pętla ścieżki (footway) (2427; 451), 42 punkty.; nabrzeze-1-0 (12.11): `ground-ring-self-cross` droga (road) nabrzeze-1-0, 10 punktów (2599; 263).
- Pakiet właściciela: tools/glitch-scan, tools/osm-import
- 13.11 gałąź G-744 (ADR-0078 etap 2): ground-ring-self-cross 30 -> 8, wnętrza 16 pętli ścieżek kładzione w całości (pathLoops); kurator: Podzamcze (1046,424) plac na kostce ortofoto, Nabrzeże w154012559/60 trawa na ściółce pod koronami (2025-04) zgodne.
- Po E4 (#1096, 28.11) klucze skanu tego wpisu zniknęły z bazy main (g-sieve): do sprawdzenia przez kuratora, czy naprawione, czy tylko przesunięte.

### G-361 Latarnia na wschodnim końcu mostu północnego Mełgiewskiej stoi 0,66 m pod pomostem
- Status: naprawione (29.11, #383 scalony); wcześniej: zgłoszone (5.11, naprawiacz G-349)
- Ważność: S4 · Zasięg: `lamp-road` (2445,6; 246,4), −25,89 przy pomoście −25,23; blokuje przejście ok. 6 m od osi · Koszt: mały
- Pakiet właściciela: tools/osm-import (rozstawienie latarni przy pomostach)
- 29.11: sonda: latarnia stoi dziś na pomoście (2446,8; 243,4), stopa −25,23 = pomost; przeniesiona przez regułę latarni linii planu nad przęsłem w G-503 (#383, 7.11: 3 lamp-road Mełgiewskiej na pomoście). Kontrola skanu lamp-beside-deck pilnuje tego z bazą bez tego miejsca.

### G-258 Ławki na chodniku stoją ok. 16 cm w nawierzchni
- Status: naprawione (29.11, #1146 scalony); wcześniej: w PR (29.11, gałąź fix/g258-prop-sunk): przyczyna usunięta wcześniej (street-props.ts stawia rekwizyty na groundY z SURFACE_LIFT, najpóźniej #583 z 15.11); sonda 29.11: 0 z 339 ławek i 0 z ok. 10 000 rekwizytów ponad 5 cm pod nawierzchnią; nowa kontrola skanu prop-sunk, baza 0; wcześniej: zgłoszone (2.11, autor ADR-0058 etap 8, PR #228)
- Ważność: S4 (siedzisko 0,29 m nad chodnikiem zamiast ok. 0,45 m; nogi ławki znikają w płycie) · Zasięg: ławki rekwizytów na chodnikach (liczba do ustalenia sondą, tabela `props.generated.ts`) · Koszt: mały
- Dowód: przy etapie 8 siedzące postacie wymagały pozy „przysiad” (łydki cofnięte o 50°), bo ławka stoi na terenie pod chodnikiem, a chodnik jest podniesiony o `SURFACE_LIFT`; różnica ok. 0,16 m
- Przyczyna (do potwierdzenia): wysokość rekwizytu z `groundY` terenu bez podniesienia nawierzchni chodnika
- Poprawka: rekwizyty na chodniku stawiane na wysokości nawierzchni (teren + `SURFACE_LIFT`), jak ludzie i pasy chodu; po poprawce siedzący z ławki mogą wrócić do zwykłej pozy siedzącej
- Pakiet właściciela: tools/osm-import (props), packages/engine (renderer/mapcity), packages/sim (jeśli wysokość w tabeli)
- Test przyjęcia: kontrola skanu `prop-sunk` (rekwizyt z podstawą ponad 5 cm pod nawierzchnią w swoim punkcie) baza z main → 0

### G-380 Martwy eksport `statsFor` liczy statystyki z pełnego wyposażenia, z pominięciem puli wszczepów
- Status: naprawione (29.11, #1144 scalony); wcześniej: w naprawie (29.11, gałąź fix/g380-statsfor; eksport usunięty, jedynym odczytem statystyk zostaje playerStatsOf z pulą wszczepów); wcześniej: zgłoszone (6.11, weryfikator #317)
- Ważność: S4 (kod) · Zasięg: `packages/sim/src/systems/player-control-system.ts:40`, eksportowany, nieużywany w src; pułapka dla przyszłych odczytów po etapie 3c · Koszt: mały (usunąć albo przejść na `workingCyberware`)
- Pakiet właściciela: packages/sim

### G-386 Memo `playerStatsOf` nie ma w kluczu `inventory`, choć ubranie z `inventory.items` wpływa na wynik
- Status: naprawione (29.11, #1143 scalony); wcześniej: w naprawie (29.11, gałąź fix/g386-memo-statystyk; test packages/sim/test/player-stats-inventory.test.ts); wcześniej: zgłoszone (6.11, weryfikator #317; sprzed etapu 3c)
- Ważność: S4 · Zasięg: `packages/sim/src/systems/player-control-system.ts:74-81`, `wornGarments(domain.inventory, …)`; zmiana ubrania przy tym samym `equipment` może dać nieaktualne statystyki · Koszt: mały
- Pakiet właściciela: packages/sim
- Test przyjęcia: zmiana zużycia albo sztuki odzieży w `inventory.items` zmienia wynik `playerStatsOf`

### G-070 Drzewo i stragan pod wiaduktem Zamkowej wchodzą w pomost
- Status: naprawione (29.11, #1142 scalony); wcześniej: w naprawie (29.11, gałąź fix/g070-korona-pod-pomostem; test tools/osm-import/test/tree-deck-crown.test.ts, kontrola skanu tree-crown-through-deck 1 → 0; stragan stoi dziś na pomoście: G-069); wcześniej: zgłoszone (z weryfikacji G-062)
- Ważność: S4 (proponowana; widoczne z Podwala po G-062) · Zasięg: lokalny · Koszt: mały
- Gdzie: drzewo pod wiaduktem Zamkowej (koroną przebija pomost), stragan (750.1, 177.7) przy 2,66 m prześwitu
- Pakiet właściciela: tools/osm-import (props) / packages/engine
- Test przyjęcia: żaden rekwizyt pod pomostem nie sięga wyżej niż spód pomostu

### G-1013 Mapa nie podpisuje zabytków o zwykłym użyciu budynku
- Ważność: S4 · Zasięg: budynki z heritage przy use residential: Klasztor Kapucynów r5420680, Archiwum Państwowe r5420359
- Opis: landmarkLabels w packages/app/src/city-map.ts podpisuje tylko use historic, civic albo church. Po T-390 (#1139) oba zabytki rejestrowe mają nazwę w tablicy, ale use residential, więc mapa ich nie podpisuje. Propozycja: podpis także przy fladze heritage albo isLandmark.
- Status: naprawione (29.11, #1141 scalony); wcześniej: w PR (29.11, gałąź fix/g1013-podpisy-zabytkow; test packages/app/test/city-map-heritage.test.ts); wcześniej: zgłoszone (29.11, z przeglądu kuratora T-390)
- Pakiet właściciela: packages/app (city-map), tools/osm-import (flaga heritage w tablicy)
- Test przyjęcia: test w packages/app/test: Klasztor Kapucynów i Archiwum Państwowe mają podpis landmark na mapie miasta

### G-073 Stare stragany pchlego targu na Placu Zamkowym wchodzą w drzewa i meble uliczne
- Status: naprawione (29.11, #1138 scalony); wcześniej: w PR (29.11, gałąź fix/g073-stragany; test packages/sim/test/market-stall-room.test.ts: 3 → 0 straganów bliżej niż 0,9 m od drzewa, stojaka, automatu albo słupa; z 8 w zgłoszeniu 5 zniknęło wcześniej); wcześniej: zgłoszone (z weryfikacji G-064)
- Ważność: S4 (proponowana) · Zasięg: 8 straganów · Koszt: mały
- Gdzie: Plac Zamkowy, np. (704.9, 266); stragany 0,3–0,8 m od drzew, stojaka na rowery, automatu biletowego i słupa ogłoszeniowego
- Dowód: sonda weryfikatora G-064 na `WORLD_STREET_PROPS`; problem sprzed G-064 (nowe stragany z G-064 nie nachodzą na nic)
- Pakiet właściciela: tools/osm-import (props-gen)
- Test przyjęcia: kontrola skanu „stragan na innym rekwizycie” (odstęp < 0,9 m od drzewa, stojaka, automatu, słupa), baza 8 → 0

### G-066 Nadbudowa na zabytkowej Karczmie „Budzyń”
- Status: naprawione (29.11, #1136 scalony); wcześniej: w PR (29.11, gałąź fix/g066-karczma; test packages/sim/test/lublin-vertical.test.ts: heritage-overbuilt 0 poza dzielnicami Starego Miasta); wcześniej: zgłoszone (audyt topografii 2)
- Ważność: S4 (proponowana) · Zasięg: 1 · Koszt: mały
- Gdzie: w294483985 (2620.7, 368.2), Nabrzeże; T-029
- Dowód: `verticalOf` daje rise 3, bo `building=house` z `historic=yes` dostaje `use=residential`
- Pakiet właściciela: tools/osm-import (building-tags) albo packages/sim (vertical.ts)
- Test przyjęcia: kontrola `heritage-overbuilt` (budynek z `historic`/`heritage` poza Starym Miastem z rise > 0) daje 0 po G-050 i tej poprawce
- Przegląd kuratora 29.11 (NIE PRZYJĘTE za wyjątek Podzamcza) uwzględniony: reguła poza Starym Miastem (kanal), testy G-050 na w66324576, heritage tylko dla budynków niebędących zabytkami w grze (34).

### G-065 Budynki podpisane nazwą muralu lub tablicy pamiątkowej
- Status: naprawione (29.11, #1135 scalony); wcześniej: w PR (29.11, gałąź fix/g065-mural-nazwy; test tools/osm-import/test/building-named-by-artwork.test.ts; 13 → 0 budynków z nazwą muralu, tablicy albo Stolpersteinu); wcześniej: zgłoszone (audyt topografii 2; ta sama przyczyna co G-051, naprawiać razem)
- Ważność: S4 (proponowana) · Zasięg: 13 w mieście · Koszt: mały
- Gdzie (Podzamcze): w73833875 (682.4, 512.6), w1306000299 (658.8, 503), w73833890 (727.5, 532.9), w444375213 (596.4, 445.6); T-027
- Dowód: nazwa z węzłów n9059454201, n8175404403, n13252131249; `labels.ts` traktuje `tourism=artwork` i `historic=memorial` jako „sight”
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `building-named-by-artwork` 13 → 0

### G-078 Brama Zamku z domyślnymi wymiarami przejazdu
- Status: naprawione (29.11, #1132 scalony); wcześniej: w PR (29.11, gałąź fix/g078-brama-zamku; test tools/osm-import/test/castle-gate.test.ts); wcześniej: zgłoszone (audyt bram i przejazdów) · Ważność: S4 · Koszt: mały
- Gdzie: brama wjazdowa Zamku, 2,4 × 3,4 m domyślnie; T-040
- Test przyjęcia: wymiar zmierzony ze zdjęcia jako korekta w `corrections.ts` (ADR-0042)
- Pomiar (kurator, 1.11): portal ok. 3,8 × 5,8 m (zdjęcie Commons z wiaduktu Zamkowej, skala z osób, ±0,7 m); plan `docs/plany/zamek-lubelski.md`, etap Z0

### G-085 Ścieżki w remoncie (`highway=construction`) bez nawierzchni
- Status: naprawione (29.11, #1130 scalony); wcześniej: w PR (29.11, gałąź fix/g085-sciezki-remont; test tools/osm-import/test/paths-under-castle.test.ts); wcześniej: zgłoszone (audyt dróg) (T-050) · Ważność: S4 · Zasięg: 3 drogi, 316 m · Koszt: mały
- Propozycja: korekta typu na `path` (poprzednia wersja OSM) z odsyłaczem T-050
- Pakiet: tools/osm-import

### G-1011 Ulice łukowe bez nazwy na mapie miasta (Plac Wolności, Plac Po Farze)
- Ważność: S4 · Zasięg: 7 ulic ≥ 60 m (Plac Wolności, Plac Po Farze, Ciasna, Lwowska, ronda Mohyły, Dmowskiego, Cybulskiego)
- Opis: city-map.ts longestRun bierze tylko najdłuższy pojedynczy odcinek; łuk bez odcinka ≥ 24 m zostaje bez podpisu (T-387; przegląd kuratora G-084, 29.11). Proponowana kontrola skanu street-unlabelled: ulica z nazwą ≥ 60 m bez podpisu tej nazwy, baza 7.
- Status: naprawione (29.11, #1129 scalony); wcześniej: w PR (29.11, gałąź fix/g1011-luki-podpisy; test packages/app/test/city-map-streets.test.ts: 7 ulic → 0); wcześniej: zgłoszone (29.11, kurator przy G-084)
- Pakiet właściciela: packages/app (city-map)
- Test przyjęcia: street-unlabelled 7 → 0

### G-084 Place bez nazw na mapie miasta
- Status: naprawione (29.11, #1125 scalony); wcześniej: w PR (29.11, gałąź fix/g084-nazwy-placow; test przyjęcia: `packages/app/test/city-map-squares.test.ts`, bo brak nazwy widać tylko w surowym OSM, nie w danych gry, które czyta skan) (T-048) · Ważność: S4 · Zasięg: 6 placów · Koszt: mały
- Przyczyna: import zapisuje nazwy tylko z linii; `city-map.ts` podpisuje `streets` i budynki
- Pakiet: tools/osm-import + packages/app (city-map) · Test przyjęcia: `square-name-missing` 6 → 0

### G-1010 Hideo daje łapówkę z koperty tacy, której gracz nie odebrał
- Ważność: S4 · Zasięg: zadanie poboczne sq_faithful_hologram, zakończenie chronić, sq-hologram.ink:174
- Opis: Weryfikator #1118: opcja collection envelope u Hideo jest dostępna także graczowi, który po wyborze planu nie odebrał koperty od Setsuko; niespójność fabuły.
- Status: naprawione (29.11, PR #1120: Setsuko daje kopertę po planie „chronić” i ustawia `faithful_envelope`, opcja łapówki u Hideo wymaga tej flagi; test narrative i test sesji)
- Pakiet właściciela: packages/narrative (sq-hologram.ink)
- Test przyjęcia: opcja koperty u Hideo tylko z flagą odebranej koperty

### G-1009 Cel kroku oferty Kagami wskazuje Kurosawę na dziedzińcu, gdzie oferty nie ma
- Ważność: S4 · Zasięg: zadanie poboczne sq_faithful_hologram po zakończeniu aktu kagami, kroki chapel i core_choice, do końca aktu III
- Opis: Weryfikator #1118: po zakończeniu kagami cel kroku 2 (side-quests.ts:62, .castle) prowadzi do Kurosawy na dziedzińcu, ale jego rozmowa kończy się zdaniem o archiwistce (m3-zrodlo.ink:85) przed gałęzią oferty, więc faithful_offer nie da się wtedy dostać; zadanie się nie blokuje, cel wprowadza w błąd.
- Status: naprawione (29.11, PR #1121: Kurosawa na dziedzińcu składa ofertę po zdaniu o archiwistce, gdy jest nakaz Hideo i nie ma oferty; test narrative w krokach chapel i core_choice)
- Pakiet właściciela: packages/core (quest), packages/narrative (m3-zrodlo.ink)
- Test przyjęcia: po zakończeniu kagami w krokach chapel i core_choice cel kroku 2 nie wskazuje Kurosawy albo jego rozmowa daje ofertę

### G-999 Auta trasy 69 stoją 2× dłużej przy Ruskiej i Lwowskiej z szerokościami kuratora na Rondzie Dmowskiego i ul. Podzamcze
- Ważność: S3 · Zasięg: skrzyżowanie Ruskiej i Lwowskiej (1081; 448), wlot zachodni (1050–1070; 440–450), podzamcze-2-1; trasa 69 (Biernackiego → Lwowska → Rondo Dmowskiego)
- Opis: Z wyjątkami KERBS_CHECKED w330086794 (Rondo Dmowskiego 14 m na osi OSM zamiast BDOT10k 10,6 m 2,2 m na lewo, T-381) i w1004768546 (ul. Podzamcze 6,2 m zamiast 13,3 m, T-384) minuta ruchu traffic-junction-drive przy (1081; 448) daje stood: ziarno 3 86,3 → 176,5 s (próg 113), ziarno 7 95,5 → 110,7 s (próg 106); 12 ziaren razem 1224 → 2031 s (+66%), kolizje 9 → 20. Bisekcja (28.11): bez Mohyły w330086796 bez zmian; bez obu wpisów wynik main; bez samej ul. Podzamcze 106,0/110,7. Stoją auta trasy 69 (ziarno 3: 12 → 69 s, ziarno 6: 1 → 54 s) na zachodnim wlocie; jej pas na Rondzie Dmowskiego przesuwa się o ok. 2 m na południe (z 333,1 na 335,3), bez nowego załamania. Przyczyny w ruchu nie ustalono. Do czasu poprawki oba wyjątki zdjęte (gałąź fix/e4-wyjatki-szerokosci).
- Status: naprawione (29.11, #1114 scalony); wcześniej: w PR #1114 (poprawka ruchu; szerokości T-381 i T-384 wracają osobno); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (systems/ai, traffic)
- Test przyjęcia: packages/sim/test/traffic-junction-drive.test.ts „by Ruska and Lwowska” (ziarna 3 i 7) zielony z wpisami KERBS_CHECKED w330086794 i w1004768546
- Poprawka ruchu scalona w #1114 (29.11): test przyjęcia z wpisami T-381 i T-384 zielony na gałęzi fix/g999-ruch-dmowskiego (ziarno 3 76,4 s, ziarno 7 80,2 s). Same wpisy wracają osobno po G-1006.

### G-351 Pas dzielący al. Tysiąclecia za wąski i goły (T-174)
- Status: naprawione (28.11, #1096 scalony); wcześniej: zgłoszone (5.11, kurator, przegląd G-337)
- Ważność: S4 · Zasięg: x 620–810 i dalej, ok. 250 m²; w grze 1,25–1,5 m, w rzeczywistości ok. 3 m z barierą · Koszt: średni (szerokość z geometrii jezdni)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: pas dzielący z nawierzchnią na całej długości, szerokość ok. 3 m
- Kurator E4 27.11: na grafie E4 pas dzielący al. Tysiąclecia x 625–735 ma nawierzchnię 2,5–2,7 m, ortofoto 2,5 m płyt między krawężnikami: do zamknięcia po włączeniu E4 (bariera osobno).

### G-838 Szczelina 0,12 m między kwadratem reguły gołej ziemi a przesuniętą krawędzią Lwowskiej w139586648
- Ważność: S4 · Zasięg: kerb-gap-bare podzamcze-2-1 1110,440
- Opis: Kontur komórek 0,5 m reguły gołej ziemi nie dochodzi do krawędzi jezdni przesuniętej przez G-825 (placement). Znalezione w rundzie 2 G-825
- Status: naprawione (28.11, #1096 scalony); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- Kurator E4 27.11: klucz kerb-gap-bare podzamcze-2-1 1110,440 znika na próbie grafu E4; obok nowy ground-strip-gap 1110..1120,450..460.

### G-997 Podpowiedzi o heacie i przebraniu nie pojawiają się w grze
- Status: naprawione (28.11, PR #1098: `HintSync` subskrybuje `HeatChanged` i `DisguiseChanged`)
- Ważność: S3 (gracz nie dostaje objaśnienia dwóch systemów, luka P1 z audytu uznana za zamkniętą w #130) · Zasięg: każda gra · Koszt: niski
- Dowód: `HintTracker` obsługuje `HeatChanged` i `DisguiseChanged` (`app/src/hints.ts`), ale `HintSync` subskrybuje tylko zdarzenia z listy `HINT_EVENTS` (`app/src/controllers/hint-sync.ts`), a tych dwóch na niej nie ma. Test z #130 woła tracker bezpośrednio, więc tego nie wykrył.
- Pakiet właściciela: packages/app
- Test przyjęcia: test sesji: w uruchomionej grze `HeatChanged` z 0 na 1 pokazuje podpowiedź `heat`, a założenie przebrania podpowiedź `disguise` (`hints.test.ts`, G-997).

### G-990 Wyrzucony z porwanego auta kierowca biega tam i z powrotem w zaułku przy chodniku
- Ważność: S4 · Zasięg: porywanie aut (ADR-0097), m.in. Lubartowska przy (643; 506): zaułek między dwoma domami przy chodniku
- Opis: Kierowca wybiera kierunek ucieczki co sekundę od nowa: pierwszy z pięciu (liczonych od osi auta) z 8 m wolnego. W zaułku ściana 8–11 m przed nim wchodziła w okno 8 m i z niego wychodziła, więc zawracał co sekundę i stał 10–12 m od auta (test vehicle-carjack na próbie E4: 12,9 m zamiast ponad 25). Wyszło przy E4, bo inny rozkład pasów daje testowi inne auto. Poprawka: kierunek trzymany, póki 1,5 m przed nim jest wolne; bez zawracania o ponad 120°, póki jest inne wyjście; gdy żaden z pięciu nie ma 8 m, 16 kierunków ocenianych wolnym miejscem i oddalaniem od auta (context steering, Reynolds flee).
- Status: naprawione (27.11, #1095 scalony); wcześniej: w PR #1095; wcześniej: w naprawie (gałąź fix/g990-kierowca-z-zaulka)
- Pakiet właściciela: packages/sim (world/vehicle/ejected-driver.ts)
- Test przyjęcia: packages/sim/test/ejected-driver-pocket.test.ts

### G-989 Pas dwupasowej jednokierunkowej ulicy kończy się przy skrzyżowaniu, gdy pas obok jedzie dalej
- Ważność: S3 · Zasięg: ruch uliczny: Ruska przy Lwowskiej (1000; 461), Lubartowska przy Ruskiej (581; 361), Podzamcze na południu (1085; 603); na E4 także Podzamcze przy Ruskiej (1081; 448)
- Opis: Skrzyżowanie łączy każdy koniec i każdy początek pasa raz, więc z dwóch pasów jednej ulicy, które wjeżdżają w jeden pas dalej, łączy się tylko jeden. Drugi kończy się przed skrzyżowaniem i jego auta stoją na końcu w widoku gracza (skan lane-dead-end; w OSM np. turn:lanes=merge_to_right|through na Podzamczu w233334279). Poprawka: zwężenie pasa (lane reduction transition, MUTCD 2009 §6C.08, stożek L = W·S²/155): trasa kończącego się pasa zmienia pas na sąsiedni przed końcem i jedzie dalej jego trasą (traffic-drops.ts). Wychodzi na wierzch przy E4 (graf ulic): Podzamcze przy Ruskiej dostało drugi pas z szerokości BDOT10k i zatrzymania w traffic-junction-drive wzrosły z 113 do 200.
- Status: naprawione (27.11, #1093 scalony); wcześniej: w PR #1093; wcześniej: w naprawie (gałąź feat/zwezenie-pasa)
- Pakiet właściciela: packages/sim (content/traffic-drops.ts)
- Test przyjęcia: packages/sim/test/traffic-drops.test.ts
- Klucze skanu: lane-dead-end podzamcze-2-1 1000,461; lane-dead-end podzamcze-0-0 581,361; lane-dead-end podzamcze-2-2 1085,603

### G-983 Ławki OSM n6681995509–11 przy Lubartowskiej zdjęte przez drogę pijaka car_wash
- Ważność: S4 · Zasięg: 3 ławki OSM przy (424; −30), krakowskie-2-0
- Opis: Import stawia ławki na węzłach OSM, a clearOfGame zdejmuje je, bo odcinek drogi car_wash (contract-plans.ts) z (421; −29,8) do (441; −40) mija je w 0,10–0,93 m (KEEP_CLEAR). Na main jedna ławka stała 1,3 m od węzła i przeżyła. Poprawka: przeprowadzić drogę co najmniej 1,5 m od grupy (np. punkt ok. (427; −28,5)) albo nie zdejmować mebli z węzłem OSM. Przegląd kuratora E3, P6.
- Status: naprawione (27.11, #1091 scalony); wcześniej: w PR #1091 (droga pijaka przez (424; −27,8) i (428; −27,5), test lubartowska-benches); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (content/contract-plans, street-props)
- Test przyjęcia: WORLD_STREET_PROPS ma ławkę do 0,5 m od każdego z węzłów n6681995509–11
- Klucze skanu: osm-furniture-missing krakowskie-2-0 424,-31; osm-furniture-missing krakowskie-2-0 425,-31; osm-furniture-missing krakowskie-2-0 424,-30

### G-980 Przechodzień uciekający w ukośną fasadę przerzuca stronę skrętu
- Status: naprawione (27.11, PR #1084: mapa bezpieczeństwa rozstrzyga remis skosów); wcześniej: zgłoszone (27.11, noc; blokowało włączenie grafu ulic E3, bo tam trafiają w to sceny `flee-wall` G-326)
- Ważność: S3 · Zasięg: ucieczki przy fasadach ukośnych do kierunku „od gracza”, np. Krakowskie Przedmieście przy (275,4; −123,9) · Koszt: średni do dużego
- Gdzie: przechodzień przeniesiony do (275,4; −123,9), gracz 2 m na wschód (ziarna 3, 17, 29, ta sama scena na main i na próbie E3)
- Dowód: ucieczka na zachód trafia w fasadę pod kątem. Kolejność `FLEE_TURNS` bierze najpierw +π/4 (NW, prosto w fasadę), po kilku krokach ten skos się zamyka i przechodzień przerzuca się na −π/4 (SW, 1,56 rad), a potem na +π/2 (N, 2,35 rad). W 5 s 5 skoków kursu. Na main sceny `flee-wall` z ziarnem i numerem przechodnia stoją już w otwartym miejscu i tego nie sprawdzają; na próbie E3 przechodzień 1002005 (ziarno 17) rodzi się przy tej fasadzie.
- Próby (27.11, noc, wycofane): „trzymaj stronę skrętu” (algorytm bug) psuje testy ślepego zaułka; „najbardziej otwarty skos” (jak VFH) prowadzi wzdłuż fasady w narożnik przy (272,4; −128,8), gdzie przechodzień drga w miejscu o 3 rad. Wybór kierunku z lokalnych sond ma tu minima lokalne.
- Poprawka (proponowana): mapa ucieczki z pola odległości od gracza (wzorzec „safety map” z Brogue: pole Dijkstry od gracza pomnożone przez −1,2 i ponownie wygładzone), na istniejących oknach `nav-field.ts` (`FLEE_WINDOW`), z ADR-em i pomiarem budżetu W-3.
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: przechodzień przeniesiony do (275,4; −123,9), gracz 2 m na wschód: najwyżej 2 skoki kursu w 5 s i odległość od gracza co najmniej `FLEE_RADIUS`, na ziarnach 3, 17, 29; testy `flee-wall` zielone.

### G-979 Neon z napisem rysowany z obu stron: lustrzany tył widać zza drugiego napisu albo ściany z wyższych punktów
- Ważność: S4 · Zasięg: wszystkie neony z napisem w mieście (buildNeon, backFaceCulling = false); np. dwustronny neon TARG ZAMKOWY widziany z wiaduktu Alei Tysiąclecia ok. 45 m na północ
- Opis: Renderer rysuje płytę neonu z obu stron, więc tył napisu czyta się lustrzanie. Na poziomie placu tyły zasłania dach albo drugi napis, z wyższych punktów widać je (przegląd kuratora #1059). Poprawka w rendererze: napis tylko od przodu (litery na przedniej ścianie płyty, tył płyty ciemny), osobnym PR.
- Status: naprawione (26.11, PR #1060 scalony); wcześniej: zgłoszone (26.11, przegląd kuratora #1059)
- Pakiet właściciela: packages/engine (renderer)

### G-978 Flaga zajętego auta zaparkowanego trzyma jego indeks w PARKED_CARS: po zmianie aut w mieście zapis opróżnia cudze stanowisko
- Ważność: S3 · Zasięg: każdy zapis z autem ukradzionym z parkingu albo krawężnika (ADR-0097), po każdej zmianie zbioru aut (26.11: #1044, #1048, #1051, #1054)
- Opis: parkedTakenFlag(index) zapisywał parked-taken:<indeks>, a indeks auta w PARKED_CARS przesuwa się, gdy przybywa albo ubywa aut (moduły parkingów T-357: +112). Po aktualizacji gra wczytana z zapisu chowała inne auto, a ukradzione stało znowu na swoim miejscu. Poprawka: flaga nazywa auto miejscem na siatce 0,1 m (parked-taken:x,z), takenParked czyta je przez mapę miejsc; flaga starego zapisu z indeksem czytana jak dotąd.
- Status: naprawione (26.11, PR #1058 scalony); wcześniej: naprawione na gałęzi fix/g978-zajete-auto (26.11)
- Pakiet właściciela: packages/sim (content/parked-taken.ts)
- Test przyjęcia: packages/sim/test/parked-taken.test.ts

### G-977 Rząd aut przy parapecie tarasu Placu Katedralnego: 1 auto z 11 stanowisk, na ortofoto ok. 13
- Ważność: S4 · Zasięg: parking w179262652, rząd południowy x 552–590, z −199…−195
- Opis: Rząd biegnie 5,5 m od alejki i zbiega się z murem w590597335 na zachód: tył hatchbacka 0,29–0,56 m od osi muru przy x 554–570 (vana 0,01–0,30), więc stanowiska odpadają na BREAK_ROOM 0,6 m (G-976). Ortofoto 2025-04: auta prostopadle z tyłami 0,5–0,9 m od osi. Propozycja: stanowisko przy linii nieciągłości cofa auto do 0,6 m od linii zamiast je odrzucać. T-352.
- Status: naprawione (26.11, PR #1051 scalony); wcześniej: zgłoszone (26.11, przegląd kuratora PR #1048)
- Pakiet właściciela: packages/sim (parked-cars.ts, aisle-bays.ts)
- Naprawa (26.11, gałąź fix/g977-rzad-parapet): stanowisko dochodzące do linii nieciągłości odsuwa auto wzdłuż jego osi od muru (najwyżej 1 m) do 0,6 m od linii zamiast je odrzucać; w rzędzie przy parapecie 9 aut zamiast 1 (stanowiska wolne według SQUARE_TAKEN), w mieście 191 zamiast 183; baza skanu bez zmian

### G-975 Wierzch muru oporowego pochylony rysunkiem o spadek stopy, a kolizja płaska: parapet 0,21–0,35 m nad tarasem Placu Katedralnego
- Ważność: S4 · Zasięg: 4 końce kawałków muru tarasu Placu Katedralnego (x 558,2; 565,3; 597,9; 601,3)
- Opis: Rysunek muru (shearedBox w packages/engine/src/renderer/mapcity/barrier-models.ts) pochyla wierzch kawałka o spadek stopy (rise), a bryła kolizji ma płaski wierzch na poziomie wyższego końca. Przy murach oporowych na liniach nieciągłości (T-351) rysowany parapet ma na czterech końcach kawałków 0,21–0,35 m nad wyższą stroną (na main −0,49…0,25 m), a przy x 601,3 niewidoczna kolizja stoi do 0,62 m nad rysowanym wierzchem (przegląd kuratora G-972, 26.11). Poprawka: wierzch rysowany tak jak kolizja (poziomy) dla murów oporowych przy linii nieciągłości; kontrola skanu: rysowany wierzch muru oporowego przy linii nieciągłości mniej niż 0,45 m nad wyższą stroną, baza 4. Odsyłacz T-351.
- Status: naprawione (26.11, PR #1050 scalony); wcześniej: zgłoszone (26.11, przegląd kuratora G-972)
- Pakiet właściciela: packages/engine (renderer/mapcity)
- Naprawa (26.11, gałąź fix/g975-wierzch): kawałek muru oporowego trzymający uskok leży od najniższej z dolnej strony na końcach i w środku, bez pochylenia (rise 0, jak levelTop fundamentów fary), z wierzchem poziomym na parapecie 0,5 m nad najwyższą górną stroną; rysunek i bryła kolizji mają ten sam poziomy wierzch. Test: barriers.test.ts (G-975), w tym wierzch co najmniej 0,45 m nad górną stroną na obu końcach i w środku każdego kawałka

### G-969 Murek 1,4 m na odcinku x 605–612 przed fasadą katedry, gdzie NMPT nie widzi muru
- Status: naprawione (26.11, PR #1049 scalony); wcześniej: zgłoszone (24.11, przegląd kuratora K5a)
- Gdzie: w232362979, odcinek (604,8; −199,4) → (605,2; −202,7) → (610,0; −202,2) → (611,0; −202,1)
- Dowód: NMPT ±0,1 m nad terenem po obu stronach (−5,0…−5,3), bez uskoku NMT; po K5a (T-350) cały mur ma jedną wysokość 1,4 m od osi
- Ważność: S4 · Zasięg: ok. 7 m muru
- Poprawka: odcinek jako niski krawężnik (ok. 0,3 m) albo poza importem po potwierdzeniu zdjęciem od Królewskiej
- Pakiet właściciela: tools/osm-import
- Przegląd kuratora PR #1049 (26.11) runda 1: NIE PRZYJĘTE. Próg x > 604,9 bez górnej granicy obniżał do 0,3 m cały mur w232362979 na x 605–643 (15 kawałków), także x 627–643, gdzie NMT ma uskok 0,45–1,38 m, a NMPT parapet 0,4–0,8 m. Poprawka: krawężnik tylko do x 611,3, reszta 1,4 m; test na x > 612.
- Przegląd kuratora PR #1049 runda 2 (26.11, 5db2623b): PRZYJĘTE. Krawężnik 0,3 m tylko na x 605,0–611,25 (5 kawałków, do (611,5; −204,8)), x 613–641 mur 1,4 m jak na main (9 kawałków), linia nieciągłości bez zmian.

### G-976 Dziura w murze oporowym tarasu Placu Katedralnego przy zaparkowanych autach
- Ważność: S3 · Zasięg: mur w590597335 przy x 558–561 i 573–576 na main (6 kolejnych miejsc po G-971)
- Opis: Mur oporowy ustępuje zaparkowanemu autu (barrierBlocked: byParkedCar, 0,35 m od karoserii plus pół grubości muru), a stanowiska parkingu na tarasie dochodzą do linii muru. Na main nie ma muru przy hatchbacku na (559,5; −197,69) ani przy vanie na (574,5; −196,26): krawędź tarasu stoi otwarta nad uskokiem ok. 2 m. Po wyrównaniu terenu przy licu (G-971) stanowiska przy murze przestały odpadać na spadku (LEVEL_DROP) i dziur przybyło do 4 (x 561–566, 569–580). Poprawka: auto trzyma 0,6 m od linii nieciągłości (pół grubości muru, odstęp bariery od auta, zapas), więc mur stoi na całej długości; test breaklines.test.ts sprawdza mur co 0,5 m.
- Status: naprawione (26.11, PR #1048 scalony); wcześniej: naprawione na gałęzi fix/g971-lico (26.11), znalezione przy G-971
- Pakiet właściciela: packages/sim (content)

### G-971 Nasyp przed licem i rów za parapetem murków tarasu Placu Katedralnego: uskok terenu zajmuje komórkę 1,25 m
- Status: naprawione (26.11, PR #1048 scalony); wcześniej: zgłoszone (25.11, przegląd kuratora K5b, T-351)
- Gdzie: linie nieciągłości `breaklines.ts` pod w590597335 (x 554,7…589,1) i w232362979 (x 584,6…604,8), Królewska
- Dowód: próbki co 0,5 m wzdłuż obu linii (sonda kuratora 25.11): w 79 z 80 przy jednym licu pochyłość ponad 0,5 m; przed licem nasyp do 1,85 m wysokości, szeroki zwykle 0,4 m (p90 0,9 m), za parapetem rów do 2,16 m głębokości, zwykle 0,55 m (p90 0,9 m)
- Ważność: S3 (przegląd kuratora runda 2: nasyp przed licem widać z chodnika Królewskiej z ok. 8 m, przy x 593 klin ok. 2 m wysokości na ok. 1 m szerokości) · Zasięg: ok. 50 m muru, widoczne z Królewskiej
- Poprawka: dociąganie węzłów siatki do linii nieciągłości (siatka zgodna z krawędzią, jak w TIN) albo mur oporowy z odsadzką na pełną komórkę; kontrola `wall-face-bank` (próbka co 0,5 m wzdłuż `BREAKLINES`, różnica gruntu przy licu ponad 0,5 m względem poziomu strony), baza 79
- Pakiet właściciela: packages/sim (content/lublin)

### G-973 Blok dwóch garaży z niebieskim dachem w parkingu przy Nadstawnej: brak w OSM i w grze, asfalt alejki przez jego miejsce
- Status: naprawione (26.11, PR #1046); wcześniej: zgłoszone (25.11, przegląd kuratora #1037 runda 3, T-356)
- Gdzie: parking w73976159 przy Nadstawnej, ok. (743…749,5; 479…485), przy południowym końcu szopy T-356
- Dowód: ortofoto PZGiK: blok ok. 6,5 × 6 m z niebieskim dachem; w OSM i w grze bez budynku, nawierzchnia alejki przechodzi przez jego miejsce (nakładka kuratora `topo-1037/r3-crop.png`)
- Ważność: S4 · Zasięg: jeden blok, widoczny z parkingu
- Poprawka: korekta budynku w `corrections-podzamcze.ts` z ortofoto, jak szopa T-356; razem z pozycją backlogu o autach na parkingach
- Pakiet właściciela: tools/osm-import

### G-972 Parapet muru przy biegu schodów tarasu Placu Katedralnego schodzi pod stopnie
- Status: naprawione (26.11, gałąź fix/g972-parapet); wcześniej: zgłoszone 25.11 (przegląd kuratora K5b runda 2, T-351)
- Gdzie: kawałek muru w232362979 na (586,2; −200,65) wzdłuż biegu w565845673, Królewska
- Dowód: wierzch kawałka poziomy na −3,66; od strony schodów parapet maleje z ok. 1,1 m do −0,2 m, na x 587,4…587,8 wierzch pod stopniem; ok. 0,5 m krawędzi biegu bez osłony nad spadkiem ok. 1,3 m na chodnik (sonda kuratora 25.11). Przed zmianą muru przy biegu nie było wcale
- Ważność: S4 · Zasięg: jeden kawałek muru, ok. 0,5 m
- Poprawka: dla kawałków przy linii nieciągłości wierzch = maksimum poziomu wyższej strony z końców i środka kawałka + `RETAINED_PARAPET` (`barriers.ts`); kontrola `wall-parapet-under-flight` (kawałek przy linii nieciągłości, którego wierzch schodzi pod poziom biegu po stronie schodów), baza 1
- Pakiet właściciela: packages/sim (content/lublin)
- Naprawa (26.11): wierzch kawałka muru przy linii nieciągłości to najwyższy poziom wyższej strony z obu końców i środka + `RETAINED_PARAPET` (`barriers.ts`), więc przy biegu wznoszącym się wzdłuż muru parapet stoi nad stopniami także przy górnym końcu kawałka. Test w `barriers.test.ts` (bieg 0,45 m na metr) pada bez poprawki.

### G-974 W grupie Hebi sylwetka członka rysuje się podwójnie, a kurtki rzucają kolce do innych postaci
- Status: naprawione (26.11, gałąź fix/kurtka-kolce); wcześniej: zgłoszone 26.11 (uwagi użytkownika z 25.11: kurtka „dalej się buguje, szczególnie w grupach gangowych”, oraz „dziwne połączenia między postaciami jak szpikulce”, czasem w cieniu)
- Gdzie: grupy terytoriów (`territory-groups.ts`), sprawdzone pod Grodzką (650; 70), w dzień, z modelami postaci; dotyczy co najmniej jasnowłosego wariantu `ganger.vrm`
- Dowód: zrzuty z bliska z kurtką i bez kurtki (build z kurtką wyłączoną w `catalog.ts`) pokazują to samo: gołe nogi w skarpetach i butach w jednym miejscu, czarne spodnie i kontury rąk przesunięte obok, druga para butów. Kurtka nie jest przyczyną. Wykluczone: pożyczanie spodni (`bottomFrom` wyłączone, bez zmiany), przycięcie tekstury spodni (alfa poniżej 128 na 0,4% tekstury), przebicie skóry przez spodnie (skinning na CPU w pozach idle, talk, phone, smoke: 0 z 526 wierzchołków skóry nóg poza spodniami), wygaszanie `body-dither` (tylko gracz). Ta sama postać wyizolowana (pozostałe siatki ukryte) stoi czysto, ale z pistoletem maszynowym obok opuszczonej dłoni. Hipotezy do sprawdzenia: dwa byty albo dwie instancje modelu w jednym miejscu w trakcie czynności grupy; broń na dłoni szkieletu proceduralnego w innej pozie niż model.
- Ważność: S3 · Zasięg: grupy gangu w całym mieście, widoczne z kilku metrów
- Poprawka: najpierw odtworzenie w teście sesji z fałszywym `RenderPort` albo w teście silnika (instancje modeli i ich pozy w czynnościach grupy); zrzuty w tym kontenerze wymagają ok. 90 s na start gry z modelami (limit `waitForGame` 60 s), skrypt diagnostyczny poza testami
- Pakiet właściciela: packages/engine (renderer)
- Przyczyna: `ShaderMaterial` Babylona 9.32 wiąże kości (`BindBonesParameters`) tylko przy zmianie materiału albo efektu (`mustRebind`). Kurtki i resztki ubrania i skóry pod nimi (`-rest`) mają materiał przycinany (`cut`), więc idą jedne po drugich w liście alpha-test z jednym materiałem i jednym efektem (macierze kości w teksturze, liczba kości poza definicjami): każda siatka po pierwszej brała szkielet poprzedniej postaci. Kurtka na `kaito.vrm` (117 kości) czytała szkielet `ganger.vrm` (67) i rzucała kolce do innych postaci (pomiar: ukrycie tej jednej kurtki, e683 10 m dalej, zdejmuje pas), a kurtki i skóra gangerów brały pozę innego członka grupy (druga sylwetka obok).
- Naprawa (26.11): toon materiał wiąże kości każdej siatki przy każdym rysowaniu (`onBindObservable`, `toon-material-factory.ts`). Test `toon-bones.test.ts`: dwie siatki ze szkieletami tego samego rozmiaru i jednym materiałem, druga dostaje swój szkielet (bez poprawki pada). Zrzuty grupy pod Grodzką przed i po: bez kolców, bez drugiej sylwetki.

### G-968 Uskok tarasu Placu Katedralnego pod murkami rozmyty na 8 m: schody na taras wznoszą się 0,39 m zamiast 2,3 m
- Status: naprawione (25.11, PR #1038, T-351, przegląd kuratora runda 2 PRZYJĘTE); wcześniej: w naprawie (gałąź `feat/katedra-taras`), zgłoszone 24.11 (przegląd kuratora K5a)
- Gdzie: murki w590597335 i w232362979 (zachodni odcinek), Królewska (554…605; −205…−195), schody w565845673 (584,5; −199,0) → (589,9; −198,5); klucz skanu `steps-count-osm stare-miasto-0-0 584,-199`
- Dowód: NMT: taras −2,2…−2,8, chodnik −3,7…−5,3 (uskok 1,0–2,8 m); siatka terenu komórki 5 m rozmywa go na ok. 8 m (z −204…−196): taras przy murku do 0,6 m za nisko, przy szczycie schodów 0,8–1,3 m (gra −3,66), chodnik u stopy do 0,36 m za wysoko, schody 15 stopni wznoszą się o 0,39 m, Figura Matki Bożej n6191145919 1,0 m pod tarasem
- Ważność: S3 · Zasięg: jeden taras (ok. 50 m muru), widoczny z Królewskiej i placu; `wall-step-smeared` w całym mieście ok. 26 kawałków (propozycja kontroli kuratora)
- Poprawka: linia nieciągłości terenu pod murem (breakline w NMT/TIN): siatka zagęszczona do 1,25 m w pasie ±3 m wzdłuż muru, punkty górnej strony na górnym poziomie NMT, dolnej na dolnym (etap K5b planu `docs/plany/archikatedra.md`), osobny PR z przeglądem kuratora
- Pakiet właściciela: tools/osm-import (teren), packages/sim (content/lublin)
- Naprawa (25.11, #1038): linie nieciągłości `breaklines.ts` (wzorzec breaklines z TIN/NMT), siatka `stare-miasto-0-0` 1,25 m, poziom strony odczytany 5,5 m od muru, bieg schodów rampą 3,6 m; schody wznoszą się 2,25 m (NMT 2,2–2,4); murki przy liniach od niższej strony z parapetem 0,5 m. Zostają G-971, G-972, G-969.

### G-961 Strzał TPP w sklepach Alchemii zaczyna się za cienką ścianą
- Status: naprawione (24.11, gałąź fix/g961-strzal-sciany); wcześniej: zgłoszone (S3: kucając z bronią przy ścianie sklepu gracz może trafić kogoś w sąsiednim lokalu albo na galerii)
- Gdzie: wszystkie 52 lokale galerii i frontu (`alchemia-shop-*`)
- Dowód: `packages/sim/test/tpp-shoulder.test.ts`, przypadek „from inside the rooms”: 1254 miejsca przy ścianach sklepów (1261 przy osobnej grze na każdy pokój), w których linia celowania 0,55 m w bok zaczyna się za ścianą. Ściany boczne i działowe lokali mają 0,1–0,2 m. Zmierzone 22.11, gdy sklepy stały się osobnymi wnętrzami; wcześniej test liczył tylko obrys galerii.
- Poprawka: jak G-275 i G-939, czyli ściany lokali grubsze (0,25 m) albo linia celowania przycięta do pomieszczenia gracza. Baza w teście tylko spada.
- Naprawa (24.11): strzał zaczyna się na linii barku, ale przed tym, co stoi między okiem a barkiem (`shotOrigin` w `packages/sim/src/world/hitscan.ts`, 5 cm przed przeszkodą); wzorzec: sprawdzenie przeszkody przed lufą w strzelankach TPP (najpierw ślad od postaci do przesuniętego punktu startu). Używają go strzał gracza, odbicie pocisku i asysta celowania. Test `tpp-shoulder.test.ts` pada bez poprawki (8 miejsc poza Alchemią) i przechodzi z nią: 0 w pokojach, 0 w sklepach Alchemii (było 1254), 0 w galerii.

### G-967 Meble ulic wiszą albo toną tam, gdzie płyty terenu zmieniają grunt
- Status: naprawione (24.11, PR #1017); wcześniej: zgłoszone (S4: latarnia z koszem 0,2 m nad gruntem, krzewy do 0,39 m nad)
- Gdzie: całe miasto, 28 miejsc; m.in. latarnia `lamp-pastoral` z `hanging-basket` (686,0; 35,8) nad płytą fary T-347, (328,8; -90,2) -0,25 m, krzewy przy (562; 131) do +0,39 m
- Dowód: przegląd kuratora 24.11 (PR #1015): generator mebli bierze wysokość z surowego NMT (`props-site.ts`, `heightAt`), a gra kształtuje teren płytami i rampami (`PADS`, `RAMPS`), więc |y − groundY| w 0,15–1,5 m w 29 miejscach na gałęzi #1015 (27 bez płyty fary).
- Poprawka: generator mebli czyta ukształtowany teren gry (`groundY`, jak `decal-walls.ts`), z kontrolą skanu `street-prop-off-ground` (proponowana przez kuratora, baza do zejścia do 0).

- Naprawa (24.11): `onShapedGround` w `tools/osm-import/src/props-build.ts` kładzie na ukształtowany teren gry (`groundY` z `decal-walls`) każdy mebel, którego wysokość jest surowym NMT; kontrola skanu `street-prop-off-ground` (|y − groundY| 0,15–1,5 m, bez drzwi, figur, naklejek, tabliczek, kratek i elementów placów budowy): 24 miejsca na main, 0 po poprawce, latarnia nad płytą fary T-347 na −3,6.

### G-966 Słupy daszka nad straganami Targu na Ruskiej w płótnie straganów
- Status: naprawione (24.11, PR #1016); wcześniej: w PR (S4: słup 0,25 m przechodzi przez daszek straganu); gałąź fix/g966-slupy: płótno straganu co najmniej 0,3 m od środka słupa (`POST_CLEAR`), 7 straganów bliżej niż 0,3 m przed poprawką, 0 po niej
- Gdzie: Targ na Ruskiej, daszek w1547216433 (G-063), słupy (765,8; 566,4) i (770,9; 564,4); T-346
- Dowód: przegląd kuratora 24.11 (PR #1014): 2 stragany ze słupem w płótnie (odstęp 0,05 i 0,00 m), 4 bliżej niż 0,3 m; na main 21 i 26. Generator straganów (`props-market.ts`) nie zna słupów zadaszeń. Słupy leżą na południowej krawędzi daszka z OSM, ok. 0,85 m w głębi prawdziwego dachu.
- Poprawka: stragany omijają słupy zadaszeń (kontrola jak `clearOf` dla brył), ewentualnie krawędź daszka według ortofoto; kontrola skanu `prop-on-canopy-post` (płótno bliżej niż 0,125 m od słupa, baza 2) proponowana przez kuratora.

### G-964 Stragany Targu na Ruskiej stoją w alejkach między namiotami
- Status: naprawione (24.11, PR #1014); wcześniej: S4, stragan obok prawdziwego namiotu, nie pod nim; namioty z ortofoto w planie mebli, 154 stragany pod 20 dachami, przegląd kuratora 24.11 przyjęty z uwagami (naniesione)
- Gdzie: Targ na Ruskiej (podzamcze-0-1, 1-1, pas z 580–590 w 0-2 i 1-2); T-341
- Dowód: przegląd kuratora rzędu Podzamcza (23.11): pod namiotami z ortofotomapy stoi 91 ze 164 straganów, na main 101 ze 155; 7 nowych straganów na pasie z 580–590 stoi poza namiotami. Faza rzędów jest brana z prostokąta obrysu targu, który z nowym rzędem objął cały wielokąt.
- Poprawka: oś i faza rzędów wzdłuż namiotów z ortofotomapy (najpierw domapować namioty); kontrola skanu `market-stall-off-tent` proponowana przez kuratora.

### G-962 Zawrotki na ślepych końcach Szkolnej i Słowikowskiego wychodzą wierzchołkiem za koniec jezdni
- Status: naprawione (23.11, gałąź fix/g962-zawrotki, PR po G-966, który jest w main: #992); wcześniej: zgłoszone (S4: auto na zawrotce muska plac przez ok. 0,1 m)
- Gdzie: nowy rząd Podzamcza (23.11): Szkolna (843,5, 552,5), gdzie jezdnia przechodzi w deptak, i Słowikowskiego (997,2, 591,0)
- Dowód: `packages/sim/test/ground-readers.test.ts`, „keeps the car lanes on the carriageway”: wierzchołek półokręgu `uTurn` leży na płaskim końcu jezdni, a `surfacesAt` daje tam plac. Ten sam rodzaj co znany `Ciasna:b 583.1,575.5`; obie zawrotki w `KNOWN_OFF_ROAD` z odnośnikiem do tego wpisu.
- Poprawka: `turnRound` cofa zawrotkę na ślepym końcu o promień i zapas, tak by wierzchołek został na jezdni (zmiana pasów w całym mieście, osobny PR). Test przyjęcia: punkty znikają z `KNOWN_OFF_ROAD`.
- Naprawa (23.11): `turnRound` (`packages/sim/src/content/traffic.ts`) cofa oba pasy o promień półokręgu i 0,5 m zapasu (`TURN_CLEAR`), więc wierzchołek zawrotki zostaje 0,5 m przed końcem pasów, na jezdni. Z `KNOWN_OFF_ROAD` znikają oba punkty G-962 i znany wcześniej `Ciasna:b 583.1,575.5` tego samego rodzaju. Zmienia wszystkie zawrotki w mieście o 0,5 m.
- Zależność (23.11): zawrotki krótsze o 0,5 m przestawiły rozkład aut i test pętli przy deptaku odsłonił G-966 (auta z Bajkowskiego stojące na szwie pętli). Ten PR idzie po naprawie G-966; z nią test pętli przechodzi.

### G-1008 Auta z Bajkowskiego stoją na szwie pętli przy deptaku i blokują pętlę, gdy gracz patrzy
- Numer: do 29.11 zdublowany jako G-966 (ten sam numer ma wpis o słupach daszka Targu na Ruskiej); przenumerowany razem z odwołaniami w kodzie ruchu.
- Status: naprawione (23.11, gałąź fix/g966-kieszen-petla, PR w drodze); wcześniej: zgłoszone (S4: auto stoi na pasie pętli, auta pętli czekają za nim, po kilku sekundach przeskakują na rozkład)
- Gdzie: kieszeń na południe od deptaka (T-324), szew pętli `Lubartowska#13:b>Królewska#18:b+Królewska#18:f>Lubartowska#13:f+ring` przy (457,5; −153,9), początek zawrotki na Królewskiej
- Dowód: trasy prawego i lewego pasa Bajkowskiego (`deptakMouthRoutes` w `packages/sim/src/content/traffic-deptak.ts`) kończą się w `back[0]`, dokładnie na szwie pętli, na tym samym pasie. Pojazd na końcu trasy, którą gracz widzi, stoi (`traffic-system.ts`, „held while the player watches”), więc auta pętli stają za nim (s ≈ 256 z 272) i po zwłoce wracają na rozkład skokiem. Sonda 23.11 (seed 3, 8:00, gracz 8 m od szwu): auto trasy 115 stoi na końcu (0,0 m od szwu), auto pętli 3003618 czeka 16 m przed szwem i przeskakuje z 256,1 na 54,9. Test `traffic-deptak.test.ts` („drives a ring vehicle on from its end to its start in view”) przechodzi na main przypadkiem: w jego 45 s żadne auto z Bajkowskiego nie dojeżdża do końca. Każda zmiana długości pasów (np. G-962, zawrotki o 0,5 m krótsze) przestawia rozkład i test pada.
- Poprawka: kieszeń bez końca trasy na pasie pętli. Wzorzec: graf pasów z przejściem na następny pas (lane links), jak w symulacjach ruchu: auto z Bajkowskiego na końcu przechodzi na pętlę zamiast stać, a pętla oddaje nadmiar poza wzrokiem gracza; albo wyjazd z kieszeni z powrotem na Bajkowskiego na zachód (przegląd kuratora, T-324). Test przyjęcia: żadne auto innej trasy nie stoi na pasie pętli; test pętli przechodzi przy innym rozkładzie (np. z G-962).
- Decyzja użytkownika (23.11): auta przechodzą na pętlę z osobnym rozkładem (nie wyjazd z kieszeni).
- Naprawa (23.11): trasa aut, która kończy się na początku pętli, na jej pasie i w jej kierunku, dostaje dowiązanie `then` (`ontoRings` w `traffic-deptak.ts`, wzorzec: następnik pasa w grafie pasów). Takie trasy są trzy: dwa pasy Bajkowskiego i wyjazd z P-1 Alchemii (`alchemia-p1:out`, znaleziony sondą: jego auto też stało na szwie). Auto, które dojedzie do końca takiej trasy w polu widzenia gracza, nie staje, tylko jedzie dalej po pętli jako gość (`VehicleState.guest`). Gość nie ma rozkładu na pętli, jedzie w jej tempie za poprzednikiem, a na jej szwie poza wzrokiem gracza znika. Jego trasa wystawia je wtedy od nowa według własnego rozkładu. Test: `traffic-deptak.test.ts` (ziarno 4, auto lewego pasa Bajkowskiego dojeżdża do końca w pierwszej sekundzie, po 4 s jest na pętli jako gość i 8 m za szwem; bez poprawki stoi na końcu trasy 31). Z poprawką zawrotek G-962 test pętli przechodzi.

### G-963 Schody przy Szkolnej wchodzą końcem na jezdnię
- Status: naprawione (23.11, gałąź fix/g963-schody-szkolna, PR w drodze); wcześniej: zgłoszone (S3: schody leżą na pasie ruchu, auta jadą po stopniach)
- Gdzie: Szkolna przy (864,5, 601,8), schody (862,7–882,7, 593,8–604,7) w podzamcze-1-2
- Dowód: ten sam test: punkt pasa `Szkolna#109` na kawałku `steps`; zachodni koniec schodów zachodzi ok. 1,5 m na jezdnię. Punkt w `KNOWN_OFF_ROAD` z odnośnikiem.
- Poprawka: import przycina schody do krawędzi jezdni, jak chodniki przy skrzyżowaniach. Test przyjęcia: punkt znika z listy, a skan nie ma schodów na jezdni.
- Naprawa (23.11): `chunkGround` tnie każdy bieg schodów kawałkami jezdni chunku (asfalt lub kostka pasa jezdni i jego poszerzeń, zebry, krawężniki), z dokładnością do milimetra jak podział gruntu (`flightsOffRoads` w `steps-cut.ts`), przed `offSteps`. Przycięte 5 biegów: Szkolna (G-963, 3 m), bieg (888; 625) w podzamcze-1-2, (1100; 655) w podzamcze-2-2, (668; −203) i (758; −210) w stare-miasto. Skan: znika `car-lane-off-road podzamcze-1-2 860,600`; przybywa `steps-riser-norm podzamcze-1-2 883,597` (G-965, przyjęte świadomie). Próba z cięciem pasów przed zaokrągleniem do 0,1 m dawała szczelinę przy skośnym boku drugiego biegu (`ground-strip-gap`) i przesunięty klucz `kerb-gap-bare`, cięcie w chunku ich nie daje.

### G-960 Schody A i B w piwnicy W-3 niewidoczne
- Status: zamknięte 22.11: nie błąd gry. Spec roboczy wołał `teleport(page, x, y, z)`, a pomocnik e2e bierze `(x, z, yaw, pitch, y)`: gracz stał w (2530; z −33), daleko od W-3, więc propsy chunku `nabrzeze-w3` (schody, drzwi, drabiny) się nie wczytały, a kamera z `view()` patrzyła na pustą piwnicę. Z poprawnym teleportem schody A i B są widoczne (33 propsy w wypieku W-3).
- Ważność: S2 · Zasięg: schody A (x 2517..2525, z 402..403,8) i B (x 2539..2541, z 397,6..403,6) z `tessen-w3/basement.ts` istnieją w symulacji jako bryły z `slope` (gracz po nich chodzi), ale gra ich nie rysuje: w zrzucie z wnętrza piwnicy widać podłogę, szafki i otwory w stropie, a pod nowymi poręczami z Blendera nie ma stopni. `indoor()` zostawia schody jako widok bytu („Stairs, ladders and doors stay as they are”), a hala piwnicy jest wypiekana z `W3_INSIDE_BLOCKS` bez nich; przypuszczalnie widok bytu schodów pod ziemią (w sklepieniu `GroundVault`) nie powstaje albo jest zasłonięty
- Pakiet właściciela: packages/engine (`tessen-w3/w3-inside-geometry.ts` albo widoki bloków z `slope`), ewentualnie packages/sim (`indoor()`)
- Test przyjęcia: test renderera, że schody A i B mają siatkę w scenie po wejściu do piwnicy; zrzut z (2521; -31; 399,5) w stronę schodów A pokazuje stopnie pod poręczą
- Dowód: zrzut `w3-piwnica-schody-niewidoczne.png` z sesji 22.11 (spec roboczy, widok z boku schodów A)
- Trop (22.11): schody są propsami w pokojach W-3 (`inW3Interior`), więc idą do wypieku `W3PropBake` (`w3-prop-bake.ts`): ich własna siatka gaśnie, gdy wypiek je rysuje, a wypiek pokazuje się z halą (`setShown`). Do sprawdzenia w grze: czy wypiek grupy schodów powstaje (`MergeMeshes` zwraca null przy różnych atrybutach) i czy jest włączony, gdy oko jest w piwnicy.

### G-959 Ściany przy sąsiednim budynku pominięte, choć sąsiad zasłania je tylko w części: dziura w budynku
- Ważność: S2 · Zasięg: 74 ściany Lublina, 76 m dziur (największe: 9 m na ścianie 72 m przy (2536; 406), 5,7 m przy (−155; −108), 4,5 m przy (416; −152) i (218; 60)); szczyty dachów dwuspadowych tak samo
- Opis: Polecenie użytkownika 21.11 („budynki z przezroczystymi ścianami”). Ścianę, przy której stoi inny budynek, `hiddenWall` pomijała, gdy sąsiad był dość wysoki w trzech próbkach (15%, 50%, 85% długości, 0,6 m od ściany). Sąsiad krótszy niż ściana, kilku sąsiadów z przerwami albo sąsiad z wcięciem zostawiali odcinek ściany bez sąsiada i bez ściany: przez dziurę widać pusty środek budynku, a jego dalsze ściany są od tyłu, więc obcięte, i budynek wygląda na przezroczysty (zrzut (416; −152): oświetlona ulica za budynkiem). Kierunek ścian był dobry: `cleanRing` ustawia obrysy przeciwnie do wskazówek zegara, obrysów samoprzecinających się nie ma.
- Status: naprawione (21.11, `fix/sciany-przy-sasiedzie`)
- Pakiet właściciela: packages/engine (`renderer/mapcity/facade-frame.ts`, `roof-shapes.ts`)
- Poprawka: ściana dostaje `hiddenTo`, najniższy wierzch sąsiadów wzdłuż całej jej długości, próbkowany co 0,1 m od 2 cm od końców (−∞, gdy któryś odcinek jest odkryty); pominięcie ściany i szczytu dachu czyta `hiddenTo`. `coveredTo` z trzech próbek zostaje dla szyldów, kabli i kalkomanii; importer kalkomanii (`decal-walls.ts`) pomija ścianę zasłoniętą w trzech próbkach jak dotąd (kalkomania na takiej ścianie mogłaby trafić w sąsiada), więc tablice mapy się nie zmieniają. Pominiętych ścian 575 → 388; ściany odsłonięte w części rysuje się jako ślepe (bez okien).
- Test przyjęcia: `packages/engine/test/hidden-walls.test.ts`: trzech wąskich sąsiadów nad próbkami nie ukrywa ściany; w całym Lublinie żadna pominięta ściana nie ma odkrytego odcinka (sprawdzane co 0,1 m) i żadna ściana nie jest zwrócona do wnętrza swojego budynku. Bez poprawki oba testy padają.

### G-904 Stopy wychodzą z piwnicy W-3 na teren o 2,2 m w jednym kroku (2474,9; 408,5)
- Ważność: S3 · Zasięg: piwnica W-3, wyjście przy (2474,9; 408,5)
- Opis: Znalezione przy G-903: stopy z podłogi piwnicy (−30,2) wychodzą na teren (−28,0), +2,18 m w jednym kroku, także w pełnej symulacji z kolizjami (4 przypadki gracza po poprawce G-903). Bez pomostu, więc reguła deckSide tego nie obejmuje. Sondy: scratchpad g903-sim-probe.test.ts.
- Status: zamknięte (20.11, artefakt sondy 17.11); wcześniej: nie potwierdzone (artefakt sondy, 17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (ruch, W-3)
- 17.11 (orkiestrator, tryb bez agentów): w grze się nie odtwarza. Skok jest tylko wtedy, gdy gracz zostaje postawiony na stojąco w kolektorze przy x 2474-2476 (teleport sondy; tam nad stropem leży pokład 5 z BRIDGE_DECKS nabrzeze-0-1). Gra tego nie daje: do kolektora wchodzi się w kucki (W3_CULVERT_ENTRY), pod stropem nie da się wstać (puszczone kucanie zostawia crouched), chód w kucki i na stojąco przez x 2481-2468 przy z 406,6/407,2/407,8 trzyma podłogę −30,2 (u wylotu −30,05), a zapis i wczytanie w x 2472,5-2477 zostawiają ją na −30,2 w kucki. Sondy: g904.test.ts, g904b, g904c (usunięte po pomiarze).

### G-900 Zapis w trakcie pościgu gubi zgłoszenie przestępstwa, które przychodzi chwilę później
- Ważność: S3 · Zasięg: zapis i wczytanie w trakcie pościgu walczącego z treści
- Opis: Łowca G-899: hebi-bramowa, gracz ucieka sprintem, ziarna 3, 4, 5, zapis w kroku 1005 od startu pościgu (gracz 51 m od walczącego). Po 16 krokach gra żywa ma domain.heat poziom 1 (frakcja hebi, searchLeft 20, cooldown 7,98) i reinforcements.sent 1; wczytana ma heat 0 i reinforcements undefined. Stan przed zapisem identyczny. Przypuszczalnie licznik zgłoszenia (telefon świadka, m.call w crowd, WITNESS_CALL_SECONDS w crime-system.ts) poza zapisem; może się pokrywać z G-891. Sondy: scratchpad g899-heat.txt.
- Status: zamknięte (20.11, artefakt sondy 16.11); wcześniej: nie potwierdzone (artefakt sondy, 16.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim, packages/persistence
- Naprawiacz 16.11: artefakt sondy, zapis bez calmForSave. Gra zapisuje przez SaveController.snapshot() → sim.calmForSave() → settleCalls (G-240), więc zgłoszenie w toku przychodzi w chwili zapisu w obu grach. Z calmForSave 0 rozjazdów heat w ok. 400 zapisach (Lublin, 576,-24, ziarno 3), bez niego sygnatura G-900 (289+16). Sonda: scratchpad g900/g900-probe2.test.ts. Skutek projektu: zapis w trakcie rozmowy świadka przyspiesza zgłoszenie najwyżej o 5 s.

### G-899 Walczący z treści po wczytaniu w trakcie pościgu stoi jeden krok (velocity undefined, yaw o 0,1)
- Ważność: S4 · Zasięg: zapis i wczytanie w trakcie pościgu walczącego z treści (np. hebi-grodzka)
- Opis: Sonda weryfikatora #647: po wczytaniu w trakcie pościgu walczący z treści stoi jeden krok, velocity undefined, yaw różni się o 0,1; hash rozjeżdża się od pierwszego kroku (24 z 33 zapisów, tick 543). Tak samo na main. Sonda ręcznie zmieniała alerted i pozycję, więc do potwierdzenia przez łowcę (scratchpad v-g896-sl-*.json). Pokrewne G-883 (v41: prędkości).
- Status: zamknięte (20.11, nie potwierdzone przez łowcę 16.11); wcześniej: nie potwierdzone (łowca 16.11); wcześniej: do potwierdzenia
- Pakiet właściciela: packages/sim, packages/persistence
- Łowca: 0 rozjazdów w ok. 700 zapisach (hebi-grodzka, hebi-bramowa, ziarna 3-5, strzał z 9 i 22 m, ucieczka sprintem). Sonda #647 daje 21 z 30 tylko po ręcznym przeniesieniu walczącego 130 m od posterunku. Hipoteza nieuzasadniona: zimna pamięć nawigacji (nav-memo, chase-queue) po wczytaniu w pościgu z objazdem bariery; tego wariantu nie sprawdzono. Pułapka sond: te same wejścia i yaw gracza obu symulacjom.
- Ta sama pułapka sondy co w G-900: zapis bez calmForSave.

### G-878 touch-layout scan card: .scan-note wjeżdża toast-in, pomiar w trakcie animacji jak G-852
- Ważność: S4 · Zasięg: e2e/touch-layout.spec.ts karta skanu
- Opis: .scan-note dalej używa toast-in 200 ms (+30 px); test może mierzyć w trakcie animacji pod obciążeniem; znalezione przy G-852
- Status: zamknięte (20.11, nie odtwarza się od 16.11); wcześniej: nie odtwarza się (16.11, partia s4-ui-tests); do zamknięcia przy przeglądzie, jeśli się nie pojawi; wcześniej: nowy
- Pakiet właściciela: e2e
- nie odtwarza się: .scan-note nie powstaje w teście karty skanu; hint-in 8 px przy zapasie 31-46 px; bez zmian w kodzie

### G-254 Drony liczą czas z zegara klatki (latają w pauzie)
- Status: zamknięte (20.11, nie do naprawy: decyzja użytkownika 18.11); wcześniej: nie do naprawy: decyzja użytkownika 18.11 rano, drony mogą latać w pauzie; wcześniej: zgłoszone (2.11, weryfikator ADR-0058 etap 7)
- Ważność: S4 · Zasięg: `packages/engine/src/renderer/drones/*` biorą `dt` klatki renderera, nie czas świata; w pauzie drony dalej lecą (tak samo tłum renderera)
- Poprawka: czas dronów (i tłumu) z czasu świata przez `RenderPort`, zatrzymany w pauzie; test
- Pakiet właściciela: packages/engine (renderer)

### G-868 touch-layout:503 flaky: karta dzielnicy zakrywa minimapę o 16×74 px
- Ważność: S4 · Zasięg: e2e/touch-layout.spec.ts:503, 844x390 i 800x370, en i pl
- Opis: Pada sporadycznie, także na czystym main e839d94; przechodzi w retry. W śladzie porażki na ekranie tylko karta dzielnicy, przyczyna nieustalona.
- Status: zamknięte (20.11, duplikat G-852, naprawionego w #608); wcześniej: duplikat G-852 (ten sam flaky touch-layout:503); prowadzone w G-852; wcześniej: nowy
- Pakiet właściciela: packages/ui

### G-863 Wypełnienia gołej ziemi odrzucane przez crossesItself po cięciu
- Ważność: S4 · Zasięg: ok. 40 miejsc w mieście, największe (975,407) ok. 33 m², (373,-171) ok. 28 m²
- Opis: Zgłoszone przez naprawiacza G-853 r2: wypełnienie jest odrzucane przez crossesItself i miejsce zostaje gołe; mechanizm z main. Klucz frontage-bare 370,-170.
- Status: zamknięte (20.11, duplikat G-858); wcześniej: duplikat G-858 (to samo zgłoszenie z G-853 r2); prowadzone w G-858; wcześniej: nowy
- Pakiet właściciela: tools/osm-import

### G-891 Zakłócenia ulicy z wybuchu, alarmu i znalezienia ciała nie trafiają do zapisu
- Ważność: S4 · Zasięg: zapis dokładnie w kroku zdarzenia
- Opis: disturb() (sabotage-loud.ts:150, contract-system.ts:36, body-watch-system.ts:59) trafia do session.street.disturbances, których nie ma w zapisie; zapis w kroku wybuchu rozjeżdża hash od drugiego kroku. Znalezione przez weryfikatora W-3 3b (#633); klasa sprzed 3b.
- Status: naprawione (16.11, #637 scalony); wcześniej: naprawiony (PR #637); wcześniej: w PR #637; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- calmForSave czyści street.disturbances razem ze strachem tłumu (jak G-240); złote hashe bez zmian, bez v43; test w w3-sabotage-loud.test.ts

### G-888 Po wczytaniu gracz ma health.max 100 do pierwszego kroku player-control
- Ważność: S4 · Zasięg: wczytanie gry, apteczka w pierwszym kroku
- Opis: W grze źródłowej max 103 (np. podłoga determinizmu, zapis w kroku 786); apteczka w pierwszym kroku po wczytaniu leczy do 100. player-control-system.ts:267, factory.ts:60. Znalezione przez weryfikatora G-883, jest też na bazie.
- Status: naprawione (16.11, #636 scalony); wcześniej: naprawiony (PR #636); wcześniej: w PR #636; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-882 Efekty quickhacków (hackFx) nie trafiają do zapisu: po wczytaniu kamera po reboot_optics widzi od razu
- Ważność: S3 · Zasięg: zapis w trakcie quickhacka
- Opis: Znalezisko z W-3 etap 3: hackFx (np. blind z reboot_optics) nie jest zapisywany, więc wczytanie gry przywraca wzrok kamerze.
- Status: naprawione (16.11, w main); wcześniej: naprawiony (main 16.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim, packages/persistence

### G-881 barrier-detour-cost i traffic-bodies-shifted: podniesiony vi.mock w projekcie shared (isolate:false)
- Ważność: S4 · Zasięg: packages/sim/test/barrier-detour-cost.test.ts, traffic-bodies-shifted.test.ts
- Opis: Ten sam wzorzec co G-877: vi.mock nie sięga modułu już załadowanego w workerze; możliwa ta sama wada przy pewnej kolejności plików. Znalezione przy G-877.
- Status: naprawione (16.11, #615 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-g881, 74d3cfe); wcześniej: nowy
- Pakiet właściciela: packages/sim
- Wada realna: po pliku ładującym ../src vi.mock nie docierał (0 odczytów zmockowanego TRAFFIC_ROUTES wobec 91 597), testy przechodziły bez sprawdzania; resetModules + doMock + dynamiczne importy, strażniki (pas przesunięty < 0,05 m, routeAcrossLevels zmockowane).

### G-877 city-kit-loader.test.ts pada w workerze isolate:false, gdy city-kit-loader jest już w pamięci modułów
- Ważność: S4 · Zasięg: packages/engine/test/city-kit-loader.test.ts, projekt shared
- Opis: vi.mock city-kit nie działa, gdy moduł jest już załadowany w workerze (kolejność plików); znalezione przy G-865
- Status: naprawione (16.11, #611 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-s4-ui-tests, f83ba80); wcześniej: nowy
- Pakiet właściciela: packages/engine

### G-876 Karta podsumowania na telefonie zakrywa buffy i .gear pod celem
- Ważność: S4 · Zasięg: telefon, karta .debrief przy aktywnym buffie
- Opis: Karta od 84 px pod celem leży na .buffs (84 px) i .touch-mode .gear (92 px); znalezione przy G-846
- Status: naprawione (16.11, #611 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-s4-ui-tests, 7e83f9c; zależy od #607); wcześniej: nowy
- Pakiet właściciela: packages/ui
- gear na telefonie ma display:none; karta zakrywała buffy także na pulpicie 1024x600 @1, naprawione tą samą regułą

### G-865 model-donors.test.ts wyczerpuje pamięć przy wspólnym przebiegu kilku pakietów
- Ważność: S4 · Zasięg: packages/engine/test/model-donors.test.ts
- Opis: Zgłoszone przez naprawiacza G-853 r2: test:rerun kilku pakietów naraz kończy się brakiem pamięci w tym pliku; sam przechodzi.
- Status: naprawione (16.11, #608 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-test-reliability, 69b355a); wcześniej: nowy
- Pakiet właściciela: packages/engine
- przyczyna: NullEngine bez dispose w EngineStore, worker isolate:false (150 silników, 1722 MB po GC, OOM); setupFiles free-engines.ts; engine 1 worker: OOM -> 151/151; test:rerun engine ui app OK

### G-852 touch-layout: karta dzielnicy raz zachodzi na minimapę przy 844×390 en
- Ważność: S4 · Zasięg: e2e touch-layout, phone district card, skala 1
- Opis: Jedno przecięcie 16×74 px przy obciążeniu maszyny, powtórka zielona; możliwy flake e2e albo wyścig układu przy wczytaniu karty (znalezione przy PR #587)
- Status: naprawione (16.11, #608 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-test-reliability, e4d1d3f); wcześniej: nowy
- Pakiet właściciela: e2e, packages/ui
- 15.11 porządki rejestru: G-868 to duplikat; pada też na czystym main e839d94 (en i pl, 844x390 i 800x370), w śladzie tylko karta dzielnicy, przyczyna nieustalona.
- przyczyna: pomiar karty w trakcie animacji wejścia trzymanej przez brak klatek (toast-in +30 px = 16×74); test czeka na Animation.finished; dowód: wjazd 20 s pada bez/przechodzi z; 10/10 repeat

### G-846 Karta podsumowania zlecenia zakrywa komunikaty i cel, na 1024x600 wychodzi poza ekran
- Ważność: S3 · Zasięg: HUD przy skali 1: desktop 1280x720 przecina komunikat; telefon przecina cel, drążek i komunikat; 1024x600 poza ekranem
- Opis: Sonda e2e agenta skalowania 15.11; poza zakresem ADR-0085 (PR #587)
- Status: naprawione (16.11, #607 scalony); wcześniej: naprawiony (main 16.11); wcześniej: naprawiony na ccr-ec2c4269-ilh8k8-g846 (c55aa4c, 9e1517b), w PR; wcześniej: nowy
- Pakiet właściciela: packages/ui
- Test: e2e/ui-scale.spec.ts contract card (70 kolizji na main → 0) + packages/ui/test/debrief-zone.test.tsx; hint poza kontrolą, środek karty na telefonie nie przewija się palcem

### G-445 Rampa E Alchemii: kostka drapowana na siatce 2,5 m przebija stopnie
- Status: naprawione (20.11, #816 scalony); wcześniej: w naprawie (gałąź fix/alchemia-rowno-z-gruntem, kontrola `alchemia-off-ground`); wcześniej: zgłoszone (7.11, naprawiacz rundy 3 PR #343)
- Ważność: S4 · Zasięg: `drapedTriangles` (`DRAPE_GRID` 2,5 m) czyta teren przy x 435 (NMT w obrysie hali) i x 442,5 (wyższy grunt na wschód), więc paski kostki wychodzą ponad stopnie; poprawka: wyrównać teren pod obrysem hali przy ścianie E albo stopnie dopasowane do siatki drapowania
- Pakiet właściciela: packages/sim (content Alchemii), packages/engine (renderer/mapcity)

### G-958 Zebry pocięte granicą kawałka mapy i ścinki zebr bez pasów
- Ważność: S3 · Zasięg: 4 zebry przecięte granicą chunku i 5 ścinków (krakowskie, podzamcze, stare-miasto, nabrzeże)
- Opis: Pomiar orkiestratora 20.11 (sonda w scratchpadzie zebra/): 123 kawałki zebr (surface crossing) to 119 przejść. Każdy kawałek rysuje pasy z własnego obróconego prostokąta (planCrossing w crossing-plan.ts), więc przejście pocięte granicą chunku ma dwa niezależne rzędy pasów, a ścinek węższy niż 1 m dostaje sam asfalt bez pasów. (1) Pocięte granicą: (383,5; −20) krakowskie-2-0 + 2-1 (Bajkowskiego przy Alchemii; obok trzeci kawałek (383,8–386,9; −23,7…−21,1) przesunięty o 0,3 m i obrócony, z przerwą 0,4 m, oraz pasek 3,0 × 0,7 m bez pasów); (570; 160) stare-miasto-0-1 + podzamcze-0-0; (920; 472,5) podzamcze-1-1 + 2-1; (2500; 204,2) nabrzeże-0-0 + 1-0. (2) Ścinki trójkątne na granicach chunków bez reszty przejścia: (1119,1–1120; 264,3–274,1) podzamcze-2-0, pasek 0,9 m bez pasów; (−102,9…−98,2; −270…−268,4) krakowskie-0-0; trzy trójkąty podzamcze-0-0 przy x 520 (z 182,7–196,1). Poprawka: pasy z całego przejścia (scalić kawałki tego samego przejścia przed rysowaniem albo nieść oś i szerokość przejścia z importu), ścinki bez reszty przejścia usunąć z importu; nowa kontrola skanu (crossing-split / crossing-sliver).
- Status: naprawione (20.11, #819 scalony); wcześniej: w PR #819; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (crossing-bands, zebra-fit), packages/engine (mapcity/crossing-plan.ts)
- 20.11: poprawka w PR #819: kawałek przecięty granicą chunku niesie pierścień całego pasa (pole zebra), renderer liczy ramę pasów z całego pasa i przycina do kawałka. Do zrobienia osobno: przesunięty trzeci kawałek na Bajkowskiego (383.8–386.9; −23.7…−21.1) i osierocone drzazgi (podzamcze 1119–1120; 264–274, krakowskie-0-0 −102.9…−98.2; −270…−268.4, trójkąty przy x 520).

### G-948 Budka sieciowa planu na Placu Łokietka na drodze treści deptaka
- Ważność: S4 · Zasięg: Plac Łokietka (430; −100)
- Opis: Kontrola plan-prop-under-game (PR #803): ręczny punkt planu street.net-booths#1 leży na drodze treści z deptaka do Bramy Krakowskiej, więc import zawsze go zdejmuje. Poprawka: przesunąć punkt poza drogę albo usunąć z planu.
- Status: naprawione (20.11, #804 scalony); wcześniej: w PR #804 (20.11, gałąź fix/g948-budka-lokietka, df0c962), przegląd kuratora w toku; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (content/lublin plan)

### G-953 Auto ruchu przejeżdża przez przechodnia
- Ważność: S3 · Zasięg: ruch uliczny w całym mieście (traffic-system.ts, pushOut)
- Opis: Znalezisko przy G-951 (20.11): pushOut spycha tylko gracza; przechodzień (NPC) na pasie nie ma żadnej reakcji, a auto w ruchu przejeżdża przez niego. G-951 (PR #812) blokuje tylko pojawienie się auta w ciele.
- Status: naprawione (20.11, #815 scalony); wcześniej: w PR (20.11, gałąź fix/g953-auto-przez-przechodnia, 0daef3c); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-system.ts, ruch przechodniów)

### G-951 Auto rampy P−1 pojawia się w ciele gracza poza jego wzrokiem i go spycha
- Ważność: S3 · Zasięg: rampa P−1 Alchemii, trasa 109 (ruch uliczny comeAndGo)
- Opis: Pomiar agenta testu ramp-pass (20.11): ziarno 77, gracz x 411,05, z 8, kurs 0, krok 2720: auto 3003488 powstaje 0,55 m od osi gracza, w obrysie (szerokość 0,91 + promień 0,38), a ruch spycha gracza o 0,69 m na zachód. comeAndGo i crowded w traffic-system.ts nie sprawdzają gracza. Bliskie G-492. Poprawka: punkt pojawienia się auta poza obrysem ciał (gracza i NPC) albo odłożenie pojawienia.
- Status: naprawione (20.11, #812 scalony); wcześniej: w PR #812 (20.11, gałąź fix/g951-auto-w-ciele, c9d2845); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (systems/traffic-system.ts)

### G-946 Czekanie w trakcie ostrzeżenia gangu prowokuje gang
- Ważność: S2 · Zasięg: każdy posterunek gangu (TerritoryWarned), okno czekania
- Opis: Godz. 12:00, gracz 3 m przed posterunkiem hebi-bramowa z wyciągniętą bronią: przychodzi TerritoryWarned (3 s świata), potem wait 60 min. Skoki czasu wyczerpują ostrzeżenie bez szansy na schowanie broni: 3 zdarzenia TerritoryProvoked, grudge 5, prowokacja na kilka godzin. waitBlock (packages/app/src/presenters/wait.ts) nie blokuje czekania przy trwającym ostrzeżeniu (warnedUntil). Znalezisko agenta G-944 (sonda w scratchpad g944-probe3.test.ts).
- Status: naprawione (20.11, #802 scalony); wcześniej: w PR #802 (20.11, gałąź fix/g946-czekanie-ostrzezenie, 5295a17); wcześniej: w naprawie
- Pakiet właściciela: packages/app (presenters/wait.ts) albo packages/sim (territory-system.ts)

### G-944 Hideo po dojściu do domu na Bramowej wstaje i krąży
- Ważność: S3 · Zasięg: Stare Miasto, Bramowa, dom Hideo (droga „dom” z schedules.ts)
- Opis: Pomiar agenta G-943 na main (przed #800 i po nim): Hideo dochodzi do domu na Bramowej, siada albo zasypia, po czym wstaje i krąży ok. 20 m przez ok. 3 minuty gry, potem znów śpi. Oczekiwane: po dojściu zostaje w domu do następnego punktu harmonogramu.
- Status: odrzucone (20.11): nie glitch, reakcja na strzały (ADR-0029). Hideo śpi w domu bez przerwy na 4 ziarnach i 5 ustawieniach gracza; objaw tylko w ustawieniu seated-walk.test.ts (gracz z wyciągniętą bronią 3 m od drzwi, wait po minucie): patrol hebi-bramowa ostrzega, kolejne skoki wyczerpują ostrzeżenie, gang strzela 19 m od domu, Hideo ucieka i wraca. Ze schowaną bronią 0 strzałów. Prawdziwa przyczyna w G-946; wcześniej: w naprawie
- Pakiet właściciela: packages/sim (content/schedules.ts, systemy harmonogramu)

### G-943 Szyldy i neony przy kamieniach pamięci i Stolpersteine
- Ważność: S3 · Zasięg: 12 miejsc: Lubartowska przy Stolpersteine Cygielmanów (5), kamień Marii Rechtszaft (1), Stare Miasto przy kamieniu Beli Szpiro-Nisenbaum (5, w tym neon SAKE), neon Hebi w schronie pod T2 (14,2 m w poziomie od kamienia Placu Ofiar Getta, pod ziemią)
- Opis: Nowa kontrola skanu memorial-neon-clear (świecący znak < 20 m w poziomie od kamienia pamięci albo memorial=stolperstein) przyjęła bazę 12 miejsc. §6 ADR-0074: przy kamieniu pamięci i Stolpersteine nie ma neonów ani reklam. Większość to szyldy i reklamy z generatora szyldów mapy (w66309795, w232362884, w232362885, w232674409, w66286368, w66286369, w66293690, w66293706), plus neon gry SAKE (546,-75) i neon Hebi dev:targ-neon (428,97) w schronie pod ziemią (do decyzji: liczyć tylko znaki nad ziemią albo przenieść).
- Status: naprawione (20.11, #800 scalony); wcześniej: w naprawie (gałąź fix/g943-szyldy-przy-pamieci); wcześniej: nowy (20.11)
- Pakiet właściciela: tools/osm-import / generator szyldów mapy (wykluczenie stref przy pamięci), sim (neon SAKE)
- Test przyjęcia: memorial-neon-clear: baza z 12 do 0 (albo do 1 z uzasadnieniem dla neonu pod ziemią)

### G-942 Schody placu przed Alchemią schodzą na goły grunt przed chodnikiem Bajkowskiego
- Ważność: S4 · Zasięg: lokalny, Alchemia, x 383,6–404,3, z −9,05…−11,2
- Opis: Między krawędzią placu T0 (z −9,05…−9,3) a kostką chodnika w232464426 (z −10,2…−11,2) leży pas gołego gruntu 1,15–1,9 m (ok. 32 m²); na ortofoto 100% kostki. Pas był przed C5 (ground-strip-gap krakowskie-2-1 400,-10 w bazie), od C5 (#793) schodzą na niego schody południowe placu. Przegląd kuratora 20.11.
- Status: naprawione (20.11, 795 scalony); wcześniej: w PR #795; wcześniej: w naprawie (gałąź fix/g942-schody-placu); wcześniej: nowy (20.11)
- Pakiet właściciela: tools/osm-import (corrections-alchemia.ts), regeneracja tablic
- Test przyjęcia: brak próbki co 0,1 m w x 383,6–404,3 między krawędzią placu a pasem chodnika bez nawierzchni; klucz ground-strip-gap krakowskie-2-1 400,-10 znika z bazy; NMT bez zmian
- Wiersz topografii: T-333 (T-332 zajęty).
- Poboczne z naprawy: pasek ok. 7 cm gołego gruntu pod wjazdem na rampę (x 410–412, z −9,79…−9,86) i goły klin na zachód od narożnika parkingu (x ok. 380–383,6) do sprawdzenia na ortofoto.

### G-939 Galeria Alchemii: strzał zza barku startuje za cienką ścianą szybu windy hali i trzonu NE
- Ważność: S4 · Zasięg: Alchemia, galeria P1–P3 (szyb windy hali x 412,3–414,7, z 32,4–34,8; trzon NE)
- Opis: Miara G-275 (tests/tpp-shoulder) po dodaniu galerii jako wnętrza ADR-0061 (O2): 11 miejsc, w których przykucnięty i celujący gracz zaczyna strzał za ścianą. Ściany szybu windy hali i bramka na P1 (od T0) mają 0,1 m (lift.ts WALL), mniej niż wysunięcie barku za lico (0,16 m); przy bramce na P1 strzał z kabiny startuje na pasie T0. Przy trzonie NE pokój galerii zahacza o wnętrze trzonu, a za jego wschodnią ścianą jest wnęka do narożnika szkła. Szkło fasady poprawione w PR #785 (0,2 m, 770 → 0). Poprawka: bramka na P1 jak na P−2 (wypełnia grubość ściany, platforma krótsza, GATE_DEPTH), ściany szybu 0,2 m albo pokoje galerii bez szybu i trzonu, potem baza galerii w teście z 11 do 0.
- Status: naprawione (20.11, 789 scalony); wcześniej: w PR #789; wcześniej: w naprawie (gałąź fix/g939-szyb-windy); wcześniej: nowy (19.11, z O2)
- Pakiet właściciela: sim (content/alchemia/lift.ts, mall-plan.ts)
- Test przyjęcia: packages/sim/test/tpp-shoulder.test.ts (galleryLeaks ≤ 11)

### G-941 Oś wejścia głównego Alchemii na gołym gruncie klina przy pawilonie
- Ważność: S4 · Zasięg: lokalny, Alchemia, (422–423,5; −9,4…0)
- Opis: Między krawędzią placu T0 (422,0; −8,8)–(423,5; 6,0) a bokiem NW pawilonu T-230 leży klin bez nawierzchni (istniał przed O2b, O2b odsłania ok. 15 m²). Leży na nim wschodni skraj osi wejścia (do 1,8 m przy z −8) i pas LED x 422,8 na z −8,5…−0,8; u wylotu osi pas ok. 0,5 m bez nawierzchni (z −9,35…−8,8) między chodnikiem w232464426 a placem. Przegląd kuratora 19.11.
- Status: naprawione (20.11, 788 scalony); wcześniej: w PR #788; wcześniej: w naprawie (gałąź fix/g940-g941-alchemia-nawierzchnia); wcześniej: nowy (19.11)
- Pakiet właściciela: tools/osm-import (corrections-alchemia.ts), regeneracja tablic
- Test przyjęcia: pasy LED i oś x 419–423 od pasma chodnika do z 0 w całości na nawierzchni
- Proponowana kontrola skanu nav-edge-bare: odcinek krawędzi grafu poziomów na terenie, który ponad 0,5 m biegnie bez nawierzchni (w Alchemii po O2b co najmniej 1).
- Wiersz topografii: T-331.

### G-940 Drzwi klatki P−1 Alchemii wychodzą na trawnik
- Ważność: S4 · Zasięg: lokalny, Alchemia, (426; 9–12,4)
- Opis: Po O2b (#786) domek klatki P−1 (T-238) stoi na zachodnich ok. 28 m² trawnika T-241/trawnik-wschod (x 424–434, z 9–21). Przed drzwiami (x 425,3–426,7, z 12,4) jest 3,2 m trawy, krawędź grafu t0-axis → p1-stair-out (426; 11,2) też biegnie po trawie. Komentarz T0_LAWNS w imporcie (trawnik omija drzwi klatki) już nie jest prawdziwy. Przegląd kuratora 19.11.
- Status: naprawione (20.11, 788 scalony); wcześniej: w PR #788; wcześniej: w naprawie (gałąź fix/g940-g941-alchemia-nawierzchnia); wcześniej: nowy (19.11)
- Pakiet właściciela: tools/osm-import (T0_LAWNS), regeneracja tablic
- Test przyjęcia: pas 1,5 m przed drzwiami domku i krawędź t0-axis→p1-stair-out leżą na square
- Proponowana kontrola skanu door-approach-unpaved: pas 1,5 m × szerokość drzwi przed drzwiami domków klatek, pawilonów i wejść scen na grass albo bez nawierzchni (baza po O2b w Alchemii 1).
- Wiersz topografii: T-330.
- Poboczne z naprawy: węzeł grafu alchemia-p1-stair-east (428,9; 11,2) leży na trawniku, krawędź stair-out → stair-east ok. 0,9 m po trawie; węzeł stracił sens (domek przylega do skrzydła L1), do usunięcia w parking-nav.ts (sim).

### G-938 Strzały napastników do ofiary prowokują patrol Rynku przeciw graczowi
- Ważność: S2 · Zasięg: Stare Miasto przy Bramie Krakowskiej (przestępstwo przy 528; −58), każde przestępstwo z bronią w zasięgu alarmu grupy terytorium
- Opis: Napastnicy Hebi strzelają do ofiary; alertNearbyGangers alarmuje członków terytorium w promieniu strzału, a territory-system uznaje zaalarmowanego członka za prowokację (TerritoryProvoked alarm dla rynek, grodzka-bridge, panasa-lane). Patrol hebi-rynek-noc strzela potem do gracza, który nic nie zrobił (19 strzałów w 15 s, ślad na main 19.11, save-load-crowd-panic seed 13). Poprawka: strzał członka gangu, który nie walczy z graczem, nie alarmuje jego gangu przeciw graczowi albo alarm bez winy gracza nie prowokuje terytorium.
- Status: naprawione (19.11, #757 scalony); wcześniej: w PR #757; wcześniej: nowy
- Pakiet właściciela: packages/sim (combat-system alertNearbyGangers, territory-system)
- Test przyjęcia: test sim: napad przy patrolu, napastnicy strzelają do ofiary, patrol nie strzela do gracza i gang nie jest sprowokowany

### G-908 Droga cicha rurociągiem i dachem W-3 bez zagrożeń
- Ważność: S4 · Zasięg: trasa most, rurociąg, dach N, właz
- Opis: Playtest 17.11: cała trasa bez strażnika, kamery i obserwatora (ADR-0082 zakłada dwie kamery dachu (2530; 440), (2556; 440) i obserwatora w kabinie), ok. 2 minut gry w ciszy. Odtworzenie: od Genzō przez (2484; 409,5), drabina (2444; 438,6), rurociąg +10, tor (2501; 438,6) do włazu (2564; 439,3). Upload 40 s w martwym kącie pewny.
- Status: naprawione (18.11, #736 scalony); wcześniej: w PR #736; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Kamery dachu N, obserwator w kabinie, strefa z polem floor. Otwarte: obserwator po alarmie na tor suwnicy (ADR §1 p. 4), kwestia Genzō w m4-doki.ink.

### G-230 Mikrozdarzenie po skoku gracza o ponad 300 m zostaje w uśpionych do końca sesji
- Status: naprawione (18.11, #728 scalony); wcześniej: w PR #728 (18.11); wcześniej: zgłoszone (2.11, weryfikator G-219)
- Ważność: S4 · Zasięg: skok o ok. 600 m w jednym kroku (metro, teleport): chunk zasypia przed zamknięciem „left”, napastnicy i ofiara (`micro:mugging:5:m0/m1/victim`) zostają w `state.dormant` i nic ich nie budzi; do zapisu nie trafiają (`isMicroKey`), więc to wyciek pamięci w sesji
- Poprawka: przy usypianiu chunka zamknąć trwające mikrozdarzenie (jak „left”) albo nie usypiać kluczy `micro:`; test z teleportem
- Pakiet właściciela: packages/sim (micro-events, streaming)

### G-295 Po alarmie licznik podejrzeń zostaje na 1 i pierwsze ok. 2 s przeszukania alarmuje w jednym kroku
- Status: naprawione (18.11, #729 scalony); wcześniej: w PR #729 (18.11); wcześniej: zgłoszone (4.11, weryfikator ADR-0069 etap 1)
- Ważność: S4 · Zasięg: `ganger-perception.ts` (`track`)
- Pakiet właściciela: packages/sim/src/systems/ai

### G-355 Nazwa slotu `hipL` myli: broń biała wisi po innej stronie albo w innym miejscu
- Status: naprawione (18.11, #727 scalony); wcześniej: w PR #727 (18.11, nazwa stowedMelee); wcześniej: zgłoszone (5.11, weryfikator PR #297)
- Ważność: S4 (kod) · Zasięg: nazwa slotu montażu nie odpowiada położeniu · Koszt: mały
- Pakiet właściciela: packages/engine

### G-321 Mapa M przy mocnym oddaleniu: nazwy dzielnic nakładają się („PRZEDSTARE MIASTO”)
- Status: naprawione (18.11, #725 scalony); wcześniej: w PR #725 (18.11); wcześniej: zgłoszone (5.11, weryfikator PR #270; było też przed tą zmianą)
- Ważność: S4 · Zasięg: `liftDistricts` przesuwa „KRAKOWSKIE PRZEDMIEŚCIE” i „STARE MIASTO” na ten sam wiersz; na telefonie przy oddaleniu tłoczą się też etykiety zabytków
- Pakiet właściciela: packages/ui (mapa miasta)

### G-316 Luki w testach martwej strefy ADR-0070: trzy mutacje przeżywają
- Status: naprawione (18.11, #726 scalony); wcześniej: w PR #726 (18.11, trzy mutacje giną); wcześniej: zgłoszone (5.11, weryfikator PR #267)
- Ważność: S4 (test, nie gra) · Zasięg: `SEATED` bez „sleep” (brak testu leżącego w pasie), `StayFacingPlayer` obracający siedzącego stałego mieszkańca przy −60 (brak testu), `holdLanePlace` bez `waypoint = null` (nic nie sprawdza)
- Pakiet właściciela: packages/sim (testy `flee-dead-zone`, `reputation-tiers`)

### G-322 Panel kiosku metra i karta są półprzezroczyste: przez nie widać napisy HUD
- Status: naprawione (18.11, #724 scalony); wcześniej: w PR #724 (18.11, pełne tło kiosku); wcześniej: zgłoszone (5.11, weryfikator PR #270)
- Ważność: S4 · Zasięg: powiadomienie dzielnicy, cel i podpowiedź dotyku prześwitują przez panel (`shots/metro1-v2/phone-kiosk-kanal-target.png`)
- Pakiet właściciela: packages/ui (metro)

### G-374 Lista quickhacków w HUD pokazuje koszt RAM bez zniżki ICEpick
- Status: naprawione (18.11, #723 scalony); wcześniej: w PR #723 (18.11); wcześniej: zgłoszone (6.11, autor ADR-0059 etapu 3b)
- Ważność: S4 (UI) · Zasięg: `ui/hud/scanner.tsx` bierze koszt z tabeli, a symulacja liczy ze zniżką · Koszt: mały
- Pakiet właściciela: packages/ui, packages/app (przekazanie kosztu z sim)
- Test przyjęcia: test komponentu: przy ICEpick koszt na liście równa się kosztowi pobieranemu w symulacji

### G-091 Długie przytrzymanie „Use” wybiera kwestię pod palcem w kole dialogu
- Status: naprawione (18.11, #720 scalony); wcześniej: w PR #720 (18.11, osłona od podniesienia palca); wcześniej: zgłoszone (z badania G-058; do potwierdzenia na prawdziwym telefonie przez glitch-huntera)
- Ważność: S3 (proponowana; przypadkowy wybór kwestii w rozmowie) · Zasięg: dotyk · Koszt: mały
- Dowód: sonda e2e (`scratchpad/g058-probe.spec.ts`): przytrzymanie „Use” ok. 1,0–1,3 s, aż dialog się otworzy, potem `pointerup` i `click` na `BUTTON.wheel__opt`; dialog idzie dalej. `touchend` trafia w odpięty przycisk pada, więc nie jest anulowany, a osłona z G-048 już wygasła (700 ms). Niepewne, czy prawdziwy telefon wysyła kliknięcie po długim przytrzymaniu (CDP może się różnić)
- Pakiet właściciela: packages/ui (`touch/ghost-click.ts`)
- Test przyjęcia: test komponentu: kliknięcie z dotyku, który zaczął się przed otwarciem koła, nie wybiera kwestii

### G-420 Efekty hacków na wrogu (`hackFx`: oślepienie, spowolnienie, ping) nie trafiają do zapisu
- Status: naprawione (18.11, #722 scalony); wcześniej: w PR #722 (18.11, test regresji; naprawione wcześniej przez zapis hackFx z G-882, #628/#633); wcześniej: zgłoszone (6.11, naprawiacz rundy 3 PR #337)
- Ważność: S3 · Zasięg: po wczytaniu oślepiony wróg od razu widzi gracza, przebieg rozjeżdża się z zapisanym (hash po wczytaniu inny niż w ciągłej grze); dotyczy każdego zapisu w trakcie walki z hackami
- Pakiet właściciela: packages/sim, packages/core (save-snapshot), packages/persistence

### G-358 O 23:00 sprzedawcy północnego targu uciekają na każdym progu reputacji
- Status: naprawione (18.11, #721 scalony); wcześniej: w PR #721 (18.11, test przyjęcia; nie odtwarza się na main); wcześniej: zgłoszone (5.11, weryfikator PR #299, do potwierdzenia)
- Ważność: S3 · Zasięg: sonda sesji, druga doba 23:00, gracz 1,5 m od straganu Fumiko: Fumiko (sklep otwarty) i Kenta w stanie tłumu „fleeing”, Goro się przesuwa; tak samo przy reputacji 0, +50, −30, −60, −100. Możliwy niezidentyfikowany alarm na targu albo artefakt przeskoku zegara w sondzie · Koszt: nieznany
- Pakiet właściciela: packages/sim (`systems/ai`, tłum)
- Test przyjęcia: sesja bez renderera o 23:00 przy straganie Fumiko bez strzałów i walki: żaden sprzedawca nie ucieka

### G-886 Pościg 200 m: bankBetween próbkuje cały odcinek co krok
- Ważność: S4 · Zasięg: pościg strażnika za graczem w zasięgu
- Opis: pinned-far-sleep calmWest (cel 2670,300): 9544 pełnych bankBetween po 400 próbek steepAt, ok. 2,8 s pliku; znalezione przy G-884
- Status: naprawione (18.11, #630 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #630; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- GentleBlocks: bankBetween pyta o spadek tylko poza łagodnymi blokami terenu; pościg 200 m 1190 -> 94 steepAt, pinned-far-sleep (6 s) -44%, hashe bez zmian; to samo do nav-raster.ts:209 i walkable

### G-884 Przypięty strażnik liczy co krok linię wzroku i marsz po całym odcinku do dalekiego gracza (2,4 km)
- Ważność: S3 · Zasięg: strażnicy przypięci do gracza (G-188, G-201), cała gra
- Opis: W pinned-far-sleep 64% czasu to straightWalk, lineOfSight i bankBetween liczone co krok po całym odcinku do gracza 2,4 km dalej. Koszt CPU w grze (telefon) i w testach; do ograniczenia zasięgu albo częstotliwości (profil z partii 2 testów na podłogach).
- Status: naprawione (18.11, #629 scalony); wcześniej: naprawiony (main 16.11, #629); wcześniej: w PR #629; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Przyczyna: lineOfSight brał wszystkie bryły prostokąta odcinka (2300/krok); teraz tylko komórki, które odcinek przecina (5/krok), wynik identyczny, hash bez zmian; pinned-far-sleep −21,5%

### G-883 Zapis w trakcie walki rozjeżdża się po wczytaniu: przechodzień zawraca, yaw gracza i RNG walki inne
- Ważność: S3 · Zasięg: podłoga determinizmu, ziarno 1234, zapis w krokach 200–1000 floorScript(); pierwszy krok po wczytaniu
- Opis: przechodzień (bystander) zmienia yaw o ok. pi; przy pałce yaw gracza o 0,1 rad; ok. ticku 1000 inne rngState i HP gangera; stan mózgu cywila i walki nie jest w zapisie (znalezisko z gałęzi determinism-floor)
- Status: naprawione (18.11, #632 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #632 (zapis v41); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai, packages/sim/src/world
- Druga przyczyna: przeładowanie gracza w toku nie jest w zapisie (gunOf w world/factory.ts:336 pomija gracza); zapis w trakcie przeładowania daje strzał w pierwszym kroku po wczytaniu, także bez tłumu i ruchu; it.todo w packages/sim/test/traffic-panic.test.ts (PR luki determinizmu)

### G-875 Skan: próbka na linii ukośnej ściany liczona jako goła (zaokrąglony obrys 0,1 m)
- Ważność: S4 · Zasięg: tools/glitch-scan landuse-bare, bare-on-cover; krakowskie-2-1 Karmelicka 7
- Opis: Ściana o nachyleniu 2:1 przechodzi przez siatkę 0,25/0,75 o 2-3 mm od obrysu tabeli; import uznaje próbkę za wnętrze, skan za ziemię (G-872 r2: 5 kluczy).
- Status: naprawione (18.11, #609 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #609 (066b575); wcześniej: nowy
- Pakiet właściciela: tools/glitch-scan
- Łatka gotowa (scratchpad/g875-fix.patch: próbka w obrysie z mapy i <=0,1 m od ściany tablicy): landuse-bare -36, bare-on-cover -47, ale +1 kerb-gap-bare krakowskie-0-0 -60,-170 (ta sama prawdziwa goła szczelina przy krawężniku przechodzi z landuse-bare do kerb-gap-bare przez landuseBareAt); czeka na decyzję użytkownika: accept 1 klucza (bilans -82) albo zmiana landuseBareAt na próbki 0,25 m
- 16.11 decyzja użytkownika: przyjąć 1 klucz kerb-gap-bare krakowskie-0-0 -60,-170 (bilans −82); łatka na gałęzi #609.
- 066b575: próbka w obrysie z mapy i najwyżej 0,1 m od ściany tablicy zakryta; landuse-bare -36, bare-on-cover -47, kerb-gap-bare +1 (accept, krakowskie-0-0 -60,-170, przesunięcie rodzaju, decyzja użytkownika 16.11); bilans -82

### G-872 Karmelicka 7: stojący budynek z building=construction pominięty przez SKIP_BUILDING
- Ważność: S3 · Zasięg: w1134342880 (311..335; 56..98), Krakowskie
- Opis: Ortofoto 2023-09, 2024-06 i 2025-04 pokazuje dach budynku; OSM building=construction, construction=commercial; w grze goła ziemia bez bryły (SKIP_BUILDING w generate.ts). Znalezione w przeglądzie kuratora G-853 r3. Test: bryła Karmelicka 7 z wysokością z LoD1/NMPT; proponowana kontrola osm-construction-built 1 -> 0.
- Status: naprawione (18.11, #631 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #631 (9 kluczy przyjętych decyzją użytkownika 16.11); wcześniej: wstrzymane do rana: decyzja użytkownika o 17 kluczach skanu (podniesienie bazy) i scalenie po #599; gałąź 2514e3b; wcześniej: w naprawie, runda 2 (przedpole: landuse=construction w1261814241); wcześniej: do przeglądu kuratora (6bbd199), skan czerwony: +15/+10/+5 kluczy przy bryle; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g872); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- builtSites (cfec849, 6bbd199): building=construction pod LoD1 2024 (IoU>=0,7) jako budynek, bryła 19,7 m commercial; osm-construction-built 1->0; przy bryle +15 landuse-bare, +10 bare-on-cover, +5 ground-strip-gap (goła ziemia sprzed poprawki, teraz przedpole sklepu); baza nie podniesiona, czeka na przegląd kuratora i decyzję
- przegląd kuratora (cfec849): bryła zgodna; 30 kluczy przedpola NIE do bazy: 26 w landuse=construction w1261814241 (nieaktualna budowa). Ortofoto: wsch./pn./pas przy ścianie zach. i NW -> grass, pd. nieutwardzony parking -> square. r2: landuse=construction z budynkiem z builtSites jak zakończona budowa + klasy other/cień z innych nalotów; cel +15/+10/+5 -> 0. Proponowana kontrola construction-landuse-built (baza 1).
- r2 2514e3b: działka w1261814241 zakończona (withBuiltSites), classifySite na działce; zostaje 16 kluczy + fill-on-green 1 (5 na linii ściany, 3 asfalt poza działką, 3 szczeliny); kolizja z #599 (krakowskie.cover.png, build.ts, generate.ts).
- 16.11 decyzja użytkownika: przyjąć 17 kluczy skanu z uzasadnieniem; PR po scaleniu #599.
- 16.11 decyzja użytkownika: po #599 przyjąć 9 kluczy w krakowskie-2-1 (3 z uzgodnienia, 5 fill-gap, 1 ground-strip-gap) i zmianę skanu: place budowy jak w imporcie

### G-867 glitch-shots: ta sama treść daje raz klatkę w cieniu (jasność 49), raz w słońcu (148)
- Ważność: S4 · Zasięg: bs-291-pn (291; −78), przebieg naprawiacza G-853 r2 na e04c860 wobec dwóch przebiegów kuratora na e3175f7 (to samo drzewo)
- Opis: Przyczyna nieustalona: oświetlenie albo cień w przebiegu zrzutów, nie geometria. Zrzuty: scratchpad/g853/shots2 i scratchpad/topo-g853r2/shots2
- Status: naprawione (18.11, #618 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #618; wcześniej: nowy
- Pakiet właściciela: packages/engine
- odtworzone na e3175f7 (2/6 stron, 54,1/46,4 wobec 147,2); main 9/9 = 107,3; różnica w treści statycznej mapy cienia księżyca (+335..407 tys. tekseli) przy tych samych rzucających, macierzach i stanie GL; nie zegar, paleta, losowość; kandydaci: shareDepth, kolejność wobec sondy mokrego asfaltu, SwiftShader; capture() po view() zwraca poprzednią klatkę (inna sprawa); bez poprawki
- przyczyna: getIndices() bez kopii w rebuildStaticProxy + MergeMeshes wydłuża indeksy pierwszego klonu w miejscu, nowe proxy indeksuje poza wierzchołki; bez poprawki 6/33 stron inna mapa, z poprawką 12/12; test moon-shadow-proxy.test.ts

### G-866 cover-fixes: plac budowy Zielona 5A opisany jako ogródek kawiarni, front kładzie na nim trawę i kostkę
- Ważność: S4 · Zasięg: Krakowskie (249–256; 1–7), 48 próbek pokrycia, ok. 40 m² frontu
- Opis: Przegląd kuratora G-853 r2: drugi wpis COVER_FIXES opiera się na złym odczycie ortofoto (2025-04 budowa, 2024-06 działka, 2023-09 korony; OSM building=construction w1382552286, landuse=construction w770678456). Usunąć wpis i wyłączyć landuse=construction z frontów jak trawniki OSM. Proponowana kontrola fill-on-construction (baza co najmniej 1). Naprawa w ramach G-853 r3.
- Status: naprawione (18.11, #599 scalony); wcześniej: w PR #599 (kurator r3 ZGODNE, aed9fb4); wcześniej: do przeglądu kuratora (aed9fb4); wcześniej: w naprawie
- Pakiet właściciela: tools/orto, tools/osm-import
- r3 (aed9fb4): wpis cover-fixes 2 usunięty, front omija landuse/building=construction, fill-on-construction 3059 -> 0; przegląd kuratora ZGODNE

### G-864 ground-strip-gap liczy szczeliny pod budynkami
- Ważność: S4 · Zasięg: cały skan; 16 kluczy z G-853 r2 w całości pod budynkami
- Opis: Kontrola skanu ground-strip-gap nie odrzuca szczelin przykrytych budynkiem, więc baza rośnie o fałszywe alarmy.
- Status: naprawione (18.11, #609 scalony); wcześniej: naprawiony (main 16.11); wcześniej: w PR #609 (8840dbc); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-scan-false-alarms, 8840dbc); wcześniej: nowy
- Pakiet właściciela: tools/glitch-scan
- 8840dbc: ground-strip-gap pomija komórki w obrysach budynków (inBuilding); -53 klucze (1270->1217), 0 nowych

### G-855 Skan nie liczy gołej ziemi przy ulicach pieszych z kamienicami residential: brak kontroli frontage-bare
- Ważność: S4 · Zasięg: deptak 54 kwadraty 10 m (1546 m²) poza bazami, Stare Miasto 75 kwadratów (708 m²)
- Opis: landuse-bare liczy tylko commercial/civic, kerb-gap-bare ≤3 m od jezdni, ground-strip-gap ≤1,25 m; z 109 kwadratów deptaku 24 w bazach
- Status: naprawione (18.11, #599 scalony); wcześniej: w PR #599 (kurator r3 ZGODNE, aed9fb4); wcześniej: nowy
- Pakiet właściciela: tools/glitch-scan

### G-854 Plamy gołej ziemi przy Bramie Krakowskiej i wschodnich ulicach Starego Miasta
- Ważność: S4 · Zasięg: (503,0;−69,3) 90 m², (663,5;−38,0) 226 m², (664,8;−119,4) 86 m²; Stare Miasto ≤6 m od ulic 948 m²
- Opis: Ta sama przyczyna co deptak (brak nawierzchni przed pierzeją). Rynek wokół Trybunału bez dużych plam (szczeliny kilka dm)
- Status: naprawione (18.11, #599 scalony); wcześniej: w PR #599 (kurator r3 ZGODNE, aed9fb4); wcześniej: nowy
- Pakiet właściciela: tools/osm-import

### G-853 Pasy gołej ziemi między kostką deptaku Krakowskiego Przedmieścia a pierzejami
- Ważność: S3 · Zasięg: deptak x −100..440: 2141 m² w 10 m od osi (2765 m² w 20 m); największe (222,5;−70,6) 620 m², (291,0;−69,9) 592 m², (364,6;−86,0) 200 m²
- Opis: Zgłoszenie użytkownika 15.11. Import nie kładzie nawierzchni między krawędzią kostki (z ortofoto) a ścianami kamienic residential; goła ziemia w kolorze TERRAIN #514c45. Stan od pierwszego importu 29.10 (c0e87f3), malał (2472 → 2141 m²), nie regresja; bardziej widoczny po jaśniejszej kostce z ortofoto (13.11). Zrzuty scratchpad/g-deptak/cmp2/grid.png
- Status: naprawione (18.11, #599 scalony); wcześniej: w PR #599 (kurator r3 ZGODNE, aed9fb4); wcześniej: do przeglądu kuratora (e3175f7); wcześniej: w naprawie (WIP 7ff493d, runda 2: meble niezależne od wypełnień frontu, nowe klucze skanu, grass-on-light-paving); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- Przegląd kuratora r2 (e3175f7): NIEZGODNE z jedną poprawką (cover-fixes wpis 2, plac budowy Zielona 5A); fronty i wpis 1 przyjęte (wpisy T); bs-291-pn: przyciemnienie nieodtwarzalne (148 na e3175f7); plamę trawnika użytkownik przyjął; e3175f7 to pusty commit
- r3 (aed9fb4): cover-fixes wpis 2 usunięty, front omija place budowy, fill-on-construction 3059→0, map-ground-golden e520204b; drzwi i graffiti: wysokość z kostki frontu (+0,08 m), zamierzone
- r3 (aed9fb4) przegląd kuratora: ZGODNE; place budowy wracają do stanu main (Zielona 5A 1464 m² gołej ziemi, ortofoto 2025-04 budowa); klucze 330,50 (T-314) i 0,90/0,100 (wykop muzeum 2025-04) uzasadnione; drzwi/figury +0,08 m tylko na froncie

### G-840 Schody bez wspólnej normy stopnia: płytkie stopnie Placu Zamkowego z daleka jako czarna plama
- Ważność: S3 · Zasięg: wszystkie biegi schodów z mapy (steps-plan.ts); najbardziej schody na Wzgórze Zamkowe z Placu Zamkowego
- Opis: Zgłoszenie użytkownika 15.11 ze zdjęciem: schody na Podzamczu są bardzo płytkie i z daleka widać je jako czarną plamę. steps-plan.ts tnie bieg na stopnie o stałej głębokości STEP_DEPTH 0,33 m, a wysokość wynika ze spadku wygładzonego NMT (od MIN_RISER 0,045 m w górę), więc wysokości są różne między biegami i często bardzo małe. Ciemne podstopnie (#4f4b46) co 0,33 m zlewają się z daleka w czarną plamę (aliasing). Propozycja użytkownika: jedna norma stopnia w całej grze, pilnowana skanem. Do zrobienia: (1) norma: podstopień 0,15 m (0,12–0,17), stopnica 0,32 m (2h+s 0,60–0,66), liczba stopni z całkowitej różnicy wysokości końców biegu (NMT/LOD2, nie z wygładzonego gruntu na każdej stopnicy), spoczniki co najwyżej co 10–12 stopni zamiast rozciągania stopnic; (2) z daleka (od ok. 40 m) bieg jako jedna pochylnia z uśrednionym kolorem, bez linii podstopni; (3) kontrola skanu steps-riser-norm (podstopień i stopnica poza normą, nierówne stopnie w biegu) z bazą. Referencja: schody Placu Zamkowego, dwa biegi ze spocznikiem, szerokie granitowe stopnie (zdjęcie użytkownika w scratchpadzie ref/, tylko jako referencja wizualna).
- Status: naprawione (18.11, #593 scalony); wcześniej: w PR #593 (kurator r2 ZGODNE, d3097ea); wcześniej: naprawione w gałęzi (d3097ea), przegląd kuratora ZGODNE, PR; wcześniej: w naprawie, runda 2 (d3097ea), do przeglądu kuratora; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g840, 4f65035), do przeglądu kuratora; wcześniej: nowy
- Pakiet właściciela: packages/engine/src/renderer/mapcity (steps-plan), tools/glitch-scan
- Przegląd kuratora 15.11 @ 4f65035: NIEZGODNE (T-307). Do poprawy: (1) droga ze step_count dostaje tyle stopni, bez spoczników z maxRun (w1305889408: 40, w1305940836: 12, w1305940837: 13); (2) stopnica nie niżej niż 0,02 m pod terenem (15 biegów). Kontrole steps-count-osm, steps-landing-osm, steps-tread-sunk. Pochylnia od 35–45 m zaciera stopnie widoczne na zdjęciu z ok. 60 m: próg ok. 70 m. Kolor: G-850; podesty: G-849.
- Przegląd kuratora r2 (15.11, @ d3097ea): ZGODNE. Bieg główny w1305889408: 40 podstopni × 0,131 m, stopnice 0,38 m (2h+s 0,64), bez spocznika; stopnica najwyżej 0,005 m pod osią terenu (bez LIFT); pochylnia z daleka 65–75 m. Nawierzchnia i teren 0, hashe zgodne. Wzrost steps-riser-norm 4 → 23 klucze (28 trafień) uzasadniony. 21 trafień (16 kluczy) to biegi z OSM step_count, pod którymi teren gry wznosi się mniej niż liczba × 0,12 m (podstopień 0,047–0,119 m; ADR-0042: liczba z mapy ma pierwszeństwo przed normą), w tym 7 zamkowych (G-849). 7 trafień to za strome lub za krótkie pasy (stride 0,48–0,60): stare 572,-70 i 753–755,-149/-150 oraz nowe 730,160 i 736,143. steps-count-osm 14 kluczy (NMT 0,07–0,6 m na 3–15 stopni), steps-landing-osm 0, steps-tread-sunk 0. Otwarte z r1: stopnice z bliska za ciemne (do trawy 1,39 wobec 1,67–1,92 na zdjęciu; kontrola steps-albedo-drift).

### G-072 Walczący na pomoście nie schodzi pod most do gracza stojącego pod nim
- Status: naprawione (18.11, #627 scalony); wcześniej: naprawiony (main 16.11, #627); wcześniej: w PR #627; wcześniej: zgłoszone (z naprawy G-068)
- Ważność: S4 (proponowana) · Zasięg: pomosty z przejściem pod spodem · Koszt: średni (nawigacja między poziomami)
- Dowód: po G-062 `heightApart` daje 0 dla gracza pod mostem i walczącego na pomoście nad nim; walczący idzie do punktu nad graczem i stoi tam na pomoście, nie szuka zejścia
- Dodatkowo (weryfikacja G-068): pod wiaduktem Zamkowej zaalarmowany walczący idący Podwalem z lewej strony osi (chunk `stare-miasto-1-1`, 12–20 m od osi) utyka w (749.5–750.6, 180.4–181.4), także przed G-068
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: zaalarmowany walczący na pomoście Mełgiewskiej dociera do gracza pod mostem przez zejście w < 20 s
- Poprawka: zejście z pomostu przez landing (deck-landing.ts) + pastLedge/ontoDeck; deck-descent.test.ts i 3 przypadki w under-deck-ai.test.ts padają bez poprawki; hashe bez zmian. Część 'Dodatkowo' (Podwale 749.5–750.6, 180.4–181.4) niesprawdzona.

### G-071 Kule przelatują przez pomost
- Status: naprawione (18.11, #622 scalony); wcześniej: w PR #622; wcześniej: zgłoszone (z weryfikacji G-062)
- Ważność: S3 (proponowana; po G-062 da się stanąć pod mostem i strzelać przez pomost w obie strony) · Koszt: średni
- Dowód: ADR-0053 traktuje pomost jako podłogę dla ruchu, nie jako przesłonę dla strzałów i widoczności
- Pakiet właściciela: packages/sim (walka, linia widzenia)
- Test przyjęcia: strzał z pomostu do celu pod nim (i odwrotnie) trafia w pomost; świadek pod mostem nie widzi gracza na pomoście
- Przyczyna: GroundField.rayHit liczył tylko teren. Poprawka: rayDecks w deck.ts (płyta od powierzchni do spodu), w rayGeometry i lineOfSight. Test deck-cover.test.ts: 4/7 pada bez poprawki, 7/7 z nią. Hash determinism bez zmian.

### G-901 Próg samoobrony (session.lastThreat) poza zapisem: strzał gracza tuż po strzale wroga po wczytaniu liczy się jako przestępstwo
- Ważność: S4 · Zasięg: zapis i wczytanie do 3 s po strzale wroga
- Opis: Znalezione przy G-900 (czytanie kodu, bez pomiaru): session.lastThreat (próg 3 s, playerEngaged w world/street.ts) nie trafia do zapisu. Po wczytaniu strzał gracza w ciągu 3 s po strzale wroga liczy się jako przestępstwo, w grze żywej nie. Do potwierdzenia przez łowcę; sonda musi zapisywać przez calmForSave (jak SaveController.snapshot).
- Status: naprawione (18.11, #653 scalony); wcześniej: naprawione (PR #653); wcześniej: w PR #653; wcześniej: potwierdzone (łowca 16.11); wcześniej: do potwierdzenia
- Pakiet właściciela: packages/sim
- Łowca: lastThreat (combat-system.ts:128 threaten) nie wchodzi do SaveSnapshot, a calmForSave go nie zeruje. Po wczytaniu strzał gracza <3 s po strzale wroga, gdy w 30 m nie ma zaangażowanego AI (np. strzelec zabity), daje offend(gunfire): incidents 1 zamiast 0, ziarna 4, 1, 7 (scena streetSim, zapis jak SaveController.snapshot). Czytają go też scanner-system.ts:162 i hud-sync.ts:36 (isCalm), niezmierzone.

### G-898 Walczący w pasie 10 cm poniżej jezdni przy dolnym moście Mełgiewskiej nie wychodzi do gracza na pomoście
- Ważność: S4 · Zasięg: dolny most Mełgiewskiej, (2454,9; 297,05), gracz na nabrzeze-0-1[1] t=0,4
- Opis: Strome krawędzie terenu poniżej STEP_HEIGHT zatrzymują ruch (offTheBank), a raster ich nie widzi; odchylenie ±31° nie wyprowadza na wschód. Przed i po G-896 (#647). Źródło w imporcie terenu albo w regule offTheBank. Sondy: scratchpad g896-probe.test.ts.
- Status: naprawione (18.11, #655 scalony); wcześniej: naprawione (PR #655); wcześniej: w PR #655; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim (ruch, teren)

### G-896 Walczący przy końcu pomostu na poziomie jezdni nie idzie po pomoście do gracza
- Ważność: S4 · Zasięg: końce mostów z pomostem (Mełgiewska, wiadukt Zamkowej)
- Opis: Brawler z (2454.9, 297.0) do gracza na pomoście nabrzeze-0-1[1] w t=0,2 i z (758.0, 188.5) do gracza na wiadukcie Zamkowej (748.9, 173.4) stoi 20 s, deckLanding zwraca null; tak samo na main i z poprawką G-885. Znalezione przy G-885 (sondy: scratchpad g885-probe*.test.ts).
- Status: naprawione (18.11, #647 scalony); wcześniej: naprawione (PR #647); wcześniej: w PR #647; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Weryfikator #646: wiadukt Zamkowej, brawler z Podwala (745, 169.8) do gracza na pomoście (748.9, 173.4) wchodzi na pomost, ok. 25 s stoi w (758.0, 188.5), schodzi pod wiadukt i staje w (745.1, 170.0); w 60 s nie dociera. Do (755, 180) dociera w 8 s.

### G-895 Szybkie użycie apteczki pomija atut Field Medic
- Ważność: S4 · Zasięg: klawisz szybkiego użycia apteczki z atutem Field Medic
- Opis: item-system woła useConsumable bez healScale(perks); komenda use-item go stosuje, więc atut działa tylko przy komendzie. Znalezione przy G-892.
- Status: naprawione (18.11, #645 scalony); wcześniej: naprawione (PR #645); wcześniej: w PR #645; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-894 Dźwig 66 m przed fasadą Pałacu Lubomirskich od Placu Litewskiego (plac budowy Muzeum Ziem Wschodnich)
- Ważność: S4 · Zasięg: plac budowy w1362895448, widok z Placu Litewskiego
- Opis: Generator dźwigu (construction-crane.ts, ADR-0087 etap 2, gałąź place-budowy-2) stawia maszt w (41; 78) w południowej wnęce Pałacu Lubomirskich w67508859 (historic=castle), między fasadą a Placem Litewskim; 27,1 m, wysięgnik 66 m nad dachem zabytku. Ortofoto 2025-04: budowa trwa (wykop na pn. podwórzu, kontenery), żurawia wieżowego brak; 2024-06 we wnęce trawnik. Miejsce wynika tylko z minimalnego zasięgu do najdalszego narożnika obrysu, który obejmuje cały pałac. Proponowana reguła: na placu, którego obrys obejmuje budynek historic/heritage, maszt nie stoi między fasadą zabytku a placem lub ulicą frontową (preferuj podwórze z wykopem), inaczej bez dźwigu albo wysięgnik do 50 m; kontrola skanu site-crane-heritage z wyjątkiem w1236055101 (żuraw na ortofoto 2025-04).
- Status: naprawione (18.11, #649 scalony); wcześniej: naprawione (PR #649); wcześniej: w PR #649; wcześniej: nowe
- Pakiet właściciela: tools/osm-import, engine mapcity/construction
- Test przyjęcia: construction-site.test.ts: dźwig w1362895448 nie stoi przed fasadą w67508859; skan site-crane-heritage 1 -> 0
- Topografia: T-322.

### G-893 Rusztowanie placu Zielona 5A zasłania szyld lokalu na ścianie w67499313
- Ważność: S4 · Zasięg: jedno miejsce, Zielona 5A
- Opis: Rusztowanie z banerem z etapu 2 placów budowy (gałąź place-budowy-2) stoi przy ścianie w67499313 i zasłania szyld FRYZURA Z PRZYTUPEM; rusztowanie powinno omijać ściany z szyldem lokalu albo szyld przenieść.
- Status: naprawione (18.11, #649 scalony); wcześniej: naprawione (PR #649); wcześniej: w PR #649; wcześniej: nowy
- Pakiet właściciela: osm-import
- Poprawka identyfikatora (kurator 16.11): rusztowanie stoi 0,25 m od szczytowej ściany w69915878 (Zielona 5), nie w67499313; szyld FRYZURA Z PRZYTUPEM sprawdzić na tej ścianie.

### G-892 Maksimum zdrowia po awansie albo implancie spóźnia się o krok: apteczka zaraz potem leczy do starego
- Ważność: S4 · Zasięg: krok awansu lub założenia implantu
- Opis: playerStatsOf().maxHp trafia do health.max dopiero w player-control; item-system i komenda use-item idą przed nim (systems/index.ts:134-135). Deterministyczne, nie rozjeżdża zapisu. Znalezione przy G-888.
- Status: naprawione (18.11, #643 scalony); wcześniej: naprawione (PR #643); wcześniej: w PR #643; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-885 Walczący pod mostem nie wchodzi na pomost do gracza stojącego na nim
- Ważność: S4 · Zasięg: mosty z pomostem (Mełgiewska)
- Opis: Brawler z (2445.9, 302.2) pod pomostem do gracza na (2444.9, 307.5) oscyluje przy krawędzi cienia pomostu (2449.6, 298.9), 30 s bez dotarcia; znalezione przy G-072
- Status: naprawione (18.11, #646 scalony); wcześniej: naprawione (PR #646); wcześniej: w PR #646; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai

### G-874 Zamek Lubelski: skrzydło pn. x 904-942 o 2,6-3,0 m za daleko na północ (uskok obrysu OSM), bryła na asfalcie drogi za zamkiem
- Ważność: S3 · Zasięg: Podzamcze, w48500136, (903,9..941,5; 253,8..261,6)
- Opis: Węzły (903,9;261,6) i (941,5;256,8) tworzą uskok, którego nie ma w NMPT (krawędź x 910/925/940: z 257,75/256,3/254,0) ani na ortofoto 2023-09..2025-04; ściany zach. i pd. zgodne do 0,4 m. Poprawka: obrys pn. prosto (903,6;258,6)->(941,0;253,8) w korekcie importu. Przegląd kuratora G-841 r3. Proponowana kontrola landmark-outline-nmpt (baza 1).
- Status: naprawione (18.11, #616 scalony); wcześniej: naprawione (PR #616); wcześniej: przegląd kuratora ZGODNE (890681a), w PR; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g874 (890681a), do przeglądu kuratora; wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: krawędź obrysu pn. w48500136 w 0,5 m od krawędzi dachu NMPT przy x 910, 925, 940
- 16.11: drop węzłów uskoku w korekcie importu; ściana x 910/925/940 z 257,75/255,77/253,79 (odchyłka do 0,53 m przy x 925, wewnątrz dachu); kontrola landmark-outline-nmpt 1->0; 2 klucze przyjęte przez agenta (landuse-bare podzamcze-1-0 910,250; bare-on-cover podzamcze-2-0 930,250: goły pas odsłonięty spod bryły, G-699) — do potwierdzenia użytkownika; kolizja z #602: łatka g874-x602-resolution.patch
- 16.11 użytkownik zatwierdził 2 przyjęte klucze (pas spod bryły, G-699).
- 16.11 przegląd kuratora 890681a: ZGODNE (odchyłka jednostronna, ściana 0,2-0,5 m w głąb krawędzi dachu NMPT = okap; próg 0,55 akceptowalny; zniknięcie narożnika 941,0;253,8 słuszne)

### G-841 Zamek Lubelski bez przepisu zabytku: fasada od Placu Zamkowego jak zwykły gmach
- Ważność: S3 · Zasięg: Zamek Lubelski, front od Placu Zamkowego i schodów
- Opis: Zgłoszenie użytkownika 15.11 ze zdjęciem frontu (Street View, tylko referencja wizualna, scratchpad ref/zamek-plac-zamkowy-sv.jpg). LANDMARK_RECIPES ma tylko Bramę Krakowską, Bramę Grodzką i Nowy Ratusz. Wygląd do odtworzenia: neogotycka fasada w kolorze kremowym, dwie wieżyczki po bokach bramy z krenelażem i masztami flag, między nimi blankowana attyka; dwa okrągłe okna-rozety nad ostrołukową bramą z napisem MUZEUM; ostrołukowe okna w rzędzie, długie skrzydła z krenelażem po bokach; po lewej w głębi wieża kaplicy (smukła iglica); u stóp schody ze spocznikiem, latarnie i zieleń na skarpie. Wymiary z LOD2/NMPT i OSM, jak przy G-119 (Nowy Ratusz).
- Status: naprawione (18.11, #602 scalony); wcześniej: naprawione (PR #602); wcześniej: w PR #602; wcześniej: kurator r3 ZGODNE, do PR (6eea580); wcześniej: do przeglądu kuratora (r3, 6eea580); wcześniej: w naprawie (runda 3 po przeglądzie kuratora r2); wcześniej: w gałęzi ccr-ec2c4269-ilh8k8-g841 (0c22d9d), runda 2 do przeglądu topography-curator; wcześniej: w gałęzi ccr-ec2c4269-ilh8k8-g841 (e84492c), do przeglądu topography-curator; wcześniej: nowy
- Pakiet właściciela: packages/engine/src/renderer/mapcity/landmarks
- 15.11: przepis zamek-lubelski (attyka do y 7,5 z blankami, wieżyczki do y 10 z flagami, parapet z blankami trójkątnymi, 2 rozety, portal ostrołukowy, lancety, szyld MUZEUM); korekta importu: okap y 3,3, korona y 7,5 z NMPT; test landmark-zamek.test.ts; skan 3900->3900, hashe bez zmian, perf w budżetach
- Przegląd kuratora 15.11 (e84492c): NIEZGODNE. NMPT 0,5 m: wieżyczki do y 12,2 (rise 2,5 -> ok. 4,7), szczyty blanków trójkątnych ryzalitu y 10,0-10,4 (parapet.rise 0,5 -> ok. 1,6), maszty do ok. y 15,5 (mast ok. 5,5 m) jako ciemne metalowe iglice z chorągiewką zamiast flag biało-czerwonych (zdjęcie z placu, plan Z2). Skrzydła fasady zachodniej: jeden rząd lancetów w parterze, wyżej lizeny, okienka okrągłe co ok. 4,7 m i fryz ostrołukowy pod koroną zamiast rzędów 2 i 3. Opcjonalnie: rozety r ok. 1,7 m, rozstaw ok. 3,4 m; środki wieżyczek ok. 0,9 m do wnętrza (NMPT (837,1; 245,9) i (835,8; 231,0)). Sondy topo-g841-dsm*.py w scratchpadzie.
- 15.11 runda 2 (0c22d9d): wg NMPT kuratora: wieżyczki y 12,2, iglice do y 15,5 z chorągiewką, parapet ryzalitu do y 10,3, skrzydła: lancety w parterze, lizeny, okienka okrągłe 10 m, fryz arkadowy; rozety r 1,7; sterczyny; środki wieżyczek bez zmian (brak reguły z obrysu). Skan 3900->3900, hashe bez zmian, perf w budżetach
- Przegląd kuratora r2 (0c22d9d): NIEZGODNE. Przyjęte: wieżyczki y 12,2, iglice do 15,5, parapet 10,3, rozety, skrzydła zachodnie, środki wieżyczek (wspólne przesunięcie OSM/NMPT ok. +0,7 m w z, rozstaw 14,9 vs 14,95). Do poprawy: (1) korona skrzydła pn. od x ok. 855 i ściany wsch. (945..948, 237..257) wg NMPT y 5,4-5,8 zamiast 7,5 (regresja wobec main 6,4), okap pn. od dziedzińca ok. 4,5; (2) sterczyny tylko na NW (842,1;266,1) do y 10,3, SW (836,1;210,9) do 9,4, SE (943,6;197,9) do 10,9, ośmiobok o średnicy ok. 1,3 m z ostrym hełmem; bez sterczyn na narożach pd. (883;201), (897;200) i NE. Opcjonalnie portal i rozety 1-2 m wyżej. Elewacja pd. przepalona w słońcu (12,7%). Proponowana kontrola landmark-crown-nmpt. Sondy i zrzuty: scratchpad topo-g841-r2-*
- Runda 3 (6eea580): korona wg stref NMPT (pn. za x 855 i wsch. y 5,6, okap dziedzińca pn. 4,5), sterczyny tylko NW/SW/SE z hełmami, rozety +2 m, kontrola skanu landmark-crown-nmpt 1->0; do przeglądu topography-curator
- r3 (6eea580) przegląd kuratora: ZGODNE (korona 5,6/okap 4,5, 3 sterczyny, rozety); wysokości w przepisie jako T celowe; uskok OSM pn. skrzydła osobno (G-874)

### G-836 Zebry z węzłów: kąt do jezdni, koniec poza krawężnikiem, paski i poświata na chodniku
- Ważność: S3 · Zasięg: crossing-shape: skew 19, overhang 26, glow 54, kerb 55; Podzamcze, Krakowskie, Nabrzeże, Stare Miasto
- Opis: crossingBand (ground.ts) i stretchZebras (kerb-fill.ts) kładą prostokąt o stałych wymiarach wokół węzła z osią najbliższego segmentu OSM, niedopasowany do poszerzonej jezdni (kerbFills, widened). Kontrole w PR #581; zrzuty scratchpad/jag/final/f1–f6
- Status: naprawione (18.11, #597 scalony); wcześniej: naprawione (PR #597); wcześniej: w PR #597; wcześniej: w PR #597 (kurator r3 ZGODNE, 748ef6c); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g836, e181e1b, runda 2, do przeglądu kuratora); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g836, c52dde6, do przeglądu kuratora); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- 15.11: skew 19->5, overhang 26->9, glow 54->5, kerb 55->44; reszta: wyloty skrzyżowań, brzeg mapy, oś pasma vs ROAD_CHAINS; droga przejścia jako footway pod zebrą; zmieniony test G-811 (chodnik pod zebrą)
- Przegląd kuratora 15.11 @ c52dde6: NIEZGODNE. P1 (2361,432) n4087364975 zebra obrócona o 35° (regresja), oś wzdłuż w406693442 N–S, ok. 10 m; P2 (927,468) w1054556913 zebra 6,5 m, asfalt gry dalej o 6,2/≥11,9 m, na ortofoto ok. 22 m (regresja); P3 (913,345) n4586176953 zebra ok. 50° skośnie, ma biec W–E przez w739432830, ok. 11 m. Reguła: zebra węzła na skrzyżowaniu wzdłuż drogi pieszej OSM przez węzeł; zasięg po asfalcie gry do krawężnika. Kontrole: crossing-off-path (baza 9), crossing-short-of-asphalt (baza 16). Klucz lamp-on-orto-carriageway (−128,−65) przyjąć z powodem: cień budynku na chodniku, krawężnik z ≈ −64,4. Runda 2.
- 15.11 r2: P1–P3 poprawione; crossing-off-path 11->10, crossing-short-of-asphalt 16->8; zebry skrzyżowań wzdłuż ścieżki OSM (f4 12,5° od prostopadłej), zasięg po asfalcie gry z area:highway; P1 6,2 m (asfalt gry węższy), środek P3 3,6 m od punktu kuratora
- Przegląd kuratora r2 (15.11, @48a15ce): NIEZGODNE. P1–P3 kierunek zgodny. Regresja f4 (621,−218) w305027462: 12,1° od prostopadłej do Podwala, na ortofoto zebra prostopadła (azymut ok. 152°). Oczekiwane: kąt gry 24 ± 5, środek ok. (620,6; −220,5); wyjątek wzdłuż ścieżki tylko dla węzłów, nie dla dróg footway=crossing; usunąć klucz skew (621,−218). Runda 3 nowym agentem.
- r3 @ 748ef6c: f4 prostopadła do Podwala (24,3°), footway=crossing zawsze prostopadła, service nie tworzy skrzyżowania; koniec przy chodniku boku (G-837 Kapucyńska); skew 7->4, kerb 42->46 przyjęte przez accept (konflikt z kerb-jag), czeka na decyzję użytkownika
- Przegląd kuratora r3 (15.11, @748ef6c): ZGODNE. f4 (621,−218) prostopadła do Podwala, środek (620,5; −217,2), 5,55 m; od ortofoto 1,28 m wzdłuż ulicy (węzeł OSM 817070507, przyjęte) i 3,0 m w poprzek (T-063). Reguła footway=crossing zmieniła tylko f4 (12,2°) i (1061,455) (2,9°, T-312). Koniec boku: 25 zebr przesuniętych o 0,03–1,7 m, bez obrotów. Teren i pomosty 0, hashe zgodne. Klucze ze scalenia: bollard-blocks-mouth 278,−166 (słupek G-820 +0,4 m, 10→10) przyjęty; kerb −122,50, 185,75, 1090,255 do G-869

### G-825 Jezdnia importu węższa od prawdziwej przy łącznicach, kieszeniach skrętu i placement=left_of; pas wypełnia bruk z pokrycia
- Ważność: S3 · Zasięg: Mełgiewska/łącznica Andersa w40051729, Al. Solidarności w215609082 (kieszenie skrętu), Lwowska (placement=left_of:3)
- Opis: Znalezione przy G-821: import nie czyta placement i nie poszerza jezdni o łącznice i pasy skrętu; pas do prawdziwego krawężnika wypełnia bruk z pokrycia ortofoto, więc latarnie i meble przy krawężniku mapy stoją na prawdziwym asfalcie.
- Status: naprawione (18.11, #595 scalony); wcześniej: naprawione (PR #595); wcześniej: w PR #595 (kurator r5 ZGODNE, e3133eb); wcześniej: w naprawie (runda 2 po przeglądzie kuratora, gałąź ccr-ec2c4269-ilh8k8-g825); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import, tools/orto
- 15.11 przegląd kuratora (41ddd97): NIEZGODNE. Placement zgodne z ortofoto; zwężenie przy węźle kładzie pół pasa łącznicy za krawężnik: Ruska w216655518 (1071..1074; 428..437) jezdnia na trawie ok. 12 m², Andersa w40051729 (2316..2322; 312..321) jezdnia i chodnik na trawie ok. 12 m², Solidarności w215609082 s 0-6 krawędź 7,7 m wobec 6,3 (ok. 5 m² na szpicu trawnika). kerb-fill-wide-estimated (1113,353) to fałszywy alarm (kostka dojścia do przejścia). Runda 2 naprawiacza.
- 15.11 runda 2: 4f9cf2f + merge ed53299; skan 3842 → 3833, nowa kontrola lane-place-on-green (baza 0); do ponownego przeglądu kuratora, w tym 5 sygnalizatorów przestawionych przy remisach
- Przegląd kuratora r2 (15.11, ed53299): NIEZGODNE. Ruska, Andersa (trawa), Solidarności i szwy zgodne. Do poprawy: pas trawnika z kerbFills na bruku i asfalcie (1088,9-1091,5; 456-472) +21,8 m² i (1110,5-1119; 274,35-276) +13,1 m²; reguła remisu sygnalizatorów pogarsza (-104,3;121) i (-104,1;49,7); n1946478264 (1104,1;264,7) 3,6 m w jezdni łuku (krawężnik placu z≈261,0, 2024-06). Runda 3 nowym agentem. Szczegóły: scratchpad/topo-g825-r2-raport.md
- 15.11 r3 7bfd370: pas do trawnika tylko przy szczelinie ≤ 0,6 m albo przy zieleni na ortofoto, szerszy jako square; reguła remisu sygnalizatorów wycofana (17 z 18 jak na main); kontrola lawn-strip-on-paving, baza 0. n1946478264 zostaje na klinie (1094,5; 279) jak w r1: obie pozycje docelowe wymagają nowej reguły, decyzja orkiestratora: sprawa G-842. Czeka na przegląd kuratora (Lwowska z 397–439 plamista, grządka 1110–1119; 514–522 jako square).
- Przegląd kuratora r3 (15.11, @ 7bfd370): NIEZGODNE, 1 poprawka. Zgodne: A (trawa od x 1090,9 / 1090,1 / 1090,2 / 1091,5 przy z 458 / 462 / 465 / 469; zdjęcie 1091,0 / 1090,0 / 1090,3 / 1091,5), B (square z 274,3–274,8 do 275,9–276,7, bez trawy przy z < 275,9), grządka square jak main i zdjęcie, 5 sygnalizatorów co do 0,0 m jak na main, lawn-strip-on-paving 0, teren 0, hashe zgodne. Do poprawy: pas przy przesuniętej krawędzi zmienia nawierzchnię co 1–3 m (square albo trawa do jezdni): Lwowska, zach. krawędź z 397,5–420,2 (7 przebiegów po 1,5–3 m) i z 337,8–365 (6 przebiegów po 1–5,8 m), A z 462,5–464,4 (2 m trawy do jezdni między pasami square). Zdjęcie 2023-09: na całych odcinkach ciągły trawnik i jasny krawężnik 0,5–1 m. Oczekiwane: jedna nawierzchnia na odcinek krawędzi, bez przebiegów krótszych niż 5 m między przebiegami drugiej (np. square z 392–442 i z 337,8–365). Kontrola: kerb-fill-flicker.
- 15.11 r4 d00cf52: pas do trawnika jedną nawierzchnią na odcinek (lawnStretches), kontrola kerb-fill-flicker (baza 63, wszystkie z main); do kuratora: łącznica Ruskiej (1068–1073; 432–447) square 1–1,5 m częściowo na zieleni ortofoto
- 15.11 kurator r4 d00cf52: NIEZGODNE. Lwowska z 337–365 i 390–441, A z 453–474, Solidarności zgodne z ortofoto. Łącznica Ruskiej w216655518 (1064–1074; 432–444): square 1,0–1,8 m na trawniku (+10,2 m² na zieleni), ortofoto 2023-09/2024-06/2025-04: trawnik od krawędzi jezdni. Przyczyna: weto jednej twardej próbki w lawnStretches (5 z 37). Oczekiwane: trawa z 432–444, square tylko przy zebrze z 444–447,5. Drobne: Andersa (2355,6–2356,6; 357–358) trawa zamiast square 0,3–0,8 m.
- r5 e3133eb: odcinek trawnikiem przy zielonych >1/2 i twardych <=1/5, twardy koniec przy zebrze square; Ruska trawa od krawężnika; scalenie main aa247de (konflikt z G-837)
- 15.11 kurator r5 e3133eb: ZGODNE. Ruska trawa od krawężnika z 431,8–444,5 (17 z 18,6 m² na zieleni ortofoto), square przy zebrze; Lwowska, A, Solidarności, Andersa bez zmian; G-837 zachowane (kerb-jag-places zielony, krakowskie i stare-miasto jak main); hashe zgodne, skan = baza; klucze bazy uzasadnione (kerb-jag 1050,440 = G-860). Resztki S4 w osobnym zgłoszeniu.
- Kurator 16.11 (a29a7d4): ZGODNE; evenKerbs przybliża do ortofoto, 4 próbki trawy 0–0,5 m poza parkingiem w granicy dokładności OSM

### G-897 Migotanie trawa/plac przy końcu zebry (podzamcze-2-1)
- Ważność: S4 · Zasięg: podzamcze-2-1 1060,470, koniec zebry między placami
- Opis: Po G-836 (zebry przy placach, #597) 1 m trawy między placami przy końcu zebry migocze z placem (kerb-fill-flicker). Klucz przyjęty w bazie decyzją użytkownika 16.11, do naprawy w imporcie (kerb-fill.ts).
- Status: naprawione (18.11, #654 scalony); wcześniej: naprawione (PR #654); wcześniej: w PR #654; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klucze skanu: kerb-fill-flicker podzamcze-2-1 1060,470

### G-731 NPC stoją w pozie z rękami do góry
- Status: naprawione (18.11, #711 scalony); wcześniej: w PR #711; wcześniej: do potwierdzenia przez użytkownika (18.11: nie odtworzone); wcześniej: zgłoszone (12.11, zgłoszenie użytkownika); do zrobienia razem z pozycją backlogu „Animacje ruchu” (po mapowaniu, pierwszy priorytet)
- Ważność: S3 (widoczne na każdym kroku, wiele postaci) · Zasięg: domyślna poza części NPC z modelami VRM to ręce do góry, czyli T-/A-poza pliku modelu; przypuszczalnie przeniesienie pozy z riga (`HumanoidRetarget`, ADR-0076, decyzja „ramiona opuszczone zamiast T-pozy pliku”) nie działa albo działa za późno w części przypadków — możliwa regresja; do ustalenia: które postacie, kiedy (wczytanie, podmiana modelu, LOD, poza aktywności)
- Pakiet właściciela: packages/engine (renderer: modele postaci, retarget)
- Test przyjęcia: test renderera, że żadna postać z modelem nie ma w żadnej klatce kąta ramion T-/A-pozy (poza zamierzonymi pozami); zrzut tłumu przed/po
- 18.11: nie odtworzone na main z ADR-0090 (#706-#709). Sonda w silniku na modelach z manifestu gry (10 cywilów, 4 gangerów, 3 korporacyjnych): stanie, chód, każda czynność ADR-0040, oddalenie poza zasięg rysowania i powrót, model z puli po zniknięciu, nokaut, śmierć: żaden model nie ma ramienia T/A-pozy (poza zamierzonymi: palacz 58°, nokaut z ręką nad głową, upadek). Na żywej grze (e2e, scena gry przez Engine.Instances) przy NPC z Neon Koi i dokach: 20 ramion modeli, wszystkie w dół; podniesione tylko ręce widoku FPP. Tłum (ADR-0041) to kukiełki bez modeli. Do użytkownika: gdzie i kiedy to widać (miejsce, pora, zrzut).
- 18.11 (po zrzucie użytkownika z targu w Alchemii): przyczyna znaleziona. To nie T-poza ani ładowanie, tylko proceduralne pozy czynności na modelach VRM: lean zgina obie ręce przy głowie (wygląda jak ręce do góry), phone podnosi też wolną rękę do twarzy, smoke podobnie. Zrzut przed/po na main i z #711 (hana, sachiko, 1629-1631, goro, fumiko). Poprawka w #711: klipy Mixamo dla smoke, phone, talk, terminal i lean (lean: weight shift, w paczkach nie ma oparcia o ścianę). Test activity-hands-model: bez poprawki lewa dłoń nad barkiem przy lean, z poprawką obie poniżej. Zostają proceduralne: sweep, cook, eat, drink, sit, sleep, guard.

### G-916 Atlas nazw (32 miejsca) pełny w całym mieście: część tabliczek nazw nie jest rysowana
- Ważność: S4 · Zasięg: całe miasto, tabliczki nazw w mapcity
- Opis: Znalezione przy podziale testu map-city (#659, 17.11): zbudowane osobno części miasta rysują o 360 wierzchołków szyldów więcej niż całe miasto, bo NAME_SLOTS = 32 na całe miasto i w pełnym mieście brakuje miejsc. Do triage: znany limit czy glitch (które tabliczki znikają i gdzie; czy atlas powinien działać per komórka albo w zasięgu kamery).
- Status: naprawione (17.11, #701 scalony); wcześniej: w PR #701; wcześniej: zgłoszone; wcześniej: zgłoszone
- Pakiet właściciela: packages/engine
- 17.11 (orkiestrator, tryb bez agentów): glitch, nie znany limit. 126 nazw budynków w mieście na 32 wiersze, jeden fragment mapy do 17 nazw; wiersz był trzymany do końca sesji, więc po kilku dzielnicach tabliczki następnych znikały. Poprawka w #701: komórka oddaje wiersze swoich nazw, gdy znika albo jest budowana od nowa; napisy zabytków przypięte. Test map-names-atlas.

### G-918 Ogłuszenie z tyłu bez XP i bez łupu, zabicie daje +60 XP i torbę
- Ważność: S4 · Zasięg: każdy takedown nieletalny (ADR-0065, ADR-0075)
- Opis: Łowca 17.11 (sonda sim, poz. 1, Hebi ganger z tyłu w kucaniu, bez świadków): ogłuszenie 0 XP, bez torby (łup przy śmierci), znalezione ciało budzi wroga po 6 s z alerted; zabicie takedownem +60 XP, torba, rep Hebi -4. Poza XP stylu stealth brak powodu ogłuszać. Do rozstrzygnięcia z ADR-0075/0059: XP z ogłuszenia albo łup z nieprzytomnego. Pewność średnia (zamierzenie nieczytelne).
- Status: naprawione (17.11, #696 scalony); wcześniej: w PR #696 (gałąź ccr-ec2c4269-ilh8k8-g918), decyzja użytkownika 17.11: łup z nieprzytomnego; wcześniej: w naprawie (orkiestrator): decyzja użytkownika 17.11, łup z nieprzytomnego; torba ogłuszonego 0,8 m za ciałem, bez drugiej przy śmierci; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-912 Teksty Genzō po drodze głośnej i po 06:00 nie pasują do wyniku
- Ważność: S4 · Zasięg: wypłata drogi głośnej i porażka batch-shipped
- Opis: Playtest 17.11: po głośnej "Nikt nic nie widział, nikt nic nie słyszał" (phone_genzo_paid). Po porażce o 06:00 bez alarmu: "Tessen już wie…", a Tessen zostaje 0. Do sprawdzenia przy okazji: toast "Bag gone / Someone was faster." o 03:20 (możliwy wyciek z kuriera M0). Rozwiązanie: osobne telefony phone_genzo_w3_paid_loud i batch-shipped.
- Status: naprawione (17.11, #695 scalony); wcześniej: w PR #695 (gałąź ccr-ec2c4269-ilh8k8-g912); wcześniej: zgłoszone
- Pakiet właściciela: packages/narrative
- Łowca 17.11: toast 'Bag gone' to ogólne wygasanie toreb po 300 s (osobny wpis), nie kurier M0.

### G-926 Punkt (600; 30) testu pościgu W-3 leży w bryle
- Ważność: S4 · Zasięg: test w3-sabotage-loud, sondy
- Opis: Pole do (600; 30) jest null z każdej strony; oddział tam nie dojdzie.
- Status: naprawione (17.11, #674 scalony); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: punkt testu w otwartej, połączonej komórce

### G-921 Wczytanie na drabinie gubi jeden krok wspinaczki i jump.coyote
- Ważność: S4 · Zasięg: każda drabina, zapis w trakcie wspinaczki
- Opis: Znalezione przy G-913 (17.11): po wczytaniu gry zapisanej na drabinie pierwszy krok idzie na ponowne zawieszenie (continue po hangOn w ladder-system.ts), więc wczytana gra traci jeden krok wspinaczki; różni się też jump.coyote (0,12 kontra 0). Gdy gracz dalej się wspina, schodzi i idzie pod kątem, hash rozjeżdża się o kilka cm pozycji (w3-pipe, targ-escape-2/3). Przyczyna wspólna: stan wspinaczki (climb, settle) nie trafia do zapisu.
- Status: naprawione (17.11, #694 scalony); wcześniej: w PR #694 (gałąź ccr-ec2c4269-ilh8k8-g921); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: zapis na drabinie w trakcie wspinaczki, wczytanie, 600 kroków z tymi samymi wejściami: hash równy
- Weryfikator #668 (17.11): potwierdzone na main tymi samymi wartościami (krok wspinaczki, jump.coyote 0,12 kontra 0); na pawilonie przy zeskoku skokiem daje dy -4,6 m. Sonda: scratchpad v-g913-sonda2.test.ts. Uwaga poboczna: przy chodzeniu w stronę szczytu w3-hatch drabina nie łapie gracza (main i gałąź), może celowo (właz).

### G-936 Ogłuszony strażnik dalej podaje bark-hak
- Ważność: S4 · Zasięg: haki z barków (hook-tracker), strażnicy zleceń
- Opis: Znalezione przy weryfikacji G-929: bark w hook-tracker.ts:85 nie sprawdza obezwładnienia; dla palacza W-3 (ofJob) poprawione w #683, dla pozostałych nosicieli nie.
- Status: naprawione (17.11, #693 scalony); wcześniej: w PR #693 (gałąź ccr-ec2c4269-ilh8k8-g936); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: ogłuszony nosiciel haka nie podaje haka

### G-937 Ostrzeżenie o pościgu Tessen bez oddziału do końca odcinka dnia
- Ważność: S3 · Zasięg: pościg Tessen, klinika, kadr wejścia
- Opis: Po G-934 (#686): gdy oddział nie wejdzie w 20 s po ticku (Seki w kadrze jedynego wejścia, klinika), flaga w drodze znika, a losowanie odcinka jest zużyte; toast był, oddział nie przychodzi do końca odcinka (sonda S4 weryfikatora: następny po 167 s, najgorzej ok. 6 min). Decyzja użytkownika 17.11: razem z flagą w drodze znika losowanie odcinka, więc po chwili wypada nowe losowanie z nowym ostrzeżeniem.
- Status: naprawione (17.11, #692 scalony); wcześniej: w PR #692 (gałąź ccr-ec2c4269-ilh8k8-g937, 3ae283c), diff przejrzany przez orkiestratora; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: oddział porzucony po 20 s: następne losowanie w tym samym odcinku z nowym toastem 20-40 s przed wejściem

### G-931 Pendrive w3_virus niewidoczny dla gracza (keyItems bez UI i nazwy)
- Ważność: S4 · Zasięg: ekwipunek, droga cicha W-3
- Opis: Znalezione przy weryfikacji G-907: keyItems nie ma widoku w ekwipunku ani klucza nazwy w katalogach i18n.
- Status: naprawione (17.11, #691 scalony); wcześniej: w PR #691 (gałąź ccr-ec2c4269-ilh8k8-g931); wcześniej: zgłoszone
- Pakiet właściciela: packages/ui
- Test przyjęcia: ekwipunek pokazuje przedmioty kluczowe z nazwą en i pl

### G-930 Podpowiedź kolektora W-3 widoczna ze szczytu ścian skrzydłowych wylotu
- Ważność: S4 · Zasięg: wylot kolektora W-3
- Opis: Znalezione przy weryfikacji G-907: z (406,0) i (408,4) na ok. -0,1 m widać prompt.culvert, klawisz przenosi 1,4 m niżej do kolektora.
- Status: naprawione (17.11, #690 scalony); wcześniej: w PR #690 (gałąź ccr-ec2c4269-ilh8k8-g930); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: podpowiedź tylko z dna wylotu

### G-929 Hala W-3 bez egzekutora przebrań: kombinezon technika całkiem bezpieczny
- Ważność: S3 · Zasięg: droga cicha W-3
- Opis: Po #675 (G-907) c1-g0..g3 mają enforcer=false; ADR-0082 §1 p. 2 daje tę rolę kierownikowi zmiany, którego w hali nie ma (propozycja: biuro antresoli). Pytanie do użytkownika.
- Status: naprawione (17.11, #683 scalony); wcześniej: w PR #683 runda 3 (ff4eb7b, orkiestrator): zwłoki palacza zostają, kierownik nie zostaje w oknie przy ciele, testy skrócone; bez weryfikatora (tryb bez agentów); wcześniej: w naprawie, runda 3 (orkiestrator w trybie bez agentów; r2 odrzucona: palacz zabity znika o 23:00, kierownik po ciele w alei stoi w oknie na stałe, test tropu w app 6,4 s z pokryciem); wcześniej: w PR #683 runda 2 (decb31a), w weryfikacji; wcześniej: w naprawie, runda 2 (PR #683: kierownik po tropie schodzi do hali i nie wraca; postój przy oknie); wcześniej: w PR #683 (gałąź ccr-ec2c4269-ilh8k8-g929, a03c66a), w weryfikacji; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: w przebraniu kierownik zmiany rozpoznaje Seki z bliska
- Decyzja użytkownika 17.11: etap 2 drogi cichej to kierownik zmiany w biurze antresoli jako egzekutor przebrań; palacz enc_w3_smoker tylko wskazuje szafkę 14; furtka zostaje otwarta (hak rurociągu zamiast kodu). Wgranie wirusa nie wymaga pendrive'a.
- Decyzje użytkownika 17.11 po etapie 2: kierownik zmiany dostaje jeden krótki postój (ok. 4 s) przy oknie galerii nad linią na okrążenie (ok. 50 s), osobny mały PR po #683; palaczowi wystarczy kwestia z hakiem, bez pełnego spotkania enc_w3_smoker.

### G-923 Uszkodzona flaga oddziału pościgu Tessen blokuje losowania do końca pościgu
- Ważność: S4 · Zasięg: tylko uszkodzony zapis
- Opis: Weryfikator #671 (17.11): tessenSquadDue przy fladze tessen-hunt-squad:abc daje tick NaN, oddział nigdy nie wchodzi, a flaga blokuje kolejne losowania do końca pościgu. Rozwiązanie: odrzucić albo zdjąć niepoprawną flagę (walidacja przy wczytaniu albo w systemie).
- Status: naprawione (17.11, #689 scalony); wcześniej: w PR #689 (sam test: naprawione przez #686); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: flaga tessen-hunt-squad:abc nie blokuje losowania

### G-915 Toast 'Bag gone / Someone was faster' dla każdej wygasłej torby, także dalekiej
- Ważność: S4 · Zasięg: każda walka z łupem
- Opis: Łowca 17.11: LootExpired (loot-system.syncBags po 300 s, addContainer przy limicie 12) presenters/loot.ts zawsze pokazuje jako 'Someone was faster', choć nikt torby nie wziął; także dla toreb w niezaładowanych chunkach i wypartych limitem. W W-3 głośnej 7 toreb załogi wygasa 305-333 s po zabiciu, 1 toast (scalany). Nie wyciek z kuriera M0. Do rozstrzygnięcia: toast tylko dla toreb w pobliżu gracza albo inny tekst (i18n en/pl).
- Status: naprawione (17.11, #688 scalony); wcześniej: w PR #688 (gałąź ccr-ec2c4269-ilh8k8-g915); wcześniej: zgłoszone
- Pakiet właściciela: packages/app
- Test przyjęcia: presenter nie pokazuje 'Someone was faster' dla torby, której nikt nie wziął

### G-919 Linia bonusu kontraktu stoi pod celem, który HUD akurat pokazuje, także cudzym
- Ważność: S4 · Zasięg: każdy rodzaj kontraktu przy przypiętym albo pierwszym wątku głównym
- Opis: Znalezione przy G-905 (17.11): BonusIndicator pokazuje bonus aktywnego kontraktu zawsze, nie patrzy na shownEntryId; przy przypiętym wątku głównym w trakcie W-3 albo przy kontrakcie, który ustępuje wątkowi (eliminate, delivery…), bonus wisi pod celem wątku. Rozwiązanie: pokazywać bonus tylko, gdy HUD pokazuje kontrakt.
- Status: naprawione (17.11, #687 scalony); wcześniej: w PR #687 (gałąź ccr-ec2c4269-ilh8k8-g919); wcześniej: zgłoszone
- Pakiet właściciela: packages/ui
- Test przyjęcia: przypięty wątek główny w trakcie kontraktu: brak linii bonusu pod jego celem

### G-934 Oddział pościgu z flagą powrotu wchodzi bez ostrzeżenia wiele godzin po toaście
- Ważność: S4 · Zasięg: pościg Tessen
- Opis: Znalezione przy weryfikacji G-922 r3: flaga tessen-hunt-back przechodzi przez odcinki dnia, więc oddział może wejść bez toastu długo po ostrzeżeniu. Do rozważenia toast przy ponownym wejściu po zmianie odcinka.
- Status: naprawione (17.11, #686 scalony); wcześniej: w PR #686 (gałąź ccr-ec2c4269-ilh8k8-g934, a813f9b), w weryfikacji; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g934); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: oddział z tessen-hunt-back po zmianie odcinka dnia: toast przed wejściem
- 17.11 przy blokadzie czekania (#682): po końcu odcinka flaga tessen-hunt-back wisi (czekanie 10 h), system wychodzi przed losowaniem, a gdy Seki stanie tam, dokąd prowadzi droga, oddział wchodzi w 1 s bez flagi w drodze i bez toastu; losowanie bieżącego odcinka przepada. Naprawa: po końcu odcinka z flagi (od #682 niesie @dzień:odcinek) zdjąć flagę powrotu i wayless, żeby kolejne losowanie szło zwykłą drogą z ostrzeżeniem.
- 17.11 weryfikacja #682: to samo dotyczy flagi w drodze tessen-hunt-squad: gdy Seki jest tam, gdzie nie ma wejścia (np. klinika, wejścia bliżej niż 60 m wykluczone), gałąź due wraca bez zdjęcia flagi i flaga wisi do wyjścia albo końca pościgu. #682 ogranicza tylko blokadę czekania (do ticku przyjścia + zapas), reguła sim zostaje do tej poprawki.

### G-928 Walka w korytarzu S W-3 kosztuje 2-8 ms na krok (uciekający cywile i objazdy przeszkód)
- Ważność: S3 · Zasięg: walki z falami W-3, testy sesji walk (bramka czasu na main)
- Opis: Profil testu w3-start-save-session (korytarz S, 18 s): civilian-ai FleeFromDanger ok. 1 s z 2,2 s symulacji, world-barriers piecesOf/barrierBlocked 1,3 s (detourStep), rastry nav-raster finish 0,9 s. Testy korytarza 11,8 i 13,4 s z pokryciem na CI (próg nowego testu 10 s), main czerwony na bramce czasu od #672.
- Status: naprawione (17.11, #677 scalony); wcześniej: w PR #677 runda 2 (be0a92a), w weryfikacji; wcześniej: w naprawie, runda 2 (łowca: okno ucieczki 40 m daje zacięcia i kołysanie przy Bystrzycy i w hali W-3); wcześniej: w PR #677, przyjęte przez weryfikatora z uwagą (okno 40 m zmienia drogi ucieczki przy długich objazdach); przed scaleniem łowca sprawdza zacięcia i kołysanie, a main potrzebuje #679; wcześniej: w PR #677 (gałąź ccr-ec2c4269-ilh8k8-g928, f26847a), w weryfikacji; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: korytarz S 18 s z pokryciem poniżej 5 s lokalnie

### G-922 Oddział pościgu Tessen stoi przy wejściu i znika po ok. 20 s
- Ważność: S3 · Zasięg: pościg Tessen po drodze głośnej W-3 (tessen-hunt)
- Opis: Znalezione przy G-911 (17.11, sondy ziarna 1, 9, 42): oddział wchodzi 120-137 m od gracza, stoi prawie w miejscu i po ok. 20 s znika (wraca do domu, gdy zgubi Seki). W playteście (ten sam dzień) oddział z 50 m zabił biernego gracza w 30 s. Do ustalenia: czy trop (lastKnown) prowadzi oddział do gracza na każdej odległości z ADR-0082 (45-140 m), czy nawigacja/odległość wejścia gubi pościg; sprawdzić po scaleniu #671.
- Status: naprawione (17.11, #674 scalony); wcześniej: w PR #674 runda 3 (464e37d), w weryfikacji; wcześniej: w naprawie, runda 3 (nowy agent; r2 odrzucona: pętla powrotu przy wejściu bez drogi, dwie flagi oddziału naraz); wcześniej: w PR #674 runda 2 (6b8f9ac), w weryfikacji; wcześniej: w naprawie, runda 2 (PR #674 odrzucony przez weryfikatora: wejście bez drogi na innym piętrze); wcześniej: w PR #674 (gałąź ccr-ec2c4269-ilh8k8-g922, 19a59cf), w weryfikacji; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: oddział pościgu z wejścia 45-140 m dochodzi do stojącego gracza w rozsądnym czasie (ziarna 1-5)
- Weryfikator #671 (17.11): to samo na main (ziarna 3, 7, 42: oddział 134-139 m od gracza stoi i znika po ok. 20 s), nie regresja #671; lastKnown ustawiane przy wejściu oddziału. Do naprawy osobno.

### G-907 Droga cicha W-3 bez haków i przebrania: halą nie da się przejść
- Ważność: S3 · Zasięg: misja W-3, droga cicha przez kolektor i halę
- Opis: Playtest 17.11: Genzō nie daje pendrive (keyItems puste) ani haków (contractHooks puste); tessen_overalls to tylko losowy łup, brak szafki 14 i enc_w3_smoker; wylot kolektora bez podpowiedzi prompt.culvert. Bez przebrania technik zgłasza gracza w alei hali po 3,0 s ((2529; 418), broń schowana, kucanie). W jednym przejściu alarm padł po wejściu z korytarza S w drzwi hali (2546; 406), tick ok. 5145; sprawca nieustalony (podejrzenie: patrol P1). Rozwiązanie: przebranie i haki zgodnie z ADR-0082 §1 albo przejście N-S poza aleją.
- Status: naprawione (17.11, #675 scalony); wcześniej: w PR #675 (gałąź ccr-ec2c4269-ilh8k8-g907, 9e63ceb), w weryfikacji; wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Etap 1: haki i pendrive przy przyjęciu, szafka 14, wylot kolektora (prompt.culvert); P1 przestał być egzekutorem i to on zdzierał przebranie. Dalej: kierownik zmiany, palacz, kod furtki. Pytania do użytkownika: furtka z kodem, rola palacza, wymóg pendrive'a, kierownik zmiany w biurze antresoli.

### G-914 Debrief W-3 przyznaje no_alarm mimo alarmu zlecenia
- Ważność: S3 · Zasięg: W-3, droga głośna i alarm z zauważenia
- Opis: Odtworzenie 17.11 (łowca, sesja bez renderera, origin/main e2f6330): W-3 głośna, ładunki wzięte w (2555, 402) podnoszą alarm:c1, załoga zabita bronią, 3 ładunki, wyjście (2527, 384), wypłata; debrief: badges [no_alarm, clean, swift], ranga A. Przyczyna: core/contracts/scoring.ts badgeHolds sprawdza tally.alarm, ustawiany tylko przez noteAlarm z crime-system.report; contract-system.raiseAlarm stawia tylko flagę alarm:<id> (celowo dla doków, komentarz). ghost alarm też nie wyklucza (raiseAlarm nie woła noteDetected); komentarz core/test/w3-sabotage-loud.test.ts:43 'never ghost' kod nie wymusza. Do decyzji przy poprawce: czy flaga alarmu zlecenia liczy się do no_alarm tylko w W-3 (sabotage), czy też w dokach; czy alarm odbiera ghost.
- Status: naprawione (17.11, #673 scalony); wcześniej: w PR #673 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: sesja W-3 głośna: po wzięciu ładunków debrief nie zawiera no_alarm

### G-911 Pościg Tessen: oddział w 0,2 s po wejściu w dzielnicę, bez znaku na HUD
- Ważność: S3 · Zasięg: dzielnice w ciągu 3 dni po drodze głośnej W-3
- Opis: Playtest 17.11: z flagą tessen-hunt oddział 2 strażników pojawił się 13 ticków po wejściu w Bramę Krakowską, 50 m od gracza, zaalarmowany (lastKnown = pozycja gracza). HUD nic nie pokazuje (heat 0, brak toastu). Bierny gracz ginie w ok. 30 s. Rozwiązanie: ostrzeżenie na HUD i zwłoka na pierwsze losowanie.
- Status: naprawione (17.11, #671 scalony); wcześniej: w PR #671 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-913 Zapis na drabinie włazu W-3: yaw gracza rozjeżdża się po wczytaniu
- Ważność: S4 · Zasięg: drabina w3-hatch (2564; 439,3), inne drabiny niesprawdzone
- Opis: Playtest 17.11: zapis i wczytanie na drabinie; po 600 tickach hash różni się tylko w yaw gracza (2,43 kontra 0): bez zapisu kierunek zostaje, po wczytaniu przypina się do osi drabiny. Uwaga z lekcji: sonda zapisu musi iść przez SaveController.snapshot() i calmForSave; do potwierdzenia, że tak było.
- Status: naprawione (17.11, #668 scalony); wcześniej: w PR #668 (17.11, zapis v44); wcześniej: przyjęte (17.11, potwierdzone przez łowcę, mały koszt); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Łowca 17.11 (origin/main e2f6330, sesja bez renderera, snapshot przez saves.snapshot()/calmForSave, identyczne wejścia): POTWIERDZONE w węższym zakresie. Rozjazd tylko, gdy gracz obrócił widok (lookYaw) na drabinie: oryginał zachowuje yaw (1,000 po 600 krokach), wczytana gra przypina do osi drabiny (0,000); y i climb zgodne (w3-hatch y -28,05; w3-pipe y -26,65, ten sam wynik). Przyczyna: sim/systems/ladder-system.ts hangOn() bez settle ustawia e.yaw = l.yaw (gałąź 'game saved on a ladder' w ladderSystem.run, komentarz mówi 'where it was'); w grze yaw na drabinie jest swobodny (player-control-system.ts:289). Ogólne dla drabin. Skutek: po wczytaniu kamera zawraca, kierunek ruchu po zejściu inny niż bez zapisu. Poprawka: nie nadpisywać yaw w hangOn bez settle; test: zapis po lookYaw na drabinie, 600 kroków, yaw równy.

### G-909 Droga głośna W-3 nie do przejścia pistoletem na poziomie 6
- Ważność: S3 · Zasięg: misja W-3 przy zapisie z aktu I (poziom 6, Unity-9)
- Opis: Playtest 17.11: strażnicy poziomu 11 (154 HP); pistolet ok. 45 obrażeń z magazynku 12, AR-5 67 naboi na strażnika (90 w skrzyni); wejście do korytarza S i zbrojowni: zgon w 12 s przy 6 wrogach. AR-5 w skrzyni z pustym magazynkiem, trzeba go wyposażyć ręcznie w ekranie postaci. Przyczyna: brak zapisu startowego poziomu 12 z ADR-0082. Rozwiązanie: zapis poziomu 12 z AR-5 w slocie i załadowanym albo poziom wrogów bliżej gracza.
- Status: naprawione (17.11, #667 scalony); wcześniej: w PR #667 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Agent 17.11: zapis startowy poz. 12 (Nowa gra → Zacznij w W-3, slot w3-slice), gałąź ccr-ec2c4269-ilh8k8-g909; korytarz S: przed zgon 21,9 s, po żyje 60 s (84/133 HP).

### G-910 Łup trupa zasłania podłożenie ładunku w W-3
- Ważność: S3 · Zasięg: stanowiska S1-S4 po walce
- Opis: Playtest 17.11 (średnia pewność): przy S3 Użyj dawał Search zamiast Plant a charge i otwierał panel łupu (blokuje zapis); przy S1 po podłożeniu też Search. Rozwiązanie: priorytet celu misji nad łupem i Grab.
- Status: naprawione (17.11, #663 scalony); wcześniej: w PR #663 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Agent 17.11: odtworzone tylko przy S3 (torba 0,36 m, stanowisko 0,54 m); 'Search' przy S1 po podłożeniu to zachowanie poprawne (stanowiska już nie ma).

### G-920 Cel ucieczki W-3 mówi „za płot”, a płotu 2,7 m nie da się przeskoczyć
- Ważność: S4 · Zasięg: cel sabotageEscape W-3 (en, pl)
- Opis: Znalezione przy G-906 (17.11): contract.objective.sabotageEscape mówi „over the fence” / „za płot”, a według ADR-0082 płot W-3 ma 2,7 m i jest nie do przejścia; wyjście przez furtkę, bramę albo metro. Rozwiązanie: tekst wskazujący wyjścia (oba katalogi).
- Status: naprawione (17.11, #666 scalony); wcześniej: w PR #666 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/ui
- Test przyjęcia: tekst celu ucieczki nie wspomina płotu

### G-917 Hebi Enforcer strzela shotgunem poza zasięgiem 12 m i stoi na 15 m: elita nie zadaje obrażeń
- Ważność: S3 · Zasięg: wariant armored zleceń Hebi (od 5. zlecenia), dowódca zleceniowy
- Opis: Łowca 17.11 (origin/main e2f6330, sonda sim, Plac Litewski, ziarna 1-3, 30 s): hebi_enforcer alerted; na 12,5, 13 i 15 m 18-19 strzałów, 0 trafień; na 11 i 12 m 46-77 obrażeń. Wróg się nie zbliża. Przyczyna: attackRange w world/factory.ts:173 = meleeAttackRange(...) ?? 15 niezależnie od broni, raijin12 ma npc.range 12; GANGER_TREE strzela w attackRange i nie podchodzi do weapon.range. Inne typy mają zapas (Hebi SMG 18 przy 15, Tessen AR-5 30 przy 20). Rozwiązanie: attackRange = min(15, 0,9 × npc.range) albo pościg do npc.range.
- Status: naprawione (17.11, #665 scalony); wcześniej: w PR #665 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim
- Test przyjęcia: Enforcer na 13 m przy stojącym graczu zadaje obrażenia w 30 s (dziś 0 z 3 ziaren)

### G-906 Cele drogi głośnej W-3 z miejscem rdzenia serwerowni
- Ważność: S3 · Zasięg: wszystkie cele drogi głośnej (weź ładunki, podłóż, uciekaj)
- Opis: Playtest 17.11: cel "Plant the charges…" kończy się "the calibration core in server room N of hall W-3", choć stanowiska są w hali. Odtworzenie: pobrać ładunki ze skrzynki w zbrojowni S (2555; 400,8), przypiąć kontrakt. Rozwiązanie: miejsce zależne od route i etapu.
- Status: naprawione (17.11, #664 scalony); wcześniej: w PR #664 (17.11); wcześniej: zgłoszone
- Pakiet właściciela: packages/app

### G-905 HUD nie pokazuje celu W-3 przy aktywnym wątku głównym
- Ważność: S3 · Zasięg: każde zlecenie Genzō (W-3) przy aktywnym wątku głównym
- Opis: Playtest 17.11: po przyjęciu zlecenia W-3 HUD dalej pokazuje cel głównego wątku (Talk to Kaito, Ask Grandma Ume) z linią bonusu W-3 pod spodem; cele drogi cichej i głośnej, licznik ładunków, zapalnik i termin 06:00 widać dopiero po przypięciu w dzienniku. Odtworzenie: nowa gra lub po akcie I, Genzō, Co to za partia dronów, brak przypięcia. Przyczyna: shownEntryId w app/src/objective.ts przepuszcza kontrakt tylko dla CONTRACT_STEPS. Rozwiązanie: autoprzypięcie kontraktu W-3.
- Status: naprawione (17.11, #662 scalony); wcześniej: w PR #662 (17.11); wcześniej: w PR #660; wcześniej: zgłoszone
- Pakiet właściciela: packages/app

### G-902 Goła łata między chodnikiem w793299545 a trawnikiem w804709930 (Ruska, Podzamcze)
- Ważność: S4 · Zasięg: podzamcze-2-1 x 1066-1070, z 479,5-488
- Opis: Ortofoto pokazuje płyty; reguła gołej ziemi nie kładzie tam nic, bo pas jest dalej niż 5 m od asfaltu (kerbStrips). Po G-897 (#654) granica cofa się o 0,5 m (pas 2,25 x 0,5 m). Żaden rodzaj skanu tego nie liczy: kandydat na nową kontrolę (goła ziemia na płytach ortofoto przy chodniku).
- Status: naprawione (17.11, #657 scalony); wcześniej: w PR #657; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import
- Klin 1068,485.5-488 (ścieżka w227713090/chodnik, otwarty na zieleń parku) i obszar 1060-1064,476-484 między chodnikami w856618317 i w793299545 zostają gołe. Kontrola walk-lawn-bare: 14565 próbek w mieście, sufit 14600; największe: podzamcze (998,337) 180 m², (803,317) 113 m², (1077,345) 78 m² (szerokie pasy ponad 20 m²).

### G-903 Stopy wskakują z terenu na pomost mostu z 0,46-2,0 m niżej (DECK_HEADROOM)
- Ważność: S3 · Zasięg: boki pomostów przy przyczółkach: Mełgiewska (2405-2457; 240-330), most Lutosławskiego (2440-2486; 410-440), wiadukt Zamkowej i grobla (730-790; 150-205), kładka (1070-1083; 160); 304 z 1 007 328 prób ruchu (sonda kuratora), 105 z 242 838 (sonda weryfikatora G-898); tak samo na main przed #655
- Opis: Pomost do DECK_HEADROOM (2 m) nad terenem jest ziemią dla stóp na każdej wysokości (decksAt), a offTheBank blokuje tylko, gdy steepAt w punkcie docelowym. Przy skośnym albo krótkim kroku przez krawędź punkt docelowy na płaskim pomoście nie jest stromy, więc stopy w jednym kroku wskakują o 0,46-2,0 m (przy schodach w56965515 do 4,9 m). W 65% przypadków NMT potwierdza w Lublinie skarpę 0,5-2,5 m pod bokiem mostu (lico, balustrada), a w 35% teren gry jest dodatkowo za nisko (G-339). Proponowana reguła ruchu: wejście w obrys pomostu stopami z terenu poza nim tylko o ≤ STEP_HEIGHT (jak G-898); reguła DECK_HEADROOM tylko dla stóp już na pomoście albo pod nim. Sonda pomija kolizje (mury w294098689/690 stoją przy grobli), więc do potwierdzenia przez łowcę w grze. Przy okazji: offTheBank dał NaN (735,40; 165,56) dla stóp w piwnicy pod pomostem (gradient o długości 0). Sondy: scratchpad topo-overstep.test.ts, topo-overstep-nmt.tsv
- Status: naprawione (17.11, #656 scalony); wcześniej: w PR #656; wcześniej: zgłoszone (16.11, kurator, przegląd G-898)
- Pakiet właściciela: packages/sim (ruch: movement-system offTheBank, world/deck decksAt)
- Test przyjęcia: przemiatanie krawędzi wszystkich pomostów (odsunięcie 0,05-0,6 m, krok 0,03-0,25 m, kąty do ±1,2 rad): zero ruchów z przyrostem stóp > STEP_HEIGHT; deck-step.test.ts bez zmian
- Przy okazji (kurator 16.11): offTheBank zwrócił NaN w (735,40; 165,56) dla stóp w piwnicy pod pomostem, prawdopodobnie gradient o długości 0. Do potwierdzenia w grze przez łowcę (sonda pomija kolizje, przy grobli Zamkowej stoją mury w294098689/690). Proponowane kontrole skanu: deck-side-below-nmt (baza 85) i deck-side-overstep (baza 304). Sondy: scratchpad topo-decks*.test.ts, topo-overstep.test.ts.
- Weryfikator 17.11: PRZYJĘTE (sondy różnicowe gracza 13 152 prób, 18 różnic, każda to usunięty glitch; koszt kroku w szumie). Luka do sprawdzenia: krok z niższego pomostu na wyższy o więcej niż stopień nie jest blokowany (warunek !onLowDeck(from)); przemiatanie takiego miejsca nie znalazło. Pomosty 1,68-2 m nad terenem nie są już osiągalne skokiem z boku, zgodnie z regułą.

### G-870 Kamizelka kuloodporna wcina się w biust: dwie płytki nie dopasowane do sylwetki
- Ważność: S3 · Zasięg: garment vest-plate na modelach VRoid (Seki i postacie kobiece)
- Opis: Zgłoszenie użytkownika 15.11. vest-plate (garment-addons.ts) to dwa prostopadłościany na kości chest w stałym miejscu (at 0,-0,05,0,085, size 0,78), nieświadome kształtu ciała. Decyzja użytkownika: kamizelka jako powłoka z ubrania modelu (jak buildVest/buildShell w model-apron.ts), plus osobny research ubrań jako assetów (ADR).
- Status: naprawione (16.11, 603 scalony); wcześniej: gotowe na gałęzi (3b1d870), zrzuty do akceptacji użytkownika; wcześniej: w naprawie (powłoka z ubrania modelu, gałąź ccr-ec2c4269-ilh8k8-g870; docelowo asset wg ADR-0086); wcześniej: nowy
- Pakiet właściciela: packages/engine/src/renderer
- powłoka-płyta z Tops (model-apron.ts PLATE, przycinanie model-shell-clip.ts, 3b1d870); test vest-plate-model.test.ts: przed Seki 272 z 505 wierzchołków do 3,3 cm przed płytą, po 0 w 4 pozach na Seki, gangerze i pliku Kaito; mori.vrm 4 mm, nie nosi kamizelki

### G-873 Graf poziomów: brak testu, że krawędzie nie przekraczają REACH 120 m
- Ważność: S4 · Zasięg: packages/sim/src/world/nav.ts (REACH), graf W-3, S7, metro, Alchemia
- Opis: PR #592 (3ac9856): attach w nav.ts testował linię wzroku do węzłów metra Targowa 1,74 km dalej (946 fałszywych przejść przez ziemię, 2,9 s z 4,0 s testów reinforcement-sidestep). Poprawka REACH 120 m (najdłuższa krawędź 84 m). Brakuje testu, który pilnuje, że nowe krawędzie grafu mieszczą się w REACH.
- Status: naprawione (15.11, 601 scalony); wcześniej: w PR #601; wcześniej: nowy
- Pakiet właściciela: packages/sim

### G-658 Jezdnie w kształcie „lizaka” mają samoprzecinający się obrys
- Status: naprawione (15.11, 559 scalony); wcześniej: zgłoszone (12.11, naprawiacz G-654)
- Ważność: S4 · Zasięg: w173489056, w179269926, w296752325, w360030910, w1561106064 (drogi serwisowe z pętlą zamkniętą na własnym węźle); `simplePieces` z #433 celowo ich nie tnie, bo pocięcie odsłania lukę w cięciu chodnika w Nabrzeżu przy (2696; 299), +1 próbka `landuse-bare`; razem z tym wypełnienie zewnętrznych rogów na stykach kawałków dróg (proste końce `bufferLine`, do 1 m² na róg); nabrzeze-1-1 (12.11): `ground-ring-self-cross` droga (road) 14 punktów (2685; 280) i `kerb-fill-wide-estimated` 7 kwadratów (708 próbek), skupisko (2695; 300), obok miejsca (2696; 299) z G-658; niepotwierdzone, że ta sama droga.
- Pakiet właściciela: tools/osm-import
- 15.11 przesiew po kluczach skanu: ground-ring-self-cross 30 → 8 (#509) → 1 (#559, podział płaszczyzny gruntu ADR-0078 etap 3); żadna z pięciu pętli w173489056, w179269926, w296752325, w360030910, w1561106064 nie ma już klucza (jedyny został stare-miasto-1-0 742,-97).

### G-837 Zygzaki i schodki krawędzi chodnika przy jezdni i zebrze
- Ważność: S3 · Zasięg: kerb-jag 55 trafień w 42 kwadratach 10 m; Podzamcze 18, Krakowskie 16, Nabrzeże 6, Stare Miasto 2
- Opis: cutSidewalk tnie chodnik próbkowaniem co 0,5 m, a krawężnik składa się z pasów kerbFills/widened: schodki i zygzaki, zwłaszcza przy zebrach i narożnikach. Kontrola w PR #581; zrzuty scratchpad/jag/final/f7–f10
- Status: naprawione (15.11, #588 scalony); wcześniej: naprawione (#588); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g837, 906eb3d, czeka na przegląd kuratora); wcześniej: nowy
- Pakiet właściciela: tools/osm-import
- 15.11: kerb-jag 55 -> 16 (14 kwadratów); kontrola liczy łuk między wierzchołkami obrysu, po dogęszczeniu co 0,5 m wzdłuż krawężnika 81 -> 43, przy zebrach 123 -> 109; kontrolę trzeba dogęścić (PR #581) przed scaleniem; zostają zebry (G-836) i kliny narożników (G-845); 30 obiektów przy krawężniku przesuniętych o 0,2–1,0 m do przeglądu kuratora
- Przegląd kuratora 15.11 @ 906eb3d: ZGODNE. Krawędź jezdni wobec krawężnika na ortofoto: średnio +0,14 → −0,09 m (2025-04), +0,17 → −0,03 m (2024-06); 49 przesuniętych obiektów, żaden na jezdni ani zebrze; latarnie, drzewa i słupy na jezdni w mieście 17 → 16. Parkometr n9596789942 (T-306).

### G-820 Brak rzędów słupków z łańcuchami wzdłuż ulic Śródmieścia poza punktami z OSM (reguła dla centrum, decyzja użytkownika 15.11)
- Ważność: S3 (proponowana; rozpoznawalność Krakowskiego i Śródmieścia) · Zasięg: Krakowskie i Stare Miasto poza murami: ok. 3650 m osi ulic tertiary/residential, ok. 7300 m krawężnika; po przerwach szacunkowo 3600–4400 m rzędu, ok. 2000–2400 słupków (dziś 373, z OSM)
- Opis: Użytkownik 15.11: słupki z łańcuchami stoją wzdłuż każdej większej ulicy Śródmieścia i całego Krakowskiego Przedmieścia. OSM ma tylko część (368 węzłów, 16 linii, 0 barrier=chain i 0 tagów chain w czterech dzielnicach). Reguła deterministyczna: (1) obszar: dzielnice krakowskie i stare-miasto, bez wnętrza murów Starego Miasta i bez dróg pieszych/living_street bez krawężnika; Podzamcze i Nabrzeże tylko z OSM; (2) klasy: jezdnie tertiary, residential, unclassified (i wyższe w tym obszarze) po obu stronach, na krawędzi chodnika 0,35 m od krawężnika; place i deptaki (Pl. Łokietka, Pl. Wolności, Pl. Litewski) na swojej granicy z jezdnią, z zawinięciem narożnika po łuku; (3) rozstaw 1,8 m (przedział 1,5–2,2), na odcinku między przerwami równy: n = round(L/1,8), pierwszy i ostatni słupek 0,5 m od przerwy; (4) przerwy: przejście dla pieszych (pasma crossing-bands) +0,5 m z każdej strony, wjazd (droga service, barrier=gate, tunnel=building_passage, wejście z entrances.json typu garage/service) szerokość +1 m, skrzyżowanie od stycznej łuku narożnika (wyjątek: narożnik placu), przystanek autobusowy/trolejbusowy na długości peronu +5 m, postój taksówek i pas parkingowy (parking:lane/parking:both, amenity=parking przy krawężniku) bez rzędu, drzewo w rzędzie, latarnia i słup trakcji w rzędzie jako punkt zaczepu łańcucha (jak G-032); ogródek kawiarniany nie przerywa rzędu; (5) słupek z OSM w 1,0 m od pozycji reguły zastępuje ją (OSM jako kotwica i uzupełnienie); węzły OSM poza linią krawężnika zostają pojedynczo, bez łańcucha; (6) łańcuch tylko gdy chodnik za rzędem (krawężnik do najbliższej ściany, muru, płotu, poręczy) ma ≥3,0 m albo rząd graniczy z placem/deptakiem; węższy chodnik, poręcz za rzędem albo spadek ulicy >6%: słupki bez łańcucha, gęściej co 1,4 m (wzór: Wyszyńskiego, GSV 2025). Ryzyka: brakujące w OSM wjazdy i pasy parkingowe (fałszywe rzędy przed bramami), kawiarnie zajmujące krawężnik, nowsze ulice z donicami zamiast słupków, uwięzienie pieszych i AI (rząd z łańcuchem zamyka jezdnię poza przejściami); budżet rysowania (instancje). T-303
- Status: naprawione (15.11, #573 scalony); wcześniej: naprawione (#573); wcześniej: w PR #573 (przegląd kuratora runda 2: ZGODNE; resztki G-831, G-832, G-833); wcześniej: runda 2 (PR #573): P1 podwójne rzędy, P2 parkowanie prostopadłe, P3 przystanki, P4 Wyszyńskiego, P5 narożniki; wcześniej: w PR #573 (przegląd kuratora); wcześniej: zgłoszone (kurator 15.11, decyzja użytkownika 15.11; do przeglądu kuratora z próbką 5 ulic na zdjęciach)
- Pakiet właściciela: tools/osm-import (props-gen, props-rows; nowa reguła jak lit dla latarni G-798)
- Test przyjęcia: test reguły na Pl. Łokietka (rząd x≈439 od −45 do −113 z przerwą na przejście), Pl. Wolności (rząd zgodny z węzłami OSM ±1 m) i ulicy z wąskim chodnikiem (bez łańcucha); kontrole skanu: kerb-bollard-gap (odcinek krawężnika tertiary/residential w obszarze dłuższy niż 6 m bez słupka i bez powodu przerwy) i bollard-blocks-mouth (słupek albo łańcuch w paśmie przejścia, wjazdu lub drzwi pojazdów przystanku), baza po wdrożeniu 0; budżety e2e bez wzrostu draw calls
- Przegląd kuratora 15.11 (gałąź ccr-ec2c4269-ilh8k8-g820, 15fc2a4): NIEZGODNE, poprawki w tym PR. P1 podwójne rzędy: 212 słupków reguły stoi 1–2,5 m od słupka OSM/G-818 obok jego rzędu (3 Maja 82, Królewska 43, Pl. Wolności 33, Narutowicza 15; zrzuty krolewska i plac-wolnosci pokazują dwa rzędy), kontrola: słupek reguły z istniejącym słupkiem w 1–2,5 m, baza 0. P2 parkowanie prostopadłe/skośne i na chodniku spoza OSM: rzędy z łańcuchem przez stanowiska na Karmelickiej (obie strony), Peowiaków (pn. strona) i Cichej (skośne zatoki) na ortofoto 2025-04; równoległy pas parkowania przy krawężniku rzędu nie wyklucza (Kapucyńska, Lubartowska). P3 przystanek: 11 m symetrycznie za mało za słupkiem dla trolejbusu 18 m (Lubartowska (454; 16): autobus 10–20 m od słupka wzdłuż rzędu); proponowane 20 m pod prąd i 5 m z prądem. P4 Wyszyńskiego: 9 z 14 słupków z łańcuchem, GSV 2025 (zdjęcie 7287a04c) pokazuje całą zachodnią stronę bez łańcucha z płotem za rzędem. P5 brak zawinięcia rzędu po łuku narożnika placu (Pl. Wolności, zdjęcie 2f717e7d), punkt (2) definicji. Zgodne: Królewska przy Ratuszu, 3 Maja, Radziwiłłowska pn. (cienie słupków na ortofoto), Krakowskie (-200..-104) bez rzędów przy parkowaniu prostopadłym i żywopłotach; Ogród Saski leży poza mapą (x < -200).
- Przegląd kuratora rundy 2 (15.11, d8638c2): ZGODNE. P1 kerb-bollard-double-row 173→2 (plan przy Bramie Krakowskiej), P3, P4 (Wyszyńskiego zach. bez łańcucha) i P5 przyjęte; P2 łapie Cichą, Karmelicką wsch. i Peowiaków. Reszta jako S4 bez blokowania: G-831 Karmelicka zach. (ok. 50 m rzędu przez stanowiska), G-832 fałszywe wyłączenia z cieni (3 Maja 24 m, Staszica 15 m, Narutowicza 18 m potwierdzone na nalocie 2024-06; Radziwiłłowska 43 m niepewne, auta skośnie na przedpolu), G-833 łańcuch nie zawija łuku placu.

### G-813 Pasy parkowania Świętoduskiej w1514058888/89/90 bez aut
- Ważność: S4 · Zasięg: Świętoduska, 3 pasy (0 aut z 6,4 / 3,2 / 1,6 oczekiwanych), ten sam stan na main
- Opis: Odsłonięte przez kontrolę bay-strip-sparse przy G-804 (nowa latarnia przy krawężniku). Prawdopodobnie ten sam spadek co w1514058885 (G-133).
- Status: naprawione (15.11, #574 scalony); wcześniej: odrzucone, duplikat G-190 (przegląd S4 15.11: sonda surfaceY pod autem wzdłuż ulicy daje spadek 0,25–0,35 m > LEVEL_DROP 0,15 m na wszystkich trzech pasach, ta sama przyczyna co w1514058885; w skanie przeniesione do bay-strip-empty-known, gałąź ccr-ec2c4269-ilh8k8-s4-batch-1, 6bab190); wcześniej: zgłoszone
- Pakiet właściciela: packages/sim

### G-817 Latarnia z linii przesunięta z jezdni lub ściany traci 7 m odstępu scalania
- Ważność: S4 · Zasięg: linie latarni planu przy offRoad/offWall; widoczność w mieście niesprawdzona
- Opis: fromLine w props-gen działa po tożsamości obiektu, więc latarnia przesunięta przez offRoad/offWall dostaje odstęp 0,3 m zamiast 7 m.
- Status: naprawione (15.11, #574 scalony); wcześniej: naprawione (#574); wcześniej: w PR #574; wcześniej: w poprawce (przegląd S4 15.11, gałąź ccr-ec2c4269-ilh8k8-s4-batch-1, 6a4e9af: odstęp scalania pytany o element tak, jak go postawiono; tablica bez zmian, dziś w mieście brak przypadku); wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (props-gen)

### G-806 Drzewa przy ścianach rysowane niżej niż NMPT: korona nie może urosnąć przy budynku (18 miejsc tree-height-vs-nmpt)
- Ważność: S4 · Zasięg: 18 drzew 0,5–5,3 m od ściany, rysowane z ziarna 7–12 m, NMPT 12–26 m
- Opis: Gałąź ccr-ec2c4269-ilh8k8-tree-heights (wysokości drzew z NMPT EVRF2007): drzewa przy ścianach mają pomiar, ale korona przy budynku nie może urosnąć ponad rozmiar z ziarna; 18 kluczy tree-height-vs-nmpt przyjętych świadomie jako dotąd niewidoczne (brak pomiaru przed zmianą). Ortofoto (kwiecień) nie potwierdza korony przy 4 z nich — część może być dachem z przesuniętym obrysem. Poprawka: węższa korona przy ścianie w rendererze (wariant drzewa) albo odrzut odczytów z dachów.
- Status: naprawione (15.11, #576 scalony); wcześniej: naprawione (#576, 9c36d5e); wcześniej: w PR #576; wcześniej: zgłoszone (14.11, raport agenta wysokości drzew)
- Pakiet właściciela: packages/engine (drzewa), tools/osm-import (measureTree)
- Test przyjęcia: tree-height-vs-nmpt wraca do ≤ 6 bez nowych kluczy tree-unmeasured
- Kurator 14.11: 15 z 18 kluczy to realne drzewa przy ścianach (NMPT przy pniu ≥ 9 m), zgoda na osobne zadanie; 3 klucze (−123,24) n2416068304, (176,139) n2410102295 i (160,155) n2410102343 to błędy pomiaru (sąsiad lub dach), schodzą z poprawką bufora dachu przed scaleniem.

### G-814 Drzewo przy ścianie rysowane w rozmiarze z ziarna zamiast największej korony, która się mieści
- Ważność: S4 · Zasięg: 35 drzew OSM (tree-unmeasured) i 79 wierzchołków reguły koron (G-797)
- Opis: treeVariant (#558) wraca do plainTreeVariant, gdy korona z pomiaru nie mieści się przy ścianach; reguła koron pomija przez to duże drzewa przy budynkach, np. (700, 570).
- Status: naprawione (15.11, #576 scalony); wcześniej: naprawione (#576, 9c36d5e); wcześniej: w PR #576; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (tree-heights)
- Runda 2 G-797: 41 wierzchołków prawdziwych drzew przy ścianach nadal pomijanych (z listy kuratora zostały 2 z 16).
- Kurator r2 (2b26e13): z 22 prawdziwych drzew przy ścianach z rundy 1 zostaje 8 (c92, c345, c350, c357, c585, c623, c626, c639), 2 zastąpione drzewem w 3 m (c641, c1159); bez drzewa: (351,5; −64,5), (409,5; 145,5), (406,5; 148,5), (740,5; −190,5), (530,5; 128,5), (530,5; 110,5), (530,5; 515,5), (577,5; 418,5), (832,5; 488,5), (2555,5; 84,5), (2349,5; 465,5), (2317,5; 444,5) — kandydaci na test przyjęcia.

### G-815 Drzewa reguły koron na okapach, dachach podwórek, budowach, krytym targu i krawędziach pomostów (T-300)
- Ważność: S3 · Zasięg: ok. 28 drzew na okapach/dachach (z 57 wskazanych przez sondę), 20 w landuse=construction (12 na stanie surowym Zielona 5a), 3 w Targu „Bazar” w67502759, 3 przy pomostach; wszystkie dzielnice
- Opis: Reguła crown-trees.ts (G-797) stawia drzewo na wierzchołku korony liczonym tylko po komórkach dopuszczonych, więc piksel okapu przy wyższym dachu (NMPT = maks. z 4 komórek 0,5 m; obrys OSM 1–3 m mniejszy niż dach; przybudówki spoza OSM) staje się wierzchołkiem, a ortofoto daje canopy na miedzi, mchu, pnączach i cieniu podwórek. Przykłady: c152 (117,5; 72,5) 9,4 m na miedzianym dachu, c81 (375,5; −262,5), c86 (385,5; −139,5) przybudówka z pnączem, c273 (497,5; 13,5), c595 (608,5; 569,5). Budowa Zielona 5a (w770678456, w1382552286): drzewa 6–16 m na płaskowyżu stanu surowego. Targ „Bazar”: c592, c593, c594 po 4,0 m w alejkach między dachami straganów. Pomosty: c441, c452 (kładka ok. x 778, z 202), c937 (most nad Bystrzycą x 2451, z 421) — CHM = pomost. Nakładki: scratchpad/topo-g797/eave0.png, eave1.png, budowy.png, targ.png, decks.png, zoom2.png; raport scratchpad/topo-g797-raport.md
- Status: naprawione (15.11, #567 scalony); wcześniej: w PR #567; wcześniej: w ponownym przeglądzie (gałąź ccr-ec2c4269-ilh8k8-g797, 2b26e13): K1 28 → 1, K3 5 → 0, lista kuratora: 12 znika, 6 zostaje; wcześniej: nowe (przegląd kuratora G-797, 15.11); do poprawy w gałęzi G-797 przed scaleniem albo osobno
- Pakiet właściciela: tools/osm-import (crown-trees.ts, crown-ground.ts)
- Test przyjęcia: drzewa reguły: żaden pień w obrysie OSM building (bez ruins), landuse=construction, amenity=marketplace (kontrola K1, baza 27 → 0); żaden do 2 m od pomostu (K3, baza 5 → 0); wierzchołek nie łączy się plateau CHM (bez spadku o 1 m) z obrysem budynku w 3,5 m albo ma lokalne maksimum surowego CHM — lista z raportu: c13, c51, c81, c86, c152, c159, c165, c198, c221, c244, c273, c595 znikają, a c345, c350, c357, c585, c623, c639 zostają
- Przegląd kuratora r2 15.11 (2b26e13): ZGODNE z uwagami. Test przyjęcia spełniony: c13, c51, c81, c86, c152, c159, c165, c198, c221, c244, c273, c595 znikają; c345, c350, c357, c585, c623, c639 zostają. Z 29 dachów/okapów rundy 1 zostają 3: c134 (−173,5; −14,5) to jednak małe drzewo w podwórzu (ortofoto 2024-06), c575 wątpliwe, c588 dach garaży; resztki w G-827. Targ, Zielona 5a, pomosty, doki: 0 drzew. Raport scratchpad/topo-g797r2-raport.md.

### G-797 Drzewa tylko z węzłów OSM: 496 kwadratów korony z ortofoto bez drzewa w grze (ADR-0077 krok 5)
- Ważność: S3 · Zasięg: całe miasto; najgorzej nabrzeże (9% korony w zasięgu drzew) i podzamcze (11%); obejmuje G-207
- Opis: Krok 5 ADR-0077 niewdrożony: drzewa wyłącznie z natural=tree i tree_row przez plan; modele drzew GUGiK LoD1 2023 ani NMPT nie są używane. Pomiar 14.11 (audyt ADR-0077): klasy canopy/canopyHard data/orto, promień 6 m. T-292
- Status: naprawione (15.11, #567 scalony); wcześniej: w PR #567 (przegląd kuratora runda 2: ZGODNE z uwagami); wcześniej: w przeglądzie kuratora (gałąź ccr-ec2c4269-ilh8k8-g797, dffa980): canopy-without-tree 481 → 112, drzewa 640 → 1812; wcześniej: zgłoszone (14.11, audyt ADR-0077)
- Pakiet właściciela: tools/osm-import (props), tools/gugik
- Test przyjęcia: kontrola canopy-without-tree (kwadrat 10 m, ≥ 40 m² korony, ≥ 80% dalej niż 6 m od drzewa gry), baza 496, spada; 0 drzew na drogach, schodach i w budynkach
- Przegląd kuratora 15.11 (dffa980): NIEZGODNE z poprawkami. Próbka 32 drzew: 26 zgodnych, 1 na dachu, 3 na okapach, 2 wątpliwe. Skarpa N Zamku 2 → 44 drzew (korony rysowane 36% wobec CHM 46%), skarpa S 0 → 49 (29% wobec 36%), Plac Litewski 100 → 131 (29% wobec 26%), nabrzeże zgodne. Zabytki niezasłonięte (Brama Krakowska, Trybunał, Brama Grodzka, Kaplica, Donżon: 0 nowych w 10 m). Ruiny Rybna 12 zarośnięte, zgodne. Poprawki: P1 okapy i dachy podwórek, P2 budowy (landuse/building=construction), P3 kryty targ (amenity=marketplace), P4 odstęp 2 m od pomostów — wszystkie w G-815 / T-300; P5 wykluczyć CLEARED_BUILDINGS (112 drzew w dokach T-002 usuwa dopiero clearOfGame, a liczą się w 1812 i w skanie). Raport scratchpad/topo-g797-raport.md, nakładki scratchpad/topo-g797/.

### G-117 Dach całego obrysu przykrywa wyższą część z OSM (ryzalit Ratusza)
- Status: naprawione (15.11, #571 scalony); wcześniej: zgłoszone (audyt gmachów publicznych, kurator 31.10)
- Ważność: S3 (proponowana; Ratusz z Placu Łokietka) · Zasięg: 1 w mieście (Ratusz); części kościoła Dominikanów przykryte ścianami, ale ich dachy wychodzą ponad połać · Koszt: średni
- Gdzie: ryzalit w619138853 (414.8, −79.4) na Ratuszu w66264120; T-065
- Dowód: dach czterospadowy z `addHipRoof` nad całym obrysem od y 17,1 do 24,0; nad środkiem ryzalitu 22,6, a szczyt ryzalitu 20,3 (bez dachu). Widać tylko pas 1,6 m przy okapie
- Przyczyna: `stackParts` stawia część z OSM na bryle (`soffit` = ściany obrysu), a renderer kryje dachem cały obrys, także pod częściami wyższymi od niego
- Pakiet właściciela: packages/engine (mapcity/roof-plan) albo przepis zabytku ADR-0062 etap 4
- Test przyjęcia: połać obrysu nie wchodzi nad obrys części, która jest wyższa od ścian obrysu i dochodzi do jego krawędzi (dach kończy się na ścianach ryzalitu); kontrola `part-buried-in-roof` 1 → 0

### G-818 Rzędy słupków z OSM (drogi barrier=bollard) zredukowane do jednego słupka albo pominięte
- Ważność: S3 (proponowana; Plac Łokietka przed Ratuszem, Królewska, Krakowskie) · Zasięg: 16 dróg OSM, 383 m: 14 daje po 1 słupku (plan 29.10), 2 (w1090997949, w1090997950, 63 m, Krakowskie z −246…−209) brak; szacunkowo ok. 200 słupków brakuje
- Opis: OSM ma rzędy słupków jako linie barrier=bollard bez otagowanych węzłów (w1514057822 Pl. Łokietka 439,−89…−45 43,6 m; w1514057825 439,−113…−99; w1514057826/27/28 Królewska; w1514057829–33 i w1302893330 Królewska przy Katedrze 547…612,−203…−211, 66,7 m; w1514057837 Krakowskie 362…392,−21…−27; w1514057823 Lubartowska; w1024029950 Podzamcze). fetch.ts/furniture.ts bierze tylko węzły (FURNITURE_TAGS), plan ma każdą linię jako jeden punkt. Przed Ratuszem gra stawia 3 słupki z 1 łańcuchem (438,9…439,0; −91,9…−99,5) i 1 przy −65,9; ortofoto 2025-04 i zdjęcie GSV 2025 pokazują ciągły rząd z łańcuchami co 1,5–1,8 m od −45 do −113. T-301
- Status: naprawione (15.11, #570 scalony); wcześniej: w PR #570 (krótki przegląd kuratora); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g818); wcześniej: zgłoszone (kurator 15.11, audyt słupków)
- Pakiet właściciela: tools/osm-import (fetch, furniture, props-gen)
- Test przyjęcia: każda droga barrier=bollard w czterech dzielnicach daje słupki wzdłuż linii co ≤2,0 m (przerwy na przejścia jak w props-rows), łańcuchy według reguły G-032; kontrola skanu osm-bollard-line-missing: droga barrier=bollard z mniej niż długość/2,5 słupkami w 0,8 m od linii, baza 16

### G-819 Słupek z łańcuchem jako gruby granitowy graniastosłup zamiast smukłego czarnego słupka żeliwnego z kulą
- Ważność: S4 (proponowana; charakterystyczny mebel Lublina, zgłoszenie użytkownika 15.11) · Zasięg: wszystkie słupki miasta (373 na main, 275 z łańcuchem)
- Opis: furniture.ts BOLLARD = { side: 0.34, height: 1.05, chain: 0.018 }, prop-street.ts: kwadratowy trzon 0,34 m z granitu #8e8d88 z czapą-piramidą, łańcuch 4-boczną rurą r 0,018 na 0,74 m ze zwisem 1/20 przęsła. W Lublinie (GSV 2025 Pl. Łokietka i Pl. Wolności, Lublin360 2017): czarny słupek żeliwny, okrągły trzon ok. Ø 0,10 m (u stopy kołnierz ok. Ø 0,15 m, wys. 0,15 m), głowica kulista ok. Ø 0,12 m z małym zwieńczeniem, wysokość ok. 0,95 m, uchwyt łańcucha ok. 0,75 m, łańcuch ogniwowy (drut 8–10 mm, ogniwo ok. 50 × 80 mm, widoczny pas 4–5 cm), zwis ok. 0,15 m na przęśle 1,8 m (ok. 1/10–1/12). Kolizja r 0,17 zamiast ok. 0,08. T-302
- Status: naprawione (15.11, #569 scalony); wcześniej: w PR #569; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g819); wcześniej: zgłoszone (kurator 15.11, audyt słupków)
- Pakiet właściciela: packages/sim (content/lublin/furniture.ts: BOLLARD, kolizja) i packages/engine (mapcity/prop-street.ts)
- Test przyjęcia: BOLLARD: trzon okrągły Ø 0,10–0,12, wysokość 0,90–1,00, głowica kulista, czarne żeliwo; łańcuch o widocznej szerokości 0,04–0,05 m (ogniwa albo dwie skrzyżowane wstęgi), zwis 1/10 przęsła; kolizja z promienia trzonu; zrzut z modelami w dzień przy Pl. Łokietka obejrzany przez kuratora; warstwa 2077 (pasek światła) zostaje

### G-828 Kontrole skanu wolne pod obciążeniem CI (paving-overlap, kerb-fill-wide-estimated)
- Ważność: S3 · Zasięg: CI shard testów jednostkowych; main 76cd282 i PR #564
- Opis: Po #559 i #565 kawałków gruntu przybyło, a kontrole przeglądają liniowo listy całego miasta; paving-overlap G-301 naprawione w #566 (4,9 s → 0,1 s), kerb-fill-wide-estimated ok. 11 s lokalnie i ponad 20 s w CI. Poprawka: indeks przestrzenny, bez podnoszenia limitów.
- Status: naprawione (15.11, #566, #568 scalony); wcześniej: w PR #568 (paving-overlap naprawione w #566); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-scan-speed)
- Pakiet właściciela: tools/glitch-scan

### G-821 Przesunięcie stacji lit przy G-812 stawia 3 latarnie lamp-road na jezdni według ortofoto (Mełgiewska, Al. Solidarności, Lwowska)
- Ważność: S3 · Zasięg: gałąź ccr-ec2c4269-ilh8k8-lit-edge (406efb1): ziarno 5849 (2320,5; 307,1), 32338 (531,5; 398,9), nowa 55187 (1119,3; 445,2)
- Opis: Przegląd kuratora G-810/G-812 (ortofoto 2025-04, nakładka scratchpad/topo-lit-bad.png, topo-lit-sheet10.png). Zmiana padded przesuwa stacje reguły lit na długich drogach. 5849: przed na chodniku z kostki po południowej stronie Mełgiewskiej w931927880 (2308,6; 302,4), po w klinie między Mełgiewską a łącznicą Andersa w40051729 (po 3,9 m od obu osi), w rzeczywistości na asfalcie pasa włączania. 32338: przed na trawniku przy przejściu (523,3; 389,2), po 5,5 m od osi Al. Solidarności w215609082 (3 pasy), w rzeczywistości na pasach do skrętu poszerzonej jezdni. 55187 (nowa): 5,2 m od osi Lwowskiej w139586648 (3 pasy), na przejściu dla pieszych przy rondzie Ojca Piotra, ok. 1,3 m w głąb jezdni. Pozostałe 17 zmian (park, pastoral, 1807, 25057, 55863, 21231, 65452, 31521 zamiast 44642 i 65094 z jezdni Podzamcza) stoją na chodnikach, ścieżkach albo ich skraju.
- Status: naprawione (15.11, #564 scalony); wcześniej: w PR #564 (02d0180): stacje jak na main, zmienia się jedna latarnia; wcześniej: zgłoszone (przegląd kuratora 15.11); do poprawy w gałęzi lit-edge przed scaleniem albo osobno
- Pakiet właściciela: tools/osm-import (props-lit, props-gen)
- Test przyjęcia: żadna latarnia lamp-road z gałęzi nie stoi w klasie asfalt/jezdnia ortofoto 2025-04 dalej niż 0,5 m od krawędzi; ziarna 5849, 32338, 55187 wracają na chodnik albo trawnik za krawężnikiem
- Rejestr topografii: T-304.

### G-812 Przebieg uzupełniający lit wydłuża ciemny odcinek poza brzeg mapy i uznaje sąsiedni chodnik za oświetlony
- Ważność: S4 · Zasięg: w185762620 / w232464409, 10 m przy (455..470; 150..160)
- Opis: Znalezione przy G-804: linia przebiegu uzupełniającego reguły lit sięga poza brzeg mapy; chodnik obok liczy się jako oświetlony, choć latarnia tam nie staje (lit-street-dark +2 na gałęzi g804).
- Status: naprawione (15.11, #564 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-lit-edge, 406efb1): padded tylko po punktach na mapie; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (props-lit)

### G-810 Reguła latarni lit stawia latarnię na brzegu mapy z y 0, gdy krawędź Mełgiewskiej przesunie się o 2,5 cm
- Ważność: S3 · Zasięg: Mełgiewska w225998472, wschodni brzeg mapy (2700; 93,5)
- Opis: Znalezione w PR 10 runda 2 (ADR-0080): przesunięcie krawędzi jezdni o 2,5 cm sprawia, że reguła lit (#557, props-lit / props-lit-spot) stawia latarnię poza terenem z y = 0; props.test pada. Mełgiewska trzymana na HELD jako obejście. Reguła powinna odrzucać punkt poza mapą albo bez wysokości terenu.
- Status: naprawione (15.11, #564 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-lit-edge, 0c0c5fd): chunk sprawdzany po zaokrągleniu punktu; wcześniej: zgłoszone
- Pakiet właściciela: tools/osm-import (props-lit)

### G-802 Staszica: chodniki OSM pod zmierzonym asfaltem po szerokościach z ortofoto (gałąź ADR-0080 PR 10)
- Ważność: S2 · Zasięg: Staszica i ulice, gdzie chodnik OSM leży bliżej osi niż krawężnik na ortofoto; sidewalk-under-carriageway 29 -> 34
- Opis: Gałąź ccr-ec2c4269-ilh8k8-adr80-pr10: zmierzona jezdnia 8,3 m przykrywa oba chodniki (w1261814240 bliżej osi niż krawężnik). Wg odpowiedzi użytkownika 13.11 pierwszeństwo ma ortofoto, więc chodnik powinien przesunąć się na krawężnik, co jest zakresem ADR-0080 PR 7; do tego czasu takie ulice zostają w HELD.
- Status: naprawione (15.11, #565 scalony); wcześniej: zgłoszone (14.11, raport agenta PR 10)
- Pakiet właściciela: tools/osm-import (street-section, orto widths)
- Test przyjęcia: sidewalk-under-carriageway nie rośnie wobec main po zastosowaniu tabeli szerokości

### G-804 Latarnie reguły lit: strona z kierunku rysowania OSM, Narutowicza tylko z jednej strony
- Ważność: S4 · Zasięg: ulice tertiary/residential reguły SIDE, m.in. Narutowicza, Peowiaków
- Opis: props-lit SIDE stawia lampy po lewej względem kierunku drogi w OSM; Narutowicza ma w rzeczywistości słupy przy obu krawężnikach co ok. 34 m (ortofoto 2025-04). Propozycja: strona z przejętej linii planu, sides 2 dla ulic z chodnikami separate po obu stronach i jezdnią ponad ok. 10 m. T-297
- Status: naprawione (15.11, #563 scalony); wcześniej: w PR #563 (przegląd kuratora: ZGODNE); wcześniej: w przeglądzie kuratora (gałąź ccr-ec2c4269-ilh8k8-g804, 642425d); wcześniej: zgłoszone (14.11, przegląd kuratora G-798)
- Pakiet właściciela: tools/osm-import (props-lit)

### G-808 Podgląd menu pobiera seki.vrm drugi raz (własna ModelLibrary) już na ekranie tytułowym, równolegle z miastem
- Ważność: S3 · Zasięg: start gry, słabe łącze
- Opis: PreviewStage ma własną ModelLibrary i pobiera 7 MB seki.vrm drugi raz równolegle z plikami miasta; dubluje transfer i zwiększa szansę na limit bezczynności (G-807).
- Status: naprawione (14.11, #562 scalony); wcześniej: w PR #562; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g808); wcześniej: nowe
- Pakiet właściciela: packages/engine/src/renderer

### G-809 Limit bezczynności pobierania modelu liczy czas w kolejce przeglądarki
- Ważność: S3 · Zasięg: słabe łącze (8 Mbit/s)
- Opis: Zegar bezczynności w fetchModelBytes startuje przed wysłaniem żądania; czas w kolejce przeglądarki (6 połączeń na host) liczy się jako przestój, co daje fałszywe 'no data for 30 s' (G-807).
- Status: naprawione (14.11, #561 scalony); wcześniej: w PR #561; wcześniej: nowe
- Pakiet właściciela: packages/engine/src/renderer

### G-807 Seki w grze zostaje proceduralnym szkieletem zamiast modelu seki.vrm
- Ważność: S2 · Zasięg: postać gracza, cała gra (zgłoszenie użytkownika 14.11)
- Opis: Użytkownik widzi w grze (APK lub Render) proceduralną Seki z brył zamiast modelu VRM. Pliki models/manifest.json i models/seki.vrm są na Renderze (HTTP 206, typy JSON i x-world/x-vrml). Do ustalenia: widok (TPP, FPP, menu), urządzenie, od kiedy; podejrzane zmiany: #504 (ręce FPP z modelu), #539 (kompilacja za ekranem ładowania), #546, ADR-0076 4b (zwalnianie plików, limit na telefonie).
- Status: naprawione (14.11, #560 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-g807, 903fd0e): ponawianie pobrania modelu po błędzie; wcześniej: w diagnozie
- Pakiet właściciela: packages/engine/src/renderer (character-models, model-library), packages/app
- Przyczyna: jedno nieudane pobranie seki.vrm zostawiało Seki proceduralną do końca sesji (CharacterModels.dress tylko ostrzegał; PreviewStage ustawiał dressFailed na stałe). Bez zakłóceń sieci nie odtwarza się; odtwarza się przy 8 Mbit/s i przerwanych żądaniach. Do potwierdzenia u użytkownika: widok i łącze; w APK pliki są lokalne.

### G-803 Krawężnik poszerzonej jezdni 0,4 m za daleko od osi, ząbki (ADR-0078 etap 3)
- Ważność: S3 · Zasięg: ok. 1,9 km krawężnika z kerbFills, cała mapa
- Opis: Po podziale płaszczyzny kamień krawężnika leży za krawędzią asfaltu (reach..reach+0,3), krawężnik w u=+0,1 od chodnika OSM; ortofoto: mediana u=-0,25 (2025-04), -0,5 (oba naloty); na 3 Maja (-101; -20..-40) krawężnik z wcięciami. Zrzut scratchpad/adr78-etap3-kurator.png, T-294.
- Status: naprawione (14.11, #559 scalony); wcześniej: w naprawie na gałęzi adr78-etap3 (przed scaleniem)
- Pakiet właściciela: tools/osm-import (kerb-fill.ts)
- Test przyjęcia: kamień w [gap-0,3; gap+0,1] na próbkach full, krawędź asfaltu bez wcięć

### G-798 Latarnie z linii planu zamiast reguły lit: 4,4 km oświetlonych dróg bez latarni (ADR-0064 etap 3)
- Ważność: S3 · Zasięg: całe miasto, 4390 m próbek dróg lit=yes
- Opis: osm-import nie czyta tagu lit (1068 dróg lit=yes w wyciągach); latarnie stawiają linie lamps.* z docs/world/lublin-props.todo.json (29.10), więc nowe ulice i pas z < −200 zostają ciemne. T-293
- Status: naprawione (14.11, #557 scalony); wcześniej: w PR #557 (runda 2: P1 Dziedziniec, P2 Podwale poprawione); wcześniej: w gałęzi ccr-ec2c4269-ilh8k8-lit-lamps, przegląd kuratora w toku; wcześniej: zgłoszone (14.11, audyt ADR-0077)
- Pakiet właściciela: tools/osm-import (props-gen), tools/glitch-scan
- Test przyjęcia: kontrola lit-street-dark (próbki co 5 m dróg lit=yes dalej niż 30 m od lamp-*, kwadraty 10 m), baza 4390 m, spada; kontrole lamp-* nie rosną
- Przegląd kuratora 14.11 (946e866): NIEZGODNE, 2 poprawki przed scaleniem: (P1) Dziedziniec Zamkowy 5 lamp-park, w tym 2 na środku z w73811514 (868,2; 233,6), (915,4; 227,9); w rzeczywistości latarenki ścienne i oprawy w bruku; (P2) Podwale: 10 lamp-road planu zmienione na lamp-candelabra (lookOf: 3 punkty na linii Placu Zamkowego, styleClashes), w rzeczywistości pastorały. Kontrole: lamp-freestanding-in-courtyard (baza 5), lamp-square-style-leak (baza 11).

### G-800 Cień linki girlandy znika z daleka, zostają cienie samych lampek (po #542)
- Ważność: S3 · Zasięg: wszystkie girlandy i przewody nad ulicami, noc, High; widać dopiero z bliska
- Opis: Zgłoszenie użytkownika 14.11 (gra po #542): linka z kwadracikami rzuca cień tylko z bliska, z daleka widać same kwadraciki; to nie cień kontaktowy. Najpewniej cień księżyca: przy patrzeniu w dal kwadrat cienia wraca do 56 m (teksel 2,7 cm), a linka cieńsza niż teksel po nowym filtrze krawędzi (PCF 3 teksele, próg ok. 1 px przez fwidth) znika zamiast iść w kropki; agent G-795 wskazał to ryzyko w raporcie. Przed #542 cień linki był kropkowany.
- Status: naprawione (14.11, #555 scalony); wcześniej: w PR #555 (test CPU 0-3% → 100%; potwierdzenie w grze do zrobienia); wcześniej: zgłoszone (14.11, użytkownik)
- Pakiet właściciela: packages/engine/src/npr (moon-shadow, shadow-fit, toon-shader)
- Test przyjęcia: cienka bryła (przewód 1-2 cm) rzuca w mapie cienia ciągły ślad na ziemi także przy kwadracie 56 m (udział zacienionych pikseli wzdłuż śladu ≥ 80%)
- Ograniczenie: na Medium i Low (mapa cienia 1024) cień linki z daleka może nadal znikać. Potwierdzenie w grze na APK u użytkownika.

### G-801 Raport ortofoto liczy meble z wyciągu OSM jako postawione regułami
- Ważność: S4 · Zasięg: raporty komórek orto, całe miasto
- Opis: tools/orto/src/furniture.ts osmPlanPoints czyta sam plan docs/world/lublin-props.todo.json, a grupy osm.furniture.* z props-osm.ts nie mają inOsm. furnitureCounts (report.ts:55) zalicza 68 obiektów z pasa z < −200 do reguł generatora, nie do OSM.
- Status: naprawione (14.11, #552 scalony); wcześniej: w PR #552; wcześniej: zgłoszone (przegląd kuratora 14.11)
- Pakiet właściciela: tools/orto, tools/osm-import
- Test przyjęcia: furnitureCounts dla krakowskie-0-0 i krakowskie-1-0 liczy obiekty z grup osm.furniture.* jako z OSM: osmPlanPoints bierze loadPropsPlan(), a osmFurnitureItems ustawia inOsm: true

### G-796 Ziarnisty cień kontaktowy pod postacią przy kamerze z góry
- Ważność: S3 · Zasięg: High, cień kontaktowy; zrzut użytkownika z telefonu 14.11 (rozdzielczość renderu 70%, kamera z góry)
- Opis: pod postacią plama z widocznym ziarnem/szachownicą zamiast gładkiego cienia; podejrzenie: wzór Bayera 4x4 i rozmycie 4x4 w połowie rozdzielczości przestają się znosić przy skali renderu 0,7 albo postać (skórowana) jako zasłona daje szum; do naprawy po zmianie formatów G-buffera (gałąź gbuffer-lite)
- Status: naprawione (14.11, #549 scalony); wcześniej: w gałęzi ccr-ec2c4269-ilh8k8-g796 (po gbuffer-lite), zrzuty do akceptacji; wcześniej: w naprawie (14.11): druga runda agenta od G-buffera (gałąź gbuffer-lite albo g796); wcześniej: zgłoszone (14.11, użytkownik)
- Pakiet właściciela: packages/engine (npr/contact-shade*.ts)
- Test przyjęcia: zrzut z góry nad postacią przy skali 0,7 i 1,0 bez ziarna

### G-795 Cień twardy z poszarpanymi krawędziami (teksele mapy cieni)
- Ważność: S3 · Zasięg: cały świat, High i Medium; zrzut użytkownika z telefonu 14.11 (noc, kamera z góry, postać z bronią przy latarni)
- Opis: schodkowe, pikselowe krawędzie cienia postaci i budynków; przyczyna do ustalenia: rozmiar mapy, zasięg frustum cienia, brak filtrowania
- Status: naprawione (14.11, #542 scalony); wcześniej: w PR #542, zrzuty zaakceptowane przez użytkownika 14.11; scalenie po zielonym CI; wcześniej: w PR #542 (zrzuty do akceptacji); wcześniej: w naprawie (14.11, gałąź ccr-ec2c4269-ilh8k8-shadow-edges)
- Pakiet właściciela: packages/engine (npr/moon-shadow.ts)
- Test przyjęcia: zrzut nocny z góry bez schodków na krawędzi cienia; migawka NPR obejrzana

### G-782 roundJoints: suma NonZero pierścieni zgodnych z ruchem wskazówek zegara w fazie okrągłych końców
- Ważność: S4 · Zasięg: 242 z 2141 pasów ma pierścień zgodny z ruchem wskazówek zegara
- Opis: covered w pierwszej fazie roundJoints sumuje pierścienie bez obracania; obszar zgodny z ruchem wskazówek zegara znosi pasy na nim, bit końca może trafić w fałszywą dziurę
- Status: naprawione (14.11, PR #540 scalony 14.11 scalony); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g782 (0ab44d4, scalony main), czeka na przegląd kuratora; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g782 (482856c); test ground-over-steps pada na 3 przesuniętych kluczach; decyzja nocna: nie przyjmować accept, poczekać na #535 (G-781, ground-over-steps -> 0), scalić main i sprawdzić ponownie; potem przegląd kuratora (klin trawnika 768,211); wcześniej: zgłoszone (14.11, naprawiacz G-777)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: pierścienie obrócone przed sumą; ground-strip-overlap i ground-over-steps nie rosną
- Skutek potwierdzony: 51 obrysów, ok. 98 m² bitów końców drugą warstwą na obszarach; nakładki ścieżki i bruku na schodach 8,27 -> 1,20 m²; ground-over-steps 234 -> 231 (5 usuniętych, 3 klucze przesunięte: krakowskie-0-1 -4,127, podzamcze-1-0 768,211, stare-miasto-1-0 694,-176); złoty map-ground-golden 170580 -> 169847, ba4027c1; zrzuty /dev/shm/g782-shots
- Runda 2 po G-781: map-ground-golden 173375 - 676 = 172699 (7610321b); scan:diff wobec main bez zmian (7212), ground-over-steps 0; zrzuty /dev/shm/g782-r2-shots i /dev/shm/g782-shots; ok. 98 m² czap końców znika z placów i trawników
- Kurator topografii: ZGODNE Z UWAGAMI. orto:diff vs merge-base 5,8 m², bilans klas zamknięty, bez gołego terenu, teren i pomosty 0. Oznakowania Al. Tysiąclecia 741–745 kończą się na węźle sygnalizacji, przed zebrą 730,7. Przed PR scalić main (G-775).

### G-775 Beżowa kostka i patyna pomnika jako zieleń w komórkach SM z dwoma nalotami
- Ważność: S4 · Zasięg: stare-miasto-0-1 (476..478; 75..81), stare-miasto-0-0 (607..610; -207..-212); klucze 470,70
- Opis: Po G-771 SM-0-0/0-1 mają 2 naloty; beżowa kostka (exg 0,035 w 2025-04) i nalot letni w cieniu albo z przechyłem dają green/canopy; patyna pomnika daje green; bare-cover kładzie trawę na chodniku. Proponowana kontrola: grass-on-light-paving
- Status: naprawione (14.11, PR #534 scalony 14.11 scalony); wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (14.11); do PR; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g775 (89751b9, merge c1ad6ed), czeka na przegląd kuratora; wcześniej: zgłoszone (13.11, kurator, przegląd G-771)
- Pakiet właściciela: tools/orto (classify.ts)
- Test przyjęcia: narożnik Lubartowska/Noworybna i chodnik Królewskiej przy (608,-210) kostką; klucze 470,70 znikają
- 14.11 G-771 runda 2 (scalenie z regułą koron #519): klucze 470,70 zniknęły; do sprawdzenia, czy zostaje tylko kępa trawy przy pomniku na Królewskiej (607..610; -207..-212)
- 14.11 naprawiacz: reguły patyny i beżowej kostki w cieniu przy jednym nalocie letnim (CLASSIFIER_VERSION 5); raster tylko SM-0-0/0-1, 330 m²; orto:diff 25 m² (trawa -23,6, square +11,1); Królewska trawa 3,6 m² -> square; grass-on-light-paving 61,5 -> 38,25 m² (test z kafli, skipIf bez cache); skan bez zmian kluczy, złote bez zmian; zrzuty /dev/shm/g775-shots/grid.png

### G-772 Mediany barw z ortofoto liczone z pustego kafla 2024-06/stare-miasto-0-1
- Ważność: S4 · Zasięg: albedo-medians.json (ALBEDO_FLIGHTS 2025-04, 2024-06), stare-miasto-0-1
- Opis: albedo-report.ts nie pomija pustych nalotów (isBlank z G-771), biały kafel wchodzi do median barw; przeliczenie zmienia wygląd
- Status: naprawione (14.11, PR #531 scalony 14.11 (c2a2765) scalony); wcześniej: w PR (14.11, gałąź ccr-ec2c4269-ilh8k8-g772, 9754068); wcześniej: zgłoszone (13.11, naprawiacz G-771)
- Pakiet właściciela: tools/orto
- Test przyjęcia: albedo-report pomija nalot z isBlank; mediany bez kafla 2024-06/SM-0-1
- albedo-medians przeliczone; 2024-06 cobble do trawy 1,586→1,502; 2025-04 bez zmian od poprawki; renderer nie czyta pliku, wygląd bez zmian; plik nie jest pilnowany wobec pokryć (był nieaktualny już na main)

### G-781 Footway i łaty G-760 na obrysie schodów (193 klucze ground-over-steps na main)
- Ważność: S4 · Zasięg: 193 miejsca, m.in. 950;229, Podzamcze 803-829;237-247, Krakowskie 411-421;-86..-90
- Opis: kawałki gruntu z liftem wyższym niż schody (footway 0,09 nad 0,05) zachodzą na obrys steps ponad 0,01 m² i przebijają najniższy stopień
- Status: naprawione (14.11, PR #535 scalony 14.11 (b37f157) scalony); wcześniej: w PR (14.11, bff7cdd, po przeglądzie kuratora i rundzie 2); wcześniej: w naprawie, runda 2 (14.11): przywrócić drzwi wejścia n4934217573; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g781 (768efbb), czeka na przegląd kuratora; wcześniej: zgłoszone (14.11, naprawiacz G-777)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: ground-over-steps spada; zrzut 1009,6;447,5 bez kostki na stopniach
- chunkGround wycina obrys schodów z gruntu wyższego od nich (steps-cut.ts), narożniki cięcia z dokładnością do mm; ground-over-steps 234 -> 0 (193 klucze -> 0), żaden rodzaj nie rośnie; map-ground-golden 170580 -> 173539 wierzchołków; ubyły drzwi (0,44;-74,64) krakowskie-0-0, ich próg wypadał na stopniach
- Przegląd kuratora 14.11 (768efbb): ZGODNE Z UWAGAMI; brak szczelin poza krawędziami cięcia; grass +0,8 m² w orto:diff to artefakt kolejności mapy (pod stopniami); ubyte drzwi to wejście OSM n4934217573 (Poczta Główna, KP 50), odrzucone regułą ground (front ościeżnicy na pasie schodów 3 m, Site: rail). Decyzja nocna: regresja tej gałęzi, naprawa w rundzie 2 przed PR; kontrola entrance-no-door (baza main 9).
- runda 2: drzwi Poczty Głównej (n4934217573) wróciły: ościeżnica może wychodzić na górny stopień biegu na wysokości progu (props-doors.ts); nowa kontrola entrance-no-door, baza 9 z main, gałąź 10 -> 9; props.generated.ts jak na main; bff7cdd

### G-769 Ciemny trójkąt ok. 0,2 m w kostce na Krakowskim przy (297; -226) po G-764
- Ważność: S4 · Zasięg: krakowskie, (297; -226); zrzut /dev/shm/g764-reshoot/pair/krakowskie-297-215.png na 6b0ebb7
- Opis: drobna dziura w fills między nowym kawałkiem kostki z canopyHard a sąsiednim kawałkiem; widać ciemne podłoże; zauważone przez kuratora w przeglądzie G-764, potwierdzone ponownym zrzutem
- Status: naprawione (14.11, PR #532 scalony 14.11 (aa3d6fd) scalony); wcześniej: w PR #532 (14.11); wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (14.11); PR po scaleniu #528 i przegenerowaniu; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g769b (f80370a), czeka na przegląd kuratora; wcześniej: zgłoszone (13.11, kurator, przegląd G-764)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: brak dziury w fills przy (297; -226) (sonda 0,1 m), kontrola lawn-leafoff-patch lub fills-gap
- 14.11: #519 (G-764) w main, można naprawiać
- 14.11: tileRings obrysowuje kafel o komórkę dalej i tnie na krawędzi; nowa kontrola fill-gap 130 -> 16; map-ground-golden 171963 -> 171799 (146ff8d4); przyjęte (decyzja nocna: rekomendowane przyjęcie, artefakty pomiaru) +1 ground-strip-gap nabrzeze-1-0 2521,96 (podzbiór gołego pola z main) i +1 kerb-gap-bare nabrzeze-0-0 2442.6,92.9 (próbka na wspólnej krawędzi, 0,4 mm)
- 14.11 przegląd kuratora (f80370a vs ebed0d2): ZGODNE Z UWAGAMI; orto:diff 6,3 m² (trawa +4,8 na green/canopy, kostka +1,3 na paving), teren 0, pomosty 0; odsłonięte 0,44 m² (paski ≤ 3 cm), nakładki fills bez zmian; klucze 2442,6;92,9 i 2521,1;95,9 potwierdzone jako artefakty; po scaleniu z main powtórzyć osm:build, scan:diff, orto:diff

### G-786 Goły teren zamiast trawnika pod pochyloną patyną dachu przy (475; -195)
- Ważność: S4 · Zasięg: stare-miasto-0-0 (470..480; -200..-190), ok. 14 m²
- Opis: Po G-775 próbki z patyną dachu na 2025-04 i cieniem na 2024-06 mają klasę asphalt; bare-cover zostawia asfalt goły, więc pas przy budynku jest gołym terenem (wcześniej błędny trawnik)
- Status: naprawione (14.11, duplikat G-788 (14.11, przegląd kuratora G-775) scalony); wcześniej: zgłoszone (14.11, naprawiacz G-775)
- Pakiet właściciela: tools/orto / tools/osm-import (bare-cover)
- Test przyjęcia: pas przy (475; -195) kostką, bez gołego terenu

### G-759 walk-blocked nie widzi płyt chodnika i podestu Arkad
- Ważność: S4 · Zasięg: klucze `stare-miasto-0-1 460,100/110/120`, `krakowskie-2-1 450,*`; ok. 500 stromych par po G-748
- Opis: kontrola z #497 bierze tylko teren, więc obniżenie gruntu pod płytami `arkady.ts` liczy jako uskoki i strome pary
- Status: naprawione (14.11, PR #529 scalony 14.11 (f312866) scalony); wcześniej: w PR (14.11), po G-778; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g759, 038d716): walk-blocked bierze wierzch płyt i brył scen (floorOver), bez budynków mapy i ich pokoi; pary na płytach Arkad 1117 -> 0, pary z dachów budynków 34426 -> 0; klucze skanu 1 -> 1; walk-review B zielony na scaleniu z G-778 (#526); do PR po #526; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g759, 6c4fc01): walk-blocked bierze wierzch płyt i brył scen (floorOver); pary na płytach Arkad 1117 -> 0 (G-758: 262 -> 0); klucze skanu 1 -> 1; czeka na poprawkę uskoków płyt Arkad (walk-review B); wcześniej: zgłoszone (13.11, naprawiacz G-748)
- Pakiet właściciela: tools/glitch-scan (walk-blocked)
- Test przyjęcia: `walk-blocked` bez kluczy pod płytami Arkad
- walk-review B pada z poprawką: łapie prawdziwe uskoki płyt Arkad (G-778); osie along zostają na groundY, bo z floorOver wychodzą bryły Alchemii na chodnikach (krakowskie-2-0 416,-38 i inne). Decyzja nocna (wariant rekomendowany): najpierw naprawa uskoków, potem G-759, bez ruszania testu B.
- 14.11 (naprawiacz G-778): floorOver traktuje budynek mapy jako podłogę: budynek stare-miasto-0-1 (468; 124,2, y -9,1..-2,3) daje w kwadracie 460,120 pary ledge 5,7-6,6 m przy ground -2,30; test B tego kwadratu nie sprawdza. Do poprawy w gałęzi g759 przed PR.
- runda 2 (679ef68): dachy budynków mapy i ściany pokoi nie są podłogą (budynek 468;124,2 w 460,120); test B wymaga #526 przed scaleniem

### G-768 Ustępowanie nadwozi G-744 kruche w zakręcie Kołłątaja przy Zesłańców Sybiru
- Ważność: S3 · Zasięg: -108,-150; ziarna 10/13/15/38 przy pasach przesuniętych o 5–10 cm
- Opis: bodiesMeet daje odległość spotkania na przemian z próbek co 1 m i z próbki za zakrętem, goesFirst zmienia decyzję, auto 9,9 m/s nie hamuje, oba są już za późno
- Status: naprawione (14.11, PR #530 scalony 14.11 (562804b) scalony); wcześniej: w PR (14.11): 82ace33, test abcd513 (12 s); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g768 (82ace33), runda 2: skrócenie testu (100 s z własnym limitem); wcześniej: zgłoszone (13.11, budowniczy ADR-0080 PR 3)
- Pakiet właściciela: packages/sim/src/systems
- Test przyjęcia: przemiatanie ziaren 1–40 w zakręcie bez kolizji przy pasach ±0,1 m
- przyczyna: próbki nadwozia co 1 m liczone od pozycji pojazdu gubiły wąskie miejsce za zakrętem co drugą klatkę; kolizje 1-40 ziaren przy pasach -0,2/-0,15/-0,1/-0,05 m: 4/1/4/1 -> 0; hash determinizmu bez zmian

### G-777 Szczeliny 10-30 cm między wstęgami różnych nawierzchni w złączach (gapFills łata tylko tę samą nawierzchnię)
- Ważność: S4 · Zasięg: ok. 10 złączy, ok. 0,8 m²: 837,0;205,3 (chodnik/jezdnia), 949,1;230,7, 247,7;-201,0, 1014,2;450,8, 743,7;13,7 (chodnik/footway), 97,9;98,4 (jezdnia/trawa)
- Opis: gapFills (line-buffer.ts) łata pęknięcia tylko między pasami tej samej nawierzchni, a kliny tylko szersze niż pęknięcie; wąska goła szczelina między chodnikiem a jezdnią lub footway w tarczy złącza zostaje; widać ciemny teren
- Status: naprawione (14.11, PR #528 scalony 14.11 (6c4c5bf) scalony); wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (14.11, runda 2), w PR; wcześniej: naprawione na gałęzi (14.11, runda 2: ccr-ec2c4269-ilh8k8-g777, 1a83319; szczeliny poza schodami, kontrola ground-over-steps; komórki w tarczach 130 -> 58); do scalenia z main po #519 i ponownego przeglądu; wcześniej: w naprawie, runda 2 (14.11): przegląd kuratora NIEZGODNE, slitFills ma odjąć stopnie; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g777 (928f25a): komórki w tarczach 130 -> 55, w mieście między wstęgami 870 -> 528; czeka na przegląd kuratora; reszta 97,9;98,4 w osobnym wpisie; wcześniej: zgłoszone (13.11, naprawiacz G-765)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: brak gołych komórek 0,1 m między wstęgami w tarczy złącza w tych miejscach; ground-strip-gap nie rośnie
- Przegląd kuratora 14.11 (928f25a): NIEZGODNE. slitFills nie odejmuje stopni (above): 25 łat nad obrysem steps, 2,03 m² (949,0;230,4 wyszczerbia dolny stopień, 1009,6;445,4 kostka na trzech stopniach, 886,3;222,2 0,31 m²). Poprawka w tej gałęzi (runda 2); T-290; proponowana kontrola ground-over-steps
- Przegląd kuratora 14.11 (6ccd1ba, runda 2): ZGODNE Z UWAGAMI. orto:diff wobec main 6,8 m², teren 0, pomosty 0; wiersze bazowe bez zmian. Łaty na steps najwyżej 0,0064 m². Po wycięciu 47 łat G-760 przybyło 0,026 m² gołego gruntu w 3 szczelinach poniżej MIN_SLIT: 186,3;-210,7 (0,015 m², widoczny klin ok. 1,1 m), -90,3;-75,1 (0,009), 1082,3;255,9 (0,002). Zrzuty /dev/shm/g777-cur2/grid.png

### G-770 Rewolwer: kciuk i palec wskazujący wchodzą w bryłę broni w FPP
- Ważność: S4 · Zasięg: rewolwer w widoku FPP (ta sama poza co pistolet): kciuk do 9,8 mm, wskazujący do 10 mm w bryle; kłąb kciuka lewej dłoni (Thumb1) ok. 11 mm w chwycie pistoletu
- Opis: poza RIGHT_ON_HANDGUN dobrana do szkieletu pistoletu; szerszy bęben rewolweru; test głębokości (mesh-depth.ts) obejmuje tylko pistolet i kości Thumb2/Thumb3
- Status: naprawione (14.11, PR #504 scalony 14.11 (7064224); poza R1, test G-770 w zakresie przodu chwytu (2 mm), tył chwytu do 13 mm zasłonięty pięścią scalony); wcześniej: zgłoszone (13.11, ręce FPP runda 6)
- Pakiet właściciela: packages/engine (renderer/fpp-hand-poses.ts)
- Test przyjęcia: test głębokości skóry dłoni w bryle broni ≤ 2 mm dla każdej broni krótkiej i wszystkich kości kciuka

### G-771 Puste (białe) kafle ortofoto w pokryciu i raporcie komórek stare-miasto-0-0 i 0-1
- Ważność: S3 · Zasięg: kafle 2023-09/stare-miasto-0-0 i 2024-06/stare-miasto-0-1 (100% białe, jedyne w mieście); w pokryciu ok. 2 740 m² zieleni i koron jako kostka/asfalt (0-0: 1 256, 0-1: 1 484) i ok. 250 m² cienia; raport wybiera pusty nalot jako najmniejszy przechył
- Opis: fetch.ts zostawia biały kafel z ostatniej usługi; classifyRect uśrednia go jak nalot; lean.ts daje mu wynik 0. Skutek: bare-cover.ts i kontrole bare-on-cover/fill-on-green czytają zieleń jako twardą; 'twarde 100%' w notatkach 0-0 i 0-1 to artefakt (działka Rybna 12: zieleń i gruz). Proponowana kontrola cover-blank-flight (baza 2).
- Status: naprawione (14.11, PR #527 scalony 14.11 (f4f4df8) scalony); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g771 (5c0dc65, 32c6ec6, merge 4c6fe3b z #519; CLASSIFIER_VERSION 4), w PR; wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (13.11); scalać po #519 z CLASSIFIER_VERSION 4, przebudową data/orto, osm:build i scan:update; poprawić nazwy ulic w opisie PR; wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g771 (5c0dc65, 32c6ec6), czeka na przegląd kuratora; konflikt CLASSIFIER_VERSION z #519 (druga wchodząca daje 4 i przebudowuje data/orto); wcześniej: zgłoszone (13.11, kurator, audyt luk SM)
- Pakiet właściciela: tools/orto (fetch.ts, cover.ts, lean.ts), potem data/orto i osm:build
- Test przyjęcia: nalot z bielą > 95% pominięty w klasyfikacji i w przechyle; stare-miasto.cover przeliczone; raport 0-0/0-1 wybiera nalot ze zdjęciem; orto:diff do kuratora
- 13.11 przegląd kuratora: nazwy w 32c6ec6 („Rybna/Grodzka”) błędne: Królewska, narożnik Lubartowska/Noworybna, 1 m² przy Rybnej. Klucze 510,-170 i 610,-220 powinny zniknąć po #519. Klucze 470,70 to nowe odstępstwo (G-775).

### G-778 Uskoki między płytami chodnika i podestu Arkad
- Ważność: S3 · Zasięg: stare-miasto-0-1 (465..468; 116..119), krakowskie-2-1 (448; 80)
- Opis: arkady.ts pavement(): płyty co 2 m na maksimum terenu mapy, wierzchy a 38..44: -6,17/-6,71/-7,46 (stopnie 0,54 i 0,75 m > STEP_HEIGHT), podest -5,72 przy płycie -5,22 (0,50 m); od północy nie wejdzie się wyżej; wyszło z G-759 (walk-review B)
- Status: naprawione (14.11, PR #526 scalony 14.11 (ebed0d2) scalony); wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (14.11); do PR; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g778, 327028f), czeka na przegląd kuratora; wcześniej: zgłoszone (13.11, naprawiacz G-759)
- Pakiet właściciela: packages/sim (content/alchemia)
- Test przyjęcia: walk-review B zielony; między sąsiednimi płytami Arkad <= 0,45 m
- 327028f: chodnik w dwóch pasach (ściana 2 m do a 44, zewnętrzny do a 38), komórki 0,5 m; stopnie 0,75 -> 0,25 m, krawędzie 0,6/0,48 -> 0,42/0,30 m; wierzch nad NMT maks. 1,08 -> 0,41 m; hashe i skan bez zmian; walk-review B zielony na scaleniu z g759
- Przegląd kuratora 14.11 (327028f): ZGODNE Z UWAGAMI. Stopnie do 0,26 m (nie 0,25), krawędzie do 0,42 m, 0 punktów obwodu > 0,45 m; 18 m² na nawierzchni mapy square, bez gołego gruntu; T-206/207/219/230/231 bez zmian; dopisek do T-218.

### G-766 Kawałki fills dotykające same siebie (ósemki) triangulowane z nadmiarem
- Ważność: S4 · Zasięg: stare-miasto-1-0 (619,94; -232,85) 2,0/1,1 m²; na main m.in. trawa podzamcze-1-1 112,4/103,9 m², nabrzeze-0-0 24,5/20,9 m²
- Opis: cutByPieces (bare-cover.ts) przepuszcza obrysy z powtórzonym wierzchołkiem (crossesItself łapie tylko przecięcia); triangulacja daje więcej niż pole; od G-764 czerwony grass-under-paving; naprawa w rundzie 2 G-764
- Status: naprawione (14.11, PR #519 scalony 14.11 (75ab680) scalony); wcześniej: naprawione na gałęzi G-764 (6b0ebb7), do archiwum razem z PR G-764; wcześniej: w naprawie (13.11, gałąź G-764)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola fill-area-mismatch: |triangulacja - pole| <= 0,01 m² dla każdego kawałka fills

### G-764 Trawnik pod koronami drzew na kostce (reguła koron, ADR-0077 krok 1.2)
- Ważność: S4 · Zasięg: 4 dzielnice, ok. 474–670 m², m.in. promenada nad Czechówką przy VIVO (x 1090, z 185), Furmańska (x 646, z 257)
- Opis: bare-clean.ts mixedRow zamienia koronę (klasa canopy) w trawnik, gdy g > q || s > q, także wśród samej kostki (g = 0). Nalot bezlistny 2025-04 pokazuje tam jasną kostkę (L ≥ 115, S ≤ 0,12: 474 m², z tego 199 m² było kostką na main). Propozycja: rozdzielić w tools/orto klasę canopy na koronę nad twardym i nad miękkim; nad twardym kostka, nad miękkim trawnik; kontrola skanu lawn-on-leafoff-paving. Szczegóły: scratchpad topo-adr77kerb-raport.md.
- Status: naprawione (14.11, PR #519 scalony 14.11 (75ab680) scalony); wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g764, e936eb2): klasa canopyHard, lawn-on-leafoff-paving 619 -> 71,5 m² (plamki < 2 m²); runda 2: ósemki w cutByPieces; potem przegląd kuratora (orto:diff, prawda bez leisure=park); wcześniej: zgłoszone (13.11, kurator, przegląd kroku 1.2)
- Pakiet właściciela: tools/osm-import, tools/orto
- Test przyjęcia: kontrola lawn-on-leafoff-paving < 50 m², a zarośla Nabrzeża (x 2500..2534, z 107..139) i żywopłot Podzamcza (x 551..569, z 353..359) zostają trawą
- Wiersz topografii: T-287.
- runda 2 (6b0ebb7): obrysy fills dotykające same siebie rozcinane na proste pierścienie (splitTouching); kontrola fill-area-mismatch 12 -> 0; grass-under-paving zielony; map-ground-golden 168809/f7705141
- Przegląd topografii 13.11 (6b0ebb7): ZGODNE Z UWAGAMI (T-287); zrzut Krakowskie (297; -226) do powtórzenia.
- Ponowny zrzut (297; -226) na 6b0ebb7 potwierdza ciemny trójkąt: zgłoszony jako G-769, nie blokuje PR #519 (kurator).

### G-758 Import wybiera komórki terenu 4 i 8 m niepodzielne przez 2,5 i 5 m sąsiadów
- Ważność: S3 · Zasięg: krakowskie-2-1 i inne kawałki siatki 4/8 m; szwy zostają 0,51 / 0,225 / 0,18 m po G-748
- Opis: `tools/osm-import/src/terrain.ts` `CELLS`: siatka 4 m ma z siatkami 2,5 i 5 m wspólne punkty tylko co 20 m, więc `stitchSeams` nie może jej zszyć; ADR-0043 zakłada wspólny wiersz punktów na szwach
- Status: naprawione (13.11, PR #522 scalony 13.11 (5009251) scalony); wcześniej: przegląd kuratora ZGODNE Z UWAGAMI (13.11); do PR; wcześniej: w naprawie (gałąź ccr-ec2c4269-ilh8k8-g758, 571459c): CELLS 10/5/2,5/1,25, seam-gap 0,05 m: 2 -> 0 kluczy, szwy 0,51 -> 0 m; czeka na przegląd kuratora (orto:diff); wcześniej: zgłoszone (13.11, naprawiacz G-748)
- Pakiet właściciela: tools/osm-import (teren), packages/sim (content/lublin)
- Test przyjęcia: na każdym szwie różnica ≤ 0,05 m
- Do zrobienia razem z kontrolą `seam-gap` z przeglądu #502 (kurator 13.11).
- Kontrola seam-gap (gałąź ccr-ec2c4269-ilh8k8-seam-gap, 29f7b55): baza main 16 kluczy / 210 próbek; po #502 zostaje 1 (myjnia 380,-20); (240;114) w obrysie budynku, x=460 pod płytami Arkad – nie liczone
- Kontrola seam-gap w main (#507, 13.11): baza 1 klucz (krakowskie-2-1 380,-20, myjnia); G-754 w toku.
- seam-gap krakowskie-2-1 380,-20 to był pad myjni; po G-754 baza seam-gap 0

### G-765 roundJoints odrzuca bit klinu 3,5-10 st. (dwa obrysy po mm Clippera)
- Ważność: S4 · Zasięg: złącza dróg pod kątem 3,5-10 st.; sonda losowa: 21/400 par
- Opis: Bit round endu dzielący wspólną krawędź z pasem daje po unii 2 obrysy i jest odrzucany; po G-760 klin kryje osobna łata, więc pas nie ma okrągłego końca w jednym pierścieniu
- Status: zamknięte bez zmian (13.11, fałszywy alarm co do skutku; resztki w G-777); wcześniej: fałszywy alarm co do skutku (13.11, naprawiacz): po G-760 klin kryje łata, bez skutku dla gracza i skanu; poprawka (bit +2 mm) pogarsza skan (marking-step +1, overlap +2) i daje +0,9 m² gołych komórek; wcześniej: zgłoszone (13.11, naprawiacz G-760)
- Pakiet właściciela: tools/osm-import
- Miasto: 74 odrzucenia / 66 bitów; w chunkach gry goło 3,0 m²: 2,2 m² koniec footway w nieutwardzone (856,5;304,6), ok. 0,8 m² szczelin między różnymi nawierzchniami (G-777); wariant ich nie zamyka. Sondy: scratchpad g765-*

### G-761 Trawniki w pierścieniu skweru na Podzamczu pod kostką ścieżki
- Ważność: S4 · Zasięg: w804709919, w804709920 (1045, 424), 46 m²; podobnie zieleń pod footway w pętlach w1343050082 (58,-83) 19 m², w154012559 15 m², w515648305 10 m²
- Opis: Pas footway pierścienia (szerokość domyślna) leży na półksiężycach trawnika widocznych na ortofoto; skwer traci rysunek. Proponowana kontrola skanu loop-paving-on-green (m² kostki na zieleni wewnątrz pętli ścieżek, baza 5 pętli).
- Status: zamknięte bez zmian (13.11, fałszywy alarm, przyczyna w rastrze: G-774); wcześniej: fałszywy alarm (13.11, naprawiacz): zawyżenie przez raster cover, geometria zgodna z ortofoto; wcześniej: zgłoszone (13.11, kurator, przegląd ADR-0078 etap 2)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: zieleń z ortofoto pod footway/square wewnątrz pętli w804709919 < 5 m²
- Wiersz topografii: T-286.
- 13.11 naprawiacz: ortofoto 0,1 m (ExG>0,07 na 2025-04 i 2024-06): trawnik pod footway/square w pętli w804709919 4,0 m² (<5, test przyjęcia spełniony na main), w1343050082 0, w154012559 1,9, w515648305 0. 43,75 m² z rastra to wygładzanie 1,5 m i zielonkawy bruk 2023-09. Pierścień 2,4-2,7 m na zdjęciu, domyślne 2,5 m; półksiężyce zgodne do 0,25 m.

### G-755 Droga pieszo-rowerowa w179264855 w grze za stroma (0,8–0,92) przy (667–682; 134–141)
- Ważność: S3 · Zasięg: zejście ze Starego Miasta na Podzamcze; ok. 1 440 par `walk-blocked` (kwadraty 670,130 i 670,140)
- Opis: OSM: highway=pedestrian, bicycle=yes, lit, nie schody; oś w grze spada 4,5 m na 4 m; sprawdzić NMT i zdjęcia: jeśli spadek jest łagodniejszy — wygładzić, jeśli to schody/rampa — wymusić schody (flightRamps)
- Status: naprawione (13.11, PR #515 scalony 13.11 (7877dda) scalony); wcześniej: w PR (13.11, ccr-ec2c4269-ilh8k8-g755, 7d61872; walk-blocked 5 -> 1); wcześniej: zgłoszone (13.11, kurator, przegląd walk-blocked)
- Pakiet właściciela: packages/sim (content/lublin teren)
- Test przyjęcia: `walk-blocked` bez kluczy na osi w179264855; postać przechodzi
- Teren gry zgodny z NMT (NMT 9 m na 10 m); reguła steepWays (import) + wayRamps (sim): odcinki dróg pieszych za strome na terenie gry kładzione równym spadkiem tg 30°; przy okazji ścieżka w202269259 (podzamcze 770,180) też poprawiona; orto:diff: teren 30 pkt, maks. 1,86 m w dół (670; 132,5)
- Przegląd kuratora 13.11: ZGODNE Z UWAGAMI (T-288).

### G-762 startOf wybiera komórkę startową 3 m nad stopami u muru przyczółka dolnego mostu Mełgiewskiej
- Ważność: S3 · Zasięg: planer pościgu przy murach przyczółków, np. (2415; 280)
- Opis: u stopy muru przyczółka komórka stóp zamknięta (stroma); startOf bierze sąsiada na murze 3,4 m wyżej, a wallOnWay nie widzi ściany ze stromej komórki; droga prowadzi po murze, ganger napiera na niego, dalej idzie tylko po bocznym kroku kontroli utknięcia
- Status: naprawione (13.11, #516 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g762, b4b7410); wcześniej: zgłoszone (13.11, naprawiacz G-747)
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: pościg z (2414,5; 280,1) na pomost nabrzeze-0-1/0 przy t=0,1 bez napierania na mur; startOf nie wybiera komórki wyżej niż krok + stok
- startOf: komórka startowa nie wyżej nad stopami niż krok + stok (aboveLevel); stopa muru: krok w bok kontroli utknięcia 18/30 -> 0/30, najgorszy czas 19,7 -> 6,1 s; sonda G-741 129/150 -> 129/150, 14 prób szybszych

### G-760 Dziury 5–20 cm w nawierzchni jezdni pod pasami aut
- Ważność: S3 · Zasięg: car-lane-off-road i lane-off-ground po G-756: 930,15,329,81 (Al. Tysiąclecia#81:1), 1080,10,564,02 (Podzamcze#107:0), 2525,7,357,5 i 2505,04,331,52 (Turystyczna#122:0), 26,18,−102,66 (Kościuszki#4, pod pasem plac zamiast jezdni)
- Opis: siatka próbek w układzie świata (G-756) trafia w małe dziury nawierzchni pod pasem, które stara siatka po łuku omijała
- Status: naprawione (13.11, #514 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g760, merge 74a981d); wcześniej: wstrzymane: przyczyna w kodzie G-744/ADR-0078 etap 2 (końce pasów w złączach); wcześniej: zgłoszone (13.11, naprawiacz G-756)
- Pakiet właściciela: packages/sim (content/lublin nawierzchnie), tools/osm-import
- Test przyjęcia: `car-lane-off-road` i `lane-off-ground` bez tych kluczy
- Przyczyna: proste ucięcia pasów jezdni dwóch dróg we wspólnym węźle nie pokrywają się (wierzchołki zaokrąglane osobno do 0,1 m, różne szerokości, klin na zakręcie); szczeliny 5-10 cm. Kościuszki#4 to ta sama szczelina, plac tylko prześwituje. Na danych g744 zostają 4 z 5 miejsc (i dziury ok. 25 cm przy ~2526,356): roundJoints pomija kawałki < SLIVER 0,1 m / MIN_CAP 0,3 m² i liczy przed zaokrągleniem do 0,1 m. Naprawa po scaleniu g744, w line-buffer.ts (złącze po zaokrągleniu albo nakładka w złączu); test: odcinek między ucięciami pasów ze wspólnym węzłem leży na road. Sonda: scratchpad g760-probe.test.ts.
- Skan car-lane-off-road nabrzeze-0-1 2340,420 (Kalinowszczyzna#131:f, 2340,427): dziura w jezdni 5-10 cm przy przejściu ścieżki, przyjęta do bazy w 8179d72 na gałęzi G-744; po poprawce scan:update ją usuwa
- Łaty szczelin i klinów w złączach (line-buffer.ts gapFills, osobne wstęgi). Skan: car-lane-off-road 5->0, lane-off-ground 3->0; ground-strip-overlap +20, kerb-gap-bare +2 przyjęte z uzasadnieniem. map-ground-golden 155341/1117bd89. orto:diff 49,8 m² do kuratora.
- 13.11 przegląd kuratora 74a981d: ZGODNE Z UWAGAMI. footway +17,5 m² to łaty szczelin ścieżek (gołe 7,4, schody 5,3, plac 4,9, chodnik 1,4, trawa 0,9); jezdnia na zieleni ortofoto 0,3 m²; kliny jezdni do 4,3 m² na kostce ortofoto; przejścia leżą wyżej (0,13). Uwagi do rundy 2: łaty ścieżek na schodach (10 miejsc, 5,3 m²), zniknięcie 2 kratek ściekowych (126,89;100,89) i (2349,39;314,29), 2 jasne kropki na zrzucie Podzamcza; propozycja kontroli patch-on-steps.
- Runda 2 (#514, 9f0bad0): łaty nie wchodzą na schody i zebry (test), krawężniki i wypełnienia z ortofoto czytają ziemię bez łat (kratki jak w main), Podzamcze 0 dziurek w rastrze 0,1 m. Skan: ground-strip-overlap +18, kerb-gap-bare +1 przyjęte; map-ground-golden 171653/2f66bb82; bench +8,4% / +11,9%.
- Kolejna szczelina 1–2 cm w poprzek jezdni Narutowicza przy 239,-172.9 (krakowskie-1-0); pas trafia w nią przy przesunięciu o 8 mm (ADR-0080 PR 3, wariant odrzucony)

### G-767 Main czerwony: test venues „sign nearly all” ponad 20 s w CI po #510
- Ważność: S2 · Zasięg: CI na main 4f42767 i wszystkie PR-y w osm-import (#514, #515)
- Opis: czas testu rósł z kolejnymi zmianami mapy: etap 2 ADR-0078 (#509) +29% (dług ADR-0046), krok 1.2 ADR-0077 (#510) +9%; pod coverage w CI przekroczył limit 20 s
- Status: naprawione (13.11, #517 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-venues-speed, 6fa4b7b): miasto dla testów w osobnym procesie bez pokrycia; z coverage 11–13,4 s → 3,9–6,2 s; wcześniej: w naprawie (13.11, gałąź ccr-ec2c4269-ilh8k8-venues-speed)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: test pod --coverage < 10 s lokalnie, wynik generowania bajt w bajt, bez podnoszenia limitu
- Poboczne: kerbStrips i steps w bare-strips.ts startują BFS od wszystkich komórek jezdni i chodnika (także wnętrza bez wolnych sąsiadów) — do przyspieszenia osobno.

### G-763 Ganger stoi pod krawędzią dolnego mostu Mełgiewskiej (2449,4; 258,8) i (2454,6; 293,5) mimo przejść obok
- Ważność: S3 · Zasięg: sonda G-741, ok. 6 z 30 punktów przy pomostach nabrzeze-0-1/0 i /1
- Opis: krawędź pomostu 0,1-0,25 m nad gruntem: raster i walkable widzą przejście, bankNear/offTheBank zatrzymuje stopy; ganger stoi od kilku sekund pościgu bez fallbacku followDetour
- Status: naprawione (13.11, #513 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-g763, 13.11); wcześniej: zgłoszone (13.11, naprawiacz G-747)
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: sonda G-741: punkty nabrzeze-0-1 0 0.85 ±9,5 i 1 0.1 8 dochodzą
- Przyczyna: bankNear przepuszczał poślizg wzdłuż skarpy (CREEP), a pole (passable) nie brało Raster.walls. Poprawka: każdy poślizg w pierwszych 0,6 m to brak prostego marszu; pole nie idzie w górę ściany. Sonda G-741: 94 → 129/150, bez regresji, hash bez zmian.
- Po poprawce nadal nie dochodzą w sondzie G-741: podzamcze-2-0 0 0.5 4 i 0 0.3 5 (5/5), nabrzeze-0-1 1 0.15 -14 (5/5), 1 0.9 -12 (3/5), 1 0.15 7 (3/5, stoi w 2451,9; 299,2). Test app alchemia-ramp-traffic trwa ok. 5 s także na main (granica limitu).

### G-754 Podkład myjni (T-051) tworzy skarpę 1,19 m na Bajkowskiego i przejściu
- Ważność: S3 · Zasięg: Krakowskie 380..390, -30..-10; 10 par `walk-blocked`
- Opis: podkład CAR_WASH_AREA (blend 3 m) podnosi teren o 1,3 m; NMT 0,04, w grze 1,19 na ulicy Wacława Bajkowskiego i przejściu; błąd zrobiony przez grę
- Status: naprawione (13.11, #512 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g754, f395319); wcześniej: zgłoszone (13.11, kurator, przegląd walk-blocked)
- Pakiet właściciela: packages/sim (content/lublin teren, podkłady)
- Test przyjęcia: `walk-blocked` bez kluczy przy 380,-20; teren ulicy w ±0,1 m od NMT
- 13.11: walk-blocked 1,19 przy 380,-20 to był artefakt błędu pamięci skanu (fix c17fcb5 w #497); po poprawce brak zablokowanych par, zostaje odstępstwo terenu ulicy od NMT o 1,31 m (topografia, nie przejście)
- 13.11 f395319: pad T-051 x 388..422, z -41..-27; Bajkowskiego i przejścia ≤0,1 m od NMT; pad-on-road krakowskie 7→1, seam-gap 1→0; złote hashe determinism, reinforcement-sidestep i ground-cut krakowskie-2-0 zmienione świadomie (treść)
- 13.11 kurator: ZGODNE Z UWAGAMI; krawędź padu z −25 ≤0,18 m, z −45 = NMT, meble i auto na gruncie; T-003 zaktualizowane

### G-747 `followDetour` bez osiągalnej komórki w linii prostej kieruje gangera do `way[1]`, nawet nieosiągalnej
- Ważność: S3 · Zasięg: planer pościgu w terenie ze skarpami; możliwe źródło części z 14 z 30 nieudanych dojść przy przyczółkach Mełgiewskiej (G-741), np. (2454,5; 293,7), (2449,5; 258,9), (2481,5; 415,7)
- Opis: gdy żadna linia z punktu gangera nie przechodzi, fallback wybiera następny punkt drogi bez sprawdzenia osiągalności; ganger napiera na skarpę albo krąży w kieszeni
- Status: naprawione (13.11, #511 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g747, 7bbafa1): fallback do osiągalnej komórki niżej w polu (walkable + poziom stóp); sonda G-741 18/30 -> 19/30, 150 prób 87 -> 94 bez regresji; hash bez zmian; wcześniej: zgłoszone (13.11, naprawiacze G-741 i G-740)
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: 30 punktów przy bokach pomostów (sonda G-741): dojścia ponad 16/30 bez regresji; test z jednego z punktów wyżej pada bez poprawki
- Po G-746: `followDetour` w `steering.ts` (l. 144), fallback `way[1]` w l. 162.
- Punkty (2454,5; 293,7) i (2449,5; 258,9) stoją na main bez udziału fallbacku, (2481,5; 415,7) już dochodzi; test przyjęcia z punktu sondy przy podzamcze-1-0 (772,7; 200,3)

### G-757 Chodnik w295849309 przy kładce w295849307 ponad tg 35° wzdłuż osi
- Ważność: S4 · Zasięg: Podzamcze 1070..1080,160..170; 44 pary `walk-blocked`
- Opis: oś chodnika do zachodniego końca kładki spada ponad 0,7 na 2 m (skarpa rowu Czechówki); prawdopodobnie ustąpi po G-739 (#501: koniec pomostu na szczycie skarpy) — sprawdzić po scaleniu
- Status: naprawione (13.11, #509 scalony); wcześniej: zgłoszone (13.11, budowniczy walk-blocked)
- Pakiet właściciela: packages/sim (content/lublin teren, pomosty)
- Test przyjęcia: `walk-blocked` bez kluczy przy 1070,160 po G-739
- Po scaleniu main do gałęzi G-744 (141d155) klucz walk-blocked podzamcze-2-0 1070,160 zniknął po scan:update; do archiwum razem z PR G-744

### G-744 Pasy ruchu biorą odsunięcie od zmierzonego zasięgu asfaltu: przesunięcie krawędzi jezdni o centymetry daje kolizje aut
- Ważność: S3 · Zasięg: ruch w całym mieście; ujawnione przez etap 2 ADR-0078 (łuki łączeń zmieniają zasięg asfaltu o kilka cm, pasy przesuwają się do 12 cm): `traffic-junction-drive` przy 3 Maja (1 ziarno z 12), Kołłątaja/Zesłańców Sybiru (−108; −149) seed 10, Cicha seed 30; na main 0
- Opis: `reachAt`/`roadHalfWidth` w `sim/content/traffic.ts` liczą odsunięcie pasów od zmierzonego asfaltu, bez minimalnego odstępu przeciwnych pasów; kruche wobec każdej zmiany geometrii nawierzchni
- Status: naprawione (13.11, #509 scalony); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g744 (13.11, 18967c1, na etapie 2 ADR-0078: przyczyną obrót auta na załamaniu pasa i brak sprawdzania brył z naprzeciwka, nie przesunięcie pasów; `traffic-bodies.ts` z pierwszeństwem, spawn bez kolizji z nadjeżdżającym; seedy 1–40 w 3 miejscach 0/120; czas testów ruchu +5–10%; do scalenia razem z etapem 2); wcześniej: w naprawie (13.11, zgłoszone przez budowniczego etapu 2 ADR-0078); blokuje scalenie etapu 2
- Pakiet właściciela: packages/sim (content/traffic)
- Test przyjęcia: `traffic-junction-drive` zielony na gałęzi etapu 2 (12/12 ziaren), probe seedów 1–40 bez kolizji na main i na gałęzi; złoty hash świadomie
- Gałąź zsynchronizowana z main (bf81314): hashes zgodne, skan 7412 -> 7159, wzrosty tylko sidewalk-under-carriageway +4 (Podwale x2, Dolna PM, Bernardyńska 390,-240 z footway-on-carriageway) i car-lane-off-road +1 (G-760); dług czasu w ADR-0046

### G-749 Test `grass-under-paving` (Plac Litewski, szwy kawałków) przekracza 20 s w CI
- Ważność: S4 · Zasięg: `tools/glitch-scan/test/grass-under-paving.test.ts` › „leaves no bare strip in Plac Litewski's lawns…”; w CI #491 (13.11) przekroczył 20 s, po ponowieniu przeszedł; lokalnie przechodzi
- Opis: test liczy wyciąg całego obszaru placu przy każdym uruchomieniu; blisko limitu, więc pod obciążeniem runnera pada niezależnie od zmiany
- Status: naprawione (13.11, #508 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g749, c424df6): pomijanie trawników po prostokącie +0,5 m; test 4631 -> 274 ms (bench:ab, 6 par, load 12-16), pod --coverage 8368 -> 337 ms; 80 940 próbek bez różnic; wcześniej: zgłoszone (13.11, orkiestrator, CI #491)
- Pakiet właściciela: tools/glitch-scan
- Test przyjęcia: czas testu w CI ≤ 50% limitu (pomiar `pnpm test:rerun`/raport vitest), bez podnoszenia limitu

### G-746 `steering.ts` ma 717 linii, ponad limit 500 z ADR-0031
- Ważność: S4 · Zasięg: packages/sim/src/systems/ai/steering.ts (686 → 717 po G-741), wyjątek w lincie
- Opis: plik nawigacji urósł przy G-738/G-741; kandydat do podziału (planer, pole odległości, sprawdzanie krawędzi)
- Status: naprawione (13.11, #505 scalony); wcześniej: w PR (gałąź ccr-ec2c4269-ilh8k8-g746, 5f19528): steering.ts 707 → 186 linii, podział na nav-field.ts (259), straight-walk.ts (187), chase-detour.ts (118); hashe bez zmian; wcześniej: zgłoszone (13.11, naprawiacz G-741); po scaleniu G-740 i G-741
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: plik ≤ 500 linii bez wyjątku w lincie, złoty hash bez zmian

### G-756 Klucze rodzajów próbkowanych w bazie skanu przesuwają się przy zmianie tablic, choć suma maleje
- Ważność: S3 · Zasięg: `ground-strip-gap`, `ground-strip-overlap` (i pewnie inne z `SAMPLED_KINDS`); przy G-739 (2 pomosty w podzamcze-2-0) +49/−53 i +145/−155 kwadratów w podzamcze-0-1 i 2-0, z dala od zmiany
- Opis: siatka próbek tych kontroli zależy od zawartości kawałka (np. obrysu albo kolejności kawałków nawierzchni), więc lokalna zmiana przesuwa próbki w całym kawałku i nowe klucze wymagają `GLITCH_BASELINE=accept`; zakotwiczyć siatkę próbek w układzie świata (wielokrotności kroku), żeby klucze zmieniały się tylko tam, gdzie zmienia się mapa
- Status: naprawione (13.11, #503 scalony); wcześniej: w PR (13.11, gałąź ccr-ec2c4269-ilh8k8-g756 @ 3b1b8d3: liczniki i próbki zakotwiczone w kwadratach świata); wcześniej: zgłoszone (13.11, orkiestrator przy scalaniu G-739)
- Pakiet właściciela: tools/glitch-scan
- Test przyjęcia: przesunięcie jednego pomostu w kawałku zmienia klucze tylko w kwadratach, które on dotyka (test na kopii tablic)

### G-748 Uskok terenu do 3,3 m na szwie kawałków krakowskie-2-1 | stare-miasto-0-1
- Ważność: S3 · Zasięg: x = 460, z 104–110: teren krakowskie-2-1 −9,20, stare-miasto-0-1 −5,80…−7,12
- Opis: teren dwóch sąsiednich kawałków rozjeżdża się na szwie; `walk-blocked` (ADR-0080 PR 4): 48 par
- Status: naprawione (13.11, #502 scalony); wcześniej: w PR (13.11, częściowo: x=460 3,30 → 0,51 m, 12 szwów → 0; gałąź ccr-ec2c4269-ilh8k8-g748); wcześniej: zgłoszone (13.11, budowniczy ADR-0080 PR 4)
- Pakiet właściciela: packages/sim (content/lublin terrain)
- Test przyjęcia: `walk-blocked` bez kluczy na szwie x = 460; teren obu kawałków ciągły (różnica ≤ 0,05 m wzdłuż szwu)
- Przegląd topografii PR #502: ZGODNE Z UWAGAMI. Względem NMT (σ 1,5) punkty szwów: mediana 0,028 → 0,035 m, maks. 0,054 → 0,43 m (sm1-1|pz0-0, z 160), w tolerancji importu. Zostają szczeliny > 0,1 m: (240; 113,75–115,25) do 0,18 m, (384,5–386,5; −20) do 0,22 m (krawędź pada myjni T-051), (460; 103–109,25) do 0,51 m pod płytami Arkad. Propozycja kuratora: kontrola skanu `seam-gap` (|h_a − h_b| na szwach co 0,25 m, > 0,1 m, poza płytami; baza 2 miejsca, 16 próbek) razem z G-758.

### G-739 Koniec kładki Podzamcza (1073,9; 160,5) leży na skarpie rowu Czechówki, pomost o 2,7 m za nisko (T-166)
- Status: naprawione (13.11, #501 scalony); wcześniej: w PR #501 (13.11, d70ed63 po scaleniu main: skan z obiema nowymi kontrolami, tablice przegenerowane, golden +20 wierzchołków); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g739 (13.11, ae90173: koniec pomostu na skarpie przesuwany wzdłuż drogi do szczytu skarpy; kładka −23,04…−23,91, ok. 3,8°; `bridge-end-in-slope` 3 → 0, `ground-over-deck` 397 → 395; przy okazji G-362 koniec +0,58 m; przegląd kuratora ZGODNE Z UWAGAMI 13.11; czeka na G-741 i G-743); wcześniej: zgłoszone (13.11, kurator, ortofoto 2025-04 i 2024-06, NMT)
- Ważność: S3 · Zasięg: 1 pomost (podzamcze-2-0, kładka w295849307, 8 m): gracz i AI przechodzą po zjeździe 2,2 m na 8,3 m (15°) zamiast po poziomym przęśle · Koszt: mały
- Gdzie: (1073,9; 160,5) pomost −25,63, chodnik zachodni −22,9, teren na x 1071–1073 od −22,9 do −23,4; 2 próbki `ground-over-deck` (0,054 m); 3 próbki `deck-abutment-step` (1073,8; 161,7), (1073,8; 161,1), (1073,9; 160,6)
- Dowód: nakładki ortofoto w scratchpadzie sesji (`topo-kladka-orto-2025-04.png`, `-2024-06.png`): przęsło poziome, ciągłe z chodnikiem, bez schodów; NMT wzdłuż z = 160,6: krawędź rowu x≈1072,5 (−22,9), skarpa 45° do dna −27,7; koniec osi 1,4 m w głąb skarpy. Drugi koniec (1082,2; 160,9) zgodny (−23,47)
- Przyczyna: `bridge-ends.ts` (`AT_EDGE` 0,5 m) nie przedłuża końca, bo obrys `man_made=bridge` też zachodzi na skarpę (dokładność OSM ok. 1 m); `makeDeck` bierze `rawHeight` końca osi
- Pakiet właściciela: tools/osm-import (`bridge-ends.ts`), packages/sim (`content/lublin/decks.ts`)
- Test przyjęcia: `deck-abutment-step` i `ground-over-deck` = 0 przy kładce; nowa kontrola `bridge-end-in-slope` (koniec osi pomostu z NMT niższym o > 0,5 m od maksimum NMT w 2,5 m wzdłuż osi na zewnątrz) = 0 (baza 1, pozostałe końce do zmierzenia). Propozycja: wysokość końca z najbliższego węzła dojścia albo koniec osi wyniesiony do krawędzi rowu; pomost wtedy ok. −22,9…−23,5

### G-742 Białe fasady przepalają się w słońcu (4,6–4,8% dolnej połowy kadru)
- Ważność: S4 · Zasięg: ujęcia z chodników przy Placu Litewskim (-91;127) i (-89;-199) o 12:00; przepalenie z białych fasad, nie z nawierzchni; próg przyjęty przy G-721: ≤ 3%
- Status: naprawione (13.11, #499 scalony); wcześniej: w PR #499 (13.11, 9f46ff4: `sunSafe()` w `facade-style.ts`, budynki przepalone 543/705 → 0; przepalenie ujęć poniżej 3%); wcześniej: zgłoszone (13.11, naprawiacz G-734)
- Pakiet właściciela: packages/engine (barwy fasad, światło dnia)

### G-740 Ganger staje pod ścianą przyczółka mostu południowego Mełgiewskiej poza planerem pościgu (2 przypadki)
- Ważność: S3 · Zasięg: ta sama ściana co G-738 (do 1,5 m, rampa przyczółka w50733068); po G-738 6 z 225 przebiegów siatki wokół rampy nie dochodzi, także po 90 s
- Opis: (1) z (2410; 310) do (2449; 318): powrót na posterunek przez `straightWalk`, którego próbki co 0,5 m przeskakują ścianę, staje w (2415,6; 310,8); (2) z (2422; 310) do (2405; 318): ganger pod pomostem napiera na ścianę przyczółka, staje w (2416,5; 311,5)
- Status: naprawione (13.11, #495 scalony); wcześniej: w PR #495 (13.11, 8218817 + merge G-741: ściany między komórkami rastra z reguły `offTheBank`, `wallOnWay` w `walkable`/`startOf`/`straightWalk`; przypadki 4/4, siatka 225/225; raster w pagórkach 1,5–2× dłuższy; po #490); wcześniej: zgłoszone (13.11, naprawiacz G-738)
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: oba przypadki dochodzą (test w `bridge-edges-ai.test.ts`), siatka wokół rampy 225/225
- 13.11 (naprawiacz G-741): przy przyczółkach Mełgiewskiej 14 z 30 punktów nie dochodzi (osiłki na skarpach przy końcach pomostów, np. (2454,5; 293,7), (2449,5; 258,9), (2481,5; 415,7)); `followDetour` bez osiągalnej komórki w linii prostej kieruje do `way[1]`, nawet nieosiągalnej: źródło zakleszczeń w kieszeniach przy skarpach

### G-743 Fascja i spód pomostu: nieciągła grubość daje zęby i skośne trójkąty nad skarpą (T-166)
- Ważność: S4 · Zasięg: pomosty nad skarpą, gdzie prześwit pod pokładem przechodzi przez 2–2,8 m; przykład kładka podzamcze-2-0 po G-739, (1074; 161,8) i (1079; 161,8); błąd istniał (G-062), G-739 go odsłania
- Opis: `deckDepth` (`packages/sim/src/world/deck.ts`) skacze nieciągle: przy prześwicie ≤ 2 m 0,9 m, tuż powyżej 0,2 m, potem rośnie do 0,9 m przy ok. 2,8 m. Fascja (`planDeckEdges`, `packages/engine/src/renderer/mapcity/deck-plan.ts`) bierze grubość co ok. 1,9 m, a spód (`planDeckUnderside`) tylko w narożach pierścienia (wszędzie 0,9 m), więc płaski spód wystaje poniżej cienkich odcinków fascji
- Status: naprawione (13.11, #491 scalony); wcześniej: w PR #491 (13.11, 2192ee2: ciągła grubość `deckDepth`, fascja łamana w punktach siatki spodu; testy padają bez poprawki; zrzut spod kładki bez zębów); wcześniej: w naprawie (13.11, zgłoszone przez kuratora przy przeglądzie G-739)
- Pakiet właściciela: packages/engine (`deck-plan.ts`), packages/sim (`deckDepth`)
- Test przyjęcia: grubość fascji ciągła względem prześwitu; spód nigdy nie wystaje poniżej fascji (test na siatce pomostu); zrzut kładki z dołu bez trójkątów
- 13.11: test G-062 „headroom” sprawdzał spód tylko w wierzchołkach; wnętrza spodu nie sprawdza nic (luka testowa, do rozważenia przy ADR-0080)

### G-745 `pnpm osm:props` nie jest idempotentne: wynik zależy od poprzedniego `props.generated.ts`
- Ważność: S3 · Zasięg: generator rekwizytów czyta przez sim własny poprzedni wynik; punkt stały dopiero po drugim przebiegu (pierwszy dał `figure-in-crowd` 2 przy (−74; 160))
- Opis: niedeterministyczny proces budowy danych: ten sam wejściowy OSM daje różne tablice zależnie od stanu pliku wyjściowego; łamie powtarzalność i porównania przed/po
- Status: naprawione (13.11, #494 scalony); wcześniej: w PR #494 (13.11, 60035c4: `buildProps` podaje modułom sim tabelę z bieżącego przebiegu, kolejność jawna w jednym przebiegu; test bajt w bajt z pustym i bieżącym plikiem); wcześniej: zgłoszone (13.11, budowniczy etapu 2 ADR-0078)
- Pakiet właściciela: tools/osm-import (props), packages/sim (odczyt rekwizytów)
- Test przyjęcia: dwa kolejne `osm:props` z tego samego wejścia i z pustego/innego `props.generated.ts` dają ten sam plik bajt w bajt (test w osm-import)
- 13.11: do sprawdzenia, czy `barrier-report.ts` i `tools/orto/src/game.ts` (też ładują sim z zatwierdzonymi tabelami) zapisują coś do repo

### G-741 AI nie widzi boków pomostów jako ścian poza okolicą schodów
- Ważność: S3 · Zasięg: wszystkie pomosty nad niższym terenem; `nav-raster.ts` (`ledgesOf`) zamyka krawędzie pomostów tylko przy biegach schodów, więc planer nie obchodzi pomostu przez koniec i ganger staje pod bokiem pomostu
- Opis: po G-739 (kładka podzamcze-2-0 na poziomie ulicy) osiłek w `bridge-edges-ai.test.ts` („gets from beside the footbridge of podzamcze-2-0 onto its middle”) idzie prosto i staje pod północnym bokiem, 0,77 m niżej, 4,5 m od gracza; na main test przechodzi tylko dzięki przechyleniu pomostu z G-739
- Status: naprawione (13.11, #490 scalony); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g741 (13.11, 56f597f: krawędzie pomostów w każdym oknie z pomostem, `passable` nie wchodzi na krawędź, `startOf` przy krawędzi; test podzamcze-2-0 zaostrzony do 0,3 m; 30 punktów przy bokach pomostów: 11 → 16; w PR); wcześniej: w naprawie (13.11, zgłoszone przez naprawiacza G-739); blokuje scalenie G-739
- Pakiet właściciela: packages/sim/src/systems/ai (`nav-raster.ts`)
- Test przyjęcia: `bridge-edges-ai` przechodzi na gałęzi G-739; nowy test na main z boku innego pomostu nad niższym terenem

### G-734 `sidewalk` za ciemny wobec trawy (1,31 zamiast 1,46–1,58)
- Status: naprawione (13.11, #488 scalony); wcześniej: w PR #488 (13.11, cffd922: `sidewalk` z mediany ortofoto, #858277, chodnik/trawa w planie 1,31 → 1,56; kontrola `paving-albedo-drift` odłożona: mediany wymagają danych ortofoto spoza repo); wcześniej: zgłoszone (12.11, kurator, przegląd G-721)
- Ważność: S4 · Zasięg: wszystkie chodniki miasta (#6a6d73); ortofoto: chodnik do trawy 1,46–1,58; poprawka: 0,9 × square (ok. #868378) tą samą regułą co G-721; kontrola `paving-albedo-drift` (plan/trawa wobec mediany ortofoto > 0,25)
- Pakiet właściciela: packages/engine (`ground-plan.ts`)

### G-737 Chodnik mostu Mełgiewskiej przy Andersa 0,14–0,16 m pod jezdnią (T-283)
- Ważność: S4 · Zasięg: most w50733068, chodnik w230881193 przy Andersa, (2420-2426; 323), zachodni koniec; chodnik −25,86…−25,88, jezdnia −25,72
- Opis: pomost chodnika leży na NMT końca swojej osi, a jezdni na swojej; w poprzek mostu powstaje uskok 0,14–0,16 m poniżej progu `deck-step-face` (0,3). W Lublinie chodnik za krawężnikiem jest w poziomie jezdni.
- Status: naprawione (13.11, #485 scalony); wcześniej: naprawione na gałęzi ccr-ec2c4269-ilh8k8-g737 (13.11, db84383: chodnik i wypełnienia w obrysie mostu biorą oś pomostu jezdni; `deck-kerb-step` 1201 → 0, `ground-over-deck` 397 → 233; przegląd kuratora ZGODNE Z UWAGAMI 13.11; w PR #485, #484 scalony, CI po aktualizacji do main); wcześniej: zgłoszone (13.11, naprawiacz G-736, potwierdzone przez kuratora); propozycja kontroli skanu: różnica chodnik–jezdnia w jednym przekroju mostu > 0,05 m
- Pakiet właściciela: tools/osm-import (`bridge-ends.ts`, wysokości pomostów)

### G-738 Ganger utyka przy narożniku rampy przyczółka mostu południowego Mełgiewskiej (2415; 311)
- Ważność: S3 (pościg staje na stałe) · Zasięg: NW narożnik rampy przyczółka jezdni mostu w50733068, na dnie ściany 1,5 m; na main przy starcie pościgu z (2411,9; 296,0) albo (2414,2; 307,4)
- Opis: plan pościgu prowadzi gangera przez narożnik rampy, gdzie utyka pod ścianą. Po G-737 (chodnik mostu w poziomie jezdni) trasa przez to miejsce staje się wybierana też w `bridge-edges-ai.test.ts` („gets from the lower bridge of Mełgiewska down to the street south of it”), więc test pada; pułapka istnieje na main niezależnie od G-737.
- Status: naprawione (13.11, #484 scalony); wcześniej: w PR #484 (13.11, 3da8ee0: `walkable` sprawdza pominięty odcinek `NEAR_SKIP` regułą ruchu `offTheBank`; siatka 25 startów × 3 cele × 3 ziarna: 192/225 → 219/225; reszta w G-740); wcześniej: zgłoszone (13.11, naprawiacz G-737); blokuje scalenie G-737 (#485)
- Pakiet właściciela: packages/sim/src/systems/ai (nawigacja), ewentualnie dane rampy w content/lublin

### G-708 Trzy budynki przy Grodzkiej i Rybnej o 9–12 m wyższe niż w NMPT; oficyna bez OSM (T-269)
- Status: naprawione (13.11, #481 scalony); wcześniej: w PR #481 (13.11, 3644e06: runda 2, `height-vs-nmpt` na 55 budynków komórki z bazą 0, taras w232362965 −8,4, teren nad dachem 51 → 0, atrybucja NMPT); naprawione na gałęzi ccr-ec2c4269-ilh8k8-g708 (12.11, 990a49b; przegląd kuratora ZGODNE Z UWAGAMI; oficyna (682..691; 72..80) skreślona, to studnia doświetlająca); wcześniej: zgłoszone (12.11, kurator, przegląd stare-miasto-1-1)
- Ważność: S3 (sylwetka skarpy nad Podwalem w widoku od Zamku; płyta 16 m zamiast niskiej zabudowy na Rybnej) · Zasięg: stare-miasto-1-1. Środek dachu gry minus mediana NMPT GUGiK 0,5 m w obrysie: Rybna 13 w66293276 (613,5; 95,6) +11,6 m (gra 16,1 m z LoD1 na całym obrysie 528 m²; NMPT: 25% przy ziemi, 68% na 2–8 m, 7% ≥ 8 m); w232362965 (708,1; 100,7) +10,0 m (16,7 m z wartości domyślnej, cokół 7,1; NMPT: dach na poziomie podwórzy Grodzkiej, y −8,9); w364575978 (703,4; 89,6) +8,6 m (14,6 m: cokół 5 i 3 kondygnacje z tagu; NMPT p90 y −4,3). Obu ostatnich nie ma w LoD1 2024 ani w LoD2. Pozostałe 52 budynki komórki: mediana +0,24 m, p90 +1,0. Do tego oficyna (682..691; 72..80), 52 m², która jest w LoD2 (okap 11,9) i w NMPT, a w OSM jej nie ma. Nakładki `topo-sm11-img/panas.png` i `rybna13.png`
- Pakiet właściciela: tools/osm-import (korekty wysokości z NMPT, jak `CHURCH_SURFACE`; Rybna 13: podział obrysu albo wysokość części; w232362965 i w364575978: wierzch na poziomie podwórzy, bez kondygnacji nad nim; oficyna: korekta obrysu z LoD2)
- Test przyjęcia: proponowana kontrola `height-vs-nmpt` w stare-miasto-1-1 3 → 0; `bare-enclosed-yard` bez składowej (701..711; 101..114)

### G-721 Plac Litewski ciemniejszy i bardziej szary niż w Lublinie: barwa kostki i bruku, kontrast z trawą (T-281)
- Status: naprawione (13.11, #479 scalony); wcześniej: w PR #479 (13.11, d955833: decyzja użytkownika 13.11, niecka fontanny zostaje ciemną wodą; kostka 1,70 × trawa); naprawione na gałęzi ccr-ec2c4269-ilh8k8-g721 (12.11, eeabcf7: barwy nawierzchni z mediany ortofoto, kostka/trawa 1,28 → 1,90, dno fontann jasne; przegląd kuratora ZGODNE Z UWAGAMI; runda 2: square 1,75 × trawa, cobble 0,87, footway 0,92, dno 0,90 × square); zgłoszone (12.11, kurator, przegląd paczki; decyzja użytkownika 12.11 w `docs/decyzje.md`)
- Ważność: S4 (proponowana; plac główny, więc zasięg szeroki) · Zasięg: szeroki (każdy plac i deptak z `square`, `footway`, `cobble`) · Koszt: mały–średni
- Gdzie: Plac Litewski r7690183 (−105…121; −87…92), także deptak Krakowskiego Przedmieścia
- Dowód: ortofoto 2025-04 i 2024-06, średnie RGB próbek na placu według klasy ortofoto i nawierzchni gry. Kostka do trawy: gra 1,34, ortofoto 1,9 i 2,1. Bruk gry ok. 15% ciemniejszy od kostki, na ortofoto ten sam odcień. Zrzuty `plac-litewski/pl-oczy-krakowskie.png`, `pl-z-gory.png`.
- Przyczyna (przypuszczalna): stałe `SURFACE_COLOR` w `ground-plan.ts` dobrane do nocnej palety, wspólne dla całego miasta i bez związku z materiałem z OSM (`surface=paving_stones`, `sett`, `granite`).
- Propozycja (ADR-0077, reguła z danych, bez ręcznych obszarów):
  - Odcień nawierzchni dla pieszych bierze się z tagu `surface`/`material`.
  - Jasność skalibrować na ortofoto: mediana koloru klasy „jasna” pod `square`/`footway` w rastrach pokrycia miasta, a `tools/orto` podaje ją w raporcie.
  - Stosunek jasności kostki do trawy podnieść do ok. 1,8–2,0.
  - `cobble` w tym samym odcieniu co `square`, wyróżniony fakturą, nie ciemniejszym kolorem.
  - Neony i noc bez zmian (warstwa 2077 leży na tym).
- Pakiet właściciela: packages/engine (renderer: mapcity, NPR), tools/orto (mediana barwy)
- Test przyjęcia:
  - test planu: `SURFACE_COLOR.square` do `grass` ma jasność ≥ 1,8, `cobble` w zakresie ±5% jasności `square`;
  - migawka NPR odświeżona i obejrzana;
  - zrzut 12:00 z `pl-oczy-krakowskie` obejrzany przez kuratora.

### G-686 Uskok 0,52 m na zakręcie schodów z wiaduktu Zamkowej blokuje gangera
- Status: naprawione (13.11, #476 scalony); wcześniej: w PR #476 (12.11, 11e9a8d: rampa terenu pod górnym biegiem, `steps-riser-tall` 1 → 0, ganger przechodzi; przegląd kuratora ZGODNE Z UWAGAMI, blokuje łata terenu nad pomostem w (730,25..732,25; 151,75..154,5), 49 próbek do 0,033 m; runda 2: 253613f, `Ramp.ceiling` i `underDeck`: teren 0,05 m pod pomostem przy krawędzi, niżej w głąb; łata znika, test na pomostach gry 49 → 0, uskok wzdłuż biegu 0,098 m; nowa kontrola `ground-over-deck`, baza 860 (G-736); odstępstwo celowe T-282); wcześniej: zgłoszone (12.11, naprawiacz G-643; także na main)
- Ważność: S3 · Zasięg: (732,7; 151,4)–(734,2; 152,8), górny stopień schodów w294098693 na styku z południowym końcem pomostu wiaduktu Zamkowej (T-166). Wysokość chodzenia skacze tam o 0,51–0,54 m na całej szerokości pasa, a skan liczy to jako `steps-riser-tall` (732; 151) 0,51 m. Na schodach w56965515 (dawne (729,5; 163,9), czyli x zakrętu i z krawędzi pomostu) na osi biegów nie ma uskoku powyżej 0,3 m. Przyczyna ta sama co G-339 (pomost poziomy w poprzek na NMT końca osi). Poprawka G-339 w tym punkcie powinna usunąć oba objawy, test G-686 (nawigacja) zostaje osobno; uskok niewidoczny dla `straightWalk` i pól nawigacji; ganger stoi tam wciśnięty na zawsze, na main przechodzi tylko, gdy jest akurat w powietrzu
- Pakiet właściciela: packages/sim (systems/ai, nawigacja), ewentualnie treść schodów

### G-215 Proceduralne wieże na kościołach, które ich nie mają albo mają inne
- Status: naprawione (13.11, #478 scalony); wcześniej: w PR #478 (12.11, 944714c); naprawione na gałęzi ccr-ec2c4269-ilh8k8-g215 (12.11, 1dc2bc5: wieże tylko z tabeli danych; `church-fake-tower` 4 → 0, `church-tower-off-nmpt` 6 → 1 = G-214; przegląd kuratora ZGODNE Z UWAGAMI; runda 2: gzyms Św. Ducha 18,1 z NMPT, kształt hełmu z tabeli, kontrola gzymsu); wcześniej: zgłoszone (2.11, kurator, przegląd #190)
- Ważność: S3 (proponowana) · Zasięg: szeroki (7 kościołów, m.in. deptak: Kapucyni i Świętego Ducha) · Koszt: średni; 12.11 (przejście stare-miasto-1-1): św. Wojciecha w61102109 dalej ma wieżę z iglicą (zrzut `sm11-b`). T-121 trzeba przenieść do `otwarte` w stare-miasto-1-1, krakowskie-0-1, krakowskie-1-0 i stare-miasto-0-0.
- Priorytet (kurator, przegląd #208): wyżej. Wieże skalują się ze ścianami, więc po G-216 Niecała 4 w232674421 ma wieżę do y ok. 13 na budynku ok. 3,7 m (ponad trzy razy wyżej niż budynek bez wieży), a Świętego Ducha dwie wieże do y 28,5 przy kalenicy 20,4. Najtańszy pierwszy krok: kościoły bez wieży w rzeczywistości (Niecała 4, Kapucyni, św. Piotra, św. Wojciecha) na liście bez wieży, z odsyłaczem T-121
- Gdzie: T-121: Kapucyni w67508932, Karmelici r5420467 (poprawione w #198: wieże poza obrysem zdjęte), św. Piotra w66335226, św. Wojciecha w61102109, Niecała 4 w232674421, Świętego Ducha w66264126 (2 wieże zamiast 1 smukłej na narożu SW do y 26,5), cerkiew Przemienienia w66264148 (wieża 13 m za wysoka)
- Dowód: sonda `topo-g210-probe` (towerSpots w świecie) i NMPT GUGiK 0,5 m, wartości w T-121
- Przyczyna: `roof-plan` `addTowers` stawia wieże każdemu kościołowi bez części; zachód obrysu i szerokość > 22 m decydują o liczbie i miejscu, wysokość 1,7 × ściany do 65 m
- Poprawka: wieża proceduralna tylko dla kościołów z tabeli wież (dane: położenie, rzut, wysokość z NMPT albo `building:part` w korektach importu); pozostałe bez wieży (rozszerzyć `TOWERLESS_OSM` do odwrotnej listy); co najmniej: środek wieży w obrysie
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import, tools/glitch-scan
- Test przyjęcia: kontrole `church-fake-tower` i `church-tower-off-building` (niżej) spadają do 0

### G-735 Narożne słupki pawilonów metra migoczą z szybami (z-fighting)
- Ważność: S3 (widoczne z bliska przy każdym wejściu metra, na telefonie); zgłoszenie gracza 12.11 z dwoma nagraniami (Plac Litewski)
- Opis: pierwszy i ostatni słupek ramy ścian bocznych kończył się w płaszczyźnie końców szyb (przy wejściu i z tyłu), więc pas 0,6 m na całą wysokość przeszklenia migotał między szkłem a stalą.
- Status: naprawione (13.11, #477 scalony); wcześniej: w PR #477 (12.11, a027aaa: słupki 1 cm przed szkłem; test płaszczyzn w `pavilion-bake.test.ts` pada na main dla 5 wejść; zrzuty przed/po obejrzane)

### G-720 `corrections.test.ts` trwa w CI ok. 27 s jako plik
- Status: naprawiony w #475 (12.11, 1244783: plik 10,1 → 2,6 s pod pokryciem)
- Ważność: S4 · Zasięg: następny kandydat do limitu czasu w shardzie testów jednostkowych; przy G-719 pamięć wygenerowanego miasta (ADR-0046) w CI nie trafia: CI nie zachowuje `node_modules/.cache`, a klucz obejmuje całe `packages/{core,sim,engine}/src`; `generatedCity()` woła `generate` bez lod1/lod2, więc test liczy inne miasto niż tabele. Do decyzji: węższy klucz i `actions/cache` w CI
- Pakiet właściciela: tools/osm-import (testy), .github (cache)

### G-719 Test `venues` „sign nearly all of the city's venues” przekracza 20 s w CI
- Status: naprawiony w #474 (12.11, fc15a6b: venues 14,5 → 6,9 s na shardzie 2/2, tabele bez zmian)
- Ważność: S3 (czerwone CI na PR-ach, które nie dotykają importu) · Zasięg: shard „Unit tests (2)”: #463 (engine) i #468 (geometria 2D) padły na tym samym teście, `Test timed out in 20000ms`, `tools/osm-import/test/venues.test.ts:218`, `generatedCity()` bez pamięci miasta; main zielony, więc test jest blisko limitu. Krok 1.1 ADR-0077 dokłada +13,5% do tego testu. Podniesienie limitu nie jest poprawką: najpierw pomiar, gdzie idzie czas (import tabel, `generate()`, kolejność plików w projekcie `shared`)
- Pakiet właściciela: tools/osm-import (test), konfiguracja vitest w root

### G-082 Domyślna szerokość jezdni wycina zmapowane chodniki
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: częściowo naprawione (#98: 262 → 131 m); zostaje otwarte do 0 (Zielona, Podwale przy 4,5 m, Łęczyńska przy skrzyżowaniu); przesunięcie jezdni od chodnika jednostronnego: G-113
- Gdzie: Podwale w40052391/w305027452, Staszica w1150131461, w232805965, Zielona w173533827, Łęczyńska w85717509
- Przyczyna: `roadWidth` bez `width`/`lanes` = 6,5/5 m, a `cutSidewalk` usuwa chodnik, którego środek leży na cudzej jezdni
- Propozycja: zwęzić domyślną jezdnię do 2 × (odległość osi od chodnika − pół chodnika), min. 3 m
- Pakiet: tools/osm-import · Test przyjęcia: `sidewalk-under-carriageway` 262 → 0
- Przegląd kuratora (921e44d): UWAGI, T-062/G-112 (zwężenie całej ulicy z próbek przy skrzyżowaniu) i T-063/G-113 (dwukierunkowe poniżej 4,5 m, zwężenie symetryczne); Podwale w305027452 ma 4,3 m, nie 3 m
- Przejście krakowskie-1-0 (12.11): `footway-on-carriageway` 121 na w288178957 (`highway=footway` bez `footway=sidewalk`; Peowiaków 79, Kościuszki 35, Plac Czechowicza 7), niewidoczne, bo chodnik leży nad jezdnią; poprawka przy G-471
- (przejście krakowskie-2-0, 12.11): `sidewalk-under-carriageway` nowe miejsce Dolna Panny Marii w796560163 nad chodnikiem w690581646 (327; -230..-238), 9 próbek; Zielona w173533827 51 próbek (T-046); `footway-on-carriageway` w67508850 na Zielonej (276..285; -23..-29), 31 próbek.
- krakowskie-2-1 (12.11): `sidewalk-under-carriageway` 15 próbek: Zielona w1054482101 pod w173533827 (262..273; -16..-9) 14, w232805935 pod w770589493 (262; 80) 1; `footway-on-carriageway` w67508850 na Zielonej (243..266; -16..-1) 29 próbek (T-046); ciąg dalszy wpisu z krakowskie-2-0.
- podzamcze-0-0 (12.11): `footway-on-carriageway` 188 próbek w 30 kwadratach: w232362926 na bezpasowej w169832249 (652..693; 176..294) 142, w232362941 na w169832249 (639..690; 180..305) 26, w232362922 na Lubartowskiej w263054588 (576..580; 331..342) 13, w173566578 na Kowalskiej w438384687 (668..673; 163..165) 7; ta sama klasa (niepotwierdzone, że ta sama przyczyna dla w169832249).
- nabrzeze-1-0 (12.11): `sidewalk-under-carriageway` 4 kwadraty (16 próbek): chodnik w1159135272 pod w85717509 Łęczyńska (2659; 93) 15 próbek i pod w152220692 (2663; 98) 1; `footway-on-carriageway` ten sam chodnik (2655; 89) 2 próbki.
- nabrzeze-1-1 (12.11): `footway-on-carriageway` 4 kwadraty (23 próbki), Turystyczna w300709307 na w210273910 (2632; 351).
- 12.11 (kurator, przegląd paczki): przyczyna dla w169832249 potwierdzona. Droga `residential`, `oneway=yes`, bez `width`, ma w grze domyślne 6,5 m (±3,2 m), a chodniki w232362926 i w232362941 leżą 2,0–3,6 m i 2,3–5,8 m od osi. Według propozycji G-082 jezdnia ok. 3 m (minimum). T-047 (brak pasa) osobno.

### G-112 Szerokość jezdni z chodnika przy skrzyżowaniu zwęża całą ulicę
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (z przeglądu kuratora G-082) (T-062)
- Ważność: S3 (proponowana; główna ulica Nabrzeża o połowę węższa na 380 m) · Zasięg: Łęczyńska w85717509, Montażowa w40052079, 566 m · Koszt: mały
- Dowód: sonda `topo-g082-probe2.ts`: próbki chodnika z osią na jezdni z typu to 8 z 196 (Łęczyńska) i 21 z 98 (Montażowa), w miejscach, gdzie chodnik skręca do przejścia; wzdłuż reszty oś chodnika 3,6–7,7 m od osi. Po 921e44d 4,1 i 3,6 m dwukierunkowej jezdni zamiast ok. 6–8 m
- Przyczyna: `sidewalkIndex.kerb` (`tools/osm-import/src/generate.ts`) bierze medianę tylko z próbek w zasięgu (`MIN_KERB_SAMPLES` = 5, bez odniesienia do długości ulicy), a `fitToKerb` ustawia jedną szerokość na całą drogę
- Propozycja: dopasowanie tylko wtedy, gdy próbki w zasięgu pokrywają co najmniej 1/3 (lepiej 1/2) próbek ulicy po tej stronie; w pozostałych wycinać chodnik lokalnie albo zwężać tylko odcinek (jak lokalna szerokość w G-090)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `kerb-fit-sparse` (droga z `width:carriageway` z dopasowania, gdzie próbki rozstrzygającej strony < 1/3 próbek ulicy) 2 → 0; `sidewalk-under-carriageway` może wzrosnąć najwyżej o metry przy tych skrzyżowaniach (do policzenia)

### G-113 Dwukierunkowa jezdnia zwężana symetrycznie od chodnika z jednej strony
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (z przeglądu kuratora G-082) (T-063); związane z G-092 (auta na chodniku)
- Ważność: S3 (proponowana; ulice węższe niż w Lublinie, auto 2 m na 1,8 m pół jezdni) · Zasięg: Podwale w40052391 3,6 m, Staszica w1150131461 4,4 m, w232805965 4,7 m (po G-111 także Łęczyńska i Montażowa, jeśli zostaną dopasowane) · Koszt: średni
- Dowód: chodnik zmapowany tylko po jednej stronie (n po stronach [0, 44], [29, 0], [0, 24]); po drugiej asfalt kończy się 1,8–2,4 m od osi, przed terenem posesji, placem budowy albo pasem 4,7 m do budynku (Staszica)
- Przyczyna: `fitToKerb` (`tools/osm-import/src/ground.ts`) daje 2 × kerb wokół osi OSM i to samo minimum 3 m dla dwukierunkowych i jednokierunkowych
- Propozycja: dla ulicy dwukierunkowej minimum 4,5–5 m; gdy ogranicza tylko jedna strona, przesunąć pas jezdni od chodnika (krawędź po wolnej stronie zostaje na szerokości z typu albo do przeszkody), zamiast zwężać ją symetrycznie
- Pakiet właściciela: tools/osm-import (+ packages/sim content/traffic, jeśli oś pasa przestaje być osią OSM)
- Test przyjęcia: kontrola `two-way-fit-narrow` (droga bez `oneway` z dopasowaną szerokością < 4,5 m) 4 → 0 (Podwale 3,6, Montażowa 3,6, Łęczyńska 4,1, Staszica 4,4) bez wzrostu `sidewalk-under-carriageway` i `car-lane-off-road`

### G-192 Uproszczona oś chodnika: auta kilka cm w zmapowanej szerokości
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (1.11, autor G-189)
- Ważność: S4 · Zasięg: `simplifyLine` 0,5 m w imporcie przesuwa oś chodnika do ok. 0,09 m; auta z main (np. taxi (922,53; 430,5) i dwa na Kalinowszczyźnie) wchodzą o kilka cm w szerokość chodnika z OSM; skan ma margines `AXIS_SLACK` 0,1 m
- Poprawka: dokładniejsza oś dla chodników przy pasach postojowych albo odstęp liczony od osi z OSM
- Pakiet właściciela: tools/osm-import, packages/sim

### G-451 Klin gołego terenu między chodnikiem a jezdnią Kościuszki (T-222)
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (7.11, kurator, przegląd G-440)
- Ważność: S4 · Zasięg: zachodni krawężnik x 9–17, z −142…−189, ok. 13 m²; poprawka: lokalnie domknąć jezdnię do krawędzi chodnika; kontrola `kerb-gap-bare` (baza 35 631 próbek 0,25 m); przejście krakowskie-1-0 (12.11): `kerb-gap-bare` 1508 próbek w komórce, m.in. Narutowicza w40051033 (199..217; −197..−188) 62 m² (szczelina 0,6 m), w215824205 (84..94; −269..−262) 37 m² i 33 mniejsze; Peowiaków należy do G-471; krakowskie-2-1 (12.11): `kerb-gap-bare` 71 kwadratów (3097 próbek 0,25 m, szczelina do 2,75 m, 898 próbek > 1 m); skupiska (360..400; 0..80), (400..440; 80..160), (240..280; 80..120).; stare-miasto-0-1 (12.11): `kerb-gap-bare` 26 kwadratów (543 próbki); skupiska (570,150) 75, (460,40) 74, (600,140) 67, (560,150) 65, (580,140) 46, (470,70) 41.; podzamcze-0-0 (12.11): `kerb-gap-bare` 46 kwadratów (629 próbek); skupiska (690; 160) 84, (550; 160) 62, (540; 160) 55, (520; 180) 33, (710; 180) 32, (710; 190) 30.; podzamcze-2-0 (12.11): `kerb-gap-bare` 27 kwadratów (819 próbek); skupiska (1020; 220) 297, (1020; 200) 269, (1020; 240) 130, (940; 340) 25 (pola 20 m, próbki).; podzamcze-2-1 (12.11): `kerb-gap-bare` 62 kwadraty (3811 próbek); skupiska (920; 380) 558, (920; 390) 505, (920; 370) 387, (920; 400) 378, (980; 470) 203, (950; 470) 187.; nabrzeze-0-0 (12.11): `kerb-gap-bare` 10 kwadratów (164 próbki); skupiska (2440,240) 67, (2450,120) 39, (2430,260) 20, (2460,120) 13, (2450,100) 9.; nabrzeze-0-1 (12.11): `kerb-gap-bare` 46 kwadratów (1150 próbek); skupiska (2310,460) 255, (2300,460) 241, (2410,320) 85, (2340,420) 68, (2370,450) 55.; nabrzeze-1-0 (12.11): `kerb-gap-bare` 51 kwadratów (ok. 737 próbek); skupiska (2670,240) 135, (2670,230) 106, (2630,240) 71, (2660,190) 38, (2670,190) 36.; nabrzeze-1-1 (12.11): `kerb-gap-bare` 18 kwadratów (112 próbek); skupiska (2690,430) 16, (2600,340) 14, (2610,340) 13, (2530,280) 12, (2600,330) 8.
- Pakiet właściciela: tools/osm-import (ground)

### G-471 Szczelina przy południowym krawężniku Peowiaków (T-228)
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (7.11, kurator, przegląd G-450)
- Ważność: S4 · Zasięg: x −44…57, 1134 próbki; ta sama klasa co G-451 (`kerb-gap-bare`); przejście krakowskie-1-0 (12.11): dalej na wschód do x 102, `kerb-gap-bare` 73 m² (68..102; −238..−216) i `kerb-strip-bare` 21 (88..109; −238..−222; 1,1–4,8 m). Przyczyna wspólna z `footway-on-carriageway` 79 na w288178957 (T-046): jezdnia +3,25/−4,25 m od osi OSM, a chodnik północny ma oś +3,23 m, chodnik południowy zaczyna się 4,75 m od osi. Prawdziwa jezdnia ma ok. 6,75 m, jej środek leży ok. 1,4 m na południe od osi. Poprawka: `fitToKerb` traktuje równoległy `highway=footway` w zasięgu jak `sidewalk`. Test: `kerb-strip-bare` −21, `footway-on-carriageway` −79; nabrzeze-0-1 (12.11): `kerb-strip-bare` Towarowa w157960322 (2303; 349) i (2304; 349), 2,4..2,5 m gołego pasa za krawężnikiem; ta sama klasa.; nabrzeze-1-0 (12.11): `kerb-strip-bare` Łęczyńska w85717509 (2648; 81), 1,3 m gołego pasa za krawężnikiem; ta sama klasa.; nabrzeze-1-1 (12.11): `kerb-strip-bare` Turystyczna 9 kwadratów (40 próbek): w27473447 (2699; 381) 24 i w210273910 (2647; 343) 16; ta sama klasa.
- Pakiet właściciela: tools/osm-import (ground)

### G-635 Trzy próbki `kerb-fill-wide-estimated` przy nowych skrawkach chodnika na Podzamczu
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, naprawiacz scalenia #409)
- Ważność: S4 · Zasięg: (879,5; 490,5) i (860,5; 497,5): wypełnienia krawężników z #409 łączą się z `PODZAMCZE_AREAS` z main (`DWORZEC_EAST_AREAS`) w dwa małe skrawki chodnika; licznik 3624 → 3627 po scaleniu; podzamcze-2-0 (12.11): `kerb-fill-wide-estimated` 1 próbka: wypełnienie 1,60 m przy (996,1; 292,4), 7,5 m od osi o szacowanej szerokości; inne miejsce niż wpis ((879,5; 490,5), (860,5; 497,5)), ta sama klasa.; podzamcze-2-1 (12.11): `kerb-fill-wide-estimated` 8 kwadratów (1736 próbek) przy skrzyżowaniu Podzamcze/Ruska (1000..1020; 450..470): wypełnienia 2,1..2,6 m, 7,0..7,4 m od osi ulicy o szacowanej szerokości (OSM bez `width`); skupiska (1000; 460) 385, (1000; 450) 382, (1010; 460) 304; ta sama klasa (niepotwierdzone, która droga).; nabrzeze-1-0 (12.11): `kerb-fill-wide-estimated` 6 kwadratów (32 próbki); skupiska (2630,250) 16, (2650,70) 4, (2650,90) 4, (2640,70) 3, (2640,250) 3.
- Pakiet właściciela: tools/osm-import

### G-671 Próg 0,5 m² w `chunkGround` gubi małe wycinki wypełnień krawężnikowych na granicach chunków
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, naprawiacz G-665)
- Ważność: S4 · Zasięg: `tools/osm-import/src/ground.ts` `chunkGround`: wycinki pasm `holed` (wypełnienia chodnika przy krawężniku) poniżej 0,5 m² w chunku są odrzucane; wariant zachowujący je dla wszystkich pasm `holed` dokłada 114 kawałków chodnika i obniża `kerb-gap-bare` o 195, ale podnosi `kerb-fill-wide-estimated` o 15 i daje 22 nowe próbki `kerb-gap-bare` (x≈747, z≈155–160 i (376; −11)), bo wypełnienia G-570 robią się ciągłe; do rozwiązania razem
- Pakiet właściciela: tools/osm-import

### G-674 Północny krawężnik Radziwiłłowskiej przy Placu Litewskim przed trawnikiem OSM
- Status: scalone w klasę G-728 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, kurator przeglądu #437; także na main)
- Ważność: S4 · Zasięg: w914787972 i w331453920, x −87…−40: goły pas 1–2,8 m między północną krawędzią asfaltu (z 119,1–119,7) a trawnikiem w1011367949; ortofoto 2025-04: asfalt do z ≈ 120,3–121,0, dalej trawa; BDOT10k: oś północnej jezdni 117,1 przy x −70, nawierzchnia 7 m; trawnik w OSM 0,3–1,5 m za daleko na północ; poprawka: krawędź jezdni po stronie bez chodnika dociągnąć do `landuse=grass`, gdy ten leży bliżej niż 3 m; kontrola `kerb-strip-bare` (181) spadnie; (krakowskie-2-0): `kerb-strip-bare` Dolna Panny Marii w796560163: 1,3 m (329; -193), 3,8 m (337; -186) gołego pasa za krawężnikiem; ta sama klasa.; krakowskie-2-1 (12.11): `kerb-strip-bare` Zielona w173533827: 1,7..1,8 m gołego pasa za krawężnikiem, 4 próbki (262..265; -11..-9); ta sama klasa (T-063).; podzamcze-0-0 (12.11): `kerb-strip-bare` 4 kwadraty (12 próbek): Lubartowska w263054588 (576..585; 353..359) 2,0..3,9 m, Kowalska w438384687 (711..717; 179..189) 1,2..4,2 m gołego pasa za krawężnikiem; ta sama klasa (T-063).
- Pakiet właściciela: tools/osm-import

### G-003 Zawrót na Alei Tysiąclecia zahacza o skraj chodnika przed targiem
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: przyjęte
- Uzupełnienie (łowca, 2026-10-30): ten sam zawrót biegnie 2,5 m od linii pieszych `targ-deck` pod wiaduktem (758,4, 350,8–353,8), 5 punktów; skan pomija linie scen. Test przyjęcia obejmuje też to.
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: (758, 349), trasa `Aleja Tysiąclecia#80:1/0+…#81:1/1`
- Dowód: skan `car-lane-off-road` = 1.
- Pakiet: `packages/sim` (`traffic.ts`, `uTurn`)

### G-022 Pas aut kończy się przed krótkim łańcuchem tej samej jezdni, który nie dostaje pasa
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: przyjęte (po G-020 i G-021, te same pliki)
- Ważność: S3 · Zasięg: lokalny (6 miejsc, 8 ślepych końców) · Koszt: średni; podzamcze-0-0 (12.11): `lane-dead-end` Lubartowska#38:1 (581; 361), ten sam pas co (588; 379) we wpisie; niepotwierdzone, że ten sam koniec (19 m dalej).; podzamcze-2-0 (12.11): `lane-dead-end` Aleja Unii Lubelskiej#95:0 (1098; 266) i #95:1 (1095; 268) leżą 4–6 m od opisanego końca Aleja Unii Lubelskiej#96 (1099; 272); niepotwierdzone, że ten sam koniec (inny numer pasa). Dodatkowo Lubartowska#14:bt>Aleja Tysiąclecia#80:t (1041; 284), nieopisany; niepotwierdzone, że ten sam mechanizm.; podzamcze-2-1 (12.11): `lane-dead-end` Cerkiewna#90:b (930; 472) to ta sama pętla #90 co we wpisie (Cerkiewna#92 (912; 346) -> pętla #90); niepotwierdzone, że ten sam koniec (126 m dalej).; nabrzeze-0-0 (12.11): `lane-dead-end` Mełgiewska#114:t (2456; 245), nieopisany koniec przy końcu pomostu T-166; niepotwierdzone, że ten sam mechanizm.; nabrzeze-0-1 (12.11): `lane-dead-end` Kalinowszczyzna#131:f (2361; 431) to opisany koniec (2361, 430); nieopisane: Turystyczna#122:0 (2487; 303), Aleja Władysława Andersa#127:0 i #127:t (2399; 284); niepotwierdzone, że ten sam mechanizm.; nabrzeze-1-0 (12.11): `lane-dead-end` Mełgiewska#113:t (2539; 259) i Łęczyńska#120:f (2659; 95), nieopisane końce; niepotwierdzone, że ten sam mechanizm.
- Gdzie: Lubartowska#38:1 (588, 379): dwa pasy jednokierunkowe schodzą w jeden dwukierunkowej (po G-021); Cerkiewna#92 (912, 346) → pętla #90 (44,4 m); Aleja Unii Lubelskiej#96 (1099, 272) → Aleja Tysiąclecia#84 (21 m); Kalinowszczyzna#131 (2361, 430); Łęczyńska#121 (2659, 95); Kapucyńska#10 (150, −160); Kołłątaja#2 / Peowiaków#0 (−100, −169) → Zesłańców Sybiru#5 (35 m)
- Dowód: łowca: koniec łańcucha z pasami dotyka (≤ 8 m) łańcucha aut < 45 m z 0 pasami.
- Przyczyna (przypuszczalna): klucz łączenia w `roads.ts:71` zawiera `oneway`; `MIN_ROUTE` (`traffic.ts:83`) liczony dla łańcucha, nie dla ciągu łańcuchów.
- Pakiet właściciela: packages/sim (`content/lublin/roads.ts`, `content/traffic.ts`)
- Test przyjęcia: kontrola skanu `lane-end-at-laneless-street` daje 0; dziś 8 (bez G-020, po G-021).

### G-024 Jednokierunkowe pasy kończą się przed ulicą dla dostaw (Lubartowska, Kowalska, Świętoduska)
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: przyjęte, decyzja użytkownika ponownie: skręty (opcja B) niemożliwe, w zasięgu 16 m brak ulicy dla aut (najbliższe pasy aut: Lubartowska#37 ok. 100 m, Kowalska#76 56 m, Świętoduska#20 48 m; spotykają je tylko ulice dla dostaw). Zostaje opcja A (dalej ulicą dla dostaw) albo pozostawienie
- Ważność: S3 · Zasięg: lokalny (6 końców) · Koszt: średni; stare-miasto-0-1 (12.11): `lane-dead-end` 2 trafienia to dokładnie opisane końce: Lubartowska#37 (460, 56) (pas z Wacława Bajkowskiego#36:0, trafienie (462; 56)) i Kowalska#76 (568, 160) (trafienie (567; 159)); bez nowych końców.; podzamcze-0-0 (12.11): `lane-dead-end` Kowalska#76:1 (568; 161) to dokładnie opisany koniec Kowalska#76 (568, 160); bez nowych końców tego wpisu. Cztery inne końce komórki: Lubartowska#38:1 (581; 361), Furmańska#77:1 (631; 242), Furmańska#77:0>Cyrulicza#79:1 (555; 277), Furmańska#78:0>Cyrulicza#79:0 (556; 280), niepotwierdzone, że ten sam mechanizm (pas kończy się przed ulicą dla dostaw).
- Gdzie: Lubartowska#37:0/1 (460, 56), Kowalska#76:0/1 (568, 160), Świętoduska#20:0/1 (350, −48)
- Dowód: naprawiacz G-023: oba pasy jadą w tę samą stronę, nie ma pasa powrotnego do zawrotki; zawrotka oznaczałaby jazdę pod prąd (regres G-105) albo czołowe zatory.
- Opcje: A) pasy jadą dalej przez następną ulicę dla dostaw (Kowalska#67 60 m do Furmańskiej#77; Zielona 172 m do Staszica#35; Lubartowska#68 112 m); B) skręty w boczne ulice (G-006).
- Pakiet właściciela: packages/sim (`content/traffic.ts`), ewentualnie `useOf` w `content/lublin`
- Test przyjęcia: `lane-dead-end` spada o 6.
- Decyzja użytkownika 12.11: zostaje jak jest (ruch aut odłożony od 31.10). Ta sama klasa (ślepy koniec pasa jednokierunkowego bez ulicy dla aut w zasięgu skrętu) obejmuje końce znalezione w przejściach komórek 12.11: Lubartowska#38:1 (581; 361), Furmańska#77:1 (631; 242), Furmańska#77:0>Cyrulicza#79:1 (555; 277), Furmańska#78:0>Cyrulicza#79:0 (556; 280) (podzamcze-0-0); Lubartowska#14>Aleja Tysiąclecia#80 (1041; 284) (podzamcze-2-0); Cerkiewna#90:b (930; 472), Podzamcze#107>Ruska#110 (1000; 461) (podzamcze-2-1); Mełgiewska#114:t (2456; 245) (nabrzeze-0-0); Turystyczna#122:0 (2487; 303), Andersa#127 (2399; 284) (nabrzeze-0-1). Bez osobnych zgłoszeń; mechanizm każdego nie był sprawdzany sondą.

### G-025 Istniejące zawrotki na Alei Tysiąclecia wychodzą poza nawierzchnię
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (do potwierdzenia)
- Ważność: S3 (proponowana) · Zasięg: lokalny, trasa główna · Koszt: mały
- Gdzie: Aleja Tysiąclecia #80/#81, zawrotki przy (757,8, 348,5) i (816, 340,6)
- Dowód: naprawiacz G-023: 4–6 próbek co 0,25 m bez żadnej nawierzchni (`surfacesAt` puste). Możliwe, że to znany 1 w `car-lane-off-road`.
- Pakiet właściciela: packages/sim (`content/traffic.ts`, `uTurn`)

### G-037 Pas Andersy kończy się na pasach Mełgiewskiej: auta czekają na siebie
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone; było „w naprawie razem z G-006”, ale G-006 scalono w #47 bez zamknięcia G-037 (1.11: do sprawdzenia, czy blokada nadal występuje; ruch aut odłożony decyzją użytkownika z 31.10)
- Ważność: S3 · Gdzie: ok. (2401, 282) · Dowód: kąt 31°, pojazdy obu tras biorą się nawzajem za „auto przed sobą”, resynchronizacja co ok. 40 m.

### G-074 Ślepe końce pasów po poszerzeniu Krakowskiego (Peowiaków, Kapucyńska, Dolna Panny Marii)
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone do osobnego etapu ADR-0055 (decyzja użytkownika 31.10: włączenia z pierwszeństwem w systemie ruchu; ogólna reguła łączenia ślepych pasów psuje limity czekania). G-052 wchodzi z bazą `lane-dead-end` 45
- Ważność: S3 (proponowana: auta znikają albo stają) · Zasięg: 3 skrzyżowania · Koszt: mały–średni; podzamcze-2-1 (12.11): `lane-dead-end` Podzamcze#107:1>Ruska#110:1 (1000; 461), skrzyżowanie bez skrętu; niepotwierdzone, że ten sam mechanizm.
- Gdzie: Peowiaków (−91, −167): skrzyżowanie trzech ulic, oba wyjazdy zajęte jazdą prosto, jednokierunkowa Peowiaków nie ma skrętu; Kapucyńska (159, −207) i Dolna Panny Marii (336, −185): skrzyżowania T w połowie pasa (znana klasa)
- Dowód: skan `lane-dead-end` na gałęzi G-052: 44 → 45 (dwa stare końce znikają, trzy nowe)
- Pakiet właściciela: packages/sim (traffic-junctions)
- Test przyjęcia: `lane-dead-end` na gałęzi G-052 nie wyższy niż 44

### G-083 Drogi dla aut bez nazwy i łącznice bez pasów ruchu
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone (samochody na później, decyzja użytkownika 31.10); zgłoszone (audyt dróg) (T-047) · Ważność: S3 · Zasięg: 7 dróg bez nazwy + 3 łącznice, ok. 550 m · Koszt: mały–średni
- Przyczyna: `labels.ts` `chunkStreets` wymaga `name`, `STREET_KINDS` nie ma `primary_link`/`secondary_link`/`tertiary_link`
- Uwaga: po dodaniu pasów sprawdzić `lane-dead-end`, `car-road-hole`, `turn-off-road`
- Pakiet: tools/osm-import (+ sim roads.ts klucz łączenia dla dróg bez nazwy) · Test przyjęcia: `car-way-without-lane` 10 → 0

### G-092 Ulice ok. 3–4 m z dwoma pasami: auto zachodzi na chodnik
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone (samochody na później, decyzja użytkownika 31.10); zgłoszone (z naprawy G-082 i G-090)
- Ważność: S3 (proponowana) · Zasięg: wąskie ulice dwukierunkowe (po G-082 m.in. Staszica miejscami, Łęczyńska#120) · Koszt: średni
- Dowód: po stronie pasa mniej niż 2,1 m asfaltu; przy dolnym progu `laneOffset` (1,2 m) pół auta (0,9 m) wychodzi poza jezdnię; test G-090 celowo pomija takie odcinki
- Przyczyna (przypuszczalna): `lanesOf` w `packages/sim/src/content/traffic.ts` zawsze daje dwa pasy ulicy dwukierunkowej, bez względu na szerokość
- Pakiet właściciela: packages/sim (content/traffic)
- Test przyjęcia: kontrola skanu „auto poza jezdnią” (pół szerokości auta od pasa poza `surfacesAt` jezdni) z bazą; ulica węższa niż 2 × 2,1 m dostaje jeden pas albo mijankę

### G-093 Dziura w nawierzchni jezdni Narutowicza
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone (samochody na później, decyzja użytkownika 31.10); zgłoszone (z naprawy G-090)
- Ważność: S4 (proponowana) · Zasięg: lokalny · Koszt: mały
- Gdzie: Narutowicza, ok. 62 m wzdłuż łańcucha, 1,75 m od osi: `surfacesAt` pusty
- Dowód: sonda G-090 (`scratchpad/g090-scan.sh`); pas zwęża się przed dziurą
- Pakiet właściciela: tools/osm-import (ground)
- Test przyjęcia: kontrola `car-road-hole` (albo nowa) wykrywa i spada do 0

### G-133 Pojazdy na stromych ulicach bez pochylenia: dolny koniec odstaje od bruku
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (1.11, naprawiacz G-130); odłożone razem z pracami nad autami
- Z G-190 (1.11): przy poprawce wcielić łatkę `docs/plany/g190-zatoki-przy-ulicach-dostaw.patch` (zatoki pasów postojowych wzdłuż wszystkich ulic, omijanie tras dostawczaków); sonda z łatką i progiem spadku 0,6 m: +6 aut Kowalska x 643..668, +2 Rybna w895572841; też w1517184173 (Ruska, północ, 46 m) pusty przez spadek 0,23–0,43 m; Kowalska x 643..655: chodnik 2,5 m zachodzi 0,25 m na pas
- Ważność: S4 · Zasięg: 8 pojazdów odstaje ponad 0,2 m, najgorzej dostawczak (544.7, 167.7) o 0,44 m; też Plac Zamkowy, (450, 40), (550, 165), (810, 481)
- Przyczyna: pojazdy stoją poziomo (`pitch: 0`), a po G-130 opierają się na najwyższym punkcie nawierzchni pod obrysem
- Poprawka wymaga pochylenia i przechyłu w kontrakcie `Transform`/`SceneryItem` oraz w `VehicleViews` (zmiana kontraktu, ADR); auta jadące mają też y z terenu w środku bez `SURFACE_LIFT`
- Pakiet właściciela: packages/core (kontrakt), packages/sim, packages/engine

### G-524 Złoty hash nie obejmuje ruchu aut
- Status: scalone w klasę G-723 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (8.11, weryfikator #399)
- Ważność: S4 · Zasięg: `determinism.test.ts` liczy hash z `snapshot` (zapis), a pojazdów w zapisie nie ma; test „the traffic leave the golden run as it was” celowo zakłada, że ruch hasha nie zmienia; zmiana tras miasta przeszłaby niezauważona; poprawka: złoty wzorzec przebiegu ruchu (pozycje i id aut po N krokach); przy okazji: `ramp-car-off-lane` sprawdza tylko wierzchołki trasy, nie odcinki
- Pakiet właściciela: packages/sim (testy), tools/glitch-scan

### G-146 `onPassageAxes` i skan przejazdów: słabe przy trasie równoległej do osi
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (1.11, weryfikator G-136); dziś żadna trasa tego nie wyzwala
- Ważność: S4
- Gdzie: `packages/sim/src/content/traffic.ts` `onPassageAxes` przesuwa tylko wierzchołki od 1 m przed wylotem do 1 m za drugim; trasa równoległa do osi, odsunięta o 1–3,5 m z gęstymi wierzchołkami, przeskakuje na oś tuż przed wylotem (narożniki dostawczaka 2,0–4,5 m od osi przy połowie przejazdu 1,7–1,8 m); bez wierzchołka pod sklepieniem nic nie przesuwa. `vehicle-outside-passage` liczy środek plus połowę szerokości, nie narożniki
- Poprawka: dociąć trasę do osi na całej długości przejazdu z płynnym wejściem (wstawić wierzchołki na wylotach); skan liczy narożniki prostokąta pojazdu
- Pakiet właściciela: packages/sim, tools/glitch-scan

### G-153 Skan `furniture-overlap` pomija słupki
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (1.11, weryfikator #124)
- Ważność: S4 · Zasięg: np. stojak (-137.1, -52.2) z bryłą na słupku (-137.9, -53.1)
- Poprawka: słupki w kontroli nakładania brył mebli; bryła stojaka dopasowana do rowerów (dziś hx 1,0 przy rowerach do 0,47 m)
- Pakiet właściciela: tools/glitch-scan, tools/osm-import

### G-176 Skan aut przy krawężniku luźniejszy niż generator
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (1.11, weryfikator #143)
- Ważność: S4 (narzędzie) · Zasięg: `parked-car-multilane-kerb` zwalnia auto w każdym `amenity=parking`, także podziemnym i dachowym, a generator tylko w naziemnych; `parked-car-on-footway` liczy `pedestrian` i `cycleway`, których generator (`footWays`, `clearOfKeptWays`) nie pomija; po #143 `clearOfStops` nie zmienia tabeli (te same auta zdejmuje G-155), więc G-156 pilnuje tylko skan
- Poprawka: wyrównać zbiory dróg i parkingów między skanem a generatorem; test generatora dla przystanku niezależny od G-155
- Pakiet właściciela: tools/glitch-scan, tools/osm-import

### G-223 Test skanu `market-piece-on-crowd-lane` przekracza 20 s przy load ponad 20
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (2.11, weryfikator G-212)
- Ważność: S4 (test, nie gra) · Zasięg: `tools/glitch-scan`, kontrola `market-piece-on-crowd-lane`; sama przy load 15 przechodzi
- Poprawka: pomiar i przyspieszenie (indeks przestrzenny jak w G-200), bez podnoszenia limitu (ADR-0046)
- Pakiet właściciela: tools/glitch-scan

### G-346 Kontrola `deck-slot` nie widzi pomostu powyżej zasięgu stopy
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (5.11, weryfikator PR #293)
- Ważność: S4 (skan) · Zasięg: `deck-slot` porównuje z `groundY`, a postać stoi na ziemi z `reach` = stopa + `STEP_HEIGHT`; upadek pod pomost przy stopniu wyższym niż `STEP_HEIGHT` daje 0; próg 15° w `bridge-fill.ts` (`SIDE_BY_SIDE`) bez testu
- Pakiet właściciela: tools/glitch-scan, tools/osm-import

### G-370 Skan `metro-shaft-open` nie sprawdza ścian pawilonu powyżej ulicy (szkło nad cokołem)
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (6.11, weryfikator #309; luka sprzed etapu 4)
- Ważność: S4 (skan) · Zasięg: wszystkie wejścia metra · Koszt: mały
- Pakiet właściciela: tools/glitch-scan (`metro-entrances.ts`)

### G-657 Skan `walker-on-car-lane` sprawdza tylko wierzchołki tras
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, naprawiacz G-650)
- Ważność: S4 · Zasięg: `tools/glitch-scan/test/glitch-scan.test.ts:606–608` bierze `l.points` zamiast próbek co metr, więc długi odcinek trasy blisko pasa ruchu może umknąć; poprawka: próbkowanie odcinków, nowa baza z przebiegu (wzrost to odsłonięte trafienia, nie regres)
- Pakiet właściciela: tools/glitch-scan

### G-691 Zapadka bazy skanu przepuszcza zawyżoną bazę po scaleniu z innej podstawy
- Status: scalone w klasę G-724 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, naprawiacz G-689)
- Ważność: S4 · Zasięg: `glitch-scan.test.ts` sprawdza tylko „znaleziono ≤ baza”; gałąź liczona na starszej podstawie wnosi bazę wyższą niż stan main po scaleniu (tak było z #453 po #447) i nikt tego nie widzi; poprawka: ostrzeżenie (albo czerwony test w CI na main) przy bazie wyższej niż wynik, przynajmniej dla kontroli-miar ADR-0078; jak z bramką czasu: ostrzeżenie w podsumowaniu CI
- Pakiet właściciela: tools/glitch-scan, .github

### G-222 Reguła wieży z OSM: krawędzie (bok wieży, maszty, wieże różnej wysokości)
- Status: scalone w klasę G-725 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (2.11, weryfikator G-212); dziś bez skutku w mieście
- Ważność: S4 · Zasięg: `tools/osm-import/src/building-towers.ts:59` mierzy od wierzchołków wieży do ścian kościoła (wieża bokiem bliżej niż 10 m zostanie pominięta); `isTowerTags` uznaje każde `tower:type` i `man_made=tower` (maszt albo wieża ciśnień obok kościoła zdjęłaby mu wieże); `towerTips` w skanie sprawdza tylko najwyższy poziom bryły (wieże różnej wysokości ominęłyby `church-tower-off-building`)
- Poprawka: odległość odcinek–odcinek; `tower:type` z listy (bell_tower, church) i bez `man_made=tower` z `tower:type=communication`/`water`; `towerTips` po wszystkich wieżach; testy dla każdego przypadku
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-225 Reguła drogi pod ziemią (G-197) zdejmuje też nawierzchnię nad tunelem i przejazdy bramne
- Status: scalone w klasę G-725 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (2.11, weryfikator G-197); dziś bez skutku dla drzwi
- Ważność: S4 · Zasięg: `tools/osm-import/src/props-doors.ts:234`: odcinek ulicy z chunków pokrywający się w rzucie z drogą pod ziemią przestaje być ulicą; Rynek nad Trasą Podziemną traci 2 odcinki (609,1; −50,9)→(617,9; −48,7), Teodora Gruella w298307007 (przejazd bramny `tunnel=yes`, `layer=-1`, por. G-076) 1 odcinek. Kamienica stojąca tylko od takiego odcinka straciłaby drzwi, a `door-faces-underground` tego nie wykryje. Testy nie łapią mutacji „tylko końce” i `ALONG=0.3`
- Poprawka: odróżniać drogę pod ziemią od nawierzchni po id/nazwie drogi (chunki niosą id OSM?), przejazdy bramne z tagiem `tunnel=yes` krótsze niż ok. 20 m pod budynkiem traktować jak `building_passage`; testy warunku środka i progu
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-704 Podwórza Starego Miasta przy Archikatedrze, Dominikanach, Farze i Podwalu to goła ziemia (T-266, T-268)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, kurator, przegląd stare-miasto-1-0)
- Ważność: S3 (jak G-527) · Zasięg: stare-miasto-1-0, 7 podwórzy, ok. 2500 m² gołego terenu, w tym 1960 m² twardej nawierzchni na ortofoto: (627..666; −107..−63) 768 m², (699..740; −240..−204) 737 m², (610..654; −132..−101) 431 m², (696..716; −121..−88) 351 m², (691..726; −53..−40) 94 m², (654..673; −159..−146) 123 m². Przyczyna jak G-513 i G-527: OSM nie ma obszarów nawierzchni podwórzy. `landuse-bare` ich nie liczy, bo nie leżą w `landuse`. Zrzut `sm10d-kuria-podworze`. Ortofoto do korekt: 2024-06 (2025-04 ma tu przechył 4–5 m); Przejście stare-miasto-1-1 (12.11, kurator): ta sama klasa w sąsiedniej komórce. 6 podwórzy, ok. 1690 m², twarde ok. 1530 m²: (628..681; −40..13) 1091 m², wnętrze kwartału Grodzka–Złota–Archidiakońska, przejazdem do z −49 w stare-miasto-1-0; (747..760; 107..126) 185 m², dziedziniec Domu na Podwalu w598840139 (OSM i NMPT otwarty, LoD2 wypełnia go dachem); (610..626; 65..79) 154 m²; (621..637; 84..97) 132 m²; (719..728; 125..135) 68 m²; (646..657; 116..125) 57 m². Test przyjęcia w stare-miasto-1-1: `bare-enclosed-yard` z otwarciem 1 m 7 → 0, przy czym siódma składowa (701..711; 101..114) to taras przy Zaułku Panasa i znika z G-708.
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077)
- Test przyjęcia: proponowana kontrola `bare-enclosed-yard` (niżej) w komórce 7 → 0, bez nawierzchni na rabatach i trawnikach podwórzy (zielone na 2024-06); Test przyjęcia”: „Kontrola `bare-enclosed-yard` w krakowskie-1-0 (12.11): 17 składowych, 6222 m². Dwie z nich nie są podwórzami: (60..151; −228..−166) 938 m² łączy wąskim pasem front i zaplecze Teatru, a (37..102; −113..−76) 465 m² to pas wzdłuż alejki. Przed liczeniem składowych potrzebny warunek szerokości: otwarcie maski o 1 m i składowa po otwarciu ≥ 50 m². Podwórza `landuse-bare` tej komórki (KP 23, zaplecze Teatru) naprawia G-705

### G-705 Goły teren przy gmachach i sklepach Krakowskiego (krakowskie-1-0): Pedet, Teatr Osterwy, Urszulanki, Narutowicza (T-267)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, kurator, przegląd krakowskie-1-0)
- Ważność: S3 (jak G-513, G-527) · Zasięg: krakowskie-1-0, `landuse-bare` 6144 próbki (1536 m²), z czego ok. 1300 m² do poprawy. Pedet w67508935 (108..142; −161..−98) 340 m²; Teatr w67508958: front (82..155; −229..−190) 218 m², zaplecze (81..154; −224..−183) 208 m²; w177528398 (188..215; −233..−203) 134 m²; Urszulanki r14476826 (157..225; −270..−248) 94 m²; podwórze KP 23 w67499325 (192..218; −40..−20) 144 m²; Narutowicza w40051033 (224..240; −190..−158) ok. 160 m², gdzie szczeliny 3,5–5 m leżą poza `KERB_REACH`. Ortofoto 2025-04 jest tu prawie pionowe (dachy na obrysach LoD2 co do ok. 1 m, przy KP 23 3 m): 76–98% twardej nawierzchni. Zrzuty `k10-b-teatr`, `k10-c-pedet`, `k10-f-narutowicza`. Poza zakresem: deptak przed KP 23 (95 m², T-045/G-081), dobudówka za Teatrem (G-472), pasy do 1 m przy kościele Urszulanek w obrysie LoD2; podzamcze-2-0 (12.11): przedpola 5 / 1263 m² (twarde 77%) w podzamcze-2-0, m.in. (1087..1120; 168..252) 436 m²; ta sama klasa, wpis zbiorczy G-713.
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2025-04, przy KP 23 2024-06)
- Test przyjęcia: `landuse-bare` w krakowskie-1-0 6144 → najwyżej 1000 (zostają deptak T-045 ok. 380 i próbki w obrysach LoD2 ok. 540). Bez nawierzchni na zieleni (ortofoto 2025-04). Baza miasta spada w tym samym commicie

### G-709 Goły teren w krakowskie-2-0: podwórza, przedpola Dolnej Panny Marii i deptaka, szczeliny przy jezdni i dwa budynki bez gry (T-270)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki krakowskie-2-0)
- Ważność: S3 (jak G-704, G-705, G-527) · Zasięg: krakowskie-2-0, goły teren 16083 m²: podwórza 14 / 4655 m² (twarde 80%), przedpola 15 / 7101 m² (twarde 88%), szczeliny przy jezdni > 3 m 11 / 1224 m² (twarde 93%), w obrysie LoD2 1 / 845 m² (twarde 92%); `landuse-bare` 160 kwadratów 10 m w komórce; położenia w T-270. Dwa budynki LoD2 i LoD1 2024 bez budynku gry: 26780F22-118A-DA8A-E053-CC2BA8C01EC0 (386..412; -217..-197), 26780F22-3E04-DA8A-E053-CC2BA8C01EC0 (407..426; -205..-184), 431 m² (klasa G-472); 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell krakowskie-2-0` (sekcje gołego terenu i budynków bez gry), skan `landuse-bare` 160 w komórce; ortofoto 2025-04, przechył (0; 0,75) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-704, G-705: OSM nie ma obszarów nawierzchni podwórzy i przedpoli; szczeliny > `KERB_REACH` poza zasięgiem wypełnień (T-247); dwa budynki LoD2 nie są w OSM
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2025-04, tam gdzie przechył większy 2024-06)
- Test przyjęcia: `landuse-bare` w krakowskie-2-0 160 -> najwyżej wartość z pozostawionym deptakiem T-045; goły teren w klasach podwórza i przedpola w raporcie komórki -> 0 (poza zielenią ortofoto); dwa budynki LoD2 w grze albo uzasadnione pominięcie. Baza skanu spada w tym samym commicie

### G-710 Goły teren w krakowskie-2-1: przedpola przy fasadach i szczeliny przy jezdni (T-271)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki krakowskie-2-1)
- Ważność: S3 (jak G-705, G-709, G-527) · Zasięg: krakowskie-2-1, goły teren 10063 m²: przedpola 13 / 5222 m² (twarde 70%), szczeliny przy jezdni > 3 m 2 / 2780 m² (twarde 66%), podwórza 1 / 85 m², w obrysie LoD2 1 / 169 m² (pawilon T-230, celowy), inne 2 / 143 m²; `landuse-bare` 14 kwadratów 10 m (693 próbki) w komórce; położenia w T-271; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell krakowskie-2-1` (sekcja gołego terenu), skan `landuse-bare` 14 kwadratów w komórce; ortofoto 2024-06, przechył (0,5; 0) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-704, G-705: OSM nie ma obszarów nawierzchni przedpoli; szczeliny > `KERB_REACH` poza zasięgiem wypełnień (T-247); największa szczelina (267..348; 53..125) leży w połowie pod dachami LoD2 z trzech budynków już rozebranych (niepotwierdzone, raport nie podaje ich położenia)
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2024-06)
- Test przyjęcia: `landuse-bare` w krakowskie-2-1 14 kwadratów -> najwyżej wartość z pozostawionymi pasami T-247; goły teren w klasie przedpola w raporcie komórki -> 0 (poza zielenią ortofoto, 39% zieleni przy (350..410; 113..153)). Baza skanu spada w tym samym commicie

### G-711 Goły teren w stare-miasto-0-1: podwórza i przedpola przy Rybnej, Lubartowskiej i Kowalskiej (T-272)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki stare-miasto-0-1)
- Ważność: S3 (jak G-704, G-705, G-527) · Zasięg: stare-miasto-0-1, goły teren 6600 m²: podwórza 7 / 4223 m² (twarde 100%), przedpola 4 / 1344 m² (twarde 100%), szczeliny, obrys LoD2 i inne 0; `landuse-bare` 2 kwadraty 10 m (10 próbek); położenia w T-272; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell stare-miasto-0-1` (sekcja gołego terenu), skan `landuse-bare` 2 kwadraty w komórce; ortofoto 2024-06, przechył (0; 0) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-704, G-705: OSM nie ma obszarów nawierzchni podwórzy i przedpoli; największe podwórze (495..557; 80..150) obejmuje ruinę w232362881 (385 m² w LoD2 i LoD1 2024, T-015), którą import pomija (`SKIP_BUILDING`)
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2024-06)
- Test przyjęcia: goły teren w klasach podwórza i przedpola w raporcie komórki 11 składowych / 5567 m² -> 0 (poza ruiną T-015 do decyzji z G-053); `landuse-bare` w stare-miasto-0-1 2 kwadraty -> 0. Baza skanu spada w tym samym commicie

### G-712 Goły teren w podzamcze-0-0: podwórza, przedpola i szczeliny przy Kowalskiej, Furmańskiej i Alei Tysiąclecia (T-273)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki podzamcze-0-0)
- Ważność: S3 (jak G-704, G-705, G-527) · Zasięg: podzamcze-0-0, goły teren 10945 m²: podwórza 10 / 5958 m² (twarde 89%), przedpola 10 / 1620 m² (twarde 79%), szczeliny przy jezdni > 3 m 2 / 809 m² (twarde 87%), inne 6 / 781 m², w obrysie LoD2 0; `landuse-bare` 72 kwadraty 10 m (7261 próbek) w komórce; położenia w T-273; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell podzamcze-0-0` (sekcja gołego terenu), skan `landuse-bare` 72 kwadraty w komórce; ortofoto 2025-04, przechył (0,25; 0) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-704, G-705: OSM nie ma obszarów nawierzchni podwórzy i przedpoli; szczeliny > `KERB_REACH` poza zasięgiem wypełnień (T-247)
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2025-04)
- Test przyjęcia: `landuse-bare` w podzamcze-0-0 72 kwadraty -> najwyżej wartość z pozostawionymi pasami T-247; goły teren w klasach podwórza i przedpola w raporcie komórki 20 składowych / 7578 m² -> 0 (poza zielenią ortofoto: 83% zieleni przy (645..672; 268..280), 14% przy (536..623; 172..261)). Baza skanu spada w tym samym commicie

### G-713 Goły teren w podzamcze-2-0: przedpola i szczeliny przy wschodnim Wzgórzu Zamkowym, Alei Tysiąclecia i VIVO (T-274)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki podzamcze-2-0)
- Ważność: S3 (jak G-705, G-712, G-527) · Zasięg: podzamcze-2-0, goły teren 7147 m²: przedpola 5 / 1263 m² (twarde 77%), szczeliny przy jezdni > 3 m 16 / 2941 m² (twarde 73%), inne 5 / 1166 m², podwórza 0, w obrysie LoD2 0; `landuse-bare` 62 kwadraty 10 m (7532 próbki) w komórce; położenia w T-274; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell podzamcze-2-0` (sekcja gołego terenu), skan `landuse-bare` 62 kwadraty w komórce; ortofoto 2025-04, przechył (0,25; 0) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-705, G-712: OSM nie ma obszarów nawierzchni przedpoli; szczeliny > `KERB_REACH` poza zasięgiem wypełnień (T-247); część pasa (920..975; 183..263) może być ciągiem G-699/T-265 z podzamcze-1-0 (niepotwierdzone)
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2025-04)
- Test przyjęcia: `landuse-bare` w podzamcze-2-0 62 kwadraty -> najwyżej wartość z pozostawionymi pasami T-247; goły teren w klasie przedpola w raporcie komórki 5 składowych / 1263 m² -> 0 (poza zielenią ortofoto). Baza skanu spada w tym samym commicie

### G-714 Goły teren w podzamcze-2-1: przedpola i szczeliny przy Ruskiej, Podzamczu i Cerkiewnej (T-275)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki podzamcze-2-1)
- Ważność: S3 (reguła przeglądu paczki 12.11: ok. 3 300 m² twardej nawierzchni; wcześniej S4) (S3 jak G-705 dopiero, gdy ortofoto potwierdzi nawierzchnię na przedpolach: twarde tylko 39%, zieleń ok. 70% przy dwóch największych; `landuse-bare` 5 kwadratów) · Zasięg: podzamcze-2-1, goły teren 9543 m²: przedpola 7 / 5009 m² (twarde 39%), szczeliny przy jezdni > 3 m 16 / 1624 m² (twarde 85%), inne 4 / 569 m², podwórza 0, w obrysie LoD2 0; `landuse-bare` 5 kwadratów 10 m (558 próbek, ok. 140 m²) w (1095..1108; 561..580); położenia w T-275; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell podzamcze-2-1` (sekcja gołego terenu), skan `landuse-bare` 5 kwadratów w komórce; ortofoto 2025-04, przechył (0,25; 0) m
- Przyczyna (przypuszczalna): jak G-513, G-527, G-704, G-705: OSM nie ma obszarów nawierzchni przedpoli; szczeliny > `KERB_REACH` poza zasięgiem wypełnień (T-247)
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; nalot 2025-04)
- Test przyjęcia: `landuse-bare` w podzamcze-2-1 5 kwadratów -> 0 poza pasami T-247; goły teren w klasie przedpola w raporcie komórki 7 składowych / 5009 m² -> 0 poza zielenią ortofoto (69..70% zieleni przy (920..1004; 515..580) i (920..1040; 470..537)). Baza skanu spada w tym samym commicie

### G-715 Goły teren w nabrzeze-0-0: szczeliny przy jezdni Mełgiewskiej i bulwaru (T-276)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki nabrzeze-0-0)
- Ważność: S4 (mała powierzchnia, jak G-451; reszta gołego terenu komórki to zieleń) · Zasięg: nabrzeze-0-0, szczeliny przy jezdni > 3 m 3 / 526 m² (twarde 77%); inne 4 / 2177 m² to zieleń ortofoto (92..100%) i nie wchodzi; podwórza, przedpola i obrys LoD2 0; `landuse-bare` 0; położenia w T-276; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell nabrzeze-0-0` (sekcja gołego terenu); skan `kerb-gap-bare` 10 kwadratów (164 próbki) w komórce; przechył nalotów niepewny (3 m² krawędzi LoD2)
- Przyczyna (przypuszczalna): szczeliny > `KERB_REACH` poza zasięgiem wypełnień krawężnikowych (T-247), nawierzchnia pieszych bez obszarów w OSM
- Pakiet właściciela: tools/osm-import (ground, `kerb-widen.ts`)
- Test przyjęcia: szczeliny > 3 m w raporcie komórki 3 składowe / 526 m² -> 0 (poza zielenią ortofoto); `kerb-gap-bare` w nabrzeze-0-0 10 kwadratów -> nie wyższy niż przy pasach T-247. Baza skanu spada w tym samym commicie

### G-716 Goły teren w nabrzeze-0-1: przedpole DPS "Kalina" i szczeliny przy jezdniach Andersa, Towarowej i Kalinowszczyzny (T-277)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki nabrzeze-0-1)
- Ważność: S4 (twarde tylko 23% przedpola i 48% szczelin, reszta zieleń; mniejsze niż G-705) · Zasięg: nabrzeze-0-1, goły teren 6567 m²: przedpola 2 / 1725 m² (twarde 23%), szczeliny przy jezdni > 3 m 8 / 749 m² (twarde 48%), inne 7 / 908 m², podwórza i obrys LoD2 0; `landuse-bare` 0; `kerb-gap-bare` 46 kwadratów (1150 próbek); położenia w T-277; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell nabrzeze-0-1` (sekcja gołego terenu); skan `kerb-gap-bare` 46 kwadratów i `kerb-strip-bare` 2 próbki (Towarowa) w komórce; przechył nalotów niepewny
- Przyczyna (przypuszczalna): jak G-705 i T-247: OSM nie ma obszarów nawierzchni przedpoli, szczeliny > `KERB_REACH` poza zasięgiem wypełnień; część składowych to prawdziwa zieleń (trawa), niepotwierdzone zrzutem
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; ground)
- Test przyjęcia: goły teren w klasie przedpola i szczelin w raporcie komórki 10 składowych / 2474 m² -> 0 (poza zielenią ortofoto); `kerb-strip-bare` w nabrzeze-0-1 2 próbki -> 0. Baza skanu spada w tym samym commicie

### G-717 Goły teren w nabrzeze-1-0: przedpola przy fasadach i szczeliny przy jezdniach Łęczyńskiej i Mełgiewskiej (T-278)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki nabrzeze-1-0)
- Ważność: S3 (jak G-705, G-709, G-527: trzy szczeliny z twardym 90..99%, razem 1027 m²; przedpola w większości zieleń, twarde 15%) · Zasięg: nabrzeze-1-0, goły teren 10164 m²: przedpola 9 / 5935 m² (twarde 15%), szczeliny przy jezdni > 3 m 10 / 1958 m² (twarde 65%), inne 2 / 263 m², podwórza i obrys LoD2 0; `landuse-bare` 54 kwadraty (7023 próbki); `kerb-gap-bare` 51 kwadratów; położenia w T-278; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell nabrzeze-1-0` (sekcja gołego terenu, klasy z nalotu 2024-06); skan `landuse-bare` 54 kwadraty, `kerb-gap-bare` 51 kwadratów (ok. 737 próbek) w komórce; obrysy zgodne z LoD2 (IoU 0,876), więc klasy ortofoto wiarygodne
- Przyczyna (przypuszczalna): jak G-705 i T-247: OSM nie ma obszarów nawierzchni przedpoli, szczeliny > `KERB_REACH` poza zasięgiem wypełnień; część składowych to prawdziwa zieleń (trawa), niepotwierdzone zrzutem
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; ground)
- Test przyjęcia: goły teren w klasie przedpola i szczelin w raporcie komórki 19 składowych / 7893 m² -> 0 (poza zielenią ortofoto); `landuse-bare` w nabrzeze-1-0 54 kwadraty -> nie wyższy niż przy pasach T-247. Baza skanu spada w tym samym commicie

### G-718 Goły teren w nabrzeze-1-1: przedpole przy fasadach i szczeliny przy jezdni Turystycznej (T-279)
- Status: scalone w klasę G-726 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: zgłoszone (12.11, opiekun mapy, raport komórki nabrzeze-1-1)
- Ważność: S3 (jak G-705: przedpole 3104 m² z twardym 44% i pięć szczelin z twardym 55..95%; część składowych to zieleń) · Zasięg: nabrzeze-1-1, goły teren 6779 m²: przedpole 1 / 3104 m² (twarde 44%), szczeliny przy jezdni > 3 m 6 / 1913 m² (twarde 60%), inne 1 / 113 m² (zieleń), podwórza i obrys LoD2 0; `landuse-bare` 48 kwadratów (5823 próbki); `kerb-gap-bare` 18 kwadratów; `kerb-strip-bare` 9 kwadratów (40 próbek, Turystyczna); położenia w T-279; 12.11 (kurator, przegląd paczki): reguła ważności dla wszystkich wpisów gołego terenu komórek jest jedna: S3, gdy twardej nawierzchni ortofoto (jasna + asfalt) w podwórzach, przedpolach i szczelinach jest co najmniej ok. 1000 m², poniżej S4. Do poprawy tylko część twarda; zieleń i próbki pod koronami zostają (ADR-0077 krok 1.1).
- Dowód: `node tools/orto/src/report.ts --cell nabrzeze-1-1` (sekcja gołego terenu, klasy z nalotu 2023-09); skan `landuse-bare` 48 kwadratów i `kerb-strip-bare` 9 kwadratów w komórce; przechył nalotów niepewny (2024-06 odstaje, 5 budynków LoD2)
- Przyczyna (przypuszczalna): jak G-705 i T-247: OSM nie ma obszarów nawierzchni przedpola, szczeliny > `KERB_REACH` poza zasięgiem wypełnień; część składowych to prawdziwa zieleń (trawa), niepotwierdzone zrzutem
- Pakiet właściciela: tools/osm-import (korekty, krok 1.1 ADR-0077; ground)
- Test przyjęcia: goły teren w klasie przedpola i szczelin w raporcie komórki 7 składowych / 5017 m² -> 0 (poza zielenią ortofoto); `kerb-strip-bare` w nabrzeze-1-1 9 kwadratów -> 0. Baza skanu spada w tym samym commicie

### G-096 Narożnik Starego Miasta za brzegiem z = −240 (Pałac Ordynacki, Kuria)
- Status: scalone w klasę G-727 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone: poszerzanie mapy, zawężone po G-556 #414 do uskoku x = 460 i brył za z = −240 (decyzja użytkownika 8.11, `docs/backlog.md`, sekcja „Poszerzanie mapy”; zgłoszone z przeglądu kuratora G-052)
- Ważność: S3 (proponowana) · Zasięg: lokalny, 7 budynków, 2 zabytki · Koszt: średni (prostokąt, ADR-0042, regeneracja)
- Gdzie: x od 460 do 760, z od −240 do −270; T-058
- Przyczyna: `stare-miasto` minZ = −240, a G-052 przesuwa Krakowskie do −270 (uskok gruntu na x = 460)
- Pakiet właściciela: tools/osm-import (decyzja o prostokątach: Architekt, ADR-0042)
- Test przyjęcia: w66335239 i w66293168 w `MAP_CHUNKS`, bez uskoku gruntu na x = 460; propozycja: `stare-miasto` minZ −270 z `zEdges` [−270, −40, 160] (rząd 230 m, identyfikatory chunków bez zmian); kontrola `historic-cut-by-edge` (budynek zabytkowy z obrysem w prostokącie dzielnicy i środkiem poza wszystkimi) 4 → 1 (Pałac Tarłów zostaje, T-057)

### G-680 Probostwo 11: przejazd bramowy bez tagu w OSM
- Status: scalone w klasę G-727 (12.11, porządki rejestru; pełny opis tutaj); wcześniej: odłożone: poszerzanie mapy (12.11, triage G-678; niepotwierdzone)
- Ważność: S4 · Zasięg: w444375185 × w252541795 (`service=driveway`, 12 m w budynku, bez `tunnel`), (468; 508), poza Podzamczem (x < 520); przy poszerzeniu mapy sprawdzić na ortofoto i ewentualnie korekta `tunnel=building_passage` w `corrections.ts`; tamże rozszerzenie `added-solid-over-way` na budynki z OSM (filtry: `layer<0`, dziury multipolygonu, `SKIP_BUILDING`/`belowGround`/`MIN_AREA`, poza chunkami; dziś po filtrach 0)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-510 Auta rampy P−1 jadą osią Bajkowskiego i Lubartowskiej, a auta ruchu przez nie przejeżdżają
- Status: naprawiony w #399 (8.11, 30c4950: auta rampy P−1 w ruchu symulacji, kontrola `ramp-car-off-lane`; porządki rejestru 12.11); wcześniej: zgłoszone (8.11, kurator przeglądu #382)
- Ważność: S4 · Zasięg: `parking-traffic.ts`: `IN_WAY`/`OUT_WAY` na osi jezdni (np. (407,5; −16,5)), a ruch symulacji ma na Bajkowskiego dwa pasy ±1,6 m; auto szerokości ok. 1,8 m zachodzi na oba, jedzie 2,5 m/s wobec 8 m/s ruchu, bez bryły (G-492); skręt w lewo powinien iść z lewego pasa (`turn:lanes=left|right`); pas wjazdu w `TRAFFIC_ROUTES` sim na osobny PR ze złotym hashem; kontrola `ramp-car-off-lane` (baza dziś 9 punktów)
- Pakiet właściciela: packages/engine (renderer), packages/sim (G-492)

### G-703 Schody przycięte brzegiem mapy: ostatnia podstopnica do y 0 za brzegiem (ściana do 23,7 m)
- Status: naprawiony w #463 (12.11, 89d635e; ściany 20–24 m → ≤ 0,12 m, `steps-riser-tall` 6 → 1, jedna funkcja brzegu `onMapEdge` dla renderera i skanu)
- Ważność: S3 (pionowa szara ściana 20 m, widoczna z ulicy i znad dachów) · Zasięg: 5 z 6 trafień `steps-riser-tall` w mieście. Stare Miasto: w481462067 (760; −210) 20,03 m i w888479969 (760; −148) 5,63 m. Podzamcze: (1090–1092; 160) 23,70 m (2 pasy). Nabrzeże: (2658; 60) 18,21 m. `groundY` poza chunkami zwraca 0 (`terrain.ts`), a `planSteps` dla pasa przyciętego do brzegu bierze wysokość tuż za brzegiem. Zrzuty `sm10d-schody-210`, `sm10d-kuria-podworze`
- Pakiet właściciela: packages/engine/src/renderer/mapcity (`steps-plan`), ewentualnie tools/osm-import (przycięcie pasa schodów odrobinę przed brzegiem) albo `groundY` za brzegiem z wysokością brzegu
- Test przyjęcia: `steps-riser-tall` 6 → 1 (zostaje G-686 przy (732; 151)); pas schodów przy x = 760 kończy się na wysokości terenu brzegu (−20,1 i −6,3)

### G-707 Pas schodów na szwie chunków może nie przebudować się po wczytaniu sąsiada
- Status: zamknięty (12.11): przy weryfikacji #463 `MapCells.touch` przebudowuje komórkę po wczytaniu sąsiada, siatka jak przy obu wczytanych od razu
- Ważność: S4 · Zasięg: przy strumieniowaniu `TerrainEntries.heightAt` zwraca null na wewnętrznym szwie, gdy sąsiedni chunk nie jest wczytany; komórka podłoża z pasem przy szwie może zostać zbudowana jak przy brzegu mapy i nie przebudować się po wczytaniu sąsiada; do sprawdzenia sondą strumieniowania
- Pakiet właściciela: packages/engine/src/renderer/mapcity

### G-694 Ganger czekający na plan objazdu stoi w miejscu
- Status: naprawiony w #461 (12.11, e4f7741; postój 204 → 5 kroków, weryfikacja przyjęta; reszta w G-701)
- Ważność: S3 · Zasięg: po #455 (G-643) ganger bez starej drogi czeka na swój plan w kolejce: przy N różnych celach do ok. 13·N kroków (3,4 s przy 18 pościgach, 5,3 s przy liderach rozrzuconych do 60 m; na main do 16 kroków); poprawka: w czasie czekania ruch w stronę celu (krok w bok przy przeszkodzie, jak przy odklejaniu), priorytet w kolejce dla gangera bez żadnej drogi; także `planChase` z `{ chase: made }` nie zeruje własnego `chaseNext`
- Pakiet właściciela: packages/sim (systems/ai)

### G-639 Płaska bryła na wysokości LoD1 przy stromym dachu wypada na kalenicy
- Status: naprawiony (PR #459, 8c653c0; ADR-0077 krok 4: 80 budynków z dachem z LoD2; kurator PRZYJĘTE w rundzie 2; dalej G-695, G-696, G-698)
- Ważność: S3 · Zasięg: budynki bez tagów dachu stoją płasko na wysokości LoD1, a przy stromym dachu LoD1 leży prawie na kalenicy; np. Pałac Parysów w66330695 w grze 18,1 m i 5 rzędów okien, w LoD2 okap 10,7 m i kalenica 18,2 m (przed zmianą 11,1 m); ok. 59 budynków (płaski dach w grze, dach LoD2 > 4 m, okap gry > 3 m nad okapem LoD2; liczba przybliżona, okap LoD2 bywa okapem przybudówki); poprawka: gdy LoD2 ma okap i kalenicę, a OSM nie ma tagów dachu, okap i dach z LoD2; kontrola `flat-over-lod2-roof` (baza ok. 59); luka pokrewna: `church-over-nmpt` nie wykrywa kościoła za niskiego
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-697 Goły teren przed wyjściem A metra „Plac Zamkowy”
- Status: odrzucone, duplikat G-365 (12.11, kurator, przegląd podzamcze-1-0): przed otworem pawilonu A jest rabata (T-158), nie nawierzchnia; nie brukować
- Ważność: S4 · Zasięg: (721,0–723,5; 289,8–292,6), ok. 6,8 m²; `metro-exit-bare` = 27 (cała baza miasta, wpisu G nie było); front pawilonu (x 720,2–723,8, z 282,4–289,6) poza pierścieniami nawierzchni, kostka kończy się na z 289,0; ortofoto 2025-04: jasna nawierzchnia; ręczny plac z G-332 obejmuje tylko wyjście B; test przyjęcia: `metro-exit-bare` 27 → 0
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)

### G-689 Bazy `ground-strip-overlap` i `ground-strip-gap` nieaktualne albo niedeterministyczne
- Status: naprawiony (PR #458, 56a13cb; kontrole deterministyczne, baza z #453 liczona sprzed #447)
- Ważność: S4 · Zasięg: `GLITCH_BASELINE=update` na main (389e0aa) daje `ground-strip-overlap` 93 727 → 93 726 i `ground-strip-gap` 4 105 → 4 100 bez zmiany nawierzchni; ustalić, czy zmieniły je scalenia po #453 (np. #454), czy kontrola zależy od kolejności; jeśli niedeterministyczna, ustalić przyczynę (zaokrąglenia rastra, kolejność kawałków)
- Pakiet właściciela: tools/glitch-scan

### G-643 Budowa rastra i pola okna `wide` w jednym kroku symulacji
- Status: naprawiony (PR #455, 503bff0; weryfikator PRZYJĘTE; czekanie na plan w tłumie: G-694; decyzja użytkownika 12.11: scalić, poprawić osobno)
- Ważność: S3 · Zasięg: nowy plan objazdu w oknie `wide` buduje pole ok. 15 ms, a przy zmianie komórki 32 m także raster ok. 37 ms w jednym kroku (budżet ADR-0043: 4 ms); przy jednym odciętym gangerze w pościgu za biegnącym graczem przestój 15–50 ms co 1,5–2 s; poprawka: budowa rozłożona na kilka kroków (ganger idzie starą drogą do gotowego planu)
- Pakiet właściciela: packages/sim (systems/ai)

### G-684 Fałszywy alarm `levels-tag-lost` na Bramie Krakowskiej
- Status: naprawiony (PR #456, 4c3b230)
- Ważność: S4 · Zasięg: r7224409 (473; −91): „2 storeys of building:levels=5”; obrys ma `height` 10 m i części `building:part` (wieża 5 kond., przedbramie 2 kond., T-007 rozwiązane); kontrola liczy obrys bez części; poprawka: wyjątek dla budynków z częściami, baza 4 → 3
- Pakiet właściciela: tools/glitch-scan

### G-685 Raport ortofoto liczy bariery z tabeli mebli zamiast z `chunk.barriers`
- Status: naprawiony (PR #457, 1af1024)
- Ważność: S4 (narzędzie, nie gra) · Zasięg: `tools/orto/src/barriers.ts` (`barrierReport`, `game` i `notDrawn`). W stare-miasto-0-0 raport podaje 9 linii „nierysowanych” (np. mur miejski w609951474), a wszystkie są w `stare-miasto.generated.ts` (`barriers`) i w grze (ADR-0077 p. 4). Komentarz modułu („the game draws none of them”) jest nieaktualny.
- Pakiet właściciela: tools/orto
- Test przyjęcia: raport dla stare-miasto-0-0 ma `notDrawn` 0 (bariery z `MAP_CHUNKS[].barriers`)

### G-677 Kontrola skanu: ręczna bryła nad drogą z OSM
- Status: naprawiony (PR #452, 2513ea4)
- Ważność: S4 · Zasięg: brak kontroli, która łapie ręczny obszar `ADDED_AREAS` z `building=*`, którego pierścień (także poza mapą) przecina `highway=*` bez `tunnel` ani `covered`; dziś 1 przypadek: `T-261/garaz-vivo` zamyka schody w376043570 i chodnik w295849313 (wejście do VIVO pod dachem garażu, x 1121–1146, poza mapą, ukryte przycięciem na x = 1120); kontrola `added-solid-over-way` z bazą 1 i wyjątkiem z odsyłaczem do topografii do czasu poszerzenia mapy
- Pakiet właściciela: tools/glitch-scan

### G-675 Przeskok oznakowania na styku zwężonych kawałków jezdni
- Status: naprawiony (PR #454, 389e0aa)
- Ważność: S4 · Zasięg: Radziwiłłowska przy x −66 (`fitLanes`, #437): linia środkowa skacze z 113,7 na 112,9, linia między pasami z 116,6 na 116,2; w rzeczywistości linia środkowa ciągła na z ≈ 114,0–114,5 (w grze 112,9–113,7, wcześniej na main 112,2–113,2); kontrola `marking-step` (skok > 0,3 m na wspólnym węźle kawałków jednej ulicy), baza ≥ 2
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-678 Budynki z OSM przykrywają drogi bez `covered` ani `tunnel`
- Status: odrzucone (12.11, triage łowcy: 16 z 857 to fałszywe alarmy sondy: 4 drogi `layer=-1` pod garażami, 4 dziedzińce i otwór bramy w multipolygonach, VIVO już prowadzone, 5 budynków bez bryły w grze albo poza mapą; żadna droga nie wchodzi w ścianę; skan `lane-in-building`, `passage-blocked`, `building-underground-solid` na 0)
- Ważność: S4 · Zasięg: sonda: 16 z 857 budynków OSM w mapie przykrywa linię `highway=*` bez `tunnel`/`covered`, głównie `service` przez przejazdy bramowe; garaż w173070505 przykrywa 11 dróg wejścia do VIVO (poza grą od G-600); w grze droga może wchodzić w ścianę zamiast przejazdu; do sprawdzenia, które to przejazdy (`tunnel=building_passage`) brakujące w OSM, i rozszerzenia kontroli `added-solid-over-way` na budynki z OSM
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-662 Trójkąt garażu VIVO nad ziemią bez bryły
- Status: naprawiony (PR #447, de64f3e; kurator PRZYJĘTE, 11 m z cienia, niepewność 10–11,4 m)
- Ważność: S3 · Zasięg: w173070505, x 1105,8–1120, z 228–239,7: na trzech nalotach ortofoto dach z sedum i świetlikami ok. 5–10 m nad chodnikiem (cień do z 244–251), w grze trawnik na poziomie gruntu; G-600 usunął całą bryłę garażu; poprawka: niska bryła o wysokości dachu w miejsce trawników T-258 i G-647
- Pakiet właściciela: tools/osm-import

### G-655 Jezdnia z tagiem `lanes` nie jest dociągana do osobno zmapowanego chodnika
- Status: naprawiony (PR #437, 59daf02)
- Ważność: S3 · Zasięg: `fitToKerb` (`tools/osm-import/src/ground.ts:123–126`, `|| Number(t.lanes) > 0) return t;`) pomija ulice z `lanes`; przy `sidewalk=separate` `roadWidth` = `lanes × 3,25`, np. Radziwiłłowska `lanes=3` (w331453920, w356402586, w914787972) 9,75 m, więc jezdnia i zewnętrzny pas ruchu zachodzą na chodnik (pas `footway` ma nawierzchnię „road” i „footway” naraz); po dociągnięciu oś pasa ok. 4 m od płotów w232805994 i w232805996, co odblokowuje G-650; zmiana całego miasta z regeneracją i przeglądem kuratora; zmierzyć czas `generate`
- Pakiet właściciela: tools/osm-import

### G-672 Klasyfikator pokrycia liczy korony drzew jako zieleń pod nimi
- Status: naprawiony (PR #446, bbb5a80)
- Ważność: S4 · Zasięg: `tools/orto` uśrednia nadmiar zieleni z trzech nalotów, więc dwa letnie (2023-09, 2024-06) zawyżają zieleń pod koronami; np. T-246/ruska-a 61% przy 2% na nalocie bez liści 2025-04; propozycja: kostka liczy się jako „na zieleni” tylko przy zieleni także na nalocie 2025-04 (np. ≥ 20%), próg sprawdzić na trawnikach z `truth.ts` (w kwietniu część trawników brązowa)
- Pakiet właściciela: tools/orto, tools/glitch-scan

### G-644 Kilkanaście pościgów naraz przepełnia pamięć rastrów okna `near`
- Status: naprawiony (PR #439, cfd7d3e; weryfikator PRZYJĘTE w rundzie 2: 134 warianty jak main, 0 przebudów rastrów po rozruchu, 18 pościgów mediana 0,8 ms)
- Ważność: S3 · Zasięg: odcięty ganger z planem `wide` nadal co krok pyta okno `near` przez `head(to)` (`ganger-walk.ts:191`); przy ok. 12 pościgach z różnymi celami pamięć `near` (8 rastrów) wypada bez końca: mediana 31,6 ms na krok, 600/600 kroków > 16 ms (main w tym scenariuszu 0,39 ms, 163 kroki > 16 ms tylko na starcie); poprawka: ganger z ważnym planem `wide` nie pyta `near`, albo klucz `near` niezależny od `from`
- Pakiet właściciela: packages/sim (systems/ai)

### G-667 Trawnik `T-245/trawnik-3-maja-klinika` leży na chodniku
- Status: naprawiony (PR #444, f7a18f0; kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: Krakowskie, x −95…−92, z 131–155, 49 m², zieleń 2%: jasny chodnik 3 Maja ze słupkami i latarniami, zieleń w pasach przy x −97 i x −91; poprawka: trawnik na pasy zieleni albo kostka; kryterium zieleń ≥ 55%; wiersz T-245 do uzupełnienia o ten trawnik jako otwarty
- Pakiet właściciela: tools/osm-import

### G-664 Zieleń z `layer>0` ukrywa gołą ziemię przed skanem `landuse-bare`
- Status: naprawiony (PR #443, e4189a1; landuse-bare 69019 → 69214, odsłonięty pas G-661)
- Ważność: S4 · Zasięg: `landuse-bare` pomija punkty w obrysie trawnika z mapy, także trawnika na dachu (r11978659), więc goły pas z G-661 nie zmienił bazy 69019; poprawka: zieleń z `layer>0` albo `location=roof` nie zwalnia próbek, nowa baza z przebiegu
- Pakiet właściciela: tools/glitch-scan

### G-670 Kontrola `added-grass-off-green` bez listy wyjątków celowych i bez lustra dla kostki
- Status: naprawiony (PR #441, 7cd9adb)
- Ważność: S4 · Zasięg: baza 10 liczy też celowe trawniki T-241 (`trawnik-zachod`, `trawnik-wschod`, `trawnik-bajkowskiego`, plan inwestora ADR-0074) i błędy klasyfikatora (`T-243/ck-zachod-trawnik`, `T-245/rabata-kolegium-poludnie`): lista wyjątków z odsyłaczem T-NNN, baza 10 → 5; nowa kontrola `added-paving-on-green` (ręczna kostka z zielenią ≥ 50%, kandydaci `T-245/zn2-wschod-trawnik` 71%, `zn2-wschod-srodek` 40%); do sprawdzenia też pas zieleni ok. 22 m² pod `podworze-litevski` (x −194,5…−192, z 28–39)
- Pakiet właściciela: tools/glitch-scan

### G-660 `save-load-micro-body` przekracza 20 s pod obciążeniem
- Status: naprawiony (PR #442, a07ac75)
- Ważność: S4 · Zasięg: `packages/sim/test/save-load-micro-body.test.ts` „won, knocked out…” (G-242) przekroczył limit 20 s przy load 11–13 na 4 rdzeniach; kandydat na test niestabilny; najpierw pomiar przyczyny, limitu nie podnosimy (ADR-0046)
- Pakiet właściciela: packages/sim

### G-665 Szczelina między kawałkami trawnika na garażu VIVO
- Status: naprawiony (PR #440, e90590b; kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: próbka (1119,75; 238,75), 0,057 m wewnątrz krawędzi garażu w173070505, w pasie ok. 0,1–0,2 m² między kawałkami trawnika z `groundRaisedGreen` (G-647, #436); test G-600 „leaves none of the garage's outline past the mall bare” pada po poprawce skanu G-664; przyczyna prawdopodobnie w cięciu po częściach wypukłych albo przycięciu do granicy chunku x = 1120
- Pakiet właściciela: tools/osm-import

### G-627 Ręczne trawniki T-245 leżą częściowo na nawierzchni
- Status: naprawiony (PR #438, 3503ce7; kurator PRZYJĘTE)
- Ważność: S3 · Zasięg: `LITEVSKI_GREEN` i `SCHOOL_GREEN` w `tools/osm-import/src/corrections-zn.ts` (runda 2 #405) kładą trawę na asfalcie i kostce: pas x −201…−197, z 27–45 (54 m², zieleń 13%) i pas wzdłuż w80139555 do Cichej 4 (104 m², zieleń 4%); krakowskie-0-1; poprawka wg ADR-0077: trawa tylko na płatach zieleni z nakładki ortofoto (domknięcie 1 m, płat od 4 m²), reszta kostką jak T-243; kryterium: trawnik Litevski ≥ 70% zieleni, szkoły ≥ 55%, nowa kostka ≤ 15%; `cover-truth.test.ts` próg 0,55 → 0,7 (trawniki kuratora są prawdą klasyfikatora); nowa kontrola skanu `added-grass-off-green` (ręczne trawniki z zielenią < 50%: 11 z 20, 1 133 m²; do sprawdzenia też T-241 trawnik-wschod, trawnik-bajkowskiego, T-245 trawnik-3-maja-klinika, rabaty przy Collegium, T-246 trawnik-nadstawna-3)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-654 Trasa placu `krakowskie-2-0-square-1` przecina samą siebie
- Status: naprawiony (PR #433, aa534cb)
- Ważność: S4 · Zasięg: przy (368; −223) odcinki 0×3 i 0×5 trasy się przecinają, także na main; test samoprzecięć w `crowd-square-barriers.test.ts` (#428) pomija tę trasę; po poprawce wyjątek z testu do usunięcia
- Pakiet właściciela: packages/sim (tłum)

### G-647 Trawnik na dachu VIVO rysowany na ziemi
- Status: naprawiony (PR #436, 3157e23)
- Ważność: S4 · Zasięg: trawnik r11978659 (`landuse=grass`, `layer=4`) to zieleń na dachu VIVO, a import kładzie go na ziemi pod budynkiem i na pasie nad jezdnią na północy (z 240–244, na ortofoto asfalt); część poza VIVO (x 1112–1120, z 230–239) to strop garażu ze świetlikami i zielenią, trawa tam zostaje; goła ziemia przy zachodniej ścianie (x 1100–1105, z 225–242, na ortofoto kostka chodnika i pas zieleni) do reguły gołej ziemi z ortofoto (ADR-0077 krok 1.1)
- Pakiet właściciela: tools/osm-import

### G-625 Ganger staje przy długim płocie albo murze, gdy w oknie sterowania nie ma drogi
- Status: naprawiony (PR #426, 5888292)
- Ważność: S3 · Zasięg: `planDetour` (`steering.ts`) zwraca „off-field”, gdy w oknie 80 m nie ma objazdu; ganger dochodzi do przeszkody i stoi, gracz za nią bezpieczny (sonda 30 s: 0 strzałów); np. płot (11,83; −251,22), mur 3 m (214; −28,13); bariery z #418 uwidaczniają to w wielu miejscach; test `barrier-ai.test.ts` („moved > 1”) przeszedłby też z gangerem stojącym przy płocie; poprawka: dłuższy objazd (nawigacja po grafie poziomu albo większe okno), a gdy drogi nie ma, przejście do osłony lub szukania
- Pakiet właściciela: packages/sim (systems/ai, steering)

### G-651 `belowGround` zdjęłoby budynek naziemny z `level=-1` i piętrami nad ziemią
- Status: naprawiony (PR #432, f0cad0b)
- Ważność: S4 · Zasięg: `tools/osm-import/src/building-tags.ts` `belowGround`: `level=-1` przy `building:levels=3`, `height=20` albo `roof:levels=1` daje `true`, więc budynek naziemny zniknąłby; w danych dziś takiego nie ma, ryzyko na przyszłość; poprawka: budynek z dodatnimi piętrami lub wysokością nie jest podziemny
- Pakiet właściciela: tools/osm-import

### G-646 Skan `market-pieces` ma własną regułę podziemia
- Status: naprawiony (PR #431, 71841c5)
- Ważność: S4 · Zasięg: `tools/glitch-scan/test/market-pieces.ts:96` `const isBuilding = (t: Tags): boolean => t.building !== undefined && t.building !== "roof" && t.location !== "underground" && Number(t.layer ?? 0) >= 0;`: garaż z `level=-2`, `layer=2` liczy jako budynek, a samo `layer<0` (budynek pod wiaduktem) jako podziemie; do ujednolicenia z `belowGround` (G-600)
- Pakiet właściciela: tools/glitch-scan

### G-601 Budynki na brzegu mapy z domyślną wysokością niezgodną z NMPT
- Status: naprawiony (PR #429, e8bbea5)
- Ważność: S4 · Zasięg: Cicha 6 w grze ok. 15 m przy ok. 7 m w rzeczywistości, Cicha 8 ok. 11,2 m przy ok. 17,5 m, XVI LO ok. 6 m za niskie, Pałac Ordynacki bez dachu spadzistego (jak G-122), narożnik Cichej 5 do sprawdzenia; T-250; także VIVO r5601275: 11,1 m z `building:levels=3` w relacji, LoD1 17,2 m (po scaleniu heights sprawdzić, że LoD1 trafia do VIVO, nie do zdjętego garażu w173070505)
- Pakiet właściciela: tools/osm-import

### G-629 Na skarpie cokół NMT połyka kondygnacje z tagu (Kowalska)
- Status: naprawiony (PR #429, e8bbea5)
- Ważność: S3 · Zasięg: reguła `MIN_STOREY` w `lod1-heights.ts` liczy ściany od wierzchu cokołu; przy cokole 9–12 m Kowalska 7 spada z 4 kondygnacji do 1, Kowalska 9, 11, 13 z 3 do 1, od ulicy ślepy mur z jednym rzędem okien; 15 budynków (T-252); poprawka: kondygnacje z tagu zostają, gdy `height ≥ levels × 2,6`, cokół do `height − levels × STOREY`
- Pakiet właściciela: tools/osm-import

### G-631 Trybunał Koronny i Teatr Osterwy poniżej LoD1, Trybunał niższy od kamienic Rynku
- Status: naprawiony (PR #429, e8bbea5)
- Ważność: S3 · Zasięg: oba w `LOD1_LANDMARKS` zostają przy starych wysokościach; Trybunał okap 11,4 m wobec LoD1 17,5 m i LoD2 ok. 16,4 m, po zmianie kamienice Rynku mają okapy 4–8 m wyżej (odwrócona relacja); Teatr 16,3 wobec 19,5 m (T-254); poprawka: korekta w `TAG_CORRECTIONS` zgodna z LoD1 i NMPT; kontrola `landmark-vs-lod1` (baza 3 z Klasztorem Dominikanów, G-633)
- Pakiet właściciela: tools/osm-import

### G-632 Wyjątek `historic` wyjmuje z LoD1 pałace spoza listy punktów orientacyjnych
- Status: naprawiony (PR #429, e8bbea5)
- Ważność: S3 · Zasięg: `use === "historic"` w `lod1Exempt`: Pałac Zylbera 10,1 m wobec LoD1 19,4 m (okap LoD2 17,7), Pałac Parysów 11,1 wobec 18,1, Złota 3, Rynek 11, Pałac Pawęczkowskiego, DPS im. Michelisowej (T-255); poprawka: usunąć ten warunek, punkty orientacyjne mają własną listę; kontrola `height-vs-lod1` z historic (baza 10)
- Pakiet właściciela: tools/osm-import

### G-600 Podwójna bryła VIVO: garaż podziemny `level=-2` rysowany jako budynek
- Status: naprawiony (PR #427, a6cef32)
- Ważność: S3 · Zasięg: w173070505 (`building=yes`, `level=-2`, `layer=2`) ma prawie ten sam obrys co VIVO r5601275; po G-556 obie bryły wracają przycięte, nakładają się na 1732 m², dachy dzieli 0,1 m (y −12,5 i −12,6), ryzyko migotania; Podzamcze x 1088–1120, z 160–240; poprawka: pomijać w imporcie budynki, których wszystkie `level` są ujemne (jak `location=underground`); garaż wystaje poza VIVO, więc po usunięciu odsłania ok. 149 próbek gołej ziemi (do wyłożenia według ortofoto); skan: ta sama reguła w `edge-buildings.ts` i `building-underground-solid`, nowa kontrola `building-duplicate` (nakładanie > 50% pola mniejszego, bez `building:part`)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-613 Trasy tłumu przy Podwalu biegną po linii muru oporowego zamiast osią chodnika
- Status: naprawione w #428 (12.11; `offBarriers` odsuwa trasy placów 1 m od barier wzdłuż, `unloop`; mur w67626198 179/183 m)
- Ważność: S3 · Zasięg: trasy `stare-miasto-1-0-square-0` i `stare-miasto-1-1-square-0` idą w medianie 0,5 m od muru w67626198, a oś chodnika w56965511 jest 0,65–1,95 m od muru (zwykle 1,7 m); przez to 61 m dwumetrowego muru skarpy pod Archikatedrą wycięte (x 673–693, 701–705, 731–743, 753–760 przy z −200…−161 i x 745–760 przy z −15…12); kryterium: trasy co najmniej 1,0 m od muru i mur w grze ponad 170 z 183 m; T-251
- Pakiet właściciela: packages/sim (tłum), tools/osm-import

### G-626 Piesi tłumu wchodzą w bariery biegnące wzdłuż ich trasy
- Status: naprawione w #428 razem z G-613 (12.11; `CROWD_LINE` 0,70 m, `barrier-on-crowd-lane` 0, `barrier-parallel-cut` 15 → 12)
- Ważność: S4 · Zasięg: `barrier-room.ts` (`CROWD_LINE` 0,3 m) przy pieszych idących 0,28 m od linii trasy bez kolizji z bryłami; 45 kawałków, 149 m (21 płotów, 7 żywopłotów, 1 mur, 16 murów oporowych), najgłębiej ponad 0,2 m, np. płot (729,5; 93,0); skan `barrier-on-crowd-lane` ma próg `ALONG` 0,2 m zamiast 0,58 m; łączy się z G-613 (trasy tłumu z dala od barier)
- Pakiet właściciela: packages/sim (tłum), tools/glitch-scan

### G-522 Klinowe szczeliny bez nawierzchni między jezdnią a chodnikiem Krakowskiego
- Status: naprawione: krok 1 w #400, krok 2 w #409 (12.11; reguła `kerbFills` z indeksem `RingBins`, `kerb-gap-bare` 103 204 → 29 702; budżet reference 199/85 z wpisem w ADR-0046; T-247)
- Ważność: S3 · Zasięg: (−120,5..−114; 54,5..101) 128 m², (−104,5..−102,5; −6,5..13) 48 m², (−121,5..−120,5; 74,5..100,5) 27 m², także części nieliczone skanem; zrzuty `kp-strip-g`, `s-strip-l`, `wedge`; przyczyna: jezdnia i chodnik się nie schodzą; propozycja `kerb-gap-bare` z przeglądu G-440 (baza ok. 35 631 próbek 0,25 m w mieście)
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-570 Wypełnienie G-522 kładzie chodnik na pasach postojowych, zatokach i pasie ruchu
- Status: naprawione w #409 (12.11; asfalt jako osobne kawałki jezdni, kurator runda 3 ZGODNE)
- Ważność: S3 · Zasięg: 12 z 19 miejsc ortofoto, ok. 63% z 5 855 m² wypełnień przy ulicach z `lanes`; krawężnik 1–3 m wewnątrz prawdziwej jezdni (Ruska, Kapucyńska, Niecała, Peowiaków, Lubartowska przy przystanku Brama Krakowska 01, Unii Lubelskiej, Turystyczna, 3 Maja, Dolna Panny Marii, Zesłańców Sybiru); trawnik jako chodnik przy Andersa; przyczyna: szerokość z `lanes` × 3,25 lub typu nie obejmuje postoju, `fitToKerb` (T-046) tylko zwęża; poprawka: pas przy ulicy o szacowanej szerokości i szczelinie ≥ 1 m jako jezdnia z krawężnikiem przy nawierzchni pieszej, zebry do nowego krawężnika, trawniki przez korekty; kontrole `bus-stop-on-fill` i `kerb-fill-wide-estimated`
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-605 Fundamenty fary na Placu po Farze stoją jako murki 1,0 m zamiast ok. 0,5 m
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S3 · Zasięg: r18507551, r18507552, w1348806697–708 (431 m w grze), NMPT − otoczenie: mediana 0,45 m, p75 0,78 m; przy 1,0 m zamknięty labirynt; poprawka: korekta wysokości 0,5 m (bez w1348806709, taras przy Rynku 11); kontrola `ruin-wall-height`
- Pakiet właściciela: tools/osm-import

### G-606 Symulacja tnie bariery, wzdłuż których biegnie trasa tłumu
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S3 · Zasięg: 21 odcinków ≥ 3 m, ok. 397 m, m.in. 127 m z ok. 152 m dwumetrowego muru oporowego skarpy pod Archikatedrą w67626198 (Podwale), ogrodzenie w231832115 (70 m), żywopłot w828140561; trasa 0,9 m od muru zostawia 0,4 m luzu; poprawka: ciąć tylko przy przecięciu (kąt jak `CROSS_SINE`) albo mniejszy `CROWD_ROOM`; kontrola `barrier-parallel-cut`
- Pakiet właściciela: packages/sim, tools/osm-import

### G-607 Przy schodach znikają mury po obu stronach biegu
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S3 · Zasięg: Zaułek Panasa w179264861: mur miejski w232362994 z 40 m zostaje 7 m (`FLIGHT_ROOM` 1,9 m), mur oporowy w232362995 traci 40 m w imporcie i 37 m w sim; balustrada w231832095 na podeście w Podzamczu (785; 248); poprawka: mur na krawędzi biegu zostaje (ewentualnie odsunięty na krawędź pasa), odstęp z szerokości biegu; kontrola `city-wall-kept`
- Pakiet właściciela: tools/osm-import, packages/sim

### G-608 Import tnie bariery biegnące wzdłuż krawędzi pasa jezdni
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S4 · Zasięg: pas z `roadWidth` szerszy niż jezdnia na ortofoto, więc mur przy krawężniku leży „na jezdni”: w232806008 (51 m, 389; 153), w886723051 (48 m, 220; −196), płot w73811517 przy Zamkowej (985; 281), murek w227679479 (28 m, 534; 517), koniec w67626198 (29 m); poprawka: reguła kąta jak dla dróg, bariery wzdłuż krawędzi przesunąć poza pas
- Pakiet właściciela: tools/osm-import

### G-610 Gracz za płotem jest nietykalny: ganger widzi przez płot i strzela w niego bez końca
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S2 · Zasięg: `inSight` (`ganger-perception.ts:201`) przez `clearSight` przepuszcza wzrok przez płot, a strzał płot zatrzymuje; `ShootAtPlayer` zeruje prędkość, `ChasePlayer` i `firingPosition` się nie włączają; sonda: 11 strzałów, 0 HP straty przy trzech płotach; 1359 płotów w grze
- Pakiet właściciela: packages/sim (systems/ai)

### G-611 Świadkowie przestępstwa nie widzą przez płot i żywopłot, obserwatorzy ciał widzą
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S4 · Zasięg: `crime-system.ts:82-104` (kamera, świadek, patrol, `inPlayerView`) używa `lineOfSight`, a reszta wzroku `clearSight`
- Pakiet właściciela: packages/sim

### G-612 Mury przecinają ogródki kawiarniane i siedziska tłumu
- Status: naprawione w #418 (12.11; bariery z OSM, runda 2 przyjęta przez kuratora i weryfikatora)
- Ważność: S3 · Zasięg: `furnitureClearance` (`world-barriers.ts:513`) pomija meble niesolidne, `CROWD_SPOTS` i `SEAT_SPOTS` nie biorą udziału w cięciu; cafe-garden (629,5; 117,2) 31 ze 168 próbek w murze, (583,7; 24,5), siedziska #286 i #287 z murem 0,05–0,14 m przed twarzą
- Pakiet właściciela: packages/sim, tools/glitch-scan

### G-637 Limit pobierania modelu liczy cały czas, nie bezczynność
- Status: naprawione w #424 (12.11; limit bezczynności 30 s, strumień zwalniany po porażce)
- Ważność: S4 · Zasięg: `MODEL_FETCH_TIMEOUT_MS` (120 s) przerywa całe pobieranie; przy łączu wolniejszym niż ok. 0,5 Mbit/s plik 8 MB (kaito.vrm) nigdy się nie załaduje, bo każda próba zaczyna od zera; poprawka: limit bezczynności (brak nowych bajtów przez N s) zamiast całkowitego; przy okazji: pełny zestaw engine+app+code-health trwa ok. 507 s (import 55%), do rozważenia `isolate: false` albo podział
- Pakiet właściciela: packages/engine (renderer: modele)

### G-634 `ModelLibrary.load` nie sprawdza `response.ok`
- Status: naprawione w #423 (12.11; `r.ok` sprawdzane przed parserem)
- Ważność: S4 · Zasięg: odpowiedź 404 albo 500 trafia do parsera jako GLB i pada dopiero przy parsowaniu z mylącym błędem; `.gltf` po URL (`LoadAssetContainerAsync`) i dynamiczny import pluginu glTF nadal bez limitu czasu (dziś nieużywane, manifest ma `.vrm`)
- Pakiet właściciela: packages/engine (renderer: modele)

### G-638 `fetch` bez sprawdzenia `res.ok` w zestawie miasta i dźwiękach
- Status: nie odtwarza się (12.11; wszystkie trzy miejsca sprawdzają `res.ok` w linii po `fetch` od fe802ea i 51d54c7, zgłoszenie wskazało same wywołania; błąd idzie do zastępstwa: fasady proceduralne, synteza dźwięku)
- Ważność: S4 · Zasięg: `city-kit-loader.ts:108`, `city-kit.ts:167` i `audio/samples.ts:62` pobierają bez sprawdzenia statusu, więc 404 trafia do parsera albo dekodera z mylącym błędem (ten sam wzorzec co G-634)
- Pakiet właściciela: packages/engine (renderer, audio)

### G-561 Model, którego pobieranie się nie kończy, zostawia postacie tła z pożyczką ubrania jako figurę riga na stałe
- Status: naprawione w #422 (12.11; limit 120 s, `fetchModelBytes` z AbortController i wyścigiem z zegarem; dalszy ciąg G-637)
- Ważność: S3 · Zasięg: `ModelLibrary.load` nie ma limitu czasu, więc zawieszony fetch blokuje `settled()` i `clothOf`
- Pakiet właściciela: packages/engine (renderer: modele)

### G-628 `tools/orto report --area` wybiera raster po pierwszym wierzchołku obszaru
- Status: naprawione w #421 (12.11; `coverOfRing` wybiera raster pokrywający najwięcej wierzchołków)
- Ważność: S4 · Zasięg: `report.ts --area T-245/zielen-litevski` zwraca „brak rastra”, bo pierwszy wierzchołek (x −201) leży tuż przed rastrem Krakowskiego (od x −200); poprawka: wybór rastra po środku obszaru albo po dowolnym punkcie na rastrze
- Pakiet właściciela: tools/orto

### G-621 `ModelMemory` bez testu kolejności zwalniania
- Status: naprawione w #420 (12.11; test jednostkowy `model-memory.test.ts`, pada 3/5 przy odwróconym sortowaniu)
- Ważność: S4 · Zasięg: przypadek telefonu w `model-release.test.ts` przechodzi także z odwróconym sortowaniem w `ModelMemory.sweep` (naraz jeden kandydat); brak testu jednostkowego „najdłużej nieużywany idzie pierwszy”
- Pakiet właściciela: packages/engine (testy)

### G-556 Budynek ze środkiem poza mapą znika w całości, także w części leżącej w chunku
- Status: naprawione w #414 (12.11; budynki przycięte do brzegu mapy ze ślepą ścianą; budżety reference 196/84 i krakowskie-tpp 165 z wpisem w ADR-0046; reszta za brzegiem w backlogu „Poszerzanie mapy”, T-250)
- Ważność: S3 · Zasięg: w mieście 50 budynków, ok. 10 100 m²; w krakowskie-0-1 Cicha 3, 5, 6 i 8 (281 m²), które w grze dają gołą ziemię w pasie Cichej i przy ogrodzie na zachód od Cichej 4; Ordynacki i Kuria już w T-058/G-096; propozycja kontroli `edge-building-dropped` (część w chunku > 2 m², środek poza mapą, poza rejestrem), baza 50 albo 48 bez T-058
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-620 Test zwalniania modeli przekracza w CI limit 20 s
- Status: naprawione (PR #419, 11.11; testy zwalniają `NullEngine` w `afterEach`, przypadek telefonu na lekkim pliku pod siedmioma nazwami; 6,3 → 1,8 s, pod obciążeniem 9,7 → 4,3 s; limity czasu bez zmian)
- Ważność: S2 · Zasięg: `packages/engine/test/model-release.test.ts` › „keeps no more files than a phone's limit” (#410) wczytuje sześć pełnych plików VRM przez NullEngine i w CI kończy się `Test timed out in 20000ms`; czerwieni shard „Unit tests (1)” w #416, #417, #418 (lokalnie przechodzi); limitu nie podnosimy, test do odchudzenia
- Pakiet właściciela: packages/engine (testy)

### G-536 Goła ziemia na placu przy Nowym Placu Targowym, Nadstawnej i na podwórzach Podzamcza (podzamcze-1-1)
- Status: naprawione (PR #408, 11.11; 22 obszary T-246/*: 15 kostki, 7 trawników i rabat; `landuse-bare` podzamcze-1-1 8021 → 188, podzamcze-0-1 6972 → 222; kurator ODSTĘPSTWO CELOWE T-246 po rundzie 2; obszary pocięte, żeby nie poszerzać siatek ziemi komórek: `krakowskie-tpp` 164 siatki jak na main)
- Ważność: S3 · Zasięg: 93 kwadraty 10 × 10 m `landuse-bare`, ok. 2005 m² (8021 próbek 0,5 m) w 28 skupieniach; największe (m², x, z): 680 (747..800; 446..490) przy parkingach w227698438 i w227698440, postoju taxi w227698439 i sklepie w73833921; 221 (735..750; 452..511) za Nova w66264174; 159 (815..841; 450..485) przy kioskach w73833930/31/32; 153 (742..769; 513..536) przy skraju Ruskiej; 121 i 107 (848..868; 507..526) przy Szkolnej; 110 (769..808; 501..526); 98 (807..828; 458..490); 91 (860..878; 487..498); dziewięć największych to ok. 88%; 60% próbek w `landuse=commercial` w1305996965 bez `surface`, 37% w pasie do 5 m od ścian; zrzuty dzienne `shots/opiekun-p11/d-d1-d.png`, `d-b1-b.png`, `d-a2-plac-e.png`; przyczyna jak G-513, G-521, G-527; test przyjęcia: `landuse-bare` w komórce do ≤ 10% z bazą obniżoną w tym samym commicie
- Pakiet właściciela: tools/osm-import (korekty nawierzchni)

### G-540 Goła ziemia na podwórzach i placach Podzamcza: Lubartowska, Probostwo, Nowy Plac Targowy, Ruska (podzamcze-0-1)
- Status: naprawione (PR #408, 11.11; 22 obszary T-246/*: 15 kostki, 7 trawników i rabat; `landuse-bare` podzamcze-1-1 8021 → 188, podzamcze-0-1 6972 → 222; kurator ODSTĘPSTWO CELOWE T-246 po rundzie 2; obszary pocięte, żeby nie poszerzać siatek ziemi komórek: `krakowskie-tpp` 164 siatki jak na main)
- Ważność: S3 · Zasięg: 81 kwadratów 10 × 10 m `landuse-bare`, ok. 1743 m² (6972 próbki 0,5 m; pierwotnie zaniżone do 2180 przez błąd zaokrąglenia) w 28 skupieniach; największe (m², x, z): 208 (609..662; 386..457) wzdłuż Lubartowskiej i przy Nowym Placu Targowym, 48 (606..630; 398..461), 38 (636..650; 559..580) przy parkingu w227679484, 37 (520..530; 427..447), 34 (676..715; 567..580) przy Ruskiej; kontekst OSM: 36% w `landuse=retail` w291844839 bez `surface`, 20% w `landuse=commercial` w1094207955, 7% w `landuse=retail` w1547216431, 35% poza wielokątami; zrzuty `shots/opiekun-p01/d-s3-slope2.png`, `d-a1-big-w.png`, `d-a2-big-n.png`; przyczyna jak G-513, G-521, G-527, G-536; przy okazji w komórce `kerb-gap-bare` 116 trafień (G-522) i 7 znanych `lane-dead-end`, G-508 tu to prawdziwe skarpy NMT (największa 548..570 × 538..560, 33°)
- Pakiet właściciela: tools/osm-import (korekty nawierzchni)

### G-059 Testy sesji `m2-schedules` i `m3-loop` trwają ok. 5 s i przekraczają limit vitest pod obciążeniem
- Status: odrzucone (pomiar, 31.10)
- Ustalenie orkiestratora: główny `vitest.config.ts` daje `testTimeout: 20_000` właśnie dla testów całych aktów. Limit 5 s działa tylko przy vitest puszczonym z katalogu pakietu, bez głównej konfiguracji. Z roota przy load 30: najdłuższy test 7,6 s (zegar HUD, 3600 klatek), wszystkie 10 zielonych. Testy uruchamiamy z roota repo

### G-095 Żółty kabel kanionu przez przedsionek Trasy Podziemnej (do potwierdzenia)
- Status: odrzucone, niepotwierdzone (porządek rejestru 11.11): niepotwierdzone (glitch hunt wnętrz, 31.10)
- Ważność: S4 (proponowana) · Koszt: mały
- Dowód: zrzut `scratchpad/shots1/p1-trasa-vest.png` (kamera 567, 1,93, −57, yaw π/2): żółta linia na wysokości głowy w poprzek przedsionka i krótki odcinek na tylnej ścianie
- Do ustalenia: czy to kabel z `renderer/mapcity/canyon-plan.ts` albo `landmarks/cables.ts` przechodzący przez bryłę; ile takich w mieście
- Pakiet właściciela: packages/engine (jeśli się potwierdzi)
- Test przyjęcia: kontrola `cable-through-interior` (odcinek kabla wchodzi w bryłę wnętrza `interior: true`) z bazą → 0

### G-226 E2E `npr-perf` „the Rynek in TPP” przekracza 90 s na `citySettled` przy load 12–15
- Status: odrzucone, nie regresja (porządek rejestru 11.11): zbadane (2.11, naprawiacz): przepustowość maszyny, nie regresja. Klatka pod SwiftShaderem 2–3 s przy load 10, 4–7 s przy 15–19 (skoki 10–16 s); miasto dochodzi do `citySettled` w 1–3 klatki; main vs. przed #186 i #167: wywołania i siatki identyczne, trójkąty +1 %, czas w szumie. Propozycje: (1) wspólna strona dla scen TPP (zmienia historię próbki, decyzja), (2) klatki na żądanie w `freeze` (`__seki.draw(n)`, ADR-0046), żeby `page.evaluate` nie czekało za klatkami w tle (pomoże też G-132), (3) orkiestrator wstrzymuje ciężkie zadania na czas e2e perf. Propozycja (2) zbudowana i odłożona (gałąź `ccr-ec2c4269-ilh8k8-draw-on-demand` @ 07c0b98, bez PR): `FrameGate` i `__seki.draw(n)` działają, budżety i migawka bez zmian, ale scena nie jest krótsza (settle potrzebuje 4–5 klatek zamiast 3–4, sumy w szumie); wątek strony blokuje też coś poza klatkami w tle (wiadukt: `step` 10 s, rynek: teleport 3 s; hipoteza: synchroniczne GL przy spawnie siatek nowego chunka). Następny krok: ślad tego `step`, potem decyzja o (1); raport `scratchpad/g226-raport.md`
- Ważność: S3 (test, czerwony CI kosztuje cykl) · Zasięg: `e2e/npr-perf.spec.ts:89` (Rynek TPP), także „Krakowskie Przedmieście TPP” i „market under the viaduct” (weryfikator #199: timeout 90 s przy load 13–17; viaduct na main 1,4 min przy load 15–21); powtórki same przechodzą
- Poprawka: ślad (trace) i pomiar, co trzyma `citySettled` (wczytywanie chunków, kafle, decale z #186?); bez podnoszenia limitu (ADR-0046)
- Pakiet właściciela: e2e (QA), engine

### G-285 Przeciwnicy wykrywają gracza natychmiast, takedown niemożliwy
- Status: naprawione (porządek rejestru 11.11): naprawione przez ADR-0069 etap 1 (#252) i 2 (#254, 5.11, słuch kroków); balans w etapie 3 (trop co krok za ścianą, sprint przed Kagami i Tessen 0,6–0,7 s)
- Ważność: S2 (proponowana: blokuje mechanikę) · Zasięg: walka z gangerami; czujność NPC i kamer (`AWARENESS_STEP`, `GUARD_CONE`, `ganger-perception.ts`)
- Do ustalenia: błąd w czujności czy brak trybu skradania (backlog, skradanie)
- Pakiet właściciela: packages/sim/src/systems/ai

### G-562 Plik modelu, który się nie wczytał, nie wczyta się ponownie w tej sesji
- Status: naprawione (PR #410, 8.11; odrzucony promise wypada z `containers`, plik wczytuje się ponownie; testy `model-loader` i `model-release` padają bez poprawki)
- Ważność: S4 · Zasięg: odrzucony promise zostaje w `containers` `ModelLibrary`, bez ponowienia
- Pakiet właściciela: packages/engine (renderer: modele)

### G-580 `parseModelManifest` przepuszcza pole `lends` bez walidacji
- Status: naprawione (PR #410, 8.11; `parseModelManifest` odrzuca wpis z `lends` innym niż boolean; test w app)
- Ważność: S4 · Zasięg: `"lends": "true"` (napis) po cichu usuwa `base-female.vrm` z dawców i przywraca G-575; żaden test aplikacji nie sprawdza, że `lends` przeżywa parsowanie (`model-donors.test.ts` czyta surowy JSON); przy okazji opis commita d2e8007 mówi o 10 postaciach, ADR wylicza 9
- Pakiet właściciela: packages/app (manifest modeli)

### G-547 `kurosawa.vrm` wczytuje się na ekranie ładowania, choć Kurosawa pojawia się w II akcie
- Status: naprawione (PR #407, 8.11; ADR-0076 etap 4a: start nowej gry 7 plików / 42,5 MiB → 6 / 36,5 MiB, `kurosawa.vrm` wczytuje się, gdy Kurosawa staje w scenie; 3 rundy weryfikacji: G-560, G-575)
- Ważność: S4 · Zasięg: +6 MiB na starcie; `donorsOf` ładuje wszystkie pliki manifestu przy liczeniu dawców ubrań; wczytywanie w tle według dzielnic i aktów to etap 4
- Pakiet właściciela: packages/engine (renderer: modele)

### G-560 Wygląd postaci tła zależy od tego, które pliki modeli są już wczytane
- Status: naprawione (PR #407, 8.11; stały zbiór dawców `donorFiles` = Seki ∪ pliki tła ∪ obsada z `lends`; testy determinizmu padają na rundzie 1)
- Ważność: S3 · Zasięg: w gałęzi #407 `countDonors` (`character-models.ts`) liczy dawców tylko z wczytanych plików, a `donorOf` (`model-dress.ts:48-49`) wybiera teksturę jako `floor(fraction * list.length)`; ta sama postać tła (to samo ziarno) po ponownym ubraniu nosi inne spodnie lub górę po wczytaniu `mori.vrm` w tle i po `kurosawa.vrm` w II akcie; łamie decyzję „Determinizm” ADR-0076
- Pakiet właściciela: packages/engine (renderer: modele)

### G-575 Postacie nazwane zmieniają ubranie po zmianie zbioru dawców w #407
- Status: naprawione (PR #407, 8.11; `base-female.vrm` wśród dawców przez `lends`; względem main zmieniają się tylko spodnie barmana, gull-guard, Shiro, Daigo i Koji, opisane w ADR-0076 §4a; test `model-donors.test.ts`)
- Ważność: S3 · Zasięg: wariant 100+ z `dress` bez `topFrom`/`bottomFrom` bierze te pola z ziarna, więc krótsza lista dawców zmienia indeks w `donorOf`; zmiany: spodnie barmana, gull-guard, shiro, daigo (Kurosawy → Kaito), koji (Kurosawy → gangera), akane (base-female → Seki), koi-regular-2 (góra i spodnie), mei i mika (góra); barman i koi-regular-2 w Neon Koi; ADR nie opisywał zmiany
- Pakiet właściciela: packages/engine (renderer: modele)

### G-521 Goła ziemia na podwórkach bloków Krakowskiego Przedmieścia (krakowskie-0-1)
- Status: naprawione (PR #405, 8.11; 19 obszarów T-245/*, w tym 6 trawników, w `corrections-zn.ts` i `corrections-radziwillowska.ts`; `landuse-bare` komórka 10 004 → 136, miasto 96 273 → 86 405, `kerb-gap-bare` → 101 904; test `landuse-bare-krakowskie-0-1.test.ts` pada bez poprawki; kurator ODSTĘPSTWO CELOWE T-245 po rundzie 2; budynki Cichej 3–8 w G-556, pętle `highway=service area=yes` w G-555)
- Ważność: S3 · Zasięg: 141 kwadratów 10 × 10 m, ok. 3100 m², 59 skupień; największe: blok NW 1431 m² (x −200..−120; z −20..49, zawiera pas z 7..12 od naprawiacza G-513), podwórze SW 289 m² (−198..−165; 92..124) i 273 m² (−163..−135; 73..93), wschód (−27..−5; 143..158) 109 m², (6..19; 139..151) 81 m²; zrzuty `shots/opiekun-k01/` (`nw-strip-a`, `s-yard-i`, `se-a`); przyczyna jak G-513 (OSM bez nawierzchni na podwórkach); poza skanem ok. 4800 m² gołych podwórek mieszkalnych (do decyzji kuratora)
- Pakiet właściciela: tools/osm-import (korekty)

### G-509 Stożek odblasku na stropie food hallu Alchemii (i możliwy w kapsule)
- Status: naprawione (PR #402, 8.11; lampy hali i kapsuły w oprawie stropu, testy padają bez poprawki)
- Ważność: S4 · Zasięg: lampa w `alchemia-view.ts` wisi 0,4 m pod stropem hali (zrzut `shots/g490/after/hall-north.png`), lampa w `capsule-room-view.ts` 0,3 m pod sufitem; poprawka jak w P−1: lampa w oprawie stropu (po G-490 shader już nie świeci od tyłu)
- Pakiet właściciela: packages/engine (renderer)

### G-513 Goła ziemia na podwórkach i przy gmachach Krakowskiego Przedmieścia (krakowskie-0-0)
- Status: naprawione (PR #397, 8.11; 18 ręcznych obszarów kostki T-243/* w `corrections-krakowskie.ts` i `corrections-ck.ts`: podwórza KP 37–60 z Sądem i UM, pasy przy fasadach, okolice Centrum Kultury, trawnik `ck-zachod` przy zachodniej ścianie CK; `landuse-bare` komórka 10 075 → 155, miasto 108 592 → 96 273; test `landuse-bare-krakowskie.test.ts` pada na danych sprzed poprawki; kurator ODSTĘPSTWO CELOWE T-243; kratki i krawężnik w G-519)
- Ważność: S3 · Zasięg: 144 kwadraty 10 × 10 m `landuse-bare` w ok. 87 skupieniach, ok. 2500 m²; największe: 244 m² (x −53,8..−13,8; z −94,3..−84,3), 208 m² (−189..−150; −220..−189), 190 m² (−188..−127; −270..−220), 182 m² (−176..−162; −32..−20), 180 m² (−155..−107; −101..−72), 155 m² (−16..−2; −128..−99); zrzuty `shots/opiekun-k00/clD-0.png`, `bare1-a.png`, `sad.png`; przyczyna: import nie kładzie nawierzchni na podwórkach i pasach przy gmachach (`landuse=retail/commercial`, gmachy publiczne); rozszerzenie G-450/T-221; kontrola `landuse-bare` istnieje, poprawka obniża bazę; przy okazji: G-508 w tej komórce to szum NMT przy krawędziach budynków (1 krawędź > 20° pod budynkiem, 15 > 10° w gołym terenie; propozycja `terrain-crease` z progiem 12° bez obrysów budynków), T-204 do sprawdzenia przez kuratora (skan `tree-height-vs-nmpt` 0 w komórce)
- Pakiet właściciela: tools/osm-import (ground), tools/glitch-scan

### G-517 Duszony strażnik po ok. 4 s nadal stoi zamiast klęczeć
- Status: odrzucone, nie odtwarza się (PR #401, 8.11; test ochronny: cel klęczy po 1,2 s i do końca przytrzymania; zrzut e2e był po krokowaniu hurtem `step(n)` bez klatek renderera, rozwiązanie dokładne w G-482)
- Ważność: S4 · Zasięg: przy przytrzymanym duszeniu (ADR-0075) `heldPose` celu nie przechodzi w klęczenie po ok. 4 s; do sprawdzenia testem pozy w czasie i z czasem fazy (por. G-482)
- Pakiet właściciela: packages/engine (renderer: grab-pose)

### G-511 Znak `spread` w `activity-poses.ts` zwiera nogi zamiast je rozstawiać
- Status: naprawione (PR #396, 8.11; `applyActivityPose` i `poseParts` tłumu: lewa noga −spread, prawa +spread, jak w kucaniu; testy w `activities.test.ts` i `crowd.test.ts` padają bez poprawki)
- Ważność: S4 · Zasięg: dodatnie `spread` dla lewej nogi obraca ją do środka (`legL.rotation.z = +0,2` przesuwa kolano z x −0,083 na +0,005), komentarz mówi „feet apart”; wartości 0,04–0,08, sprzed #386
- Pakiet właściciela: packages/engine (renderer: pozy)

### G-514 Przód spódnicy Seki wcina się w udo przy duszeniu (poza „holdingDown”)
- Status: naprawione (PR #396, 8.11; `holdingDown` w `grab-pose.ts`: pochylenie 0,15, udo −1,0 rad (biodro 66°), kolano 0,8, ciało 3 cm wyżej; wnikanie 3,8/2,2 cm (duszenie) i 3,9/2,5 cm (zabicie) → najwyżej 0,6 cm; rozjazd głowy TPP i oka FPP w duszeniu ok. 9 cm, tylne kolano i stopa w powietrzu w G-516)
- Ważność: S4 · Zasięg: `grab-pose.ts:149`, poza postaci chwytającej ma udo L −1,55 rad przy pochyleniu 0,3 (ok. 72° zgięcia w biodrze), ponad granicą ok. 63° dla przodu spódnicy `seki.vrm` (pomiar z #386); brak przypadku w `seki-skirt.test.ts`; przy okazji: śmierć z kucnięcia nie wygasza `body.position.y/z` ani `body.rotation.x` (ciało przesunięte −0,38/−0,14 m, kosmetyka)
- Pakiet właściciela: packages/engine (renderer: pozy)

### G-512 Postać zabita w kucki leży z kolanami na zewnątrz
- Status: naprawione (PR #394, 8.11; `animateDeath` wygasza `rotation.z` nóg, `applyPose` miesza ją do 0; w chwycie z kucnięcia kolana schodzą płynnie, pozy aktywności bez zmian; testy padają bez poprawki)
- Ważność: S4 · Zasięg: `animateDeath` (`character-animation.ts`, ok. l. 136) nie zeruje `legL/legR.rotation.z`, więc po nowym kucaniu z kolanami na zewnątrz (0,25 rad) ciało leży z rozwartymi kolanami; przy okazji: nieaktualny komentarz `CROUCH_EYE_HEIGHT` w `packages/sim/src/world/hitscan.ts:93` (głowa rigu w kucki 1,22 m, oko 1,14 m)
- Pakiet właściciela: packages/engine (renderer)

### G-507 Pastorał przy przyczółku wiaduktu Zamkowej ma latarenkę na wysokości przechodniów
- Status: naprawione (PR #392, 8.11; `DECK_DROP` 1 m z pomiaru, pastorał (756,8; 175,7) → (756,4; 176,2) na pomoście; przy okazji `lamp-road` Nabrzeża z obrysu pomostu jezdni na chodnik mostu; `lamp-beside-deck` od 1,5 m, 1 → 0)
- Ważność: S4 · Zasięg: (756,8; 175,7) stoi 1,85 m pod pomostem, 2 m od niego (poniżej progu `DECK_DROP` 2,5 m), latarenka ok. 1,55 m nad pomostem, 0,35 m od kostki; poprawka: niższy próg albo `byParapet` od ok. 1,5 m; zaostrzenie `lamp-beside-deck` do 1,5 m (baza 1)
- Pakiet właściciela: tools/osm-import (props)

### G-490 Przez strop P−1 Alchemii widać półprzezroczysty stożek
- Status: naprawione (PR #385, 8.11; stożek na stropie P−1 to odblask lampy P−1 0,4 m pod stropem i shader świecący od tyłu: lampa w oprawie, odblask tylko z powierzchni zwróconej do światła; deszcz nie pada w food hallu (`built-roofs.ts`); oświetlonych punktów stropu 126067 → 0; migawka NPR bez zmian; reszta w G-509)
- Ważność: S4 · Zasięg: na zrzucie `after/e4-deck.png` stożek (prawdopodobnie poświata latarni albo drona z T0) przechodzi przez strop parkingu; do sprawdzenia też, czy w food hallu z etapu 1 nie pada deszcz pod stropem
- Pakiet właściciela: packages/engine (renderer: efekty)

### G-506 Generator mebli ignoruje `yaw` grup planu z `points` (ławki placu T0 tyłem do trawników)
- Status: naprawione (PR #382, 8.11, runda 2; `placeItem` bierze `yaw` grupy także dla `points`, zmiany tylko w krakowskie-2-1; 11 ławek placu T0 przodem do trawników i placu; test w `props.test.ts` pada bez poprawki)
- Ważność: S4 · Zasięg: `placeItem` dla grup z `points` ustawia `yaw: null` (props-gen.ts ok. 245), `openFacing` odwraca 7 z 8 ławek placu T0 od trawy, 4 pod pergolą patrzą na wykop rampy; kontrola `plan-yaw-ignored` (baza 8)
- Pakiet właściciela: tools/osm-import (props), tools/glitch-scan

### G-500 Asfalt alejek parkingu w173531008 urywa się na parapetach rampy P−1 i wchodzi pod domek klatki
- Status: naprawione (PR #382, 8.11; kurator ODSTĘPSTWO CELOWE T-241; parking i alejki w177513189, w173567309 wyłączone z importu (`REPLACED_WAYS`), plac T0 z kostki w obrysie, wjazd asfaltem tylko między ścianami rampy; `cut-on-road` 3 → 0, pada bez poprawki)
- Ważność: S4 · Zasięg: wykop rampy przecina oś alejki w177513189 na 17,6 m, szyb klatki na 2,2 m, domek klatki stoi na jej zakręcie (zostaje ok. 2,8 m przejazdu); T0 ma nawierzchnię z OSM, choć plan 2026 przewiduje plac i zielony dach; proponowana kontrola `cut-on-road` (baza dziś 3); T-237, T-238
- Pakiet właściciela: tools/osm-import

### G-495 `models.spec` czasem mierzy klatkę bez aktywnych siatek
- Status: naprawione (PR #387, 8.11; po `freeze` `step` nie rysuje klatki, spec czytał klatkę z rozruchu 326/0; `sampleNow` w `e2e/helpers.ts`, asercja aktywnych siatek > 0, scena `models` 465/158 w `tools/perf-budgets.json`; stary pomiar 5/5 pustych klatek, nowy 4/4 stabilnie 448/152)
- Ważność: S4 · Zasięg: na main w dwóch z trzech przebiegów pomiar 324/0 (wywołania / aktywne siatki); pomiar niestabilny, bramka może przepuścić regresję; przy okazji: NPC „doker” w dokach bez wpisu w obsadzie, akcesoria sztywne (fartuch jak deska, dłonie siedzących sprzedawców przez niego); potwierdzone w 4 przebiegach przy load 10–12 (budowniczy i weryfikator #376): koszt wariantów i fartucha nie jest mierzony lokalnie
- Pakiet właściciela: e2e (QA)

### G-488 Waga puli modeli niebędąca liczbą daje zawsze ostatni plik
- Status: naprawione (PR #388, 8.11; `weightOf` w `model-cast.ts`: waga spoza skończonych liczb jak 1, ujemna jak 0; parser manifestu odrzuca wpisy puli z wagą nie będącą skończoną liczbą ≥ 0; dwa testy padają bez poprawki)
- Ważność: S4 · Zasięg: `pickFromPool` w `model-cast.ts`: `weight` = `"abc"` daje NaN i wybór ostatniego pliku puli, także z wagą ujemną; `parseModelManifest` nie sprawdza typu ani znaku `weight`; przy okazji: próg `< 50` MiB w `model-textures.test.ts` nie odróżnia stanu przed i po, a `loadToonModel` nie ma wywołań w kodzie
- Pakiet właściciela: packages/engine (renderer)

### G-503 Generator mebli nie stawia latarni na pomostach (T-239)
- Status: naprawione (PR #383, 7.11; kurator ZGODNE; latarnia linii planu nad przęsłem staje na pomoście 0,3 m od krawędzi (`sideSpot`/`byParapet`), stopa z `deckHeightAt`; 3 pastorały Zamkowej i 3 `lamp-road` Mełgiewskiej na pomoście; `lamp-beside-deck` 6 → 0, pada bez poprawki; reszta G-507)
- Ważność: S4 · Zasięg: linia `lamps.zamkowa` przy wiadukcie w232362907 i pomoście grobli, przy okazji Mełgiewska
- Pakiet właściciela: tools/osm-import (props), tools/glitch-scan

### G-497 Pastorał grobli przy wiadukcie w232362907 stoi na trawie (T-235)
- Status: naprawione (PR #381, 7.11; kurator ZGODNE; krawędź mierzona z kostki pomostu (`deckAt`, `deckHeightAt`, próg `DECK_DROP` 2,5 m), latarnia (757,6; 175,0) → (756,8; 175,7), 0,35 m od kostki; `lamp-off-band` 1 → 0; test pada bez poprawki; reszta w G-503)
- Ważność: S4 · Zasięg: 1 `lamp-pastoral`
- Pakiet właściciela: tools/osm-import (props)

### G-489 Scena `s7_poet` stoi wewnątrz bryły budynku
- Status: naprawione (PR #378, 7.11; scena z (102, −23) w kamienicy w67498725 na (97, −23), płyta placu Litewskiego, 1,6 m od ściany; kontrola `buildingsAt` w `wave2-encounters.test.ts` (pryzmaty budynków, wysokość od gruntu w punkcie) dla 15 scen, pada ze starym punktem; brak testu dojścia pieszo do poety)
- Ważność: S4 · Zasięg: miejsce sceny `s7_poet` (102, −23) w `encounters.ts` leży w pryzmacie budynku (chunk `krakowskie-1-1`, bryła 318); ruch nie wypycha z głębi pryzmatu (graczka postawiona w (102, −13) dalej w nim stoi); test sceny ulicznej teleportuje graczkę do wnętrza; poprawka: przesunąć scenę na chodnik
- Pakiet właściciela: packages/sim (treść)

### G-469 Brak testu unieważniania koszyków `TerrainEntries` przy `set`/`delete`/`clear`
- Status: naprawione (PR #379, 7.11; sam test `terrain-index.test.ts`, 5 przypadków odczytu przed i po `set`, `delete`, `clear`; mutacja usuwająca czyszczenie koszyków łamie 5/5, 2/5 i 1/5; błędu w kodzie nie znaleziono)
- Ważność: S4 (test) · Zasięg: mutacja usuwająca unieważnienie koszyków po pierwszym odczycie przechodzi wszystkie testy; gotowa sonda weryfikatora w scratchpadzie sesji `v-g444-stale.test.ts` do przeniesienia do `packages/engine/test`
- Pakiet właściciela: packages/engine (renderer/mapcity)

### G-477 Latarnie z planu mebli stoją poza pasem deptaka (T-232, T-233)
- Status: naprawione (PR #374, 7.11, dwie rundy; latarnia z linii planu na wyłożonej osi deptaka staje 0,3 m za zmierzoną krawędzią kostki, najwyżej w odstępie FALLBACK; nowa kontrola `lamp-off-band` z tolerancją 1 m: 16 → 1 (przed tolerancją 210 → 188); 24 latarnie przesunięte, żadna nie zniknęła; test i skan padają bez poprawki; build deterministyczny; runda 2: test reputacji G-281 zależał od przypadkowej długości pasa tłumu, scena testu wybiera teraz parę mieszkańców; reszta przy wiadukcie w232362907 w G-497)
- Ważność: S4 · Zasięg: grobla Zamkowej (pastorały na trawie Błoni), Karmelicka (2 `lamp-road` w ogrodzie), przy okazji 17 pastorałów deptaka Krakowskiego Przedmieścia bliżej kostki
- Pakiet właściciela: tools/osm-import (props), tools/glitch-scan

### G-494 Kurosawa wisi nad ziemią
- Status: nie odtwarza się (7.11, naprawiacz; Kurosawa w `KUROSAWA_SPOT` (418; 29,4) na parkingu stoi na gruncie: y = `groundY` = −2,0375, renderer podnosi stopy o 0,1 na drodze (ADR-0045); ucięta głowa to kadr speca zrzutów liczony od y z sim bez podniesienia nawierzchni; uwaga do kadrowania zrzutów, nie glitch gry)
- Ważność: S4 · Zasięg: postać stoi na y −2,04 wyżej niż grunt, także na main; na zrzutach z etapu 2 ucina jej głowę
- Pakiet właściciela: packages/sim (treść) albo packages/engine (renderer), do ustalenia

### G-485 `pushOut` kończy się odepchnięciem od ciał bez ponownego sprawdzenia brył
- Status: naprawione (PR #377, 7.11; `pushOut` w każdej iteracji najpierw ciała, potem bryły, a odepchnięcie od ciała przecinające lico bryły jest odrzucane (`crossesSolid`); test `push-out-bodies-solids.test.ts` 127 przypadków, bez poprawki pada 102; `SINK` w `carry-drop-solid.test.ts` 1 mm; hashe G-208 przepisane świadomie, wnikanie posiłków w bryły ponad 1 mm 116/106 → 0/0 kroków; posiłki w tłumie przy ścianie nakładają się do 1,7 cm, zamierzenie)
- Ważność: S3 · Zasięg: `movement-system.ts`, `ITERATIONS = 2`: ostatni krok to odepchnięcie od innych ciał, bez kolizji z bryłami; postać nachodząca na leżące ciało (zerowa prędkość, nie jest wypychane) przy ścianie zostaje w ścianie, przy cienkiej ścianie przechodzi przez nią; niezależne od G-479; po G-479 runda 2 graczka wchodząca w leżące ciało przy ścianie wnika w nią do 3,5 cm (próg `SINK` 5 cm w `carry-drop-solid.test.ts` do zaostrzenia po naprawie); skutek: graczka stojąca środkiem w cienkiej ścianie (6 cm) odkłada ciało po drugiej stronie, bo bryła ze środkiem graczki nie blokuje odłożenia (G-479); przy okazji: `m1.test.ts` „save/load with deaths and spawns” przekracza limit przy load ok. 22 (146 s), osobno przechodzi (nie podnosić limitu)
- Pakiet właściciela: packages/sim

### G-479 Odłożone ciało może trafić środkiem w bryłę (kontener) i w niej zostać
- Status: naprawione (PR #373, 7.11, dwie rundy; `dropSpot` w `carry-system.ts` sprawdza 8 miejsc w odległości promień graczki + promień ciała (przód, skosy, boki, tył), bez miejsca ciało zostaje na ramieniu z podpowiedzią `prompt.body.no-room`; test `carry-drop-solid.test.ts` 19 przypadków, na kodzie sprzed G-479 pada 22 z sondami; próg `SINK` 5 cm do zaostrzenia po G-485)
- Ważność: S3 · Zasięg: `dropBody` w sim stawia ciało 0,6 m przed graczem bez sprawdzania brył; przy kontenerze (391,2..392,8 × −33,6..−32,4) środek ciała wszedł w bryłę i po 30 krokach wypychanie go nie wyciągnęło; sonda renderera (G-458) patrzy wtedy od środka bryły; poprawka w sim: miejsce odłożenia poza bryłami (cofnięcie do gracza albo bok), test w sim; do połączenia z ADR-0075 etap 4 (`settle-body`)
- Pakiet właściciela: packages/sim

### G-459 Bohaterka niesie ciało z wyciągniętym pistoletem
- Status: naprawione (PR #371, 7.11, ADR-0075 etap 2; `handsBusy` w rigu: broń w kaburze w chwycie i przy niesieniu, kamera chowa viewmodel w FPP; testy `grab-pose` i `camera-grab` padają bez zmiany)
- Ważność: S3 · Zasięg: sim blokuje broń przy niesieniu (ADR-0065), ale renderer dalej rysuje pistolet w dłoni
- Pakiet właściciela: packages/engine (renderer)

### G-458 Leżące ciało rysowane na 1,7 m, a kolizja to małe koło: głowa w ścianie
- Status: naprawione (PR #371, 7.11, ADR-0075 etap 2; `body-lay.ts` sprawdza ściany i meble ulicy (`BabylonRenderer.wallRay` przez `connectWorldRays`) i obraca albo odsuwa ciało do 0,5 m; testy `body-lay`, `wall-probe`, `world-rays` padają bez zmiany)
- Ważność: S4 · Zasięg: ciało odłożone albo osuwające się twarzą do ściany wchodzi w nią (głowa w witrynie; poza leżenia sięga 0,8–0,9 m od punktu symulacji w kierunku yaw); poprawka: odłożenie z kierunkiem od ściany albo kolizja leżącego ciała
- Pakiet właściciela: packages/sim (bodies), packages/engine

### G-457 Zwłoki na podniesionym terenie skaczą na y≈0
- Status: naprawione (PR #370, 7.11; `startDeath` zapamiętuje wysokość korzenia (teren z sim + podniesienie chodnika) w `rig.deathGround`, `animateDeath` liczy od niej; testy `characters.test.ts` i `character-deaths.test.ts` padają bez poprawki; przypadek śmierci w locie i na drabinie w G-481)
- Ważność: S3 · Zasięg: `animateDeath` ustawia `root.position.y = 0.12 − sink` w układzie świata, więc ciało na terenie NMT wyżej niż 0 spada pod teren albo wisi; do połączenia z ragdollem
- Pakiet właściciela: packages/engine (renderer)

### G-466 Karta dzielnicy na telefonie zasłania przycisk „Użyj”; po zmianie języka zostaje po angielsku
- Status: naprawione (PR #365, 7.11; karta dzielnicy na telefonie poza „Use” i skokiem, odświeża język; runda 2: w rozmowie węższa kolumna toastów `toasts--talk`, nie wchodzi pod napisy; testy komponentu padają bez poprawki; dialogue-fit, touch-layout, hud-layout 20/20)
- Ważność: S4 · Zasięg: 667×375 przy przyjeździe na Krakowskie Przedmieście karta zasłania „Użyj”, na 800×370 podobnie pierwsza linia podpowiedzi ruchu; karta pokazana przed zmianą języka nie przechodzi na pl
- Pakiet właściciela: packages/ui (HUD)

### G-428 Deptaki bez `width` buforowane na 8 m zachodzą na trawniki (T-199)
- Status: naprawione (PR #366, 7.11; szerokości z ortofoto PZGiK w `corrections-deptaki.ts`: Karmelicka 5 m, grobla 6,5 m, aleja Placu Litewskiego 6 m, ścieżki 1,5/1 m, podwórze w470555118 jako bruk; kostka na trawnikach 68/79/23 → 0/23/2 m², `grass-under-paving` 5 → 0; test pada bez poprawki, build deterministyczny)
- Ważność: S4 · Zasięg: Karmelicka, Szambelańska, Zamkowa ×2; poprawka: `TAG_CORRECTIONS` `width` z ortofoto; trawnik w470555118 na brukowanym podwórzu
- Pakiet właściciela: tools/osm-import

### G-474 Fixer (Kaito) rysuje się jako czarna postać
- Status: naprawione (PR #368, 7.11; `kaito.vrm` niesie COLOR_0 z samych zer, toon shader mnożył albedo przez kolor wierzchołków; loader zdejmuje COLOR_0 z siatek VRM, glTF bez zmian; test `model-cast-colours.test.ts` na każdym pliku manifestu; jasność postaci na zrzucie 6,9 → 40,3)
- Ważność: S2 · Zasięg: model `kaito.vrm` (Sakurada Fumiriya, `manifest.json` rola `fixer`) widoczny w grze jako czarna sylwetka; do zbadania: materiał MToon/tekstury po zmniejszeniu (`tools/shrink_glb.py`), światło NPR, alfa; postać kluczowa dla wątku
- Pakiet właściciela: packages/engine (renderer: modele postaci), packages/app/public/models

### G-450 Goły pas przy fasadach Peowiaków na rogach Kościuszki i przy w67508886 (T-221, T-224)
- Status: naprawione (PR #364, 7.11; 5 obszarów kostki T-221/* i T-224 od fasad do osi chodników, 431 + 998 + 52 → 0 gołych próbek 0,25 m; skan bez zmian, kontrola `facade-footway-bare` przeniesiona do G-470)
- Ważność: S4 · Zasięg: ok. 70 m pierzei Peowiaków i 3 m² przy w67508886; poprawka jak T-210 i T-211 (`ADDED_AREAS` od fasad do osi chodników, obszar na dom); test: zero gołych próbek 0,25 m; przy okazji kontrola `facade-footway-bare`
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-396 Ruina `ruins=yes` rysowana jak cały budynek (T-188)
- Status: naprawione (PR #357, 7.11; w66286396 odbudowany jako Arkady; inne ruiny w G-462)
- Ważność: S4 · Zasięg: 1 budynek (w66286396, skrytka Hebi) · Koszt: średni; test przyjęcia: budynek z `ruins=yes` nie ma okien ani dachu, a jego wysokość ≤ poziom × 3 m; pokrewne G-053
- Pakiet właściciela: tools/osm-import

### G-460 Dołek do 1,0–1,3 m przy północno-wschodnim końcu Arkad (T-218)
- Status: naprawione (PR #357, 7.11; chodnik do a 44, podest 2,2 m na zachód; `pad-dip-uncovered` 33 → 0)
- Ważność: S4 · Zasięg: a 40–43, x 463–465, z 118–121, ok. 12 m², poza płytami chodnika; test: na wschód od ściany poza płytami `rawHeight − groundY ≤ 0,3`; kontrola `pad-dip-uncovered`
- Pakiet właściciela: packages/sim (content Alchemii), tools/glitch-scan

### G-461 Arkady: 12 równych przęseł zamiast 14 z ortofoto (T-218)
- Status: naprawione (PR #357, 7.11; 13 filarów co do 0,00 m z ortofoto; `arcade-rhythm` 0)
- Ważność: S4 · Zasięg: filary z ortofoto w a = 2,95 / 6,25 / 9,9 / 13,6 / 17,2 / 20,8 / 24,55 / 28,25 / 31,75 / 35,4 / 39,1 / 42,95 / 46,4 m; kontrola `arcade-rhythm`
- Pakiet właściciela: packages/sim, packages/engine (Alchemia)

### G-444 `map-city.test.ts` z małym zapasem do 5 s: koszt docinania i drapowania podłoża
- Status: naprawione (PR #363, 7.11; CPU głównego wątku −35/−39%, czas testu ok. 5,2 → 3,4 s przy load 11–18; geometria identyczna bit w bit, test `map-ground-golden`)
- Ważność: S4 (test) · Zasięg: „builds the whole generated Lublin” zużywa ok. 3,8–4,2 s CPU wobec limitu 5000 ms, więc przy load ok. 15 na 4 rdzeniach przekracza limit na każdym commicie; ok. 60% profilu to `ground-cut.ts` (`cutCovers`, `minusTriangle`), `ground-plan.ts` (drapowanie, `planSurface`) i `heightAt` w `map-entries.ts`; profil w scratchpadzie sesji `g444-new.cpuprofile`; bez podnoszenia limitu
- Pakiet właściciela: packages/engine (renderer/mapcity)

### G-465 Krótkie kliknięcie lub stuknięcie ataku gubi strzał (brak krawędzi `fire` w klatce)
- Status: naprawione (PR #359, 7.11; `fire` w klatce to trzymanie albo krawędź naciśnięcia w `virtual-pad.ts` i `keymap.ts`; krótkie kliknięcie oddaje jeden strzał, trzymanie bez zmian)
- Ważność: S3 · Zasięg: `fire` w klatce to stan trzymania (`virtual-pad.ts` `poll()`, `keymap.ts:143`); naciśnięcie i puszczenie między dwoma odczytami wejścia nie oddaje strzału ani nie wybiera „Zabij” w chwycie; przy 15–20 kl./s na telefonie dotyczy stuknięć krótszych niż 50–66 ms
- Pakiet właściciela: packages/engine (input), packages/app (kontrolery)

### G-449 Ogłuszona postać stoi: renderer nie zna stanu `unconscious`
- Status: naprawione (PR #356, 7.11; pozy osunięcia, leżenia, przebudzenia, niesienia przez ramię i odłożenia w rendererze; `knockout-carry.ts` poza `CharacterViews`)
- Ważność: S2 · Zasięg: każdy nokaut (takedown bez zabicia): `render-sync.ts:79` wysyła `unconscious: true`, ale `packages/engine` nigdzie go nie czyta, więc postać zostaje w pozie stojącej; da się ją tylko nieść. Do sprawdzenia przy okazji: poza niesionego ciała i ciała odłożonego po niesieniu
- Pakiet właściciela: packages/engine (renderer: character-animation, character-poses)

### G-447 Zabójczy takedown widziany przez jednego przechodnia nigdy nie jest zgłaszany jako zabójstwo
- Status: naprawione (PR #355, 7.11; `bodyReported` oznacza martwe ciało tylko przy zgłoszeniu zabójstwa, `knockOutCallsOver` usunięte; nokaut przy przechodniu i zwłoki znalezione w trakcie telefonu: −2 zamiast −3 zgodnie z zasadą jednego czynu z ADR-0070)
- Ważność: S3 · Zasięg: świadek dzwoni tylko o napaść, a będąc już w trakcie połączenia pomija zabójstwo; połączenie o napaści oznacza zwłoki jako zgłoszone, bo zabójczy takedown oznacza ciało jak nokaut (ADR-0065, etap 3); potwierdzone sondą weryfikatora #350: `takedown-system.ts:182` woła `noteViolence(..., target.id)`, `civilianWitness` pomija dzwoniącego, `callThrough` → `bodyReported` oznacza martwe ciało; propozycja: strażnik w `bodyReported`/`callThrough`, żeby zgłoszenie napaści nie oznaczało martwego ciała (może zastąpić `knockOutCallsOver`)
- Pakiet właściciela: packages/sim (bodies, crime-system)

### G-433 Na telefonie karta skanu zasłania pasek broni i podpowiedź ruchu
- Status: naprawione (PR #353, 7.11; hacki w siatce 2×2, karta 264×183 px, kółko drążka schowane przy skanerze; zero nachodzeń przy 844×390, 800×370, 667×375)
- Ważność: S3 · Zasięg: 844×390 i 800×370, karta skanu (Kiroshi) nachodzi na pasek broni i podpowiedź ruchu; do kontroli w `touch-layout`
- Pakiet właściciela: packages/ui (HUD, skan)

### G-440 Goły pas 1–1,5 m wzdłuż fasad ul. Kościuszki (T-211)
- Status: naprawione (PR #352, 7.11; 7 obszarów kostki T-211/* od fasad do osi chodników, 927 + 698 → 0 gołych próbek; landuse-bare bez zmian, bo nie liczy zwykłych domów)
- Ważność: S4 · Zasięg: x ok. 8–21, z −127…−182 i wschodnia strona ulicy, ok. 1200 punktów `landuse-bare`; poprawka jak T-210/T-164 (`ADDED_AREAS` kostki do ścian)
- Pakiet właściciela: tools/osm-import

### G-334 Zabójstwo ogłuszonego gangera po nokaucie zgłoszonym wcześniej nigdy nie jest zgłaszane jako zabójstwo
- Status: naprawione (PR #350, 7.11; zwłoki ogłuszonego nie dziedziczą zgłoszenia nokautu, `wronged` czyta `downed.fought`)
- Ważność: S3 · Zasięg: `corpseOf` przenosi na zwłoki `reported` z nokautu (`bodies.ts:75`), więc patrol, który znajdzie świeże ciało, go nie zgłasza; po wczytaniu dobicie ogłuszonego na oczach patrolu też nie jest przestępstwem, bo `wronged` jest przejściowe, a `offend` w `death-system.ts:72` nie czyta `downed.fought`
- Pakiet właściciela: packages/sim (bodies, death-system, crime-system)

### G-434 Pad T1 Alchemii podnosi Świętoduską o ok. 1,85 m (T-209)
- Status: naprawione (PR #343, runda 3, 7.11; T1 trzy pady, ulica ±0,15 m od NMT; kontrola `pad-on-road` 13 → 8)
- Ważność: S3 · Zasięg: jezdnia w230503896, chodnik w232464426, pas postojowy w1514058885 przy x 393–402, z 56–84; poprawka: przyciąć T1, przejście od ulicy ≤ 2 m; kontrola `pad-on-road`
- Pakiet właściciela: packages/sim (content Alchemii), tools/glitch-scan

### G-423 Pomniki przyrody bez swojego gatunku (dęby i topola „Baobab” jako lipy i klony)
- Status: naprawione (PR #348, 7.11; `tree-species-ignored` 4 → 0, dęby i topola z własnymi modelami)
- Ważność: S4 · Zasięg: 3 drzewa na Placu Litewskim; poprawka: `species`/`genus` z OSM (Quercus, Populus), model dębu; kontrola `tree-species-ignored`
- Pakiet właściciela: tools/osm-import, packages/engine (assety)

### G-436 Pas gołego terenu 1–2 m przed Sądem Okręgowym na Placu Czechowicza (T-210)
- Status: naprawione (PR #349, 7.11; `landuse-bare` 108 863 → 108 592)
- Ważność: S4 · Zasięg: x 2–22, z −104,7…−122, ok. 280 punktów `landuse-bare`; poprawka: domknąć nawierzchnię do ściany w69672563 (baza spadnie o ok. 280)
- Pakiet właściciela: tools/osm-import

### G-427 Plac Czechowicza i plac zabaw na Litewskim pod kostką (T-197, T-198)
- Status: naprawione (PR #347, 7.11; `grass-under-paving` 7 → 5; plac zabaw z T-198 był błędną diagnozą, resztka w G-428)
- Ważność: S3 · Zasięg: trawnik `village_green` 308 m² z pomnikiem wychodzi poza obrysy obu placów, więc `openPavings` go nie wycina; plac zabaw 22 m² styka się z trawnikiem; poprawka: odejmowanie wielokątów albo `place=square` bez nawierzchni
- Pakiet właściciela: tools/osm-import (ground)

### G-422 Drzewa o ok. 1/3 za niskie i z wąskimi koronami (Plac Litewski)
- Status: naprawione (PR #345, 6.11; mediana błędu wysokości 4,91 → 0,03 m, `tree-height-vs-nmpt` 47 → 6)
- Ważność: S3 · Zasięg: w grze 6,7–12,2 m, w NMPT mediana 12,7 m, 43 drzewa ponad 15 m; poprawka: skala z NMPT (szczyt w promieniu 3 m minus teren) albo z tagu `height`, zakres skali ok. 0,7–2,2; test: mediana błędu ≤ 2 m; kontrola `tree-height-vs-nmpt`
- Pakiet właściciela: tools/osm-import (props), packages/engine

### G-421 Trawniki pod kostką placów: multipoligon placu bez wyciętych pierścieni `inner` (Plac Litewski i 70 innych kawałków)
- Status: naprawione (PR #344, 6.11; zgłoszenie użytkownika; Plac Litewski 1,75 → 8 012 m² trawy, `grass-under-paving` 68 → 7)
- Ważność: S2 · Zasięg: 71 kawałków trawy, 13 425 m² w mieście, w tym ok. 9 700 m² w Krakowskim (Plac Litewski r7690183 ma w grze 0,01% trawy wobec 31% w rzeczywistości), obrzeża drzew na deptaku, część Placu Krąpca, Nabrzeże (2343; 161) · Koszt: mały; poprawka w `tools/osm-import` (`features.ts`: wyciąć `inner` z nawierzchni) albo w `ground.ts` (odjąć `grass` od `square`/`cobble`); NIE podnosić `SURFACE_LIFT.grass` (wspólne z symulacją, G-130); test: trawa widoczna na placu ≥ 9 000 m², kontrola `grass-under-paving` z bazą zbijaną do 0
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity)

### G-410 Ramki rzadkości w torbie i slotach ekwipunku niewidoczne (kolejność reguł CSS)
- Status: naprawione (PR #342, 6.11; sloty z ramką rzadkości, zaznaczenie białym pierścieniem)
- Ważność: S3 (weryfikator #334: ramki niewidoczne od E4 4c23a7f; rzadkość tylko tekstem) · Zasięg: w `styles.css` reguły `.inv__cell` i `.inv__slot` stoją za `.rarity--*` i nadpisują kolor ramki; od #334 komórki z ikoną mają kolor w stylu, komórki tekstowe (mody, wszczepy) i sloty ubrań nadal nie; zaznaczenie (magenta) wygląda jak kolor rzadkiego
- Pakiet właściciela: packages/ui (inventory)

### G-383 Gołe podłoże na wschód od stanowisk Dworca, x 870–915 (T-185)
- Status: naprawione (PR #339, 6.11)
- Ważność: S4 · Zasięg: ok. 630 m² · Koszt: mały (najpierw ortofoto x 870–920)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: ≤ 0,5 m² gołego poza rabatą

### G-382 Gołe podłoże przy wiacie przystanku w672635871 (T-184)
- Status: naprawione (PR #339, 6.11)
- Ważność: S4 · Zasięg: ok. 98 m² · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: gołe próbki 0,1 m w klinie ≤ 0,5 m²

### G-409 Kontrole skanu glitchy blisko limitu 20 s w CI z pokryciem
- Status: naprawione (PR #336, 6.11; sześć kontroli 2–70× szybciej, raport skanu identyczny bajt w bajt)
- Ważność: S3 (CI) · Zasięg: pod obciążeniem z `VITEST_COVERAGE_SHARD=1`: building-in-set-piece 21,2 s, cable-low 29,7 s (ponad limit), market-piece-on-crowd-lane 15,2 s, lamp-style-change-on-way 13,8 s, paving-overlap-step 6–8 s; na runnerze CI grożą jak `paving-coplanar` w #328; poprawka: przyspieszyć kontrole (pomiar, indeksy), nie podnosić limitu
- Pakiet właściciela: tools/glitch-scan

### G-381 Strzelec staje w promieniu `ARRIVE` od stanowiska, a linia wzroku liczy się z samego węzła: stanowisko bywa bez strzału
- Status: naprawione w #316 (gałąź `held` w `firingPosition`: strzelec dochodzi do węzła, gdy z pozycji nie ma strzału); potwierdzone sondami 6.11 (metro, stary targ, doki), nie odtwarza się na 245a455
- Ważność: S3 · Zasięg: `firingPosition` i `firstStep` w `packages/sim/src/world/nav.ts`; strzelec czeka z zerową prędkością bez końca · Koszt: średni
- Pakiet właściciela: packages/sim (`world/nav.ts`, AI strzelca)
- Test przyjęcia: strzelec dochodzi do gracza albo strzela we wszystkich przypadkach siatki z #316

### G-377 Promień z ulicy do szybu metra trafia w niewidzialny teren pod pawilonem
- Status: naprawione (PR #335, 6.11; skan `metro-shaft-ray` 948 → 0)
- Ważność: S3 · Zasięg: `GroundField.rayHit` maszeruje teren chunka ulicy w obszarze szybu do najbliższej linii siatki, więc trafia w dawną powierzchnię ulicy pod pawilonem; strzelec 0,5 m przed otworem Alchemii B nie widzi gracza w hali i przez 20 s nie strzela; prawdopodobnie też strzały gracza z zewnątrz do hali · Koszt: średni
- Pakiet właściciela: packages/sim (`world/ground.ts`, raycast)
- Test przyjęcia: linia wzroku i strzał z ulicy przed otworem do gracza w hali przechodzą (i odwrotnie)

### G-320 Nakładające się nawierzchnie `square` i `cobble` leżą w jednej płaszczyźnie: migotanie głębi (z-fighting) bruku i płyt w całym mieście
- Status: naprawione (PR #328, 6.11; zgłoszenie gracza z nagraniem; skan `paving-coplanar` 1560 → 0)
- Ważność: S3 (było S4) · Zasięg: 69 par różnych nawierzchni z tym samym `SURFACE_LIFT` 0,08; dwa nakładające się `square` z różnym wzorem spoin dają słabe kropkowane linie (zrzut `shots/g301/after/g301-c.png`); trwale: rysować jeden kawałek z pary (przycięcie nakładek w imporcie)
- Pakiet właściciela: tools/osm-import i packages/engine (mapcity/ground-plan)

### G-401 Napad z mikrozdarzenia otwiera pusty panel rozmowy i odbiera sterowanie
- Status: naprawione (PR #332, 6.11)
- Ważność: S3 · Zasięg: mikrozdarzenie napadu wysyła `EncounterStarted` z pustym knotem `""`; app (`packages/app/src/controllers/compose.ts`, `onEncounter`) otwiera pusty, zakończony panel rozmowy, który blokuje sterowanie, dopóki gracz go nie zamknie
- Pakiet właściciela: packages/app (controllers), packages/sim (micro-events)

### G-400 E2E w CI: przy trafieniu cache `.deb` apt i tak pobiera czcionki z mirrora (15 min)
- Status: naprawione (PR #330, 6.11; setup e2e 887 s → 21 s)
- Ważność: S3 (CI) · Zasięg: przebieg 42237620499 (#327): cache `playwright-debs` trafiony, ale `apt-get install ~/playwright-debs/*.deb` pobrał te same 9 paczek (21,9 MB) z mirrora Azure w 15 min, shard 1 przekroczył 25 min; regresja po G-387 (#319); poprawka: `dpkg -i` na lokalnych plikach
- Pakiet właściciela: .github (Infra)

### G-391 `Ground.rayHit` poza chunkami: promień 2 km małymi krokami, `chunkIndex` liniowo po wszystkich chunkach
- Status: naprawione (PR #325, 6.11)
- Ważność: S3 (wydajność gry i CI) · Zasięg: `packages/sim/src/world/ground.ts:341` (`rayHit`) i ok. l. 164 (`chunkIndex`); pościg strażników przypiętych daleko woła co krok `lineOfSight`; pierwsze kroki do 110 ms, dalej ok. 25 ms; przyczyna G-357, G-390 i wolnych `save-load-away-guards` · Koszt: średni
- Pakiet właściciela: packages/sim (`world/ground.ts`)
- Test przyjęcia: wyniki `rayHit` identyczne (test z wersją referencyjną), złote hashe bez zmian, czasy wymienionych testów wyraźnie niższe

### G-372 Podciąganie (`ledgeAhead`) sprawdza tylko punkt docelowy: na cienką barierkę da się wejść wzdłuż jej linii i chodzić po wierzchu
- Status: naprawione (PR #321, 6.11; resztka na czubku dachu podzamcze 591 jako G-393)
- Ważność: S3 · Zasięg: prawdopodobnie barierki w całym mieście; przy windzie Alchemii wymusiło barierki 2,6 m zamiast 1,1 m · Koszt: średni
- Pakiet właściciela: packages/sim (`movement-system`)
- Test przyjęcia: podciągnięcie na bryłę węższą niż ciało albo na krawędź barierki jest odrzucane; barierka 1,1 m nie daje się przejść

### G-390 `save-load-contract-ended.test.ts` przekracza 20 s w CI (przypięci daleko strażnicy)
- Status: naprawione (PR #324, 6.11)
- Ważność: S3 (zatrzymuje CI losowych PR-ów) · Zasięg: „saved away from the docks, the guards of the alarm wait at the office in both games”; ten sam wzorzec co G-357 (krokowanie z przypiętymi daleko strażnikami ok. 10× droższe) · Koszt: mały
- Pakiet właściciela: packages/sim (test)
- Test przyjęcia: najdłuższy przypadek pliku lokalnie ≤ 1,5 s, asercje bez zmian

### G-345 Gołe podłoże wokół stanowisk Dworca Autobusowego (x 808–870)
- Status: naprawione w #318 (6.11, 0fc0023; `T-170/*`, trawnik przed pawilonami jako `flowerbed`)
- Ważność: S4 · Zasięg: ok. 1000 m² w x 808–870, z 366–395 (pas między ścieżką w227698420, chodnikiem w227698409 i stanowiskami, z gruntem pod zadaszeniem w458862470); też pas na północ od kiosku w73833929 (z 434–442, x 780–816) · Topografia: T-170 (kurator: pod zadaszeniem ok. 453 m², przed pawilonami ok. 535 m², na północ od kiosku ok. 160 m²)
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`), przegląd kuratora

### G-347 Gołe podłoże wzdłuż parkingu w227698441 przy ul. Nowy Plac Targowy (T-172)
- Status: naprawione w #318 (6.11, 0fc0023; `T-172/pas-parkingu` asfalt, latarnia przed autami, `T-172/chodnik-przy-hali`)
- Ważność: S4 · Zasięg: x 672–726, z 436–448, ok. 100 m² (pas 1,2–1,9 m od jezdni w40050943, klin przy chodniku w227698428, szczelina ok. 5 m² przy (725,4; 437)) · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`; pas (a) asfalt jak jezdnia albo parking, nie kostka; klin (b) kostka chodnika)
- Test przyjęcia: gołe próbki 0,1 m poza budynkami w x 672–727, z 434–449 ≤ 0,5 m² (szwy); parking w227698441, chodnik i jezdnia na wierzchu

### G-350 Gołe podłoże przy al. Tysiąclecia na wschód od Dworca (T-173)
- Status: naprawione w #318 (6.11, 0fc0023; `T-173/chodnik-tysiaclecia-wschod`)
- Ważność: S4 · Zasięg: x 806–872, z ok. 343–360, ok. 470 m² · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: gołe próbki 0,5 m w obszarze ≤ 0,5 m² (szwy)

### G-352 Chodnik przy wschodniej ścianie Bazaru za wąski (T-175)
- Status: naprawione w #318 (6.11, 0fc0023; `T-175/chodnik-przy-bazarze`)
- Ważność: S4 · Zasięg: x 716–721, z 389–413, ok. 30–35 m² · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: kostka od ściany hal ok. 5 m, gołe próbki 0

### G-368 AI nie ściga gracza w metrze (hala, zejście, peron, wejścia A i B)
- Status: naprawione w #316 (6.11, 58f3036; graf poziomów przez wejścia metra, `shaftAt` w `heightApart`, `attach()` z wysokością biegu, strzelec wchodzi na węzeł bez strzału z miejsca postoju; siatka 264 pościgów: 176 → 4 bez wyniku)
- Ważność: S3 · Zasięg: ganger zaalarmowany z ulicy, z hali albo z peronu nie dochodzi do gracza w żadnym z 14 sprawdzonych przypadków · Koszt: średni
- Pakiet właściciela: packages/sim (`systems/ai`, nawigacja przez schody i sklepienia)
- Test przyjęcia: pościg z ulicy do hali i z hali na peron dochodzi do gracza w rozsądnym czasie

### G-371 Hala w otwartym wykopie i ulica wychodzą w `heightApart` 1,0 m od siebie, poniżej `LEVEL_GAP`
- Status: naprawione w #316 (6.11, 58f3036; razem z G-368)
- Ważność: S4 · Zasięg: AI (sniper, steering, ganger-walk) może brać halę i ulicę za jedno piętro · Koszt: mały
- Pakiet właściciela: packages/sim (`world/ground.ts`)

### G-387 Shard e2e (1) na granicy `timeout-minutes: 25`: przygotowanie ok. 11 min, testy 13,6 min
- Status: naprawione w #319 (6.11, 354a1cd; cache przeglądarek Playwright i `.deb` czcionek; do potwierdzenia przy drugim przebiegu: „.deb cache hit: true”)
- Ważność: S2 (blokuje scalanie PR-ów z kodem) · Zasięg: `.github/workflows/ci.yml`, job e2e; instalacja, build i pobranie przeglądarek przed testami (10:40 → 10:51), potem 21 testów jednym workerem · Koszt: średni. Przyczyna z logu #317: `pnpm exec playwright install --with-deps chromium` pobiera przez apt 9 pakietów czcionek (fonts-ipafont-gothic, fonts-wqy-zenhei, fonts-unifont, xfonts-*; 22 MB) z lustra azure.archive.ubuntu.com, tym razem 31 kB/s → 10 min 59 s; biblioteki Chromium są już na runnerze. Propozycja: cache `.deb` czcionek albo `~/.cache/ms-playwright` (`actions/cache`, klucz z wersji Playwright) i `install-deps` tylko dla brakujących pakietów; migawka NPR może zależeć od czcionek, więc nie wyrzucać ich bez sprawdzenia
- Pakiet właściciela: Infra/Build (`.github`), QA (`e2e`)
- Poprawka bez podnoszenia limitu (ADR-0046): skrócić przygotowanie (cache przeglądarek Playwright i builda, build raz i artefakt dla shardów) albo trzeci shard
- Test przyjęcia: oba shardy e2e kończą się z zapasem ≥ 5 min na obecnym main

### G-289 Z dachu Alchemii nie ma bezpiecznego zejścia
- Status: naprawione w #312 (6.11, b65bd52; winda Alchemii na dach z mostkiem i tarasem, bramki do nadproża, podświetlone przyciski; weryfikator i kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: zeskok z 11–13 m kosztuje 48–96 HP; dziś dach nieosiągalny
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-373 Odcinek tunelu peronu metra `kanal` A wchodzi 0,4 m w narożnik kamienicy w67498758 (T-181)
- Status: naprawione w #314 (6.11; `w0` −10 → −9,5, test peronu sprawdza `vaults` co 0,25 m)
- Ważność: S4 (niewidoczne) · Zasięg: 0,81 m² podziemia pod obrysem; test `metro-platform.test.ts` sprawdza tylko `rooms`, nie `vaults` · Koszt: mały (np. `w0` −10 → −9,5 albo krótszy odcinek po tej stronie)
- Pakiet właściciela: packages/sim (`content/metro.ts`), tools/glitch-scan (kontrola `metro-vault-in-building`)
- Test przyjęcia: każdy `vault` każdego peronu ma 0 próbek (co 0,25 m) w `inBuilding`; test rozszerzony na `vaults` pada przed poprawką

### G-376 Job CI „Typecheck, lint, architecture, unit tests” przekracza `timeout-minutes: 20`: same testy z pokryciem trwają 18,6 min
- Status: naprawione w #315 (6.11, 63f2bbd; dwie części testów z raportami blob, progi na scalonym pokryciu; części 5 i 11 min, scalanie z typecheckiem 1,5 min)
- Ważność: S2 (blokuje scalanie każdego PR-a z kodem) · Zasięg: `.github/workflows/ci.yml`, job unit (l. 45), `pnpm test:coverage` 1116 s (testy 57%, import 41%; 452 workery, vitest sugeruje `isolate: false`, ok. 31 s mniej) · Koszt: średni
- Pakiet właściciela: Infra/Build (`.github`, konfiguracja vitest w root), QA (najwolniejsze testy)
- Poprawka bez podnoszenia limitu (CLAUDE.md, ADR-0046): podział przebiegu na części (sharding) albo przyspieszenie (izolacja, najwolniejsze pliki, import ciężkich modułów). Pokrycie łączone z części
- Test przyjęcia: job unit kończy się z zapasem ≥ 5 min na obecnym main; progi pokrycia bez zmian

### G-366 Odmowa zmiany rozdania (respec) przy przekroczonej puli wszczepów nie mówi, że trzeba wyjąć wszczep
- Status: naprawione w #313 (6.11, cd6c93e; respec ponad pulą przechodzi, inne odmowy mówią, co zrobić)
- Ważność: S4 (UI/tekst) · Zasięg: toast „Your body won't take any more…”, przycisk Przebudowy aktywny mimo odmowy · Koszt: mały
- Pakiet właściciela: packages/ui, packages/app (`ShopController`), i18n en/pl

### G-088 Zamkowa zapada się o 3,5 m nad tunelem pieszym przed Zamkiem
- Status: naprawione w #306 (6.11, eb33598; pomost Zamkowej nad tunelem w66258159 z `tunnel-decks.ts`, `road-dip-over-tunnel` 1 → 0; AI: pomost z prześwitem > 2 m jest sufitem, gdy prosta NPC→cel przechodzi pod nim; kurator PRZYJĘTE, kształt: T-178)
- Ważność: S3 (proponowana; dojście do Zamku, obejście 6 m od osi) · Zasięg: lokalny · Koszt: średni
- Gdzie: (781.2, 198.8), Zamkowa w154962966 nad w66258159; T-053
- Dowód: GroundField wzdłuż osi: −12,5 → −15,6 → −12,8 m; steepAt prawda na pasie od −8 do +5 m od osi
- Przyczyna (przypuszczalna): NMT bez konstrukcji nad tunelem; ulica bez pomostu (jak BRIDGE_DECKS), a tunel pomija `underground()`
- Pakiet właściciela: tools/osm-import / packages/sim (pomosty)
- Test przyjęcia: kontrola `road-dip-over-tunnel` 1 → 0 (droga z OSM przecina tunel bez wspólnego węzła, a grunt w ±8 m od przecięcia leży > 1 m pod cięciwą; w mieście 34 przecięcia, następne 0,35 m); pod pomostem przejście w66258159 drożne (G-062)

### G-343 Uciekający cywil przełącza się co krok między dwoma kierunkami przy ścianie (ziarna 3 i 7)
- Status: naprawione w #310 (6.11, c9b13d1; trzymana droga po kursie objazdu, próg zawrotu 5π/6, sonda ciała na `STEP_HEIGHT + 0.05`; skoki w przeglądzie 144 przypadków 1414 → 212; złote hashe zmienione świadomie). Resztki: G-369
- Ważność: S4 · Zasięg: ziarno 7, 1002001, gracz 2 m, ok. (309; −99,5): ściana tuż przy końcu sondy 2,5 m, a objazd „na wprost” prowadzi z powrotem obok gracza (242 skoki); ziarno 3, 1002001/1002003, gracz 1 m, ok. (326; −29): `fleeStep` biegnie na zablokowany punkt 6 m dalej (`steerPoint` oddaje cel, objazd pusty), na zmianę z objazdem przy +π/2 (183/186 skoków). Dopisek 6.11 (weryfikacja #305): także warianty z G-328 w zaułku (ok. 309,5; −97,7): ziarno 43, 1002008, gracz (3; 0): 431 skoków, 1,18 m od gracza; ziarno 11 i 7, 1002001, gracz (2; 0): 352 i 417 skoków; ziarna 3 i 29, 1002002, gracz (0; −2): 380 i 129 skoków. Ślad `fleeTurn`: co krok 0 ↔ −π/4, `null` nie pada. Test przyjęcia: w każdym z tych przypadków po 4 s cywil stoi albo ucieka bez przeskoków co krok
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system, `fleeStep`, `bendsBack`)

### G-359 Odmowa wrogiej kliniki: „Ammo and basics, nothing more.”, choć Mori nie sprzedaje amunicji
- Status: naprawione w #307 (6.11, d8352bc; klucz `shop.failure.refusedClinic` en/pl)
- Ważność: S4 (tekst) · Zasięg: komunikat odmowy wspólny dla sklepów; klinika potrzebuje własnego wariantu (en i pl) · Koszt: mały
- Pakiet właściciela: packages/ui (i18n `trade`), packages/core (klucz odmowy per sklep)

### G-331 Deszcz pada pod dachem pawilonu metra i w hali biletowej
- Status: naprawione w #303 (6.11, fd4e7be; deszcz i rozbryzgi kończą się pod dachem pawilonu i w hali)
- Ważność: S4 · Zasięg: wszystkie wejścia metra (widać na zrzutach schodów `shots/metro2/`); do etapu 3 ADR-0071 albo osobno
- Pakiet właściciela: packages/engine/src/effects (deszcz)

### G-333 Drobne usterki po etapie 2 metra (#279)
- Status: naprawione w #303 (6.11, fd4e7be; granitowy stopień przed otworem Alchemii B, próg 0,32 → 0,23 m; reszta drobiazgów z #279 w #284)
- Ważność: S4 · Zasięg: kontrola `metro-shaft-open` (`tools/glitch-scan/test/metro-entrances.ts:131-135`) krucha na zaokrąglenie przy próbce na krawędzi (`z <= w.maxZ`), potrzebny epsilon; `cutGround` (`engine/.../ground-cut.ts:94-95`) liczy każdy trójkąt każdej siatki gruntu (106 ms CPU na 20 chunków), wystarczy wcześniej pominąć siatki bez otworu; Alchemia B: przy rogu otworu bruk 0,32 m pod progiem podestu; Nabrzeże A: okap 0,4 m w murze placu Tessen (T-160); niesprawdzone: wróg w pościgu schodzący za graczem do hali
- Pakiet właściciela: tools/glitch-scan, packages/engine (mapcity), packages/sim

### G-337 Północny chodnik al. Tysiąclecia bez nawierzchni (T-165)
- Status: naprawione w #298 (6.11, d0b3a6b; `T-165/chodnik-tysiaclecia` i `T-165/okap-bazaru`, kurator PRZYJĘTE po drugiej rundzie)
- Ważność: S4 · Zasięg: x ok. 640–790, z ok. 362–383, ok. 670 m² na samym x 705–790; przed halami Bazaru rabaty (nie brukować); także x 764–806 przed frontem Dworca (T-165 pkt 1–2): ok. 136 m² między drogą rowerową w1435832523 a ścieżką w227698420 (x 773–803 rabata, nie brukować) i ok. 50 m² między chodnikiem w1435832518 a drogą rowerową (kostka z wiatami)
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: 0 gołych próbek 0,5 m w obszarze T-165 poza rabatami; propozycja kontroli `paving-sliver` dla całego miasta

### G-357 `pinned-far-sleep.test.ts` przekracza 20 s pod coverage w CI
- Status: naprawione w #302 (6.11, cf1e8fe; podział na przypadki ze wspólnym przebiegiem, najdłuższy pod coverage 9,2 → 2,9 s). Poboczne: krokowanie z przypiętym daleko strażnikiem ok. 10× droższe, do zbadania
- Ważność: S4 (narzędzia testowe) · Zasięg: „a calm guard whose chunk sleeps stays while he stands in a loaded one…” lokalnie ok. 3 s, plik ok. 30 s także na main; w CI pod coverage 20 s. Wzorzec jak #276 i #295: podzielić test albo zapamiętać wspólny przebieg, limitu nie podnosić
- Pakiet właściciela: packages/sim (test)
- Test przyjęcia: najdłuższy test pliku lokalnie ≤ 1,5 s

### G-349 Próg 0,3–0,4 m na zachodnim przyczółku mostu południowego Mełgiewskiej po G-340
- Status: naprawione w #300 (6.11, 5820de7; teren przyczółków na wysokości pomostu, kontrola `deck-abutment-step` 21 → 12; weryfikator i kurator PRZYJĘTE; reszta progów w G-360)
- Ważność: S3 · Zasięg: pomost w50733068 przedłużony przez `bridge-ends.ts` jest poziomy na NMT końca osi (−25,72), a teren wzdłuż 13-metrowej krawędzi przyczółka opada na południe do −26,0…−26,14; na próbkach 0,5 m to skarpa (`MAX_WALK_SLOPE`, ADR-0043): postać idąca z Andersa na wschód 4,75–6,0 m na południe od osi staje w (2414,2–2414,7; 323,3–324,4); pas aut Andersa#126:0 schodzi z pomostu bokiem ze skokiem 0,17 m. Skan nie ma kontroli progu pomost–teren na przyczółkach; `bridge-ends.test.ts` nie pilnuje warunku węzła wspólnego (przypadek ze wspólnym węzłem bliżej niż 15 m od krawędzi)
- Pakiet właściciela: tools/osm-import (`bridge-ends.ts`), packages/sim (terrain/decks), tools/glitch-scan
- Test przyjęcia: postać przechodzi z Andersa na most na całej szerokości jezdni; kontrola progu pomost–teren na przyczółkach (> 0,25 m) = 0

### G-340 Szczelina 1–2 m między jezdnią a chodnikiem obu mostów Mełgiewskiej (T-167)
- Status: naprawione w #293 (5.11, b7bc879; `bridge-fill.ts` wypełnia obrys mostu, `bridge-ends.ts` przedłuża koniec drogi mostowej do krawędzi obrysu; `deck-slot` i `deck-step-face` 0; próg przy przyczółku w G-349)
- Ważność: S2 (spadek 2,5–5 m z mostu) · Zasięg: 2 mosty Nabrzeża, trasa aut · Koszt: mały–średni
- Gdzie: x 2407–2446, z 243–269 oraz x 2423–2457, z 310–324; ok. 148 m²
- Przyczyna (przypuszczalna): pomosty z szerokości jezdni i chodnika z osobnych dróg OSM, bez wypełnienia obrysem mostu (`man_made=bridge` w1123148473/474)
- Pakiet właściciela: tools/osm-import (pomosty z obrysu `man_made=bridge`)
- Test przyjęcia: kontrola `deck-slot` (punkt poza pomostami z pomostem po obu stronach do 2 m i ziemią ≥ 0,5 m niżej) = 0 poza wnęką T-147

### G-344 Most południowy Mełgiewskiej (w50733068): z jezdni na chodnik postać spada 2,6–4,5 m pod pomost (stopień do 2,05 m)
- Status: naprawione w #293 razem z G-340 (5.11, b7bc879; jezdnia i chodnik mostu południowego w jednym poziomie, 0,09–0,17 m)
- Ważność: S2 · Zasięg: jezdnia opada wzdłuż mostu o ok. 2,2 m, pomost chodnika prawie poziomy; z jezdni na chodnik nie da się wejść, po G-340 w rysowaniu stoi tam szara ściana; w Lublinie oba na jednym poziomie. Docelowo wspólny pomost dla obu dróg mostu (por. G-339, T-166) (T-171). Przyczyna: zachodni węzeł w50733068 ok. 8 m przed przyczółkiem, wysokość z NMT na skarpie. Test przyjęcia: kontrola `deck-step-face` (krawędź pomostu z innym pomostem 0,3 m dalej niższym o > 0,3 m, próbki co 0,5 m) = 0 poza T-147
- Pakiet właściciela: tools/osm-import (pomosty mostów), packages/sim (content/lublin decks)

### G-342 Zaplecze Novy bez nawierzchni (T-169)
- Status: naprawione w #296 (5.11, 31f56ed; `T-169/zaplecze-novy`, kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: x 726–756, z 428–441, ok. 270 m² · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`; nawierzchnia utwardzona, nie trawa)
- Test przyjęcia: 0 gołych próbek 0,5 m poza budynkami w prostokącie; parking w227698438 i jezdnia w40050943 na wierzchu

### G-341 Gołe pasy wokół Dworca Autobusowego od północy i wschodu (T-168)
- Status: naprawione w #294 (5.11, a5b773f; `T-168/peron-przy-dworcu` i `T-168/chodnik-przy-dworcu`, kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: x 785–797, z 422–430 (ok. 42 m²) i x 793–808, z 376–428 (ok. 325 m²) · Koszt: mały
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: 0 gołych próbek 0,5 m poza budynkami w obu prostokątach; asfalt stanowisk w66323033 i chodniki zostają na wierzchu

### G-338 Uciekający cywil stoi w miejscu, a kierunek przeskakuje 0 ↔ −π/2
- Status: naprawione w #292 (5.11, c49ab71; `bodyWalk`, sonda ucieczki z szerokością ciała; ziarna 3 i 7 w G-343)
- Ważność: S4 · Zasięg: ziarno 17, przechodzień 1002008, pościg 4 m/s do 2 m, ok. (248,2; −65): sonda 2,5 m pokazuje wolną drogę, a ruch jest zablokowany (242 skoki); także ziarno 3, 1002001/1002003, gracz 1 m, ok. (326,5; −29), 183–186 skoków; ziarno 7, 1002001, gracz 2 m
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system)

### G-336 Pasy gołego podłoża przy Dworcu Autobusowym (T-164)
- Status: naprawione w #291 (5.11, 5f49f0c; `T-164/plac-przy-dworcu` i `T-164/chodnik-novy`, kurator PRZYJĘTE)
- Ważność: S4 · Zasięg: pas między parkingiem w175995587 a chodnikiem w227698423 (ok. 70 m²), plac między chodnikiem a ścianą Dworca w66264171 (ok. 250 m²), pas przy ścianie Novy (ok. 105 m²)
- Pakiet właściciela: tools/osm-import (`ADDED_AREAS`)
- Test przyjęcia: 0 gołych próbek 0,5 m w prostokątach T-164 poza rabatami

### G-330 Pozostałości farby przy pomostach po #275
- Status: naprawione w #290 (5.11, fd3f7ce; linie na końcach mostu na powierzchni, bieg 3 w56965515 na pomoście, `paint-under-deck` z trójkątami na obrysie)
- Ważność: S4 · Zasięg: przy (2446; 245,8) linia krawędzi przechodzi przez obrys pomostu (3 trójkąty, uskok 0,51 m na 0,38 m, niewidoczne); schody przy (732–735; 151–161) przy moście Zamkowej wchodzą pod pomost do 2,54 m pod jezdnią (tak samo na main; `paint-under-deck` pomija trójkąty przecinające obrys, być może celowo)
- Pakiet właściciela: packages/engine (mapcity), tools/glitch-scan

### G-310 Dłonie nie trafiają w szczeble: faza rąk 3,4 rad/m (cykl na 1,85 m) przy szczeblach co 0,3 m
- Status: naprawione w #289 (5.11, 2b87fc7; dłonie trzymają szczeble, faza z wysokości, `CLIMB_SPEED` 1,5 m/s)
- Ważność: S3 · Zasięg: ręce zostają za ciałem i ślizgają się; faza niezwiązana z wysokością; przy 2,2 m/s pełne tempo dałoby ok. 3,7 cyklu/s, więc trzeba zmienić tempo albo prędkość wspinania
- Pakiet właściciela: packages/engine/src/renderer (pozy postaci)

### G-326 Uciekający cywil drga przy objeździe: `steerPoint` przełącza się między drogą prosto a objazdem
- Status: naprawione w #286 (5.11, 9899e16; histereza objazdu `fleeStep`; róg w pościgu zostaje w G-328)
- Ważność: S3 · Zasięg: ziarno 17, −60, przechodzień 1002005, gracz 2 m (25 skoków kąta ok. 0,42 rad) i 1 m (42); `straightWalk` do punktu 6 m przed cywilem raz jest wolny, raz nie; także: w rogu (316; −95) `steerPoint` zawraca „prosto od gracza” niemal wprost na gracza (−1,25 rad), na main przy zatrzymaniu gracza ≥ 2 m ok. 465 skoków; drganie ±0,5 rad w miejscu przy stałym wyborze kierunku (ziarno 23, ok. (262; −81))
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system, `steerPoint`)

### G-332 Plac przed Dworcem Autobusowym bez nawierzchni: wyjście pawilonu metra na gołe podłoże
- Status: naprawione w #285 (5.11, 662209b; `ADDED_AREAS` `T-162/plac-dworca`, obrys kuratora 428,8 m², testy wycofania i węzłów)
- Ważność: S4 · Zasięg: Podzamcze, x ok. 740–764, z ok. 370–377 (ok. 170 m²), wyjście `targ` B (T-162, T-159)
- Pakiet właściciela: packages/sim (treść `lublin`, ręczna nawierzchnia) albo tools/osm-import

### G-318 Zejście chodem z zachodniego dachu przy `targ-escape-2` przelatuje nad balkonem: upadek 9,1 m na posadzkę targu
- Status: naprawione w #288 (5.11, 375456d; balkon `BALCONY_DEPTH` 3,4 m, zejście chodem ląduje na balkonie)
- Ważność: S3 · Zasięg: `targ-escape-2`, balkon z 64–65,3; przy 4,1 m/s graczka mija balkon i ląduje na posadzce targu; do oceny, czy balkon ma łapać, czy krawędź ma być dalej
- Pakiet właściciela: packages/sim (treść targu, ruch)

### G-335 Zapis w locie gubi prędkość: wczytanie zmienia tor lotu
- Status: naprawione w #287 (5.11, 296ab1d; autozapis czeka na podłogę, ręczny zapis w powietrzu z komunikatem; bez zmiany schematu)
- Ważność: S4 · Zasięg: zapis nie trzyma `fall`, `velocity`, `airPeak`, a `compose.ts:169` nie blokuje zapisu w powietrzu, więc każdy zapis w locie wczytuje się z zerową prędkością; do decyzji: blokować zapis w powietrzu (autozapis „w bezpiecznej chwili”) czy zapisywać stan lotu (zmiana schematu)
- Pakiet właściciela: packages/app (compose, autozapis) albo packages/sim i persistence

### G-313 Wczytanie zapisu z paska dachu przy drabinie stawia graczkę na szczycie drabiny
- Status: naprawione w #281 (5.11, d0d30d7; miejsce po podłodze pod graczką, zasięg `TOP_CATCH_REACH` 0,7 m)
- Ważność: S4 · Zasięg: pasek ok. 0,2 × 0,1 m przy krawędzi nad drabiną (t < 0,5 odcinka linia–wyjście, np. `targ-escape-2` (69,2; 9,1; 63,85–64,05)); bez upadku i straty zdrowia. Teoretycznie z ciałem na ramieniu (ADR-0065) system drabin ją pominie i spadnie. Przesunięcie `resumeOnLadderTop` sięga 0,61 m (`targ-escape-1`), a stały test obejmuje tylko `targ-escape-2`
- Pakiet właściciela: packages/sim (`ladder-system.ts`, `resumeOnLadderTop`)

### G-317 Ucieczka cywila pod ścianą drga: kąt skacze o ±0,8 rad co klatkę
- Status: naprawione w #277 (5.11, 11ca247; histereza `fleeTurn` z `bendsBack`, ściana 23 → 3 skoki, pościg jak na main)
- Ważność: S3 · Zasięg: ucieczka przy ścianie; ziarno 3, −60, przechodzień 1002004, gracz w 2 m: ok. 0,4 s, 24 skoki, bo przełącza się kierunek sondy wolnej drogi
- Pakiet właściciela: packages/sim/src/systems/ai (civilian-ai-system, `runFrom`)

### G-327 Testy „zapis bez ukrytego stanu” na przechodniach z tłumu nic nie dowodzą
- Status: naprawione w #280 (5.11, ae546c8; testy wczytania porównują pola przechodnia; test `flee-wall` z #277 nie ma testu wczytania)
- Ważność: S3 (test) · Zasięg: przechodnie z tłumu (bez `key`) nie są w zapisie ani w `stateHash`, więc hash po wczytaniu zgadza się przy dowolnym ukrytym stanie; przejrzeć testy wczytania w `flee-dead-zone`, `flee-wall`, `reputation-tiers` i podobne; porównywać `yaw` i pozycję konkretnego cywila albo używać cywila z `key`
- Pakiet właściciela: packages/sim (testy)

### G-325 Każda `GameSession` w testach kompiluje ink od nowa (ok. 150 ms)
- Status: naprawione w #282 (5.11, fceb8ae; `loadInk`, kompilacja ink raz na źródło)
- Ważność: S4 (czas testów) · Zasięg: prawie każdy test app; pamięć podręczna skompilowanej historii (`compileInk`) przyspieszyłaby cały zestaw
- Pakiet właściciela: packages/narrative

### G-307 Kioski metra stoją przy zabytkach: Plac Litewski 3,8 m od upamiętnienia Andrzeja Struga, Brama Krakowska 10,8 m od Bramy w murach i 2,1 m od tablicy Ludomira Michała Rogowskiego
- Status: naprawione w #279 (5.11, d5c2440; kioski zastąpione pawilonami ponad 80 m od tablic i 25 m od Bramy, T-154)
- Ważność: S3 · Zasięg: dwie stacje metra; zasłaniają zabytek i stoją w murach Starego Miasta (ADR-0042)
- Pakiet właściciela: packages/sim (treść `lublin`, stacje metra), przegląd `topography-curator`

### G-301 Nakładające się kawałki bruku mają różne drapowania (stopnie 1–3 cm, migotanie głębi)
- Status: naprawione w #275 (5.11, cda5b7a; wspólna siatka drapowania 2,5 m, `drapeY` na powierzchni `surfaceAt`; kontrole `paving-overlap-step`, `paint-under-deck`, `paint-lifted-by-deck` z bazą 0; przy okazji znikają linie wiszące do 20 m nad terenem przy (1055; 162))
- Ważność: S4 · Zasięg: np. dwa `square`; jaśniejsze i ciemniejsze łaty o prostych krawędziach; drzazga 8 cm przy (435,3; −94,6)
- Pakiet właściciela: packages/engine (mapcity/ground-plan)

### G-323 Test `reputation-toasts` na granicy limitu CI: 6,5 s pojedynczo, ok. 20 s pod obciążeniem
- Status: naprawione w #276 (5.11, af5e862; chód 20 s, dokładnie 1 toast; pod pokryciem 6,5–7,0 s)
- Ważność: S3 (test; czerwony CI kosztuje cykl) · Zasięg: `packages/app/test/reputation-toasts.test.ts` „gets one toast…”; także `save-crowd-calm` 10,4 s pod obciążeniem. Przyczyna do ustalenia pomiarem, bez podnoszenia limitu (ADR-0046)
- Pakiet właściciela: packages/app (testy)

### G-308 Zejście z dachu na drabinę tylko klawiszem: wejście za krawędź przy drabinie kończy się upadkiem
- Status: naprawione w #273 (5.11, 3e7ca0c; `caughtAtTop` przy zejściu tempem chodu, nigdy w locie po dashu)
- Ważność: S3 · Zasięg: `targ-escape-2` i `targ-escape-3`; upadek z 3,6–4,6 m bez obrażeń, drabina nie łapie
- Pakiet właściciela: packages/sim (ruch, drabiny)

### G-314 Linia metra na mapie przechodzi pod Starym cmentarzem żydowskim
- Status: naprawione w #270 (5.11, 02c7c6d; przebieg al. Tysiąclecia – Kalinowszczyzna – most Lutosławskiego, kontrola `metro-line-protected`)
- Ważność: S3 · Zasięg: lokalny, odcinek `METRO_TUNNEL` (1120; 310) → (1700; 380), ok. 75 m pod w40049437 · Koszt: mały
- Pakiet właściciela: packages/sim (`content/metro.ts`)
- Test przyjęcia: każdy punkt `METRO_TUNNEL` co 5 m poza `PROTECTED_AREAS` i obrysami `historic`/`heritage`/`place_of_worship`; przebieg al. Tysiąclecia – Kalinowszczyzna – most Lutosławskiego (ADR-0071, przegląd kuratora)

### G-315 Możliwe stacje Ogród Saski i Lublin Główny w złym miejscu
- Status: naprawione w #270 (5.11, 02c7c6d; Ogród Saski (−630; −84), Lublin Główny (590; −1840))
- Ważność: S4 · Zasięg: mapa metra · Koszt: mały
- Pakiet właściciela: packages/sim (`content/metro.ts`)
- Test przyjęcia: Ogród Saski (−630; −84) poza obrysem parku i ≤ 30 m od Alej Racławickich; Lublin Główny (590; −1840) ≤ 80 m od w171203532; odgałęzienie z Placu Łokietka ulicami Kozią i Bernardyńską, poza obrysami zabytków

### G-305 Oyaji przy nieufności ma otwarty sklep, ale trzyma się 7 m od gracza (interakcja z 3 m)
- Status: naprawione w #267 (5.11, 8de6c8f; ADR-0070 etap 2, stali mieszkańcy nie odsuwają się z powodu reputacji)
- Ważność: S3 · Zasięg: reputacja −11..−49; w praktyce sklep zamknięty przed progiem odmowy
- Pakiet właściciela: packages/sim (civilian-ai-system)

### G-286 Scalony toast „×N” znika 4,5 s od pierwszego zdarzenia, nie od ostatniego
- Status: naprawione w #265 (5.11, 975fdb2; `expireToast` liczy żywe wpisy, `sameToast` porównuje `keep`)
- Ważność: S4 · Zasięg: każdy scalany toast; identyczne powiadomienie po 4,4 s widać ułamek sekundy; `sameToast` pomija flagę `keep` (dziś teoretyczne)
- Pakiet właściciela: packages/ui (store, toasty)

### G-304 Przy wrogiej postawie Hana kończy rozmowę przed sprawdzeniem kursu od Kaito
- Status: naprawione w #263 (5.11, f3c496d; dostawa od Kaito sprawdzana przed odmową)
- Ważność: S3 · Zasięg: `m4-targ.ink`, knot `hana`; paczki nie da się oddać, kurs przepada z karą −4 u fixerów
- Pakiet właściciela: packages/narrative

### G-306 Blokada kursora zostaje na canvasie po otwarciu menu klawiszem I zaraz po starcie
- Status: naprawione w #264 (5.11, 902d7a5; `wantsLock` i zwalnianie spóźnionej blokady)
- Ważność: S3 · Zasięg: desktop; zgoda na blokadę przychodzi po naciśnięciu I, `releasePointerLock` nic nie robi, bo flaga `locked` jest jeszcze fałszywa; kliknięcia w ekwipunek trafiają w canvas
- Pakiet właściciela: packages/engine/src/input (browser-input) i packages/app (pointer-focus)

### G-293 Plama reflektora niskiego patrolu ma ciemny środek: widać tylko jasny pierścień, miejscami przerwany
- Status: naprawione w #260 (5.11, fbfac59; plama na rysowanym bruku, `drapeHeightAt`)
- Ważność: S3 (proponowana; każdy zawis każdego patrolu, plama ma być jednolitym kręgiem światła) · Zasięg: wszystkie patrole na `high` i `medium` przy zawisie 4,6–7,7 m nad brukiem · Koszt: do ustalenia
- Gdzie: deptak (127,1; −55,0), oko (136; −54) 9,5 m od drona; to samo na zrzutach z drugiego miejsca (`r4-plama-a-*`)
- Dowód: zrzuty `/tmp/claude-0/-home-user-SpinalTap/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/shots/drony-niskie/r4-plama-b-4.7m.png` (pierścień z ciemnym wnętrzem i wcięciem po prawej), `r4-plama-a-6.0m.png`, kolaże `r4-plama-a-kolaz.png` i `r4-plama-b-kolaz.png` (ciemny środek na każdej wysokości 4,7–7,7 m). Jasny pas jest węższy niż zewnętrzna połowa promienia, a wnętrze ma kolor bruku albo ciemniejszy
- Przyczyna (przypuszczalna): nie widać wewnętrznego wachlarza plamy (`withBeam` w `packages/engine/src/renderer/drones/patrol-models.ts`: 32 trójkąty od środka do pierścienia 0,5 z jednym narożnikiem zdublowanym) albo części pasa. Nawinięcie obu części jest zgodne (`GeometrySink.quad` układa je według normalnej UP), cienia drona nie ma (ADR-0058). Do sprawdzenia: głębia lub kolejność rysowania wnętrza względem bruku (`layPool`, `pavingAt`, `POOL_LIFT` 0,02 m), przebieg G-bufora i obrysu w miejscu plamy oraz zostawianie plamy po `POOL_RELAY` przy zmianie slotu
- Pakiet właściciela: packages/engine (renderer/drones, npr)
- Test przyjęcia: zrzut FPP z tego samego oka i czasu (`r4-plama-b-4.7m.json`, t 127,12) pokazuje jednolity jasny krąg bez ciemnego środka i wcięć na wysokościach 4,7–7,7 m; test bez renderera: po `placePool` każdy niezdegenerowany trójkąt plamy leży nad brukiem (y ≥ bruk + `POOL_LIFT` − 1 mm) i ma normalną skierowaną w górę; migawka NPR i budżety bez zmian

### G-299 Wejście frontowe hali Alchemii na cokole 1,23 m bez stopni
- Status: naprawione w #259 (5.11, 5470042; bryła hali w narysowanych ścianach, lada, stojak, policzek biegu, balkon, stopnie frontu)
- Ważność: S4 · Zasięg: front zasłonięty bryłą (G-298); model nie rysuje stopni
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-298 Korpus kolizji hali Alchemii wystaje poza ściany modelu
- Status: naprawione w #259 (5.11, 5470042; bryła hali w narysowanych ścianach, lada, stojak, policzek biegu, balkon, stopnie frontu)
- Ważność: S3 · Zasięg: z przodu z 5,2–6,1 ok. 0,9 m niewidzialnej ściany nad cokołem, z tyłu z −6,1…−5,54 ok. 0,5 m; także na main
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-297 Niewidzialna ściana na krawędzi podestu hali Alchemii
- Status: naprawione w #259 (5.11, 5470042; bryła hali w narysowanych ścianach, lada, stojak, policzek biegu, balkon, stopnie frontu)
- Ważność: S3 · Zasięg: x 2,24: model rysuje podłogę balkonu 6,64 na zachód (x 1–2,2, z 2,5–4), a kolizja korpusu i skosu dachu (9,9 i 11,51 m) ją zasłania
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-288 Zewnętrzne schody hali Alchemii to pełny prostopadłościan do 7,35 m
- Status: naprawione w #257 (5.11, 3a5b56d; schody hali chodzone do podestu 6,64 m)
- Ważność: S4 · Zasięg: `HALL_PARTS[2]`: widać otwarte stopnie, nie da się wejść, pod biegiem niewidzialna ściana; żaden test nie pilnuje, że części hali nie wystają ponad dach
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-287 Drzwi i witryny stoisk Alchemii wiszą nad brukiem od Świętoduskiej
- Status: naprawione w #257 (5.11, 3a5b56d; stopnie z bruku do każdego stoiska)
- Ważność: S3 · Zasięg: podłoga 1,04–1,24 m nad brukiem przy środku frontu stoisk 2, 3, 5, w rogach do 1,88 m; brak stopni i ramp; `placeAlchemiaModule` stawia moduł na najwyższym punkcie rzutu
- Pakiet właściciela: packages/sim (content/alchemia.ts)

### G-278 Wyszukiwanie pomostu na szwie chunków bierze tylko pierwszy chunk
- Status: naprawione w #256 (5.11, 2ec6e1f; pomosty sąsiadów sięgające granic chunka)
- Ważność: S4 · Zasięg: punkty dokładnie na granicy chunków (np. z = 160 przy wiadukcie Zamkowej): wyszukiwanie pomostu (`decksAt`/most) patrzy tylko w pomosty pierwszego chunka, więc w tych punktach bieg schodów wychodzi bez płyty wiaduktu nad nim · Koszt: mały
- Poprawka: na szwie brać pomosty obu chunków (albo indeks pomostów niezależny od chunka); test w punktach z = granica
- Pakiet właściciela: packages/sim (world/deck)

### G-294 Wróg z podejrzeniem obraca się do gracza, którego nie widzi
- Status: naprawione w #254 (5.11, d695c0e; podejrzliwy wróg obraca się tylko do widzianego gracza)
- Ważność: S3 · Zasięg: każdy niezaalarmowany wróg z podejrzeniem > 0 (`HoldPosition`, `ganger-ai-system.ts:135`, `faceTowards(this, this.seen.player)`); gracz 25 m w bok za ścianą: obrót 1,47 → 0 rad w 0,25 s; powinien patrzeć na ostatnie widziane miejsce
- Pakiet właściciela: packages/sim/src/systems/ai

### G-284 Winda nie działa albo jej nie ma
- Status: naprawione w #312 (6.11, b65bd52; winda Alchemii na dach z mostkiem i tarasem, bramki do nadproża, podświetlone przyciski; weryfikator i kurator PRZYJĘTE)
- Ważność: S3 · Zasięg: winda z treści (estakada, ADR windy z bramkami); do ustalenia, która i gdzie
- Pakiet właściciela: packages/sim i treść lublin; docelowo winda w Alchemii (backlog)

### G-283 Okno dialogowe od razu przewija się w dół i często się scrolluje
- Status: naprawione w #251 (5.11, 5ff20cc; napisy tylko bieżącego kroku w lewym dolnym rogu, historia za przyciskiem, HUD ukryty w rozmowie, strzałka przy przepełnieniu)
- Ważność: S3 · Zasięg: dialogi z NPC
- Pakiet właściciela: packages/ui

### G-282 Karabin Tessen w FPP ma model pistoletu
- Status: naprawione w #253 (5.11, 48c9546; FPP pokazuje model aktywnej broni z własną pozycją; własne modele rewolweru, strzelby i karabinu w pracy)
- Ważność: S3 · Zasięg: widok FPP z karabinem Tessen; możliwe także inne rodzaje broni bez własnego modelu
- Pakiet właściciela: packages/engine (renderer, broń) i assety

### G-274 Skraj wiaduktu Zamkowej nad biegiem w56965515 rysowany, ale bez podłogi: spadek 1,7 m przez bruk (po #233)
- Status: naprawione w #233 (4.11, cfd3a73, razem z G-255)
- Ważność: S2 (proponowana: gracz spada przez widoczną nawierzchnię na trasie Brama Grodzka–Zamek) · Zasięg: lokalny, trasa główna · Koszt: mały
- Gdzie: T-144; pas 1,5–2 m wzdłuż północno-zachodniej krawędzi pomostu w232362907 od (729,0; 157,0) do (733,5; 162,0), `stare-miasto-1-1` i `podzamcze-1-0`, ok. 10 m²; w mieście 1 miejsce
- Dowód: sonda `topo-cross` (przekroje w poprzek osi wiaduktu co 1 m od przyczółka): na 223dedc `groundY` spada z −13,57 na −15,31 między 2,0 a 2,5 m od osi, a `deckAt` obrysu wiaduktu (rysowanego) sięga 4,0 m; uskok 1,74 m (t = 2–5), 1,2 m (t = 6), 0,57 m (t = 7). Siatka 0,5 m: 40 punktów obrysu wiaduktu z gruntem niżej o ponad 0,25 m. Na main 8b8ee07 pomost do 4,0 m bez uskoku. Zrzut autora `shots/g255/tpp-z-dolu.png`: stopnie biegu 2 wchodzą pod płytę pomostu
- Przyczyna: `FLIGHT_DECKS` (`content/lublin/decks.ts`) kładzie pas biegu 3,8 m (`FLIGHT_HALF` 1,9) na osi z OSM, a ta leży ok. 3,9 m od osi wiaduktu, na krawędzi obrysu pomostu (pół szerokości 4 m); `beside` w `deckAt` oddaje bieg stopom w całej części wspólnej, a renderer (`Decks.heightAt`, `planSurface` kawałka mostu) rysuje płytę wiaduktu na całym obrysie i nie stawia fasady na tej krawędzi (sąsiedni pomost biegu)
- Poprawka: pas biegu przy moście przycięty do obrysu pomostu (bieg zaczyna się za krawędzią wiaduktu, jak we wnęce na ortofoto PZGiK) albo przesunięty na zewnątrz o część wspólną; `beside` tylko tam, gdzie pomost biegu jest nad gruntem poza obrysem mostu. Bez zmiany obrysu wiaduktu (zgodny z balustradą na ortofoto)
- Pakiet właściciela: packages/sim (content/lublin/decks.ts, world/deck.ts)
- Test przyjęcia: w obrysie każdego kawałka mostu `groundY` nie leży niżej niż pomost o więcej niż `STEP_HEIGHT` poza przejściami pod mostem (G-062); kontrola skanu `deck-drawn-over-flight` 40 → 0; testy G-255 (`flight-walk`, `flight-chase`) dalej zielone

### G-255 Garb w biegu schodów w56965515 przy pomoście wiaduktu Zamkowej: uskok 2,9 m i bieg pod prąd
- Status: naprawione w #233 (4.11, cfd3a73; 9 rund: wnęka w pomoście wiaduktu T-147, pomost biegu zgodny z rysunkiem, nawigacja NPC z maską krawędzi pomostu przy biegach; kurator: zgodne z uwagami)
- Ważność: S3 (proponowana: uskok 2,9 m w środku schodów, gracz spada albo AI się zatrzymuje) · Zasięg: 1 droga (3 kawałki pasa w dwóch chunkach), możliwe dalsze z kontroli `steps-riser-tall` · Koszt: mały do średniego
- Gdzie: T-131; w56965515 bieg węzeł 2 → 3 (734,1; 163,9) → (729,5; 159,9), Podzamcze/Stare Miasto, granica chunków z = 160
- Dowód: `planSteps` na `groundY` (sonda `topo-g236-flight.txt`, 5757fae): stopnie na pomoście y −13,48 do x ≈ 733,4, potem podstopnica 2,92 m na teren −16,41, dalej stopnie w górę do −15,28 przy węźle 3 (flight ma `incline=down`); kawałek tego biegu w `stare-miasto-1-1` (730,8; 159,6) leży płasko na pomoście −13,51 obok −15,4 za granicą chunka. Stan sprzed #219 identyczny
- Przyczyna: pas biegu 3 m idzie ok. 4 m od osi wiaduktu i częściowo leży w obrysie pomostu, więc `groundY` daje tam pomost (stopnie w kawałku pasa nad nim stoją na pomoście, reguła sufitu G-062 tego nie zmienia), a tuż za krawędzią pomostu interpolowany NMT spod wiaduktu (−16,4..−16,8), niższy od końca biegu
- Poprawka: bieg ze `incline` przy pomoście dostaje rampę od wysokości pomostu na węźle wiaduktu do terenu na końcu (jak `flightRamps`, ale z pomostem jako górą), a schody nie biorą pomostu z `groundY` poza węzłem na wiadukcie; razem z G-062
- Pakiet właściciela: packages/sim (content/lublin: shape, decks), packages/engine (steps-plan)
- Test przyjęcia: profil biegów w56965515 maleje od −13,5 do −17,1 bez podstopnicy ponad 0,3 m; kontrola `steps-riser-tall` (podstopnica `planSteps` na `groundY` > 0,5 m) baza 7 → co najwyżej 6

### G-275 W TPP przy celowaniu z bliska (zwłaszcza w kucaniu) postać zasłania cel
- Status: naprawione w #243 (4.11, 93568a1; FPP: ADS 4 cm niżej i bez podrzutu lufy, zasłonięcie 66–85% → 0%; TPP ramię 0,55 m, zmiana ramienia bez rozjazdu; zgłoszone przez użytkownika)
- Ważność: S3 (zgłoszenie gracza, podstawowa mechanika strzelania) · Zasięg: kamera TPP (`packages/engine/src/camera/camera-rig.ts`: `TPP_DISTANCE` 2,2 m, `TPP_SHOULDER_OFFSET` 0,55 m z `packages/sim/src/world/hitscan.ts`, `TPP_HEIGHT_OFFSET` 0, `TPP_ADS_PULL` 0,45; w kucaniu kamera tylko obniża się z `eyeHeightAt`), cel z przyłożenia i do kilku metrów · Koszt: średni
- Rozwiązania branżowe do połączenia: (1) przy celowaniu i w kucaniu większe przesunięcie przez ramię i lekko w górę (postać ucieka na bok kadru); (2) zmiana ramienia klawiszem/padem (akcja wejścia, i18n, opcje sterowania); (3) przezroczystość albo wzór kropek (dither, pasuje do NPR) postaci, gdy zasłania celownik lub kamera jest blisko; (4) strzał z promienia kamery z poprawką lufy, żeby trafienie było tam, gdzie celownik, przy dużych przesunięciach (hitscan w `sim` już liczy punkt startu z kucaniem: sprawdzić zgodność, bo stałe przesunięcia są w `sim`)
- Pakiet właściciela: packages/engine (camera, npr), packages/sim (hitscan: stałe przesunięć, jeśli się zmieniają; złote hashe), packages/engine/src/input (zmiana ramienia), packages/ui (opcje)
- Test przyjęcia: test kamery bez renderera: w kucaniu z celem 1–3 m przed postacią celownik nie leży w rzucie sylwetki postaci (albo postać jest w tym czasie wygaszona); test trafienia: punkt trafienia = punkt pod celownikiem przy obu ramionach; zrzuty przed/po (stanie, kucanie, cel z bliska, oba ramiona) dla użytkownika; budżety bez wzrostu

### G-280 Dash uruchamia ochronę Tessen (security) w siedzibie Tessen
- Status: naprawione w #249 (4.11, bff2d26; zryw w przebraniu z wagą 0,08 przez odnowienie, pojedynczy nie demaskuje, seria 5–8,5 s wobec sprintu 0,5–1,6 s; decyzja użytkownika, notka w ADR-0033)
- Ważność: S3 · Zasięg: użycie umiejętności Dash na terenie Tessen; prawdopodobnie ruch umiejętności liczony jako wtargnięcie albo atak
- Pakiet właściciela: packages/sim (systemy przestępstw i ochrony)

### G-281 Przy złej reputacji setki powiadomień bez przerwy
- Status: naprawione w #248 (4.11, afa615c; znacznik ucieczki resetowany dopiero 14 m od gracza, scalanie identycznych toastów „×N”, 30 s ciszy dla tej samej reakcji frakcji; 696 → 1 w teście sesji; zgłoszone przez użytkownika)
- Ważność: S2 (proponowana: zalewa ekran) · Zasięg: zła reputacja w mieście; każdy uciekający lub reagujący NPC zdaje się generować własne powiadomienie
- Poprawka: scalanie i limit powiadomień tego samego rodzaju; decyzja o samej panice w backlogu (reputacja)
- Pakiet właściciela: packages/ui (powiadomienia) i packages/sim (źródło zdarzeń)

### G-279 Kamera przechyla się w osi i obrót kręci całym obrazem zamiast postacią
- Status: naprawione w #246 (4.11, 45aad32; `updateUpVectorFromRotation`: wektor „góry” kamery z bieżącego obrotu w każdej klatce; zgłoszone przez użytkownika)
- Ważność: S2 (proponowana: utrata sterowania) · Zasięg: niejasny, „w pewnym momencie” gry; do odtworzenia (ślad, nagranie)
- Pakiet właściciela: packages/engine (camera)

### G-268 Kable przęseł nad ulicą wiszą za nisko, kilka pod ziemią
- Status: naprawione w #244 (2.11, b225f89; runda 2 @ ae0a0f2 PRZYJĘTE; przęsła < 3,45 m: 21 → 0, telefon 5 → 0; kontrola `cable-low` baza 0)
- Ważność: S4 (S3, jeśli kabel przecina przechodniów na wysokości głowy) · Zasięg: 11 przęseł niżej niż 2,5 m nad rysowaną nawierzchnią, m.in. x≈996, z≈568 (do −7,8 m, pod ziemią), x≈520, z≈171 (−2,6 m), x≈634, z≈124 (2,1 m) · Koszt: mały
- Przyczyna (do potwierdzenia): wysokość przęsła liczona od podstawy budynku na zboczu, nie od nawierzchni pod przęsłem
- Poprawka: najniższy punkt przęsła ≥ ok. 3,5 m nad nawierzchnią pod nim (albo przęsło pominięte); kontrola skanu `cable-low` (punkt przęsła < 2,5 m nad nawierzchnią) baza z main → 0
- Pakiet właściciela: packages/engine (renderer/mapcity, `spanCables`)
- Także: na zrzucie dolnej Grodzkiej (x≈615, z≈15) linia na wysokości ramion przechodnia, źródło nieustalone

- Potwierdzone (weryfikator #238): (996; 568) −7,78 m, (996; 569) −6,22, (995; 576) −5,60, (995; 568) −4,41, (520; 171) −2,65, (520; 172) −2,23, (635; 124) 2,12 m; linia na Grodzkiej (615; 15) to nie kabel przęsła (może kable słupów).
### G-270 Drzwi bez widocznych futryn
- Status: naprawione w #241 (2.11, c10b1ab; runda 2 @ d818ffb PRZYJĘTE; zgłoszone przez użytkownika)
- Ważność: S3 (zgłoszenie gracza, wszystkie drzwi miasta) · Zasięg: drzwi na fasadach (ADR-0058 etap 9): ościeżnica i nadproże `DOOR_FRAME` (`packages/engine/src/renderer/mapcity/prop-door.ts`: `side` 0,08 m, `lintel` 0,1 m, `depth` 0,2 m) w tym samym kolorze `FRAME_COLOR` #2a2e36 co ciemne skrzydła, więc z kilku metrów skrzydło i futryna to jedna płaszczyzna; drzwi gry (klinika, Neon Koi, ADR-0038) i wejście pokoju kapsułowego (#234) bez obramowania · Koszt: mały do średniego
- Poprawka: widoczna futryna i opaska: szersza ościeżnica (ok. 0,12–0,15 m) i nadproże, opaska wystająca kilka cm przed lico ściany, kolor kontrastujący ze skrzydłem i ścianą (np. jaśniejszy kamienny/tynkowy dla kamienic, metalowy dla sklepów, z palety kitu), próg; te same reguły dla drzwi gry i otworu pokoju kapsułowego; bez nowych wywołań rysowania (w siatce bloku mebli); drzwi nie mogą przez to wejść w szyby, szyldy ani przejazdy (kontrole `door-*` bez wzrostu)
- Pakiet właściciela: packages/engine (renderer/mapcity, rooms, wnętrza gry)
- Test przyjęcia: test engine: futryna szersza od progu i w kolorze różnym od skrzydła i ściany; zrzuty przed/po (kamienica, sklep, klinika, kapsuła) dla użytkownika; budżety i migawka (świadomie, jeśli drzwi w kadrze)

### G-263 Lampy wnętrz świecą przez ściany na ulicę
- Status: naprawione w #239 (2.11, PRZYJĘTE; prostokąt światła `clip` w shaderze toon, płynna moc 35–45 m; klinika i Neon Koi w G-269; próg drzwi nieoświetlony: drobna uwaga)
- Ważność: S4 · Zasięg: światła punktowe wnętrz (pokój kapsułowy `capsule-room-view.ts` `LAMP` 5,5 m, ok. 2,5 m za fasadą Jezuickiej 14; do sprawdzenia klinika i Neon Koi) · Koszt: mały do średniego
- Dowód: światła punktowe shadera toon nie mają przesłaniania, więc lampa wnętrza oświetla też bruk i fasadę przed budynkiem; przy 45–50 m od pokoju włącza się i wyłącza skokowo (wiązanie z siatką wnętrza)
- Poprawka: światło wnętrza tylko dla siatek wnętrza (`includedOnlyMeshes`) albo zasięg przycięty do pokoju; włączanie z płynnym wygaszaniem
- Pakiet właściciela: packages/engine (renderer, rooms)
- Test przyjęcia: zrzut nocą przed drzwiami z lampą i bez: różnica oświetlenia bruku poza progiem drzwi ≤ próg; test, że lampa nie ma w zasięgu siatek ulicy
- Także (weryfikator): pokój nie jest w `ROOM_SITES` (bez zwolnień w `crowd.test` i `neon-off-wall`; dziś bez skutku); niski element modelu wystaje 0,2 m poza bryłę kuchni
- Także (kurator, T-138): na bruku Jezuickiej plama sięga ok. 2,3 m przed fasadę, a Wieży Trynitarskiej (8,5 m) nie dosięga; poza tym topografia jest zgodna

### G-244 Budynki ceglane z OSM rysowane w tynku: `building:material` nie trafia do gry
- Status: naprawione w #237 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: cegła Baszty, Donżonu i Kaplicy; 19 kolorów ścian z OSM; miedziane hełmy w G-272)
- Ważność: S3 (proponowana: rozpoznawalne zabytki w złym materiale) · Zasięg: 4 budynki (6 elementów OSM z `building:material=brick`): Donżon w450180469, Baszta Gotycka w66286376, Kaplica Trójcy w66258167, Brama Krakowska r7224409 (części w617597406, w617597407) · Koszt: średni (pole w danych + paleta fasady)
- Gdzie: T-134; Podzamcze (893,1; 214,6), (941; 214,6), Stare Miasto (512,6; −143), Krakowskie (472,6; −91,2)
- Dowód: import nie przenosi `building:material` ani `building:colour` (tylko `roof:colour` w części dachów); kolor fasady z palety użycia. Po #209 Donżon i Baszta w jasnym tynku kościelnym (zrzut `g232-shots/g232-donzon-po.png`), przed #209 w szarofioletowym tynku `historic`. W rzeczywistości nietynkowana cegła (Brama Krakowska: cegła w części gotyckiej, tynk w nadbudowie)
- Poprawka: import przenosi `building:material` (brick, stone, plaster) i `building:colour` (11 budynków) do danych budynku i części; fasada bierze z nich kolor ściany przed paletą użycia (cegła: czerwonobrązowa, bez tynku); Brama Krakowska rozdzielona po częściach
- Pakiet właściciela: tools/osm-import, packages/engine (renderer/mapcity)
- Test przyjęcia: budynek z `building:material=brick` ma kolor ściany z rodziny cegły; kontrola skanu `brick-plastered` (budynek lub część z `building:material=brick` w OSM z kolorem ściany z palety tynku) 6 → 0

### G-266 Na pierzei Krakowskiego przy Placu Litewskim styl latarni zmienia się przy x 20 bez oparcia w OSM
- Status: naprawione w #236 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: pastorały na całej pierzei placu, decyzja użytkownika)
- Ważność: S4 · Zasięg: Krakowskie Przedmieście x −87…130 (drogi w598108789 i w40049340 z tagami placu w1054556917, nie deptaka); `lamps.kp-deptak` (pastorały) sięga x 20, choć opis planu mówi „od Kapucyńskiej” (tagi deptaka od x 129,7) · Koszt: mały
- Poprawka (decyzja użytkownika 2.11: pastorały): pastorały na całej pierzei placu od x −87 do Kapucyńskiej (`lamps.kp-deptak` wydłużony na zachód), słupy nowoczesne tylko na alejkach wewnątrz placu; kontrola skanu na później: zmiana stylu latarni na osi jednej drogi OSM o tych samych tagach
- Pakiet właściciela: docs/world (plan), tools/osm-import (props)

### G-264 Latarnie OSM na Archidiakońskiej (Stare Miasto) rysowane jako drogowe
- Status: naprawione w #236 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: latarnie OSM w obrysie Starego Miasta jako pastorały; obrys odcina 22 budynki w G-271)
- Ważność: S4 · Zasięg: 2 latarnie `grodzka.street-lamp` → `lamp-road`: (653,9; 39,3), (653,5; 46,6), przy Placu po Farze, 9,8 i 14,9 m od latarni ściennej · Koszt: mały
- Przyczyna: mapowanie `street-lamp → lamp-road` w `tools/osm-import/src/props-kinds.ts:56` („OSM street lamps away from the old town are road lamps”) nie patrzy na miejsce; na Starym Mieście (decyzja użytkownika 2.11: wiodą latarnie stylizowane) powinny być stylizowane
- Poprawka: `street-lamp` w strefie Starego Miasta → stylizowana (np. latarnia ścienna albo pastorał, styl do potwierdzenia przez kuratora); przegląd `topography-curator`
- Pakiet właściciela: tools/osm-import (props)
- Test przyjęcia: kontrola skanu `lamp-road-in-old-town` (zwykła latarnia w obrysie strefy Starego Miasta) 2 → 0
- Także (kurator, T-141): węzły n5830072379 i n5830072380 (`highway=street_lamp`, `layer=1`, bez tagów typu) są wolnostojące, 5–11 m od osi Archidiakońskiej, daleko od ściany. Styl: latarnia stylizowana wolnostojąca (pastorał albo niska latarenka na słupie) w punkcie OSM, nie kinkiet. Te dwa węzły to jedyne latarnie OSM na Starym Mieście

### G-259 Na deptaku Krakowskiego Przedmieścia nowoczesne słupy stoją 1 m od pastorałów
- Status: naprawione w #235 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: na deptaku same pastorały, słupy nowoczesne tylko na alejkach placu; granica stylu przy x 20 w G-266, Archidiakońska w G-264)
- Ważność: S3 (zgłoszenie gracza: charakterystyczne lubelskie latarnie przy deptaku dublowane fabrycznymi) · Zasięg: 16 par `lamp-modern-pole` + `lamp-pastoral` w `krakowskie-1-0` (x 32..227, z −68..−44), odstęp 0,9–2,7 m; do sprawdzenia 2 × `lamp-road` 6,9 m od pastorału w `krakowskie-2-0` (279,7; −89,3), (362,3; −104,3) · Koszt: mały
- Przyczyna: dwa wpisy planu `docs/world/lublin-props.todo.json` mają te same osie deptaka: `lamps.kp-deptak` (pastorał, x 20..440) i `lamps.plac-litewski` (słup nowoczesny), którego `lines` obejmują też odcinki deptaka x 20..240 (`[129.7,-54.9,82.4,-56.3]`, `[240,-66.5,…,129.7,-54.9]`, `[82.4,-56.3,20,-59.4]`), a nie tylko alejki placu
- Poprawka: na deptaku prowadzą latarnie stylizowane (decyzja użytkownika 2.11): odcinki deptaka zdjęte z `lamps.plac-litewski` (słupy zostają na alejkach i obrysie placu), `count` przeliczony; w generatorze reguła: latarnia zwykła (`lamp-road`, `lamp-modern-pole`) nie staje bliżej niż ok. 8 m od stylizowanej (`lamp-pastoral`, `lamp-candelabra`, `lamp-wall-lantern`) przy tej samej ulicy
- Pakiet właściciela: tools/osm-import (props), docs/world (plan)
- Test przyjęcia: kontrola skanu `lamp-plain-by-styled` (zwykła latarnia bliżej niż 8 m od stylizowanej) baza 16+ → 0; tabela z `pnpm osm:props`

### G-252 Złote hashe i testy nie pilnują terenu Trasy Podziemnej; pad wykopu zależy od rozdzielczości siatki
- Status: naprawione w #230 (2.11, PRZYJĘTE z uwagą: pad w metrach, testy pod stopniami, teren bitowo bez zmian; Rynek przy Trybunale bez testu w G-261)
- Ważność: S3 (luka w testach przy ryzykownym obszarze) · Zasięg: przebiegi `determinism.test.ts` nie przechodzą przez Trasę Podziemną ani Rynek przy Trybunale, więc zmiana kształtu terenu tam nie zmienia hasha; pad Trasy Podziemnej (`sites.ts:159`, blend 0,01) jest ustawiony pod węzły siatki 5 m chunka `stare-miasto-0-0`, każda zmiana komórki (także w imporcie) po cichu przesuwa ściany wykopu
- Poprawka: test „grunt pod stopniami Trasy Podziemnej z zapasem ≥ 1 m pod rampą kolizyjną” i „bruk nie wystaje nad stopnie”; pad niezależny od rozdzielczości siatki (granice w metrach, nie w węzłach)
- Pakiet właściciela: packages/sim (content/lublin)

### G-239 Ciało napastnika po wygranym napadzie znika po odejściu gracza ok. 400 m
- Status: naprawione w #229 (2.11, PRZYJĘTE; ciała wroga bez klucza nie są usypiane z chunkiem; nagromadzenie: najwyżej kilka ciał na 30 min, koszt kroku pomijalny)
- Ważność: S4 · Zasięg: po „won” ciało nie ma klucza, a ma chunk ofiary, więc uśpienie chunka zdejmuje je bez stanu (analogia G-219); tak samo po wczytaniu
- Poprawka: jak G-219 (ciało bez chunku), z oceną nagromadzenia ciał (G-196); test z odejściem 400 m
- Pakiet właściciela: packages/sim (micro-events, streaming)

### G-246 Dach namiotowy wieży cerkwi św. Jozafata za stromy, okap ok. 1,5 m za nisko
- Status: naprawione w #226 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: okap y 8,1, szczyt y 9,5, ostrosłup; przesunięcie obrysu cerkwi w OSM w G-257)
- Ważność: S4 · Zasięg: 1 budynek, w1382552285 (270; −9,2), Krakowskie · Koszt: mały (korekta danych)
- Gdzie: T-129
- Dowód: po #209 ściana 8,1 m (okap y 6,5) i dach namiotowy 3 m (stała importu dla wieży bez dachu w OSM), szczyt y 9,5. NMPT GUGiK 0,5 m: wierzchołek y 9,4 w (269,5; −10), okap ok. y 8,0–8,2 przy krawędziach, czyli ok. 1,4 m dachu (ok. 22°); ortofoto PZGiK: jasny blaszany dach namiotowy, rodzaj zgodny
- Poprawka: korekta w `tools/osm-import/src/corrections.ts` z odsyłaczem T-129: `roof:shape=pyramidal`, `roof:height` 1,4 i `height` tak, by szczyt został y 9,5
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: okap w1382552285 y 8,0 ± 0,5, szczyt y 9,5 ± 0,5

### G-256 Skok debugowy robi migawkę z pominięciem `canSave`
- Status: naprawione w #227 (2.11, PRZYJĘTE; `jump` pyta tę samą bramkę `canSave`; sonda weryfikatora: zapis ręczny w walce z `hebi_ganger` bez rozjazdu przez 300 kroków, strażnicy Tessen i pociski w locie niesprawdzone)
- Ważność: S4 (tylko narzędzie debugowe; gracz tego nie widzi) · Zasięg: `packages/app/src/debug-api.ts:154` (`saves.snapshot()`) · Koszt: mały
- Dowód: po #225 wszystkie ścieżki zapisu gracza (slot, szybki zapis, autozapis, ukrycie strony) idą przez `canSave`, a skok debugowy bierze migawkę bez tej bramki, także w chwycie i w walce; skok z takiej migawki odtwarza rozjazd G-253 i G-240 w testach e2e, które go używają
- Poprawka: debugowa migawka przez tę samą bramkę (odmowa z powodem) albo jawny parametr `force` z ostrzeżeniem w logu
- Pakiet właściciela: packages/app
- Test przyjęcia: test sesji: skok debugowy w chwycie odmawia (albo z `force` ostrzega), poza chwytem działa jak dziś

### G-251 Przybudówka Pałacu Lubomirskich w232805924 ok. 6,5 m za wysoka
- Status: naprawione w #224 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: płaski dach y 4,6 w rundzie 2, przesunięcie obrysów zespołu ok. 1 m opisane w T-137, `building:levels` 2 niepotwierdzone)
- Ważność: S4 (proponowana: przy fasadzie południowej od Placu Litewskiego stoi bryła 4 kondygnacji równa pałacowi zamiast niskiej przybudówki; zasłania parter i pierwsze piętro fasady) · Zasięg: 1 budynek · Koszt: mały (korekta tagów, regeneracja `krakowskie`)
- Gdzie: T-137; w232805924 (57,9; 74,3), teren y −1,4
- Dowód: OSM `building=yes`, `layer=1`, bez `height` i `building:levels`; w grze `source: default`, `height` 13, `levels` 4, wierzch y 11,6 (okap pałacu y 11,0). NMPT GUGiK 0,5 m (`scratchpad/topo-g098/dl-nmpt/lubom.asc`, sonda `scratchpad/topo-g249/topo-probe.py`): p10 y 4,6, p50 y 5,1 (p90 12,7 to ściana pałacu w obrysie)
- Przyczyna: OSM bez wysokości, import daje wartość domyślną dzielnicy
- Poprawka: korekta w `TAG_CORRECTIONS` z odsyłaczem T-137: `height` ok. 6,5 (wierzch y 5,1), `roof:shape=flat`, `building:levels` 1 albo 2 według elewacji. Nazwa z tablicy n12281417452 (węzeł obrysu) to G-065, nie mieszać w jednym commicie
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: wierzch w232805924 y 5,1 ± 1 m i co najmniej 4 m pod okapem pałacu; graffiti przy tej ścianie może wrócić (ściana odsłonięta), sprawdzić tabelę `props.generated.ts`
- Przegląd topografii PR #224 (2.11, @ 8e7db42): ZGODNE Z UWAGAMI, nie blokuje. Dach przybudówki w NMPT jest płaski na y 4,6 (p50 5,1 zawiera ścianę pałacu): zalecane `height` 5,8 i cel testu 4,6; `building:levels` 2 niepotwierdzone (1 równie prawdopodobne); przesunięcie obrysów OSM ok. 1 m to T-136, bez nowego glitcha; `props.generated.ts` aktualny (T-137)

### G-253 Zapis w trakcie obezwładnienia: chwyt poza zapisem
- Status: naprawione w #225 (2.11, PRZYJĘTE; zapis ręczny w chwycie odmawia, autozapis czeka do końca chwytu; migawka debugowa w G-256)
- Ważność: S4 · Zasięg: `session.takedown` nie trafia do migawki, a `canSave` nie blokuje zapisu w chwycie; gra wczytana nie ma chwytu, a gra, z której zapisano, go kończy (rozjazd jak G-240)
- Poprawka: `canSave`/autozapis czeka na koniec chwytu (prościej) albo chwyt w zapisie; test hash po zapisie w chwycie
- Pakiet właściciela: packages/app (save-controller, autosave), packages/sim (takedown)

### G-240 Panika tłumu nie trafia do zapisu: wczytana gra rozjeżdża się zaraz po walce
- Status: naprawione w #221 (2.11, PRZYJĘTE; zapis rozlicza zgłoszenia świadków i uspokaja ulicę w obu grach; chwyt przy zapisie w G-253)
- Ważność: S4 · Zasięg: `crowd.state: fleeing` (np. Hideo po walce) poza zapisem; wczytana gra różni się od gry bez zapisu do uspokojenia tłumu (ok. 12 s)
- Poprawka: stan ucieczki tłumu w migawce encji (zapis + migracja) albo wyliczany z zapisanych zdarzeń; test hash co krok po zapisie w trakcie paniki
- Pakiet właściciela: packages/sim (crowd), packages/persistence

### G-236 Schody z `incline` z OSM wznoszą się w grze w drugą stronę
- Status: naprawione w #219 (2.11, runda 3 @ 5757fae PRZYJĘTE; kurator ZGODNE Z UWAGAMI: korekta w56965515 na `incline=down` słuszna, topologia wiaduktu; T-131 poprawiony; garb pod pomostem w G-255, portal bez stopni w G-229)
- Ważność: S4 · Zasięg: 2 z 48 dróg schodów z `incline` w prostokątach map · Koszt: mały do średniego
- Gdzie: T-131; w56965515 pod wiaduktem Zamkowej (736,8; 161,0) → (727,3; 164,0), Podzamcze/Stare Miasto, brzeg chunka z = 160; w66335060 (603,5; −184,6) → (597,3; −185,3), Stare Miasto
- Dowód: teren gry (`SHAPED_TERRAIN`, bez pomostu wiaduktu) na węzłach w56965515: −15,87, −16,76, −15,33, −17,13 przy OSM `incline=up` (sprostowanie kuratora przy #219: droga zaczyna się na pomoście wiaduktu i schodzi, więc błędny był tag OSM, nie teren); w66335060: −2,70 → −2,30 przy `incline=down`, `step_count=7`. `planSteps` stawia stopnie po terenie, więc przy portalu katedry schody szły w dół tam, gdzie w Lublinie idą w górę
- Przyczyna: NMT pod wiaduktem i przy murach to interpolacja (mosty i obiekty usunięte), a schody nie dostają własnego spadku
- Poprawka: dla biegu z `incline` (i `step_count`) wysokości końców z kierunku OSM: wyrównanie terenu wzdłuż schodów (`RAMPS`/`PADS` z uzasadnieniem w T-131) albo spadek biegu liczony w imporcie; razem z G-229
- Pakiet właściciela: tools/osm-import, packages/sim/src/content/lublin (`sites.ts`), packages/engine (steps-plan)
- Test przyjęcia: teren na końcach każdego biegu z `incline` rośnie w kierunku OSM o ≥ 0,1 m na bieg ze stopniami; kontrola `steps-incline-against` 2 → 0

### G-249 Wieże Pałacu Lubomirskich bez bryły, pałac z wysokości domyślnej 3–4 m za niski
- Status: naprawione w #220 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI; dach pałacu 1,0 m i `building:levels=3` dopisane przez orkiestratora; przybudówka w232805924 w G-251)
- Ważność: S4 (proponowana: dwie wieże ok. 20 m stoją 4–6 m nad dachem pałacu przy Placu Litewskim; bez nich i przy za niskim dachu sylwetka pałacu jest płaska) · Zasięg: 1 budynek, 2 wieże · Koszt: mały (korekty tagów jak w T-060, regeneracja `krakowskie`)
- Gdzie: T-136; w1002739983 (83,5; 99,3), w1002739984 (40,3; 102,7), pałac w67508859 (55,8; 87,4)
- Dowód: NMPT GUGiK 0,5 m (kafel `scratchpad/topo-g098/dl-nmpt/lubom.asc`, środek świata (60; 95), ±45 m; pobrany 2.11): wieża zachodnia x 34–40,5, z 99–106, p50 y 17,8; wschodnia x 78–84,5, z 96–102,5, p50 y 17,9, maks. y 19,0; wierzchy płaskie. Dach pałacu p50 y 11,9 (p10 10,8, p90 14,1), w grze wierzch y 8,5 (`source: default`, `height` 10,6, płaski). Obrysy wież z OSM 2–4 m na wschód od NMPT
- Przyczyna: OSM bez `height` dla wież i pałacu; od #216 wieża `man_made=tower` staje się częścią budynku, ale tylko z korektą wysokości (bez niej kontrola `tower-area-missing` ją liczy)
- Poprawka: korekty w `TAG_CORRECTIONS` z odsyłaczem T-136. Wieże: `height` od podstawy pałacu (y −2,1 i cokół 1 m, czyli y −1,1) ok. 19,0, aby wierzch wypadł na y 17,9, oraz `roof:shape=flat`. Pałac: `height` i `roof:height` z profilu NMPT (okap ok. y 11, wierzch dachu y 12–14). Obrysy zostają z OSM, a przesunięcie 2–4 m to sprawa danych OSM, nie gry
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: `tower-area-missing` 2 → 0; wierzch obu wież y 17,9 ± 1 m; wierzch pałacu w ± 1,5 m od NMPT p50 (y 11,9) w środkowym bloku

### G-098 Wieże zmapowane jako `man_made=tower` bez `building` pominięte
- Status: naprawione w #216 (2.11, PRZYJĘTE; kurator ZGODNE Z UWAGAMI: hełm rysowany czterospadowo zamiast ostrosłupa, cegła, okna; wieże Pałacu Lubomirskich w G-249) · Ważność: S3 (od 2.11, przegląd #198: po G-212 Brygidki nie mają żadnej wieży, a prawdziwa ok. 34 m jest dominantą Narutowicza) · Zasięg: 1 obrys w Krakowskim (dawniej 3; wieże pałacu w G-249) · Koszt: mały–średni
- Wysokość: OSM nie ma `height`; z NMPT wieża Brygidek do y 32,4 (teren y ok. −1,2), w imporcie korekta `height` 31,5 i `roof:height` 9,1 z odsyłaczem T-060
- Uwagi kuratora (S4, nie blokują, T-060): hełm rysowany z kalenicą ok. 1,5 m, a NMPT ma jeden wierzchołek (`roof:shape=pyramidal` w tej samej korekcie); cegła bez `building:material` w OSM (G-244); okna dzwonnicy poza G-245, bo część nie ma `tower: true`
- Gdzie: w1090997970 (wieża Brygidek, 161, −229); T-060
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `tower-area-missing` 3 → 2 (zostają w1002739983 i w1002739984, G-249); szczyt w1090997970 y 32,4 ± 0,5 m

### G-248 „Doktor Mori” po polsku także w angielskiej wersji
- Status: naprawione w #218 (2.11, orkiestrator): `shop.clinic.title` w skanerze, test w `wave1-hud.test.ts`
- Ważność: S4 · Zasięg: `packages/app/src/scan-view.ts:20` `"Doktor Mori"` pokazywany graczowi niezależnie od języka; skan go nie liczy (to nie JSX, a „Doktor” nie ma polskich znaków)
- Poprawka: tytuł z katalogu (en „Doctor Mori”, pl „Doktor Mori”) albo nazwa własna z decyzją w katalogu; przy okazji podglądy deweloperskie (`lublin-preview/preview-main.ts:40`, `props-gallery.ts:32`) bez zmian, gracz ich nie widzi
- Pakiet właściciela: packages/app, packages/ui (i18n)

### G-243 Skan i18n nie łapie polskich słów bez polskich znaków
- Status: naprawione w #214 (2.11, PRZYJĘTE; „ruch” w #213; nowa reguła `shown` znalazła jeszcze 2 teksty, przeniesione do katalogów; reszta luk w G-247)
- Ważność: S4 (luka w narzędziu) · Zasięg: `tools/i18n-scan` liczy literały z polskimi znakami; „ruch” w `touch-controls.tsx` przeszedł, baza była 0
- Poprawka: w JSX liczyć każdy tekst węzła (i `aria-label`, `title`, `placeholder`) poza wywołaniami `t()`, z listą dozwolonych (nazwy własne, symbole); baza z nowej reguły, potem w dół
- Pakiet właściciela: tools/i18n-scan

### G-242 Napastnik po wygranym napadzie zachowuje `ai.victim` w grze, ale nie po wczytaniu
- Status: naprawione w #215 (2.11, PRZYJĘTE; luka: brak testu dla „failed” z ogłuszonym napastnikiem, mutacja „czyść tylko przy won” przeżywa; po „failed” żywy napastnik bez klucza teraz rezygnuje z pościgu)
- Ważność: S4 · Zasięg: `close()` przy „won” nie czyści `ai.victim` (np. `micro:mugging:11:victim`), a zapis tego pola nie trzyma; po przebudzeniu ogłuszonego napastnika `isEngaged` (street.ts:45), `freeToLook` (body-watch-system.ts:31) i `interrupted` (activity.ts:18) różnią się między grą bez wczytania i po wczytaniu (atak na niego jest napaścią tylko po wczytaniu); hash tego nie łapie
- Poprawka: czyścić `ai.victim` w `close()`; test zapis/wczytanie z obudzonym napastnikiem
- Pakiet właściciela: packages/sim (micro-events)

### G-232 Wolnostojące dzwonnice i wieże z `use: historic` rysowane jak kamienice
- Status: naprawione w #209 (2.11, PRZYJĘTE; kurator: ZGODNE Z UWAGAMI, uwagi w G-244 (cegła), G-245 (okna wież), G-246 (dach Jozafata za stromy))
- Ważność: S3 (proponowana: zabytek wygląda jak blok) · Zasięg: dzwonnica św. Mikołaja w680377807, wieża cerkwi św. Jozafata w1382552285 (po G-224 z wysokością z NMPT): rzędy oświetlonych okien i płaski szczyt (zrzut `scratchpad/g224/shots/g224-mikolaj-po.png`)
- Poprawka: budynek z `man_made=tower`/`tower:type=bell_tower` dostaje fasadę wieży (bez okien mieszkań, okna dzwonnicy u góry) i dach namiotowy/hełm; kontrola skanu „wieża z oknami mieszkań”
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import (use)

### G-233 Ciało napastnika mikrozdarzenia niesione na ramieniu znika przy zapisie i wczytaniu
- Status: naprawione w #211 (2.11, zapis v28, PRZYJĘTE): `strayBodies`; ciało niesione w trakcie napadu: zapis zamyka napad jak „left”
- Ważność: S4 · Zasięg: napad (mugging): ciało napastnika niesione przez gracza (`carrying` ustawione) po zapisie i wczytaniu: `carrying` null, 0 ciał. Przed „won” ciało ma klucz `micro:` i odpada w `isMicroKey`, po „won” klucza nie ma i dalej ginie
- Poprawka: ciało napastnika po zakończeniu zdarzenia staje się zwykłym ciałem w zapisie (jak ciała posiłków, G-193); test zapis/wczytanie z niesionym ciałem
- Pakiet właściciela: packages/sim (micro-events, bodies), packages/persistence

### G-216 Kościoły z wysokości domyślnej o 3–15 m za wysokie
- Status: naprawione w #208 (2.11, PRZYJĘTE przez weryfikatora; kurator: ZGODNE Z UWAGAMI, nie blokuje; okap Mikołaja 8,5 zostaje, niższe części obrysu w G-238, wieże proceduralne w G-215): 9 kościołów z NMPT (dach potwierdzony niezależną sondą u wszystkich 9), kontrola `church-over-nmpt` 9 → 0 (w tabeli kontroli dawna nazwa `church-default-height`); kontrola łapie rachunek i domyślne wysokości, nie zły pomiar; do kuratora: okap św. Mikołaja może być 1–1,5 m za wysoko, Świętego Ducha: 16,5 to okap, kalenica 20,4
- Ważność: S3 (proponowana) · Zasięg: szeroki (9 kościołów w trzech dzielnicach) · Koszt: mały (dane)
- Gdzie: T-122 (lista i wysokości)
- Dowód: kalenice w grze przed #208 (`y + height + roof`, `height` zawiera cokół) a kalenice NMPT: Bernardyni 27,7/24,5, Brygidki 27,7/22,0, Świętego Ducha 25,1/20,4 (okap 16,5), Niecała 4 18,0/1,8, św. Jozafata 22,6/11,4, Karmelici 23,0/14,5, św. Piotra 23,3/19,7, św. Mikołaja 21,1/12,5, cerkiew Przemienienia 5,4/−4,3 (T-122)
- Priorytet (kurator, przegląd #207): wyżej, zacząć od św. Jozafata w69916021. Po G-224 wieża (szczyt y 9,5) stoi 6,3 m pod okapem nawy (y 15,8) i 13,1 m pod kalenicą, w rzeczywistości ok. 3,8 m pod szczytem kościoła; bez obniżenia nawy poprawna wieża jest niewidoczna z ulicy. U św. Mikołaja kalenicę mierzyć z dala od koron drzew (por. G-235)
- Przyczyna: `building=church` bez `height` i `building:levels` dostaje 4 kondygnacje i cokół
- Poprawka: korekty `height`/`roof:height` z NMPT w `corrections.ts` (jak G-204)
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `church-over-nmpt` spada z 9 do 0

### G-213 Biegi schodów krótsze niż szerokie rysowane w poprzek
- Status: naprawione w #204 (2.11, runda 3 @ 0995c9d PRZYJĘTE; kurator ZGODNE Z UWAGAMI: każdy pas leży wzdłuż biegu swojej drogi poza znanymi brzegami chunków G-234, uproszczenie usuwa wierzchołki do 4,2 cm; odstępstwa sprzed zmiany T-131 (G-236), T-132 (G-237)): pasy ≥ 0,45 m, kontrola `steps-band-hidden`; bazy `steps-across-run` 1 i `steps-band-hidden` 1 to stan sprzed G-213 na brzegach chunków (G-234)
- Ważność: S4 · Zasięg: 36 ze 121 biegów w mieście jest krótszych niż ich pas 3 m, więc renderer bierze dłuższy bok pasa za kierunek biegu i rysuje stopnie w poprzek (np. w66258166 przy Donżonie, w1312664177)
- Poprawka: zdjąć warunek `w > PATHS.steps` w `flightStrips` (tools/osm-import/src/ground.ts, po #194), żeby każdy bieg krótszy niż szeroki był dzielony na pasy; kontrola skanu „bieg w poprzek”
- Poboczne: wyciąg `krakowskie.json` bez murków (nieaktualny cache kafli, `osm:fetch --only=krakowskie` z siecią); pas bez nawierzchni między brukiem Placu Zamkowego (x ok. 759) a ścieżką w56965514 (x ok. 765)
- Z weryfikacji #194: sąsiednie pasy krótkiego biegu dają stopnie przesunięte w pionie do ok. 0,06 m (`planSteps` próbkuje teren osobno na osi każdego pasa); najkrótszy bieg w1435832499 (1,3 m) wychodzi płaski (rise/count < `MIN_RISER`)
- Pakiet właściciela: tools/osm-import

### G-224 Wieże kościołów z OSM z wysokości domyślnej (wieża cerkwi św. Jozafata; dzwonnica św. Mikołaja w G-235)
- Status: naprawione w #207 (2.11, runda 2 PRZYJĘTE; kurator: ZGODNE Z UWAGAMI): tylko wieża cerkwi św. Jozafata (szczyt y 9,5); dzwonnica św. Mikołaja wydzielona do G-235, nawa Jozafata do G-216
- Ważność: S3 (proponowana; po G-212 to jedyna wieża cerkwi) · Zasięg: 1 wieża (Krakowskie) · Koszt: mały (dane)
- Gdzie: T-129; w1382552285 (270; −9,2), wieża cerkwi św. Jozafata
- Dowód: w grze `source: default`: 13,8 m z cokołem 1 m, szczyt y 12,2; NMPT GUGiK 0,5 m: maks. w obrysie y 9,5 (10,1 w promieniu 4 m od środka to krawędź nawy)
- Przyczyna: OSM ma tylko `building=yes`, `man_made=tower`, `tower:type=bell_tower`, bez `height` i `building:levels`
- Poprawka: korekta `height` 10,1 (nad cokołem) z NMPT w `corrections.ts` z odsyłaczem T-129; to samo dla wieży Brygidek przy G-098
- Pakiet właściciela: tools/osm-import, tools/glitch-scan
- Test przyjęcia: najwyższy wierzchołek bryły w1382552285 (`y + height + roof`) y 9,5 ± 1, `source: height`; kontrola `osm-tower-default-height` z bazą 1 (zostaje w680377807, G-235). Wcześniejsze kryterium „w680377807 y 15,7 ± 1” było błędne (korona drzewa)
- Uwaga kuratora: wieża jest teraz 6,3 m pod okapem nawy w69916021 z wysokości domyślnej (w rzeczywistości 3,8 m pod szczytem kościoła); pełna zgodność dopiero z G-216

### G-231 Mikrozdarzenie: obaj napastnicy powaleni żywcem nie dają wygranej (do potwierdzenia)
- Status: naprawione w #206 (2.11, PRZYJĘTE; potwierdzone prawdziwym `takedown`, ogłuszającym i śmiertelnym; `out()` = brak encji albo `downed`)
- Ważność: S3 (proponowana: brak nagrody za wykonaną akcję) · Zasięg: `runMicroEvent` sprawdza `attackers.every((id) => !byId(…))`, więc powaleni, ale obecni napastnicy nie liczą się jako pokonani; po odejściu gracza „left” bez nagrody i usunięcie powalonych (sonda przez `restoreDowned`)
- Poprawka: pokonany = nieobecny albo powalony; test z prawdziwym takedownem obu
- Pakiet właściciela: packages/sim (micro-events)

### G-219 Powalony żywy posiłek ochrony znika po odejściu gracza ok. 300 m
- Status: naprawione w #203 (2.11, PRZYJĘTE; posiłki bez `chunk` jak ciała, nie są usypiane; sprzątanie powalonych i ciał zostaje w G-196)
- Ważność: S4 · Zasięg: posiłek powalony żywcem ma `chunk: ""`; `chunk-unload` usypia go po chunku, w którym leży, a bez klucza nie zostaje po nim stan, więc znika na zawsze, a `sent` spada do 0 (sonda, ziarno 7: 100 m nadal jest, 300 m już nie, po powrocie brak); pokrewne G-196 (ciała posiłków bez chunku)
- Poprawka: powaleni i ciała posiłków przypisani do chunka, w którym leżą, z zapisem przy uśpieniu i powrotem przy wczytaniu chunka (wtedy `goneReinforcement` z G-209 musi uwzględnić uśpionych, żeby nie płacili XP drugi raz)
- Pakiet właściciela: packages/sim (streaming, reinforcements)

### G-220 Brak testu: powalony, niesiony albo schowany posiłek nie jest „odeszły” dla pamięci hacków
- Status: naprawione w #203 (2.11, PRZYJĘTE; test powalonego, niesionego i schowanego posiłku łapie mutację `filter(!e.downed)`)
- Ważność: S4 (luka w testach) · Zasięg: `goneReinforcement` (`packages/sim/src/world/reinforcements.ts`); mutacja `present` bez powalonych (`filter(!e.downed)`) przechodzi testy G-209, łapie ją tylko sonda weryfikatora
- Poprawka: test, w którym powalony, niesiony i schowany posiłek zostaje w pamięci po zapełnieniu jej odeszłymi (pada z mutacją)
- Pakiet właściciela: packages/sim

### G-197 Drzwi klatek od podwórza: Trasa Podziemna liczona jako ulica
- Status: naprawione w #201 (2.11, PRZYJĘTE przez weryfikatora; kurator: ZGODNE Z UWAGAMI, T-110 poprawione): `undergroundWays` z ekstraktów, kontrola `door-faces-underground` 2 → 0; Złota 6 dostaje drzwi od Złotej; drugie zdjęte drzwi (654,9; 9,0) były na Grodzkiej 7 r3119721, która zostaje bez drzwi (G-227); w66293533 bez drzwi już przed zmianą (G-221)
- Ważność: S4 · Zasięg: 2 drzwi: Złota 6 (667,7; −31,0), Grodzka 7 r3119721 (654,9; 9,0)
- Przyczyna: `facesStreet` w `tools/osm-import/src/props-doors.ts` bierze drogi z `tunnel=yes`, `layer=-1` (Trasa Podziemna, w chunkach zwykły `footway`), więc ściana od podwórza wygląda na ścianę od ulicy
- Poprawka: `facesStreet` pomija drogi z `layer<0` albo `tunnel`; kontrola skanu `door-faces-underground` (baza dziś 2) → 0
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-208 Pamięć utknięcia gangera poza zapisem: posiłki w heacie rozjeżdżają się po wczytaniu
- Status: naprawione w #195 (2.11, zapis v27; runda 2 PRZYJĘTE: strona odchylenia posiłku z `n` nazwana zmianą reguły, walidator `since`/`unstickUntil`, `avoid` do 256 najbliższych; świadomy kompromis: ponad 256 postaci w 8 m da inne obejście po wczytaniu)
- Ważność: S4 · Zasięg: posiłki ochrony w heacie (seed 21 i 5, zapis po 300, 450 i 700 krokach, rozjazd w krokach 209, 59 i 50); `sec2` wciśnięty w `sec1` przy (415,6; −98,9), obejście (unstick) zaczyna się w innym kroku
- Przyczyna: przejściowa pamięć postępu `Progress` w `createGangerAiSystem` (ADR-0025) nie jest komponentem i nie trafia do zapisu
- Poprawka: `Progress` jako komponent z zapisem (nowa wersja zapisu) albo pamięć wyliczana z zapisanego stanu; test zapis–wczytanie dla posiłków w heacie
- Poboczne: `gameOver`, `session.lastThreat`, `player.lastHitBy` (id encji) i `velocity` NPC poza zapisem; stan lotu gracza (`fall`, `airPeak`, `jump`) poza zapisem, więc zapis w powietrzu rozjeżdża się w 1. kroku (weryfikator #185: (2440;545), (490;180), seed 8; pokrewne G-201); walidator przyjmuje `gun.loaded` ponad magazynek i `sniper.perch` spoza tabeli; testy zapisujące martwego gracza porównują stan, którego w grze nie ma
- Pakiet właściciela: packages/sim, packages/persistence

### G-212 Podwójne wieże: proceduralna obok wieży z OSM
- Status: naprawione w #198 (2.11, PRZYJĘTE przez weryfikatora, kurator: ZGODNE Z UWAGAMI, uwagi w T-129/G-224 i G-098): `mappedTower` z OSM i wieże tylko w obrysie; Brygidki bez wieży do G-098, Karmelici Bosi bez wież na trawie
- Ważność: S4 · Zasięg: cerkiew św. Jozafata w69916021 (wieża z OSM w1382552285 przy (270; −9)) i kościół św. Mikołaja w66258180 (dzwonnica z OSM w680377807 przy (879; 545)) dostają dodatkowo proceduralną wieżę (`roof-plan` `addTowers`); Brygidki w66264082: proceduralne wieże, prawdziwa w1090997970 niezaimportowana (G-098)
- Poprawka: `addTowers` pomija kościół, przy którym (w obrysie albo do 10 m) stoi wieża z OSM; rozszerzyć kontrolę `landmark-fake-tower` albo nowa `landmark-double-tower`
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/glitch-scan

### G-203 Schody zamkowe mają 3 m zamiast ok. 10 m szerokości
- Status: naprawione w #194 (2.11, PRZYJĘTE przez weryfikatora i kuratora z uwagami): `correctedLine` z `width=10` dla 5 biegów i 6 podestów, kontrola `steps-narrower-than-walls` baza 0. Uwagi kuratora (ortofoto PZGiK): bieg 2 i bieg 5 przed bramą mają w rzeczywistości ok. 15 m (T-126, G-217); kandelabr (826,2; 235,8) na biegu 5 (T-127, G-205)
- Ważność: S3 (proponowana) · Zasięg: lokalny, ale to oś widokowa Placu Zamkowego · Koszt: mały–średni
- Gdzie: biegi w1435832499, w1305940836, w1305889408, w1305940837, w1306105687, x 766..829, z 238..246
- Dowód: `ground.ts` `PATHS.steps = 3`; murki OSM w231832094 i w231832095 stoją ok. 9,9 m od siebie, na ortofoto PZGiK ok. 11 m; zrzut `zamek-schody`
- Przyczyna: OSM nie ma `width` na biegach; import bierze szerokość domyślną. `TAG_CORRECTIONS` zna tylko obszary, nie linie (to samo potrzebne dla T-050)
- Pakiet właściciela: tools/osm-import (korekta `width` dla linii albo szerokość biegu ze ściskających go murków)
- Test przyjęcia: pas `steps` każdego biegu ma ≥ 9,5 m, a podesty łączą się z biegami bez trawy pomiędzy; kontrola `steps-narrower-than-walls` (baza 1) → 0

### G-209 Cel uploadu `security:<n>` niejednoznaczny przy dwóch posiłkach z tym samym numerem; pamięć hacków 256
- Status: naprawione w #196 (2.11, PRZYJĘTE): część 2 (pamięć hacków) naprawiona przez zapominanie odeszłych posiłków; część 1 nie odtwarza się (`sent` i walidator wykluczają powtórzone `n`)
- Ważność: S4 · Zasięg: gdy żyje powalony posiłek z poprzedniego heatu i nowy posiłek z tym samym `n`, `findTarget` (G-194, `scanner-system.ts`) może trafić w niewłaściwy; `HACKED_MEMORY = 256` (`packages/core/src/progression/progression.ts`): po 256 hackach posiłków (każdy dodaje klucz) najstarsze urządzenia z kluczem wypadają z pamięci i płacą ponownie
- Poprawka: cel uploadu jako `security:<n>@<since>` (klucz z G-202); pamięć hacków osobno dla posiłków albo większa granica z testem; przy balansie (ADR-0059 etap 8) ocenić XP za posiłki w długim heacie
- Pakiet właściciela: packages/sim, packages/core

### G-210 Proceduralna dzwonnica z iglicą na Kaplicy Trójcy
- Status: naprawione w #190 (2.11, PRZYJĘTE; Bernardyni na liście do czasu G-214, bo ich prawdziwa wieża stoi przy południowej ścianie)
- Ważność: S3 (proponowana: fałszywa iglica jest najwyższym akcentem wzgórza zamkowego zamiast Donżonu) · Zasięg: Kaplica w66258167 (941; 214,6), możliwe inne kościoły z listy zabytków bez części i bez `tower` w OSM
- Przyczyna: `packages/engine/src/renderer/mapcity/roof-plan.ts` (`towerSpots`/`addTowers`) dokłada wieżę kościołom bez `building:part`, więc wyłączenie z G-057 nie działa; korona wieży ok. y 19,0, iglica do ok. y 28–30 (Donżon 16,9; prawdziwa Kaplica bez wieży, szczyt zachodni ok. y 16,9)
- Poprawka: bez proceduralnej wieży na zabytkach z `LANDMARK_BUILDINGS` bez `tower` w OSM (albo przepis Z3); kontrola skanu `landmark-fake-tower` (baza ≥ 1); migawka NPR świadomie
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/glitch-scan

### G-211 Teleport (narzędzie zrzutów) na targu i w dokach ląduje we wnętrzu
- Status: niepotwierdzone (2.11, łowca na origin/main 421a10b; do zamknięcia jako odrzucone, nie do odtworzenia)
- Ważność: S4 (gdyby się potwierdziło) · Zasięg: zgłoszone (2689; 247) w dokach i (550; 281) na targu
- Dowód (dane): żaden z dwóch punktów nie leży w żadnym pokoju `INTERIORS` (7 pokoi w 4 wnętrzach: clinic x 318–325, neon-koi x 307–324, trasa-podziemna x 568–585 z ok. -64 do -56, tessen-office x 2530–2542, z 428–438; najbliższy (2689; 247) to Tessen, ok. 190 m dalej; `interiorAt` na y gruntu +0,1 i +1 daje null w obu punktach). Żaden nie leży w obrysie budynku OSM (docki: w173489049 środek 17 m, obrys nie obejmuje punktu; targ: najbliższy w66324547 20,7 m, w66324546 22 m) ani w obszarze set piece (MARKET_AREA x 755–815, DOCKS_AREA x 2520–2594). Wysokość: `groundY` = -22,744 (docki) i -18,44 (targ), `teleport` stawia gracza na `streamer.ground.heightAt` (zrzut JSON: y -22,744, kamera y -21,124), czyli nie pod terenem
- Dowód (zrzuty z gry, `glitch-shots`, yaw 0, pitch 0): docki `/tmp/claude-0/-home-user-SpinalTap/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g211-shots/g211-docks.png`: plac przy ścianie budynku (ciemna ściana po prawej), z lewej granatowa woda/niecka, żadnego wnętrza; targ `.../g211-market.png`: ulica z zabudową, żadnego wnętrza. Niebieski kadr, który widział weryfikator, to najpewniej woda (docki) lub kadr z innego yaw/y; nie odtworzono
- Kontrola `interior-outside-building` (baza 0, tolerancja 0,3 m) nie ma tu nic do zgłoszenia: żadne wnętrze nie sięga tych punktów
- Do zrobienia: zamknąć jako odrzucone (nie do odtworzenia); jeśli weryfikator ma kadr, niech poda yaw, pitch i y teleportu. Opcjonalnie test przyjęcia na przyszłość (QA): `interiorAt` dla (2689; 247) i (550; 281) na gruncie zwraca null
- Pakiet właściciela: bez (packages/sim ani e2e bez zmian)

### G-180 Zapis po śmierci gracza wczytuje się bez game over
- Status: niepotwierdzone (2.11, naprawiacz): żadna ścieżka w app nie zapisuje martwego gracza (obrażenia przed `deathSystem`, `canSave` odrzuca ekran `dead`, pauza wymaga `inControl`, autozapis wymaga `!gameOver` i hp > 0); strażnik `packages/app/test/death-save.test.ts` w PR #193. Poboczne: import spreparowanego zapisu z hp 0 może dać podwójne `PlayerDied` (walidator mógłby odrzucać hp ≤ 0)
- Ważność: S3 do potwierdzenia · Zasięg: zapis przy hp 0 wczytuje się z `gameOver=false` i drugi raz emituje `PlayerDied`
- Pakiet właściciela: packages/sim, packages/app

### G-201 Teren poza chunkami dostępny: reguła „poza wczytanym chunkiem” usypia strażnika obok gracza
- Status: naprawione w #189 (2.11, PRZYJĘTE): `nearFocus` 30 m w `unloadChunks` i `sleepPinned`, także w chunkach; zostaje osobno: strażnik dalej niż 30 m w obcym chunku znika przy uśpieniu własnego
- Ważność: S4 · Zasięg: obszary bez chunków, a z terenem, np. (2440; 545) na północ od Nabrzeża albo pas x 460–520, z > 160 między Starym Miastem a Podzamczem; żywy gracz stoi tam (hp 96), spokojny przypięty strażnik 6 m od niego znika w 1. s, zaalarmowany po 30 s (`sleepPinned`, G-188)
- Poprawka: odległość od gracza zamiast samej przynależności do chunku albo brak dostępnego terenu poza chunkami; pokrewne: spokojny nieprzypięty strażnik w innym wczytanym chunku znika przy uśpieniu własnego (`standing` w `unloadChunks` tylko dla planów dnia i ciał); `ai.victim` z szablonu nie trafia do zapisu; `goAway()` w `contract-site-cleared.test.ts` stawia gracza poza mapą (testy G-195 z martwym graczem); `keepFormer` bez testu integracyjnego
- Weryfikator #189: próg poza chunkami to 30 m (`loadRadius`), w chunkach praktycznie 44 m (histereza usypiania), więc spokojny strażnik 31 m od gracza poza chunkami znika w jednym kroku; w `micro-events.ts` uśpienie obu napastników zamknęłoby zdarzenie jako „won” z nagrodą (dziś wyklucza to geometria `MICRO_SPOTS`, ale nic tego nie pilnuje)
- Pakiet właściciela: packages/sim (streaming)

### G-202 Posiłki ochrony nie dają XP za quickhack
- Status: naprawione w #187 (2.11, PRZYJĘTE; zapis v26): klucz XP `security:<n>@<since>`, decyzja użytkownika „zgodnie ze standardem”
- Ważność: S4 · Zasięg: `grantQuickhackXp` (`packages/sim/src/world/progression-ops.ts`) zaczyna się od `if (!key) return;`, więc posiłek ochrony (bez klucza) nigdy nie daje XP, a strażnik z kluczem daje raz
- Oczekiwane (standard gatunku, bez farmienia): każdy posiłek daje XP za quickhack raz, także po zapisie i wczytaniu; ten sam posiłek drugi raz nic
- Poprawka: klucz XP posiłku z trwałego numeru (`security:<n>` z G-194) z rozróżnieniem kolejnych heatów, jeśli `n` może się powtórzyć po resecie `sent` (np. numer heatu w kluczu); test jednej sesji i zapisu; złoty hash świadomie, jeśli się zmieni
- Pakiet właściciela: packages/sim

### G-204 Wysokości Kaplicy Trójcy (domyślna) i Donżonu niezgodne z NMPT
- Status: naprawione w #188 (2.11, PRZYJĘTE; kurator: wysokości zgodne z NMPT, korona Donżonu na parapecie 16,9)
- Ważność: S3 (proponowana) · Zasięg: lokalny (sylwetka Zamku) · Koszt: mały
- Gdzie: Kaplica w66258167 (941; 214,6), Donżon w450180469 (893,1; 214,6)
- Dowód: NMPT GUGiK 0,5 m. Kaplica: okap ok. y 7 wobec 9,7 w grze, kalenica y 15,3 wobec 14,1; prezbiterium niższe (kalenica ok. y 11). Donżon: korona ok. y 16,4–16,9 wobec 18,6
- Poprawka: `corrections.ts`: Kaplica `height` 21,6 (ściany 13,3 + dach 8,3, wzór importera: walls = height − min(roof, height/2)), `roof:height` 8,3; Donżon `height` ok. 23,3; prezbiterium Kaplicy jako część w etapie Z3 planu
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `landmark-default-height` (baza 3) spada do 2; okap i kalenica Kaplicy oraz korona Donżonu w danych gry co do 1 m z NMPT

### G-185 Stan strażników kontraktu po wczytaniu (hack w toku, uśpieni)
- Status: (a) naprawione w #185 (1.11, PRZYJĘTE w rundzie 2; zapis v25: broń NPC i stan snajpera w zapisie, laser po wczytaniu w fazie `aim`, walidator naboi); (b) i (c) nie odtwarzają się z żywym graczem (artefakt martwego gracza poza mapą), test `save-load-away-guards.test.ts` pilnuje; (d)/(e) w G-208. Zgłoszenie zamknięte.
- Ważność: S3 · Zasięg: (a) hack w toku: seed 9, zlecenie `hack` przy Genzo, połączenie z `quay_terminal`, zapis 565 kroków po połączeniu: w 1. kroku `c1-g1.cooldown` 2,583 w oryginale i 0 po wczytaniu, gracz hp 6 vs 37, inny `rngState`; zapis po 660 krokach: `c1-g2` po wczytaniu stoi na posterunku (2576; −28,6; 421), w oryginale się rusza; (b) `lost` zaalarmowanego strażnika zapisanego poza chunkiem o 1/60 wyżej (`dormant-restore`; seed 77, 10 kroków po alarmie, teleport Genzo+2000, 120 kroków, zapis); (c) `suspicion` uśpionego strażnika: seed 8, aktywny `infiltrate`, wyjście z doków, zapis, powrót na `docks(0,0,120)` i 5 kroków: `c1-g0.suspicion` 0,0266 vs 0,0183 (d) z weryfikacji #165: zapis w trakcie wymiany ognia rozjeżdża się po ok. 150–210 krokach, z posiłkami i z kluczowanym NPC (courier, seed 21: krok 33 na main i HEAD); zapis gubi m.in. `combatant.loaded`, `bloom`, `velocity`, `session.lastThreat` i przechodniów tłumu; (e) z weryfikacji #172: zapis z żywymi, walczącymi posiłkami w trwającym heacie rozjeżdża się w 9. kroku po wczytaniu, także bez ciał (`rngState`, `hp`, `cooldown` broni; stany w `scratchpad/v-g193-c.json`, `v-g193-d.json`)
- Poprawka: cooldown/stan walki strażników w zapisie albo odtwarzane; `dormant-restore` bez dodatkowego kroku; test zapis–wczytanie dla każdego wariantu
- Pakiet właściciela: packages/sim, packages/persistence

### G-200 Test tabeli rekwizytów blisko limitu 20 s w CI po drzwiach
- Status: naprawione w #183 (1.11, PRZYJĘTE; main czerwony od #167 do #183): przyczyna z profilu: `neighbour` w `cityFrames` przeglądał wszystkie 3662 budynki na próbkę co 10 cm, #167 dodał drugie ramkowanie; poprawka przez `BinIndex` i wczesne odrzucenie w `fits`, tabela bajt w bajt, 9,3 → 3,0 s pod `--coverage`. Poboczne: `determinism.test.ts` „golden run… at every density” 27 s pod load 24–27; `DoorRules.fit` filtruje wszystkie rekwizyty na slot; `cityFrames` liczy szczyt sąsiada z `at.y + height`, renderer z `base + height`: sprawdzone przez orkiestratora, to to samo (`MapCity` wpisuje `base: at.y`, `map-city.ts:125`); różni się za to `heightAt` w `mapBuilding`: `cityFrames` podaje `() => null`, więc `foot` = `base`, a renderer bierze najniższy teren pod obrysem; do sprawdzenia przy G-197/G-198, czy `facadeFrame` zależy od `foot` w miejscach drzwi i szyldów na spadku
- Weryfikator #183: na tym samym hoście 2,7–4,5 s zamiast 9,2–13,5 s; w pełnym `test:coverage` 6,7 s; do obserwacji: `traffic-junction-drive.test.ts` „by Ruska and Lwowska (seed 3)” 17,5 s pod coverage przy load 18 (domyślny limit 20 s?) i „is deterministic…” w props.test.ts 10,3 s
- Ważność: S3 (test, czerwony CI kosztuje cykl) · Zasięg: `tools/osm-import/test/props.test.ts` „matches the committed table” przekroczył 20 s w `test:coverage` na CI (przebieg 714 s zamiast ok. 550 s); lokalnie 3,1–3,2 s przy load 17
- Przyczyna do ustalenia: generator rekwizytów urósł o reguły drzwi (#167) i targu (#153); test przelicza całą tabelę pod pokryciem
- Poprawka: pomiar czasu generacji przed i po #167 (profil), przyspieszenie generatora albo wspólne wyliczenie tabeli dla testów; bez podnoszenia limitu (ADR-0046)
- Pakiet właściciela: tools/osm-import (QA)

### G-194 Quickhack w toku na encji bez klucza trafia po wczytaniu w inną encję
- Status: naprawione w #179 (1.11, PRZYJĘTE): posiłek jako `security:<n>`, inne encje bez klucza przerwane po wczytaniu (`SessionWatch.uploadId`), schemat bez zmian
- Ważność: S4 · Zasięg: `packages/sim/src/systems/scanner-system.ts:94` zapisuje cel jako `#<id>` w `domain.netrun.upload`; po wczytaniu id są przydzielane od nowa (worki z łupem biorą nowe), więc upload trafia w inną encję albo w nic
- Poprawka: cel uploadu przez klucz (np. `security:<n>`) albo odrzucenie uploadu na encji bez klucza przy zapisie
- Pakiet właściciela: packages/sim

### G-188 Zaalarmowani strażnicy zlecenia przypięci w świecie daleko od gracza
- Status: naprawione w #181 (1.11, PRZYJĘTE; zapis v24): `sleepPinned` usypia przypiętych poza wczytanymi chunkami (zaalarmowanych po 30 s), znacznik `away` w zapisie, `dormant-restore` po znaczniku, `keepFormer` przycina szablony
- Ważność: S4 · Zasięg: zaalarmowani strażnicy zleceń (np. c1-g2, c3-g3) zostają przypięci w świecie ponad 4000 ticków, gdy gracz jest 2 km dalej; przez to zastąpione zlecenia trwale siedzą w `formerContracts` zapisu
- Z weryfikacji #175 (G-195): uspokojony przypięty strażnik, którego chunk już śpi, zostaje w świecie do końca sesji, a po wczytaniu znika (sesja i zapis się rozchodzą); `dormant-restore.ts` sprawdza chunk szablonu (`former.chunk`), a nie chunk, w którym strażnik stoi, więc uspokojony strażnik oczyszczonego miejsca w innym, załadowanym chunku znika po wczytaniu na oczach gracza; `StreamCatalog.former` nie jest przycinana i rośnie z każdym wypłaconym zleceniem
- Poprawka: zaalarmowany strażnik daleko od gracza (poza zasięgiem chunków przez N s) uspokaja się i zasypia; test jednej sesji i zapisu
- Pakiet właściciela: packages/sim (streaming, dormant-restore)

### G-199 XP za quickhack na celu bez klucza: możliwe wielokrotne zbieranie
- Status: niepotwierdzone (1.11, sonda naprawiacza): `grantQuickhackXp` zaczyna się od `if (!key) return;`, więc cel bez klucza nigdy nie daje XP (posiłek n=1 hackowany 3 razy i 2 razy po wczytaniu: 0 XP); cele z kluczem płacą raz (`progression.hacked` w zapisie). Do decyzji użytkownika (poza rejestrem): czy posiłki ochrony mają płacić raz, pamięć po `security:<n>`
- Ważność: S4 (proponowana) · Zasięg: `grantQuickhackXp(ctx, target.key)` w `packages/sim/src/systems/scanner-system.ts`; posiłki ochrony i inne cele bez klucza nie mają klucza, więc gra nie zapamiętuje, że cel już dał XP
- Do zrobienia: sonda (ten sam posiłek hackowany kilka razy, także po zapisie i wczytaniu); jeśli XP rośnie za każdym razem, pamięć po `security:<n>` jak w G-194
- Uwaga: po wczytaniu trwający upload jest przerwany w 1. kroku, gdy gracz nie trzyma skanu (zachowanie sprzed G-194)
- Pakiet właściciela: packages/sim

### G-195 Strażnicy wykonanego kontraktu wracają po ponownym wejściu
- Status: naprawione w #175 (1.11, PRZYJĘTE; decyzja użytkownika: „jak w innych grach tego typu”): `clearSite()` przy wypłacie i przy wczytaniu; przegrane jak dotąd; schemat v23 bez migracji
- Ważność: S3 · Zasięg: po wykonaniu kontraktu jego strażnicy odradzają się przy ponownym wejściu w chunk, dopóki miejsce nie dostanie następnego kontraktu (zastąpione zlecenia żyją w `formerContracts`, `packages/sim/src/simulation.ts:98`, `:245`)
- Oczekiwane (wzór gier z gigami i posterunkami): miejsce wykonanego kontraktu zostaje oczyszczone; zabici i obezwładnieni nie wracają, ocaleni odchodzą przy wyjściu gracza z zasięgu; nowi strażnicy pojawiają się tylko z następnym kontraktem w tym miejscu; ciała znikają po wyjściu z zasięgu chunków
- Poprawka: strażnicy wykonanego kontraktu nie trafiają do `formerContracts` przy uśpieniu (albo wpis oznaczony jako oczyszczony); test jednej sesji (wyjście i powrót) i zapisu; złoty hash zmieni się świadomie; razem z G-188 (ten sam mechanizm uśpienia)
- Pakiet właściciela: packages/sim (streaming, contracts), packages/persistence

### G-183 Skan latarni ściennych nie widzi przejść spoza `building_passage`
- Status: naprawione w #168 (1.11, PRZYJĘTE w rundzie 2): kontrola `wall-lantern-by-passage` (baza 0) i `Site.nearPassage` przycinają oś `GATE_PASSAGES` do sklepienia; tabela rozstawienia bez zmian (runda 1 była fałszywym alarmem). Poboczne: skan pomija przejścia bez obrysu `p.building`
- Ważność: S4 (narzędzie) · Zasięg: `wall-lantern-in-building` bierze osie tylko z `tunnel=building_passage`; przejście Gruella pod Wieżą Trynitarską (w298307007, `tunnel=yes`, `layer=-1`) i ręczne bramy `GATE_PASSAGES` pilnuje tylko generator (`Site.nearPassage` zna przejazdy chunków, nie zna `GATE_PASSAGES`); dziś 0 trafień
- Poprawka: kontrola „latarnia ścienna bliżej niż 2 m od osi przejścia z danych gry” (`PASSAGES` i `GATE_PASSAGES`, odcinek przycięty do końców), baza 0; `nearPassage` także dla `GATE_PASSAGES`. Uwaga: pas wokół `tunnel=yes|covered=yes` z OSM łapie Trasę Podziemną (w293370650), więc nie z OSM
- Pakiet właściciela: tools/glitch-scan, tools/osm-import

### G-193 Zwłoki posiłku ochrony znikają po wczytaniu
- Status: naprawione w #172 (1.11, PRZYJĘTE): `corpseOf` zachowuje `security`, zapis obejmuje ciała posiłków, `crime-system` liczy tylko żywych; schemat v23 bez zmian
- Ważność: S3 · Zasięg: posiłek zabity po powaleniu albo w trakcie obalenia zostawia ciało bez klucza i bez `security` (`corpseOf`, `packages/sim/src/world/bodies.ts:64`); ciało nie trafia ani do `entities`, ani do `reinforcements`, więc po wczytaniu nie ma go do znalezienia ani zgłoszenia
- Poprawka: zwłoki posiłków w zapisie (z `n`) albo `corpseOf` przenosi klucz `security:<n>`; test zapis–wczytanie
- Pakiet właściciela: packages/sim, packages/persistence

### G-148 Szyldy i neony wcięte w fasady (parasol)
- Status: zamknięte (1.11, orkiestrator): G-157, G-158, G-159 i G-160 naprawione (w archiwum), a kontrole `venue-board-in-neighbour`, `banner-in-neighbour`, `holo-or-blade-in-neighbour` i `wall-lantern-over-venue-board` mają w main bazę 0 (wcześniej 7, 31, 4, 17); zostaje osobno G-161 (markiza nad literami)
- Ważność: S3 · Zasięg: całe miasto, najgęściej Stare Miasto
- Pomiar w całym mieście (660 budynków, 319 tablic lokali): 7 tablic lokali w sąsiedzie (G-159), 31 banerów `canyon-signs`, 3 holo i 1 `blade` w sąsiedzie (G-157), 17 latarni ściennych na tablicach (G-158), płyta „DEN…” o nieznanym źródle (G-160), markiza zasłaniająca dolny rząd liter z oczu gracza (G-161)
- Dowód: zrzuty `scratchpad/g148-shots/` (g148-e/f/h/j przy OKRUSZEK, g148-k przy STAJNIA SMAKU, g148-r2/r4 na Rynku), pomiary `scratchpad/g148-measure.json`, `g148-venue.json`
- Proponowane kontrole skanu (baza dziś): `venue-board-in-neighbour` 7, `banner-in-neighbour` 31, `holo-or-blade-in-neighbour` 4, `wall-lantern-over-venue-board` 17
- Pakiet właściciela: packages/engine (renderer/mapcity), tools/osm-import

### G-043 Zatwierdzona migawka NPR nie zgadza się z tym, co rysuje main
- Status: zamknięte (1.11, orkiestrator): migawka przepisana od zgłoszenia co najmniej 5 razy (ostatnio #153); na main 1592dab `npr-perf` „reference” z `maxDiffPixelRatio: 0` (próg piksela 0,2) przechodzi 2/2, więc klatka main zgadza się z migawką; tolerancja 0,02 zostaje jako zapas na SwiftShader
- Ważność: S3 (proponowana: migawka przestaje pilnować wyglądu) · Koszt: mały
- Dowód: naprawiacz i weryfikator G-030: `e2e/__snapshots__/npr-perf.spec.ts/reference-m0.png` różni się od deterministycznej klatki main (b5507ce) o 39 806 px poza Seki (bbox 0,0–1280,533); m.in. brak białej smugi odblasku na lewym oknie Neon Koi (y ok. 290). Test przechodzi tylko dzięki `maxDiffPixelRatio: 0.02`. Ustalić, który commit zmienił klatkę: regresja czy niezaktualizowana migawka.
- Pakiet właściciela: packages/engine / e2e (QA)

### G-179 Posiłki ochrony przy heacie poza zapisem
- Status: naprawione (1.11, #165: zapis v23 z `reinforcements`, `watch.sent`, rozrzut i enforcer z `n` zamiast id; złote hashe tylko przez posiłki w zapisie; weryfikacja PRZYJĘTE)
- Ważność: S3 · Zasięg: encje `security` bez klucza i `session.watch.reinforce` nie wchodzą do zapisu; `stateHash` nie widzi encji bez klucza
- Dane: alleySim seed 21, `heat {level 2, faction hebi, lastKnown ALLEY_START}`, krok do pojawienia się posiłków i 30 dalej, zapis: oryginał 1 posiłek, `reinforce=3.5`; wczytana gra 0 i od razu nowy gdzie indziej; rozjazd w 130. kroku
- Pakiet właściciela: packages/sim, packages/persistence

### G-189 Radziwiłłowska: jedno auto na sześć miejsc postojowych
- Status: naprawione (1.11, #162: ulga za krawężnikiem tylko dla mebli, pełny odstęp od chodnika, krótszy model w zatoce; `bay-strip-sparse` 1 → 0; `PARKED_CARS` 72 → 80; dwie rundy weryfikacji, kurator ZGODNE Z UWAGAMI, T-102..T-104, T-107, T-108)
- Ważność: S4 · Zasięg: w883991779 ma 1 auto na 6 stanowisk; bay s=36 odrzuca `furnitureClearance` 0,75 m przy nosie (mebel w obrysie pasa), s=39 `clearOfKeptWays` (ścieżka w obrysie), s=30 i 33 pomija hash zajętości 0,8
- Poprawka: sprawdzić mebel i ścieżkę w obrysie postoju (czy to błąd danych gry, czy OSM); ewentualnie meble poza obrysem pasa postojowego
- Uwagi: kontrola `bay-car-orientation` bierze kierunek pasa z najdłuższej krawędzi obrysu, w Ciasnej w227679486 ta krawędź biegnie w poprzek ulicy (kontrola słaba); dla pasa bez tagu łapie tylko auta > 75°
- Z weryfikacji #158: skan i generator mają różne reguły dla pasa ≥ 4,5 m bez tagu (skan liczy auto w poprzek jako znalezisko, generator cofa się do układu w poprzek, gdy skośny się nie mieści); auto Ciasnej (628,96; 551,62) stoi pod 2,4° do najbliższej ulicy z ruchem aut; fallback `perpendicular` chroni tylko test jednostkowy `bayLayouts`
- Kurator #158: mebel (parkometr n9596788047) i chodnik o szerokości 2,5 m są prawdziwe i stoją za krawędzią pasa; w Lublinie zajęte są wszystkie 6 zatok; poprawka przez marginesy (np. przy nosie jak `KERB_GAP` dla mebla i chodnika poza obrysem), bez usuwania danych (T-104). Proponowana kontrola: pas OSM ≥ 15 m, mniej niż 50% zatok możliwych przy `BAY_STEP` po odjęciu hasha zajętości, odrzucenia tylko przez mebel lub chodnik spoza obrysu (baza ok. 1)
- Pakiet właściciela: packages/sim (parked-cars, kerb-bays), tools/glitch-scan

### G-160 Neon DENKI (i KARAOKE, SAKE) osiowy na ukośnej ścianie: koniec w murze, koniec w powietrzu
- Status: naprawione (1.11, #161: oś bliższa ścianie, płyty 0,55 m pionowo 0,16 m od ściany, SAKE z narożnika na płaski odcinek; `neon-off-wall` z częścią płyty w bryle ≤ 15%, 3 → 0; dwie rundy weryfikacji). Opcja B (`yaw` w widoku `neon`, ADR) dla szerszych płyt na skośnych ścianach zostaje do decyzji
- Ważność: S3 · Zasięg: lokalny (Rynek/Grodzka, trasa kanału Tetsu, widoczne z deptaka) · Koszt: mały
- Gdzie: DENKI (567,3; −24,9) y 4,1, odsunięcie końca od ściany 1,95 m; KARAOKE (554,0; −33,8) 2,41 m; SAKE (545,0; −74,0) 0,45 m; w mieście 3 z 8 neonów przy ścianach
- Dowód: kąt osi płyty do stycznej ściany 51°/53°/46°; zrzuty `scratchpad/g160-shots/g160-h.png`, `g160-i.png`
- Przyczyna: `facadeNeon()` (`packages/sim/src/content/district-kanal.ts`) zamienia `againstWall().yaw` na `facing` o jednej z czterech osi; widok `neon` (`packages/core/src/ports/types.ts:195`) nie ma obrotu, a ściana jest ukośna
- Poprawka: A (teraz) dane: przestawić albo skrócić trzy neony na płaski odcinek ściany; B (później, ADR) opcjonalny `yaw` w widoku `neon`
- Test przyjęcia: kontrola skanu `neon-off-wall` (baza 3 → 0)
- Pakiet właściciela: packages/sim (district-kanal.ts), tools/glitch-scan

### G-187 Auta w głębokich pasach postojowych bez `orientation` w poprzek zamiast skośnie
- Status: naprawione (1.11, #158: pod 60°, rozstaw 3,0 m, nosem do chodnika; `PARKED_CARS` 75 → 72; weryfikacja PRZYJĘTE, kurator ZGODNE Z UWAGAMI, T-103 poprawione, T-104)
- Ważność: S4 · Zasięg: 2 pasy: Krakowskie Przedmieście w55897048 (15 aut, w rzeczywistości ok. 60°), Radziwiłłowska w883991779 (1 auto, w rzeczywistości 6 miejsc ok. 65–70°), nosem do chodnika (ortofoto PZGiK)
- Poprawka (do wyboru): (a) domyślny układ dla obrysu ≥ 4,5 m bez tagu `diagonal`; (b) kąt `diagonal` parametrem (60° zamiast 45°); (c) tabela `KERB_ORIENTATION` w `sites.ts` ze źródłem albo `orientation=diagonal` w OSM i ponowny import; z (c) kontrola „auto poza ±20° od kąta z tabeli”, baza 0
- Uwagi z weryfikacji #152: test pasa bez tagu nie sprawdza, że pas płytszy niż 4,5 m trzyma auta wzdłuż; układ `diagonal` nie ma auta na danych (tylko test `bayYaw`); kierunek auta na Ruskiej (963,8; 473,0) ze stycznej osi zamiast krawędzi obrysu (4–7°); `offKerbParks` zagęszcza punkty trasy przy przesunięciach kilku cm (18 → 604); `clearRun` odrzuca odsunięty odcinek krakowskie-2-1-square-1, przyczyna nieustalona
- Pakiet właściciela: packages/sim (kerb-bays.ts, crowd-kerb-parks.ts)

### G-178 Strażnicy nieudanej infiltracji znikają po wczytaniu
- Status: naprawione (1.11, #150: `endedContract` i `formerContracts` w zapisie v22, `completed` z chwili rejestracji, czyszczenie zastąpionych zleceń, unikalność id; trzy rundy weryfikacji). Otwarta decyzja projektowa użytkownika: szablony zakończonego zlecenia respawnują nietkniętych strażników przy ponownym wejściu na teren, aż do następnego zlecenia (tak było przed poprawką)
- Ważność: S2 (zapis pozwala uciec z walki) · Zasięg: kontrakt infiltrate zakończony alarmem (`contracts.active` null), strażnicy `c3-*` (5 encji) dalej walczą; po wczytaniu ich nie ma
- Dane: seed 77, `completed: 2`, gracz w `docks(6,0,110)`, 30 kroków, `accept-contract infiltrate`, teleport 6 m przed `c3-g1`, kroki do alarmu i 60 dalej, zapis; w 1. kroku oryginał: gracz ginie (hp 0), wczytana gra: hp 84
- Przyczyna: konstruktor `Simulation` rejestruje kontrakt tylko przy `status==="active" || hasAmbush`
- Pakiet właściciela: packages/sim, packages/persistence

### G-182 `MapEntries.neighboursNear` bez własnego testu
- Status: naprawione (1.11, #155: test na prawdziwym `MapEntries`, pada przy zawężonym zapytaniu indeksu)
- Ważność: S4 (test) · Zasięg: skan i test jednostkowy G-170 używają kopii logiki odsiania, więc ścieżki gry (`map-entries.ts`) nic nie pilnuje; dziś poprawna (sonda: 7298 czworokątów identycznych z `near` i bez)
- Poprawka: test `neighboursNear` na prawdziwym `MapEntries` (sąsiad na granicy komórek, ściana skośna, sąsiad wyższą częścią)
- Pakiet właściciela: packages/engine (mapcity)

### G-177 Auta na pasach postojowych OSM równolegle na środku głębokości obrysu
- Status: naprawione (1.11, #152: auta przy krawężniku i w poprzek, tłum 1 m od pasów; kontrole `bay-car-out-of-park` 1 → 0, `bay-car-orientation` 1 → 0, `crowd-lane-on-parking` 3 → 0; weryfikacja PRZYJĘTE, kurator ZGODNE Z UWAGAMI, T-102, T-103)
- Ważność: S4 · Zasięg: auta z `bayCars` (`tools/osm-import/src/parked-cars.ts`): Kowalska w232362980 (683,7; 161,0) odsunięta 0,8 m ku jezdni (narożniki 0,31 i 0,56 m poza obrysem), bo trasa tłumu `stare-miasto-1-1-square-2` biegnie po krawężniku pasa; obrysy 4,7–8 m głębokości (Ruska w1024029951, Radziwiłłowska w883991779, Ciasna w227679486) i Kalinowszczyzna w1000912163 (`orientation=perpendicular`, 4–5 miejsc) mają po jednym aucie równolegle
- Poprawka: auto przy zewnętrznej krawędzi obrysu (krawężnik), w obrysie ≥4,5 m albo z `orientation=perpendicular|diagonal` w poprzek (tag `orientation` do `CarParkOut`); trasa tłumu na osi chodnika w173566577; kontrole skanu `bay-car-out-of-park` (baza 1), `bay-car-orientation` (baza 1), `crowd-lane-on-parking`
- Uwaga: `offMultiLaneKerbs` nie patrzy na stronę ulicy; na drogach 1+2 (Krakowskie w154962958, Lubartowska, Radziwiłłowska w331453920) wyklucza też krawężnik od strony jednego pasa; dziś bez skutku
- Pakiet właściciela: tools/osm-import, packages/sim (crowd), tools/glitch-scan

### G-184 Szkielety modeli przybywają przy każdym cyklu nowa gra / clear
- Status: naprawione (1.11, #151: szkielet postaci proceduralnej zwalniany z rigiem; szkielety po clear 34/43/52/61 → 25 stale; pula VRM zamierzona, ograniczona szczytem jednoczesnych postaci; weryfikacja PRZYJĘTE)
- Ważność: S3 do potwierdzenia (możliwy wyciek pamięci) · Zasięg: liczba szkieletów w scenie rośnie o 12 na cykl newGame/clear (67 → 79) na NullEngine z modelami VRM; sprawdzić, czy to zamierzona pula
- Poprawka: dispose szkieletów postaci przy clear (`CharacterViews`) albo udokumentowana pula; test sesji: dwa cykle, ta sama liczba szkieletów
- Pakiet właściciela: packages/engine (renderer)

### G-173 Latarnie ścienne w przejazdach bramnych i szczelinach
- Status: naprawione (1.11, #147: kontrola `wall-lantern-in-building` 4 → 0, rozstawienie 3774 → 3770, 1 latarnia przesunięta przy Wieży Trynitarskiej; piąta zgłoszona (Grodzka 20, (653,4; 80,8)) wisi przed fasadą, szczeliny w danych nie ma; weryfikacja PRZYJĘTE, kurator ZGODNE Z UWAGAMI)
- Ważność: S4 · Zasięg: 5 latarni: przejazd Bramy Krakowskiej (475,2; −90,1), Bramy Grodzkiej (713,5; 138,9), (718,6; 144,5), Ku Farze pod Grodzką 14 (621,8; 40,4), szczelina Grodzka 18/20 (653,4; 80,8); 4 były przed #137, (621,8; 40,4) wróciła w #137 przez odstęp od przesuniętej sąsiadki
- Przyczyna: linia planu `lamps.stare-miasto-wall` (rozstaw 15 m) stawia latarnie na osi dróg `tunnel=building_passage`; głowica 3,1–4,5 m wchodzi w sklepienie (4–4,2 m); `furniture-in-building` pomija `lamp-wall-lantern`
- Poprawka: linia planu nie stawia latarni ściennej w obrysie budynku ani w pasie 2 m wokół osi `building_passage`; kontrola skanu `wall-lantern-in-building` (baza 4 → 0); przy okazji latarnia KUCHNI POD KOPYTEM może przejść na sąsiednią ścianę Grodzkiej 20
- Pakiet właściciela: tools/osm-import, tools/glitch-scan

### G-170 Neonowe rurki pod gzymsem wchodzą w sąsiednie budynki
- Status: naprawione (1.11, #148: rurki tylko na wolnych odcinkach ściany, odsianie sąsiadów; skan `tube-in-neighbour` 65 → 0; weryfikacja PRZYJĘTE)
- Ważność: S4 · Zasięg: 58 rurek w 49 budynkach (`tubes` w `sign-plan.ts`), w większości ukryte w bryle sąsiada
- Poprawka: rurka kończy się przed sąsiadem wystającym przed ścianę (to samo `sign-room` co banery z G-157); kontrola skanu z bazą
- Pakiet właściciela: packages/engine (sign-plan.ts)

### G-174 Zapis i wczytanie nie odtwarzają stanu przy kontrakcie infiltrate
- Status: naprawione (1.11, #145: `ai.suspicion` w zapisie v21, pola pochodne sesji odtwarzane przez `resumeSession`; weryfikacja PRZYJĘTE)
- Ważność: S3 · Zasięg: każdy aktywny kontrakt infiltrate przy strażnikach z widzeniem stożkowym, nie tylko `time_limit`; bez kontraktu rozjazdu nie ma
- Dane: `Simulation.create({ seed: 4242 })`, `fromSnapshot` z `contracts: { active: null, completed: 5 }` (albo 0), `teleportPlayer(sim, docks(0, 0, 120))`, 30 kroków, `accept-contract infiltrate`, 1 krok, zapis i `fromSnapshot`, oba przebiegi krokowane razem: hash równy zaraz po wczytaniu, rozjazd w 42. kroku (`rngState`, strażnicy c6-g* zaalarmowani tylko w oryginale)
- Przyczyna: `ai.suspicion` (np. c6-g3 = 0,0229) i `ai.sees` nie wchodzą do zapisu, po wczytaniu podejrzliwość startuje od 0; różnią się też pola sesji `watch`, `street2`, `interior`
- Poprawka: podejrzliwość i widzenie strażników (oraz brakujące pola sesji) w zapisie albo świadoma decyzja, że wczytanie zeruje czujność; zmiana schematu z migracją; test zapis–wczytanie z tym scenariuszem
- Pakiet właściciela: packages/sim, packages/persistence

### G-155 Auta przy krawężniku na ulicach wielopasowych bez parkowania
- Status: naprawione (1.11, #143: kontrola skanu do 0; weryfikacja PRZYJĘTE, kurator ZGODNE Z UWAGAMI, T-102 i G-177)
- Ważność: S4 · Zasięg: 3 Maja w40050974/w757848901 (x −116..−103, z −33..32): 13 aut 4,1–5,4 m od osi, na skrajnych pasach (`lanes=4`, brak `parking:*`)
- Poprawka: bez parkowania przy krawężniku dróg z `lanes>=4` albo `lanes:forward|backward>=2` poza `amenity=parking`; kontrola skanu `parked-car-multilane-kerb`, baza 13 → 0
- Pakiet właściciela: packages/sim (parked-cars), tools/glitch-scan

### G-156 Auta na przystankach
- Status: naprawione (1.11, #143: kontrola skanu do 0; weryfikacja PRZYJĘTE, kurator ZGODNE Z UWAGAMI, T-102 i G-177)
- Ważność: S4 · Zasięg: przystanek „Plac Litewski 02” (słupek n836158674 (−100.3, 3.6)): van 0,7 m, van 11,7 m, hatchback 13,1 m od słupka po stronie przystanku
- Poprawka: zakaz postoju do 15 m od słupka (art. 49 PoRD); kontrola skanu `parked-car-at-bus-stop`, baza 3 → 0; przy okazji `path=sidewalk` poza `footWays` i `pedestrian`/`cycleway` w `parked-car-on-footway`
- Pakiet właściciela: packages/sim (parked-cars), tools/osm-import, tools/glitch-scan

### G-171 Odroczona zmiana poziomu trudności ginie przy zapisie
- Status: naprawione (1.11, #142: czekający profil w zapisie, schemat v20 z migracją; weryfikacja PRZYJĘTE)
- Ważność: S3 · Zasięg: zmiana poziomu w walce („Zmieni się po walce”), potem zapis i wczytanie przed końcem walki
- Przyczyna: `pendingDifficulty` nie wchodzi do zapisu (etap 1); po wczytaniu gracz jest na starym poziomie bez informacji, a slot ma etykietę starego
- Poprawka: odroczony profil w zapisie (zmiana schematu: `SAVE_SCHEMA_VERSION` + migracja + test) albo zastosowanie go przy zapisie; test sesji
- Pakiet właściciela: packages/sim, packages/persistence

### G-158 Latarnie ścienne zasłaniają tablice lokali
- Status: naprawione (1.11, #137: niezależna kontrola 14 → 0, latarnie ścienne prostopadle do ściany; weryfikacja w 2 rundach, kurator zgodne)
- Ważność: S3 · Zasięg: 17 z 169 latarni ściennych, np. WIEJSKI RAJ (564,0; −88,9), KORZEŃ CZAROWNICY (611,4; −74,9), PUB ZA KURTYNĄ (599,6; −2,6); zrzuty g148-r2-rynek-e, g148-r4-rynek-s
- Przyczyna: rozstaw `lamp-wall-lantern` (ADR-0047) nie zna tablic lokali (ADR-0064 etap 4); markiza je zna (`venueBoardOn`)
- Test przyjęcia: `wall-lantern-over-venue-board` 17 → 0
- Pakiet właściciela: tools/osm-import (props-gen), packages/engine

### G-159 Tablica lokalu wchodzi w sąsiedni budynek
- Status: naprawione (1.11, #138: tablica w wolnym odcinku ściany, skan 7 → 0)
- Ważność: S3 · Zasięg: 7: KUCHNIA SPOD ARARATU (600,8; −21,8), ZIELONY CZAROWNIK (168,0; −99,2), SZAFA PÓŁWIECZE (112,5; −111,8), ZJEDZ I ZNIKAJ (622,2; −6,8), WULKANIZACJA PIASTA (580,9; 552,6), KAMBUZ (828,6; 496,4), KLUB ZEBRANIE (205,8; −105,3)
- Przyczyna: `venueBoards` (`venue-plan.ts`) mieści tablicę w ścianie z marginesem 0,3 m, bez sprawdzenia sąsiada przed płaszczyzną ściany
- Test przyjęcia: `venue-board-in-neighbour` 7 → 0
- Pakiet właściciela: packages/engine (venue-plan.ts)

### G-157 Banery, holo-reklamy i wysięgniki wchodzą w sąsiednie budynki
- Status: naprawione (1.11, #138: banery, holo i wysięgniki poza sąsiadem, skan 33 i 4 → 0; wąskie wieże zachowują holo)
- Ważność: S3 · Zasięg: 31 banerów w 29 budynkach, 3 holo, 1 `blade`; np. (−190,6; −3,3), (195,5; −98,8), (228,3; −39,9), (309,8; −70,8); holo (577,3; 540,8), (494,9; −140,2); `blade` (578; 161,6)
- Przyczyna: `banners` w `canyon-signs.ts` (1,2 m od końca ściany, 1 m od niej) i `holos` (0,45 m) nie sprawdzają, czy sąsiad wystaje przed płaszczyznę ściany
- Test przyjęcia: `banner-in-neighbour` 31 → 0, `holo-or-blade-in-neighbour` 4 → 0
- Pakiet właściciela: packages/engine (canyon-signs.ts, sign-plan.ts)

### G-164 Menu postaci zmienia broń przy niesieniu ciała
- Status: naprawione (1.11, #134, 7b27ff1: przy niesieniu ciała `equip-item`/`unequip-item` nie ruszają slotów broni; test w `takedown-carry-limits.test.ts`)
- Ważność: S4 · Zasięg: komendy `equip-item` i `unequip-item` z menu postaci przy `carrying`
- Objaw: z ciałem na ramieniu menu dobywa albo chowa broń (sonda S7), choć ADR-0065 mówi „bez zmiany broni”; broń nie strzela, więc skutek mały
- Poprawka: odrzucić `equip-item`/`unequip-item` broni przy niesieniu (albo zablokować przycisk w menu), test sesji
- Pakiet właściciela: packages/sim, packages/ui

### G-165 `BodyFound` emitowane przy każdym nowym oglądającym zwłoki
- Status: zamknięte jako zamierzone (1.11, orkiestrator): `BodyFound { body, finder }` to „ten NPC znalazł ciało”; każdy NPC ogląda ciało raz (`lookedBy`), więc para ciało–znalazca się nie powtarza, a kolejne znalezienia są potrzebne (patrol zgłasza zwłoki po przechodniu; 8 testów stage 2–3 na tym stoi). UI, które zechce jednego zdarzenia na ciało, filtruje po `body`
- Ważność: S4 · Zasięg: każde zwłoki oglądane przez kilku NPC (np. przechodzień, potem patrol)
- Poprawka: jedno `BodyFound` na ciało albo jawne pole „pierwszy znalazca”, zanim UI zacznie z niego korzystać
- Pakiet właściciela: packages/sim (body-watch)

### G-152 Kontenery w ogrodzonym parku na Nabrzeżu
- Status: naprawione (1.11, #124: 6 kontenerów na Giełdzie na Kresowej, park pusty; dalej G-169)
- Ważność: S3 · Zasięg: 5 z 8 kontenerów w parku w154191322 (`leisure=park`, `natural=scrub`, `barrier=fence`), jeden w poprzek płotu
- Poprawka: kontenery poza parkiem, najlepiej na Giełdzie na Kresowej (plan ulic: „kontenery Tessen”); kontrola skanu „mebel w obrysie `leisure=park`/`natural=*` albo na `barrier=fence`”
- Pakiet właściciela: tools/osm-import (props-bulky)

### G-151 Hydranty stawiane regułą zamiast z OSM
- Status: naprawione (1.11, #124: 6 hydrantów nadziemnych z OSM na węzłach, reguła usunięta)
- Ważność: S3 · Zasięg: 33 hydranty w grze, żaden w prawdziwym miejscu (mediana 143 m od najbliższego nadziemnego)
- Przyczyna: `filterOsm` (`tools/osm-import/src/osm.ts:151`) zostawia tylko węzły z `name`, a hydranty nazwy nie mają; żywe OSM ma w chunkach 77 (6 `pillar`, 71 podziemnych, import z 2015 z `ref`)
- Poprawka: hydranty nadziemne z OSM (do 3 m od węzła), podziemne świadomie pominięte albo jako pokrywa; kontrola skanu „hydrant dalej niż 3 m od `pillar` z OSM”
- Pakiet właściciela: tools/osm-import

### G-149 Pomniki i rzeźby z OSM mają przypadkowy kształt
- Status: naprawione (1.11, #132, 67fc8a1; weryfikator PRZYJĘTE, kurator zgodne z trzema nieblokującymi uwagami → G-166…G-168, T-096…T-100); skan `monument-shape-off-tags` 48 → 0; uwaga weryfikatora: kontrola przepuszcza każdą stelę
- Ważność: S3 · Zasięg: 27 pomników i rzeźb z planu (`docs/world/lublin-props.todo.json`) i wszystkie `memorial`/`artwork` z OSM
- Przyczyna: ADR-0047 bierze pozycję z OSM, ale kształt z hasha id (`variant`, `SHAPES.monument = 4`): obelisk, postać na cokole, Koziołek albo abstrakcja; poza kilkoma wymuszonymi w planie prawdziwy pomnik dostaje losową bryłę (np. stos sześcianów albo postać na czarnym bloku w wąskiej uliczce)
- Poprawka: kształt z tagów OSM (`memorial=plaque|statue|bust|stone`, `artwork_type`, `historic`) i z ręcznej tabeli znanych pomników Lublina; tablica pamiątkowa na fasadzie zamiast wolnostojącej bryły; bez dopasowania: neutralna tablica albo kapliczka, nie abstrakcja; przegląd kuratora
- Pakiet właściciela: tools/osm-import (props-kinds, props-gen), packages/engine (prop-civic)

### G-143 Taksówki na osi chodnika przy Podzamczu
- Status: naprawione (1.11, #125, aee0832; weryfikator PRZYJĘTE, kurator bez zastrzeżeń)
- Ważność: S4 · Zasięg: taxi (928.6, 452.2) 0,01 m od osi `highway=footway` w809962786, taxi (922.9, 430.6) 0,80 m od niej
- Ustalone (1.11, orkiestrator, dane `data/osm/podzamcze.json`): w809962786 to samodzielna ścieżka piesza 52 m (`highway=footway`, bez `footway=sidewalk`/`crossing`, oświetlona, asfalt), co najmniej 7,8 m od osi Cerkiewnej i dróg serwisowych; łączy się z postojem taxi w471549002 (`amenity=taxi`, obszar), placem w66323033 (`area:highway`), chodnikiem w1517184174 i przejściem w1054556913. Taksówka 0,01 m od jej osi stoi więc na ścieżce pieszych obok postoju, nie na jezdni: glitch prawdziwy
- Poprawka: zaparkowane auta trzymają odstęp od osi samodzielnych ścieżek `footway`/`path` (poza `sidewalk` wzdłuż krawężnika), a taksówki z postoju `amenity=taxi` stoją wewnątrz jego obszaru; kontrola skanu „auto bliżej niż 1 m od osi ścieżki pieszej”
- Pakiet właściciela: packages/sim (content), przegląd kuratora

### G-145 Megabloki na zabytkach, w parku, nad Bystrzycą i na osiach widokowych
- Status: naprawione (1.11, #123, a56b621; weryfikator i dwa przeglądy kuratora)
- Ważność: S3 · Zasięg: wiele miejsc poza danymi miasta
- Gdzie: Stary cmentarz żydowski w40049437 (`near[19–21]`, `ring[15]`), Nowy cmentarz żydowski w792467989 (`ring[61]`), Ogród Saski w174005440 (`ring[77]`, `ring[78]`, `ring[34]`, `near[44–45]`), oś Bystrzycy r7577565 (`docks[9–11]`, `docks[15]`, `ring[10]`, `ring[42]` i bryły bliżej niż 50 m od osi); okno Placu Litewskiego na Wieżę Trynitarską i katedrę (azymut 101–109°: `near[13–14]`, `ring[10–11]`, `ring[51]`); panorama z Nabrzeża na Stare Miasto i Zamek (`near[17–18]`, `ring[14]`, `ring[54–55]`); 8 par wież nachodzących na siebie; dawna wieża „Zalew Zemborzycki” (−1200, −3700) 31 m od Bystrzycy w Wrotkowie
- Poprawka: obszary zakazane i okna widokowe w generatorze układu, testy `megablock-protected`, `megablock-overlap`, `megablock-viewaxis` z bazą 0
- Pakiet właściciela: packages/engine (renderer, mapcity)

### G-001 Test migawki NPR przekracza 90 s na wolnym runnerze CI
- Status: naprawione (#39). Tryb `?reference` rysuje dopiero przy gotowej scenie; migawka 18–42 s zamiast 72 s. Ryzyko szczątkowe: `still` nie czeka na `ProbeSchedule` (inwalidacja sondy < 1 s przed gotowością); zapas w pomiarach > 2,6 s.
- Ważność: S1 (czerwone CI) · Zasięg: każdy PR · Koszt: średni
- Gdzie: `e2e/npr-perf.spec.ts` „NPR reference frame matches the approved snapshot”, PR #28 (E2E 1/3, dwa razy)
- Dowód (pomiar lokalny, SwiftShader):
  - gotowość po ~18 s, `still` po ~27 s;
  - pierwszy `capture()` kończy się po ~60 s (`scene.render` 16 ms, `toDataURL` ~16 s, reszta to oczekiwanie na kolejkę GPU);
  - na `main` tak samo (~63 s);
  - zmniejszenie liczby klatek ustalania z 8 do 3 nie zmienia czasu.
- Przyczyna (przypuszczalna): praca GPU po zbudowaniu miasta wokół kadru (kompilacja shaderów, przesyłanie geometrii, klatki w kolejce) pod SwiftShaderem.
- Pakiet: `packages/app` (tryb referencyjny), `packages/engine`.
- Test przyjęcia: test migawki poniżej 45 s lokalnie, migawka bez zmian; limitu się nie podnosi.

### G-002 Dostawczak jedzie przez bramę Ku Farze z zakazem wjazdu
- Status: naprawione (#44) (naprawa orkiestratora: tylko bramy pod budynkiem z `motor_vehicle=no`; deptaki z `motor_vehicle=no` dalej obsługują dostawy zgodnie z ADR-0050)
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: Ku Farze (616, 44), droga OSM 481583497 `motor_vehicle=no`
- Dowód: trasa `Ku Farze#66:d` biegnie przez przejście; importer nie zapisuje `motor_vehicle`.
- Pakiet: `tools/osm-import` (ulice), `packages/sim` (`roads.ts`)
- Test przyjęcia: żadna trasa dostaw nie biegnie odcinkiem z `motor_vehicle=no`.

### G-005 Wiata przystanku wchodzi w ścianę przy Alei Tysiąclecia
- Status: duplikat (G-011)
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: (709, 335)
- Dowód: skan `furniture-in-wall` = 1.
- Pakiet: `tools/osm-import` (meble przy ścianach stawiane z `ON_BUILDINGS`)

### G-008 Budynki z OSM wchodzą w sceny targu i doków
- Status: naprawione (#33)
- Decyzja orkiestratora: budynek znika, gdy przecina pełny blok sceny albo ponad 25% jego powierzchni leży w prostokątach; Dworzec Autobusowy (2,6%, bez kolizji) zostaje. Znikają w1354195809 i „Hunek” w458298766.
- Ważność: S3 · Zasięg: lokalny · Koszt: mały
- Gdzie: w1354195809 przy dokach (2595, 391), wbity w ścianę doków i 1,2 m nad wyrównanym placem; „Hunek" w458298766 (817, 373,5) we wschodniej ścianie targu; w66264171 (789, 396) na placu targu
- Dowód:
  - pomiar siatką 0,5 m (obrysy przecięte z `CLEARED_BUILDINGS` i blokami scen);
  - zrzut `doki-east-wall.png`.
- Przyczyna: `CLEARED_BUILDINGS` usuwa budynek tylko wtedy, gdy jego środek leży w prostokącie (`places.ts` i warstwa rysowania).
- Pakiet: `packages/sim` (`lublin/places.ts`, `sites.ts`, scenografia)
- Test przyjęcia: żaden budynek zostający w grze nie przecina pełnego bloku sceny ani nie leży w prostokątach w ponad 25%; kontrola `building-in-set-piece` w skanie = 0.

### G-009 Auta zaparkowane przy krawężniku stoją na trawniku i chodniku
- Status: naprawione (#31)
- Ważność: S3 · Zasięg: szeroki · Koszt: mały
- Gdzie:
  - Ruska (1071,6, 460), (1067,2, 464,1);
  - Kowalska (533,9, 173,6);
  - Cerkiewna (909–927, 361–406), 8 aut;
  - Nowy Plac Targowy, Nadstawna, 2 w krakowskie-0-0.
- Ile: 19 ze 118 aut ma co najmniej 3 z 5 punktów obrysu poza jezdnią, placem albo parkingiem.
- Dowód: pomiar `surfacesAt`; zrzuty `ruska-b.png`, `kowalska-van.png`, `cerkiewna.png`.
- Przyczyna: `kerbCars()` stawia auta na odsunięciu z mediany szerokości całej ulicy; `fits()` nie sprawdza nawierzchni.
- Pakiet: `packages/sim` (`content/parked-cars.ts`)
- Test przyjęcia: rogi i środek każdego auta na `road`, `cobble`, `square` albo `parking`; kontrola `parked-car-off-road` w skanie = 0.

### G-010 Brama przy północnej krawędzi mapy kończy się w pustce, posadzka wznosi się o 2,4 m
- Status: naprawione (#31)
- Ważność: S4 · Zasięg: rzadki · Koszt: mały
- Gdzie: kamienica w232674407 (38, 159), przejście (46, 157.2) → (30.7, 161)
- Dowód:
  - koniec przejścia leży poza chunkami (z > 160), gdzie `groundY` = 0;
  - posadzka biegnie od −2,43 do 0, sklepienie ma 6,4 m nad gruntem;
  - gracz staje na krawędzi świata;
  - zrzuty `/tmp/gh-a/01-brama-edge.png`, `10-edge-passage-in.png`.
- Pakiet: `tools/osm-import` (`passages.ts`)
- Test przyjęcia: oba końce każdego przejścia z `PASSAGES` leżą w granicach chunka.

### G-011 Meble wewnątrz budynków: reflektory w Wieży Trynitarskiej, Archikatedrze i przy Zamku, kioski w swoich budynkach, wiata w ścianie
- Status: naprawione (#32)
- Uwaga weryfikatora: `SINGLE_OUTLINE` obejmuje też `bus-stop` i `vending-machine`, więc reguła „centroid obrysu jest budynkiem → bez mebla” może kiedyś po cichu usunąć przystanek z obrysu (dziś nic takiego nie znika; przystanki zasilają `stopsAlong` trolejbusów).
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie:
  - reflektory: (597, −152), (605, −175), (620, −190), (846, 222/240/258), (890, 205);
  - kioski: w66330705 (291.4, −115.9), w458298771 (835.9, 373.5);
  - wiata: (709, 335) (dawne G-005).
- Dowód:
  - `inBuilding` dla 7 reflektorów i 2 kiosków; środki do 7,8 m w głąb;
  - zrzut `/tmp/gh-a3/13-katedra-floodlights.png` (brak reflektorów u fasady).
- Przyczyna: `floodlight`, `kiosk` i `bus-shelter` są w `ON_BUILDINGS` generatora mebli, więc nie dotyczy ich `offWall` ani kontrola głębokości. Kiosk stawiany w centroidzie obrysu, który importer wciąga też jako budynek.
- Pakiet: `tools/osm-import` (`props-gen.ts`), dane w `docs/world/lublin-props.todo.json`
- Test przyjęcia: kontrola `furniture-in-building` w skanie (środek mebla głębiej niż 0,5 m w budynku) = 0.

### G-012 Meble z bryłą nachodzą na siebie: kosze w pniach drzew na deptaku
- Status: naprawione (#35). Kontrola `furniture-overlap` liczy nachodzenie brył > 5 cm; para kandelabr–szafka (734, 215) miała 0,8 cm (modele tylko się stykają), więc skan jej nie liczy, a generator i tak ją rozsunął.
- Ważność: S4 · Zasięg: szeroki · Koszt: mały
- Gdzie:
  - kosze (175.5, −48.6) i (288, −73.3) w pniach drzew z OSM;
  - stragan i automat (705, 267);
  - kandelabr i szafka (734, 215).
- Dowód: odległość środków 0,14 i 0,20 m przy promieniach 0,3 + 0,3.
- Przyczyna: `placeStreetGroup` (`props-streets.ts`) nie omija innych mebli.
- Pakiet: `tools/osm-import`
- Test przyjęcia: kontrola `furniture-overlap` w skanie = 0 (meble z bryłą, poza słupkami).

### G-013 Narzędzie zrzutów: kadr przesunięty o jedno miejsce albo powtórzony
- Status: naprawione (#37). Spec czeka na `frames() > n` po `step` i asertuje pozę kamery (pozycja 3 m, yaw i pitch ±0,01; zakłada FPP i stojącego gracza).
- Ważność: S3 (proces: fałszywe dowody łowców) · Zasięg: każde polowanie · Koszt: mały
- Gdzie: `e2e/glitch-shots.spec.ts`
- Dowód:
  - u łowcy Podzamcza pierwsza seria przesunięta o jeden kadr;
  - u łowcy Krakowskiego dwa różne punkty dały identyczny zrzut.
- Przyczyna (przypuszczalna): `citySettled()` jest już prawdą z poprzedniego miejsca, zanim ruszy streaming nowego.
- Pakiet: `e2e` (QA)
- Test przyjęcia: dwa różne punkty dają różne zrzuty, a kadr odpowiada pozycji gracza (np. zapis pozycji kamery obok zrzutu).

### G-014 Auta zaparkowane na przejściach dla pieszych
- Status: naprawione (#32)
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie:
  - (−104,9, 35,2) van, 12/153 punktów obrysu na zebrze;
  - (−111,8, −42,2) dostawczy, 44/153;
  - (920,4, 469,2) hatchback, środek na zebrze.
- Dowód: sonda weryfikatora G-009 (153 punkty obrysu na auto). Auta stały tam przed G-009.
- Pakiet: `packages/sim` (`content/parked-cars.ts`)
- Test przyjęcia: kontrola `parked-car-on-crossing` w skanie = 0 (żaden punkt obrysu na `crossing`).

### G-015 Auta zaparkowane tyłem do ruchu na ulicach jednokierunkowych
- Status: naprawione (#34)
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: 10 aut, m.in. Lubartowska (449,9, 40,7), Aleja Tysiąclecia (920,0, 329,9), Nowy Plac Targowy, Nadstawna
- Dowód: sonda weryfikatora G-014 (kierunek auta wobec najbliższej osi ulicy; do potwierdzenia).
- Przyczyna: `kerbCars()` w `parked-cars.ts` nie patrzy na `oneway` i stawia auta przy obu krawężnikach w obu kierunkach.
- Pakiet: `packages/sim` (`content/parked-cars.ts`)
- Test przyjęcia: na ulicy jednokierunkowej każde zaparkowane auto stoi przodem w kierunku ruchu.

### G-017 Wiaty przystanków z OSM jako trzypiętrowe bloki mieszkalne na Alei Tysiąclecia
- Status: naprawione (#34)
- Ważność: S3 · Zasięg: lokalny · Koszt: mały
- Gdzie: w672635874 (709,5, 335,3) i w672635872 (781, 365,1), po 3 kondygnacje i 9,7–9,8 m; w672635873 3,3 m
- Dowód: raport naprawiacza G-011 (obrysy `amenity=shelter` + `building=yes` budowane jako `residential`).
- Pakiet: `tools/osm-import` (`building-tags.ts` / `buildings.ts`), wymaga `pnpm osm:build`
- Test przyjęcia: budynek z `amenity=shelter` (lub `building=roof`/`shelter`) ma wysokość wiaty (≤ 3,5 m, jedna kondygnacja) albo staje się meblem `bus-shelter`.

### G-019 Auto z jednokierunkowej pętli Cerkiewnej stoi na trzypasmowej jezdni Alei Tysiąclecia
- Status: naprawione (#36). Luka skanu do domknięcia osobno: auto przy krawężniku bez rozpoznanej ulicy (> 12 m albo > 20°) jest pomijane, a auto wjechane na inną ulicę osiedlową uznawane za stojące przy niej; generację chroni `offOtherRoads`.
- Ważność: S3 · Zasięg: lokalny, trasa główna · Koszt: mały
- Gdzie: (920,02, 329,90), hatchback; 1 na 81 aut w mieście
- Dowód: 2,49 m od osi „Aleje Tysiąclecia” (OSM way 739432828, primary, 3 pasy), kąt 35°; pętla Cerkiewnej (ways 66322976, 422659195) leży 7–13 m od osi Alei bez pobocza.
- Przyczyna: `roadHalfWidth()` (`traffic.ts:102`) skanuje każdą nawierzchnię jezdni, więc lewy krawężnik pętli trafia za Aleję (limit 9 m) i `parked-cars.ts:155` stawia auto na pasie Alei; `fits()` sprawdza tylko pasy `TRAFFIC_ROUTES`, a odcinek Alei (36,4 m < `MIN_ROUTE` 45) nie ma pasa.
- Pakiet właściciela: packages/sim (`content/parked-cars.ts`)
- Test przyjęcia: kontrola skanu `parked-car-on-other-road` (auto przy krawężniku w zasięgu nawierzchni innej drogi dla aut + 0,5 m; własna ulica wyznaczana w skanie, nie z pola poprawki) daje 0; dziś 1.

### G-020 Jezdnia zachodnia Alei Tysiąclecia ma 36 m bez pasa (literówka „Aleje” w OSM)
- Status: naprawione (#38)
- Ważność: S2 · Zasięg: szeroki (trasa główna) · Koszt: mały
- Gdzie: (930,3, 331,4)–(894,1, 335,1), `ROAD_CHAINS[91]`, OSM way 739432828; 1 w mieście
- Dowód: pasy #85/#86 kończą się w x 930, #82–#84 zaczynają w x 894. W symulacji (seed 3, 8:00, 90 s) auta stoją na końcu pasa z v = 0 i tworzą korek do 6 aut, w ramce naliczono 18 pojawień i 21 zniknięć. Łańcuch #82 (128,5 m < `MIN_TROLLEY` 150) traci trolejbus.
- Przyczyna: `tools/osm-import/src/labels.ts:26` przepisuje nazwę bez korekty; klucz łączenia w `content/lublin/roads.ts:71` zawiera nazwę, więc Aleja rozpada się na 3 łańcuchy. Martwy obejściowy wpis „Aleje Tysiąclecia” w `TROLLEY_STREETS` (`traffic.ts:62`).
- Pakiet właściciela: tools/osm-import (korekta nazwy) + regeneracja `content/lublin`
- Test przyjęcia: jeden łańcuch „Aleja Tysiąclecia” ok. 472 m; pas aut bliżej niż 2 m od (912, 333); trolejbus na jezdni zachodniej; kontrola skanu `car-road-hole` (krótki łańcuch między dwoma łańcuchami z pasami, ten sam rodzaj i oneway) daje 0, dziś 1.
- Uwaga: po złączeniu odcinek dostaje pas, a to może samo usunąć objaw G-019; przyczyna G-019 (krawężnik liczony przez cudzą jezdnię) zostaje osobna.
- Trop poza zakresem: 12 bezimiennych dróg dla aut odrzuconych przez import (`labels.ts:27`, m.in. primary_link 60149306, 232464399) może dawać podobne przerwy na łącznikach.

### G-021 Szwy chunków ucinają krótkie kawałki ulic: dziury w pasach aut (Narutowicza, Lubartowska ×2)
- Status: naprawione (#40). `street-seam-gap` 3 → 0, `lane-dead-end` 66 → 61. Pasy Świętoduska:0 i Narutowicza:f zaczynają się 0,8–1,3 m za krawędzią mapy (bez skutków, `car-lane-off-road` tego nie liczy).
- Ważność: S3 · Zasięg: lokalny (3 miejsca, 7 ślepych końców pasów) · Koszt: mały
- Gdzie: Narutowicza szew x = 240 ((238,3, −171,6)–(268,6, −161,6), #8 ma 30,3 m bez pasa); Lubartowska szew z = −20 (brak 4,2 m przy (442,2, −20)); Lubartowska szew z = 370 (brak 3,8 m przy (585, 366,5), #39 ma 9,3 m bez pasa)
- Dowód: łowca (pomiar `clipLineToRect`); `krakowskie.generated.ts:688` kończy Lubartowską na (442,2, −20), `:1492` zaczyna na (442,3, −15,8). OSM w40051392, w40050981, w60145297.
- Przyczyna (przypuszczalna): `tools/osm-import/src/labels.ts:33` (`lineLength(piece) < 5`) odrzuca kawałek przycięty na szwie; `JOIN` 0,6 m w `roads.ts` nie łączy przerwy.
- Pakiet właściciela: tools/osm-import + regeneracja `content/lublin`
- Test przyjęcia: kontrola skanu `street-seam-gap` (pary łańcuchów aut o tej samej nazwie z końcami 0,6–8 m od siebie, dalej niż 6 m od krawędzi mapy) daje 0; dziś 3.

### G-023 Pasy aut kończą się bez zawrotki przy ulicach dla dostaw i na końcach ulic
- Status: naprawione (#37) (częściowo: 7 z 13 końców, dwukierunkowe; 6 końców jednokierunkowych wydzielone do G-024). Skan `lane-dead-end` 75 → 68.
- Ważność: S3 · Zasięg: szeroki (13 końców, m.in. Lubartowska przy Starym Mieście) · Koszt: średni
- Gdzie: Lubartowska#37 (460, 56); Kowalska#76 (568, 160), #87 (668, 161); Królewska#19 (459, −156); Kapucyńska#10 (144, −97); Karmelicka#34 (293, 120); Staszica#35 (199, 28); Świętoduska#20 (350, −48); Kościuszki#4 (28, −103); Browarna#102 (532, 407)
- Dowód: łowca: żaden pas aut w promieniu 6 m od końca; sąsiedni łańcuch ma `use=deliveries` albo OSM ma tylko service/footway/parking. Auto w polu widzenia staje na końcu pasa (`traffic-system.ts:334`) i czeka.
- Przyczyna (przypuszczalna): `turnRound()` w `traffic.ts` paruje tylko pasy przecięte blokiem gry; koniec ulicy i zmiana `useOf` nie dostają zawrotki.
- Pakiet właściciela: packages/sim (`content/traffic.ts`)
- Test przyjęcia: kontrola skanu `lane-dead-end` (koniec pasa w mapie, > 6 m od krawędzi, bez początku pasa zgodnego kierunku w 3 m); dziś 75, z czego 33 to G-006 i 2 to G-020; ta poprawka obniża o 13, baza tylko spada.

### G-028 Resynchronizacja przenosi auto w łuk zawrotki z pełną prędkością
- Status: naprawione (#38)
- Ważność: S3 · Zasięg: lokalny (każda zawrotka; widać po złączeniu Alei w G-020) · Koszt: mały
- Gdzie: Aleja Tysiąclecia, zawrotka przed targiem; seed 3: auto za trolejbusem spada ponad `RESYNC` za rozkład, poza wzrokiem przeskakuje z s=204,6 na s=244,8 (w łuku) i jedzie dalej 7,7 m/s przy `TURN_SPEED` 4
- Dowód: test „turns round before the market on Aleja Tysiąclecia” pada po G-020 (7,69 > 4,01)
- Przyczyna: `traffic-system.ts:296-299` ustawia `st.s` z rozkładu, ale zostawia prędkość auta
- Pakiet właściciela: packages/sim (`systems/traffic-system.ts`)
- Test przyjęcia: auto po resynchronizacji w łuku nie przekracza `TURN_SPEED`; test zawrotki bez złagodzenia przechodzi z G-020.

### G-029 Kliknięcie „Nowa gra” w `models.spec.ts` wisi ponad 60 s na CI
- Status: naprawione (#46). Kliknięcie „New Game” 12,7 s → 4,9 s przy podobnym load; po utracie kontekstu WebGL rysowanie wraca ( naprawa: `GpuPacer` w engine, najwyżej 2 klatki w kolejce GPU; ekran tytułowy 20 → 2 klatki przed płotem, `models.spec` 15–33 s; kryterium < 10 s do potwierdzenia na CI)
- Ważność: S1 (proponowana: czerwone CI, niestabilne) · Zasięg: każdy PR · Koszt: nieznany
- Gdzie: `e2e/models.spec.ts:16`, shard E2E 1/3
- Dowód: PR #37 (CI 41089511069) pada w obu próbach, PR #33 (CI 41069178665) przeszedł przy drugiej. Playwright: element widoczny i stabilny, „performing click action” bez końca, więc wątek strony zablokowany.
- Przyczyna (przypuszczalna): długa praca synchroniczna po „Nowa gra” (budowa świata, ubieranie postaci VRoid) pod SwiftShaderem; może ta sama kolejka GPU co G-001.
- Pakiet właściciela: packages/app / packages/engine (do ustalenia śladem)
- Test przyjęcia: ślad pokazuje, co blokuje wątek; kliknięcie wraca w < 10 s na CI bez podnoszenia limitu.

### G-032 Słupki przy ulicach stoją chaotycznie: łańcuchy celują w różne strony i nie łączą sąsiadów; słupki za małe
- Status: naprawione (#45). Na samym Placu Łokietka nie został żaden łańcuch: słupek z wylotu zebry usunięty, sąsiedni zabiera gra (przejście do Bramy Krakowskiej). (Latarnia jako ogniwo rzędu i wolne wyloty przejść dla pieszych, decyzje użytkownika)
- Ważność: S3 · Zasięg: szeroki (Plac Litewski, Krakowskie Przedmieście, deptak, Plac Łokietka; ok. 53 słupki z OSM) · Koszt: średni
- Dowód: model `bollard()` (`engine/.../mapcity/prop-street.ts:36`) ma stałe odcinki łańcucha ±1 m w lokalnej osi X, a obrót słupka nie wynika z rzędu, w którym stoi; odstępy w rzędach 1,9–2,8 m (`docs/world/lublin-props.todo.json`). Słupek 0,26 × 0,95 m.
- Pakiet właściciela: tools/osm-import (rzędy i obrót), packages/engine (model, łańcuch), packages/sim (`furniture.ts`, bryła)
- Test przyjęcia: słupki w rzędzie mają obrót wzdłuż rzędu; łańcuch łączy dokładnie sąsiednie słupki rzędu (koniec łańcucha przy sąsiedzie, bez wolnych końców w powietrzu); słupek większy (wymiary z dokumentacji/zdjęć Lublina), bryła w sim zgodna z modelem; migawka NPR obejrzana i świadomie zaktualizowana, budżety bez podnoszenia.

### G-033 Postać, która przechodzi w inne miejsce według flag, „umiera”: renderer gra upadek
- Status: naprawione (#46)
- Ważność: S2 · Zasięg: każda postać warunkowa (Kaito klinika → bar, cele wariantów kontraktów) · Koszt: mały
- Dowód: po `met_fixer` `Streaming.syncPresence` usuwa Kaito z kliniki; `RenderSync` (`presentation/render-sync.ts:101`) zgłasza `despawn(id, "removed")`, bo usunięcie nie jest w `streamedOut`, a `CharacterViews.despawn` z `fall` gra animację śmierci.
- Pakiet właściciela: packages/sim (`world/streaming.ts`, `presentation/render-sync.ts`)
- Test przyjęcia: test sesji: po ustawieniu flagi postać warunkowa znika z `despawn(..., "unloaded")`; zabity NPC dalej dostaje `"removed"`.

### G-034 Kaito od początku w Neon Koi (decyzja użytkownika)
- Status: naprawione (#46). Ume i barman wskazują Neon Koi. Zapis v16 z migracją; złote hashe replay i pojedynku zmienione przez wersję schematu i pozycję Kaito
- Ważność: S3 · Zasięg: prolog · Koszt: średni
- Zmiana: jedna postać Kaito w barze bez warunku `met_fixer`; prolog w `m0.ink` i cel HUD prowadzą z kliniki do Neon Koi; pierwsza rozmowa w barze.
- Pakiet właściciela: packages/sim (`content/district-m0.ts`), packages/narrative (`ink/m0.ink`), packages/app (`objective.ts`)
- Test przyjęcia: test sesji prologu: nowa gra w klinice, cel wskazuje Neon Koi, rozmowa z Kaito w barze ustawia `met_fixer` i daje zlecenie kuriera, Kaito się nie przemieszcza.

### G-035 Wskaźniki zadań nie prowadzą do postaci z wątku: nie da się znaleźć babci Ume
- Status: naprawione (#43). Cel kroku (`target`) i znacznik `quest` na minimapie i mapie miasta; poza wczytanym chunkiem znacznik na miejscu z harmonogramu. Uwaga weryfikatora: jeśli Ume zginie w kroku ren_trail (po „aya”), krok nie ma innej drogi ukończenia (do osobnego zgłoszenia).
- Ważność: S2 (blokuje postęp wątku głównego, akt II) · Zasięg: każdy krok „porozmawiaj z X” (Ume, Mori, Ren, Kurosawa) · Koszt: średni
- Dowód: `minimap.ts` `markerKind` oznacza tylko zleceniodawców (`fixer`/`hana`/`genzo`) i cele z tagiem; kroki zadań (`core/quest/definitions.ts`) mają tylko tekst `objective`, bez celu. „Zapytaj babcię Ume o Rena Odagiri” nie mówi, gdzie ona jest (deptak przy klinice ok. (328, −77) od 6:30, w nocy brama obok, `schedules.ts`).
- Pakiet właściciela: packages/core (`quest`, krok z celem), packages/app (`minimap.ts`, HUD), packages/ui (znacznik)
- Test przyjęcia: test sesji: w kroku z celem-postacią minimapa ma znacznik celu na tej postaci (o każdej porze, także gdy postać śpi albo jest poza wczytanym chunkiem: znacznik na jej miejscu z harmonogramu); dla Ume w kroku `m3_lustro` znacznik w ok. (328, −77) w dzień.

### G-039 Łańcuch słupków przechodzi przez podstawę latarni na Placu Łokietka
- Status: naprawione (#45) razem z G-032 (łańcuch przez latarnię nie występuje; słupek z wylotu zebry na Łokietku usunięty)
- Ważność: S4 · Gdzie: `lamp-pastoral` (439,2; −96,1) w rzędzie słupków (439; −94,4)–(439; −96,8)
- Przyczyna (przypuszczalna): słupki są w `LOOSE` (`props-solid.ts`), więc latarnia stawiana później ich nie widzi; łańcuch od G-032 łączy sąsiadów przez latarnię.
- Test przyjęcia: kontrola skanu „łańcuch słupków przez mebel” daje 0.

### G-040 Śmierć babci Ume blokuje krok ren_trail
- Status: odrzucone (Ume nie ma `health` w `district-m0.ts`, a NPC bez niego nie da się zranić ani zabić, `builders.ts:77`; krok nie może się zablokować)
- Ważność: S2 (proponowana: blokada wątku) · Dowód: krok `ren_trail` (po zakończeniu „aya”) kończy tylko rozmowa z Ume; po `dead:ume` znacznik znika i nie ma innej drogi.

### G-018 Pionowy pas czarnych kresek na bruku Placu Litewskiego
- Status: naprawione (#47). Bieg o średnim podstopniu < 4,5 cm rysowany jako bruk; skan `steps-micro-riser` 42 → 0. Uwaga weryfikatora: reguła zmienia 60 ze 101 pasów schodów, w tym zbocza Podzamcza (np. (798, 272), spadek 12%), które teraz są rampą w kolorze stopni
- Ważność: S3 (proponowana) · Zasięg: lokalny
- Gdzie: Plac Litewski (20, 10), kadr z yaw 3,14
- Dowód: zrzut naprawiacza G-013 (pionowy pas czarnych poziomych kresek na środku bruku; może decal albo odpływ).

### G-030 Poza Seki w klatce referencyjnej zależy od czasu zegarowego
- Status: naprawione (#47). Zegary bezczynności postaci stoją w trybie `?reference`; dwa przebiegi migawki: 1106 px różnicy → 0
- Ważność: S4 (proponowana: migawka różni się między przebiegami w prostokącie postaci) · Koszt: mały
- Dowód: naprawiacz G-001: animacja bezczynności dostaje prawdziwe `dt`; dwa przebiegi starego kodu różnią się w x 703–797, y 273–532.
- Pakiet właściciela: packages/engine (animacja postaci) / packages/app (`?reference`)

### G-044 Tłum i pozy czynności animują się zegarem ściennym także w klatce referencyjnej
- Status: naprawione (#47). (cykle chodu, kołysania i czynności idą z `clock`, w `?reference` 0)
- Ważność: S4 (proponowana; dziś poza kadrem referencyjnym) · Koszt: mały
- Dowód: naprawiacz G-030: `crowd-pose.ts` (`stepPuppet`, `s.time`) i `activity-poses.ts` (`b.time`) idą z `dt`; jeśli wejdą w kadr `?reference`, wróci niedeterminizm migawki.
- Pakiet właściciela: packages/engine (renderer)

### G-045 Test `far-city.test.ts` przekracza 5 s pod obciążeniem
- Status: naprawione (#47). Przyczyna: `expect` na każdą parę wierzchołek × chunk; teraz jedna asercja na liście naruszeń, 3773 ms → 12 ms, kontrola ta sama (odwrócony warunek pada)
- Ważność: S3 (proponowana: niestabilny test jednostkowy) · Koszt: mały
- Dowód: „keeps rings and fillers off every chunk's ground” 5182 ms przy load 16 i padł przy load ok. 8; sam przechodzi 5/5. Ustalić, co jest drogie (podniesienie limitu nie jest poprawką).
- Pakiet właściciela: packages/engine

### G-047 Karta skanu hackowania nie zmienia języka do zmiany celu
- Status: naprawione (#47). (presenter pamięta język karty)
- Ważność: S4 (proponowana) · Koszt: mały
- Dowód: `hacking-hud.ts:62` przelicza kartę tylko przy zmianie celu; po zmianie języka w pauzie karta tego samego celu zostaje w starym języku.
- Pakiet właściciela: packages/app (HUD), etap 2c ADR-0056

### G-006 Skręty aut na skrzyżowaniach
- Status: naprawione (#47). w PR. `lane-dead-end` 61 → 44; zator Ruska/Lwowska usunięty; nowa kontrola `turn-off-road` 6 (zawrotki targu, G-025). CPU sceny targu 3,8 → 4,3 s na 3000 kroków
- Ważność: S3 · Zasięg: szeroki (33 ślepe końce pasów na skrzyżowaniach i 6 z G-024) · Koszt: duży
- Test przyjęcia: `lane-dead-end` spada; łuki skrętu na nawierzchni drogi i poza budynkami.

### G-046 Smoke M0: kierunek ruchu po `freeze` zależy od chwili zamrożenia
- Status: naprawione (#49). Przyczyna w grze: Chromium po wejściu w pointer lock wysyła jeden `mousemove` z ruchem równym minus pozycja kursora (−640 px), `BrowserInput` brał go za obrót (yaw π/2 → 0,16); pierwszy ruch po zmianie stanu blokady nie obraca już widoku
- Ważność: S2 (proponowana: niestabilne e2e) · Koszt: mały
- Dowód: weryfikator i18n 2b, sonda: New Game, `freeze`, 6×10 kroków `moveZ`; `tick0` wypada 10, 15 albo 20 i każdy daje inny kierunek; przy `tick0=15` gracz idzie na ścianę z=−62,88 i staje po 2,09 m, więc `smoke.spec.ts:26` (ruch > 2,5) pada. Na czystym main (b5507ce) 3/4 przebiegów sondy trafia na ścianę. Test zakłada kierunek, który zależy od liczby ticków przed `freeze`.
- Pakiet właściciela: e2e (QA) / packages/app

### G-048 Prawdziwy tap tuż po przycisku pada ginie jako „ghost click”
- Status: naprawione (#48). (`packages/ui/src/touch/ghost-click.ts`)
- Ważność: S2 (niestabilne e2e `touch.spec`, a na telefonie zgubiony pierwszy wybór w dialogu) · Koszt: mały
- Dowód: `pointerdown` na przycisku pada uzbraja `swallowNextClick` na 700 ms, a ten sam przycisk w `touchend` robi `preventDefault`, więc klik zgodności nie przychodzi i nasłuch zjada pierwszy prawdziwy tap w wybór dialogu. Pomiar: padły 3 z 5 przebiegów (odstępy 432–679 ms), przeszły przy 1,6–1,8 s; bez G-006 też 2 z 5. Poprawka: nasłuch wygasa przy następnym `pointerdown`.
- Pakiet właściciela: packages/ui (touch)

### G-004 Kandelabr na krawędzi pasa aut na Placu Zamkowym
- Status: naprawione (#51). Jak na prawdziwej mapie: OSM wpuszcza auta na plac, lampy poza pasem, kosze idą z lampami; skan `furniture-in-car-lane` 1 → 0, nowa kontrola `hanging-basket-orphan`.
- Ważność: S4 · Zasięg: lokalny · Koszt: mały
- Gdzie: (738, 282)
- Dowód: skan `furniture-in-car-lane` = 1 (0,9 m od linii pasa).
- Pomiar (orkiestrator, 31.10, po G-006): `lamp-candelabra` z chunku podzamcze-1-0 (737,7; 282,3) stoi 0,04 m od osi jezdni „Plac Zamkowy” (`residential`, `cars`) i 1,34 m od linii pasa `Plac Zamkowy#84:f` (promień 0,45 + pół auta 0,9). Mebel z OSM leży na jezdni, więc poprawka należy do importu mebli (odsunięcie na krawędź albo pominięcie), a nie do tras. Nawierzchnia w tym miejscu to `cobble` (bruk placu, nie `road`), więc `props-place.ts` (`surfaceAt(p) === "road"`) nie widzi jezdni, choć `sim` puszcza tamtędy pas aut. Do wyboru przy naprawie: import mebli traktuje oś ulicy z pasem aut jak jezdnię (lampy na krawędź), albo bruk placu nie dostaje pasa aut.
- Pakiet: `tools/osm-import` (meble) albo `packages/sim` (trasy przez parking)

### G-038 `lane-dead-end` nie sprawdza użycia początku, który „spotyka” koniec
- Status: naprawione (#51). Kontrola wymaga tego samego `use`; licznik 44 bez zmian (po G-006 koniec już liczony).
- Ważność: S4 (skan) · Gdzie: koniec trolejbusu na Mełgiewskiej ok. (2456, 245) ukryty przez początek pasa aut.

### G-031 Testy TPP w `npr-perf` i smoke save/load przekraczają limit przy obciążeniu
- Status: naprawione (#57). Zgłoszona postać nie odtwarzała się już po G-029 (pacer); #57 domyka `captureFrame` (bez własnego renderu) i podgląd postaci (przez pacer). Pozostałości: G-054, G-055.
- Ważność: S2 (proponowana: niestabilne e2e) · Koszt: nieznany
- Dowód: naprawiacz G-001: przy obciążeniu 5–11 za każdym razem pada inny test (Krakowskie, Rynek, targ, Nabrzeże, quicksave/quickload); przypuszczalnie ten sam mechanizm co G-001 w zwykłym trybie (pełne klatki w trakcie ładowania i kroków budują kolejkę GPU SwiftShadera). `captureFrame` rysuje dodatkową klatkę mimo `preserveDrawingBuffer` (1,3–5,8 s na przechwycenie).
- Pakiet właściciela: packages/app / e2e

### G-049 Zabytki tracą wieże, hełmy i wysokość: import pomija `building:part` (Trynitarska 42 zamiast 60 m)
- Status: naprawione (#65). Części `building:part` jako osobne bryły z `soffit`; skan `building-part-ignored` 11 → 0. Pozostałe odstępstwa: G-056, G-057, G-060, G-061 (T-017–T-020)
- Ważność: S3 (proponowana) · Zasięg: szeroki (panorama Starego Miasta, Plac Łokietka, Rynek) · Koszt: średni (fetch, osm.ts, massing, buildings w tools/osm-import; regeneracja danych)
- Gdzie: Trynitarska (591.3, −147.3), Brama Krakowska (472.6, −91.2), Ratusz (415, −79), Archikatedra (634, −184), Dominikanie (731, −55); ile w mieście: co najmniej 5 w próbce, pełna liczba po ponownym pobraniu
- Dowód: OSM w617763432 `height=60 min_height=55 roof:shape=pyramidal` w obrysie w66286371; w617878341 `building:levels=6 roof:shape=onion` w r7224409; w619138854 `building:part=tower building:levels=7.5`; T-006 do T-010
- Przyczyna (przypuszczalna): `filterOsm` nie zachowuje `building:part`, a `massing` liczy jedną bryłę z tagów obrysu zewnętrznego
- Pakiet właściciela: tools/osm-import (dane: packages/sim/src/content/lublin/*.generated.ts)
- Test przyjęcia: test w tools/osm-import na wycinku z Trynitarską: najwyższy punkt bryły ≥ 59 m nad stopą, a przybudówka Bramy Krakowskiej ≤ 2 kondygnacje. Dziś pada (42 m, 5 kondygnacji)
- Źródło: audyt topografii 1 (kurator, 31.10).

### G-054 Narzędzie zrzutów `glitch-shots` może zapisać klatkę sprzed ułożenia miasta
- Status: naprawione (#62). Spec czeka na dwie klatki narysowane po `citySettled`; objawu nie odtworzono (0/24), przyjęte z analizy kodu
- Ważność: S4 (narzędzie, poza CI) · Koszt: mały
- Dowód: po G-031 `captureFrame` nie rysuje własnej klatki. `e2e/glitch-shots.spec.ts:34-35` czeka na `frames() > n && citySettled()`, więc gdy miasto ułoży się w klatce pominiętej przez pacer, zrzut pokazuje ostatnią klatkę sprzed końca wczytywania. Sonda: 2 z 15 punktów, (520, −63) i (146, −49), przy load 11–12. Poprawka: czekać na klatkę narysowaną już po `citySettled`, jak `sampleNow` w npr-perf.
- Pakiet właściciela: e2e (QA)

### G-057 Kościoły z wieżyczkami z OSM dostają dodatkowo proceduralne wieże renderera
- Status: naprawione (#69). Flaga `carriesParts` dla obrysu z częściami z `soffit`; skan `church-towers-over-parts` 2 → 0
- Ważność: S3 (proponowana) · Zasięg: Archikatedra i inne kościoły z `building:part` · Koszt: mały
- Dowód: po G-049 Archikatedra ma wieżyczki z części OSM i proceduralne wieże z `roof-plan`
- Pakiet właściciela: packages/engine (mapcity)
- Test przyjęcia: kościół, który ma części `building:part`, nie dostaje proceduralnych wież

### G-050 Nadbudowa Podzamcza przy Bramie Grodzkiej góruje 16 m nad bramą
- Status: naprawione (#60). Piętra nadbudowy ponad zabytkiem ≥ 5 m od jego obrysu, próg przylegania 5 m; skan `landmark-overbuilt` 25 → 0. Kurator proponuje dalej regułę 45° (T-011), do decyzji użytkownika
- Ważność: S3 (proponowana) · Zasięg: lokalny (widok z Zamku i Placu Zamkowego na bramę) · Koszt: mały (vertical.ts)
- Gdzie: Grodzka 36a w66293355 (717.5, 162), Podzamcze; ile w mieście: 2 (z kontrolą `landmark-overbuilt` niżej; druga to w66324576 przy Kościele Ewangelicznym r6476361)
- Dowód: `verticalOf` daje `rise=15`, szczyt na y 17,5, a brama ma szczyt na y 1,7; T-011
- Przyczyna (przypuszczalna): reguła `targ` nie bierze pod uwagę sąsiadującego landmarku
- Pakiet właściciela: packages/sim (content/lublin/vertical.ts)
- Test przyjęcia (decyzja użytkownika 31.10: nadbudowy zostają, lekko odsunięte): budynek PRZYLEGAJĄCY do landmarku (odstęp obrysów < 5 m; zabytki i gmachy publiczne, także `civic` bez nazwy) zachowuje nadbudowę, ale żadne piętro nadbudowy ponad szczytem landmarku nie stoi bliżej niż ok. 5 m od jego obrysu. Obcinanie wysokości z e783f82 odrzucone; zostaje tylko tam, gdzie po odsunięciu nie mieści się żadne piętro
- Uwaga: odsunięcie wymaga informacji o stronie landmarku w `BuildingVertical` (port w core, obszar architekta): rozszerzenie kontraktu z dopiskiem do ADR-0051
- Źródło: audyt topografii 1 (kurator, 31.10).

### G-062 Przejścia pod mostami zablokowane: grunt pod pomostem to pomost (Podwale, bulwar Bystrzycy)
- Status: naprawione (#70). Pomost > 2 m nad terenem i nad stopami jest sufitem; skan `under-deck-blocked` 6 → 0. Skutki uboczne: G-068–G-072
- Ważność: S3 (proponowana) · Zasięg: lokalny (2 miejsca, 6 par droga × most) · Koszt: średni
- Gdzie: Podwale w66318260 (747, 166) z chodnikami w56965511, w56965514 i schodami w56965515 pod wiaduktem Zamkowej (teren −19,2, pomost −13,5); ścieżka bulwaru w307943890 pod mostami Mełgiewskiej (2435, 262) i (2450, 306); T-024
- Dowód: `groundY` zwraca pomost (sonda kuratora `topo-deck`); ADR-0053 to przyznaje
- Pakiet właściciela: packages/sim (world/deck, lublin/decks), packages/engine (mapcity)
- Test przyjęcia: idąc Podwalem i bulwarem, grunt pod pomostem nie skacze o więcej niż 0,5 m; kontrola `under-deck-blocked` 6 → 0

### G-068 AI nie widzi przejścia pod mostem: walczący wręcz utyka na skarpie bulwaru
- Status: naprawione (#71). Pomost jest sufitem dla AI tylko, gdy NPC albo cel stoi pod nim; pierwsza wersja (7b118fd) odrzucona za regresję na wiadukcie Zamkowej
- Ważność: S3 (proponowana: bezpieczne miejsce przed walką wręcz) · Zasięg: przejścia pod pomostami (Mełgiewska, Podwale) · Koszt: mały
- Gdzie: gracz pod dolnym mostem Mełgiewskiej (2445.9, 302.2); `hebi_brawler` startujący od południa (2449, 318) utyka w (2458.4, 314.2) i przez 20 s zostaje 16–17 m od gracza
- Przyczyna: `packages/sim/src/systems/ai/steering.ts` `terrainOf` (l.140), `closeBanks` (l.155), `bankBetween` (l.359) wołają `heightAt`/`steepAt` bez `reach` (G-062), więc AI widzi pomost jako grunt
- Pakiet właściciela: packages/sim/src/systems/ai
- Test przyjęcia: zaalarmowany walczący wręcz dociera do gracza pod mostem Mełgiewskiej z obu stron w < 10 s

### G-067 Klasztor Dominikanów dostaje proceduralne wieże kościoła
- Status: naprawione (#72). `monastery` i `convent` jako `historic`, bez wież proceduralnych
- Ważność: S4 (proponowana) · Zasięg: 1 znany · Koszt: mały
- Gdzie: r2366732 (748.5, −104.4), Stare Miasto
- Dowód: budynek klasztoru ma `use: church`, więc `addTowers` stawia na nim wieże kościoła, choć to klasztor; widać z ujęcia „Dominikanie od wschodu” (810, −56)
- Pakiet właściciela: tools/osm-import (building-tags) / packages/engine (mapcity)
- Test przyjęcia: klasztor bez wież proceduralnych; kościół obok zachowuje swoje

### G-051 Podpis „Muzeum Historii Miasta Lublina” na kamienicy Jezuicka 3 zamiast na Bramie Krakowskiej
- Status: naprawione (#75, z etapem 1 ADR-0062). Nazwa z punktu tylko przy zgodnym adresie
- Ważność: S4 (proponowana) · Zasięg: lokalny · Koszt: mały (labels/buildings w tools/osm-import)
- Gdzie: w66286384 (478.7, −114.4); ile w mieście: 1 znane
- Dowód: węzeł n993790419 `addr:street=Plac Władysława Łokietka addr:housenumber=3` leży w obrysie Jezuickiej 3, 6 m od r7224409; T-013
- Przyczyna (przypuszczalna): nazwa trafia do budynku zawierającego punkt, a adres węzła nie jest porównywany z adresem budynku. Możliwa też poprawka położenia węzła w OSM
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: po regeneracji w66286384 nie ma nazwy muzeum, a r7224409 nosi nazwę Bramy Krakowskiej (nazwa budynku ma pierwszeństwo przed punktem)
- Źródło: audyt topografii 1 (kurator, 31.10).

### G-064 Targowiska bez straganów (Targ na Ruskiej, Bazar, Giełda na Kresowej)
- Status: naprawione (#76). 420 straganów w rzędach; skan `marketplace-empty` 3 → 0
- Ważność: S4 (proponowana) · Zasięg: 3 · Koszt: mały
- Gdzie: w182461192 (787, 561), w67502759 (681, 413), w231445090 (x 2300..2383); T-026
- Dowód: `props.generated` nie ma `market-stall` w podzamcze-1-1 i 0-1
- Pakiet właściciela: tools/osm-import (props-gen)
- Test przyjęcia: każdy obrys `amenity=marketplace` w dzielnicach ma ≥ 1 stragan na 150 m²; kontrola `marketplace-empty` 3 → 0

### G-056 Kształt dachu z OSM (`roof:shape`) ignorowany: hełmy, kopuły i dachy dwuspadowe jako czterospadowe
- Status: naprawione (#78, ADR-0064 etap 1). Dachy z `roof:shape`/`roof:orientation`; skan `roof-shape-ignored` = 0. Dalej: G-080
- Ważność: S3 (proponowana) · Zasięg: zabytki Starego Miasta i Krakowskiego · Koszt: średni (pole w widoku `building`, czyli kontrakt w core/ports i ADR)
- Dowód: hełm wieży Bramy Krakowskiej rysuje się jako dach czterospadowy i zasłania 3,2 m ścian ośmioboku; to samo przy cebulach i kopułach
- Pakiet właściciela: tools/osm-import, packages/engine (mapcity), kontrakt: architekt

### G-061 Część `building:part` bez obrysu `building` nie trafia do gry (pawilon Bona)
- Status: naprawione (#74). Osierocone części jako budynki (`orphanParts`/`asBuilding`); skan `building-part-orphan` = 0
- Ważność: S4 (proponowana) · Zasięg: 1 · Koszt: mały
- Gdzie: w1236054202 (708.4, 166.8), Podzamcze; T-020
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola skanu `building-part-orphan` (część bez obrysu i bez bryły w grze), baza 1 → 0

### G-076 Przejazdy bramne z `tunnel=yes` zamknięte bryłą (Gruella pod Trynitarską, Królewska, Sąd Okręgowy, Rynek 5)
- Status: naprawione (#80). `streetLevelTunnels`: przejazdy `tunnel=yes`/`covered=yes` na poziomie ulicy jako przejścia; skan `passage-blocked` 9 → 0. Dalej: G-089 (maxheight), G-079 (w586408568)
- Ważność: S2 (proponowana) · Zasięg: 9 miejsc, w tym zabytek · Koszt: mały
- Gdzie: Gruella w298307007 (587.6, −147); Sąd Okręgowy w343899807 (1.4, −96.1); Peowiaków 13 w343899804 (−48.5, −167.8); Królewska, 5 bram kamienic (x 387..489); Rynek 5 w1222303436 (562, −29.1); T-036…T-039
- Dowód: zalewanie siatki 0,25 m: ciało 0,38 m nie przechodzi; tagi OSM `tunnel=yes`
- Przyczyna (przypuszczalna): `passages.ts` bierze tylko `tunnel=building_passage`, a `underground()` w `ground.ts` zabiera nawierzchnię
- Test przyjęcia: kontrola `passage-blocked` (definicja kuratora w `scratchpad/topo-bramy-raport.md`), baza 9 → 0

### G-077 Budynek podziemny zbudowany na powierzchni ul. Zamkowej
- Status: naprawione (#80). `buildingAreas` pomija `location=underground`; skan `building-underground-solid` 1 → 0. Odsłonięte: G-088
- Ważność: S2 (proponowana: zasłania 11,5 m osi drogi na dojściu do Zamku) · Koszt: mały
- Gdzie: w980143457 (771.1, 190.5), `location=underground`, `layer=-1`, bryła 6,9 m na osi w154962966; T-041
- Pakiet właściciela: tools/osm-import (`buildingAreas`)
- Test przyjęcia: kontrola `building-underground-solid` 1 → 0

### G-058 Dotknięcie pierwszego wyboru tuż po otwarciu dialogu czasem ginie (e2e touch)
- Status: naprawione (#50, e970b3d: osłona przed „ghost click” G-048 wygasa przy następnym `pointerdown`). Na bazach z czerwonymi przebiegami (c07dea9, gałąź etapu 5) tej poprawki nie było; ślad: tap 325 ms po „Use” zjadany w fazie capture. Na main 20/20 zielonych przy `--repeat-each=10` i 14/14 z dławieniem CPU ×6 i ×20; test komponentu `ghost-click.test.tsx` („a real tap on a choice right after the talk opens…”) pada na starym pliku
- Ważność: S3 (proponowana: flake w CI i możliwy błąd dotyku na telefonie) · Koszt: mały
- Dowód: `e2e/touch.spec.ts:56-57` „on-screen pad”: 1/4 czerwony na bazie c07dea9 i 2/5 na etapie 5 przy load 6–9; dotknięcie wyboru zaraz po otwarciu koła kwestii nie wybiera kwestii. Sprawdzić, czy koło przyjmuje dotyk przed pierwszym renderem albo czy działa osłona przed „ghost click” (G-048)
- Pakiet właściciela: packages/ui / e2e (QA)

### G-075 Kolizje aut na przecięciu pasów 3 Maja przy Zesłańców Sybiru
- Status: naprawione (#85). `crowded` sprawdza obrócone ciało i następne 12 m obu pojazdów, `onItsWay` następne 6 m pojazdu w tę samą stronę; 3 Maja ziarna 1–30 bez kolizji
- Ważność: S3 (proponowana) · Zasięg: jedno skrzyżowanie · Koszt: mały–średni
- Gdzie: (−110, 56), przecięcie pasów 3 Maja#31:0 i #31:1
- Dowód: `traffic-junction-drive` na gałęzi G-052: Peowiaków ziarna 3 i 7 po 2 kolizje (próg 0), 3 Maja ziarno 7: 3 (próg 2)
- Pakiet właściciela: packages/sim (traffic-junctions)
- Test przyjęcia: `traffic-junction-drive` w progach na gałęzi G-052 i na main

### G-089 Bramy z maxheight=below_default ze sklepieniem 4 m
- Status: naprawione (#89). `vaultOf`: `maxheight` → sklepienie, `below_default` 3,6 m (szacunek, do potwierdzenia zdjęciem); skan `passage-maxheight` 3 → 0
- Gdzie: Królewska w755152552/555/560; T-054
- Przyczyna: `buildingPassages` (wysokość w `out.push`, przy `widthOf`) nie czyta `maxheight`
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: kontrola `passage-maxheight` 3 → 0 (np. sklepienie 3,6 m dla `below_default`)

### G-090 Przesunięcie pasa ruchu z mediany szerokości całego łańcucha ulicy
- Status: naprawione (#88). `laneLine`: przesunięcie pasa zwężane lokalnie (okno ±10 m, ≤ 0,1 m/m); 6 ze 149 pasów na main
- Ważność: S3 (proponowana; na łańcuchach o różnej szerokości pas wychodzi poza wąski odcinek, latarnie w pasie) · Zasięg: łańcuchy ulic z odcinkami różnej szerokości · Koszt: mały–średni
- Gdzie: Staszica (dopasowany w1150131461, połowa asfaltu ok. 2,0–2,5 m, i odcinek 3,25 m); latarnie `lamp-road` (217, 145) i (205, 118) 1,03 m od pasa
- Przyczyna: `packages/sim/src/content/traffic.ts` `lanesOf` bierze `laneOffset(roadHalfWidth(...))` z mediany całego łańcucha (2,75 → pas 1,375 m od osi) zamiast lokalnej szerokości odcinka (1,2 m)
- Pakiet właściciela: packages/sim (content/traffic)
- Test przyjęcia: z łatką G-082 (`scratchpad/g082-wip.patch`) `furniture-in-car-lane` 2 → 0 bez wzrostu `car-lane-off-road`, `lane-dead-end`, `turn-off-road`; świadoma zmiana złotego hasha, jeśli ruch się zmienia
- Uwaga z naprawy G-082: ulice ok. 3–4 m mają w sim dwa pasy, a auta (pół szerokości 0,9 m) zachodzą na chodnik; żadna kontrola tego nie liczy

### G-052 Teatr Osterwy i Kościół Bernardynów poza danymi miasta (brzeg Krakowskiego na z = −200)
- Status: naprawione (#87). Krakowskie do z = −270 (Teatr Osterwy, Bernardyni, Brygidki, III LO); baza `lane-dead-end` 45 (G-074 odłożone), budżet reference 194/81 z długiem w ADR-0046; uwagi kuratora: G-096…G-099, T-057…T-061
- Ważność: S3 (proponowana) · Zasięg: lokalny (Narutowicza, Bernardyńska) · Koszt: duży (prostokąt w config.ts, ADR-0042, regeneracja, budżety)
- Gdzie: (118.0, −205.7), (364.7, −239.8); ile w mieście: 2 zabytki z listy kuratora
- Dowód: brak w66330578 i w67508958 w `*.generated.ts`, `DISTRICTS[0].rect.minZ = −200`; T-014
- Przyczyna (przypuszczalna): zasięg prostokąta Krakowskiego (ADR-0042)
- Pakiet właściciela: tools/osm-import (decyzja: Architekt, ADR-0042)
- Test przyjęcia: kontrola `landmark-missing` daje 0
- Źródło: audyt topografii 1 (kurator, 31.10).

### G-094 Przedsionek Trasy Podziemnej: pierwsze 4,5 m poza obszarem wnętrza
- Status: naprawione (#90). Początek Trasy Podziemnej z obrysu OSM (`facadeAt`); kontrola `interior-entrance-gap` 1 → 0; resztka: G-111
- Ważność: S4 (proponowana) · Zasięg: 1 wejście · Koszt: mały
- Gdzie: wejście do Trybunału w66264159, przedsionek z = −57; fasada przecina go skośnie (x 567,5…568,2), luka w obszarze wnętrza x 567,6…570 (2,4 m; poprawka naprawiacza)
- Dowód: `interiorAt` na stopie (y = podłoga przedsionka + 0,1, z = −57): x 565,6/567/569/569,9 → null, x 570,1 → `trasa-podziemna`; `TRASA_PODZIEMNA.vestibule.from.x` = 565,5, pierwszy pokój `minX: 570`; zrzut `scratchpad/shots1/p1-trasa-vest.png`; test w `interior-areas.test.ts` zaczyna chód od x = 563, a wyjście liczy od 571, więc tego nie łapie
- Skutek: `InteriorEntered` (autozapis, ambient ADR-0060) 4,5 m za drzwiami, już w ciemnym korytarzu; wyjście symetrycznie
- Przyczyna (przypuszczalna): pierwszy pokój zaczyna się od zgadniętego `minX: 570` w `content/kanal-underground.ts` zamiast od `T.vestibule.from.x`
- Pakiet właściciela: packages/sim
- Test przyjęcia: `interiorAt` na (vestibule.from.x + 0,3, −57, door + 0,1) zwraca `trasa-podziemna`; kontrola skanu `interior-entrance-gap` (punkt 0,3 m za fasadą przy drzwiach/przejściu budynku wnętrza leży w obszarze) 1 → 0

### G-125 Ekranu opcji nie da się przewijać na telefonie
- Status: naprawione (#94). `.screen`: `overflow-y: auto`, `justify-content: safe center`; test e2e na telefonie 844×390
- Ważność: S2 (proponowana; na telefonie część opcji, m.in. dostępność, nieosiągalna) · Zasięg: każde menu pełnoekranowe wyższe niż ekran (pauza z opcjami, sloty, autorzy) · Koszt: mały
- Przyczyna: `.screen` z `justify-content: center` bez `overflow-y`, a `html, body` z `overflow: hidden`
- Pakiet właściciela: packages/ui
- Test przyjęcia: `e2e/touch-layout.spec.ts` „phone: the settings in the pause menu scroll to their last control” (844×390)

### G-087 `stepRamps` tylko dla nazwanych schodów
- Status: rozstrzygnięte (#97): rampy tylko dla nazwanych schodów, poprawny opis w `shape.ts`; reszta biegów na terenie zgodnym z NMT
- Gdzie: `packages/sim/src/content/lublin/shape.ts` `stepRamps` czyta `c.streets` (tylko nazwy) → 3 rampy z 69 biegów
- Decyzja: albo rampy dla wszystkich biegów (wtedy sprawdzić `terrain-off-pads`, `steps-micro-riser`), albo poprawić komentarz

### G-131 Etap 1 obezwładnienia: trzy błędy z weryfikacji
- Status: naprawione (#100, ADR-0065 etap 1): poprawki przed PR, sondy weryfikatora jako testy
- Błędy: klawisz interakcji obezwładnia mimo podpowiedzi bliższego celu (rozmowa, łup, drzwi); ogłuszony po parowaniu zostaje „w walce” (`ai.alerted`, RAM i aktywności); przytrzymany atak jako „zabij” strzela po obezwładnieniu
- Pakiet właściciela: packages/sim, packages/app
- Test przyjęcia: sondy weryfikatora (`scratchpad/v-a-probes/`) jako testy, padające przed poprawką

### G-127 Parterowy pawilon na skwerze jako czterokondygnacyjna wieża (Bar Centralny przed Pedetem)
- Status: naprawione (#103): `smallAlone`, 15 pawilonów z 2–4 kondygnacji na 1, `small-freestanding-tall` 16 → 2 (reszta w G-134)
- Ważność: S3 (proponowana; stoi na osi widoku z deptaku na Pedet i zasłania go) · Zasięg: 24 wolnostojące obrysy < 60 m² w mieście · Koszt: mały
- Gdzie: w665959137 (112.5, −84.6), skwer Witkowskiego; T-074. Inne: w631242940 (−86, 19.8) na Placu Litewskim, w67499328 (130.8, 17.5), w458298770 „VapeTube” (851.5, 369.7), w458298766 „Hunek” (817.1, 373.5) i 19 dalszych (lista w `topo-pedet-raport.md`)
- Dowód: okrągły obrys o średnicy 6,7 m (pole 33 m²), `building=yes` bez kondygnacji; w grze `levels: 4`, 13,7 m, `residential` z witryną; zrzut `pedet-north.png`: czerwona kamienica z roletami po prawej, przed Pedetem
- Przyczyna: `defaultLevels` daje 1 kondygnację tylko pod 25 m²; większy wolnostojący pawilon dostaje piętra dzielnicy jak kamienica
- Pakiet właściciela: tools/osm-import (`building-tags.ts`)
- Test przyjęcia: nowa kontrola `small-freestanding-tall` (niżej) 24 → co najwyżej przypadki potwierdzone przez kuratora; w665959137 ma 1 kondygnację

### G-097 Teatr Osterwy jako kamienica mieszkalna
- Status: naprawione (#104)
- Gdzie: w67508958 (118.0, −205.7); T-059
- Przyczyna: `buildingUse` czyta tylko tagi obrysu (`building=yes`); punkt `amenity=theatre` w obrysie daje nazwę, nie przeznaczenie
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: punkt `amenity=theatre`/`arts_centre` w obrysie `building=yes` daje `use=civic`; kontrola `theatre-not-civic` 1 → 0; wysokość według zdjęcia lub LOD2 (ADR-0062 etap 7)
- Uzupełnienie (audyt gmachów publicznych, 31.10): ten sam mechanizm dotyczy punktów `amenity=townhall|courthouse|library` (Pedagogiczna Biblioteka Wojewódzka n10568650059 w w55897083, T-069: `residential` z nadbudową +21 m). Reguła tylko przy zgodnym adresie (jak G-051) i dla `building=yes|public|government|civic`. Punktów `office=government` reguła nie obejmuje, bo bywają lokalem w kamienicy (Biuro Rozwoju Turystyki UM n9529164485 w w66293242). Kontrola `civic-as-residential` (część B) 2 → 0

### G-116 Ułamkowe `building:levels` zaokrąglane w górę (Ratusz o 1,6 m za wysoki)
- Status: naprawione (#104)
- Ważność: S4 (proponowana) · Zasięg: 6 obrysów i części (Ratusz w66264120 z wieżą w619138854, kościół Dominikanów w66286338 z w618270604 i w618270605, w55897040) · Koszt: mały
- Gdzie: Ratusz (416.1, −69.6); T-064
- Dowód: `heights` w `tools/osm-import/src/building-tags.ts`: `levels = Math.round(4.5) = 5` i `walls = floors(levels)`, czyli 16 m zamiast 14,4 m. Wieża Ratusza 7,5 → 8 kondygnacji
- Przyczyna: ściany liczone z zaokrąglonej liczby kondygnacji
- Pakiet właściciela: tools/osm-import
- Test przyjęcia: `building:levels=4.5` daje ściany 14,4 m nad cokołem, a w siatce okien 4 kondygnacje (wyższe, po 3,6 m); kontrola `fractional-levels-rounded` 6 → 0

### G-120 Urzędy z `office=government` w tagach obrysu jako kamienice z nadbudową
- Status: naprawione (#104)
- Ważność: S3 (proponowana; nadbudowa 2,4–3,4 raza wyższa od gmachu) · Zasięg: 2 (Kuratorium Oświaty w55897069, Urząd Miasta przy Placu Litewskim 1 w67498728) · Koszt: mały
- Gdzie: (−132.0, 74.5) i (118.7, 35.9); T-068
- Dowód: `buildingUse` nie czyta `office` ani `government`, więc z `building=yes` wychodzi `residential`. `landmarkName` gubi wtedy nazwę, a `verticalOf` daje +24 m i +21 m
- Pakiet właściciela: tools/osm-import (`building-tags.ts`)
- Test przyjęcia: obrys z `office=government` albo `government=*` daje `use=civic` z nazwą; kontrola `civic-as-residential` (część A) 2 → 0; baza `landmark-overbuilt` bez wzrostu

### G-130 Pojazdy zapadnięte pod nawierzchnię (wrak na deptaku przy Pedecie)
- Status: naprawione (#107): pojazdy na najwyższym punkcie nawierzchni, bez postoju na spadku > 0,15 m, auta jadące z `SURFACE_LIFT`; `vehicle-below-surface` 77 → 0, `vehicle-off-surface` 15 → 0
- Ważność: S3 (proponowana; widoczne na głównym ciągu pieszym) · Zasięg: 38 z 87 pojazdów w mieście zapadniętych ponad 0,15 m pod rysowaną nawierzchnię, 8 ponad 0,25 m · Koszt: mały
- Gdzie: wrak (152.6, −51.0) na deptaku Krakowskiego Przedmieścia przy wylocie Kapucyńskiej, ok. 50 m od Pedetu; T-077. Najgłębiej: dostawczak (544.7, 167.7) 0,36 m, furgonetki na Placu Zamkowym (757, 249.4) 0,30 m, taxi (810.3, 481.3) 0,29 m
- Dowód: pojazd ze zgłoszenia to blok sceny `wreck` z `DISTRICT_M0_PROPS` (`district-m0.ts`, grupa `WRECK` (150, −20), skrzynia (2.6, −31)), nie auto zaparkowane: w promieniu 80 m od Pedetu nie ma żadnego z 80 `PARKED_CARS`. Stoi na nawierzchni `square` (4/5 narożników). Jego spód leży na terenie w środku (y 0,54), teren pod narożnikami ma 0,50–0,61, a renderer kładzie `square` 0,08 m nad terenem (`SURFACE_LIFT`). Koła są więc do 0,15 m pod płytami. To samo dotyczy aut zaparkowanych i jadących: `PARKED_CARS` i `vehicleEntity` biorą `groundY` ze środka, z `pitch: 0`, a jezdnia jest rysowana +0,10 m, chodnik +0,16 m. Zrzuty `wreck.png`, `pedet-wide.png` i `wreck-side.png` (z boku: dolna ćwiartka kół schowana pod płytami)
- Przyczyna: wysokość pojazdu liczona od gołego terenu w jednym punkcie, bez podniesienia nawierzchni i bez pochylenia na spadku
- Pakiet właściciela: packages/sim (`content/parked-cars.ts`, `content/district-m0.ts` przez `standing`, `systems/traffic-system.ts`), a wysokości nawierzchni z `packages/engine/src/renderer/mapcity/ground-plan.ts` (`SURFACE_LIFT`) przenieść do kontraktu w `core`, żeby sim je znał
- Test przyjęcia: kontrola `vehicle-below-surface` 38 → 0; dla wraku najwyższy narożnik nawierzchni ≤ spód + 0,05 m; złoty hash symulacji zmieniony świadomie, jeśli zmieni się y aut

### G-140 Zaparkowane auta na wjazdach i wylotach dróg serwisowych (Cerkiewna)
- Status: naprawione (#110): `serviceWays` w chunkach, auta co najmniej półszerokość + 0,5 m od osi dróg serwisowych; `parked-car-on-service-road` 3 → 0; aut 63 → 61 (próg testu ruchu > 60)
- Ważność: S4 · Zasięg: 3 auta (Cerkiewna (908.8, 440.5) na `driveway` w1381877866, (912.2, 416.4) i (910.8, 422.5) przy wylocie `service` w739432848)
- Przyczyna: `offOtherRoads` w `parked-cars.ts` pilnuje tylko ulic z `CAR_KINDS`, bez `highway=service`
- Poprawka: w `fits()` odstęp od osi `highway=service` (poza `parking_aisle`) co najmniej półszerokość + 0,5 m. Uwaga (1.11): dane chunków sim mają tylko nazwane ulice, a `service` i `driveway` przy Cerkiewnej są bez nazwy, więc najpierw import musi przenosić osie nienazwanych dróg serwisowych (osobne pole, nie `streets`); koszt mały–średni, nie drobna poprawka
- Pakiet właściciela: packages/sim (content)
- Test przyjęcia: kontrola skanu „auto bliżej niż 1,5 m od osi `service`”, baza 3 → 0

### G-114 npr-perf Nabrzeże: czasem +98 wywołań rysowania przy tych samych siatkach
- Status: naprawione (#113): `sampleNow` czeka na klatkę po kroku, kontrola braku renderu sondy `WetProbe` między ustaleniem miasta a próbką; `citySettled` czeka na zaległy render sondy (zabezpieczenie)
- Dowód: 334/102 albo 338/102 zamiast 236/102 w ok. 2 z 7 pełnych przebiegów przy obciążeniu, przy identycznym `byName` siatek i +431 tys. trójkątów; na bazie 0 z 3 próbek (za mało, by wykluczyć)
- Dowód 2 (1.11, weryfikacje Grodzkiej i G-130): 338/102 w 1 z 3 pełnych przebiegów, sama scena 0 z 10 (gałąź i main po 5); ta sama sygnatura (+102 wywołania, +482 tys. trójkątów, identyczne `byName`). Wskazuje na zależność od wcześniejszych testów w przebiegu albo od czasu sondy `WetProbe`; trafia też w weryfikacje innych zmian, więc priorytet rośnie
- Przyczyna (przypuszczalna): w próbkowanej klatce renderuje się sonda odbicia `WetProbe` (6 ścian × ok. 16 siatek + cień); `ProbeSchedule` dławi rendery do 1 s czasu rzeczywistego, a `citySettled`/`sampleNow` na to nie czeka (por. G-001)
- Pakiet właściciela: packages/engine (renderer) / e2e (QA)
- Test przyjęcia: pomiar `npr-perf` czeka na ustalenie sondy; 10 przebiegów Nabrzeża pod obciążeniem bez +98

### G-139 Smoke „title → new game”: gracz przechodzi 2,09 m zamiast ponad 2,5 m przy szybkim starcie
- Status: naprawione (#112): `pointerlockerror` od odrzuconej opcji `unadjustedMovement` nie wyłącza blokady; o odmowie decyduje obietnica żądania
- Ważność: S3 (fałszywie czerwony smoke w CI)
- Gdzie: `e2e/smoke.spec.ts`, test „title → new game → … IndexedDB”: przy starcie ok. 14 s ruch w pierwszych 60 krokach daje 2,09 m; bez renderera zawsze 4,20 m, więc to wyścig startu w aplikacji (może z ekranem ładowania #102: kroki liczone przed końcem `prepare` albo wejście przed pointer lockiem)
- Pakiet właściciela: packages/app, e2e (QA)
- Test przyjęcia: przyczyna ustalona śladem; test czeka na stan gry, nie na zegar (ADR-0046); 10 przebiegów bez błędu

### G-141 Obezwładnienie: telefon świadka kończy się w trakcie chwytu; wyjątek pomocnika bez testu
- Status: naprawione (#114): świadek w chwycie wstrzymuje telefon (po ogłuszeniu urwany, po wyrwaniu wraca); test wyjątku `helper`; zapis w ADR-0065
- Ważność: S4 · Koszt: mały
- Gdzie: `runCalls` sprawdza `c.unconscious`, nie `incapacitated`: telefon, któremu zostało mniej niż `TAKEDOWN_TIME` (1,2 s), dochodzi, gdy gracz trzyma świadka w chwycie (sonda: 0,38 s pozostałych, 1 zgłoszenie); wyjątek `helper` w `react` (`crime-system.ts` ok. l. 155) bez testu (świeże, niezauważone ciało, pomocnik znajduje je pierwszy)
- Pakiet właściciela: packages/sim
- Test przyjęcia: oba przypadki jako testy symulacji, padające bez poprawki

### G-138 Pasy ruchu na szwach chunków i krawędziach mapy bez nawierzchni
- Status: naprawione (#115): końce pasów 0,1 m przed krawędzią mapy (`onTheMap`), `lane-off-ground` 56 → 9 (reszta: zawracanie na Alei Tysiąclecia i G-144)
- Ważność: S4 · Zasięg: 56 z 23 374 punktów pasów (co 1 m), na szwach chunków (z ≈ 160) i krawędziach mapy
- Gdzie: `surfacesAt` nie zwraca tam żadnej nawierzchni, a `GroundField.heightAt` różni się od `groundY` (np. (−96.3, −270.5): −1,80 zamiast 0,00); sprawa sprzed G-130
- Pakiet właściciela: packages/sim (content/lublin, ground)
- Test przyjęcia: kontrola skanu dla punktów pasów bez nawierzchni, baza 56 → 0 albo uzasadnione wyjątki

### G-135 Pointer lock bez gestu: panel otwarty i zamknięty Esc przed pierwszym kliknięciem po ekranie ładowania
- Status: naprawione (#116; NotAllowedError, czyli brak gestu, nie ustawia `lockUnavailable`; następne kliknięcie bierze blokadę)
- Ważność: S4 (proponowana) · Zasięg: desktop, tylko gdy gracz otworzy panel przed pierwszym kliknięciem po ładowaniu
- Gdzie: `packages/app/src/pointer-focus.ts`: zamknięcie panelu Esc woła blokadę od razu; strona bez wcześniejszej blokady i bez gestu może dostać odmowę, a odmowa ustawia na stałe `lockUnavailable` (`browser-input.ts:154` po G-139: odrzucona obietnica ponowionego żądania)
- Pakiet właściciela: packages/app, packages/engine/src/input
- Test przyjęcia: prawdziwy Chrome (e2e) z tym przebiegiem; po odmowie kolejne kliknięcie nadal blokuje

### G-136 Przejazd Bramy Grodzkiej poza osią frontów
- Status: naprawione (#117): przejazd w osi obu frontów, 3 osie okien co 2 m, trasa dostaw na osi, latarnie spod sklepienia; prześwit (T-086) osobno
- Ważność: S3 · Zasięg: lokalny (Brama Grodzka) · Koszt: niski
- Gdzie: `GATE_PASSAGES` w `packages/sim/src/content/lublin/sites.ts` biegnie za węzłem drogi OSM w293488528, ok. 1,4 m na południe od osi bramy; łuk przesunięty o 1,64 m (od Grodzkiej) i 1,36 m (od Zamku) od środka widocznego frontu, przez co przepis ma 2 osie okien zamiast 3
- Poprawka: przejazd przesunięty prostopadle o ok. 1,4 m na północ, (701,0, 129,4)→(727,0, 153,6); potem przepis z 3 osiami co 2,1 m; prześwit łuku (T-086) przy okazji
- Pakiet właściciela: packages/sim (złoty hash zmieniony świadomie), packages/engine (przepis)
- Test przyjęcia: proponowana kontrola skanu `gate-mouth-off-axis` (środek wylotu dalej niż 0,5 m od środka czystej części frontu), baza 2 → 0; Krakowska do zmierzenia przed ustaleniem bazy

## Naprawione przed archiwum wpisów (tabela z rejestru, do G-141)
| ID | Glitch | PR |
|---|---|---|
| G-100 | Plamy blasku przez ściany (warstwa glow bez przesłon), odbicia ignorujące wysokość | #19 |
| G-101 | Spód dachów czterospadowych w dali | #20 |
| G-102 | Myjnia na placu przed ratuszem; wieża Trynitarska jako zwykła kamienica; brzegi fontann; ruch bez ustępowania na skrzyżowaniach | #21 |
| G-103 | Piesi z placów na jezdniach; zebry niewidoczne pod brukiem | #22 |
| G-104 | Jezdnia pod placami i chodnikami; brak oznakowania poziomego | #23 |
| G-105 | Ulice jednokierunkowe jeżdżone w obie strony | #24 |
| G-106 | Auta przez hale targu; zderzenia przy wjeździe na rondo Dmowskiego | #25 |
| G-107 | Sygnalizatory, automaty i drzewa na jezdni; stragany na pasach parkingu | #26 |
| G-108 | Dostawczaki przez ściany Rybnej i Ku Farze (bramy z OSM); piesi deptaków zawracający na ulicy | #27 |
| G-109 | Stragany i szafki bez bryły; rzeźby w ścianach; jezdnia mostów w korycie Bystrzycy | #28 |
| G-110 | Wrak, furgonetka i kontener zapadnięte w zbocze | #29 |
| G-001 | Test migawki NPR przekracza 90 s na wolnym runnerze CI | #39 |
| G-002 | Dostawczak jedzie przez bramę Ku Farze z zakazem wjazdu | #44 |
| G-008 | Budynki z OSM wchodzą w sceny targu i doków | #33 |
| G-009 | Auta zaparkowane przy krawężniku stoją na trawniku i chodniku | #31 |
| G-010 | Brama przy północnej krawędzi mapy kończy się w pustce, posadzka wznosi się o 2,4 m | #31 |
| G-011 | Meble wewnątrz budynków: reflektory w Wieży Trynitarskiej, Archikatedrze i przy Zamku, kioski w swoich budynkach, wiata w ścianie | #32 |
| G-012 | Meble z bryłą nachodzą na siebie: kosze w pniach drzew na deptaku | #35 |
| G-013 | Narzędzie zrzutów: kadr przesunięty o jedno miejsce albo powtórzony | #37 |
| G-014 | Auta zaparkowane na przejściach dla pieszych | #32 |
| G-015 | Auta zaparkowane tyłem do ruchu na ulicach jednokierunkowych | #34 |
| G-017 | Wiaty przystanków z OSM jako trzypiętrowe bloki mieszkalne na Alei Tysiąclecia | #34 |
| G-019 | Auto z jednokierunkowej pętli Cerkiewnej stoi na trzypasmowej jezdni Alei Tysiąclecia | #36 |
| G-020 | Jezdnia zachodnia Alei Tysiąclecia ma 36 m bez pasa (literówka „Aleje” w OSM) | #38 |
| G-021 | Szwy chunków ucinają krótkie kawałki ulic: dziury w pasach aut (Narutowicza, Lubartowska ×2) | #40 |
| G-023 | Pasy aut kończą się bez zawrotki przy ulicach dla dostaw i na końcach ulic | #37 |
| G-028 | Resynchronizacja przenosi auto w łuk zawrotki z pełną prędkością | #38 |
| G-029 | Kliknięcie „Nowa gra” w `models.spec.ts` wisi ponad 60 s na CI | #46 |
| G-032 | Słupki przy ulicach stoją chaotycznie: łańcuchy celują w różne strony i nie łączą sąsiadów; słupki za małe | #45 |
| G-033 | Postać, która przechodzi w inne miejsce według flag, „umiera”: renderer gra upadek | #46 |
| G-034 | Kaito od początku w Neon Koi (decyzja użytkownika) | #46 |
| G-035 | Wskaźniki zadań nie prowadzą do postaci z wątku: nie da się znaleźć babci Ume | #43 |
| G-039 | Łańcuch słupków przechodzi przez podstawę latarni na Placu Łokietka | #45 |
| G-018 | Pionowy pas czarnych kresek na bruku Placu Litewskiego | #47 |
| G-030 | Poza Seki w klatce referencyjnej zależy od czasu zegarowego | #47 |
| G-044 | Tłum i pozy czynności animują się zegarem ściennym także w klatce referencyjnej | #47 |
| G-045 | Test `far-city.test.ts` przekracza 5 s pod obciążeniem | #47 |
| G-047 | Karta skanu hackowania nie zmienia języka do zmiany celu | #47 |
| G-006 | Skręty aut na skrzyżowaniach | #47 |
| G-046 | Smoke M0: kierunek ruchu po `freeze` zależy od chwili zamrożenia | #49 |
| G-048 | Prawdziwy tap tuż po przycisku pada ginie jako „ghost click” | #48 |
| G-004 | Kandelabr na krawędzi pasa aut na Placu Zamkowym | #51 |
| G-038 | `lane-dead-end` nie sprawdza użycia początku, który „spotyka” koniec | #51 |
| G-031 | Testy TPP w `npr-perf` i smoke save/load przekraczają limit przy obciążeniu | #57 |
| G-049 | Zabytki bez wież i hełmów: import pomijał `building:part` | #65 |
| G-054 | `glitch-shots` mógł zapisać klatkę sprzed ułożenia miasta | #62 |
| G-057 | Proceduralne wieże obok wieżyczek z OSM (Archikatedra, Dominikanie) | #69 |
| G-050 | Nadbudowa przy Bramie Grodzkiej góruje nad bramą (piętra odsunięte ≥ 5 m) | #60 |
| G-062 | Przejścia pod mostami zablokowane (Podwale, bulwar Bystrzycy) | #70 |
| G-068 | AI nie widziało przejścia pod mostem | #71 |
| G-064 | Targowiska bez straganów | #76 |
| G-051 | Podpis muzeum na kamienicy Jezuicka 3 zamiast na Bramie Krakowskiej | #75 |
| G-067 | Klasztor Dominikanów z proceduralnymi wieżami kościoła | #72 |
| G-056 | Kształt dachu z OSM (`roof:shape`) ignorowany: hełmy, kopuły i dachy dwuspadowe jako czterospadowe | #78 |
| G-061 | Część `building:part` bez obrysu `building` nie trafia do gry (pawilon Bona) | #74 |
| G-076 | Przejazdy bramne z `tunnel=yes` zamknięte bryłą (Gruella pod Trynitarską, Królewska, Sąd Okręgowy, Rynek 5) | #80 |
| G-077 | Budynek podziemny zbudowany na powierzchni ul. Zamkowej | #80 |
| G-058 | Dotknięcie pierwszego wyboru tuż po otwarciu dialogu czasem ginie (e2e touch) | #50 |
| G-075 | Kolizje aut na przecięciu pasów 3 Maja przy Zesłańców Sybiru | #85 |
| G-089 | Bramy z maxheight=below_default ze sklepieniem 4 m | #89 |
| G-090 | Przesunięcie pasa ruchu z mediany szerokości całego łańcucha ulicy | #88 |
| G-052 | Teatr Osterwy i Kościół Bernardynów poza danymi miasta (brzeg Krakowskiego na z = −200) | #87 |
| G-094 | Przedsionek Trasy Podziemnej: pierwsze 4,5 m poza obszarem wnętrza | #90 |
| G-125 | Ekranu opcji nie da się przewijać na telefonie | #94 |
| G-087 | `stepRamps` tylko dla nazwanych schodów | #97 |
| G-127 | Parterowy pawilon jako czterokondygnacyjna wieża (Bar Centralny przed Pedetem) | #103 |
| G-097 | Teatr Osterwy jako kamienica mieszkalna | #104 |
| G-116 | Ułamkowe `building:levels` zaokrąglane w górę (Ratusz o 1,6 m za wysoki) | #104 |
| G-120 | Urzędy z `office=government` w tagach obrysu jako kamienice z nadbudową | #104 |
| G-130 | Pojazdy zapadnięte pod nawierzchnię (wrak na deptaku przy Pedecie) | #107 |
| G-140 | Zaparkowane auta na wjazdach i wylotach dróg serwisowych (Cerkiewna) | #110 |
| G-114 | npr-perf Nabrzeże: czasem +98 wywołań rysowania przy tych samych siatkach | #113 |
| G-139 | Smoke „title → new game”: gracz przechodzi 2,09 m przy szybkim starcie (skok kursora jako obrót) | #112 |
| G-141 | Obezwładnienie: telefon świadka kończy się w trakcie chwytu; wyjątek pomocnika bez testu | #114 |
| G-138 | Pasy ruchu na krawędziach mapy bez nawierzchni | #115 |
| G-135 | Pointer lock wyłączony na stałe po odmowie bez gestu (Esc przed pierwszym kliknięciem) | #116 |
| G-136 | Przejazd Bramy Grodzkiej poza osią frontów | #117 |
| G-131 | Etap 1 obezwładnienia: klawisz interakcji, ogłuszony „w walce”, strzał po zabiciu | #100 |

## Odrzucone przed archiwum wpisów
- G-005 Wiata przystanku wchodzi w ścianę przy Alei Tysiąclecia: duplikat (G-011)
- G-040 Śmierć babci Ume blokuje krok ren_trail: odrzucone (Ume nie ma `health` w `district-m0.ts`, a NPC bez niego nie da się zranić ani zabić, `builders.ts:77`; krok nie może się zablokować)
- Biała iglica i kreski nad rondem Dmowskiego: megawieże tła horyzontu (`far-city.ts`), celowe.
- Krzewy przy schodach w Podzamczu, rzeźba w fontannie (1078, 175): tak jest w danych OSM.
- Nakładka 26 m² budynków w69916021 i w1382552285: dane OSM, niewidoczna.
- Czarny kadr w dokach (2555, 420): teleport testu do wnętrza bryły.

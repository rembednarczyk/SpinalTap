# Trasa „pierwsze 2 godziny gry” (szkic, 1.12)

Pozycja 1 „Następne” w [backlog.md](../backlog.md), decyzja A z [przeglądu planu](przeglad-planu-1-12.md): M4 jako doświadczenie gracza. Prace wybieramy według tego, czy poprawiają tę trasę.

Wzorzec: **ścieżka krytyczna pionowego wycinka i scenariusz playtestu** (vertical slice, playtest script w produkcji gier: określony ciąg celów z oczekiwanym odczuciem i miarą na każdym kroku, np. „time to first fun”, czas między celami, liczba zgubień). Różnica od studia: playtest robi jeden człowiek (użytkownik) raz w tygodniu, a resztę mierzy test sesji bez renderera (ADR-0046), który przechodzi trasę sam.

## Co jest w grze (stan main 1.12)

- **Wątek główny, akt I:**
  - `m0_first_contract`: znajdź fixera → zlikwiduj kuriera Hebi → zamelduj się, nagroda 500 kredytów i reputacja;
  - potem `m3_echo` (ADR-0012): zlecenie od fixera → rozmowa z Mori w klinice → nowy implant, a każdy krok to wspomnienie z retrospekcją (`recall_*`);
  - na końcu wybór zakończenia aktu (Aya / Seki).

  Test `packages/app/test/m3-loop.test.ts` przechodzi akt od nowej gry do każdego zakończenia, z zapisem w połowie.
- **Poboczne:**
  - „Wierni hologramu” (Plac po Farze, ADR-0108, `sq-hologram.ink`);
  - zlecenia `m4-*` (doki, Oyaji, targ, ulica) i starcia zleceń (ADR-0110, rajd na Oyajiego);
  - spotkania `enc-*`, przestępstwa uliczne, metro, radio, telefon.
- **Pomoc graczowi:** nawigacja GPS do celu (ADR-0106), samouczek w misji (G-997), podpowiedzi heatu i przebrań.
- **Luki z [audytu](../audyt-luk.md), które gracz poczuje na tej trasie:**
  - osłony i flankowanie AI (walka „płaska”);
  - granaty i urządzenia rzucane;
  - ikony przedmiotów;
  - pad w menu i dialogu.

  Do sprawdzenia, które z nich są już zamknięte.

## Trasa (cel czasu i odczucia, do poprawy po pierwszym playteście)

| Minuty | Co robi gracz | Odczucie, które chcemy | Czym mierzymy |
|---|---|---|---|
| 0–10 | Start, sterowanie, pierwszy spacer do fixera | „wiem, co robić i gdzie iść”; miasto robi wrażenie | czas do `met_fixer`, liczba podpowiedzi, odległość pieszo |
| 10–30 | Kurier Hebi: dojście, walka albo cicho | pierwsza walka czytelna, wygrana z wysiłkiem | czas walki, trafienia otrzymane, czy gracz zginął |
| 30–45 | Meldunek, 500 kredytów, wolne miasto | nagroda i ciekawość: „co mogę kupić, gdzie pójść” | czas do pierwszego zakupu albo pobocznego |
| 45–75 | Zlecenie Echo i jedno poboczne (Wierni hologramu albo rajd na Oyajiego) | wybór ma znaczenie, postać zapamiętuje | czas zadania, liczba wyborów, powrót do wątku |
| 75–105 | Mori, retrospekcje, zakup i montaż implantu | implant zmienia grę odczuwalnie | różnica statystyk walki przed i po |
| 105–120 | Ostatnie wspomnienie i zakończenie aktu I | domknięcie i haczyk na akt II | czy gracz zrozumiał wybór (pytanie w playteście) |

## Etapy

1. **T1: test sesji trasy** (`packages/app/test`, bez renderera). Przechodzi trasę z tabeli jak `m3-loop`, ale idzie pieszo do celów po GPS, zamiast teleportować gracza. Raport liczbowy na każdy krok:
   - czas gry;
   - odległość pieszo;
   - przeszkody na drodze;
   - liczba podpowiedzi.

   Odstępstwa od tabeli trafiają do listy poprawek. Test pilnuje też, żeby trasa nie pękła po zmianach mapy.
2. **T2: playtest użytkownika** (ok. 30 minut, raz w tygodniu). Lista pytań poniżej. Odpowiedzi trafiają do tej strony jako lista odczuć z datą.
3. **T3: poprawki według T1 i T2.** Każda dostaje kolejny numer w tym pliku. Najpierw te, które psują odczucie z tabeli. Luki z audytu bierzemy tylko wtedy, gdy wychodzą na trasie.

## T1: pomiar (1.12, ponowiony 3.12 przed i po T3 nr 1)

Test `packages/app/test/route-act-one.test.ts` z graczem `route-walker.ts` przechodzi akt I przez te same pomocnicze funkcje co `m3-loop` (`playActOne` z parametrem `Approach`, wzorzec Strategia), ale pieszo:
- idzie za linią GPS z HUD-u (kolejny róg trasy, „seek” Reynoldsa);
- przez drzwi kliniki i Neon Koi idzie po grafie `S7_NAV`, bo siatka GPS nie zna wnętrz (ADR-0106, etap 5);
- gdy GPS nie prowadzi do celu, stawia własny znacznik, jak gracz na mapie;
- strzela do wrogów, którzy do niej strzelają, także po drodze. Przy zdrowiu poniżej 25% bez apteczki dostaje doładowanie (liczone jako „uratowanie”). Bez naboi w magazynku i w sakwie dostaje cztery magazynki (od 3.12, liczone jako `resupplies`), bo nie przeszukuje ciał jak gracz. Wroga żywego po 90 s dobija pomocnik `shootDown`.

Asercje sprawdzają, że trasa przechodzi do zakończenia aktu (Aya) bez utknięcia (10 s bez ruchu dalej niż 1,5 m) i że żaden krok nie wymaga własnego znacznika (G-1072, G-1073). Czasy idą do tabeli w logu i do `reports/route-act-one-<ziarno>.json`. Czas gry to kroki symulacji (sprint, bez czytania dialogów: dialog nie krokuje gry). Zator to postój ≥ 3 s w promieniu 1,5 m. Przypadki: ziarno 77 i ziarno 2 (oba zwykłe `it`). 3.12 trwały 7,4 s i 17,3 s (maszyna 4 rdzenie, load 0,2–0,5), po T3 nr 1 8,5 s i 20,9 s (load 1,0). Ziarna 1, 3, 4 i 5 mierzy ta sama ścieżka w sondzie poza CI, bo bramka czasu testów ma limit. Wynik jest powtarzalny: drugi przebieg dał identyczne raporty.

Ziarno 77 po T3 nr 1 (drobne bryły w siatce GPS, gałąź `feat/gps-drobne-bryly`, 3.12). Zlecenie Echo na podwórzu za myjnią, jak mówi nazwa przypadku w teście. Przed poprawką (main 3.12, `3b1b1ed9`) Kaito losował podwórze za Neon Koi: miejsce zlecenia zależy od kroku symulacji przy przyjęciu, a bot bez zatorów dochodzi tam w innym kroku.

| Krok | Minuty w planie | Czas gry (s) | Pieszo (m) | GPS (m) | Prosto (m) | Własny znacznik | Zatory (≥ 3 s) | Podpowiedzi | Obrażenia | Walka |
|---|---|---|---|---|---|---|---|---|---|---|
| klinika → Kaito | 0–10 | 7 | 42 | 30 | 34 | | | 3 (move, talk, levelUp) | 0 | |
| do kuriera i walka | 10–30 | 21 | 109 | 120 | 104 | | | 2 (journal, stealth) | 14 | 2 wrogów, 2 s, 14 HP |
| meldunek u Kaito | 30–45 | 18 | 107 | 100 | 95 | | | 1 (loot) | 0 | |
| zlecenie Echo (rozmowa) | 45–75 | 0 | 0 | – | 1 | | | 0 | 0 | |
| na miejsce zlecenia i walka | 45–75 | 26 | 116 | 110 | 102 | | | 1 (takedown) | 12 | 5 wrogów, 7 s, 12 HP |
| powrót do Kaito, wspomnienie 1 | 45–75 | 25 | 116 | 110 | 102 | | | 1 (scan) | 0 | |
| Mori, wspomnienie 2 | 75–105 | 7 | 42 | 30 | 35 | | | 0 | 0 | |
| implant, wspomnienie 3 | 75–105 | 0 | 0 | – | 1 | | | 0 | 0 | |
| zakończenie aktu I | 105–120 | 0 | 0 | – | 1 | | | 0 | 0 | |
| **razem** | 120 min | **104 s** | **533 m** | | | 0 | 0 s | 8 | 26 | |

Zmiany po T3 nr 1 na ziarnie 77:
- zatory przy ławkach Neon Koi znikają (przed: 3 s i 3 s);
- krok do kuriera 24 → 21 s, meldunek 21 → 18 s, mimo drogi dłuższej o 4–5 m: linia obchodzi rząd ławek i donic przed Koi (szczelina 1,2 m między ławką a donicą jest węższa niż komórka siatki);
- do kliniki i do Kaito po 42 m zamiast 37–38 m, z tej samej przyczyny przy ławkach przed kliniką;
- zlecenie na podwórzu za myjnią zamiast za Koi, więc sumy 89 s i 383 m nie są porównywalne.

Ziarno 77 przed T3 nr 1 (main 3.12): 89 s, 383 m, zatory 6 s (Koi), 9 podpowiedzi, 46 HP, zlecenie za Koi (14 s, 35 m, cel zaliczony w drzwiach).

Zmiany od 1.12 na ziarnie 77 (czasy i odległości poza tym ±1 s i ±1 m):
- powrót do Kaito bez własnego znacznika: GPS prowadzi do zleceniodawcy (G-1072, #1274);
- na miejsce zlecenia też bez znacznika: gangerzy strzelają już w tylnych drzwiach baru, więc cel jest zaliczony, zanim bot pyta GPS (1.12 bot stawiał tu znacznik);
- walka z gangerami 15 → 24 HP (cały krok 20 → 34 HP);
- nowa podpowiedź `heal` na powrocie, a `scan` przesunęła się na krok do Mori (8 → 9 podpowiedzi);
- zatory przy ławkach Neon Koi bez zmian: 3 s i 3 s (1.12: 3 s i 4 s).

Wszystkie ziarna 3.12 przed T3 nr 1 (miejsce zlecenia losuje Kaito). Każde kończy akt bez utknięcia. Walka z kurierem trwa wszędzie 2–3 s i kosztuje 8–21 HP.

| Ziarno | Miejsce zlecenia | Razem 1.12 | Razem 3.12 | Krok na miejsce zlecenia | Walka z gangerami | Zatory ≥ 3 s | Własny znacznik |
|---|---|---|---|---|---|---|---|
| 77 | podwórze za Neon Koi | 89 s, 384 m | 89 s, 383 m | 14 s, 35 m | 4 wrogów, 7 s, 24 HP | 2 (6 s), Koi | – |
| 1 | podwórze za Neon Koi | 90 s, 384 m | 90 s, 384 m | 11 s, 35 m | 3 wrogów, 5 s, 82 HP | 2 (7 s), Koi | 1, artefakt bota (niżej) |
| 2 | pod kładką na Grodzkiej | utyka w (427; -4) | 275 s, 1347 m | 107 s, 541 m (GPS 510 m) | 9 wrogów, 13 s, 39 HP | 7 (23 s), w tym Koi 4 (14 s) | – |
| 3 | podwórze za myjnią (Plac Łokietka) | 117 s, 502 m | 117 s, 502 m | 31 s, 111 m | 6 wrogów, 9 s, 14 HP | 4 (13 s), Koi | – |
| 4 | parking przy furgonetce (Plac Litewski) | – | 172 s, 748 m | 57 s, 244 m | 3 wrogów, 7 s, 103 HP | 6 (19 s), w tym Koi 2 (7 s) | – |
| 5 | wrak na Krakowskim | – | 154 s, 677 m | 57 s, 209 m | 3 wrogów, 7 s, 116 HP, 1 uratowanie | 7 (25 s), w tym Koi 2 (7 s) | – |

- Ziarna 1 i 3 bez zmian od 1.12 (te same sumy, walki i zatory).
- Ziarno 2 przechodzi od #1273 (G-1071). GPS prowadzi pod kładkę od razu, bez znacznika (G-1073, #1275), i z powrotem do Kaito (G-1072). Na powrocie stoi 3–4 s w czterech miejscach (problem 6).
- Ziarna 4 i 5 mierzone pierwszy raz. Całe obrażenia biorą w walce, nie po drodze.
- Własny znacznik na ziarnie 1 to artefakt bota, nie błąd GPS. Bot wychodzi tylnymi drzwiami Koi prosto na podwórze, gangerzy stoją 4–12 m od niego, a GPS gaśnie w promieniu 8 m od celu (`ARRIVED`). Bot bierze brak linii za brak trasy. Gdyby ziarno 1 było przypadkiem testu, asercja „bez własnego znacznika” by padła.
- Wersja bez strzelania po drodze (1.12) ginęła na ziarnie 3: 38 HP straconych w drodze na miejsce zlecenia, potem 64 HP w 3 s od trzech gangerów.

Wszystkie ziarna po T3 nr 1 (3.12). Każde kończy akt bez utknięcia i bez własnego znacznika. Zatory przy linii GPS: 0 na każdym ziarnie (przed: 6–25 s na przebieg).

| Ziarno | Miejsce zlecenia | Razem przed | Razem po | Krok na miejsce zlecenia | Walka z gangerami | Zatory ≥ 3 s |
|---|---|---|---|---|---|---|
| 77 | podwórze za myjnią (przed: za Koi) | 89 s, 383 m | 104 s, 533 m | 26 s, 116 m | 5 wrogów, 7 s, 12 HP | – |
| 1 | wrak na Krakowskim (przed: za Koi) | 90 s, 384 m | 130 s, 700 m | 40 s, 216 m | 2 wrogów, 3 s, 10 HP | – |
| 2 | pod kładką na Grodzkiej | 275 s, 1347 m | 268 s, 1375 m | 108 s, 550 m (GPS 520 m) | 10 wrogów, 18 s, 70 HP | – |
| 3 | podwórze za myjnią | 117 s, 502 m | 109 s, 534 m | 31 s, 116 m | 6 wrogów, 9 s, 22 HP | 1 (3 s) w walce, nie przy GPS |
| 4 | parking przy furgonetce | 172 s, 748 m | 150 s, 773 m | 47 s, 252 m | 3 wrogów, 5 s, 95 HP | – |
| 5 | podwórze za myjnią (przed: wrak) | 154 s, 677 m | 109 s, 533 m | 30 s, 116 m | 5 wrogów, 8 s, 33 HP | 1 (3 s) w walce, nie przy GPS |

- Na ziarnach z tym samym miejscem zlecenia (2, 3, 4) przebieg jest krótszy o 7–22 s, a droga dłuższa o 2–6% (+28, +32 i +25 m). Każde przejście obok ławek kliniki i Koi to ok. 5 m obejścia.
- Zator 3 s w (391; -34) na ziarnach 3 i 5 to artefakt bota: po walce idzie prosto na gangera za metalową skrzynią 1,6 × 1,2 m, nie po linii GPS, i przeskakuje ją po 3 s.
- Ziarno 2 kończy amunicję w walce pod kładką (10 wrogów). Bot nie przeszukuje ciał, więc w walce bez naboi dostaje cztery magazynki (liczone w raporcie jak uratowanie, `resupplies`). Bez tego powrót trafiał na 7 gangerów z Rynku i Bramowej z pustą bronią i przekraczał limit marszu 600 s. Na main ziarno 2 też już strzelało na sucho na powrocie, tylko walka kończyła się sama.

Odstępstwa od tabeli celów (stan 3.12):
- Ścieżka krytyczna aktu I zajmuje 1,5–4,5 minuty gry i 380–1350 m marszu. Z pięciu zmierzonych miejsc zlecenia dwa leżą do ok. 100 m od baru (podwórze za Koi 29 m, myjnia 102 m), dwa 180–210 m (wrak, parking), a najdalsze, pod kładką, 380 m w linii prostej. Do tabeli minut brakuje ponad 100 minut. Mogą je dać tylko dialogi, retrospekcje, zadania poboczne i zwiedzanie, więc trasa 2 h wymaga treści pobocznej na drodze, nie wydłużania drogi.
- Trudność walk jest nierówna. Kurier pada w 2–3 s za 8–21 HP. Pierwsze zlecenie na trzech ziarnach z sześciu zabiera 82–116 HP w 5–7 s (zdrowie 100, apteczki w użyciu), a ziarno 5 potrzebowało uratowania. Bot biegnie sprintem na 10 m i strzela bez osłon, więc to górna granica. Mimo to „wygrana z wysiłkiem” (10–30 min) przy kurierze nie jest wysiłkiem, a zlecenie w 45. minucie potrafi zabić.
- Pierwszy krok (0–10 min) trwa 6 s: Kaito jest po drugiej stronie deptaka. Samouczek pokazuje 3 podpowiedzi naraz, a `levelUp` już przy pierwszej rozmowie.

Problemy na trasie (do T3), stan 3.12:
1. **G-1071**, GPS przez pawilon Alchemii: naprawione w #1273. Ziarno 2 przechodzi, bez zatoru w (427; -4).
2. GPS do Kaito po zabiciu celów zlecenia: naprawione w #1274 (G-1072). Krok powrotu nie wymaga znacznika na żadnym z sześciu ziaren.
3. Dalekie zlecenie bez znacznika celu: naprawione w #1275 (G-1073). Na ziarnie 2 GPS od razu prowadzi trasą 510 m.
4. GPS z wnętrza kliniki i baru przez ścianę frontową: **nadal jest** (ADR-0106, etap 5). Pomiar na ziarnie 77: linia zaczyna się w pokoju i przecina ścianę ok. 2 m (klinika) i 3–7 m (Koi) obok drzwi. Z baru na podwórze za Koi linia obchodzi budynek przez rogi (291; -91) i (289; -107), choć tylne drzwi są 24 m od celu.
5. Ławki i donice przed Neon Koi: **naprawione w T3 nr 1** (gałąź `feat/gps-drobne-bryly`). Przed poprawką każde przejście deptakiem między barem a wschodem stało 3–4 s w (321–322; -89…-90), 2–4 przejścia na przebieg, razem 6–14 s. Bryły 2,2 × 0,5 m (0,5 m wysokości), 1,8 × 0,7 m (1,0 m) i 0,6 × 0,6 m (0,9 m) były poniżej progów siatki GPS (bok 2 m, wysokość 1,5 m w `paintSolids`). Teraz każda część bryły wyższa od kroku podnosi koszt komórek, których dotyka (ADR-0106, „Skutki”). Po poprawce 0 zatorów na sześciu ziarnach.
6. Drobne bryły poza Koi na drogach zleceń: **naprawione w T3 nr 1**, ta sama przyczyna co punkt 5:
   - metalowa skrzynia 1,2 × 2,2 m, 1,4 m wysokości, tuż za tylnymi drzwiami Koi (307; -112), na ziarnach 4 i 5: niższa od progu 1,5 m, a dużo wyższa od kroku 0,45 m;
   - dwie bryły ulicy 2,4 × 2,2 m, 2,4 m wysokości, w (268; -81) i (237; -75), w drodze na Plac Litewski (ziarna 4 i 5). To stragany z części: blat 2,2 × 1,2 m wysoki na 1,05 m (poniżej progu wysokości), cztery słupki daszka 0,1 m (poniżej progu boku) i drobne pudła, więc żadna część nie przechodziła progów. Środek komórki nie był przyczyną;
   - ławki przed kliniką w (300; -76) na powrocie z zachodu (ziarna 4 i 5);
   - bryła 1,1 × 1,0 m przy wraku w (181; -60), 4 s (ziarno 5);
   - na powrocie spod kładki (ziarno 2): słupek przy narożniku budynku w (531; -50), tarasy Alchemii w (404; 1) i ławki z donicami w (365; -24).

   Poza Koi dawało to 9–18 s zatorów na ziarnach 2, 4 i 5. Po poprawce ziarno 4 (te same miejsca) i ziarno 2 nie mają żadnego zatoru. Pierwsza wersja z samym kosztem brzegu przeprowadziła ziarno 2 przez ciąg donic w (438; -3), stąd koszt 40 dla komórki ze środkiem w bryle.
7. **Nowe:** walka z gangerami na podwórzu za Koi, na parkingu i przy wraku zabiera 82–116 HP w 5–7 s (ziarna 1, 4 i 5; patrz odstępstwa). Tych miejsc 1.12 nie mierzono poza ziarnem 1, które już wtedy traciło 82 HP. Nie wiadomo, czy mgła (ADR-0112, etap 3) albo ucieczka (ADR-0113) coś tu zmieniły. Pomiar 3.12 („T3 nr 2: pomiar” niżej): 76–90% tych obrażeń zadaje brawler z pałką z bliska; mgła i ucieczka nic nie zmieniają.
8. Bot, nie gra: brak linii GPS w promieniu `ARRIVED` od celu bot liczy jako własny znacznik (ziarno 1). Do poprawy w `route-walker.ts`, zanim ziarno z miejscem przy drzwiach trafi do testu.

Propozycje T3 (3.12), w kolejności według odczucia z tabeli trasy:
1. **Drobne bryły w siatce GPS** (problemy 5 i 6): **zrobione** (gałąź `feat/gps-drobne-bryly`, 3.12). Zatory przy linii GPS 6–25 s na przebieg → 0 na ziarnach 77 i 1–5, droga +2–6% na ziarnach z tym samym miejscem zlecenia, przebieg krótszy o 7–22 s. Odczucie z wierszy 0–10 i 10–30 min, „wiem, gdzie iść”: już pierwsza droga do kuriera, w 2. minucie gry, staje na ławkach przed Koi. Każdy przebieg traci 6–25 s na zatorach, zawsze w tych samych miejscach.
   - Wzorzec: rasteryzacja konserwatywna z poszerzeniem o promień postaci (przestrzeń konfiguracji, Lozano-Pérez 1983; promień agenta w Recast/Detour). Bryła wyższa od kroku blokuje każdą komórkę, której dotyka, nie tylko te ze środkiem w obrysie. Progi `SOLID_SIDE` i `SOLID_HEIGHT` schodzą do wysokości kroku.
   - Ryzyko: siatka 2 m może zamknąć wąskie przejścia. Wtedy komórka z drobną bryłą dostaje wysoki koszt zamiast blokady.
   - Miara: zatory ≥ 3 s w T1 na ziarnach 1–5 spadają z 6–25 s do 0.
   - Szacunek: średnia (`walk-grid.ts`, test `gps-session`, T1, dopisek do ograniczeń ADR-0106).
2. **Krzywa trudności walk aktu I** (problem 7). **Decyzja użytkownika 3.12: wariant A** (profil NPC pałki, cios 30 → 15; `docs/decyzje.md`), zrobiony 3.12 (gałąź `feat/palka-npc`, wynik w „T3 nr 2: pomiar” niżej). Odczucie z wierszy 10–30 i 45–75 min, „pierwsza walka czytelna, wygrana z wysiłkiem”: kurier nie stawia oporu, a pierwsze zlecenie potrafi zabić. Wzorzec: krzywa trudności (difficulty ramp; Schell, „The Art of Game Design”, rozdział o krzywej zainteresowania).
   - Najpierw pomiar (mała): mediana co najmniej trzech ziaren, kto i z jakiej odległości zadaje obrażenia na parkingu i przy wraku, i czy to skutek mgły albo ucieczki. Zrobiony 3.12, wyniki i warianty reguły w „T3 nr 2: pomiar” niżej.
   - Potem jedna reguła dla wszystkich zleceń Kaito (średnia): np. pierwsze zlecenie z mniejszą liczbą wrogów albo dłuższą reakcją gangerów. Jeśli zmiana idzie przez symulację, rusza złoty hash.
3. **GPS z wnętrz przez drzwi** (problem 4, ADR-0106, etap 5). Odczucie z wiersza 0–10 min: pierwsza linia, którą gracz widzi po przebudzeniu, wychodzi z kliniki przez ścianę, a z baru na podwórze za Koi prowadzi dookoła budynku zamiast tylnymi drzwiami. Niżej niż 1 i 2, bo gracz widzi drzwi, a zator i śmierć czuje bardziej.
   - Wzorzec: hierarchiczne szukanie drogi (HPA*, Botea, Müller, Schaeffer 2004). Graf wnętrz `S7_NAV`, z którego bot już korzysta, łączy się z siatką ulicy w węzłach drzwi.
   - Szacunek: duża (etap ADR-0106).

## T3 nr 2: pomiar walk aktu I (3.12)

Wzorzec: telemetria walk z playtestów (rozkład obrażeń według źródła, czasu i odległości) pod krzywą trudności (Schell). Różnica od studia: gra bot T1, nie człowiek, więc liczby to górna granica obrażeń: bot nie paruje, nie cofa się i strzela bez osłon.

Sonda poza repo: ścieżka `playActOne` z `RouteWalker` (pieszo po GPS, jak T1) do końca walki zlecenia, a do tego liczniki `ShotFired`, `DamageDealt`, `EntityKilled` i stan AI wrogów co krok. Main `97005eb5`, Normalny, ziarna 77, 1, 3, 4, 5 i 2. Walka to odcinek walki bota z T1. Wyniki są powtarzalne: każdy wariant niżej daje te same liczby tam, gdzie go nie dotyczy.

| Miara | Kurier (6 ziaren) | Pierwsze zlecenie Kaito (6 ziaren) |
|---|---|---|
| Wrogowie | 2 × `hebi_ganger` (SMG), poziom 2, 83 HP | 2–9 (mediana 3): `hebi_ganger` poziomu 4–5 (90–93 HP), na 5 ziarnach z 6 także brawler (`hebi_brawler`, pałka) |
| Czas walki | mediana 2,5 s (2,3–2,6) | mediana 7,1 s (5,0–13,4) |
| Obrażenia gracza | mediana 12 HP (8–21) | mediana 60,5 HP (14–116), bez ziarna 2: 82 HP |
| Kto je zadaje i skąd | SMG z 5–10 m | brawler z mniej niż 5 m: 62, 93 i 93 HP (ziarna 1, 4, 5), czyli 76–90% obrażeń; SMG z 5–15 m |
| Obrażenia z jednego trafienia (po pancerzu) | SMG 2–5 HP | SMG 2–5 HP, pałka 31 HP |
| Celność SMG (trafienia / strzały) | 2/5–3/4 z 7–8 m | 4/8–6/10 z 7–9 m, 4/17 i 11/22 z 10–12 m |
| Kto pierwszy | gracz, na każdym ziarnie: strzela, gdy liczniki podejrzeń wrogów stoją na 38–76% | wróg: alarm 0,03–0,23 s przed jej pierwszym strzałem albo w tym samym kroku |
| Reakcja wroga | licznik podejrzeń rośnie 1,2–1,6 s; strzał gracza alarmuje, wróg odpowiada po 0,02 s (1 krok) | SMG: od alarmu do pierwszego strzału 0–7,8 s, mediana na ziarno 0–1,8 s przy 2–3 wrogach i 4,2–5,1 s przy 6–9 (żetony ataku: strzela naraz dwóch); brawler: alarm z 1,7–5,7 m, zamach 0,5 s |
| Strzały zza osłony | 0: gracz widzi tors każdego wroga, który strzela | 0 |
| Trafienia gracza na wroga (Unity-9, 22 obrażeń) | 4–5 | 3–5 (mediana 4) |

Zlecenie według ziaren:

| Ziarno | Miejsce | Wrogowie w walce | Czas | Obrażenia | Brawler: alarm z / obrażenia | Uratowania |
|---|---|---|---|---|---|---|
| 77 | podwórze za Neon Koi | 2 SMG (2 cele) | 7,4 s | 24 HP | brak | – |
| 1 | podwórze za Neon Koi | 2 SMG + brawler | 5,0 s | 82 HP | 1,7 m / 62 HP | – |
| 3 | podwórze za myjnią | 5 SMG (3 z posterunku podwórza) + brawler | 9,4 s | 14 HP | 17,6 m / 0 | – |
| 4 | parking przy Placu Litewskim | 2 SMG + brawler | 6,5 s | 103 HP | 1,8 m / 93 HP | – |
| 5 | wrak na Krakowskim | 2 SMG + brawler | 6,7 s | 116 HP | 5,7 m / 93 HP | 1 |
| 2 | pod kładką na Grodzkiej | 8 SMG (5 z posterunków Grodzkiej i Rynku) + brawler | 13,4 s | 39 HP | 22,7 m / 0 | – |

**Mgła i ucieczka nic tu nie zmieniają.** Obie walki trwają między 21:07 a 23:03 czasu gry. Mgła wynosi 0 na każdym ziarnie, a smog tylko na ziarnie 1 (0,46: wzrok 86%, 14,6 m zamiast 17 m). Sonda z `weatherSightShare` stałym 1 daje na ziarnie 1 te same 82 HP (brawler podnosi alarm z 1,6 m zamiast 1,7 m), a na pozostałych ziarnach identyczny przebieg. Ucieczka po mapie bezpieczeństwa wyłączona (`fleeDescent`) daje identyczne przebiegi na wszystkich sześciu ziarnach.

**Przyczyna różnicy między kurierem a zleceniem:**
1. **Brawler.** ADR-0019 stawia go na co trzecim miejscu fali zlecenia (indeks 2), więc jest w zleceniu z co najmniej trzema celami. Pierwsze zlecenie Kaito ma poziom 4, a `generateContract` daje wtedy 2 albo 3 cele (`contractExperience(4)` = 0), więc brawler wypada w połowie losowań. Kurier to stała para z SMG i brawlera nigdy nie ma. Pałka nie ma profilu NPC (`npcWeapon` bierze obrażenia gracza, 30, razy 1,12 za poziom 4), więc jeden cios to 31 HP, a zamach przychodzi co ok. 1,5 s. Sonda pojedynku z ustawieniem `combat-pace` (Plac Litewski, poziom 4, ziarna 1–5) mierzy, kiedy ginie bierny gracz:
   - brawler z 2 m: po 5,1 s (4,8–5,2);
   - brawler z 10 m: po 7,2 s;
   - ganger z SMG z 10 m: żyje dłużej niż 40 s.

   Cel ADR-0089 dla Hebi to 10–14 s. Brawlera nie obejmuje test tempa (`combat-pace.test.ts` mierzy gangera, enforcera i Tessena) ani żetony ataku (żeton zwarcia odłożono), więc obok dwóch strzelców atakuje trzeci wróg.
2. **Odległość przy dojściu.** Bot T1 idzie do punktu 3 m od pierwszego celu. Na trzech z czterech miejsc z brawlerem budzi go z 1,7–5,7 m, więc brawler uderza, zanim padną 4–5 strzałów z pistoletu. W sondzie bot staje, gdy widzi cel zlecenia w 15 m, a reszta walki się nie zmienia. Wtedy zlecenie kosztuje medianę 20,5 HP (0–59), a brawler dochodzi tylko na podwórzu za Koi: tylne drzwi baru wychodzą 5 m od niego (31 HP). Liczby T1 są więc górną granicą, ale podwórze za Koi od strony baru zostaje ciasne.
3. **Kurier jest łatwy.** To dwóch gangerów z SMG poziomu 2, gracz strzela pierwszy, a SMG zabiera 2–5 HP z trafienia i trafia mniej więcej co drugim strzałem.

**Z założenia czy przypadek?** Z założenia zlecenie jest trochę trudniejsze od kuriera:
- ma więcej wrogów: 2–3 cele zamiast 2;
- wrogowie mają poziom 4 zamiast 2: +8% zdrowia i obrażeń;
- ADR-0019 wprost zapowiada brawlera w falach z co najmniej trzema celami („z pistoletem trzeba go zatrzymać przed dojściem”).

Wielkość skoku (5 razy więcej obrażeń, jedno uratowanie) wynika z przypadku. Składają się na nią trzy rzeczy: losowanie liczby celów, punkt dojścia i siła ciosu brawlera, której ADR-0089 nie stroił („Brawler bez zmian”). ADR-0110 wymaga frontu z widokiem na ekipę z co najmniej 15 m. Tylne drzwi Koi wyprowadzają gracza 4–12 m od ekipy (punkt 8 wyżej).

**Warianty jednej reguły** (do wyboru użytkownika). Przewidywany skutek podaje ta sama sonda z podmianą liczby w symulacji, bez zmiany gry, na 6 ziarnach:

| Wariant | Kurier | Zlecenie: mediana (zakres) | Uratowania | Złoty hash podłogi |
|---|---|---|---|---|
| dziś | 12 HP (8–21) | 60,5 HP (14–116) | 1 | – |
| A. profil NPC pałki: cios 30 → 15 | 12 HP | 43,5 HP (14–65) | 0 | rusza |
| B. pierwsze zlecenie Kaito bez brawlera | 12 HP | 23 HP (14–58) | 0 | bez zmian |
| C. SMG gangera ×2 | 36 HP (24–51) | 106,5 HP (40–149) | 5 | rusza |

- **A. Profil NPC pałki (rekomendacja).**
  - Zmiana: `baton` dostaje w katalogu profil `npc` z obrażeniami 15.
  - Bierny gracz przy brawlerze z 2 m ginie po 10,9 s zamiast 5,1 s, a z 10 m po 12,9 s zamiast 7,2 s. To pasmo celu ADR-0089 dla Hebi.
  - Reguła działa na każdego brawlera, a brawlerzy stoją tylko w falach zleceń z co najmniej trzema celami (`contract-templates.ts`), więc obejmuje każde takie zlecenie Kaito. Nie jest wyjątkiem dla jednego zlecenia.
  - Brawler zostaje groźny z bliska (2 ciosy to 30 HP). Krzywa kurier → zlecenie: 12 → 43,5 HP (bez ziarna 2: 48 HP), bez uratowań.
  - Koszt: `core` (katalog, Core Domain) i wiersz brawlera w `combat-pace.test.ts`. Złoty hash podłogi rusza, bo podłoga ma `floor-brawler`. Testy brawlera, które sprawdzają proporcje (`difficulty.test.ts`), zostają bez zmiany progów.
- **B. Pierwsze zlecenie Kaito bez brawlera.**
  - Zmiana: trzeci cel zlecenia `c1` to ganger z SMG (`targetType` w `contract-plan.ts`).
  - Mediana 23 HP, dwa razy tyle co kurier.
  - Brawler przychodzi dopiero z drugim zleceniem, z tym samym ciosem, więc skok 60–90 HP przesuwa się na później.
  - Złoty hash bez zmian, bo podłoga nie ma zleceń. To wyjątek dla jednego zlecenia, a nie reguła dla wszystkich.
- **C. Mocniejszy SMG gangera** (kierunek etapu 5 ADR-0089).
  - Mnożnik ×2 daje kurierowi „wysiłek” (36 HP), ale zlecenie z 3–9 wrogami zabija: mediana 106,5 HP i uratowanie na 5 ziarnach z 6.
  - Razem z A zostaje 84,5 HP (40–99) i 4 uratowania.
  - Na ziarnie 77 zmienia też miejsce zlecenia (wcześniejszy napad uliczny rozjeżdża losowanie).
  - Sam C nie wystarcza. Mniejszy mnożnik ma sens dopiero po pierwszym playteście (T2), gdy wiadomo, jak gracz celujący na telefonie wypada przy bocie.

Rekomendacja: wariant A teraz. Kurier zostaje łatwy (12 HP). Czy to przeszkadza, rozstrzygnie T2 (pytanie 3). Jeśli tak, dźwignią jest C z mnożnikiem mniejszym niż 2 albo czujniejsza eskorta kuriera.

**Wariant A zrobiony (3.12, gałąź `feat/palka-npc`).** Pałka dostała w katalogu profil `npc` z ciosem 15. Ten profil ma już każda broń palna wrogów, więc nie trzeba było nowego wpisu broni. Pałka gracza (łup Hebi, sklep) dalej bije za 30. Pałkę nosi tylko `hebi_brawler`. Pomiar przed i po na tej samej bazie main:
- Test tempa walki (`combat-pace.test.ts`) ma wiersz brawlera. Zgon biernego gracza z 20 m na ziarnach 1–10, Normalny: Plac Litewski 9,4–9,8 s → 15,4–17,2 s, W-3 8,2–9,7 s → 13,9–15,7 s. Zabicie brawlera przez bota bez zmian (0,9–1,4 s).
- Trasa T1 (sonda `RouteWalker`, ziarna 77 i 1–21). Baza to main `ec17ddc5`, 10 commitów po pomiarze wyżej (`97005eb5`), i przebiegi już się różnią: brawler rani teraz gracza na 5 ziarnach z 22 (4, 12, 14, 15, 21), a na ziarnach 1 i 5 już nie. Na tych pięciu zlecenie kosztuje medianę 129 HP (95–149) przed i 78 HP (56–98) po. Obrażenia od brawlera spadają z 93 do 42 HP (mediana), uratowania z 4 do 0. Na pozostałych 17 ziarnach i u kuriera (mediana 12 HP) wynik się nie zmienia, więc mediana zlecenia ze wszystkich 22 ziaren stoi na 22 HP.
- Korytarz S W-3 (`w3-start-save-session`, ziarna 75–79): wyniki identyczne przed i po (mediana zdrowia 0,639), bo w W-3 nie ma brawlerów.
- Złoty hash podłogi: `319fc2dc` → `c1cf8709` (`floor-brawler`).

Scalone w #1305 (weryfikator PRZYJĘTE, powtórzył T1 na ziarnach 4, 14 i 21 z tymi samymi liczbami). Zostaje do T2 i etapu 5 ADR-0089:
- `PACE_TARGETS` w `combat-pace.test.ts` nie ma celu dla brawlera. Bierny gracz ginie od niego teraz po 15,4–17,2 s (Normalny), dłużej niż cel Hebi 10–14 s; wiersz brawlera pilnuje tylko pasma z pomiaru.
- Na ziarnach z brawlerem zlecenie dalej kosztuje medianę 78 HP, głównie od SMG gangerów, bo bot podchodzi na 3 m (punkt 2 przyczyn wyżej). Czy to za dużo, rozstrzyga playtest.

## Pytania do playtestu (T2)

1. Gdzie pierwszy raz nie wiedziałeś, co robić albo gdzie iść?
2. Co było najfajniejsze w pierwszych 30 minutach, a co najbardziej irytowało?
3. Czy walka z kurierem była czytelna (kto strzela, skąd, ile masz życia)?
4. Czy po meldunku chciało Ci się zwiedzać, czy od razu szedłeś dalej wątkiem?
5. Czy implant od Mori było czuć w grze?
6. Czy rozumiałeś, co wybierasz przy wspomnieniach i zakończeniu aktu?
7. Co wyglądało źle albo dziwnie (zrzut, jeśli łatwo)?

## Odczucia z playtestów

(puste: pierwszy playtest użytkownika)

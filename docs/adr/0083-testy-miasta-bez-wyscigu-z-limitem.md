# ADR-0083: Testy całego miasta bez wyścigu z limitem czasu

Status: przyjęty (15.11, kroki 1–2 od razu, 3–4 po pomiarze; krok 1 odwołany 16.11; prośba użytkownika: „wymyśl sposób na krótsze testy, aby unikać timeoutów, bo to stale wraca”). Uzupełnia ADR-0046 (testy) i `docs/plany/czas-testow.md`.

## Kontekst
Limit 20 s na test (`vitest.config.ts`) chroni przed zawieszeniem, ale testy całego miasta rosną z każdą regułą importu i co kilka dni któryś go przekracza: paving-overlap (#566), kerb-fill-wide-estimated (#568), a 15.11 `props.test > matches the committed table` (20,5 s na main, blokuje #573, #574, #578, #579). Każdy raz to ręczne przyspieszanie po fakcie, w cudzym PR.

Pomiar z CI 15.11 (shard 1, job 132778962156): `glitch-scan.test.ts` 197 s, `traffic-junction-drive` 153 s, `determinism` 101 s, `props.test` 33 s; najdłuższy pojedynczy test 49,7 s. Shard jednostkowy trwa ok. 18 min, a testy `tools/*` idą pod instrumentacją pokrycia, choć pokrycie ich nie liczy.

Przyczyny:
1. Test „tablica zgodna z generatorem” generuje całe miasto od nowa, żeby sprawdzić, czy ktoś nie zapomniał `pnpm osm:props`.
2. Testy miasta budują te same struktury (świat, grunt, indeksy skanu) w każdym pliku osobno.
3. Czas testu rośnie po cichu: ostrzeżenie o czasie nie zatrzymuje PR-u, który spowolnił test, więc limit przekracza dopiero następny, niewinny PR.
4. Testy miasta i szybkie testy logiki dzielą jeden limit i jedną maszynę z pokryciem.

## Decyzja (proponowana, w kolejności wdrożenia)
1. **Odcisk wejść zamiast ponownego generowania.** `osm:build` i `osm:props` zapisują w nagłówku tablicy skrót SHA-1 wejść (pliki `data/` i `tools/osm-import/src`, `tools/orto/src`, które je czytają). Test jednostkowy porównuje tylko odcisk (milisekundy) i mówi, co przeliczyć. Pełne przeliczenie i porównanie bajt w bajt robi raz osobny job CI `tables` (`osm:build && osm:props && git diff --exit-code`), uruchamiany tylko, gdy zmieniły się wejścia (filtr „What changed”). Usuwa całą klasę jak `props.test` 15.11.
2. **Bramka połowy limitu.** Job „Unit test time” przestaje tylko ostrzegać: PR pada, gdy któryś test przekracza 50% swojego limitu albo rośnie o ponad 30% wobec mediany z main (dane już zbiera `tools/test-time`). Spowolnienie łapie PR, który je wprowadził, z zapasem, zanim cokolwiek przekroczy limit.
3. **Wspólna pamięć miasta.** Kosztowne struktury (świat z treści `lublin`, grunt, indeksy skanu) liczone raz na proces robotnika i zapisywane w `node_modules/.cache/seki-city/<odcisk>`; testy biorą je stamtąd. Odcisk z kroku 1 jest kluczem, więc pamięć nie może się zestarzeć.
4. **Osobny projekt „city”.** Testy `tools/*` i testy całego miasta w `sim` (skan, ruch, determinizm) idą w osobnym jobie bez instrumentacji pokrycia, równolegle do shardów. Ich straż przed zawieszeniem to 120 s na test, a właściwą bramką jest krok 2 (trend i połowa budżetu tego projektu). To zmiana granic, nie podniesienie limitu: wpis do długu w ADR-0046 z pomiarem przed i po.

### Kalibracja bramki czasu (15.11, decyzja użytkownika)
Pierwsze przebiegi pokazały, że ten sam test na wspólnej maszynie CI waha się o 20–30%: w #585, bez zmian w symulacji, dwa testy tłumu wyszły 10,4 i 11,2 s przy progu 10 s. Odtąd próg połowy limitu dotyczy tylko nowych testów (których nie mają przebiegi main); każdy test pada powyżej 75% limitu; test, który main zna, pilnuje wzrost wobec mediany main (+30% i +1 s). Bez żadnego przebiegu main obowiązuje tylko 75% (PR #585).

### Zakres odcisku tablic (15.11, PR #585)
Odcisk w nagłówku obejmuje tylko wejścia mapy (`OWNED`) i dane; zmianę w `sim` czy `engine`, która zmienia tablice, łapie job Map tables, uruchamiany przy każdej zmianie kodu.

### Krok 3 wdrożony inaczej (16.11, gałąź ccr-ec2c4269-ilh8k8-adr83-krok3)
Profil pokazał, że w testach sim z wyjątkami 55–70% czasu to rastry i pola nawigacji (`fieldSteps`, `nav-field.ts`), a budowa świata i gruntu to poniżej 0,4 s na plik. Wspólna pamięć jest więc w pamięci procesu robotnika (`tools/city-cache`, LRU 128 MB + 128 MB, haczyk `shareNav` w `systems/ai/nav-share.ts`, w grze niezainstalowany), a nie na dysku: rastry zależą od kodu sim spoza odcisku `OWNED`, więc klucz dyskowy mógłby się zestarzeć. Klucz z treści (kształty brył, tożsamość gruntu, okno). `SEKI_CITY_CACHE=off` wyłącza. Wynik: suma testów z wyjątkami 209 → 142 s, 13 z 25 wpisów `exceptions.ts` usunięte, złote hashe bez zmian.

### Krok 1 odwołany (16.11, decyzja użytkownika, gałąź ccr-ec2c4269-ilh8k8-tablice-linie)
Linia `// Inputs: sha1 …` znika z nagłówków tablic mapy, a z nią szybki test jednostkowy porównujący odcisk. Powód: odcisk zmienia się w każdym PR-ze, który dotyka wejść generatora, więc ta jedna linia konfliktowała przy prawie każdym scaleniu. Na 30 scaleniach main do gałęzi z 14–16.11 konflikt w linii odcisku był w 27, a w danych (w formacie jednej linii na element) tylko w 5. CI i tak przelicza tablice przy każdej zmianie kodu, więc odcisk niczego nie zastępował.

Świeżość tablic sprawdza odtąd tylko przeliczenie:
- job CI „Map tables” (`osm:build && osm:props && git diff`) przy każdej zmianie kodu (`tools/ci-scope`: `tables || code`);
- `pnpm tables:check`, które generuje tablice w pamięci (`osm:build --check`, `osm:props --check`) i porównuje bajt w bajt; to ciężkie zadanie (ok. 30 s), więc idzie przez `seki-heavy`;
- `pnpm merge:main`, które przelicza tablice po każdym scaleniu.

Lista wejść (`tools/osm-import/src/table-inputs.ts`, dawniej `fingerprint.ts`) zostaje. Job sprawdza śladem odczytów (`read-trace.ts`, `tables:check --trace`), że generatory czytają tylko te wejścia i że zmiana każdego z nich uruchamia job. Test jednostkowy `table-inputs.test.ts` sprawdza to samo dla całej listy wejść poza dokumentacją. Zastrzeżenie z kroku 3 („odcisk z kroku 1 jest kluczem”) nie obowiązuje, bo krok 3 wdrożono bez odcisku.

### Limity w tempie maina (2.12, gałąź ci/bramka-tempo-shardu)
Od 16.11 wzrost wobec maina był skalowany tempem shardu, a progi limitu (50% dla nowego testu, 75% dla każdego) nie. Na wolnym runnerze test, który na zwykłym mieści się w limicie, przekraczał więc 75% i wywracał bramkę. 1.12 zdarzyło się to dwa razy pod rząd:
- run 46664618258: `i18n-scan` „finds no Polish in the simulation…” 15,1 s na shardzie w tempie 1,37 (mediana maina 8,9 s);
- run 46669744246: `god-objects` 15,8 s na shardzie w tempie 1,44 (mediana maina 11,3 s).

W tempie maina oba testy trwały ok. 11 s, czyli 55% limitu. Oba poprawiono u przyczyny (#1270, #1271), ale bramka zostawała krucha.

**Wzorzec:** normalizacja pomiaru do tempa maszyny, jak w relatywnym benchmarkingu (punkt odniesienia mierzony na tym samym runnerze, „noise-aware” bramki wydajności w CI; u nas też `pnpm bench:ab`). Różnica: main biegł na innych runnerach, więc szybkości maszyny nie mierzymy osobnym przebiegiem odniesienia. Szacujemy ją tempem shardu wobec maina (`runPace`), tym samym, które już skalowało wzrost. Słabość tego szacunku: zmiana, która spowalnia cały shard, wygląda jak wolny runner. Stąd górna granica skali.

Reguła (`tools/test-time/src/gate.ts`, `limitScale`): czas testu dzielony przez skalę porównujemy z tymi samymi progami 50% i 75%. Skala to tempo shardu, z trzema zastrzeżeniami:
- **(a) Tempo** to mediana stosunków czasu w PR do mediany z co najmniej 3 przebiegów maina, liczona po testach, które na mainie trwają co najmniej 1 s. Nigdy nie spada poniżej 1. W pełnym przebiegu shard ma 202–329 takich testów (1.12), a rozstęp ćwiartkowy stosunków wynosi ok. 0,25, więc błąd mediany to ok. 0,02. PR z `vitest related` daje mniej testów, a są to testy związane ze zmianą, więc ich tempo jest w równym stopniu tempem zmiany co runnera. Przy 10 testach błąd wynosi ok. 0,08. Dlatego limit skalujemy tylko tempem z co najmniej 30 testów (`LIMIT_PACE_MIN_TESTS`). Przy mniejszej liczbie tempo skaluje tylko wzrost, jak dotąd. Do tego przebieg `related` idzie bez pokrycia, a main z pokryciem, więc jego tempo zwykle i tak wychodzi 1.
- **(b) Górna granica 1,5** (`LIMIT_PACE_MAX`). Obejmuje obserwowane wolne runnery: 1,27–1,44, a 20.11 raz 1,6. Zmiana, która spowalnia cały shard, ukryje najwyżej połowę czasu testu. Przy tempie 1,5 próg 75% odpowiada 22,5 s, czyli więcej niż sam limit 20 s, więc test zatrzyma wtedy limit Vitesta. Na runnerze wolniejszym niż 1,5 progi znów się zacieśniają: przy tempie 2 test przechodzi do ok. 56% limitu w tempie maina.
- **(c) Pierwszy przebieg bez danych maina:** tempa nie ma, skala wynosi 1 i obowiązuje samo 75%, jak przed zmianą. Nowy test dostaje skalę swojego shardu, bo jego tempo liczy się z pozostałych testów.

Wpływ na przykładowe przebiegi, policzony na ich artefaktach `unit-times-*` i pięciu przebiegach maina (46632239540, 46604051021, 46575081725, 46566758330, 46553084975), czyli tych, z którymi porównywało CI:
- skale wyszły 1,37 / 1,34 / 1,00 / 1,10 i 1,00 / 1,37 / 1,13 / 1,44;
- oba przebiegi przechodzą: 0 przekroczeń blokujących zamiast 1;
- `i18n-scan` ma 15,1 / 1,37 = 11,0 s (55%), a `god-objects` 15,8 / 1,44 = 11,0 s (55%).

Bez listy wyjątków padałyby dalej tylko testy, które ją mają z powodu własnej pracy: `traffic-junction-drive`, `props-build`, `route-act-one`, a w drugim przebiegu też `w5-street-life` (19,2 / 1,13 = 17,1 s). Wyjątki z grupy `KNOWN_SLOW` (modele, determinizm, `prism-perf`) w obu przebiegach mieszczą się w 75% w tempie maina.

3.12 przegląd wyjątków na 20 przebiegach main zdjął 6 wpisów (P-1 Alchemii, dwa z trzech `model-release`, determinizm, `prism-perf`, pościg do hali Alchemii): maksimum w tempie maina najwyżej 2/3 limitu przy bazie pięciu i trzech przebiegów. `model-donors`, `model-kurosawa` i „lets go of kurosawa.vrm” tę regułę łamią i zostają; wynik i reguła w ADR-0046, „Dług: testy ponad połową limitu…”.

### Odniesienie z każdego przebiegu main z czasami (6.12, gałąź fix/bramka-czasu-leniwe-miasto)
Bramka na main 8e40ed0d (#1446) padła na 8 testach ponad 75% limitu: „0 green runs of main with test times”, skale 1,00. Przyczyna była w wyborze odniesienia, nie w testach:
- `ci.yml` brał tylko zielone przebiegi push wśród ostatnich 30. Scalenie samej dokumentacji jest zielone bez czasów, a każde scalenie kodu od 65924e61 (5.12 11:09) było czerwone, choć jego zdane shardy wysłały czasy. Po 37 scaleniach dokumentacji ostatni zielony przebieg kodu wypadł z okna, a odniesienie malało 5 → 2 → 1 → 0 przebiegów (a87d70c2, 31b79425, 836fb28d).
- Poniżej 3 przebiegów (`MIN_GROWTH_RUNS`) znika też tempo shardu, więc limity szły bez skali. Shardy 8e40ed0d miały tempo 1,26 i 1,31 wobec maina.
- Pętla: czerwona bramka trzymała main na czerwono, a czerwony main odbierał bramce odniesienie.

**Reguła** (`tools/test-time/src/reference.ts`, wspólna dla `ci.yml` i `pnpm test-time:refresh`): odniesieniem jest każdy zakończony przebieg kodu main (push i nocny) z artefaktami `unit-times-*`, także czerwony. Czasy wysyła tylko zdany shard, więc czerwony test nie daje czasu. Przebieg czerwony od samej bramki, od pokrycia albo od e2e zmierzył jednak kod main. Okno to 100 przebiegów (jedna strona API, ok. półtora dnia scaleń z dokumentacją). Test `reference.test.ts` odtwarza 100 przebiegów sprzed 8e40ed0d: stara reguła daje 0 przebiegów, nowa 5.

Odtworzenie bramki na artefaktach (`compare.ts` lokalnie):
- 8e40ed0d z nowym odniesieniem (13fcc62, 843234e, e02fc64, 836fb28, 4ce11a0): skale 1,36 / 1,00 / 1,00 / 1,24, 1 przekroczenie zamiast 8 (`alchemia-market` 15,4 s w tempie maina, 77%);
- ce488e09 (#1448): 0 przekroczeń.

Siedem z ośmiu testów mieści się w 75% w tempie maina. Lokalnie ed762fd7 (przed #1442) i 4ee73c56 różnią się na nich o najwyżej 0,6 s, poza `police-car-session` (#1446: 5,3 → 2,8 s). Hipoteza, że #1442 i #1448 przeniosły budowę miasta z importu do ciała testów, tych ośmiu nie tłumaczy.

**Oprawa miasta dla testów nad leniwym miastem.** Treść liczona przy pierwszej potrzebie (ADR-0115) obciąża pierwszy test pliku, który jej potrzebuje, a nie import. Czas importu nie liczy się do limitu testu, a ciało testu tak. Na CI pod pokryciem pierwszy test `alchemia-ramp-pass` trwał 9,1–18,5 s, a pozostałe 2,2–7,2 s (5 przebiegów main z 4–5.12). Wzorzec to oprawa o zasięgu pliku, jak `scope="module"` w pytest. Odpowiada `globalSetup` `warm-city.ts` (zasięg sesji projektu shared) i `beforeAll` w `police-car-session` (#1446):
- w app `beforeAll(buildCity, CITY_BUILD_MS)` z `packages/app/test/story-helpers.ts`: nowa gra przed testami, z własnym limitem haka 60 s;
- w sim przejazd miejsca testu w `beforeAll`, np. `drive(1, x, z, undefined, 10)`. Pliki z `vi.resetModules` budują miasto zawsze od nowa, a w projekcie shared oprawa jest tania, gdy miasto zbudował wcześniejszy plik robotnika.

Oprawa nie zastępuje skrócenia pracy samego testu. Stosujemy ją tylko tam, gdzie pierwszy test pliku trwa wyraźnie dłużej od reszty. Zastosowano ją w `alchemia-market`, `alchemia-ramp-pass` i `traffic-bodies-beside`. Lokalnie, w 3 przeplatanych przebiegach, pierwszy test skrócił się z 6,0–6,5 do 4,3–4,5 s, z 3,5–4,7 do 2,2–2,6 s i z 4,2–4,4 do 3,0–3,2 s.

## Konsekwencje
- Krok 1 i 2 to ok. dzień pracy jednego agenta, bez zmian gry, zapisu i hashy; kroki 3 i 4 po pomiarze kroków 1–2.
- Tablice: nagłówek z odciskiem zmieniał jeden wiersz `*.generated.ts` (odwołane 16.11, patrz wyżej); `pnpm merge:main` przelicza je po każdym scaleniu.
- Ryzyko kroku 1 (odwołane 16.11 razem z krokiem 1: odcisku już nie ma, świeżość sprawdza przeliczenie): odcisk musi obejmować wszystkie wejścia generatora, inaczej przegapi zmianę. Zabezpieczenie: job `tables` porównuje bajt w bajt przy każdej zmianie w `tools/osm-import`, `tools/orto` i `data/`.
- Ryzyko kroku 2: zmienność maszyn CI. Mediana z kilku przebiegów main i próg względny 30%; pojedyncze odstające uruchomienie powtarzane raz.

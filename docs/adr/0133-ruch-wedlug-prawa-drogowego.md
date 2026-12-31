# ADR-0133: Ruch uliczny według polskiego prawa drogowego

Status: Przyjęty (19.12; użytkownik przyjął rekomendacje wszystkich dziewięciu pytań: „Wszystkie punkty zgoda z rekomendacją”; polecenie użytkownika 19.12: „Reguły odstępów samochodów oraz ruch drogowy powinien polegać na polskim prawie drogowym - zdobądź materiały prawa ruchu w Polsce, rozpisz ADR i dopisujemy do zadań”). Dotyczy ADR-0050 (ruch uliczny bez fizyki, miasto bez sygnalizacji), ADR-0055 (łuki pasów na skrzyżowaniach), ADR-0116 (radiowóz Tessenu, syrena i ustępowanie, etapy 5c i 6), ADR-0130 (wrak na pasie), ADR-0002 (kolejność systemów), ADR-0031 (limity plików), ADR-0046 (limity czasu testów). Wyciąg przepisów i tabela zgodności: `docs/prawo-drogowe.md`. Stan na 22.12: P1, P2a, P2b1 i P2b2 są na main, P2b3 i P3–P7 niezaczęte („Dane do budowy (22.12)” na końcu). Numery linii w „Kontekście” są z 19.12 (`origin/main` fd796cba), w „Danych do budowy” z `origin/main` b7e719bf.

## Wzorzec
- **Model podążania Gippsa** (P. G. Gipps, „A behavioural car-following model for computer simulation”, Transportation Research B 15, 1981): prędkość bezpieczna z czasu reakcji τ i hamowania własnego i poprzednika. Kod już go przywołuje (`traffic-player-cars.ts:15–20`), ale bez τ i z poprzednikiem stającym w miejscu. Pokrewny **Intelligent Driver Model** (Treiber, Hennecke, Helbing 2000) z odstępem s* = s0 + v·T; bierzemy z niego tylko parametry s0 i T, bo regulator przyspieszenia ruchu zostaje (`drive`, `traffic-system.ts:639`).
- **Logika węzłów jak w SUMO** (netconvert: typy węzłów `priority`, `right_before_left`, `zipper`; pierwszeństwo z klasy drogi, gdy brak znaków): klasa drogi z OSM jako przybliżenie D-1 i A-7, przy równych klasach prawa ręka, suwak na końcu pasa.
- **Type Object** (Nystrom, „Game Programming Patterns”): profil kierowcy jako dane (`DriverProfile`), jak `CRASH_SPEC` w ADR-0130.
- **Tablica reguł z odsyłaczem do przepisu**: każda reguła kierowcy w kodzie ma komentarz z artykułem (np. `art. 25 ust. 1 PoRD`), tak jak już robi `content/parked-street-rules.ts:27` i `:117` (art. 49 ust. 1 pkt 2 i 9).

Różnice od wzorców: ruch jest kinematyczny po liniach pasów (ADR-0050), bez zmiany pasa w jeździe i bez wyprzedzania, więc z modeli bierzemy tylko odstęp, prędkość bezpieczną i kolejność pierwszeństwa. Remisy rozstrzyga stała kolejność (czas dojazdu, potem id), bo prawo ich nie rozstrzyga, a gra musi być deterministyczna.

## Kontekst
- **Dziś kolejność rozstrzyga odległość od miejsca spotkania.** Na przecięciu (`yieldAtCrossing`, `traffic-system.ts:148–176`) i przy spotkaniu brył na łuku (`goesFirst`, `traffic-bodies.ts:202–212`) pierwszy jedzie bliższy miejscu spotkania, przy remisie niższe id. Nie ma prawej ręki, lewoskrętu ustępującego z przeciwka, drogi z pierwszeństwem ani pierwszeństwa na rondzie. Każdy pojazd czyta „bliżej” z własnego miejsca, więc dwa potrafią czekać na siebie nawzajem: **G-1458** (Chmielna × Dolna 3 Maja, strażnik `standsForBody`, `traffic-system.ts:282`), **G-1597** (Mełgiewska/Andersa, postoje ponad 100 s, poprawka na `fix/g1597-melgiewska` mediana postojów 445 → 38 poj·s), **G-1640** (trolejbus i auto 16,5 s na przejeździe Andersa).
- **Odstęp od poprzednika** liczony jak od ściany, bez czasu reakcji: √(2 · 6 · (odstęp − 2,2 m)) (`traffic-system.ts:220–221`, `:361–362`). Przy 5 m/s to 0,86 s, przy 13,5 m/s 1,29 s. **G-1647** (najazd 0,93 m/s na stojące auto tej samej trasy) i **G-1648** (zderzenie na łuku Andersa) to najazdy przy małych prędkościach na łukach.
- **Odstęp radiowozów** to stałe metry: `SEPARATION` 6 m (`world/police-pursuit.ts:33`), `STOP_GAP` 2,5 m (`world/police-driver.ts:28`). Po G-1597 test police-chase daje 4,57 m przy progu 5 m (ziarna 1 i 3); decyzja nocna #1880 dodała regułę odstępu bocznego ≥ 5 m (gałąź `fix/g1597-melgiewska`, `docs/decyzje.md` tamtej gałęzi).
- **Prędkości** pasów mieszczą się w 50 km/h (`traffic-net.ts:32–40`), ale nadrabianie rozkładu `HURRY` 1,3 (`traffic-system.ts:32`) daje do 63 km/h na drogach `primary`.
- **Ustępowanie radiowozowi** (`traffic-siren.ts:123`): wszyscy zjeżdżają w prawo; art. 9 ust. 2 PoRD każe lewemu pasowi zjechać w lewo.
- **Piesi:** pojazd staje przed każdym ciałem na swoim pasie (`traffic-system.ts:307–324`), ale nie zwalnia przed przejściem, nie widzi pieszego wchodzącego (art. 13 ust. 1a, art. 26 ust. 1) i po 2,5 s objeżdża graczkę także na przejściu (`:694`).
- **Postój:** zaparkowane przestrzegają art. 49 ust. 1 pkt 2 i 9 (`parked-street-rules.ts`), bez zakazu za przejściem na drodze dwukierunkowej dwupasowej i z przybliżeniem 10 m od skrzyżowania.
- **Decyzja użytkownika G-1531 (18.12):** „Tessen nie strzela przez swoich i unika cywili; gangi walą po wszystkim - czyli różne dynamiki od wytrenowanych po chaotycznych”. Ta sama zasada pasuje do jazdy: Tessen wytrenowany, gangi chaotyczne.
- Pełna tabela różnic: `docs/prawo-drogowe.md`, sekcja „Zgodność gry dziś”.

## Decyzja
1. **Źródło reguł.** Ustawa Prawo o ruchu drogowym (t.j. Dz.U. 2024 poz. 1251 ze zmianami) i rozporządzenie o znakach i sygnałach drogowych (t.j. Dz.U. 2019 poz. 2310 ze zmianami) są źródłem reguł ruchu i odstępów kierowców w `sim`. Wyciąg i tabele żyją w `docs/prawo-drogowe.md`; każdy etap aktualizuje tam kolumnę „Gra dziś”.
2. **Odsyłacz w kodzie.** Każda reguła kierowcy (stała i funkcja w `systems/traffic-*.ts`, `traffic-siren.ts`, `world/police-driver.ts`, `world/police-pursuit.ts`, `content/parked-street-rules.ts`) ma w komentarzu artykuł (np. `art. 19 ust. 2 pkt 3 PoRD`) albo dopisek „reguła gry, bez przepisu” z uzasadnieniem. Liczba bez przepisu ma źródło (zasada praktyki, pomiar, decyzja). Etap zmienia tylko reguły swojego zakresu.
3. **Odstęp z prędkości** (art. 19 ust. 2 pkt 3, przepis bez liczby). Najwyższa prędkość za poprzednikiem z modelu Gippsa: kierowca z czasem reakcji T, hamowaniem b = `BRAKE` i poprzednikiem hamującym z jego prędkości v_l, do odstępu s0 = 2,2 m (`FOLLOW_GAP`):
   v ≤ −b·T + √((b·T)² + 2·b·(odstęp − s0) + v_l²).
   Przy równych prędkościach daje to odstęp ok. s0 + v·T, czyli przy T = 1 s i 50 km/h ok. 16 m; przy przeszkodzie stojącej (v_l = 0: wrak, ciało, auto graczki, koniec pasa) zostaje dzisiejsza prędkość do ściany z dodanym v·T. Uzasadnienie liczby T: ustawa daje liczbę tylko na autostradzie i drodze ekspresowej (art. 19 ust. 3a: odstęp w metrach ≥ połowa prędkości w km/h, czyli 1,8 s); w mieście przyjmujemy T z profilu kierowcy (pkt 5, pytanie 3), domyślnie 1,0 s, w praktyce szkół jazdy „reguła 2 sekund” to górna granica zalecenia. Ten sam wzór liczy odstęp radiowozów (zastępuje stałe 6 m z dolną granicą 5 m z testu police-chase) i odstęp od aut graczki (`roomBeforePlayerCars`).
4. **Pierwszeństwo z prawa, remis ze stałej kolejności.** Kolejność sprawdzania przy spotkaniu dwóch pojazdów:
   1. kto nie zdąży się zatrzymać, jedzie (art. 4, dzisiejsze `cannotStop`);
   2. pojazd uprzywilejowany z syreną (art. 9, art. 53 ust. 2);
   3. kto jest już na skrzyżowaniu albo w miejscu spotkania (art. 25 ust. 4 pkt 1, § 36 ust. 2 na rondzie);
   4. droga z pierwszeństwem przed podporządkowaną (D-1 i A-7 z danych: tag OSM `highway=give_way` lub `stop` na wlocie, inaczej wyższa klasa drogi z OSM);
   5. przy równych: prawa ręka (art. 25 ust. 1), skręcający w lewo ustępuje jadącemu z przeciwka;
   6. zmieniający pas ustępuje jadącemu tym pasem (art. 22 ust. 4), a w korku na końcu pasa naprzemiennie po jednym (art. 22 ust. 4a);
   7. remis, którego prawo nie rozstrzyga (cztery wloty równorzędne naraz, dwa jednocześnie na suwaku): pierwszy, kto wcześniej stanął przed miejscem spotkania, potem niższe id. To reguła gry przeciw wzajemnemu czekaniu (klasa G-1458).
5. **Profile kierowców** (Type Object, `DriverProfile` w `sim/world/traffic.ts` albo nowym `world/driver-profile.ts`): `civil` (przestrzega, T z pytania 3), `tessen` (przestrzega, z syreną korzysta z art. 53 ust. 2 przy szczególnej ostrożności), `gang` (chaotyczny: krótszy T, prędkość ponad limit, pkt 4.4–4.6 pomija; pkt 4.1 zostaje, bo inaczej auta się zderzają). Dziś w ruchu nie ma aut gangów (ruch to cywile, trolejbusy, dostawy i patrole, `world/traffic.ts:74`), więc profil `gang` czeka na takie auta. Udział agresywnych cywilów zależy od pytania 2; wylosowany z osobnego strumienia `deriveRandom(seed, "traffic-driver:<trasa>:<indeks>")`, żeby dzisiejsze losowania (model, kolor, prędkość) się nie zmieniły.
6. **Odstępstwa od prawa są jawne.** Gra świadomie odchodzi od przepisu tylko według tabeli poniżej; nowe odstępstwo dopisuje się do niej z powodem i decyzją.

| Przepis | Odstępstwo w grze | Powód |
|---|---|---|
| art. 5, § 95–99 rozp. (sygnalizacja świetlna) | Brak sygnalizacji; skrzyżowania ze światłami działają według pkt 4 | ADR-0050 („the city has no traffic lights”, `world/reckless.ts:7–12`); obowiązuje do etapu P3c: od 22.12 światła idą razem z pierwszeństwem (pytanie 6) |
| art. 29 ust. 2 pkt 2 (klakson w obszarze zabudowanym) | Klakson na graczkę blokującą pas (`HORN_AFTER` 1 s) | Informacja zwrotna dla graczki (pytanie 7) |
| art. 3, art. 19 ust. 1, art. 20 ust. 1 (panika) | Po strzale pojazd staje albo ucieka 1,7 × szybciej (`FLEE`, `traffic-system.ts:46`) | Reakcja miasta na przemoc |
| art. 23 ust. 1 pkt 2, art. 26 ust. 1 (objazd graczki) | Objazd graczki stojącej na pasie po 2,5 s; od P5 nie na przejściu i z odstępem 1 m | Graczka nie blokuje ulicy na zawsze |
| art. 25, art. 19 (gangi) | Profil `gang` łamie pierwszeństwo, prędkość i odstęp | Decyzja G-1531: „gangi walą po wszystkim”, dynamika chaotyczna |
| pkt 4.7 (remis) | Kolejność dojazdu, potem id | Prawo nie rozstrzyga remisu, gra musi być deterministyczna |
| art. 13 (piesi poza przejściem) | Statyści i graczka przechodzą, gdzie chcą; kierowca i tak staje przed ciałem | Tłum nie jest przedmiotem tego ADR-u; art. 4 i art. 3 ust. 1 i tak każą kierowcy unikać potrącenia |

## Determinizm i złoty hash
- Bez `Math.random`, `Date.now` i `performance.now` w `sim` (reguła twarda); losowanie profilu przez `deriveRandom` z ziarna gry (pkt 5), czas reakcji T to stały parametr wzoru z pkt 3 (bez opóźnienia odmierzanego zegarem).
- Ruch nie jest zapisywany (ADR-0050), więc profile i odstępy nie zmieniają `SAVE_SCHEMA_VERSION`. Jednostki policji są w zapisie (G-1436): jeśli P4 doda pole do `PoliceUnit`, etap podnosi wersję z migracją i testem.
- Przebieg złotego hasha (`sim/test/determinism.test.ts`) nie ma ruchu ani aut (ADR-0130 „Złoty hash”), więc etapy według odczytu go nie ruszą. Gdyby ruszyły: zmiana ręcznie (`vitest -u`) po PRZYJĘTE weryfikatora, z przyczyną i wartościami przed i po w commicie (zgoda użytkownika 18.12, „Hasze i tryb nocny” w `docs/decyzje.md`).

## Etapy
Zakres, wartości i testy etapów P2b3–P7 są w „Danych do budowy (22.12)” na końcu. Każdy etap to osobny PR z testem bez przeglądarki, który pada bez zmiany.
- **P1** wyciąg prawa i tabela zgodności; **P2** odstępy i prędkość; **P3** pierwszeństwo i światła; **P4** syreny i korytarz życia; **P5** piesi na przejściach; **P6** zatrzymanie i postój; **P7** trolejbus odjeżdżający z przystanku.
- Tramwaje skreślone (decyzja użytkownika 22.12): Lublin ich nie ma, więc przepisy o pojazdach szynowych (art. 25 ust. 2, art. 16 ust. 6) nie dostają reguł.

## Test przyjęcia
- Testy etapów w `packages/sim/test`, każdy pada bez swojej zmiany (`pnpm dowod`). Testy wielu ziaren liczą medianę trzech ziaren (`docs/agenci-kroki/bramki.md`).
- Po P3 sonda `drive` na pięciu punktach z weryfikacji G-1597 (3 Maja, Peowiaków/Kołłątaja, Krakowskie, Tysiąclecia, Mełgiewska), ziarna 1–8: zero zderzeń brył, suma postojów nie większa niż po G-1597.
- Każda reguła kierowcy w plikach z pkt 2 ma odsyłacz do przepisu albo dopisek „reguła gry” (kontrola ręczna weryfikatora).

## Ryzyka
- **Złoty hash:** przebieg podłogi nie ma ruchu, więc ryzyko małe; gdyby P4 zmienił stan policji w zapisie, hash i wersja zapisu zmieniają się razem, ze zgodą z 18.12.
- **Limity czasu testów ruchu:** testy wielu ziaren (G-1597, police-chase, police-siren) są blisko limitu (G-1597: 32 s przy 240 s w teście pliku); dłuższe odstępy i ostrożniejsze skrzyżowania wydłużają przejazd. Każdy etap mierzy czas testu lokalnie (nowy test poniżej ok. 5 s, `bramki.md`).
- **Liczba postojów G-1597:** dłuższy odstęp (P2) wydłuża kolejki o ok. v·T na auto, a prawa ręka (P3) dodaje stania na wlotach równorzędnych. Kolejki dłuższe niż odcinek do poprzedniego skrzyżowania wrócą jako postoje. Środki: art. 25 ust. 4 pkt 1 w P3, T z pytania 3, pomiar przed i po w każdym PR.
- **Zakleszczenie prawej ręki:** cztery wloty równorzędne naraz to w prawie impas; pkt 4.7 rozstrzyga go stałą kolejnością. Test w P3.
- **Dane pierwszeństwa:** OSM nie ma `give_way` na każdym wlocie; klasa drogi jako D-1 bywa niezgodna z Lublinem (np. dwie drogi `secondary`). Rozbieżności idą do kuratora topografii (`docs/topografia.md`) jako korekty danych.
- **Wydajność:** Gipps z v_l kosztuje jeden pierwiastek więcej na parę; P3 czyta klasę drogi przy przecięciu (dane z tablicy tras, bez nowego przeglądu). `bench:ab` w P2 i P3.
- **Dzisiejsze strażniki** (`standsForBody`, G-1640 na gałęzi, `heldOnEnd`) mogą być zbędne albo sprzeczne z pkt 4; P3 usuwa je tylko z testem, który je zastępuje.

## Pytania do użytkownika
Odpowiedź użytkownika 19.12: wszystkie punkty według rekomendacji.

1. **Profile przestrzegania przepisów: osobne dla cywilów, Tessenu i gangów?** Rekomendacja: tak, trzy profile z pkt 5 (jak decyzja G-1531 przy strzelaniu: Tessen wytrenowany, gangi chaotyczne). Alternatywa: jeden profil zgodny z prawem dla wszystkich.
2. **Czy kierowcy cywilni bywają agresywni?** Rekomendacja: tak, ok. 10% cywilów z krótszym T (0,6 s) i prędkością do 1,15 × limitu, ale zawsze ustępują pieszym na przejściu i pojazdom z syreną. Alternatywa: wszyscy cywile wzorowi (spokojniejsza ulica, mniej życia).
3. **Jaki czas reakcji T?** Rekomendacja: cywil 1,0 s (przy 50 km/h odstęp ok. 16 m), trolejbus 1,5 s, Tessen 0,8 s, gang 0,5 s. Alternatywy: 1,8 s z art. 19 ust. 3a albo „reguła 2 s” dla cywilów (dłuższe kolejki, ryzyko postojów G-1597).
4. **Ronda: zakładamy znak A-7 na każdym wlocie (pierwszeństwo jadącego po rondzie)?** Rekomendacja: tak, wyjątki tylko z danych OSM albo z decyzji kuratora. Alternatywa: rondo bez A-7 w danych działa jak skrzyżowanie równorzędne (wjeżdżający z prawej ma pierwszeństwo), co w Lublinie byłoby rzadkie i mylące.
5. **Pierwszeństwo, gdy dane nie mają znaków: z klasy drogi OSM, przy równych klasach prawa ręka?** Rekomendacja: tak (jak SUMO netconvert). Alternatywa: wszystkie skrzyżowania równorzędne (prawa ręka wszędzie), prostsze, ale korkuje główne ulice.
6. **Sygnalizacja świetlna:** zostaje brak (ADR-0050)? Rekomendacja: tak w tym ADR-ze; po P3 osobny ADR z sygnalizacją na skrzyżowaniach, gdzie mapa ma linie zatrzymania P-14, bo wtedy prawo (art. 5, § 95–96, strzałka warunkowa) wejdzie w całości. **Zmiana (decyzja użytkownika 22.12):** światła wchodzą razem z pierwszeństwem, w drugim PR-ze etapu P3 (w tabeli niżej P3c, po danych P3a i regule P3b), bez osobnego ADR-u.
7. **Klakson na graczkę stojącą na pasie zostaje mimo art. 29 ust. 2 pkt 2?** Rekomendacja: zostaje jako odstępstwo, pierwszy po 1 s, kolejne rzadziej niż dziś (co 6 s zamiast 3,5 s).
8. **Odstęp radiowozów z #1880 (stałe 5 m bocznie, 6 m za):** zastąpić w P4 odstępem z prędkości z dolną granicą 5 m? Rekomendacja: tak, test police-chase z progiem 5 m bez zmiany.
9. **Wykroczenia graczki (wymuszenie pierwszeństwa, przejazd przez zebrę z pieszym) jako czyny dla policji?** Rekomendacja: nie w tym ADR-ze; po P5 osobny dopisek do ADR-0116 etap 8, obok jazdy chodnikiem i pod prąd (`world/reckless.ts`). **Zmiana 22.12:** wykroczenia graczki bierze ADR-0139 (Przepisowa ucieczka); przejazd na czerwonym wchodzi po światłach z P3.

## Konsekwencje
- Ruch zachowuje się przewidywalnie dla gracza znającego polskie przepisy: prawa ręka, rondo, przejście, korytarz życia.
- Wzajemne czekanie (klasa G-1458) traci przyczynę „bliższy jedzie”; remis rozstrzyga jedna jawna reguła gry.
- Każda liczba w kodzie ruchu ma źródło: przepis albo wpis w tabeli odstępstw. Nowe zgłoszenia ruchu ocenia się najpierw według `docs/prawo-drogowe.md`.
- Koszt: zostały PR-y z tabeli niżej, w P3 także dane z `tools/osm-import`; testy ruchu dłuższe, pilnowane limitem czasu.

## Dane do budowy (22.12)
### Stan na main
- **P1** (#1884): `docs/prawo-drogowe.md`. **P2a** (#1970): odstęp Gippsa z T = 1,0 s (`systems/traffic-headway.ts`), nadrabianie rozkładu do 50 km/h. **P2b1** (#1982): pojawienie i powrót na rozkład z odstępem, omijanie z odstępem 1 m, odsyłacz do przepisu przy każdej stałej `traffic-*.ts`.
- **P2b2** (#2016, zamyka G-1857), `world/driver-profile.ts` i `systems/traffic-headway.ts`:
  - Profile kierowców losowane z `deriveRandom` przy pojawieniu: `CIVIL` T 1,0 s, `TROLLEY` T 1,5 s, `BOLD` T 0,6 s i do 1,15 × limitu. Udział agresywnych `BOLD_SHARE` = 0 do P2b3.
  - Dostawy jeżdżą najwyżej 20 km/h (`LIVING_LIMIT`, art. 20 ust. 2). Ulice `living_street` dla aut (G-1752) nie są jeszcze w main.
  - Objazd graczki tylko po jezdni i bez ruchu na drodze objazdu: z 1 m odstępu, a gdy się nie mieści, z 0,5 m (`PASS_LEAST`, reguła gry); inaczej auto czeka. Przy odstępie poniżej 1 m jedzie najwyżej 20 km/h (`creepBy`, reguła gry przez analogię do art. 20 ust. 2).
  - Auto pojawia się na rozkładzie tylko z całą drogą hamowania przed sobą. Spłoszony kierowca hamuje przed zawrotką z drogi hamowania, nie bliżej niż 12 m (`TURN_BRAKE`, reguła gry).
  - Pomiary przed i po są w opisie #2016, mutacje w `docs/mutacje/adr0133-p2b2.json`.
- **Pierwszeństwa nie ma:** `yieldAtCrossing` w `systems/traffic-system.ts` nadal puszcza bliższego, przy remisie niższe id.
- **Danych o pierwszeństwie nie ma:** `wayNodeTags` (`tools/osm-import/src/osm.ts:154-163`) wycina `give_way` i `stop`. Trasa zna tylko prędkość, bez klasy drogi (`RouteRow`, `content/lublin/traffic-pieces.ts:17`; `TrafficRoute`, `content/traffic-lane.ts:29`).
- `systems/traffic-signal.ts` to kierunkowskazy, nie światła. Światła dostają inną nazwę.
### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików (`packages/sim/src`, chyba że podano) |
|---|---|---|---|---|
| P2b3 | 10% agresywnych cywilów: `BOLD_SHARE` 0 → 0,1 | S | dwie poprawki niżej | `world/driver-profile.ts`, `systems/traffic-wreck*`, `systems/traffic-system.ts` |
| H5 (zrobione 23.12, #2044) | podział ruchu bez zmiany zachowania: `traffic-yield.ts`, `traffic-spawn.ts`, `traffic-drive.ts` | M | ADR-0136 etap 1 (`pushOut` do `traffic-push.ts`) | `systems/traffic-system.ts` (499 z 500 liczonych linii) |
| P3a | klasa drogi i znaki w tablicy tras, bez zmiany jazdy | M | nic | `tools/osm-import/src/osm.ts`, `content/lublin/traffic-pieces.ts`, `content/traffic-lane.ts`, wypiek `pnpm osm:props` |
| P3b | pierwszeństwo z pkt 4, ronda, suwak, wjazd tylko z miejscem za skrzyżowaniem | L | H5, P3a | `systems/traffic-yield.ts`, `systems/traffic-bodies.ts` |
| P3c | światła: zegar, lampy, czerwone dla ruchu | L | P3b | nowy `systems/traffic-lights.ts`, `packages/engine/src/renderer/mapcity/prop-street.ts:278`, `content/lublin/crossing-bands.ts` |
| P3d | quickhack na światła i przejazd Seki na czerwonym jako niebezpieczna jazda; jeden PR, który zamyka też ADR-0139 E4 | M | P3c | `packages/core/src/hacking/quickhacks.ts`, `world/reckless.ts`, `packages/ui/src/i18n` |
| P4 | korytarz życia, radiowóz przez skrzyżowanie, odstęp radiowozów z prędkości | M | P3b, ADR-0116 6i i 6o | `systems/traffic-siren.ts`, `world/police-pursuit.ts`, `world/police-driver.ts` |
| P5 | piesi na przejściach | M | H5, ADR-0136 etapy 10 i 11 (wspólny odczyt „pieszy na drodze”) | nowy `systems/traffic-walkers.ts` |
| P6 | zatrzymanie i postój, art. 49 | S | nic | `content/parked-street-rules.ts`, `world/police-row.ts` |
| P7 | trolejbus odjeżdżający z przystanku | S | P3b | nowy `systems/traffic-trolley.ts` |

Wspólny PR „pierwszeństwo” z pkt 4.4–4.6 podzielono na dane (P3a) i regułę (P3b), bo wypiek mapy zmienia inne pliki i ma osobną kontrolę kuratora. Światła idą zaraz po nich (decyzja 22.12).
### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Czas reakcji T: cywil, trolejbus, agresywny | 1,0 s, 1,5 s, 0,6 s | decyzja 19.12, pytania 2 i 3 |
| Prędkość agresywnego | do 1,15 limitu | decyzja 19.12, pytanie 2 |
| Prędkości pasów: primary, secondary, tertiary, residential | 13,5 / 12 / 10 / 8 m/s | kod: `content/traffic-net.ts:34` |
| Rangi dróg do pierwszeństwa | primary 4, secondary 3, tertiary 2, residential i unclassified 1, living_street 0 | propozycja, kolejność klas OSM jak w SUMO. Zapis w trasie: `ranks: [od, do, ranga][]` |
| Zakres reguły | 132 węzły z co najmniej 3 wlotami, w 70 najwyższa klasa po obu stronach jest równa (39 residential, 15 tertiary, 14 secondary, 2 primary) | policzone z `data/osm` |
| Równe klasy co najmniej secondary bez świateł | jadący prosto przed skręcającym, potem prawa ręka | przyjęte 22.12 w przeglądzie: prawa ręka na głównych ulicach korkowałaby miasto |
| Światła na mapie | 35 węzłów `traffic_signals`, przy łączeniu do 40 m to 28 skrzyżowań | policzone z `data/osm`; 40 m to propozycja, ronda Cybulskiego i Dmowskiego kurator sprawdza ręcznie |
| Cykl | 60 s: dla każdej z dwóch faz 26 s zielone, 3 s żółte, 1 s wszystkie czerwone | przyjęte 22.12, bez pomiaru |
| Faza skrzyżowania | (zegar ruchu w sekundach rzeczywistych + przesunięcie z id węzła) mod 60 | propozycja: czysta funkcja, bez losu i bez zapisu |
| Noc 23:00–5:00 | migające żółte, działa pkt 4 | przyjęte 22.12, bez pomiaru |
| Syrena | zielone dla radiowozu 4 s przed dojazdem | przyjęte 22.12, bez pomiaru |
| Quickhack | wszystkie czerwone przez 6 s, 8 RAM | przyjęte 22.12, bez pomiaru; dla porównania lokalizator radiowozu kosztuje 4 RAM |
| Zwolnienie przed przejściem | do 30 km/h od 25 m, tylko gdy ktoś jest na zebrze albo do 1,5 m od wejścia i idzie w jej stronę | przyjęte 22.12; 1,5 m z kodu (`CROSSING_EXIT.depth`) |
| Zatrzymanie przed zebrą | 2 m przed nią | propozycja bez pomiaru: tyle co `FOLLOW_GAP` |
| Ciągły strumień pieszych | po 12 s auto rusza w pierwszą lukę 3 s | przyjęte 22.12, bez pomiaru |
| Klakson na graczkę | pierwszy po 1 s, kolejne co 6 s | decyzja 19.12, pytanie 7; w kodzie nadal 3,5 s, zmienia P5 |
| Odstęp radiowozów | z prędkości, T 0,8 s, dolna granica 5 m | decyzja 19.12, pytania 3 i 8 |
| Zaparkowane po P6 | ubytek najwyżej 10% | ADR, plan z 19.12 |
### Test przyjęcia
Ziarna 3, 5 i 9, mediana, jeśli nie napisano inaczej.
- **P2b3:** `traffic-wreck` w ziarnie 2 bez postoju 12 s (cel: do 5 s) i `traffic-junction-drive` w ziarnie 8 bez zderzenia na Cichej przy (−89; 324). Oba dziś padają przy `BOLD_SHARE` 0,1. Udział agresywnych na 1000 losowań: 8–12%.
- **H5:** wszystkie `traffic-*` bez zmian, `pnpm bench:ab origin/main` w szumie.
- **P3a:** każda trasa ma rangi na całej długości, dwa wypieki dają te same bajty.
- **P3b, bez mapy:** równorzędne z prawej, lewoskręt z przeciwka, droga z pierwszeństwem, wlot na rondo, cztery wloty naraz, suwak. W każdym jedzie właściwy pojazd, a nikt nie czeka na wzajemne ustąpienie ponad 15 s. Dziś pada, bo jedzie bliższy.
- **P3b, na mapie:** zero zderzeń brył w ziarnach 1–8 na pięciu punktach G-1597. Najpierw pomiar bez zmiany: G-1695 podaje jedno zderzenie na minutę szczytu w ziarnach 2, 3, 5, 8, 19, 20 i 21. Suma postojów nie większa niż po G-1597. `bench:ab`, mediana 10 par: najwyżej +3%.
- **P3c:** 5 minut na 5 skrzyżowaniach: nikt poza syreną nie wjeżdża na czerwonym; średni czas przejazdu pięciu punktów G-1597 dłuższy najwyżej o 15%. O 23:30 działa pkt 4.
- **P3d:** przejazd Seki na czerwonym z prędkością 4 m/s i większą daje ten sam wynik co jazda pod prąd, na żółtym nie.
- **P4:** dwa radiowozy z syreną na skrzyżowaniu: oba ruszają w 5 s (G-1692, dziś czekają na siebie). Czas dojazdu do +10% względem stanu po ADR-0116 6i. `police-chase` z progiem 5 m bez zmiany.
- **P5:** pieszy wchodzący na zebrę zatrzymuje auto 2 m przed nią, stojący 3 m od niej nie zatrzymuje; graczka na zebrze nie jest objeżdżana; przy strumieniu pieszych auto rusza po 12–20 s.
- **P6:** `parked-street-rules` z przypadkami za przejściem i 10 m od krawędzi skrzyżowania, liczba zaparkowanych przed i po w opisie PR.
- **P7:** trolejbus po postoju (`TROLLEY_DWELL`, 12 s) rusza przed autem z tyłu; G-1640 nie wraca.
### Przypadki brzegowe
- **Pojawienie i wczytanie:** ruch nie jest w zapisie. Faza świateł wynika z zegara, więc po wczytaniu jest ta sama. Wyjątek: zapis tuż po zwolnionym czasie, gdy zegar ruchu nadrabia do 4 s (`BEHIND_MAX`); wtedy faza przeskakuje o tyle. Auto pojawione na skrzyżowaniu kończy przejazd (pkt 4.3).
- **Zwolniony czas:** światła idą zegarem ruchu, więc zwalniają razem z autami.
- **Auto Seki na skrzyżowaniu:** dla innych jest przeszkodą, jak dziś. Pierwszeństwa jej nikt nie wymusza ani nie karze poza czerwonym (P3d).
- **Wrak albo ciało na skrzyżowaniu:** zielone nie zmusza do wjazdu, bo wjazd wymaga miejsca za skrzyżowaniem.
- **Skrzyżowanie na granicy wczytanych kafli:** wlot bez wczytanej trasy nie liczy się do pierwszeństwa.
- **Słaby telefon:** lampy świateł korzystają z istniejącego `trafficSignal`; koszt wywołań mierzy P3c w `npr-perf`.
### Zapis i złoty hash
Schemat bez zmian. P4 podniesie go tylko, jeśli doda pole do jednostki policji, a tego plan nie przewiduje. `determinism` nie ma ruchu, więc się nie zmieni. `determinism-cars` ma wyłączony ruch i jeden radiowóz, więc też nie powinien. Zgody z 22.12 nie obejmują tego ADR-u: gdyby któryś hash się ruszył, pytanie wraca do użytkownika.
### Czego nie wiadomo
- Ile zderzeń jest dziś na main we wszystkich ziarnach 1–8. Rozstrzyga pomiar przed P3b, razem z paczką G-1694, G-1695, G-1777, G-1836 i G-1746.
- Czy klasa drogi z OSM zgadza się ze znakami w Lublinie. Rozstrzyga kurator topografii po P3a.
- Czy 60 s cyklu nie wydłuża przejazdu ponad 15%. Rozstrzyga pomiar P3c, potem krótszy cykl albo mniej skrzyżowań ze światłami.

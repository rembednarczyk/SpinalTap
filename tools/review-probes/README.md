# tools/review-probes: sondy przeglądu jako polecenia

Decyzja użytkownika z 12.12 (`docs/decyzje.md`, „Przeglądy i dokumentacja tańsze w tokenach”, punkt 1). Weryfikator i kurator każdego kroku ADR-0115 pisali od zera te same dwie sondy: równość z main (v1632) i krawędź pierścienia kafli (k1632). Te dwa polecenia je zastępują, a `tiles:measure` zastępuje pomiar „przed i po”, który autor każdego kroku pisał od nowa. Własne sondy piszesz tylko na to, czego polecenia nie obejmują.

## `pnpm reach:equal <ref>`

```
pnpm reach:equal <ref> [--points START,QUAY,2300:100] [--steps 900] [--cell 7.3] [--work <dir>] [--out <plik.json>] [--bez-pamieci]
```

Sprawdza, czy gra per chunk jest równa refowi co do bitu. Ta sama sonda (`src/reach-probe.ts`) czyta bieżące drzewo (`HEAD` z niezacommitowanymi zmianami) i ref. Ref trafia do odłączonego worktree w `--work`, z `pnpm install --frozen-lockfile --prefer-offline`, i jest usuwany po pomiarze. Każde drzewo czyta własny Vitest, z własnymi kaflami i modułami.

Co porównuje:
- **chunki w punktach:** chunk punktu i chunki, które się z nim stykają. Dla każdego meble (`WORLD_STREET_PROPS`), bariery (`WORLD_BARRIERS`), latarnie (`STREET_PROPS_ON_WALLS`), `gamePropsOf` i `parkedCarsOf`;
- **komórki:** siatka co `--cell` m nad chunkiem punktu i zapytania `furnitureNear`, `bodyNear`, `furnitureClearance`, `bodyClearance`, `facadeDoorsAt`, `inFootprint`, `barrierBlocked` oraz `benchSeatNear`;
- **kolejność:** przebieg naprzód i wstecz, każdy w świeżym grafie modułów (`vi.resetModules`; sonda sprawdza, że graf jest nowy). Do tego chunk punktu i jedna jego komórka, każde czytane jako pierwsze we własnym grafie;
- **świat:** gracz w punkcie, ziarno 7, tłum i ruch `high`. Encje po `setup` i po `--steps` krokach (dwa wezwania policji), do tego `stateHash`.

Punkty domyślne: START (319,6; −64,9), QUAY (2650; 100), KRAKOWSKIE (−100; 70), STARE_MIASTO (600; −100), PODZAMCZE (950; 650) i NABRZEZE (2450; 180). QUAY to południe nabrzeża z testu listy zabytków (k1635). Punkt (2800; 400) z fixture rejestru leży poza mapą i ma jedną encję, więc niczego by nie sprawdzał. Własny punkt podajesz jako `x:z`.

Wynik to jedna linia `reach:equal: równe (…)` z kodem 0 albo `reach:equal: RÓŻNE, N różnic` z kodem 1. Różnice są pogrupowane według porównania (`HEAD wobec ref`, `<drzewo>: kolejność wstecz`, `<drzewo>: chunk sam w świeżym grafie`). Każda linia podaje chunk albo punkt, czytelnika i pierwszy różny element z obu stron. Błąd sondy daje kod 2 i koniec logu Vitesta. Przykład z mutacji (kolumna ogłoszeniowa w `krakowskie-2-0` przesunięta o 0,3 m):

```
reach:equal: RÓŻNE, 8 różnic (HEAD db9b53d2+zmiany wobec origin/main 6b4e0174; 6 punktów, 18 chunków × 5 czytelników, 4794 komórek × 8 zapytań, świat po setup i 900 krokach, kolejność wstecz i chunk sam; 45 s)
HEAD db9b53d2+zmiany wobec origin/main 6b4e0174:
- krakowskie-2-0, meble: #0: origin/main 6b4e0174 {"prop":"advertising-column","x":306.2,…} | HEAD db9b53d2+zmiany {"prop":"advertising-column","x":306.5,…}
- komórki krakowskie-2-0, furnitureClearance: 307.0,-158.4: origin/main 6b4e0174 0.19193844082972214 | HEAD db9b53d2+zmiany 0
- świat START, po setup: id 262580167: … "x":306.2 … | … "x":306.5 …
```

Wynik każdego drzewa (`HEAD` z niezacommitowanymi zmianami) trafia do wspólnej pamięci wyników (`tools/seki-cache`, ADR-0122 P22). Kluczem jest drzewo kodu (nie commit), źródła sondy i opcje. Kolejna runda wobec tego samego kodu czyta go zamiast liczyć (`baza: z pamięci <klucz>`, także w `lublin:pomiary`); `--bez-pamieci` liczy od nowa. Wpis ma ok. 15 MB, pamięć trzyma do `$SEKI_CACHE_MB` (500 MB). Czas na wolnej maszynie: ok. 20 s na drzewo, ok. 45 s razem z worktree refu.

Wzorzec: test charakteryzacyjny, czyli złoty wzorzec (golden master; M. Feathers, „Working Effectively with Legacy Code”), w wersji różnicowej (differential testing; W. McKeeman, 1998). Wzorcem nie jest plik w repozytorium, tylko przebieg tej samej sondy na refie. Dzięki temu po zmianie danych nie ma czego przepisywać, ale sonda niczego nie mówi bez refu.

## `pnpm ring:edge [<ref>]`

```
pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <plik>]
```

Sprawdza, czy odczyty renderera wokół rysowanych chunków trafiają tylko w kafle trzymane w danym miejscu (`src/ring-check.ts`):
- **trzymane kafle:** kafle z chunkiem w `MAP_TILE_DRAW_RADIUS` od punktu i kafle z ich wierszy `CONTENT_REACH` (`withContentReach`, jak w `openMapTiles` i w rejestrze);
- **rysowane chunki:** chunki w promieniu zdjęcia dalekiego pierścienia (`SCENERY_FAR_UNLOAD_RADIUS`). To najgorszy przypadek, bo chunk zostaje do tego promienia;
- **odczyty:** czytelnik o zasięgu R czyta chunki, których granice leżą najwyżej R od granic rysowanego chunka wzdłuż każdej osi, tak jak `MAP_REACH.near` (test pilnuje, że to te same chunki).

Czytelnicy i ich zasięgi od chunka, od najdalszego:
- miejsca pamięci: `BUILDING_OVERHANG + MEMORIAL_CLEAR + SPAN_MAX`, 94 m;
- zabytki: `LANDMARK_CONTEXT`, 70 m;
- kaniony: `SPAN_MAX + AT_SLACK`, 35 m;
- słupy: `STREET_REACH + 2·AT_SLACK`, 27 m;
- schody: `RUN_REACH + 2·AT_SLACK`, 10 m;
- widoki (`keyedAt`): `2·AT_SLACK`, 2 m.

Miejsce, o które pyta czytelnik, leży najwyżej `AT_SLACK` od granic swojego chunka (test w `map-reach-readers.test.ts`). Stąd drugi `AT_SLACK`. Zasięgi narzędzie bierze z `RENDER_READERS` w `packages/engine/src/renderer/mapcity/render-readers.ts`, jedynego źródła, z którego korzysta też test silnika (U2 z k1639 i v1639). Z tekstu źródła niczego nie czyta. Wcześniej liczyło je po swojemu i miejsca pamięci wychodziły mu 54 m, a testowi silnika 94 m. Siatka obejmuje mapę z promieniem rysowania wokół niej. Punkty, które trzymają te same kafle i rysują te same chunki, liczone są raz jako grupa.

Wynik pokazuje czytelników, liczbę braków w każdym punkcie i na siatce (oczekiwane 0) oraz każdy brak: czytelnika, chunk rysowany, chunk czytany, jego kafel, pierwszy punkt i liczbę punktów. Do tego zapas, czyli najmniejszy zasięg (co 10 m), przy którym coś czyta kafel spoza pierścienia. `--reach` dodaje czytelników o podanych zasięgach; tylko raportują. Z refem narzędzie powtarza sprawdzenie z wierszami `CONTENT_REACH` refu (`git show`; chunki i zasięgi z drzewa) i wypisuje, gdzie pierścień się zmienia: kafle odchodzące i przychodzące, liczbę punktów i przykład. Kod 1, gdy brakuje czegoś czytelnikowi drzewa. Na main 6b4e0174 wynik to 0 braków, zapas 200 m, ok. 5 s:

```
ring:edge: czytelnicy zabytki 70 m, pamięć 54 m, kaniony 35 m, słupy 27 m, schody 10 m, widoki 2 m; 255732 punktów siatki w 456 grupach (to samo trzymane i rysowane)
HEAD: 0 braków (START 0, QUAY 0, KRAKOWSKIE 0, STARE_MIASTO 0, PODZAMCZE 0, NABRZEZE 0; siatka 10 m: 0); zapas: pierwszy brak przy 200 m
pierścień wobec 3d964c91: 53308 punktów siatki z innym zestawem kafli
  - odchodzą [1_-1 1_0 2_-1] przychodzą []: punktów 10682, np. (840; 2140)
```

Wzorzec: Spatial Partition (Nystrom, „Game Programming Patterns”), czyli punkty zgrupowane według tego, co trzymają i rysują. Sonda k1632 (Python) liczyła każdy punkt osobno. Narzędzie liczy każdą grupę raz i bierze stałe i `withContentReach` z kodu gry, a nie z przepisanych liczb.

## `pnpm tiles:measure`

```
pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <plik.json>]
```

Mierzy, co start w danym punkcie trzyma z kafli mapy i ile to kosztuje (`src/tiles-probe.ts`). Zastępuje sondy B3c6d3 (`p-boot`, `p-session`, `p-trace`, `p-stream`). Sonda działa w Vitest bieżącego drzewa (`HEAD` ze zmianami), a z `--ref` także w odłączonym worktree refu w `--work`, usuwanym po pomiarze, jak w `reach:equal`. W każdym punkcie:
- **rozruch:** `openMapTiles(port, at)` z dysku przez port, który liczy pobrania. Wynik to kafle treści i ruchu, ich bajty z indeksu i czas otwarcia. Drzewo bez `MapTileStream` (sprzed B3c6d3) startowało nad całym miastem, więc tam sonda woła `openMapTiles(port)` i nagłówek to mówi;
- **sesja:** moduły w świeżym grafie nad tymi tablicami, `new GameSession` ze strumieniem kafli, potem nowa gra (START) albo wczytanie zapisu zrobionego w tym punkcie w grze nad całym miastem. Czas liczy się do ekranu gry, czyli z kaflami, które wczytanie dociąga za ekranem ładowania;
- **kroki:** `--steps` kroków z klatkami. Liczą się odczyty chunków spoza pamięci (duchy) przez setup i kroki, kafle pobrane po rozruchu i kafle w pamięci po krokach. Kroki, w których gra stała, czekając na kafle, to uwaga.

Punkty domyślne są jak w `reach:equal`. QUAY to tam (2650; 100), a pomiar B3c6d3 brał wschód nabrzeża (2800; 400) z fixture rejestru, który podajesz jako `2800:400`. Wynik to tabela z wierszem na punkt: wartość drzewa albo `ref→HEAD`, gdy się różnią. Gwiazdka przy punkcie oznacza wczytanie zapisu. Pod tabelą są uwagi: sesja, która padła, odczyty duchów z przykładami, kroki stojące i kafle dociągnięte po rozruchu. Pełne dane (id kafli, pierwsze 20 odczytów duchów, czasy) idą do `--out` (domyślnie `<work>/tiles-measure.json`). Kod 1, gdy drzewo czyta ducha albo jego sesja pada, a 2 przy błędzie sondy.

Odtworzenie tabeli B3c6d3 (`--ref 215316bb`, czyli main przed #1643, punkty `START,QUAY,2800:400,NABRZEZE,2300:240`). Pomiar trwał 187 s razem z instalacją worktree refu, przy load average 19–37:

```
tiles:measure: 215316bb → HEAD d51094e3+zmiany; 5 punktów, 60 kroków; 16 kafli, warstwa map 1607 kB zawsze cała; całe miasto przy rozruchu (bez MapTileStream): 215316bb; 187 s
punkt      treść  ruch   treść kB   ruch kB  otwarcie ms  sesja ms   kroki ms   duchy  dociągnięte  po krokach
START      16→12  16     3023→2574  421      170→104      4839→3805  1455→1519  0      0            16/16→12/16
QUAY*      16→9   16→14  3023→1875  421→398  147→139      3083→3332  432→607    0      0→7          16/16
2800:400*  16→4   16→13  3023→450   421→386  135→91       3936→1517  270→401    0      0→8          16/16→12/15
NABRZEZE*  16→9   16→14  3023→1875  421→398  104→105      3876→4912  667→938    0      0→7          16/16
2300:240*  16→12  16→15  3023→2435  421→408  125→84       4478→3177  856→561    0      0→4          16/16
(* wczytanie zapisu z gry nad całym miastem; po krokach: kafle treści/ruchu w pamięci; dociągnięte: kafle treści pobrane po rozruchu)
- HEAD d51094e3+zmiany QUAY: dociągnięte po rozruchu [2_-1 1_0 1_-1 0_0 0_-1 -1_0 -1_-1]
- HEAD d51094e3+zmiany 2800:400: dociągnięte po rozruchu [2_0 2_-1 1_0 1_-1 0_0 0_-1 -1_0 -1_-1]
- HEAD d51094e3+zmiany NABRZEZE: dociągnięte po rozruchu [2_-1 1_0 1_-1 0_0 0_-1 -1_0 -1_-1]
- HEAD d51094e3+zmiany 2300:240: dociągnięte po rozruchu [0_0 0_-1 -1_0 -1_-1]
```

Kafle i bajty zgadzają się z tabelą B3c6d3 co do kafla i bajta. Kafle dociągnięte przy wczytaniu to kafle śpiących z zapisu (`savedChunks`, opisane w ADR-0115 przy B3c6d3). Przy load average ok. 3 ten sam pomiar trwał 119 s, a sesja przy START zajęła 2907→1391 ms.

Liczby kafli i bajtów są dokładne. Czasy pochodzą z jednego przebiegu na dzielonej maszynie, więc to raport, a nie bramka. Do porównania czasu służy `pnpm bench:ab`. Mutacja, w której strumień zawsze jest gotowy i `bring` nic nie przynosi, daje przy `2800:400` uwagę „sesja padła: chunk krakowskie-2-0: its tile is not loaded, passages read (map tile 1_-1)”, jeden odczyt ducha i kod 1.

Wzorzec: pomiar różnicowy jak w `reach:equal` (ta sama sonda na refie i na drzewie). Różnica: wynikiem są liczby do raportu, a nie równość. Bramką jest tylko zero odczytów duchów.

## `pnpm lublin:pomiary --ref <ref>` (ADR-0122 P1)

```
pnpm lublin:pomiary --ref <ref> [--out <katalog>] [--work <katalog>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30]
```

Wszystkie pomiary kroku Lublina jedną komendą (`src/lublin-pomiary.ts`), po kolei, każdy do własnego pliku w `--out` (domyślnie `<tmp>/lublin-pomiary`; worktree refów w `--work`, domyślnie `<out>/work`, usuwane po pomiarze):
- `reach:equal <ref>` (`reach-equal.json`, `reach-equal.log`), `ring:edge <ref>` (`ring-edge.txt`), `tiles:measure --ref <ref>` (`tiles-measure.json`);
- sterta w node (`src/heap-probe.ts`, `heap.json`, `heap/`): gra nad kaflami startu, `--steps` kroków na starcie (319,6; −64,9) i na wschodzie nabrzeża (2800; 400), bez `release` i z nim, sterta po trzech pełnych `gc`. Każdy przebieg to osobny proces Vitest w swoim drzewie, `--runs` przebiegów na drzewo i wariant, drzewa na przemian; w tabeli mediana. Zastępuje sondę `zz-mem-probe.test.ts` pisaną w każdym kroku B3c8. Konfiguracja Vitesta jest własna (tylko `tiles-install`), więc MB nie są porównywalne z liczbami sondy pod konfiguracją repo, tylko HEAD z refem;
- skan: test skanu na HEAD (`scan-test.log`, kod testu nie jest wynikiem), potem `scan:diff <ref> report` (`scan-diff.txt`).

Wynik: `pomiary.json` (wyniki miar, flagi, błędy) i `pomiary.txt`, tabela HEAD wobec refu (`src/pomiary-report.ts`): reach równe albo liczba różnic z pierwszą, braki pierścienia refu i HEAD i czy pierścień się zmienia, kafle i duchy każdego punktu `tiles:measure` z werdyktem równe/różne, sterta bez i z `release` (mediana, przebiegi, różnica w MB, kafle po drodze), sumy skanu z nowymi i ubyłymi kluczami. Czasy idą pod tabelą z ostrzeżeniem o szumie i z load average na początku i końcu. Kod 1 przy fladze (różnice gry, braki, duchy, sesja, która padła, nowe klucze), 2 gdy miara nie ruszyła (wiersz `BŁĄD`, reszta miar idzie dalej). Kiedy wołać: `docs/agenci-kroki/lublin-pomiary.md`.

Przebieg 12.12 (HEAD to main z samym narzędziem, load 32 → 10, 482 s; wiersze kafli i duchów pozostałych punktów skrócone):

```
lublin:pomiary: HEAD f2b29f5a wobec origin/main 086821eb; load 31,92 → 9,98; 482 s
miara                  origin/main 086821eb                                                   HEAD   wynik
reach:equal                                                                                          równe co do bitu
ring:edge braki        0                                                                      0      0 braków; pierścień ten sam
kafle START            treść 12 (2574 kB), ruch 16 (421 kB), dociągnięte 0, po krokach 12/16  =      równe
duchy START            0                                                                      0      równe
kafle QUAY             treść 9 (1875 kB), ruch 14 (398 kB), dociągnięte 7, po krokach 16/16   =      równe
sterta bez release MB  235,9 (235,9/235,9)                                                    235,1 (235,1/235,2)  −0,8 MB, kafle po drodze 16→16
sterta z release MB    219,4 (219,4/219,3)                                                    218,7 (218,7/218,7)  −0,7 MB, kafle po drodze 4→4
skan (suma kluczy)     4809                                                                   4809   0 nowych, 0 ubyłych
czasy (jeden przebieg na dzielonej maszynie przy load 31,92–9,98: szum, nie wynik; do porównania czasu pnpm bench:ab):
  sesja/kroki START ms         2057/765              2044/702
  …
flagi: brak
```

Różnica sterty 0,7–0,8 MB między drzewami z tą samą grą to tło (ścieżki modułów drzewa), przebiegi jednego drzewa różnią się o 0,1 MB. Test (`test/lublin-pomiary.test.ts`) sprawdza odczyty i tabelę; mutacje (mediana bez średniej, zamiana nowych i ubyłych kluczy skanu, duchy refu zamiast HEAD, braki refu zamiast HEAD, kafle bez liczby, strony sterty zamienione) dają czerwień.

## Testy
`test/review-probes.test.ts`, ok. 0,2 s, i `test/tiles-measure.test.ts`, ok. 0,02 s:
- na fixture: mebel przesunięty w jednym chunku daje różnicę z chunkiem, czytelnikiem i elementem;
- czytelnik zależny od kolejności daje różnicę „kolejność wstecz”, a komórka pytana sama inaczej daje różnicę „chunk sam”;
- wiersz bez kafla stykającego się daje brak, a granica zasięgu działa w obie strony (30 m czyta, 29,9 m nie);
- na mapie: 0 braków, a wiersz `-1_-1` bez `0_-1` daje brak `krakowskie-0-0 → krakowskie-1-0`.
- `lublin:pomiary` (`test/lublin-pomiary.test.ts`): mediana, odczyt wyjścia `ring:edge` i `scan:diff`, pary punktów `tiles:measure`, przebiegi sterty z `release` i bez, flagi, tabela z werdyktami i czasami pod ostrzeżeniem, miara z błędem w swoim wierszu.
- `tiles:measure`: bajty warstw z indeksu, odczyt ducha zapisany tylko dla kafla spoza pamięci (i żaden po jego wejściu), tabela bez refu i z refem, uwagi o sesji, która padła, duchach, krokach stojących i kaflach dociągniętych.

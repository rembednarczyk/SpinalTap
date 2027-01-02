# Narzędzia agentów: ściąga

Plik generowany przez `pnpm narzedzia --zapisz` (ADR-0122 P11), nie edytuj ręcznie: test `tools/code-health/test/narzedzia.test.ts`
sprawdza, że jest aktualny i że każde narzędzie odpowiada na `--help`.

Zanim otworzysz źródło narzędzia: `pnpm narzedzia` (lista z opisem w jednej linii), `pnpm narzedzia <nazwa>` albo
`pnpm <nazwa> --help` (składnia, wejście, wyjście, kody wyjścia). Wpis rejestru: `python3 -I tools/rejestry/rej.py show G-NNN`;
sekcja ADR-u: `pnpm adr <numer> <etap|nagłówek>`. Nowy skrypt w `package.json` dostaje `--help` w tym formacie
(pierwsza linia: co robi; `Użycie:` albo `Składnia:`, `Wejście:`, `Wyjście:`, `Kody:`; 5–15 niepustych linii) albo powód w `tools/narzedzia/src/lista.ts`.

Bez pomocy (skrypty gry, bake i import mapy): `dev`, `build`, `preview`, `typecheck`, `lint`, `depcheck`, `test`, `test:coverage`, `test:e2e`, `ci`, `artifact`, `osm:fetch`, `osm:build`, `osm:preview`, `osm:props`, `osm:hydrants`, `osm:entrances`, `osm:trees`, `gugik:fetch`, `gugik:extract`, `gugik:roads`, `gugik:drzewa`, `gugik:waterways`, `gugik:stops`, `gugik:report`, `gugik:nmpt`, `rooms:write`, `map:bake:terrain`, `map:bake`, `scan:update`.

## Lista

- `pnpm e2e`: Uruchamia wybrane specy e2e (Playwright) z własnym portem podglądu i zamkiem jednego biegu na maszynę.
- `pnpm tables:check`: Porównuje tablice mapy wygenerowane w pamięci z zapisanymi w repo, bajt w bajt (ADR-0083).
- `pnpm changelog`: Zwija wpisy changelog.d/ do CHANGELOG.md („Nieopublikowane”, według daty) i usuwa zwinięte pliki.
- `pnpm changelog:nowy`: Tworzy wpis dziennika zmian changelog.d/<data>-<slug>.md ze sprawdzoną linią (ADR-0122 P16).
- `pnpm scan:diff`: Klucze skanu glitchy, które doszły i odeszły od strony A do B, rodzaj po rodzaju.
- `pnpm scan:tiles`: Skan glitchy wybranych kafli (ADR-0114 E4): wczytuje kafle celu, ich zasięg treści
- `pnpm scan:walk-coverage`: Pokrycie sześciu starszych kontroli kroków przez walk-blocked (walk-coverage.ts).
- `pnpm wypiek:ktx2`: Wypiek tekstur postaci do KTX2 (UASTC) obok plików gry: siatki, morphy, materiały i rozszerzenia VRM bez zmian (ADR-0076).
- `pnpm podglad:postac`: Podgląd pliku postaci w rendererze gry bez miasta: stałe arkusze i raport liczbowy (ADR-0132 E2b).
- `pnpm ocena:slepa`: Zestaw do ślepej oceny arkuszy (pary w obu kolejnościach, strony kontrolne, klucz osobno) i jego wynik (ADR-0132 E2b).
- `pnpm podglad`: Podgląd na żywo: gra zostaje otwarta, a zmiana w shaderze wchodzi do niej w kilka sekund, bez budowania i nowego startu.
- `pnpm sluch`: Co słychać w nagraniach gry: opis z modelu CLAP i etykiety z modelu AST, lokalnie, bez wysyłania plików.
- `pnpm dzwieki`: Dźwięki policzone z budowy rzeczy (ADR-0146, etap 1): próba obok dzisiejszych nagrań, pomiary i ślepe pary.
- `pnpm zdjecia`: Zdjęcia gry z listy: z kamer wizji, z własnych kamer, przed i po zmianie, na maszynach GitHuba albo na tej (ADR-0143, decyzja 26.12).
- `pnpm flora`: Generator flory (ADR-0143, P3g): z przepisów na drzewa, krzewy, żywopłoty i opadłe liście robi kształty, które gra rysuje swoją korą i swoimi liśćmi.
- `pnpm shots:compare`: Zrzuty przed i po zmianie obok siebie, z liczbami (ADR-0054): build i e2e/glitch-shots.spec.ts dla dwóch refów.
- `pnpm shots:palette`: Podział 60-30-10 zrzutów: baza, światło motywowane, akcenty (docs/zasady-lokacji.md §13).
- `pnpm bench:ab`: Pomiar A/B czasu dwóch refów w parach (ADR-0046): test Vitest albo dowolne polecenie.
- `pnpm bench:memo`: Mikrobenchmarki gorących pamięci treści, HEAD wobec refu (ADR-0122 P7), przypadki w memo-cases.ts.
- `pnpm test:rerun`: Testy jednostkowe na obciążonej maszynie: pliki padłe tylko na limitach czasu biegną jeszcze raz same.
- `pnpm test:related`: Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
- `pnpm test-time:refresh`: Odświeża zapisane czasy plików testów do podziału shardów CI (ADR-0109) z artefaktów przebiegów main.
- `pnpm orto:diff`: Dwie wersje mapy do przeglądu kuratora topografii, offline i bez builda: nawierzchnia, teren, pokłady.
- `pnpm orto:widths`: Szerokości jezdni zmierzone na ortofotomapie, zapisane jako tablica ortho-widths.generated.ts (ADR-0080).
- `pnpm pr:prep`: Gałąź sprawdzona przed scaleniem PR-a samym gitem: sha, czysty merge z main, konflikty, wspólne pliki.
- `pnpm merge:main`: Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem.
- `pnpm topo:review`: Pakiet do przeglądu kuratora topografii: porównanie gałęzi z bazą jednym poleceniem, nic nie zmienia w repo.
- `pnpm apk:fetch`: Pobiera APK z artefaktu CI do katalogu sesji i sprząta stare paczki.
- `pnpm hashes:check`: Oczekiwane wartości złotych testów przeliczone po scaleniu main (CUT_BEFORE, map-ground-golden, determinism, determinism-cars).
- `pnpm grid:verify`: Lista kontrolna nowej siatki chunków mapy od początku do końca (umiejętność nowa-siatka).
- `pnpm map:refresh`: Miasto odświeżone z danych jednym deterministycznym poleceniem: pobranie, wyciągi, tablice, skan, hashe.
- `pnpm map:przelicz`: Przelicza mapę po zmianie importera albo danych mapy: osm:build, map:bake:terrain, osm:props, map:bake, bake-fixpoint, test-tablic po kolei, każdy przez seki-heavy (ADR-0122 P18).
- `pnpm bundle:size`: Paczka JS gry według obszarów źródeł, zminifikowana i gzip (ADR-0114 E0).
- `pnpm reach:equal`: Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
- `pnpm ring:edge`: Odczyty danych mapy przez renderer wokół rysowanych chunków trafiają tylko w kafle pierścienia CONTENT_REACH.
- `pnpm tiles:measure`: Co start w każdym punkcie trzyma z kafli mapy Lublina i ile to kosztuje (ADR-0115), drzewo albo ref→HEAD.
- `pnpm lublin:pomiary`: Pomiary kroku Lublina HEAD wobec refu jednym poleceniem (ADR-0122 P1): reach, ring, tiles, sterta, skan.
- `pnpm mapa:index`: Indeks _index.md każdego klastra Mapy systemu (ADR-0121 (d)): linia na kartę i pliki, które karty cytują.
- `pnpm rej:index`: Rejestry glitchy, topografii i backlogu: indeks, odczyt wpisu, zapisy jednym poleceniem.
- `pnpm gates`: Bramki autora jednym poleceniem: typecheck, lint i testy samej zmiany; resztę Definition of Done liczy CI na PR-ze.
- `pnpm kontekst`: Sonda kontekstu agenta (ADR-0121 (e)): zwięzły raport z transkryptu agenta tej sesji.
- `pnpm handoff`: Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
- `pnpm merge-pr`: Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
- `pnpm ci:wait`: pnpm ci:wait: czeka, aż wszystkie check-runy head PR-a albo commita się zakończą (ADR-0122 P9).
- `pnpm status`: pnpm status: otwarte PR-y z CI, odświeżenie mapy, worktree repo i najnowsze raporty agentów w jednym bloku (ADR-0122 P10).
- `pnpm registry-commit`: Commit i push gałęzi rejestru po poleceniach rej.py (ADR-0122 P23), dla orkiestratora.
- `pnpm after-merge`: Po weryfikacji: scalenie PR-a, archiwum glitchy, mapy, noc, dziennik, odświeżenie main, tablica, main-check (P24).
- `pnpm main-check`: Testy powiązane na main zaraz po scaleniu PR-a, w osobnym worktree (polecenie użytkownika 20.12).
- `pnpm round`: pnpm round: przegląd na początek rundy orkiestratora, tylko odczyt (PR-y, CI na main, padnięte joby i testy).
- `pnpm night`: pnpm night: tryb nocny orkiestratora (19.12): blok zasad nocy w pliku stanu i dziennik nocy do podsumowania.
- `pnpm board`: pnpm board: tablica kanban orkiestratora liczona z rejestru (Artifact, ArtifactData batch), reguła 19.12.
- `pnpm state`: pnpm state: podmienia w pliku stanu orkiestratora linie „- PR-y (…)” i „- Agenci (…)”, dopisuje do dziennika stanu
- `pnpm car:probe`: Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
- `pnpm seki-cache`: pnpm seki-cache: pokazuje pamięć wyników ciężkich narzędzi (car:probe, reach:equal i lublin:pomiary, hashes:check) i ją czyści.
- `pnpm mutate`: Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
- `pnpm dowod`: Dowód testu: testy na kopii commita ze zmianą, potem z plikami --files z bazy, werdykt (ADR-0122 P4).
- `pnpm wt:start`: Start pracy agenta w worktree, które utworzył harness (ADR-0122 P13): git fetch, gałąź robocza od bazy, install.
- `pnpm czekaj`: Czeka w jednym wywołaniu na koniec procesu, wzorzec w pliku albo plik w spoczynku i wypisuje ogon pliku z jedną linią wyniku.
- `pnpm sonda`: pnpm sonda: uruchamia sondę symulacji spoza repo (plik .ts ze scratchpadu) z konfiguracją testów sim i zapisuje jej wynik jako JSON.
- `pnpm adr`: Sama sekcja ADR-u albo spis jego nagłówków, z numerami linii źródła (zamiast czytania całego pliku).
- `pnpm kod`: Spis deklaracji pliku TS z zakresami linii albo jedna deklaracja po nazwie (zamiast cat i szerokiego sed).
- `pnpm narzedzia`: Narzędzia agentów z package.json: lista z opisem, pełna pomoc jednego, ściąga w docs.
- `python3 -I tools/brief/brief.py`: Składa brief agenta ze stałych sekcji (zasady, bramki, oddanie, „nie kończ”, budżet startu roli) i pól zadania z JSON-a (ADR-0122 P19).

## pnpm e2e

```text
Uruchamia wybrane specy e2e (Playwright) z własnym portem podglądu i zamkiem jednego biegu na maszynę.

Składnia: pnpm e2e e2e/<spec>.spec.ts [...] [argumenty Playwrighta] | --all [...]
          pnpm e2e --bg --out <katalog> e2e/<spec>.spec.ts [...]

Wejście: pliki speców (bez nich błąd; pełny zestaw to --all, zwykle robota CI); E2E_PORT wymusza port.
  --out <katalog>  pełny log do <katalog>/e2e.log, po biegu podsumowanie <katalog>/e2e.txt i e2e.json
                   (spec, wynik, czas, ponowienia; commit, port, load na starcie i końcu)
  --bg             (z --out) bieg w tle w miejscu zamka tools/heavy.sh, powrót od razu;
                   na wynik czeka jedno `pnpm czekaj <katalog>/e2e.json` (ogon to tabela z e2e.txt)

Wyjście: bez --out wyjście Playwrighta; z --out tabela podsumowania na stdout, werdykt w ostatniej linii.

Kody: kod Playwrighta (0 zielone, 1 padnięte testy); 2 zły argument; 3 E2E_PORT zajęty przez cudzy serwer;
  4 packages/app/dist starszy niż kod albo brak go (najpierw pnpm build); z --bg 0, gdy bieg ruszył (wynik w e2e.json).
```

## pnpm tables:check

```text
Porównuje tablice mapy wygenerowane w pamięci z zapisanymi w repo, bajt w bajt (ADR-0083).
Użycie: pnpm tables:check [--trace build=<plik> --trace props=<plik>]
Wejście: dane importu i generatory osm:build, osm:props (--check); z --trace listy plików czytanych
  przez generatory w jobie CI „Map tables” (read-trace.ts).
Wyjście: jedna linia zgody albo opis różnic i polecenie do uruchomienia (stderr); z --trace:
  wejścia spoza table-inputs.ts i pliki, których zmiana nie uruchamia joba.
Kody: 0 zgodne, 1 różnice albo brakujące wejścia.
```

## pnpm changelog

```text
Zwija wpisy changelog.d/ do CHANGELOG.md („Nieopublikowane”, według daty) i usuwa zwinięte pliki.
Użycie: pnpm changelog --zwin   (bez --zwin nic nie zmienia; nowy wpis: pnpm changelog:nowy)
Wejście: changelog.d/RRRR-MM-DD-<opis>.md (pierwsza linia to wpis), CHANGELOG.md.
Wyjście: CHANGELOG.md z nowymi punktami, pliki changelog.d usunięte, linia „changelog: folded N entries”.
  Agent tego nie woła: dopisuje plik w changelog.d (changelog.d/README.md), zwija wydanie.
Kody: 0 gotowe (także bez wpisów), 1 błąd odczytu albo zapisu, 2 wywołanie bez --zwin.
```

## pnpm changelog:nowy

```text
Tworzy wpis dziennika zmian changelog.d/<data>-<slug>.md ze sprawdzoną linią (ADR-0122 P16).

Składnia: pnpm changelog:nowy <slug> "<linia>" [--typ feat|fix|perf|…] [--data RRRR-MM-DD]
Wejście: slug (małe litery, cyfry, łączniki, np. g215-wieze-kosciolow); linia po polsku według changelog.d/README.md:
  jedno zdanie lub kilka w jednej linii, od wielkiej litery albo cyfry, bez myślnika na początku i bez myślnika em (—),
  od 20 do 400 znaków, z numerem w nawiasie (G-123, ADR-0122, #411), kropka na końcu.
  --typ: typ commita (Conventional Commits); wpis mają tylko zmiany widoczne dla gracza (feat, fix, perf).
  --data: data w nazwie pliku (domyślnie dzisiejsza, czas lokalny).
Wyjście: ścieżka nowego pliku na stdout; przy błędzie powód na stderr.
Kody: 0 plik zapisany; 2 zła linia, slug, typ albo argumenty (z powodem); 3 plik o tej nazwie już istnieje.
```

## pnpm scan:diff

```text
Klucze skanu glitchy, które doszły i odeszły od strony A do B, rodzaj po rodzaju.
Użycie: pnpm scan:diff <A> <B> [--fail-on-new]   np. pnpm scan:diff origin/main report
Wejście: strona to ref gita (baza skanu w commicie), „.” (baza w drzewie roboczym) albo
  report[:plik] (klucze ostatniego przebiegu skanu, domyślnie reports/glitch-scan.json).
  Raport skanu kafli (pnpm scan:tiles, pole „tiles”) porównuje tylko klucze tych kafli.
Wyjście: liczby i klucze dodane oraz usunięte na rodzaj; ref sprzed kluczy daje same liczby.
Kody: 0 gotowe, 1 nowe klucze z --fail-on-new albo brak bazy strony, 2 zły argument.
```

## pnpm scan:tiles

```text
Skan glitchy wybranych kafli (ADR-0114 E4): wczytuje kafle celu, ich zasięg treści
(CONTENT_REACH), 8 sąsiadów i kafle dzielnic z kuracją, porównuje z bazą tylko klucze celu.
Użycie: pnpm scan:tiles <kafel|dzielnica>... [-- <argumenty vitest, np. -t rodzaj>]
       pnpm scan:tiles --changed   (E4 cz. 2: tylko kafle o zmienionym skrócie wejść, reszta z pamięci)
  np. pnpm scan:tiles nabrzeze      pnpm scan:tiles 9_0 10_0
Wejście: kafel to id z packages/app/public/map/index.json (np. 9_0), dzielnica to przedrostek
  id chunków (np. nabrzeze); GLITCH_BASELINE=accept|update pisze tylko klucze kafli celu.
Wyjście: jedna linia o kaflach, potem wynik Vitesta; raport reports/glitch-scan.json z polem
  „tiles”, więc pnpm scan:diff origin/main report porównuje tylko kafle celu.
  Klucze bez kafla („poza”, „? …”) sprawdza tylko pełny skan.
  --changed: skan kafli zapisuje klucze każdego kafla celu pod skrótem jego wejść
  (node_modules/.cache/seki-scan-tiles); kafle bez zapisu pod obecnym skrótem skanuje, zapisane
  porównuje z bazą bez skanu; raport obejmuje wszystkie kafle (pole „kept”: z pamięci).
  Bez GLITCH_BASELINE i argumentów vitest.
Kody: kod Vitesta (0 bez nowych kluczy), 2 zły argument.
```

## pnpm scan:walk-coverage

```text
Pokrycie sześciu starszych kontroli kroków przez walk-blocked (walk-coverage.ts).
Użycie: pnpm scan:walk-coverage [report]
Wejście: baza skanu tools/glitch-scan/test/baseline, z report ostatni przebieg (reports/glitch-scan.json).
Wyjście: linie pokrycia na kontrolę (stdout).
Kody: 0 gotowe, 1 brak raportu skanu.
```

## pnpm wypiek:ktx2

```text
Wypiek tekstur postaci do KTX2 (UASTC) obok plików gry: siatki, morphy, materiały i rozszerzenia VRM bez zmian (ADR-0076).
Użycie: pnpm wypiek:ktx2 [plik.vrm…] [--out <katalog>] [--etc1s-ubrania] [--watki N]
        pnpm wypiek:ktx2 --dekoder
Wejście: bez plików wszystkie packages/app/public/models/*.vrm; plecak osobno: packages/app/public/garments/backpack.glb
  --out packages/app/public/garments/ktx2; --etc1s-ubrania koduje ubrania w ETC1S (tylko do porównania:
  gra nie ma jego transkodera).
Wyjście: <katalog>/<plik>.vrm (domyślnie packages/app/public/models/ktx2, w repozytorium) i raport.json: skrót pliku źródłowego
  oraz opcji i wersji kodera (test w CI pada, gdy plik albo kodowanie zmieni się bez wypieku), bajty, MiB w karcie, PSNR;
  --dekoder odtwarza dekoder gry w packages/app/public/ktx2 z przypiętego @babylonjs/ktx2decoder.
Kody: 0 w porządku, 2 zły argument albo plik.
```

## pnpm podglad:postac

```text
Podgląd pliku postaci w rendererze gry bez miasta: stałe arkusze i raport liczbowy (ADR-0132 E2b).
Użycie: pnpm podglad:postac <plik.vrm|.glb | klucz obsady, np. mori> --out <katalog> [--arkusze szybki,obrot,…] [--dzis <plik|klucz>]
  [--ciala a.vrm,b.vrm,…] [--skala S] [--jakosc high|medium|low] [--cieniowanie gra|dawne] [--ktx2 astc|bc7] [--bez-raportu] [--bez-podpisow] [--powtorka]
Wejście: arkusze szybki, obrot, orto, pozy, miny, glowa, kolnierz, rozmowa, odleglosci, szereg, porownanie, ciala (domyślnie szybki); porownanie wymaga --dzis, ciala wymaga --ciala (2–8 plików).
Wyjście: <katalog>/<arkusz>.png, raport.json (wzrost i obwody w cm, przenikanie w pozach, normalne, stopy) i skrót na ekranie;
  --ktx2 bierze pliki z packages/app/public/models/ktx2 (pnpm wypiek:ktx2), jak gra z ?tekstury=ktx2;
  --powtorka rysuje drugi raz w świeżej przeglądarce i liczy różne piksele.
Kody: 0 w porządku, 1 raport ma wady albo powtórka różni się, 2 zły argument albo bieg przerwany, 3 silnik odrzucił plik.
```

## pnpm ocena:slepa

```text
Zestaw do ślepej oceny arkuszy (pary w obu kolejnościach, strony kontrolne, klucz osobno) i jego wynik (ADR-0132 E2b).
Użycie: pnpm ocena:slepa zestaw --a <kat> --b <kat> --czyste <kat> --wady <kat> --out <kat> --klucz <plik> [--ziarno N]
        pnpm ocena:slepa wynik --klucz <plik> <odpowiedzi.json>…   (jeden plik na sędziego)
Wejście: katalogi z PNG o tych samych nazwach, z pnpm podglad:postac --bez-podpisow; w --wady te same arkusze co w --czyste, ale z wsadzoną wadą.
Wyjście: zestaw: <out>/NN.png, instrukcja.md i odpowiedzi.json do wypełnienia; klucz musi leżeć poza <out> i sędzia go nie dostaje.
  wynik: trafienia wad, fałszywe alarmy, wygrane a i b (tylko te same w obu kolejnościach) i udział wyborów lewej strony.
Kody: 0 w porządku, 1 sędziowie nie przeszli stron kontrolnych (próg 27 z 30 trafień, 1 alarm na 12 czystych), 2 zły argument.
```

## pnpm podglad

```text
Podgląd na żywo: gra zostaje otwarta, a zmiana w shaderze wchodzi do niej w kilka sekund, bez budowania i nowego startu.
Użycie: pnpm podglad <kadr|lista.json>… [--parametry "weather=clear&look=full"] [--godzina 22] [--rozmiar 1280x720] [--out <katalog>]
  pnpm podglad --arena stop chod cios [--godzina 13] [--rozmiar 1056x480]: pasek klatek ruchu z areny (z boku i z przodu), jeden PNG na sytuację
  pnpm podglad … --sam-shader: podmień tylko teksty shaderów, choć zmieniły się też liczby albo kod w TS (reszta zmiany nie wejdzie)
  pnpm podglad --stop: zamknij grę i oddaj 4,6 GB pamięci; po 30 minutach bez zleceń zamyka się sama
Wejście: pliki na dysku tego worktree, także przed commitem; kadry po nazwie: zdobienia, prog, dachy, mega, gora, dach, polnoc, polnoc-dach, kurt50, klinika-dach, bliski, dachul, tele;
  albo lista jak w pnpm zdjecia (docs/agenci-kroki/zdjecia.md). Zmiana poza tekstem shaderów sama buduje grę i startuje ją od nowa.
Wyjście: <out>/<kadr>.png (domyślnie reports/podglad/zdjecia) i linie mówiące, co zrobiono: podmiana, nowy start z powodem, czasy.
Kody: 0 wszystkie zdjęcia są, 1 shader albo gra się nie buduje lub zdjęcia brakuje, 2 zły argument.
```

## pnpm sluch

```text
Co słychać w nagraniach gry: opis z modelu CLAP i etykiety z modelu AST, lokalnie, bez wysyłania plików.

Użycie: pnpm sluch <plik.ogg | początek nazwy> ... [--opis "english words"] ...
Wejście: pliki audio albo początki nazw z packages/app/public/audio (np. punch-body); --opis dodaje własny opis po angielsku.
Wyjście: na nagranie trzy najbliższe opisy CLAP w procentach i cztery etykiety AST w procentach.
  Próba na 23 dźwiękach gry (1.01.2027): CLAP trafia od razu 17, w pierwszej trójce 19; krótkie stuki (krok, szkło, młotek) myli.
  Model nie ocenia, czy dźwięk brzmi dobrze: to zostaje dla człowieka.
Kody: 0 gotowe, 2 brak pliku albo złe wywołanie, 3 brak modeli w /opt/sluch (instaluje je skrypt startowy środowiska).
Przykład: pnpm sluch swing punch-body --opis "a wooden bat hitting a body"
```

## pnpm dzwieki

```text
Dźwięki policzone z budowy rzeczy (ADR-0146, etap 1): próba obok dzisiejszych nagrań, pomiary i ślepe pary.

Użycie: pnpm dzwieki proba --out <katalog> [--bez-chromium]
Wejście: karty z packages/engine/src/audio/gen/presets.ts, nagrania z packages/app/public/audio, jazda z drivetrain.ts gry.
  Zderzenie 5, 20, 60 i 200 kJ, silnik (ta sama jazda 20 s), wentylator, dron. Gry nie zmienia.
Wyjście: w katalogu mp3 „przed, cisza, po”, pojedyncze/, slepe-pary/ (wyrównane do 0,5 LU, jedna kontrolna),
  klucz-po-odsluchu.json, pomiary.json (poziom, głośność, jasność, koszt, skróty próbek w Node i Chromium).
Kody: 0 gotowe, 1 błąd albo próbki inne w Chromium niż w Node, 2 zły argument.
Przykład: pnpm dzwieki proba --out /tmp/proba
```

## pnpm zdjecia

```text
Zdjęcia gry z listy: z kamer wizji, z własnych kamer, przed i po zmianie, na maszynach GitHuba albo na tej (ADR-0143, decyzja 26.12).
Użycie: pnpm zdjecia <lista.json> --ci [--ref HEAD] [--przed <ref>] [--maszyny 8] [--out <katalog>]
  pnpm zdjecia <lista.json> --dist po=<zbudowana gra> [--dist przed=<zbudowana gra>] [--czesc k/n] [--out <katalog>]
  --ci: grę budują i fotografują maszyny GitHuba, a nie ta; puszczaj w tle, bez kolejki seki-heavy. Build tego samego commitu jest pamiętany.
  --przed: te same kadry z drugiego commitu, każda para na tej samej maszynie, z odpowiedzią „co do piksela” albo „różne”.
Wejście: {"wspolne": {"parametry": "weather=rain&look=full", "godzina": 22}, "zdjecia": [{"kadry": ["mega", "prog"]}, {"nazwa", "kadr":
  {"oko", "cel", "fov", "przes", "seki"}, "rozmiar", "seria": {"klatki", "krok"}}], "skrypty": [{"nazwa", "plik"}]} (docs/agenci-kroki/zdjecia.md);
  kadry po nazwie: zdobienia, prog, dachy, mega, gora, dach, polnoc, polnoc-dach, kurt50, klinika-dach, bliski, dachul, tele; liczy commit --ref, niezatwierdzone zmiany nie wchodzą.
Wyjście: <out>/po/<nazwa>.png, <out>/przed/<nazwa>.png, <out>/skrypty/<nazwa>/, tabela, zdjecia.json i zdjecia.txt (domyślnie reports/zdjecia).
Kody: 0 wszystkie zdjęcia są, 1 któregoś brakuje, 2 zły argument albo lista.
```

## pnpm flora

```text
Generator flory (ADR-0143, P3g): z przepisów na drzewa, krzewy, żywopłoty i opadłe liście robi kształty, które gra rysuje swoją korą i swoimi liśćmi.
Użycie: pnpm flora [--pobierz] [--modele <katalog>]
Wejście: tools/flora/recipes.json, {"name", "species", "query"}; "species" to lime|maple|chestnut|oak|poplar (po trzy drzewa) albo shrub|hedge|litter. "query" to część
  linku z https://freetreegenerator.com po znaku zapytania: ustaw roślinę suwakami na stronie, skopiuj link i dopisz go tutaj.
  --pobierz: ściąga brakujące modele przyciskiem strony (ok. 20 s na sztukę); bez tego brak modelu to błąd.
  --modele: gdzie leżą modele (domyślnie reports/flora, poza repozytorium: warunki strony pozwalają brać modele do gry, a kodu i tekstur nie).
Wyjście: packages/engine/src/renderer/mapcity/flora-shapes.generated.ts (osie gałęzi z grubością i miejsca liści, najwyżej kilka KB na sztukę).
Kody: 0 zapisane, 1 brak modelu albo błąd, 2 zły argument.
```

## pnpm shots:compare

```text
Zrzuty przed i po zmianie obok siebie, z liczbami (ADR-0054): build i e2e/glitch-shots.spec.ts dla dwóch refów.
Użycie: pnpm shots:compare <ref-przed> <ref-po> <spots.json> [--hour 13 | --night] [--out <dir>] [--work <dir>] [--port <n>] [--no-cache]
Wejście: spots.json to lista GLITCH_SPOTS [[nazwa, x, z, yaw, pitch, y?]]; HEAD to bieżące drzewo ze zmianami,
  inny ref idzie do worktree w --work; SHOT_MODELS i SHOT_WEATHER przechodzą do specu.
Wyjście: linia na miejsce; w --out before/, after/, pair/<nazwa>.png, grid.png, report.json i logi;
  zrzuty refu z commita wracają z <work>/cache.
Kody: 0 gotowe, 1 ref nie zbudował się albo nie zrobił zrzutów, miejsce bez pary, 2 zły argument.
```

## pnpm shots:palette

```text
Podział 60-30-10 zrzutów: baza, światło motywowane, akcenty (docs/zasady-lokacji.md §13).
Użycie: pnpm shots:palette <zrzut.png>...
Wejście: PNG samego kanwasu bez HUD, np. z e2e/glitch-shots.spec.ts.
Wyjście: linia na zrzut: udziały w % i grupy poza pasmem („POZA: …”) albo „zgodne”.
Kody: 0 wszystkie zgodne, 1 zrzut łamie regułę, 2 brak argumentów.
```

## pnpm bench:ab

```text
Pomiar A/B czasu dwóch refów w parach (ADR-0046): test Vitest albo dowolne polecenie.
Użycie: pnpm bench:ab <ref-A> <ref-B> (--vitest <plik> --name "<część nazwy testu>" | -- <polecenie…>)
  [--pairs 12] [--max-load 4] [--max-wait 1800] [--before-each "<shell>"] [--work <dir>] [--out <plik.json>]
Wejście: HEAD to bieżące drzewo, inny ref idzie do worktree w --work (usuwany na końcu); para startuje
  przy obciążeniu 1 min poniżej --max-load, kolejność w parach naprzemienna.
Wyjście: jedna linia z medianą zmiany B/A - 1 na parę; wszystkie pary w --out (domyślnie <work>/bench-ab.json).
Kody: 0 gotowe, 1 nieudany przebieg, 2 zły argument.
```

## pnpm bench:memo

```text
Mikrobenchmarki gorących pamięci treści, HEAD wobec refu (ADR-0122 P7), przypadki w memo-cases.ts.
Użycie: pnpm bench:memo --ref <ref> --out <dir> [--calls 2000000] [--runs 5] [--rounds 2] [--floor 30]
  [--max-load 4] [--max-wait 1800] [--work <dir>]   (--ref HEAD: kalibracja progu na tym samym drzewie)
Wejście: HEAD to bieżące drzewo, ref idzie do worktree w --work; rundy naprzemienne HEAD/ref, jeden Vitest na rundę.
Wyjście: tabela przypadków (zmiana flagowana ponad max(--floor, szum rund)); <out>/bench-memo.json i bench-memo.txt.
Kody: 0 gotowe, 1 nieudany przebieg, 2 zły argument (--rounds co najmniej 2).
```

## pnpm test:rerun

```text
Testy jednostkowe na obciążonej maszynie: pliki padłe tylko na limitach czasu biegną jeszcze raz same.
Użycie: pnpm test:rerun <pakiet | ścieżka | filtr>... [-- <opcje vitest>]   np. pnpm test:rerun sim app
Wejście: nazwa pakietu z packages/ albo tools/, ścieżka testu albo filtr Vitest; VITEST_MAX_WORKERS ogranicza workery.
Wyjście: krótkie podsumowanie (asercje osobno); wyjście Vitest w --log-dir (domyślnie reports/test-rerun).
Kody: 0 nic nie pada po powtórce, 1 asercja, błąd, limit czasu także w powtórce, 2 brak celów.
```

## pnpm test:related

```text
Testy blisko zmiany przed commitem: pliki testów w zasięgu importów zmienionych plików (decyzja 30.11).
Użycie: pnpm test:related [<plik>...] [--own] [--list] [--depth 3] [--hub 20] [--seconds 250 | --max <n>] [-- <opcje vitest>]
Wejście: bez plików zmiana wobec origin/main i drzewa roboczego; graf importów do --depth kroków, bez przejścia przez huby,
  także pliki z rozszerzeniem (.json, .css, .mjs) i nazwy brane przez wejście pakietu (@seki/core; G-1559, G-1854);
  testy, które podają w napisie ścieżkę zmienionego pliku innego niż .ts (sama nazwa tylko w public/, data/, przy .glb,
  .ogg..., w korzeniu i we własnym pakiecie; G-1556, G-1566); testy i słuchacze zdarzeń domeny, które emituje zmieniony
  plik, jego jedyny użytkownik albo jego części (G-1721, G-1744, G-2037; zdarzenie w ponad --hub testach pominięte).
  Najbliższe najpierw (dalecy z data/far.json jak bezpośredni), z równie bliskich najszybsze, do --seconds zapisanego czasu (test-time/data/file-times.json; G-2206).
  Poza limitem: testy zmienione, złote, danych zamrożonych (G-1854), tablic pnpm map:bake przy zmianie ich danych (G-1862),
  czytające katalog zmiany i strażnicy (test-related/data/readers.json; G-1888) i za hubami testy do 0,3 s.
  --max <n> liczy pliki zamiast czasu, bez testów czytających katalog i tych za hubami.
  --own: tylko testy zmienione i te, które same importują albo czytają zmieniony plik, do 60 s (tak puszcza je pnpm gates; resztę liczy CI).
Wyjście: lista wybranych testów (przy testach tablic wskazówka pnpm map:bake), potem vitest run (--list: tylko lista).
Kody: 0 testy zielone albo nic do uruchomienia, inny kod Vitest przy czerwieni.
```

## pnpm test-time:refresh

```text
Odświeża zapisane czasy plików testów do podziału shardów CI (ADR-0109) z artefaktów przebiegów main.
Użycie: pnpm test-time:refresh [--runs 5] [--dir <katalog pobrań>] [--from <katalog>] [--repo owner/nazwa]
Wejście: artefakty unit-times-* najnowszych przebiegów main przez gh (albo pobrane wcześniej w --from,
  katalogi <n>-<id>-<sha>).
Wyjście: tools/test-time/data/file-times.json (mediana na plik); podział shardów każdego przebiegu.
Kody: 0 gotowe, 1 brak przebiegów z czasami albo błąd gh.
```

## pnpm orto:diff

```text
Dwie wersje mapy do przeglądu kuratora topografii, offline i bez builda: nawierzchnia, teren, pokłady.
Użycie: pnpm orto:diff <ref-A> <ref-B> [--cell <id>] [--box x0,z0,x1,z1] [--out PLIK] [--work DIR]
Wejście: mapa każdego refu z jego źródeł (tablice importu, teren gry, pokłady); HEAD to bieżące drzewo
  ze zmianami; rastry pokrycia z data/orto tego checkoutu (dzielnica bez rastra liczona jako none).
Wyjście: krótki tekst różnic; cały wynik jako JSON do --out.
Kody: 0 gotowe, 1 błąd odczytu refu, 2 zły argument.
```

## pnpm orto:widths

```text
Szerokości jezdni zmierzone na ortofotomapie, zapisane jako tablica ortho-widths.generated.ts (ADR-0080).
Użycie: pnpm orto:widths [--check] [--list]
Wejście: zapisane wyciągi OSM, data/orto/*.cover.png i obraz z pamięci podręcznej narzędzia orto; offline.
Wyjście: tools/osm-import/src/ortho-widths.generated.ts; --check tylko porównuje, --list drukuje każdą drogę.
Kody: 0 gotowe albo tablica zgodna, 1 tablica różni się od danych (--check).
```

## pnpm pr:prep

```text
Gałąź sprawdzona przed scaleniem PR-a samym gitem: sha, czysty merge z main, konflikty, wspólne pliki.
Użycie: pnpm pr:prep <gałąź> [--no-fetch] [--prefix <p>] [--out PLIK]
Wejście: origin po git fetch --prune (bez --no-fetch); inne otwarte gałęzie z tym samym prefiksem.
Wyjście: jedna linia (pełny sha, merge czysty albo pliki w konflikcie, wspólne pliki, złote hashe
  i pliki generowane do ponownego CI); szczegóły JSON w --out (domyślnie reports/pr-prep-<gałąź>.json).
Kody: 0 gotowe, 1 błąd gita, 2 zły argument.
```

## pnpm merge:main

```text
Scala origin/main do bieżącej gałęzi i przelicza tablice mapy jednym poleceniem.
Użycie: pnpm merge:main [--push]
Wejście: bieżąca gałąź robocza (nie main); konflikt tylko w *.generated.ts i kaflach mapy bierze wersję main,
  konflikt w innym pliku przerywa scalanie i wypisuje pliki.
Wyjście: tablice mapy przeliczone do punktu stałego (te same kroki co pnpm map:przelicz), hashes:check
  i test skanu glitchy, commit scalenia z podsumowaniem; --push wypycha gałąź. Ciężkie kroki przez heavy.sh.
Kody: 0 scalone, 1 krok padł (konflikt, przeliczenie, hashe, skan), 2 zły argument albo gałąź.
```

## pnpm topo:review

```text
Pakiet do przeglądu kuratora topografii: porównanie gałęzi z bazą jednym poleceniem, nic nie zmienia w repo.
Użycie: pnpm topo:review [--base REF] [--out DIR] [--no-hashes]
Wejście: worktree gałęzi zmiany; baza domyślnie merge-base z origin/main.
Wyjście: DIR/topo-review.md: zmienione pliki mapy, orto:diff BASE HEAD (z JSON), scan:diff BASE .,
  hashes:check (bez --no-hashes) i lista kontrolna kuratora. Ciężkie kroki przez heavy.sh.
Kody: 0 pakiet zapisany, 2 zły argument.
```

## pnpm apk:fetch

```text
Pobiera APK z artefaktu CI do katalogu sesji i sprząta stare paczki.
Użycie: pnpm apk:fetch <download_url> <sha> <katalog> [--keep N]
Wejście: krótko ważny link do artefaktu seki-senshi-apk (workflow android.yml), sha szesnastkowy.
Wyjście: plik w <katalog>/<sha7>/, zostaje N najnowszych paczek (domyślnie 2); drukuje ścieżkę APK.
Kody: 0 pobrane, 1 brak pliku .apk w artefakcie albo błąd pobierania, 2 zły argument.
```

## pnpm hashes:check

```text
Oczekiwane wartości złotych testów przeliczone po scaleniu main (CUT_BEFORE, map-ground-golden, determinism, determinism-cars).
Użycie: pnpm hashes:check [--write [--bare]] [--out PLIK] [--bez-pamieci]
Wejście: pliki złotych testów, każdy uruchomiony raz jako kopia z miękkimi expect (testy bez zmian); drzewo kodu
  sprawdzone wcześniej wraca z pamięci (tools/seki-cache, „[baza: z pamięci …]”), --bez-pamieci uruchamia testy.
Wyjście: na porażkę liczby (cięcia, siatki, wierzchołki) te same albo nie i nowy hash; --write wpisuje
  hash tylko przy tych samych liczbach (--bare także bez liczb); determinism i grunt nigdy (ręcznie).
Kody: 0 nic nie pada (po zapisie), 1 inaczej.
```

## pnpm grid:verify

```text
Lista kontrolna nowej siatki chunków mapy od początku do końca (umiejętność nowa-siatka).
Użycie: pnpm grid:verify <nazwa> [--full] [--start | --stop]
Wejście: deklaracja docs/siatki/<nazwa>.json; --full uruchamia też wolne bramki; --start uzbraja hook Stop
  (.claude/grid-active), --stop rozbraja, gdy każdy punkt rozstrzygnięty.
Wyjście: reports/grid-<nazwa>.json i podsumowanie reports/grid-<nazwa>.md.
Kody: 0 każdy punkt rozstrzygnięty, 1 zostały nierozstrzygnięte, 2 zły argument albo brak deklaracji.
```

## pnpm map:refresh

```text
Miasto odświeżone z danych jednym deterministycznym poleceniem: pobranie, wyciągi, tablice, skan, hashe.
Użycie: pnpm map:refresh [--offline] [--sources=osm,gugik,orto] [--from-cache] [--skip=<krok|grupa>,…] [--twice]
Wejście: źródła z sieci (bez --offline) albo pamięć podręczna; ciężkie, przez seki-heavy.
Wyjście: reports/map-refresh.md i .json: różnice i werdykt.
Kody: 0 raport bez przeglądu, 2 raport do kuratora (także stare źródło), 3 HTTP 429, 1 albo inny błąd narzędzia.
```

## pnpm map:przelicz

```text
Przelicza mapę po zmianie importera albo danych mapy: osm:build, map:bake:terrain, osm:props, map:bake, bake-fixpoint, test-tablic po kolei, każdy przez seki-heavy (ADR-0122 P18).

Składnia: pnpm map:przelicz [--od <krok|numer>] [--out <katalog>] [--tail <n>]
Wejście: katalog główny repo (bieżący); --od wznawia od kroku (nazwa albo numer 1–6, kroki przed nim pominięte);
  --out katalog logów (domyślnie reports/map-przelicz); --tail linie ogona logu przy błędzie (domyślnie 30).
  Ciężkie polecenie: SEKI_HEAVY albo /home/user/bin/seki-heavy, gdy brak: bash tools/heavy.sh.
Wyjście: linia na krok w trakcie, na końcu tabela krok/kod/czas (także <out>/map-przelicz.txt i .json); pełny log
  kroku w <out>/<nr>-<krok>.log; przy błędzie ogon jego logu i polecenie wznowienia. Wygenerowane pliki commitujesz razem ze zmianą.
Kody: 0 wszystkie kroki przeszły; 1 krok padł (dalsze pominięte); 2 złe argumenty.
```

## pnpm bundle:size

```text
Paczka JS gry według obszarów źródeł, zminifikowana i gzip (ADR-0114 E0).
Użycie: pnpm bundle:size [--dist <katalog z assets/*.js i .map>] [--out <raport.json>] [--keep]
Wejście: bez --dist vite build --sourcemap do katalogu tymczasowego (ciężkie, przez seki-heavy;
  --keep go zostawia); z --dist gotowy build ze źródłami map obok plików JS.
Wyjście: linia na obszar i suma sim; --out ten sam wynik jako JSON.
Kody: 0 gotowe, 1 błąd builda albo odczytu.
```

## pnpm reach:equal

```text
Czy gra per chunk jest bit w bit taka jak w refie (przegląd kroku ADR-0115): ta sama sonda na HEAD i refie.
Użycie: pnpm reach:equal <ref> [--points START,QUAY,x:z] [--steps 900] [--cell 7.3] [--work <dir>] [--out <plik>] [--bez-pamieci]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wynik każdego drzewa
  wraca ze wspólnej pamięci (tools/seki-cache, „baza: z pamięci <klucz>”), --bez-pamieci liczy od nowa.
Wyjście: „reach:equal: równe (…)” albo różnice (gdzie, czytnik, pierwszy różny element); JSON do --out.
Kody: 0 równe, 1 różnice, 2 zły argument albo błąd sondy.
```

## pnpm ring:edge

```text
Odczyty danych mapy przez renderer wokół rysowanych chunków trafiają tylko w kafle pierścienia CONTENT_REACH.
Użycie: pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <plik>]
Wejście: siatka co --step m i nazwane punkty; z refem wiersze refu (git show) i zmiana pierścienia;
  --reach dodaje czytniki o tych zasięgach (tylko raport).
Wyjście: czytniki z zasięgami, liczba chybionych odczytów (0 oczekiwane), każdy chybiony i margines; --out JSON.
Kody: 0 brak chybień, 1 czytnik drzewa chybia, 2 zły argument.
```

## pnpm tiles:measure

```text
Co start w każdym punkcie trzyma z kafli mapy Lublina i ile to kosztuje (ADR-0115), drzewo albo ref→HEAD.
Użycie: pnpm tiles:measure [--points START,QUAY,x:z] [--ref <ref>] [--steps 60] [--work <dir>] [--out <plik.json>]
Wejście: sonda tiles-probe.ts w Vitest na bieżącym drzewie, z --ref także w worktree refu w --work (usuwany).
Wyjście: krótka tabela i uwagi; pełne dane (id kafli, pierwsze odczyty duchów, czasy) do --out.
Kody: 0 gotowe, 1 odczyt kafla, którego drzewo nie trzyma (duch), albo błąd sesji, 2 błąd sondy albo argumentu.
```

## pnpm lublin:pomiary

```text
Pomiary kroku Lublina HEAD wobec refu jednym poleceniem (ADR-0122 P1): reach, ring, tiles, sterta, skan.
Użycie: pnpm lublin:pomiary --ref <ref> [--out <dir>] [--work <dir>] [--only reach,ring,tiles,heap,scan] [--runs 2] [--steps 30] [--bez-pamieci]
Wejście: reach:equal, ring:edge, tiles:measure, sterta node na drodze start -> wschód nabrzeża (mediana
  --runs przebiegów, drzewa na przemian) i skan glitchy (test skanu na HEAD, potem scan:diff <ref> report);
  strona refu w reach z pamięci wyników (tools/seki-cache), --bez-pamieci mierzy od nowa.
Wyjście: tabela; w --out pomiary.json, pomiary.txt i log każdego pomiaru.
Kody: 0 bez flag, 1 flaga (gra nierówna, chybienia, duchy, nowe klucze), 2 pomiar nie ruszył albo zły argument.
```

## pnpm mapa:index

```text
Indeks _index.md każdego klastra Mapy systemu (ADR-0121 (d)): linia na kartę i pliki, które karty cytują.
Użycie: pnpm mapa:index [--stdout] [FOLDER ...]
Wejście: karty .md folderów docs/mapa/ (bez FOLDER wszystkie), ich frontmatter i cytaty `ścieżka symbol`.
Wyjście: FOLDER/_index.md (karty według rodzaju, potem plik → karty); --stdout drukuje zamiast zapisu.
Kody: 0 gotowe, 1 zły argument albo brak folderu.
```

## pnpm rej:index

```text
Rejestry glitchy, topografii i backlogu: indeks, odczyt wpisu, zapisy jednym poleceniem.
Użycie: python3 -I tools/rejestry/rej.py <polecenie> … (pnpm rej:index = polecenie index)
  index [--dzis D.MM] [--stdout]   przelicza docs/rejestry-indeks.md (z --stdout drukuje)
  show ID [--pola status,klucze]   sam wpis G-NNN (rejestr i archiwum), T-NNN albo B-N, z numerami linii
  paczka G-NNN                     otwarte glitche, które mogą zależeć od podanego, z powodem (decyzja 22.12)
  g-new, g-keys, g-status, g-note, g-archive, g-sieve, t-new, t-append, b-append, replace, normalize:
                                   zapisy rejestru, składnia w nagłówku rej.py
  g-dup [--dni 3]                  numery G i T z różnymi tytułami w gałęziach origin/* z 3 dni (G-1822)
Numer g-new i t-new: najwyższy z bieżących plików i gałęzi origin/* + 1, tak świeży jak ostatni git fetch.
Wejście: docs/glitches.md, docs/glitches-archiwum.md, docs/topografia.md, docs/backlog.md, docs/decyzje.md
  w bieżącym katalogu (uruchamiaj z katalogu repozytorium).
Wyjście: jedna linia wyniku zapisu; show: „ID plik:od-do”, potem „linia: treść”.
Kody: 0 gotowe, 1 brak wpisu (show, paczka), zdublowany numer (g-dup) albo błąd zapisu, 2 zły argument.
```

## pnpm gates

```text
Bramki autora jednym poleceniem: typecheck, lint i testy samej zmiany; resztę Definition of Done liczy CI na PR-ze.
Użycie: pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--bez-ci | --pelne] [--out <katalog>] [--keep-dist] [--bg]
        pnpm gates --wait <katalog> [--timeout <s>]
Wejście: zestaw bramek: tools/gates/README.md; --bez-ci (tylko gdy CI nie działa) dodaje depcheck, code-health, wszystkie
  testy powiązane, hashe i build, --pelne także pełne testy pakietów z --pkgs; ciężkie bramki przez seki-heavy.
Wyjście: log każdej bramki w --out (domyślnie reports/gates) i jedno podsumowanie: bramka, kod, czas,
  a przy padniętej nazwy testów i pierwsze linie błędów; --bg wraca od razu, --wait czeka i drukuje to samo.
Kody: 0 wszystkie zielone, 1 bramka padła, 2 zły argument, 3 limit --wait minął (wołaj ponownie).
```

## pnpm kontekst

```text
Sonda kontekstu agenta (ADR-0121 (e)): zwięzły raport z transkryptu agenta tej sesji.
Użycie: pnpm kontekst <agentId | ścieżka .jsonl> [--katalog <dir>] [--agenci <dir>] [--json]
        pnpm kontekst --ostatnie N [--katalog <dir>] [--json]
Wejście: transkrypty subagents (--katalog, KONTEKST_KATALOG albo najnowszy w ~/.claude), budżety startu
  z definicji agentów (.claude/agents); definicje i progi: tools/kontekst/README.md.
Wyjście: tury, tokeny (także po wagach), start wobec budżetu, duże wyniki i flagi; --ostatnie N mediany
  na typ agenta; --json to samo jako JSON.
Kody: 0 gotowe, 2 brak transkryptu albo zły argument, 3 transkrypt bez tur z usage.
```

## pnpm handoff

```text
Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
Użycie: pnpm handoff [--dry-run] [--keep-body] [--no-changelog] [--stopka <plik>] <worktree> <tytuł> <plik-opisu>
Wejście: worktree gałęzi agenta; stopka atrybucji z --stopka albo ORKIESTRACJA_STOPKA.
Wyjście: scalenie origin/main, gdy gałąź go nie ma (konflikt tylko w indeksie rejestrów albo mapie
  packages/app/public/map: wersja main, indeks i map:przelicz w osobnym commicie), indeks rejestrów, push, PR
  przez gh api; istniejący PR dostaje opis z pliku (PATCH; --keep-body: bez zmiany opisu); wstrzymanie PR-a
  (pnpm state --hold) zdjęte po pushu; jedna linia „handoff: PR #<n> sha <sha> gałąź <gałąź> (…)”.
  --dry-run robi kroki lokalne, push, POST, PATCH i zdjęcie wstrzymania tylko wypisuje.
  Zmiana w packages/*/src bez pliku w changelog.d/: ostrzeżenie na stderr i „changelog: BRAK” w wyniku
  (--no-changelog: zmiana niewidoczna dla gracza, „changelog: pominięty”).
Kody: 0 gotowe, 2 zły argument albo stan, 3 konflikt scalenia, 4 indeks rejestrów, 5 push, 6 API GitHuba,
  7 map:przelicz.
```

## pnpm merge-pr

```text
Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
Użycie: pnpm merge-pr [--dry-run] <PR> [<worktree agenta>...]
Wejście: PR otwarty do main; check-runy head (wszystkie success albo skipped); main od bazy nie zmienił
  plików PR-a ani wrażliwych tego samego rodzaju (mapy, tablice, złoty hash, kontrakty core).
Wyjście: jedna linia „merge-pr: PR #<n> scalony squash, sha <sha> (head <sha>); …”; usuwa podane worktree
  i ich gałęzie, o ile są czyste i całe w scalonym head (inne zostają, uwaga na stderr). --dry-run czyta PR, CI i git, a scalenie i sprzątanie tylko wypisuje.
Kody: 0 scalone, 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main zmienił wspólne pliki, 6 API GitHuba,
  10 PR wstrzymany po NIE PRZYJĘTE (lista ORKIESTRACJA_WSTRZYMANE; zdejmuje pnpm state --release albo handoff).
```

## pnpm ci:wait

```text
pnpm ci:wait: czeka, aż wszystkie check-runy head PR-a albo commita się zakończą (ADR-0122 P9).
Składnia: pnpm ci:wait <PR|sha> [--bg] [--limit <s>] [--out <plik>]
Wejście:  numer PR-a (head z gh api …/pulls/<PR>) albo sha commita (7-40 znaków hex). Repo z origin bieżącego
          katalogu albo ORKIESTRACJA_REPO=właściciel/repo. --limit: najdłuższe czekanie w sekundach (3600).
          --bg niczego nie zmienia: znaczy wywołanie z run_in_background (jedno powiadomienie po końcu
          zamiast strumienia zdarzeń PR-a). Odpytuje co 30 s, odstęp rośnie do 120 s.
Wyjście:  stdout, pierwsza linia: `ci: PR #N sha <sha> zielone 23/23` albo
          `ci: CZERWONE 2/23: <nazwa (wynik)>, …; PR #N sha <sha>`, przy czerwonym do 30 linii
          `  <job>: <linia błędu z logu>`; `ci: LIMIT …` albo `ci: brak check-runów …` przy kodzie 4.
          --out <plik> dostaje to samo co stdout.
Kody:     0 zielone (success, skipped, neutral), 2 zły argument, 3 czerwone, 4 limit albo brak check-runów
          po 5 min, 6 API GitHuba (3 nieudane odczyty z rzędu albo PR nie do odczytu).
```

## pnpm status

```text
pnpm status: otwarte PR-y z CI, odświeżenie mapy, worktree repo i najnowsze raporty agentów w jednym bloku (ADR-0122 P10).
Składnia: pnpm status [--zapisz <plik>] [--scratchpad <katalog>]
Wejście:  repo bieżącego katalogu (git fetch origin main przed liczeniem ahead/behind) i jego repo GitHuba
          (origin albo ORKIESTRACJA_REPO=właściciel/repo); --scratchpad (albo ORKIESTRACJA_SCRATCHPAD): katalog
          z plikami *-raport.md.
Wyjście:  stdout, blok Markdown: tabela PR-ów (numer, gałąź, head 8 znaków, CI zielone/CZERWONE/w toku z liczbami,
          mergeable), ostatni przebieg workflow map-refresh (wynik, data, adres; „w toku” z wynikiem poprzedniego)
          i gałęzie map-refresh/* bez PR-a (otwartego ani zamkniętego; G-1904), tabela worktree (ścieżka, gałąź, +przed/-za origin/main, lock), 5 najnowszych raportów
          (czas, nazwa). --zapisz <plik> podmienia w pliku tylko treść między liniami `<!-- auto -->`
          i `<!-- /auto -->` (bez bloku: dopisuje go na końcu; brak pliku: tworzy); reszta pliku bez zmian.
Kody:     0 gotowe, 2 zły argument albo blok bez linii zamykającej, 6 API GitHuba.
```

## pnpm registry-commit

```text
Commit i push gałęzi rejestru po poleceniach rej.py (ADR-0122 P23), dla orkiestratora.
Użycie: pnpm registry-commit [--dry-run] [--stopka <plik>] [--stan <plik>] "<opis>"
Wejście: worktree gałęzi rejestru (bieżący katalog) ze zmianami rej.py w docs/; stopka atrybucji
  z --stopka albo ORKIESTRACJA_STOPKA.
Wyjście: docs/rejestry-indeks.md z HEAD, commit „docs(rejestr): <opis>” ze stopką, push z ponowieniem
  (odrzucony: raz git pull --no-rebase ze stopką, konflikt cofnięty);
  jedna linia „<sha> G-<n>” z następnym wolnym numerem glitcha. --stan <plik> podmienia w pliku
  „Następny wolny G-NNNN”. --dry-run robi kroki lokalne, push tylko wypisuje.
Kody: 0 gotowe, 1 błąd git, 2 zły argument albo stan, 5 push.
```

## pnpm after-merge

```text
Po weryfikacji: scalenie PR-a, archiwum glitchy, mapy, noc, dziennik, odświeżenie main, tablica, main-check (P24).
Użycie: pnpm after-merge [--dry-run] [--refresh | --refresh=<PR,PR…>] [--registry <worktree>] [--map <plik>]...
  [--stopka <plik>] [--stan <plik>] [--no-auto-g] [--journal] [--board | --no-board] [--out <katalog>]
  [--no-main-check] <PR> [<worktree>...] [G-NNN...]
Wejście: jak merge-pr; G-NNN (bez nich, z --registry: G z nawiasu na końcu tytułu PR-a i z linii opisu
  „Naprawia:”, obecne w docs/glitches.md rejestru; --no-auto-g wyłącza) wymaga stopki (--stopka albo
  ORKIESTRACJA_STOPKA); --map (można kilka): linie „PR|worktree|plik-opisu.md”; scalony PR znika z każdej.
Wyjście: do 10 linii: merge-pr, rejestr („<sha> G-<n>”), noc (gdy włączona), z --journal dziennik (pnpm state),
  otwarte PR-y o wspólnych plikach, z --board (w nocy sam, chyba że --no-board) batch tablicy, na końcu pnpm
  main-check <sha scalenia> (--no-main-check wyłącza). --refresh: main do PR-a przy kodzie 4 merge-pr,
  --refresh=<lista>: main do PR-ów z listy (pnpm handoff). --dry-run zmienia tylko to, co merge-pr --dry-run.
Kody: 0 gotowe, 2 zły argument, 3 i 4 z merge-pr, 6 API GitHuba, 7 krok rejestru, 8 handoff przy --refresh,
  9 noc, dziennik albo tablica, 10 PR wstrzymany (pnpm state --hold; --refresh pomija), 11 zaległy status
  „w PR #<PR>”/„w PR (#<PR>” w rejestrze (G na stderr), 12 main czerwony po scaleniu (przed 11), 13 main-check
  bez wyniku (czas, przygotowanie). Błąd: na stderr „zostało: <kroki>”.
```

## pnpm main-check

```text
Testy powiązane na main zaraz po scaleniu PR-a, w osobnym worktree (polecenie użytkownika 20.12).
Użycie: pnpm main-check [--dry-run] <sha scalenia>
Wejście: sha commita scalenia (7-40 hex), po git fetch origin main. Pliki pakietów (packages/**) zmienione przez
  ten commit idą do pnpm test:related w worktree MAIN_CHECK_DIR (domyślnie <główny worktree>/.claude/worktrees/
  main-check, odłączony na sha, nigdy katalog orkiestratora) po pnpm install --offline --frozen-lockfile.
  Zmienne: VITEST_MAX_WORKERS (2), MAIN_CHECK_TIMEOUT (1200 s), MAIN_CHECK_LOG (pełny log; domyślnie plik
  tymczasowy). --dry-run: tylko komendy (worktree nietknięty).
Wyjście: jedna linia: „zielone (<n> plików testów, …)”, „CZERWONE: <padające pliki testów>; log <plik>” albo
  „pominięto, bez zmian w pakietach”. Pliki, które padły tylko przez przekroczony czas testu albo SIGKILL, idą
  jeszcze raz w jednym procesie: „zielone (…); przeciążenie, po powtórce zielone: <pliki>” albo CZERWONE.
Kody: 0 zielone albo pominięte, 1 przygotowanie (fetch, worktree, install), 2 zły argument, 12 czerwone,
  13 przekroczony czas.
```

## pnpm round

```text
pnpm round: przegląd na początek rundy orkiestratora, tylko odczyt (PR-y, CI na main, padnięte joby i testy).
Składnia: pnpm round [--out <plik>] [--registry <worktree rejestru>]
Wejście:  repo bieżącego katalogu i jego repo GitHuba (origin albo ORKIESTRACJA_REPO=właściciel/repo); workflow CI
          main z ORKIESTRACJA_CI_WORKFLOW (ci.yml). Woła pnpm status (jego tabela PR-ów) i gh api REST.
Wyjście:  stdout do 20 linii: CI na main (tytuł, status, wynik, sha), „otwarte X/5” (decyzja 19.12,
          ORKIESTRACJA_LIMIT_PR) i liczby PR-ów, przy czerwonym main i każdym czerwonym PR-ze padnięte joby (job,
          run, próba, „ponów: tak|nie”) z do 3 tytułów padniętych testów z logu (i przekroczenia czasu z joba
          „Unit test time”), PR-y w toku, wstrzymane („#N wstrzymany: <powód>”; ORKIESTRACJA_WSTRZYMANE, pisze
          pnpm state --hold), zielone, scalalne i niewstrzymane PR-y od najstarszego. --out: pełny wynik z blokiem
          pnpm status. Na końcu „porzucone”: gałęzie z pracą poza main bez PR-a starsze niż 2 h (na stdout tylko
          < 24 h, ORKIESTRACJA_SWIEZE_H) i z --registry glitche „w naprawie”/„gotowe na gałęzi” bez PR-a, potem
          „zaległe »w PR«”: wpisy „w PR #N”/„w PR (#N”, których PR nie jest otwarty; każda sekcja do 5 linii,
          reszta liczbą, pełna lista w --out. Niczego nie uruchamia ani nie ponawia.
Kody:     0 gotowe (także przy czerwonym CI), 2 zły argument, 6 API GitHuba (stop, na stderr „zostało: <kroki>”).
```

## pnpm night

```text
pnpm night: tryb nocny orkiestratora (19.12): blok zasad nocy w pliku stanu i dziennik nocy do podsumowania.
Składnia: pnpm night [--state <plik>] [--journal <plik>] --night [--agents N] | --log "<tekst>" | --status | --off
Wejście:  plik stanu orkiestratora (--state albo NIGHT_STATE, /root/.claude/stan-orkiestratora.md) i dziennik
          nocy (--journal albo NIGHT_LOG, /root/.claude/noc-dziennik.md); oba poza repo.
Wyjście:  --night wstawia blok <!-- TRYB-NOCNY --> po pierwszej linii stanu (z linią o tablicy kanban; pnpm
          after-merge przy włączonym trybie sam bierze --board) i zaczyna dziennik; --log dopisuje
          „- <czas UTC> <tekst>”; --status: „night: włączony” albo „night: wyłączony”; --off zdejmuje blok,
          wypisuje dziennik i przenosi go do <dziennik>-<data>.md.
Kody:     0 gotowe, 1 --log przy wyłączonym trybie, 2 zły argument albo brak pliku stanu.
```

## pnpm board

```text
pnpm board: tablica kanban orkiestratora liczona z rejestru (Artifact, ArtifactData batch), reguła 19.12.
Składnia: pnpm board [--registry <worktree rejestru>] [--state <katalog>] plan | confirm | version DOC=N...
          pnpm board praca|obejrzyj <id> ["<tytuł>" "<opis>" [G-NNN | ADR-NNNN[:etap] | https://… | etykieta]...]
Wejście:  docs/glitches.md, docs/glitches-archiwum.md i docs/adr z --registry (domyślnie bieżący katalog), otwarte
          PR-y (pnpm status i gh api, repo z ORKIESTRACJA_REPO albo origin), wstrzymane PR-y (ORKIESTRACJA_WSTRZYMANE
          albo /root/.claude/wstrzymane-pr.txt), stan w --state (albo BOARD_STATE, /root/.claude/tablica: sent.json,
          questions.json, prace.json, obejrzyj.json), poza repo.
Karty:    praca = trwa teraz („W toku”), obejrzyj = czeka na oko użytkownika („Weryfikacja”); ten sam <id>
          podmienia wpis, sam <id> bez tytułu go zdejmuje. PR w „Weryfikacji” to PR z pnpm state --hold.
Wyjście:  plan: pliki paczek w <stan>/out, <stan>/plan.json i na stdout „N zapisów w B batch(ach)” z batchami
          JSON albo „tablica aktualna, nic do zapisu”; confirm po udanym batchu zapisuje wersje i hashe
          w sent.json; version DOC=N poprawia wersję po odrzuceniu.
Kody:     0 gotowe, 2 zły argument.
```

## pnpm state

```text
pnpm state: podmienia w pliku stanu orkiestratora linie „- PR-y (…)” i „- Agenci (…)”, dopisuje do dziennika stanu
i prowadzi listę wstrzymanych PR-ów (--hold/--release).
Składnia: pnpm state [--file <plik>] [--journal-file <plik>] [--holds-file <plik>] [--dry-run] [--prs "<tekst>"]
          [--agents "<tekst>"] [--journal "<tekst>"] [--hold <PR> "<powód>"] [--release <PR>]
Wejście:  plik stanu (--file albo ORKIESTRACJA_STAN, /root/.claude/stan-orkiestratora.md) z liniami zaczynającymi
          się od „- PR-y (” i „- Agenci (”; dziennik (--journal-file albo ORKIESTRACJA_DZIENNIK,
          /root/.claude/stan-orkiestratora-dziennik.md); lista wstrzymanych PR-ów (--holds-file albo
          ORKIESTRACJA_WSTRZYMANE, /root/.claude/wstrzymane-pr.txt; linie „PR|powód|data”, brak pliku to pusta
          lista). Co najmniej jedna z --prs, --agents, --journal, --hold, --release.
Wyjście:  --prs i --agents: pierwsza taka linia staje się „- PR-y (DD.MM HH:MM UTC): <tekst>” (Agenci tak samo),
          reszta pliku bez zmian; --journal dopisuje „- DD.MM HH:MM <tekst>” na końcu dziennika. Jedna linia
          na zmianę na stdout; --dry-run tylko ją wypisuje, plików nie rusza. --hold (po NIE PRZYJĘTE) wpisuje
          albo podmienia „<PR>|<powód>|DD.MM HH:MM UTC”: round go nie poda do scalenia, merge-pr i after-merge
          odmówią (kod 10); --release go zdejmuje (handoff robi to sam po pushu), brak wpisu to tylko uwaga.
Kody:     0 gotowe, 2 zły argument, brak pliku albo brak linii do podmiany.
```

## pnpm car:probe

```text
Sondy fizyki auta (rodziny przypadków) na bieżącym drzewie i refie, z werdyktem REGRESJA (ADR-0122 P2).
Użycie: pnpm car:probe <dips|dip|ditch|hump|mirror|save|field|ledge|roof|field64|all>[,…] [--ref origin/main | --no-ref]
  [--quick] [--threads 2] [--work <dir>] [--out <dir | plik.json>] [--list 20] [--bez-pamieci]
Wejście: HEAD to bieżące drzewo ze zmianami, ref idzie do worktree w --work (usuwany); wiersze każdego drzewa
  wracają ze wspólnej pamięci wyników (tools/seki-cache, klucz: drzewo kodu), --bez-pamieci liczy od nowa.
Wyjście: werdykt wobec refu, na rodzinę tabela ref | drzewo i zmienione przypadki; --out <dir> daje
  car-probe.json i car-probe.txt, --out <plik.json> sam JSON.
Kody: 0 bez regresji, 1 regresja, 2 zły argument albo błąd sondy.
```

## pnpm seki-cache

```text
pnpm seki-cache: pokazuje pamięć wyników ciężkich narzędzi (car:probe, reach:equal i lublin:pomiary, hashes:check) i ją czyści.

Składnia: pnpm seki-cache [--narzedzie <nazwa>] [--wyczysc] [--help]
Wejście:  katalog $SEKI_CACHE (domyślnie /tmp/seki-cache; SEKI_CACHE=off wyłącza pamięć), limit $SEKI_CACHE_MB (domyślnie 500 MB).
          Klucz wpisu: narzędzie, drzewo kodu (git, z niezacommitowanymi zmianami dla HEAD), hash plików narzędzia, argumenty.
Wyjście:  na stdout linia na narzędzie: wpisy, rozmiar, wiek najnowszego; z --wyczysc usuwa wpisy (narzędzia albo wszystkie).
          Narzędzia piszą przy trafieniu `baza: z pamięci <klucz 8>`; ich flaga --bez-pamieci liczy od nowa i nadpisuje wpis.
Kody:     0 gotowe, 2 zły argument.
```

## pnpm mutate

```text
Mutacje z listy, każda na czystej kopii commita we własnym worktree, i ich testy (ADR-0122 P3).
Użycie: pnpm mutate <plik-mutacji.json> [--ci [--maszyny 8]] [--po <mutate.json,…>] [--out <katalog>] [--only <nazwa,…>] [--ref HEAD]
  [--no-baseline] [--timeout 900] [--no-lock] [--czesc k/n] [--auto-progi] [--auto-linie] [--base origin/main] [--testy <ścieżki…>] [--lista] [--max <n>]
  --ci: liczą maszyny GitHuba (każda lista dłuższa niż kilka mutacji), w tle, bez kolejki seki-heavy.
  --po: mutacja zgodna w podanym wyniku nie rusza drugi raz, gdy ona, jej plik i testy są takie same („z <sha>” zamiast czasu).
  --auto-progi: stałe NAZWA = liczba z diffu --base...--ref, zmienione albo użyte w zmienionej linii, ×0,5 i ×3 („pada”), --max 20.
  --auto-linie: logika zmienionych linii (warunki, wywołania, argumenty, granice, działania), najwyżej 2 na linię, --max 40, podłączenia
    najpierw; bez tego, co odrzuca kontrola typów; linie shadera (GLSL) tylko policzone. Oba bez pliku mutacji, --lista tylko wypisuje.
Wejście: {"opis", "testy", "mutacje": [{"nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie": "pada|przechodzi"}]}
  (docs/agenci-kroki/dowod.md); bez testy: testy powiązane z plikiem; liczy commit --ref, niezatwierdzone zmiany nie wchodzą.
Wyjście: przebieg bez mutacji (baza), potem tabela pada/przechodzi wobec oczekiwania; mutate.json, mutate.txt i logi w --out
  (domyślnie reports/mutate). Automatyczna, która przechodzi: „próg NAZWA (plik) bez testu z jednej strony: ×0,5|×3”
  albo „plik:linia <było> → <jest> przeżywa”.
Kody: 0 każdy wiersz zgodny (także brak kandydatów i --lista), 1 wiersz niezgodny, 2 zły argument, plik mutacji albo baza lub pierwsza
  mutacja bez wyniku testów (przerwanie z powodem).
```

## pnpm dowod

```text
Dowód testu: testy na kopii commita ze zmianą, potem z plikami --files z bazy, werdykt (ADR-0122 P4).
Użycie: pnpm dowod <test…> --files <ścieżki…> [--base origin/main] [--ref HEAD] [--out <katalog>] [--timeout 900] [--no-lock]
Wejście: testy i pliki zmiany z commita --ref; plik, którego baza nie ma, znika w przebiegu bez zmiany.
Wyjście: oba przebiegi i werdykt „dowód: pada bez zmiany, przechodzi z nią” albo dlaczego nie;
  dowod.json, dowod.txt i logi w --out (domyślnie reports/dowod). Checkout wołającego nietknięty.
Kody: 0 dowód jest, 1 dowodu nie ma, 2 zły argument (brak testu w commicie, --files bez różnicy).
```

## pnpm wt:start

```text
Start pracy agenta w worktree, które utworzył harness (ADR-0122 P13): git fetch, gałąź robocza od bazy, install.
Użycie: pnpm wt:start <gałąź> [--base origin/main] [--log <plik>]
  pnpm install --offline --frozen-lockfile (bez --offline, gdy w magazynie brak pakietów). Bez stash, reset i force.
Wejście:
  <gałąź>         gałąź robocza; gdy jest na origin (runda poprawek), od origin/<gałąź>, inaczej od bazy
  --base <ref>    baza nowej gałęzi: origin/<gałąź> (pobierana fetch) albo sha/ref lokalny; domyślnie origin/main
  --log <plik>    wyjście pnpm install; domyślnie reports/wt-start/install.log (od katalogu głównego worktree)
Wyjście:
  jedna linia: wt: <gałąź> od <sha 8> install ok (12 s) load 2.1
  przy błędzie install: linia z BŁĄD, ścieżka logu i ostatnie 20 linii logu
Kody:
  0 ok; 1 błąd fetch albo install; 2 zły argument, brudne drzewo albo gałąź zajęta w innym worktree;
  3 gałąź istnieje lokalnie i wskazuje inny commit niż oczekiwany (oba sha, nic nie przełącza)
```

## pnpm czekaj

```text
Czeka w jednym wywołaniu na koniec procesu, wzorzec w pliku albo plik w spoczynku i wypisuje ogon pliku z jedną linią wyniku.

Składnia: pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 240] [--tail 30] [--log <plik>] [--cisza 60]

Wejście:
  <pid>          czeka, aż proces się skończy (albo do wzorca --na w jego logu); log to plik, do którego
                 proces pisze stdout (/proc/<pid>/fd/1), albo --log <plik>
  <plik>         z --na: czeka, aż treść pliku pasuje do wzorca (wyrażenie regularne JS, flaga m);
                 bez --na: pliku nie ma, to czeka, aż się pojawi (wynik zapisany na końcu biegu,
                 np. <katalog>/e2e.json z `pnpm e2e --bg --out`); plik jest, to czeka na --cisza s bez zmian
  --limit <s>    najdłuższe czekanie (domyślnie i najwyżej 240: pamięć podręczna agenta żyje 5 min)
  --tail <n>     liczba linii ogona (0: bez ogona)

Wyjście: ogon pliku (dla <x>.json z <x>.txt obok: ogon <x>.txt, czyli tabela podsumowania),
  potem jedna linia, np. `czekaj: koniec po 312 s` albo `czekaj: wzorzec „PASS” po 45 s`.

Kody: 0 koniec albo wzorzec; 4 limit minął (z ogonem): zawołaj jeszcze raz w tej samej turze; 2 zły argument.
```

## pnpm sonda

```text
pnpm sonda: uruchamia sondę symulacji spoza repo (plik .ts ze scratchpadu) z konfiguracją testów sim i zapisuje jej wynik jako JSON.

Składnia: pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600] [--no-lock]
Wejście:  plik sondy z `export default (k) => ({ ... })` (k.out: katalog wyniku, k.nazwa); importy `@seki/core`, `@seki/sim`,
          `@seki/sim/src/...`, pomocniki `@seki/sonda` (tools/sonda/lib.ts). Przebieg przez seki-heavy (bez --no-lock), 2 workery.
Wyjście:  <out>/<nazwa>.json (wynik), <nazwa>.meta.json (czas sondy, klucze), <nazwa>.log (vitest), przy błędzie <nazwa>.blad.txt;
          na stdout jedna linia: klucze najwyższego poziomu, czas. Domyślny --out: katalog pliku sondy.
Kody:     0 wynik zapisany, 1 sonda rzuciła albo przebieg padł (stos albo ogon logu, 20 linii), 2 zły argument, 4 limit czasu.
```

## pnpm adr

```text
Sama sekcja ADR-u albo spis jego nagłówków, z numerami linii źródła (zamiast czytania całego pliku).
Użycie: pnpm adr <numer> [<etap|fragment nagłówka>]   np. pnpm adr 0115 B3c8b2, pnpm adr 122 Etapy
Wejście: docs/adr/<numer>-*.md albo docs/adr/archiwum/<numer>-*.md (numer z zerami albo bez); drugi argument bez wielkości liter.
Wyjście: bez drugiego argumentu „linia: ## nagłówek” dla każdego nagłówka; z nim wiersze tabel,
  których pierwsza komórka to etap, i sekcje (od nagłówka do następnego tego samego poziomu),
  których nagłówek ma etap jako słowo, a gdy żadnego, zawiera fragment; każda po linii „plik:od-do”.
  Ponad 4 pasujące sekcje: ich spis do zawężenia.
Kody: 0 wynik, 1 brak trafienia albo za dużo sekcji, 2 zły argument albo brak ADR-u.
```

## pnpm kod

```text
Spis deklaracji pliku TS z zakresami linii albo jedna deklaracja po nazwie (zamiast cat i szerokiego sed).
Użycie: pnpm kod <plik.ts> [<nazwa|Klasa.metoda>]   np. pnpm kod packages/sim/src/world/police-pursuit.ts afterHerCar
Wejście: plik .ts/.tsx względem bieżącego katalogu; nazwa funkcji, klasy, metody, typu, interfejsu, stałej.
Wyjście: bez nazwy „od-do rodzaj nazwa” (składowe klas wcięte); z nazwą linia „plik:od-do”
  i ponumerowane linie deklaracji (z komentarzem dokumentującym). Ponad 4 trafienia: ich spis do zawężenia.
Kody: 0 wynik, 1 brak trafienia albo za dużo trafień, 2 zły argument albo brak pliku.
```

## pnpm narzedzia

```text
Narzędzia agentów z package.json: lista z opisem, pełna pomoc jednego, ściąga w docs.
Użycie: pnpm narzedzia [<nazwa>] [--zapisz]
Wejście: skrypty root package.json poza pominiętymi (gra, bake i import mapy: tools/narzedzia/src/lista.ts);
  opis każdego to pierwsza linia jego `--help`.
Wyjście: bez nazwy „nazwa  opis” na narzędzie; z nazwą pełna pomoc; --zapisz przepisuje
  docs/agenci-kroki/narzedzia.md (pomoc wszystkich, jak sprawdza test tools/code-health).
Kody: 0 gotowe, 1 narzędzie bez poprawnej pomocy (lista i --zapisz wypisują które), 2 nieznana nazwa.
```

## python3 -I tools/brief/brief.py

```text
Składa brief agenta ze stałych sekcji (zasady, bramki, oddanie, „nie kończ”, budżet startu roli) i pól zadania z JSON-a (ADR-0122 P19).

Składnia: python3 -I tools/brief/brief.py <rola> <pola.json> [--out <plik>]
Wejście: rola to plik .claude/agents/<rola>.md z linią „Budżet startu: N tys.”; pola.json (UTF-8):
  wymagane: tytul, zadanie (prefiks plików w scratchpadzie), scratchpad (pełna ścieżka), cel (tekst albo lista);
  autor i weryfikator: galaz; autor: kolizje (wynik `git merge-tree` gałęzi bazowej z każdym otwartym PR-em,
  który dotyka tych samych plików, albo „brak”; lekcja 20.12); glitch-fixer: paczka (ID glitchy zlecenia
  i co je łączy albo „sam: <wynik `rej.py paczka G-NNN`>”; decyzja 22.12); opcjonalne: baza (origin/main), wejscia, warunki, uwagi, narzedzia, sprawdz,
  zasady (odstępstwa), limit_plikow (25).
  Role: autor (feature-builder, glitch-fixer, lublin-rozrost), weryfikator (change-verifier), pozostałe tylko czytają.
Wyjście: brief w Markdownie na stdout albo do --out (wtedy na stdout tylko ścieżka).
Kody: 0 brief gotowy; 2 rola bez definicji albo bez budżetu, brak pola, zły JSON albo złe argumenty.
```

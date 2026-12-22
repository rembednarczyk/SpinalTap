# ADR-0122: Procedury zamiast tokenów: pomiary, mutacje, dowód i obsługa PR-ów jako narzędzia

Status: Zamknięty (22.12); wcześniej: przyjęty (12.12, polecenie użytkownika: „Spisz wszystkie punkty jako ADR i od razu rozdaj agentom”). Uzupełnia ADR-0121 (kontekst agentów) i OPT-1..4 z `docs/decyzje.md` (`pnpm gates`, `pnpm car:probe`, `pnpm tiles:measure`).

## Kontekst

Agenci i weryfikatorzy powtarzają te same czynności poleceniami pisanymi od nowa, a wyniki przepisują do raportów. Z sesji 12.12 (B3c8a–b2, E2, E4 ADR-0120):

- Lublin: autor i weryfikator osobno puszczają `reach:equal`, `ring:edge`, `tiles:measure`, pomiar sterty w node i skan; pomiar sterty jest za każdym razem nowym skryptem.
- Auta: `car:probe` z kilkoma rodzinami (`dips`, `field`, `ledge`, `save`, `mirror`) i ręczne zestawienie liczb wobec main.
- Mutacje: każdy autor i weryfikator pisze skrypt mutacji (`b3c8b2/mutate.py`, sondy v1667, v1669, v1668b), przywraca pliki `git checkout --` i liczy czerwone testy.
- Dowód „pada bez poprawki”: weryfikator przywraca pliki z main i puszcza test ręcznie.
- Orkiestrator po raporcie: scalenie main ze stopką, `rej.py index`, push, PR z szablonu, subskrypcja; po weryfikacji: CI, merge, sprzątanie worktree i gałęzi.
- Sonda `pnpm kontekst` puszczana ręcznie po każdym agencie.
- Mikrobenchmarki gorących pamięci (v1667, v1669) pisane od nowa przez weryfikatorów.

Każda z tych czynności daje ten sam wynik przy tych samych wejściach, więc może być procedurą: skrypt liczy, agent czyta tabelę.

## Decyzja

Siedem narzędzi, każde z testem w `tools/<nazwa>/test`, wynik w JSON i krótkiej tabeli tekstowej, katalog wyjścia przez `--out` (domyślnie w scratchpadzie wywołującego). Agent i weryfikator czytają tabelę, nie odtwarzają pomiaru; weryfikator puszcza narzędzie sam tylko wtedy, gdy wątpi w wynik autora.

- **P1 `pnpm lublin:pomiary --ref <ref>`** (`tools/review-probes`): `reach:equal`, `ring:edge`, `tiles:measure`, sterta w node na drodze start -> wschód nabrzeża (z `release` i bez, mediana z 2 przebiegów), skan; jedna tabela HEAD wobec `ref`.
- **P2 `pnpm car:probe all --ref <ref>`** (`tools/car-probes`): wszystkie rodziny naraz, tabela różnic (przewrotki, skoki, pary lustrzane, zapis co do bitu, podłoga w bloku) i flaga przy każdej regresji.
- **P3 `pnpm mutate <plik-mutacji>`** (`tools/dowod`): lista mutacji w pliku (plik, dokładny tekst, zamiana, testy, oczekiwanie `pada`), każda na czystej kopii w osobnym worktree, wynik pada/przechodzi; pliki źródłowe nigdy nie zostają zmienione. Autor dołącza plik mutacji do PR (`docs/mutacje/<PR albo gałąź>.json` albo scratchpad).
- **P4 `pnpm dowod <test...> --base origin/main --files <ścieżki>`** (`tools/dowod`): testy na HEAD i z plikami przywróconymi z `base`; wynik „pada bez zmiany, przechodzi z nią” albo nie.
- **P5 `tools/orkiestracja/oddaj.sh` i `scal.sh`**: `oddaj <worktree> <tytuł> <plik-opisu>` scala main ze stopką z CLAUDE.md, puszcza `rej.py index`, pushuje i otwiera PR przez `gh api` REST; `scal <PR>` sprawdza CI na bieżącym head (wszystko success albo skipped), sprawdza, czy main ruszył w sim, engine, app od scalenia, scala squash z pełnym sha, usuwa worktree i gałęzie. Żaden skrypt nie robi force-push, amend ani `--no-verify`.
- **P6 hook sondy kontekstu**: po zakończeniu agenta (`SubagentStop` w `.claude/settings.json`) `tools/kontekst` dopisuje jedną linię (agent, czytane na starcie, budżet, flagi) do pliku w `~/.claude/` (poza repo); błąd sondy nie blokuje. Dopisek 12.12: sesja orkiestratora startuje z `/home/user`, więc ustawienia projektu się nie wczytują i hook nie działał; ten sam hook jest w ustawieniach użytkownika (`/root/.claude/settings.json`) z bezwzględną ścieżką do kopii głównej repo i pomija się, gdy projektem jest SpinalTap. Kopia główna (`/home/user/SpinalTap`) stoi na `origin/main`, żeby `hook.py` w niej był.
- **P7 `pnpm bench:memo`** (`tools/bench-ab`): mikrobenchmarki gorących pamięci treści (`perChunk`, komórki, `CROWD_CHUNKS`, `WORLD_STREET_PROPS`, leniwe punkty, `footGroundAt`, `furnitureNear`) HEAD wobec `ref`, mediana z 5 przebiegów, tabela ns na wywołanie.
- **P8 czas ciężkich przebiegów** (`tools/heavy.sh`, dopisek 12.12, decyzja użytkownika): (a) zamek `seki-heavy` zapisuje do `/tmp/seki-heavy-wait.log` drugą linię po zakończeniu zadania (`ran=<s> rc=<kod>`), obok linii startu z `wait=`; kod 200 z polecenia zamieniany na 201, bo 200 oznacza dla pętli zajęte miejsce. Kopię poza repo (`/home/user/bin/seki-heavy`) orkiestrator podmienia po scaleniu. (b) Po dniu pomiaru: pamięć wyników dla przebiegów powtarzanych na tym samym kodzie (`pnpm build`, kontrola hashy, bazy `car:probe --ref` dla jednego sha main), tylko jeśli pomiar pokaże, że zjadają znaczną część czasu; decyzja na liczbach, osobnym PR-em z testem. **(b) wykonane w E14** (P22, `tools/seki-cache`): klucz po drzewie kodu, nie po commicie; na dzienniku 12.12 trafiłoby 8 z 32 przebiegów tych narzędzi (ok. 380 s z 2940 s); `pnpm build` poza P22, bez pamięci.
- **Druga runda (dopisek 12.12, decyzja użytkownika: wszystkie cztery propozycje).** Analiza 531 transkryptów agentów i głównej sesji (7,48 G tokenów kontekstu; orkiestrator 16,6 tys. tur, średnio 385 tys. na turę) pokazała, że najwięcej zjada kontekst orkiestratora przy czekaniu na CI i orientacji w stanie, a u agentów czytanie źródeł narzędzi, grep po ID w rejestrach, czytanie całego ADR-0115 i start worktree:
  - **P9 `pnpm ci:czekaj <PR|sha> [--bg] [--limit 3600] [--out <plik>]`** (`tools/orkiestracja`): czeka, aż wszystkie check-runy są `completed`; jedna linia (`ci: PR #N sha <sha> zielone 23/23` albo `ci: CZERWONE 2/23: <nazwy>`) i do 30 linii pierwszych błędów z logów padniętych jobów; kody 0 zielone, 3 czerwone, 4 limit. Dowód: 698 wywołań CI, 1304 odczyty powiadomień u orkiestratora, 1009 odpytań w 244 weryfikatorach.
  - **P10 `pnpm stan [--zapisz <plik>]`** (`tools/orkiestracja`): tabela otwartych PR-ów (numer, gałąź, head, CI, mergeable), worktree (gałąź, ahead/behind wobec main, lock), 5 najnowszych raportów w scratchpadzie; `--zapisz` podmienia tylko blok `<!-- auto -->…<!-- /auto -->` w pliku stanu. Dowód: 930 wywołań git do orientacji, 639 edycji pliku stanu.
  - **P11 `--help` w każdym narzędziu i `pnpm narzedzia [nazwa]`**: jednolita pomoc (składnia, wejście, wyjście, kody) i generowana ściąga `docs/agenci-kroki/narzedzia.md`; test w `tools/code-health`, że każdy skrypt narzędzia z `package.json` odpowiada na `--help` kodem 0. Dowód: 255 agentów czytało źródła narzędzi (974 wywołania).
  - **P12 `rej.py show G-NNN|T-NNN [--pola …]` i `pnpm adr <numer> <etap|nagłówek>`**: sam wpis rejestru albo sama sekcja ADR z numerami linii źródła. Dowód: grep po ID w 322 agentach, ADR-0115 (667 KB) czytany przez 97 agentów.
  - **P13 `pnpm wt:start <gałąź> [--base origin/main]`**: fetch, gałąź, `pnpm install --offline --frozen-lockfile` do pliku, jedna linia (`wt: <gałąź> od <sha> install ok (12 s) load 2.1`), kod 1 z ogonem logu przy błędzie. Dowód: 437 agentów, 746 wywołań na starcie, install w 490 agentach.
- **Trzecia runda (dopisek 12.12, decyzja użytkownika: „od razu dorzuć tych kandydatów do pracy”).** Pozostałe kandydatury z tej samej analizy:
  - **P14 `pnpm sonda <plik.ts> [--out <katalog>]`** (`tools/sonda`): uruchamia sondę ze scratchpadu z konfiguracją repo, aliasami pakietów, przez `seki-heavy` i z 2 workerami, wynik JSON do `--out`; biblioteka `tools/sonda/lib.ts` z pomocnikami powtarzanymi w sondach (symulacja w punkcie mapy, nowe auto, jazda, teleport gracza, zrzut stanu do JSON). Sondy nie trafiają do katalogów testów repo. Dowód: 5916 skryptów pisanych od nowa w 500 agentach, 165 agentów wkładało sondy do testów repo, 61 pisało własny `vitest.config`.
  - **P15 `pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 600] [--tail 30]`**: jedno wywołanie czekania z kodem wyjścia i ogonem logu. Dowód: 674 ponowne odpytania zaraz po poprzednim w 224 agentach.
  - **P16 `pnpm changelog:nowy <slug> "<linia>"`**: plik w `changelog.d/` z datą w nazwie i sprawdzeniem formatu (bez myślnika em, z ID). Dowód: 214 agentów, 557 wywołań.
  - **P17 podsumowanie e2e** (`tools/e2e.sh --bg --out <katalog>`): tabela jak w `gates` (spec, wynik, czas, load average na starcie i końcu). Dowód: 126 agentów, 1029 wywołań e2e, `uptime` w 399 agentach.
  - **P18 `pnpm map:przelicz`**: `osm:build`, `map:bake:terrain`, `osm:props`, `map:bake`, `bake-fixpoint` i test tablic w tej kolejności, jedna tabela. Dowód: 53 agentów, 164 wywołania.
  - **P19 `tools/brief/brief.py <rola> <pola.json>`**: brief ze stałych sekcji (zasady, bramki, oddanie) i pól zadania. Zysk mały (stałe akapity to ok. 9% treści), ale briefy przestają się rozjeżdżać.
- **Czas slotów `seki-heavy` (dopisek 12.12, decyzja użytkownika: „zleć 2-4, pełny sim tylko w CI też”).** Pomiar P8 (a) od 20:24Z: 90 przebiegów, 237 min pracy w 195 min zegara przy 2 slotach, czekanie łącznie 142 min (10 razy ponad 5 min, najdłużej 18 min), 4 rdzenie przy obciążeniu ok. 5. Slotów nie poszerzamy (ograniczeniem jest procesor). Zamiast tego:
  - **P20 pełne testy pakietów tylko w CI:** `pnpm gates` bez `test:rerun` domyślnie, pełny przebieg z `--pelne`; `CLAUDE.md` „Definition of Done” i `docs/agenci-kroki/bramki.md`. Zysk: pełny `sim` to 4 przebiegi i 79 min z 237.
  - **P21 `mutate` na testach powiązanych** z mutowanym plikiem (gdy plik mutacji nie podaje testów) i szybkie przerwanie przy błędzie konfiguracji (pierwsza mutacja bez wyniku testów kończy całość kodem 2). Dowód: 3 przebiegi, 42 min, 2 padnięte.
  - **P22 pamięć wyników per sha (to jest P8 (b)):** bazy `--ref` w `car:probe`, `lublin:pomiary`, `bench:memo`/`bench:ab` i wynik `hashes:check` zapisane per sha (katalog poza repo, np. `/tmp/seki-cache/<narzędzie>/<sha>`) i brane z pamięci przy tym samym sha i tej samej wersji narzędzia. Dowód: 12 kontroli hashy, 4 `car:probe all` i 4 `bench:ab` liczyły od nowa bazę tego samego main.
  - **Limit agentów z ciężkimi przebiegami 3–4 naraz** (`.claude/agents/orchestrator.md`, „Zasady twarde”).
- **Zmiany w sposobie pracy (bez narzędzi, decyzja użytkownika 12.12):** orkiestrator nie puszcza testów, skanu, pomiarów ani sond sam (`.claude/agents/orchestrator.md`, „Zasady twarde”); agenci edytują pliki narzędziem Edit, nie heredokiem Pythona (`docs/agenci-zasady.md`).
- **Zmiana 17.12 (decyzja użytkownika 17.12, „Oszczędność tokenów orkiestratora” w `docs/decyzje.md`: „zmień wszystkie nazwy skryptów na angielskie”).** Skrypty `tools/orkiestracja` mają angielskie nazwy: `oddaj.sh` to `handoff.sh` (`pnpm handoff`), `scal.sh` to `merge-pr.sh` (`pnpm merge-pr`), `stan.sh` to `status.sh` (`pnpm status`), `ci-czekaj.sh` to `ci-wait.sh` (`pnpm ci:wait`), `wspolne.sh` to `common.sh`; prefiks linii wyniku idzie za nazwą (`handoff:`, `merge-pr:`, `status:`), komunikaty zostają po polsku. Opis P5, P9 i P10 wyżej zostaje pod starymi nazwami. Dochodzą dwa skrypty: **P23 `pnpm registry-commit "<opis>"`** (commit i push gałęzi rejestru po `rej.py` z indeksem z HEAD, wynik `sha G-NNNN` z następnym wolnym numerem) i **P24 `pnpm after-merge <PR> <worktree> [G-NNN…]`** (`merge-pr`, archiwizacja glitchy PR-a w gałęzi rejestru, lista otwartych PR-ów do odświeżenia main z gotową komendą `handoff`). Użycie: `docs/agenci-kroki/orkiestracja.md`.

## Etapy

Każdy osobnym PR-em, równolegle (pliki rozłączne poza `package.json`: przy konflikcie scalenie main i ponowne bramki).

| Etap | Narzędzie | Pakiet | Właściciel |
|---|---|---|---|
| E1 | P1 (`docs/agenci-kroki/lublin-pomiary.md`) | `tools/review-probes` | feature-builder |
| E2 | P2 | `tools/car-probes` (werdykt `src/verdict.ts`; kiedy wołać: `docs/agenci-kroki/car-probe.md`) | feature-builder |
| E3 | P3 + P4 | `tools/dowod` (nowy); użycie: `docs/agenci-kroki/dowod.md` | feature-builder |
| E4 | P5 + P6 | `tools/orkiestracja` (nowy), `.claude/settings.json`; użycie: `docs/agenci-kroki/orkiestracja.md` | feature-builder |
| E5 | P7 | `tools/bench-ab` (`docs/agenci-kroki/bench-memo.md`) | feature-builder |
| E6 | P8 (a), potem (b) po pomiarze | `tools/heavy.sh` | orkiestrator (a), feature-builder (b) |
| E7 | P9 + P10 | `tools/orkiestracja` (`ci-czekaj.sh`, `stan.sh`, wspólny odczyt check-runów `check_runs` w `wspolne.sh`); użycie: `docs/agenci-kroki/orkiestracja.md`, sekcje „Czekanie na CI” i „Orientacja” | feature-builder |
| E8 | P11 + P12 | wszystkie `tools/*` (pomoc), `tools/code-health` (test), `tools/rejestry`, nowe `tools/adr`, `tools/narzedzia`; ściąga `docs/agenci-kroki/narzedzia.md` (generowana, `pnpm narzedzia --zapisz`), użycie `rej.py show`: `docs/agenci-kroki/rejestry.md` | feature-builder |
| E9 | P13 | `tools/wt-start` (nowy); użycie: `docs/agenci-kroki/wt-start.md` | feature-builder |
| E10 | P14 | `tools/sonda` (nowy, biblioteka `lib.ts`); użycie: `docs/agenci-kroki/sonda.md` | feature-builder |
| E11 | P15 + P17 | `tools/czekaj` (nowy), `tools/e2e.sh`; użycie: `docs/agenci-kroki/czekaj.md` | feature-builder |
| E12 | P16 + P18 + P19 | `tools/changelog` (`nowy.mjs`, użycie: `changelog.d/README.md`), `tools/map-przelicz` (nowy; użycie: `docs/agenci-kroki/map-przelicz.md`), `tools/brief` (nowy; użycie: `.claude/agents/orchestrator.md`, „Szablon briefu”); mutacje miary: `docs/mutacje/adr0122-e12.json` | feature-builder |
| E13 | P20 + P21 | `tools/gates` (`--pelne`; `docs/agenci-kroki/bramki.md`), `tools/dowod` (testy powiązane, przerwanie kodem 2; `docs/agenci-kroki/dowod.md`), `tools/test-related/src/select.ts` | feature-builder |
| E14 | P22 (P8 (b)) | `tools/seki-cache` (nowy), `tools/car-probes`, `tools/review-probes`, `tools/hashes`; `tools/bench-ab` bez pamięci (czasy); użycie: `docs/agenci-kroki/pomiary.md` | feature-builder, po zwolnieniu slotu ciężkiego |
| E15 | zmiana 17.12, P23 + P24 | `tools/orkiestracja` (nazwy angielskie, `registry-commit.sh`, `after-merge.sh`); użycie: `docs/agenci-kroki/orkiestracja.md` | feature-builder |

Po scaleniu każdego etapu: wpis w `docs/agenci-kroki/` (kiedy wołać narzędzie) i zmiana briefów orkiestratora (`.claude/agents/orchestrator.md`, „Szablon briefu”: zamiast list komend jedno narzędzie).

## Konsekwencje

- Weryfikator czyta tabelę autora i puszcza tylko to, w co wątpi; raporty krótsze (liczby w JSON, nie w treści).
- Narzędzia mają testy, więc zmiana miary jest zmianą kodu z PR-em, nie cichą zmianą skryptu w scratchpadzie.
- Koszt: czas maszyny bez zmian albo mniejszy (jeden przebieg zamiast dwóch); tokeny agentów niższe o czytanie wyników poleceń i pisanie skryptów.
- Ryzyko: narzędzie z błędem daje fałszywą zieleń wszystkim naraz. Dlatego każde ma test, który pada przy zepsutej mierze (np. mutacja, która nie pada, musi dać `przechodzi`).

## Zamknięcie 22.12

Decyzja użytkownika 22.12 (zgoda na rekomendacje przeglądu ADR-ów): do archiwum. Narzędzia E1–E15 są w main. Opis użycia: `docs/agenci-kroki/narzedzia.md`.

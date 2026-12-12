# ADR-0122: Procedury zamiast tokenów: pomiary, mutacje, dowód i obsługa PR-ów jako narzędzia

Status: Przyjęty (12.12, polecenie użytkownika: „Spisz wszystkie punkty jako ADR i od razu rozdaj agentom”). Uzupełnia ADR-0121 (kontekst agentów) i OPT-1..4 z `docs/decyzje.md` (`pnpm gates`, `pnpm car:probe`, `pnpm tiles:measure`).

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
- **P6 hook sondy kontekstu**: po zakończeniu agenta (`SubagentStop` w `.claude/settings.json`) `tools/kontekst` dopisuje jedną linię (agent, czytane na starcie, budżet, flagi) do pliku w `~/.claude/` (poza repo); błąd sondy nie blokuje.
- **P7 `pnpm bench:memo`** (`tools/bench-ab`): mikrobenchmarki gorących pamięci treści (`perChunk`, komórki, `CROWD_CHUNKS`, `WORLD_STREET_PROPS`, leniwe punkty, `footGroundAt`, `furnitureNear`) HEAD wobec `ref`, mediana z 5 przebiegów, tabela ns na wywołanie.
- **P8 czas ciężkich przebiegów** (`tools/heavy.sh`, dopisek 12.12, decyzja użytkownika): (a) zamek `seki-heavy` zapisuje do `/tmp/seki-heavy-wait.log` drugą linię po zakończeniu zadania (`ran=<s> rc=<kod>`), obok linii startu z `wait=`; kod 200 z polecenia zamieniany na 201, bo 200 oznacza dla pętli zajęte miejsce. Kopię poza repo (`/home/user/bin/seki-heavy`) orkiestrator podmienia po scaleniu. (b) Po dniu pomiaru: pamięć wyników dla przebiegów powtarzanych na tym samym kodzie (`pnpm build`, kontrola hashy, bazy `car:probe --ref` dla jednego sha main), tylko jeśli pomiar pokaże, że zjadają znaczną część czasu; decyzja na liczbach, osobnym PR-em z testem.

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

Po scaleniu każdego etapu: wpis w `docs/agenci-kroki/` (kiedy wołać narzędzie) i zmiana briefów orkiestratora (`.claude/agents/orchestrator.md`, „Szablon briefu”: zamiast list komend jedno narzędzie).

## Konsekwencje

- Weryfikator czyta tabelę autora i puszcza tylko to, w co wątpi; raporty krótsze (liczby w JSON, nie w treści).
- Narzędzia mają testy, więc zmiana miary jest zmianą kodu z PR-em, nie cichą zmianą skryptu w scratchpadzie.
- Koszt: czas maszyny bez zmian albo mniejszy (jeden przebieg zamiast dwóch); tokeny agentów niższe o czytanie wyników poleceń i pisanie skryptów.
- Ryzyko: narzędzie z błędem daje fałszywą zieleń wszystkim naraz. Dlatego każde ma test, który pada przy zepsutej mierze (np. mutacja, która nie pada, musi dać `przechodzi`).

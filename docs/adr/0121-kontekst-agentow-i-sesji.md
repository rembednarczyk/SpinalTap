# ADR-0121: Kontekst agentów i głównej sesji: kontrakty wejść, budżet startu, indeksy generowane i mapa systemu (ICM)

Status: Przyjęty (12.12, odpowiedź użytkownika „1-9 przyjęty”: wszystkie pytania według rekomendacji). Prośba użytkownika 12.12: „przygotuj ADR z pomiarem”.

Przyjęte: 1 (a) indeks `rej.py index`, 2 (b) historia wpisów bez limitu, 3 (a) budżety startu 20/30/40 tys., 4 (a) raport agenta do 2,5 tys. znaków, 5 (a) pilot System map dla ADR-0120, 6 (a) `tools/kontekst`, 7 (a) CLAUDE.md do 4 KB z testem rozmiaru, 8 (a) nowa główna sesja po scaleniu otwartych PR-ów, wyczyszczenie listy zadań i odłączenie drugiego repozytorium (robi użytkownik), 9 (a) kolejność etapów E1 (b), E2 (e), E3 (d), E4 (c), E5 (a). Uzupełnia decyzję 12.12 o tańszych przeglądach i pracy autora (OPT-1..4 w `docs/decyzje.md`: `pnpm gates` i reguły czekania, `pnpm car:probe`, `pnpm tiles:measure` z mapą kodu toru, limit ok. 25 plików). Zmienia tylko dokumentację i zasady pracy; kod gry bez zmian. Etapy niżej idą osobnymi PR-ami.

## Kontekst

### Jak mierzono

- **Źródło.** Transkrypty sesji: plik każdego agenta (`usage` każdej odpowiedzi API, wywołania narzędzi i rozmiary ich wyników) i transkrypt głównej sesji, czytany strumieniowo.
- **Okno.** Agenci uruchomieni od 9.12 00:00Z do 12.12 10:36Z: 189 agentów, bez agenta tego ADR-u. Główna sesja od 9.12 00:00Z do 12.12 10:45Z. W dniach 7–8.12 nie było agentów.
- **Tokeny przetworzone** to suma input, cache_creation, cache_read i output każdej odpowiedzi API, liczonej raz po `message.id`. **Po wagach** to input + 1,25·cache_creation + 0,1·cache_read + 5·output, czyli koszt względny.
- **Koszt skumulowany.** Wynik narzędzia zostaje w kontekście do końca agenta albo do kompakcji, więc każda późniejsza tura czyta go znowu z cache. Koszt skumulowany to tokeny wyniku razy liczba późniejszych tur. U agentów skumulowane wyniki narzędzi dają 1176 mln, czyli 54% ich `cache_read`. Kontekst pierwszej tury razy liczba tur daje 15%, a własne wyjście asystenta (myślenie, polecenia, treść `Write`) 27%.
- **Przelicznik znaków na tokeny** pochodzi z `usage`. Dla tur z jednym wynikiem narzędzia od 8000 znaków przyrost kontekstu do następnej tury, pomniejszony o wyjście, daje (n = 2575) medianę 2,0 znaku na token:
  - polskie dokumenty 1,58 (n = 624, p25–p75 1,43–1,90);
  - kod czytany przez `Read` z numerami linii 2,20 (n = 733);
  - wyjście poleceń 2,01 (n = 608);
  - w głównej sesji `ReadNotifications` (angielski, JSON) 3,03 (n = 905).

  Regresja kontekstu pierwszej tury agenta względem długości briefu daje 1,43–1,87 znaku na token. Dalej liczę polski tekst jako 1,6 znaku na token (ok. bajty/1,65), angielski jako 3,0, a wyniki poleceń jako 2,0–2,1. Niepewność przelicznika to ok. ±20%.
- **Skrypty** leżą poza repo, w scratchpadzie sesji. Etap E2 przenosi je do `tools/`.

### Ile i kto

Razem 3018 mln tokenów przetworzonych: agenci 2264 mln (75%), główna sesja 754 mln (25%). Z cache czytane jest 95,6% tokenów agentów i 98,9% tokenów głównej sesji.

| Typ agenta | Agentów | Razem, mln | Mediana na agenta, mln | p90, mln | Po wagach, mln | Mediana tur | p90 tur | Mediana max kontekstu, tys. |
|---|---|---|---|---|---|---|---|---|
| lublin-rozrost | 29 | 1064 | 35,8 | 61,1 | 168 | 188 | 305 | 365 |
| glitch-fixer | 43 | 751 | 15,2 | 32,7 | 132 | 96 | 174 | 218 |
| change-verifier | 81 | 294 | 3,1 | 6,1 | 58 | 38 | 57 | 112 |
| topography-curator | 29 | 90 | 2,8 | 6,1 | 17 | 31 | 55 | 114 |
| feature-builder | 6 | 63 | 10,9 | 19,6 | 13 | 78 | 114 | 204 |
| glitch-hunter | 1 | 2,6 | 2,6 | 2,6 | 0,5 | 35 | 35 | 103 |

Na zadanie liczę wszystkich jego agentów, czyli autora, weryfikatorów i kuratora:

| Rodzaj zadania | Zadań | Razem, mln | Mediana na zadanie, mln | p90, mln |
|---|---|---|---|---|
| krok Lublina (B3c…) | 25 | 1215 | 41,5 | 71,9 |
| glitch (G-…) | 48 | 889 | 14,6 | 40,9 |
| inne (OPT, ADR, procesy) | 29 | 160 | 3,7 | 14,8 |

Najdroższe zadania: B3c6d1e (12 agentów, 241,5 mln), B3c6d3 (84,9 mln), B3c6d1 (71,9 mln), B3c6d3b (63,9 mln). Najdroższe glitche: G-1213 (50,7 mln) i G-1230 (49,5 mln).

### Skąd kontekst agentów

Wyniki narzędzi według źródła, w tokenach. Odsetek liczę od wszystkich tokenów agentów (2264 mln).

| Źródło | Wywołań | Jednorazowo, mln | Skumulowanie, mln | % tokenów agentów |
|---|---|---|---|---|
| kod `packages/sim/src` (Read, grep, sed) | 1788 | 3,87 | 292,5 | 12,9 |
| scratchpad (briefy, raporty poprzednich rund, wyniki sond) | 1114 | 2,69 | 179,7 | 7,9 |
| wyjście bramek i testów | 3702 | 2,00 | 104,7 | 4,6 |
| git (diff, show, log) | 1371 | 2,22 | 98,6 | 4,4 |
| testy `packages/sim/test` | 612 | 1,22 | 78,3 | 3,5 |
| logi czytane `cat`, `tail`, `grep` | 1207 | 1,00 | 47,2 | 2,1 |
| ADR-0115 (608 KB) | 163 | 0,54 | 46,1 | 2,0 |
| pełne wyniki zapisane przez harness (`tool-results`) | 33 | 0,55 | 42,2 | 1,9 |
| `docs/agenci-zasady.md` | 117 | 0,68 | 30,4 | 1,3 |
| `docs/backlog.md` | 34 | 0,11 | 7,7 | 0,34 |
| `docs/glitches.md` | 50 | 0,08 | 6,3 | 0,28 |
| `rej.py` | 156 | 0,13 | 4,1 | 0,18 |
| `docs/glitches-archiwum.md` | 14 | 0,03 | 2,8 | 0,12 |
| `docs/topografia.md` | 16 | 0,04 | 1,5 | 0,07 |
| `.claude/agents/*` (czytane narzędziem) | 10 | 0,03 | 1,3 | 0,06 |
| `docs/decyzje.md` | 0 | 0 | 0 | 0 |

Rejestry (`glitches`, `backlog`, `topografia`, `decyzje` i archiwa) to razem 0,8% tokenów agentów, bo agenci czytają je grepem po ID.

Do tego każda tura agenta niesie stałą część, którą wstrzykuje harness. Kontekst pierwszej tury ma medianę 25–28 tys. tokenów:
- instrukcje: 17,0 tys. znaków, czyli CLAUDE.md tego repo (8,9 tys. znaków, ok. 5,6 tys. tokenów) i CLAUDE.md drugiego repozytorium z katalogu domowego (7,8 tys. znaków, ok. 4,9 tys. tokenów);
- lista umiejętności: 20,5 tys. znaków, ok. 6,8 tys. tokenów. To 37 pozycji, w tym 3 umiejętności drugiego repozytorium i kilkanaście niezwiązanych z projektem;
- opis środowiska: 3,1 tys. znaków;
- definicja agenta: 1,5–4,4 tys. tokenów;
- reszta to prompt systemowy i definicje narzędzi.

W oknie było 14 882 tur agentów i 3082 tury głównej sesji. CLAUDE.md tego repo kosztuje w nich ok. 100 mln tokenów (3,3% wszystkich), a CLAUDE.md drugiego repozytorium ok. 88 mln (2,9%).

### Faza startu

Faza startu trwa do pierwszej edycji pliku w repo, pierwszego uruchomienia testu albo bramki, albo pierwszej sondy. „Czytane na starcie” to kontekst w tej chwili minus kontekst pierwszej tury, czyli to, co agent sam dołożył. Ostatnia kolumna mówi, ile tokenów agenta kosztuje dalsze niesienie tej części przez kolejne tury.

| Typ | Agentów | Mediana tur startu | Tokeny startu (mediana, % agenta) | Czytane na starcie, mediana / p90, tys. | Udział niesienia w tokenach agenta, mediana |
|---|---|---|---|---|---|
| lublin-rozrost | 29 | 12 | 0,64 mln (2,3%) | 82 / 144 | 23% |
| change-verifier | 81 | 8 | 0,36 mln (11,4%) | 35 / 58 | 33% |
| glitch-fixer | 43 | 9 | 0,46 mln (2,9%) | 42 / 67 | 27% |
| topography-curator | 23 | 6 | 0,29 mln (9,5%) | 36 / 68 | 32% |
| feature-builder | 6 | 3 | 0,10 mln (1,0%) | 18 / 121 | 18% |

Sam start jest tani. Drogie jest to, co agent wtedy wczytuje, bo niesie to do końca pracy: 23–33% tokenów agenta. Skład wyników narzędzi przed pierwszą pracą (183 agenty, średnio 39 tys. tokenów na agenta):
- scratchpad: 23% (9,1 tys. na agenta; brief i raporty poprzednich rund);
- kod `sim/src`: 21% (8,3 tys.);
- `docs/agenci-zasady.md`: 9% (3,6 tys.);
- `tool-results`: 7%;
- git diff i show: 7%;
- `sim/test`: 4%;
- ADR-0115: 3%;
- każdy rejestr poniżej 1% (backlog 0,9%, glitches 0,7%).

Budżet ICM to ok. 8 tys. tokenów na krok. U nas sam harness daje 25–28 tys., zanim agent cokolwiek przeczyta.

### Główna sesja

- **Skala.** 3082 tury, 754 mln tokenów, 20 kompakcji (co 156 tur, rozrzut 100–187). Średni kontekst na turę to 244 tys. tokenów.
- **Kompakcja.** Przed kompakcją kontekst ma medianę 367 tys. tokenów. Pierwsza tura po niej ma 129 tys. (rozrzut 119–133), choć `postTokens` w metadanych podaje 28 tys. Ta podstawa razem z liczbą tur odcinka daje 391 mln, czyli 52% `cache_read` głównej sesji. Skład pierwszej tury po kompakcji, ze znaków w transkrypcie i przelicznika językowego:
  - prompt systemowy: 36,1 tys. znaków, ok. 12 tys. tokenów;
  - umiejętności wywołane kiedyś w sesji (`claude-api`, `update-config`, `loop`), wstrzykiwane po każdej kompakcji: 47,2 tys. znaków, ok. 15,7 tys.;
  - oba CLAUDE.md: ok. 10,6 tys.;
  - streszczenie: ok. 9,8 tys.;
  - lista umiejętności: ok. 6,8 tys.;
  - lista typów agentów, w tym agenci drugiego repozytorium: ok. 5,1 tys.;
  - instrukcje MCP i narzędzia odroczone: ok. 4 tys.;
  - hook stanu: ok. 1,5 tys.;
  - reszta, ok. 60 tys., to definicje narzędzi. Liczę ją jako różnicę, bo transkrypt ich nie zawiera. Po kompakcji wraca 45 odkrytych narzędzi, w tym 10 ElevenLabs, 5 Render i 4 Google Drive.
- **Hook SessionStart.** Od 6.12 plik stanu (111–145 KB) przekraczał limit harnessu dla wyjścia hooka. Harness zapisywał go do pliku, a do kontekstu trafiał podgląd 2,3 KB. Tak było przy 27 kompakcjach od 6.12, z czego 20 w oknie. Do 5.12 plik (do 8,3 KB) wchodził w całości. Podział z 12.12 (145 KB → 5 KB) nie zmniejsza więc tokenów na kompakcję. Plik 5 KB wchodzi w całości (ok. 3,2 tys. tokenów zamiast podglądu ok. 1,5 tys.), co daje +1,7 tys. tokenów razy 156 tur, czyli ok. +0,27 mln na odcinek (0,04% głównej sesji). Zysk jest gdzie indziej: po kompakcji orkiestrator widzi cały stan, a wcześniej widział tylko pierwsze 2 KB. Gdyby plik 145 KB wchodził w całości, kosztowałby ok. 90 tys. tokenów razy 156 tur, czyli ok. 14 mln na odcinek. Odczytów pliku stanu z wynikiem ponad 5 KB było w całej sesji 5.
- **Powiadomienia, raporty i rejestry.** Koszt skumulowany i jego odsetek `cache_read` głównej sesji:
  - raporty agentów (hand-back): 205 raportów, mediana 4,8 tys. znaków (zasada mówi o ok. 250 słowach, czyli ok. 1,8 tys. znaków), 47,5 mln (6,4%);
  - `ReadNotifications` (GitHub): 331 wywołań, mediana 3,2 tys. znaków, 35,7 mln (4,8%). Tury, które zaczynają się od `ReadNotifications`, kosztują 85 mln (11,3% tokenów głównej sesji), bo każda czyta cały kontekst;
  - powiadomienia o końcu agenta: 273 razy po ok. 1,5 tys. znaków, 12,7 mln (1,7%);
  - przypomnienie listy zadań: 31 nieaktualnych zadań z 26.11–4.12, wstrzyknięte 347 razy, 25,3 mln (3,4%);
  - rejestry: `docs/glitches.md` 59 odczytów, `docs/backlog.md` 46, `docs/decyzje.md` 8, razem 4,4 mln (0,6%).
- **Rodzaje tur głównej sesji.** Odpowiedź bez narzędzia 22%, Bash inne 20%, git 18%, gh 13%, `ReadNotifications` 11%, triggery i subskrypcje 7%.

### Pliki startowe

Rozmiary na main 08519776. Tokeny liczę jako znaki/1,6.

| Plik | Bajty | Linie | Tokeny, tys. | Uwagi |
|---|---|---|---|---|
| `CLAUDE.md` | 9 107 | 81 | 5,5 | w każdej turze każdego agenta i głównej sesji |
| `docs/backlog.md` | 142 250 | 198 | 85,6 | najdłuższa linia 44 KB; sekcja „Następne” 11 122 B, ok. 6,7 tys. |
| `docs/decyzje.md` | 78 604 | 180 | 47,0 | 123 wpisy |
| `docs/glitches.md` | 396 288 | 3272 | 237 | 486 wpisów, mediana wpisu 616 B, p90 1,4 KB; status w 15 odmianach pierwszego słowa; 444 linie dopisków |
| `.claude/agents/orchestrator.md` | 41 562 | 190 | 25,0 | „Lekcje z pracy” 32,6 KB |
| `docs/topografia.md` | 525 408 | 618 | 315 | 390 wierszy T, najdłuższy 6,4 KB |
| `docs/agenci-zasady.md` | 14 683 | 86 | 8,9 | 12 062 B przed #1647 |
| `.claude/agents/change-verifier.md` | 5 955 | 42 | 3,6 | 4 815 B przed #1647 |
| `.claude/agents/glitch-fixer.md` | 5 197 | 47 | 3,2 | 4 679 B przed #1647 |
| `.claude/agents/feature-builder.md` | 4 178 | 40 | 2,5 | 3 637 B przed #1647 |
| `.claude/agents/lublin-rozrost.md` | 3 179 | 26 | 1,9 | 2 270 B przed #1647 |
| `.claude/agents/topography-curator.md` | 7 302 | 68 | 4,4 | |
| `.claude/agents/glitch-hunter.md` | 2 932 | 39 | 1,8 | |
| `.claude/agents/source-scout.md` | 2 487 | 31 | 1,5 | |
| `docs/adr/0115-sceneria-i-id-per-kafel.md` | 608 241 | 3657 | 366 | czytane wycinkami |

Dosłowny „Start nowej sesji” z CLAUDE.md (sekcja „Następne”, `decyzje.md`, `glitches.md`, `orchestrator.md`) to ok. 316 tys. tokenów. To blisko progu kompakcji (367 tys.). W praktyce główna sesja szuka w tych plikach grepem.

### Wpływ OPT-1..4 (decyzja 12.12, ok. 08:02Z)

- **Stan o 10:45Z.** OPT-2 scalone o 10:12 (#1648). OPT-1 i OPT-4 scalone o 10:37 (#1647). OPT-3 czeka w PR #1646. Żaden autor uruchomiony po tych scaleniach jeszcze nie skończył, więc porównania przed i po nie da się jeszcze zrobić.
- **Agenci po decyzji.** Uruchomiono 10 agentów: 3 budujących OPT, 5 weryfikatorów, autora ADR-0120 i naprawiacza E1 G-1254, który jeszcze pracuje.
- **Jeden punkt danych.** Naprawiacz E1 ma po 111 turach 3 tury czekania i czytania logów (3% tokenów). Mediana naprawiaczy przed decyzją to 12 tur (14%). To jeden agent w toku, więc wniosku z tego nie wyciągam.
- **Pomiar autorów PR-ów** (z opisów #1647 i #1646, nie z tego ADR-u):
  - `pnpm gates`: 5 tur i 2,3 tys. znaków wyniku zamiast co najmniej 8 tur i 44 tys. znaków;
  - `pnpm tiles:measure`: 1 polecenie i 1,4 tys. znaków zamiast 10 tur i 34 tys. znaków.
- **Podstawa do powtórki pomiaru** (agenci od 9.12 do 12.12 08:02, mediana na agenta; tury według pierwszego narzędzia w turze):

| Typ | Agentów | Czekanie i logi: tury (% tokenów) | Bramki i testy: tury (% tokenów) | Czytanie: tury (% tokenów) |
|---|---|---|---|---|
| glitch-fixer | 42 | 12 (14%) | 27 (29%) | 25 (23%) |
| lublin-rozrost | 29 | 21 (11%) | 36 (24%) | 78 (36%) |
| change-verifier | 77 | 2 (7%) | 8 (26%) | 14 (32%) |
| feature-builder | 5 | 11 (14%) | 14 (28%) | 11 (17%) |

### Wnioski z pomiaru

1. Rejestry kosztują agentów 0,8% tokenów, a główną sesję 0,6%. Dużo kosztuje co innego:
   - to, co agent czyta przed pierwszą pracą: 23–33% jego tokenów;
   - kod `sim`: 16%;
   - raporty i briefy w scratchpadzie: 8%;
   - stała część kontekstu w każdej turze: 15% `cache_read` agentów, w tym oba CLAUDE.md to 6,2% wszystkich tokenów.
2. W głównej sesji połowę kosztu daje podstawa po kompakcji (129 tys. tokenów). Ok. 18% `cache_read` głównej sesji dają powiadomienia, raporty agentów i przypomnienia.
3. Dosłowny „Start nowej sesji” jest niewykonalny (316 tys. tokenów).

## Wzorzec i różnice

**Wzorzec:** Interpretable Context Methodology (ICM; J. Van Clief, D. McDermott, arXiv:2603.16021, licencja MIT). Bierzemy z niej sześć zasad:

- **Mały plik wejścia, który tylko kieruje** („katalog nie trzyma książek”). CLAUDE.md jest w każdej turze, więc każda linia, która nie kieruje, kosztuje 17 964 razy w 3,4 doby. Punkt (c).
- **Jedno miejsce na fakt, odsyłacz zamiast kopii.** Te same reguły bramek, e2e i testów stoją dziś w CLAUDE.md, w `docs/agenci-zasady.md` i w definicjach agentów. Punkty (b) i (c).
- **Kontrakt kroku z dokładnymi wejściami i listą „Do NOT load”.** U nas kontraktem jest definicja agenta razem z briefem. Punkt (b).
- **Budżet ok. 8 tys. tokenów na krok.** Bierzemy jako liczbę dla tego, co agent czyta na starcie, ale z wartością z pomiaru. Punkt (b).
- **Indeksy generowane skryptem, nigdy ręcznie.** Punkt (a), przez `rej.py`, które już zapisuje rejestry.
- **Forma „System map”.** Karty obiektów z cytatami `plik:linia`, sekcja Hits / Does not hit i generowany `_index.md`. Punkt (d), pilot.

Pokrewny wzorzec już jest w użyciu: ARCHITECTURE.md (A. Kladov, 2021), czyli mapa kodu toru `docs/tory/lublin-kod.md` z #1646 (OPT-3). Różni się od System map tym, że nie ma cytatów linii ani sekcji Hits / Does not hit. Pilot (d) porówna oba kształty.

**Czego z ICM nie bierzemy:**

1. **Zmiany nazwy CLAUDE.md na AGENTS.md.** Pracujemy jednym narzędziem, które czyta CLAUDE.md. AGENTS.md dałby drugi plik ze wskaźnikiem i 31 plików w repo do poprawy odsyłaczy, bez żadnego zysku w tokenach.
2. **Numerowanych folderów etapów (`stages/01_…/output/`).** Etapy pracy (autor, weryfikator, kurator, CI, scalenie) biegną równolegle na gałęziach i w worktree. Produktem jest commit i PR, a stanem gałąź, PR i rejestr. Foldery etapów powielałyby stan gita i GitHuba. ICM sam podaje, że przegrywa przy pracy równoległej wielu agentów. My mamy dwa sloty, kolejkę i CI.
3. **Jednego agenta zamiast wielu.** Odpowiednikiem kontroli kroku z ICM jest u nas weryfikator ze świeżym kontekstem i CI. Weryfikator kosztuje medianę 3,1 mln tokenów wobec 15,2 mln naprawiacza. Właśnie świeży kontekst chroni przed potwierdzaniem własnej zmiany. Jeden agent niósłby cały kontekst autora do przeglądu.
4. **Budżetu 8 tys. dosłownie.** Harness daje 25–28 tys., zanim agent cokolwiek przeczyta. Budżet dotyczy więc tylko tego, co agent dokłada przed pierwszą pracą.
5. **`CONTEXT.md` w każdym folderze.** Własność obszarów i pakietów jest w tabeli CLAUDE.md, a kontrakt kroku w definicji roli. Pliki kontraktu w `packages/*` czytałby każdy, kto robi grep po katalogu.
6. **Biblioteki rekordów dla rejestrów (plik na wpis)** na razie nie bierzemy. To wariant w pytaniu 1: usuwa konflikty rejestru między PR-ami, ale wymaga migracji ponad 1000 wpisów przy zysku w tokenach poniżej 1%.

## Decyzja

Przy każdym punkcie podaję szacowany zysk z pomiaru i koszt utrzymania. Zyski liczone są dla okna 3,4 doby (3018 mln tokenów).

### (a) Generowany indeks rejestrów

- **Indeks.** `python3 -I tools/rejestry/rej.py index` zapisuje `docs/rejestry-indeks.md` z nagłówkiem „generowany, nie edytuj”. Każda pozycja to jedna linia:
  - glitch: `G-NNNN · S3 · status · pakiet · tytuł` (tytuł do 80 znaków);
  - backlog: pozycje sekcji „Następne”;
  - decyzje: data i pogrubiony początek wpisu;
  - topografia: `T-NNN · gdzie · status`.

  Na górze stoi sekcja „Teraz”: glitche w naprawie i w PR, S1–S2 zgłoszone, „Następne” z backlogu i decyzje z ostatnich 7 dni. Każde polecenie zapisu `rej.py` przelicza indeks w tym samym commicie.
- **Status ze zbioru zamkniętego** (np. zgłoszone, potwierdzone, w naprawie, w PR #N, częściowo, później, odłożone). `g-status` odrzuca inne wartości. Jednorazowo trzeba znormalizować 486 wpisów, które dziś mają 15 odmian pierwszego słowa statusu.
- **Zysk.** W tokenach mały: rejestry to 18,6 mln u agentów (0,8%) i 4,4 mln w głównej sesji (0,6%). Indeks zmniejsza za to start nowej sesji. Sekcja „Teraz” to szacunkowo 20–40 linii, ok. 2–4 tys. tokenów, zamiast 237 tys. tokenów `glitches.md`. Pełny indeks glitchy (486 linii po ok. 110 B) ma ok. 33 tys. tokenów, więc na starcie czyta się tylko „Teraz”.
- **Koszt.** Ok. 100 linii w `rej.py` i test. Ręczna edycja rejestru z pominięciem `rej.py` rozjeżdża indeks. Test aktualności indeksu w `tools/rejestry` nie łapie tego w PR-ach samej dokumentacji, bo takie PR-y nie uruchamiają testów w CI (pytanie 1).

### (b) Kontrakty wejść w definicjach agentów i budżet startu

- **Sekcja „Wejścia” w każdej definicji agenta** (`.claude/agents/*.md`) ma trzy części:
  - **„Wczytaj”:** brief, rdzeń `docs/agenci-zasady.md`, diff albo pliki z briefu, katalog `pnpm gates` z briefu, mapę kodu toru, jeśli jest.
  - **„Nie wczytuj w całości”:**
    - rejestrów i archiwów (grep po ID);
    - ADR-ów dłuższych niż ok. 300 linii (tylko sekcja z briefu; ADR-0115 ma 608 KB);
    - raportów poprzednich rund (warunki są w briefie, OPT-3b w #1647);
    - pełnych logów i plików `tool-results` (tylko `tail` albo `grep`);
    - CLAUDE.md, bo już jest w kontekście.
  - **„Budżet startu”:** liczba tokenów, które agent dokłada przed pierwszą pracą. Proponuję 20 tys. dla weryfikatora i kuratora, 30 tys. dla naprawiacza, budowniczego i łowcy, 40 tys. dla `lublin-rozrost`.
- **`docs/agenci-zasady.md` w dwóch częściach.** Rdzeń czyta każdy agent: bezpieczeństwo, commit, raport, czekanie, ok. 5 KB. Sekcje kroków (bramki, narzędzia pomiarów, zrzuty) agent czyta dopiero, gdy do nich dochodzi. Dziś plik ma 14,7 KB, a jego odczyty kosztują 30,4 mln (1,3% tokenów agentów).
- **Szablon briefu** (`orchestrator.md`, #1647) dostaje pole „Wejścia”: dokładne ścieżki i sekcje. Reszta szablonu z #1647 zostaje: warunki wprost, mapa kodu, limit 25 plików, `pnpm gates`. Reguły czekania i ograniczonego wyniku poleceń z #1647 też zostają bez zmian.
- **Raport agenta** to najwyżej 2,5 tys. znaków, a szczegóły idą do pliku w scratchpadzie. Dzisiejszą zasadę „ok. 250 słów” łamie mediana: 4,8 tys. znaków.
- **Zysk.**
  - Budżet startu jako górny limit. Mieści się w nim dziś 6 z 81 weryfikatorów, 4 z 23 kuratorów, 9 z 43 naprawiaczy i 7 z 29 agentów Lublina. Nadwyżka ponad budżet, niesiona przez dalsze tury, to 251 mln, czyli 11,1% tokenów agentów (weryfikatorzy 15,9% tokenów swojego typu, kuratorzy 13,2%, naprawiacze 9,0%, Lublin 11,6%). To górna granica. Jeśli połowa nadwyżki tylko przesunie się na później, zysk wyniesie ok. 5–6% (ok. 120 mln).
  - Limit raportu: ok. połowa z 47,5 mln, czyli ok. 24 mln (3% głównej sesji).
- **Koszt.** Jednorazowa edycja 7 definicji i szablonu. Później listy trzeba poprawiać przy każdym nowym narzędziu albo dokumencie. Agent nie zna swojego zużycia tokenów, więc budżet sprawdza sonda (e).

### (c) CLAUDE.md jako plik wejścia i „Start nowej sesji”

- **CLAUDE.md do 4 KB.** Zostają: start sesji, tabela własności, reguły twarde w skrócie, Definition of Done i tabela odsyłaczy („zadanie → plik”). Sekcje „Lokacje i wnętrza” (ok. 1,6 KB), „Topografia Lublina” (ok. 1,3 KB), „Testy” (ok. 1,1 KB), „Glitche” i „Wzorce” przechodzą do swoich miejsc: `docs/zasady-lokacji.md`, nagłówek `docs/topografia.md`, ADR-0046, ADR-0054, `docs/agenci-zasady.md`. W CLAUDE.md zostaje po jednej linii odsyłacza.
- **„Start nowej sesji”:**
  1. sekcja „Teraz” z `docs/rejestry-indeks.md` (do czasu (a): `grep` statusów „w naprawie” i „w PR”, sekcja „Następne” z backlogu);
  2. otwarte PR-y;
  3. dla orkiestratora sekcje „Zespół”, „Cykl” i „Szablon briefu” z `orchestrator.md`, a „Lekcje z pracy” (32,6 KB) przez grep po temacie.

  Budżet startu głównej sesji: 15 tys. tokenów.
- **Plik stanu orkiestratora do 8 KB.** To największy rozmiar, który hook wstrzyknął w całości (5.12). Historia idzie do dziennika, który już jest osobnym plikiem.
- **Zysk.**
  - CLAUDE.md z ok. 5,6 do ok. 2,5 tys. tokenów w każdej z 17 964 tur okna: ok. 56 mln w 3,4 doby (1,9% wszystkich tokenów).
  - Start nowej sesji: z ok. 316 tys. do ok. 15 tys. tokenów. W oknie nie było nowej sesji (20 kompakcji), więc to zysk na przyszłość.
  - Plik stanu w limicie daje pewność, że po kompakcji wchodzi cały.
- **Koszt.** Jednorazowe przeniesienie. Ryzyko: agent, który nie otworzy pliku z odsyłacza, nie zobaczy reguły. Łagodzi to linia odsyłacza i „Wczytaj” z (b). Test rozmiaru CLAUDE.md w `tools/code-health` (do 4096 B) działa w PR-ach z kodem.

### (d) Pilot „System map” dla kontaktu nadwozia (ADR-0120)

- **Miejsce i karty.** Katalog `docs/mapa/auta/` z `_index.md` generowanym skryptem w `tools/` (wzór `scripts/index.py` z ICM, MIT, z adnotacją licencji). Karty obiektów: `CarGround` i `highestIn`, `meeting` z poziomami podłogi i dachu, `groundContacts`, `solve` i `block`, `pushOut`, `bottomOut`, obrót na koła (`highCentred`, `bodyUnder`, `floorUnder`) oraz rodziny `pnpm car:probe`. Karta procesu: podkrok `driveCar`.
- **Sekcje karty według ICM:** jedno zdanie, powód kształtu, kształt z cytatami `plik:linia`, powiązania, „If you change this: Hits / Does not hit”, kto czyta i pisze, odsyłacz. We frontmatter: `status: verified`, data i commit.
- **Sprawdzanie cytatów.** Test w `tools/` sprawdza, czy symbol z każdego cytatu `plik:linia` stoi w tej linii, na wzór `quotes.py` z ICM. Działa w CI w PR-ach z kodem, czyli wtedy, gdy kod się przesuwa.
- **Miara sukcesu.** Agenci etapów E3 (G-1225) i E4 (G-1235) ADR-0120 wobec podstawy:
  - podstawa: 31 naprawiaczy fizyki aut z 9–12.12 (mediana 16,4 mln tokenów, 108 tur, 45 tys. czytane na starcie, czytanie kodu 19% tokenów) oraz agent E1 G-1254 (w toku o 10:45Z: 111 tur, 24,7 mln, 138 tys. czytane na starcie do tury 30);
  - próg przyjęcia pilota: obaj agenci mają czytane na starcie do 30 tys. i czytanie kodu do 12% tokenów;
  - łączne tokeny tylko w raporcie, bo zależą od zadania.
- **Porównanie.** Mapę kodu toru Lublina (#1646) mierzymy tą samą sondą na krokach Lublina (podstawa: mediana 35,8 mln, 82 tys. czytane na starcie).
- **Koszt.** Jednorazowo ok. 8 kart po ok. 50 linii, pisze je jeden agent. Autor każdej zmiany w tym obszarze poprawia karty w swoim commicie `docs:`, a test cytatów pada, gdy linia się przesunie.
- **Zmiana 17.12 (G-1460): cytaty bez numeru linii.** Cytat ma formę `plik symbol`, a test sprawdza, że symbol jest w pliku. Cytat z numerem linii jest błędem testu. Powód: 17.12 karta `drive-car.md` rozjechała się dwa razy (#1804, #1814), bo PR-y dopisały kod nad cytowaną linią w `vehicle-system.ts`, choć cytowanego kodu nie ruszały. Numer linii przesuwa każda edycja pliku, a symbol znika tylko wtedy, gdy zmienia się kod, który karta opisuje. Spośród trzech wariantów ten jeden spełnia warunek „przesunięcie linii nie psuje testu”: okno ±N linii pada przy większym dopisku i zostawia w kartach nieaktualne numery, a narzędzie przeliczające numery nadal zostawia czerwone CI do ręcznego uruchomienia. W 132 różnych cytatach żadna para plik i symbol nie wskazywała dwóch różnych linii, więc nic się nie gubi. Linię daje `grep -n`. Autor poprawia kartę wtedy, gdy usuwa albo przenosi cytowany symbol. Zmienia to zdania „stoi w tej linii” i „pada, gdy linia się przesunie” w punktach wyżej.

### (e) Sonda kontekstu jako narzędzie

- **Co robi.** `tools/kontekst/` (Python, biblioteka standardowa, `python3 -I`) czyta transkrypt agenta tej sesji i drukuje: tury, tokeny przetworzone i po wagach, czytane na starcie, 5 największych źródeł kosztu skumulowanego, tury czekania i wyniki ponad 10 tys. tokenów.
- **Próg do raportu.** Linię „Kontekst: …” dostaje notatka orkiestratora po hand-backu, gdy zajdzie jedno z czterech:
  - czytane na starcie ponad budżet roli;
  - wynik ponad 10 tys. tokenów;
  - więcej niż 5 tur czekania;
  - ten sam plik przeczytany w całości więcej niż 2 razy. Pełny odczyt liczy się od 500 tokenów wyniku, żeby pętla sprawdzająca mały plik stanu nie dawała flagi (decyzja użytkownika 12.12).

  Sondę uruchamia orkiestrator, bo agent nie widzi swojego zużycia.
- **Zysk.** Sprawdzanie budżetu z (b), pomiar pilota (d) i powtórka pomiaru OPT bez pisania skryptów od nowa. Ten ADR wymagał ok. 10 skryptów i ok. 600 linii.
- **Koszt.** Format transkryptu nie jest publicznym kontraktem, więc test idzie na małym pliku wzorcowym. Gdy format się zmieni, sonda padnie i trzeba ją poprawić. Narzędzie nie działa w CI, bo CI nie ma transkryptów.

### (f) Poza repo: środowisko sesji (decyzja użytkownika, bez PR-a)

Te pozycje zmierzyłem, ale repo ich nie zmienia (pytanie 8):
- CLAUDE.md drugiego repozytorium w każdej turze agentów i głównej sesji: ok. 88 mln (2,9% wszystkich tokenów). Do tego jego umiejętności i agenci na listach.
- Umiejętności wywołane kiedyś w głównej sesji (`claude-api`, `update-config`, `loop`) wracają po każdej kompakcji: 41,6 mln (5,6% głównej sesji).
- Nieaktualna lista 31 zadań: 25,3 mln (3,4% głównej sesji).
- 45 narzędzi odkrytych w sesji wraca po każdej kompakcji. Ich udziału w ok. 60 tys. tokenów definicji narzędzi nie da się wydzielić z transkryptu.

## Ryzyka

- **Karty i indeksy się starzeją.** Indeks rejestrów generuje `rej.py` przy każdym zapisie. Karty mapy mają status z datą i commitem, a test cytatów `plik:linia` działa w PR-ach z kodem. PR samej dokumentacji nie uruchamia testów, więc ręczna edycja rejestru z pominięciem `rej.py` przejdzie do następnego PR-a z kodem.
- **Agent nie znajdzie potrzebnego faktu.** Lista „Nie wczytuj” dotyczy całych plików. Grep po ID i wycinek sekcji są zawsze dozwolone. Weryfikator ma pełny dostęp i sprawdza zmianę niezależnie. Sonda (e) pokaże, czy agenci omijają listę, a powroty z weryfikacji pokażą, czy czegoś im brakuje.
- **Budżet jako cel lokalny.** Agent przeczyta mniej na starcie i dociągnie to samo później. Koszt przesunie się, ale nie zniknie. Dlatego sonda raportuje też tokeny łącznie, a zysk z (b) podaję jako górną granicę i połowę.
- **Dodatkowe kroki dla autorów rejestrów.** Status ze zbioru zamkniętego, indeks przeliczany przy zapisie (automatycznie przez `rej.py`) i karty mapy poprawiane w commicie `docs:`.
- **Przenoszenie reguł z CLAUDE.md.** Reguła, która dziś jest w każdej turze, będzie w pliku z odsyłacza. Twarde zakazy (bezpieczeństwo, granice pakietów, złote hashe) zostają w CLAUDE.md.
- **Granice pomiaru.** Okno to 3,4 doby jednej sesji, a kroki Lublina dają 54% tokenów agentów. Przelicznik znaków na tokeny ma niepewność ok. ±20%. Definicje narzędzi w kontekście głównej sesji wyliczam tylko jako różnicę.

## Etapy (każdy osobnym PR-em)

Kolejność według zysku z pomiaru.

- **E1 (b).** Kontrakty wejść, budżety startu, podział `docs/agenci-zasady.md`, pole „Wejścia” w szablonie briefu, limit raportu. Tylko dokumentacja. Miara po ok. 20 agentach: mediana „czytane na starcie” i udział niesienia na typ, wobec tabeli z fazy startu.
  - *Zrobione (12.12):* rdzeń `docs/agenci-zasady.md` 14 683 → 4 898 B (bezpieczeństwo, czekanie, commit, raport); reszta reguł bez usuwania w `docs/agenci-kroki/` (bramki, pomiary, zrzuty, rejestry, kontekst). Sekcja „Wejścia” (Wczytaj, Nie wczytuj w całości, Budżet startu) w 7 definicjach; `source-scout` dostał 20 tys. (punkt (b) nie podaje liczby). Limit raportu 2,5 tys. znaków w rdzeniu, definicjach i lekcjach orkiestratora; pole „Wejścia” w szablonie briefu. Miarę po ok. 20 agentach robi orkiestrator po wejściu `tools/kontekst` (E2).
- **E2 (e).** `tools/kontekst` z testem na pliku wzorcowym i README. CI uruchamia test.
  - *Zrobione (12.12):* `pnpm kontekst <agentId>` i `--ostatnie N` (Python, biblioteka standardowa, `python3 -I`); reguły rozpoznania kroków i przelicznik (znaki / 2,0) z pomiaru tego ADR-u. Na 3 parach agentów (G-1230, G-1213, B3c6d3b) tury i tokeny równe tabeli zadań z pomiaru (297, 285, 361 tur; 49,5, 50,7, 63,9 mln). Odstępstwo: pełny odczyt liczy się od 500 tokenów wyniku, bo agenci odpytują w pętli pliki stanu (`*.exit`), a to jest czekanie. Test na syntetycznym transkrypcie wzorcowym (23 KB) i na transkryptach z testu: każda z czterech flag zapala się tuż nad progiem i gaśnie na progu. Instrukcja dla orkiestratora: `docs/agenci-kroki/kontekst.md`.
- **E3 (d).** Karty `docs/mapa/auta/`, generator `_index.md` i test cytatów. Gotowe przed agentem E3 ADR-0120 (G-1225). Miara z (d).
  - *Zrobione (12.12):* 9 kart w `docs/mapa/auta/` (8 obiektów i proces `driveCar`, 35–39 linii, 119 cytatów `plik:linia symbol`, kod z main 47b2fa41); `highestIn` opisane jako plan D1 ADR-0120, bo na main go nie ma. `tools/mapa/index.py` (`pnpm mapa:index`, wzór ICM, MIT) pisze `_index.md` z kartami według rodzaju i indeksem „Plik → karty” z cytatów. Test `tools/mapa/test` sprawdza cytaty i równość indeksu z generatorem; `tools/ci-scope` puszcza go przy każdej zmianie kodu (cytowane pliki czyta z dysku). Odsyłacze w `docs/agenci-kroki/kontekst.md` i w „Wejściach” `glitch-fixer`. Miarę liczy orkiestrator na agentach E3 i E4 ADR-0120.
- **E4 (c).** CLAUDE.md do 4 KB, nowy „Start nowej sesji”, limit pliku stanu, test rozmiaru w `tools/code-health`.
  - *Zrobione (12.12):* `CLAUDE.md` 9107 → 3635 B (8860 → 3543 znaki, ok. 5,5 → 2,2 tys. tokenów przy 1,6 znaku na token). Zostały start sesji, tabela własności, reguły twarde po jednym zdaniu, Definition of Done i tabela „Gdzie szukać”. Pełne brzmienie reguł twardych w `docs/reguly-twarde.md`; „Testy” do ADR-0046, „Glitche” i reguły skanu do ADR-0054, „Topografia Lublina” do nagłówka `docs/topografia.md`, „Lokacje i wnętrza” jako skrót do paragrafów `docs/zasady-lokacji.md`, „Wzorce i standardy” do `docs/agenci-kroki/wzorce.md`. Nowy „Start nowej sesji” według (c), limit pliku stanu 8 KB w `orchestrator.md`, test `tools/code-health/test/entry-size.test.ts` (do 4096 B).
- **E5 (a).** `rej.py index`, zbiór statusów, normalizacja 486 wpisów, `docs/rejestry-indeks.md`. „Start nowej sesji” przechodzi na sekcję „Teraz”.
  - *Zrobione (12.12):* `rej.py index` zapisuje `docs/rejestry-indeks.md` (1056 linii, ok. 107 tys. znaków: 488 glitchy, 6 pozycji „Następne”, 124 decyzje, 390 wierszy T), data odniesienia „Teraz” z najnowszej decyzji albo `--dzis`, nie z zegara. „Teraz” ma 31 linii i ok. 1,7 tys. znaków (ok. 1,1 tys. tokenów przy 1,6 znaku na token) wobec szacunku 2–4 tys. Zbiór statusów: zgłoszone, potwierdzone, w naprawie, w PR, częściowo, zablokowane, później, odłożone, duplikat; `g-new` i `g-status` odrzucają inne. `rej.py normalize` (idempotentne) znormalizował 64 z 488 wpisów (nowy, nowe, otwarte, otwarty → zgłoszone; „część N” → „częściowo; część N”); 4 wpisy poza zbiorem zostały do decyzji (G-267, G-650, G-732, G-1235). Każde polecenie zapisu przelicza indeks; test aktualności w `tools/rejestry/test`. Przejście „Startu nowej sesji” na „Teraz” wstawia orkiestrator po scaleniu z E4.
- **(f).** Bez PR-a, po odpowiedzi użytkownika.

Każdy etap kończy się powtórką pomiaru (od E2 przez `tools/kontekst`) i liczbami przed i po w opisie PR.

## Poza zakresem

- **Tury głównej sesji budzone przez powiadomienia.** `ReadNotifications` to 331 tur, 11,3% głównej sesji. Rzadsze subskrypcje albo zbieranie powiadomień paczkami to osobna decyzja o sposobie pracy orkiestratora.
- **Własne wyjście asystenta niesione przez tury.** Myślenie i treść `Write` to 27% `cache_read` agentów. Zmniejsza je limit zakresu (OPT-4) i mniejsze kroki. Ten ADR tego nie zmienia.

## Pytania do użytkownika

1. **Indeks rejestrów (a).**
   - (a) `rej.py index`, jeden plik `docs/rejestry-indeks.md` z sekcją „Teraz”;
   - (b) sekcja indeksu na początku każdego rejestru;
   - (c) biblioteka rekordów ICM: plik na wpis i generowany `_index.md`;
   - (d) bez indeksu, tylko normalizacja statusów.

   Rekomendacja: (a). Koszt jest mały, start sesji czyta jeden plik, a rejestry zmieniają format tylko w polu statusu. (c) usuwa konflikty rejestru między PR-ami, ale to migracja ponad 1000 wpisów razem z archiwum i przepisanie `rej.py` przy zysku w tokenach poniżej 1%. Przy (a) i (b) kontrola aktualności działa tylko w PR-ach z kodem; jeśli ma działać zawsze, trzeba dodać ją do zadań CI uruchamianych przy zmianach dokumentacji (osobna zmiana `.github`).
2. **Historia wpisów w rejestrach.**
   - (a) najwyżej 3 dopiski na wpis, dłuższa historia do opisu PR albo do archiwum przy zamknięciu;
   - (b) bez limitu, wystarcza indeks.

   Rekomendacja: (b). Wpis ma medianę 616 B, a dopisków jest 444 linie na 486 wpisów. Agenci czytają wpis grepem po ID, więc limit dałby autorom dodatkowy krok przy zysku poniżej 0,1%.
3. **Budżety startu (b).**
   - (a) 20 tys. (weryfikator, kurator), 30 tys. (naprawiacz, budowniczy, łowca), 40 tys. (Lublin);
   - (b) jeden budżet 30 tys. dla wszystkich;
   - (c) budżet ICM 8 tys. ponad harness;
   - (d) bez liczby, same listy „Wczytaj” i „Nie wczytuj”.

   Rekomendacja: (a). Budżety idą za dzisiejszymi medianami ról (35, 36, 42 i 82 tys.), a nadwyżka ponad nie to górna granica 11% tokenów agentów. (c) jest nierealne: brief, diff i rdzeń zasad przekraczają 8 tys.
4. **Limit raportu agenta.**
   - (a) 2,5 tys. znaków, szczegóły w pliku, przekroczenie widoczne w sondzie;
   - (b) zostaje „ok. 250 słów” bez kontroli.

   Rekomendacja: (a). Mediana to dziś 4,8 tys. znaków, a raporty kosztują 6,4% głównej sesji.
5. **Pilot „System map” (d).**
   - (a) kontakt nadwozia ADR-0120, miara na E3 i E4;
   - (b) strumień kafli ADR-0115, porównanie z mapą kodu z #1646 na tych samych krokach;
   - (c) bez pilota.

   Rekomendacja: (a). Ma czystą podstawę (31 naprawiaczy fizyki aut) i nie miesza się z efektem #1646, który zmierzymy osobno na krokach Lublina. E2 ADR-0120 nie czeka na karty.
6. **Sonda kontekstu (e).**
   - (a) `tools/kontekst` z progami, uruchamiana przez orkiestratora po każdym hand-backu;
   - (b) skrypty poza repo, pomiar ręczny raz na kilka dni;
   - (c) bez sondy.

   Rekomendacja: (a). Bez niej budżet z (b) i miara pilota (d) zostają niesprawdzalne.
7. **CLAUDE.md (c).**
   - (a) plik wejścia do 4 KB z testem rozmiaru;
   - (b) skrócenie bez limitu;
   - (c) bez zmian.

   Rekomendacja: (a): ok. 56 mln tokenów w 3,4 doby (1,9%), a limit pilnuje, żeby plik nie urósł z powrotem. Nazwa zostaje CLAUDE.md (patrz „Czego z ICM nie bierzemy”).
8. **Środowisko sesji (f), poza repo.**
   - (a) nowa główna sesja po scaleniu otwartych PR-ów (stan z pliku 5 KB), wyczyszczenie listy zadań i odłączenie drugiego repozytorium od sesji tego projektu;
   - (b) tylko wyczyszczenie listy zadań;
   - (c) bez zmian.

   Rekomendacja: (a). Daje ok. 9% tokenów głównej sesji (umiejętności i lista zadań) i ok. 3,2% tokenów agentów (drugi CLAUDE.md). Nową sesję i zmianę katalogów sesji może zrobić tylko użytkownik.
9. **Kolejność etapów.**
   - (a) E1 (b), E2 (e), E3 (d), E4 (c), E5 (a), czyli według zysku;
   - (b) według liter (a)…(e).

   Rekomendacja: (a). Największy zmierzony zysk daje (b), a (e) jest potrzebne do jego sprawdzenia.

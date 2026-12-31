# Krok: oddanie i scalenie PR-a, dziennik kontekstu (orkiestrator)

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). ADR-0122 P5, P6, P9, P10, P23 i P24 (nazwy angielskie od zmiany 17.12). Skrypty: `tools/orkiestracja/`, opis kroków w ich nagłówkach i w `--help`.

## Reguła rundy i scalenia (19.12)
Obsługa brała ok. 500 z 1270 wywołań głównej sesji (pomiar 19.12). Dlatego orkiestrator woła tylko polecenia `pnpm …` z repo:
- runda: `pnpm round --registry <worktree rejestru> --out <scratchpad>/runda.md` (PR-y „otwarte X/5”, CI main, padnięte joby i testy, PR-y do scalenia, porzucona praca); czekanie na CI: `pnpm ci:wait`;
- oddanie pracy agenta: `pnpm handoff`; scalenie: jedno `pnpm after-merge --registry <worktree rejestru> --map <mapa>… --stopka <plik> --journal --board <PR> <worktree agenta>` (scalenie, mapy, archiwum G, noc, dziennik stanu, tablica), nie `merge-pr` z ręcznymi krokami;
- rejestr po `rej.py`: `pnpm registry-commit`; tryb nocny: `pnpm night`; tablica: `pnpm board`; linie „- PR-y (…)”, „- Agenci (…)” i dziennik pliku stanu: `pnpm state`.
- **Kopie skryptów w scratchpadzie są wycofane.** Hook PreToolUse `tools/orkiestracja/guard-hook.sh` (`.claude/settings.json`) odmawia ich wywołania z nazwą polecenia `pnpm`, a przy `pnpm round|after-merge|handoff|merge-pr` w checkoucie za origin/main ostrzega (bez blokady). Dotyczy to: `orkiestracja-kopia/oddaj.sh`, `scal.sh`, `wspolne.sh`, `oddaj-wiele.sh`, ręczne `re.sub` na pliku stanu, `git add/commit/push` rejestru w pętli. Brak polecenia w repo to zadanie dla Infra, nie nowa kopia.

| stare wywołanie | polecenie |
|---|---|
| `oddaj.sh`, `wspolne.sh` | `pnpm handoff` |
| `scal.sh` | `pnpm after-merge` (woła `merge-pr`) |
| `oddaj-wiele.sh` (rozsyłka main) | brak rozsyłki; `pnpm after-merge --refresh` przy kodzie 4 albo `--refresh=<PR,PR…>` |
| ręczne rozwiązanie konfliktu mapy przy scaleniu main | `pnpm handoff` (sam) |
| `bash tools/orkiestracja/night.sh` z gałęzi rejestru | `pnpm night` |
| `python3 -I tools/orkiestracja/refresh-board.py` z gałęzi rejestru | `pnpm board --registry <worktree rejestru>` |
| `re.sub` na `stan-orkiestratora.md` | `pnpm state --prs/--agents/--journal` |
| pamiętanie, który PR dostał NIE PRZYJĘTE | `pnpm state --hold <PR> "<powód>"`, zdjęcie: `--release <PR>` (albo sam `pnpm handoff` po PRZYJĘTE) |
| `git add/commit/push` po `rej.py` | `pnpm registry-commit` |

## Płynność PR-ów (decyzja użytkownika 19.12, zastępuje rozsyłkę i limit 8 z 18.12)
- **Najwyżej 5 otwartych PR-ów.** Nowy PR dopiero przy < 5; gotowa praca czeka na gałęzi. `pnpm round` pokazuje „otwarte X/5”.
- **Main do PR-a tylko wtedy, gdy scalenie tego wymaga:** `merge-pr` kod 4 (wspólne albo wrażliwe pliki) albo konflikt. Bez rozsyłania main po każdym scaleniu; `after-merge` wymienia tylko PR-y o wspólnych plikach jako informację.
- **Kontrola i CI naraz (użytkownik, 28.12).** Praca idzie w dwóch przebiegach: pierwszy kończy się raportem autora z zielonym `pnpm gates` (od 31.12 typecheck, lint i testy samej zmiany; resztę liczy CI), orkiestrator od razu robi `pnpm handoff` i puszcza drugi (kontrola, w razie potrzeby poprawka i druga kontrola) z numerem PR. Poprawki samego tekstu z werdyktu wprowadza orkiestrator: opis PR przez API, zdania w plikach repo commitem na gałęzi rejestru po scaleniu.
- **Zdjęcia seriami tylko na GitHubie (użytkownik, 28.12).** Lokalnie `pnpm podglad` i pojedyncze kadry do prób; komplet do oceny i pomiary kosztu przez `pnpm zdjecia --ci`.
- **Krótki opis PR (użytkownik, 28.12).** Do ok. 1500 znaków: co się zmienia, dowód, czego nie sprawdzono. Liczba tylko z wyniku narzędzia, do którego opis podaje ścieżkę albo polecenie.
- **Rundy poprawek bez pushu.** Pierwsza wersja PR-a idzie do CI od razu po oddaniu (weryfikator czyta e2e z CI). Po NIE PRZYJĘTE poprawki autora zostają na jego worktree, dopóki weryfikator nie da PRZYJĘTE; weryfikator bierze lokalne bramki autora i lokalne sondy. Dopiero po PRZYJĘTE `pnpm handoff` (push), CI jeszcze raz, potem `after-merge` (wyjątek opisany też w `bramki.md`).
- **Po NIE PRZYJĘTE: `pnpm state --hold <PR> "<powód>"`.** Zielone CI dotyczy starego head, więc `round` pokazuje taki PR jako „wstrzymany: <powód>” zamiast „do scalenia”, a `merge-pr` i `after-merge` odmawiają kodem 10. Wstrzymanie zdejmuje `pnpm handoff` po udanym pushu (push idzie dopiero po PRZYJĘTE), ręcznie `pnpm state --release <PR>`.

## Przegląd rundy: `pnpm round`
```
pnpm round [--out <plik>] [--registry <worktree rejestru>]
```
- Tylko odczyt: niczego nie uruchamia ani nie ponawia. Stdout do 20 linii, `--out` dostaje całość z blokiem `pnpm status`.
- Linie: CI na main (ostatni przebieg `ci.yml`, a gdy jest w toku, także ostatni zakończony), liczby PR-ów, dla czerwonego main i każdego czerwonego PR-a padnięte joby (`job <id> run <id> próba <n> ponów: tak|nie`) z do 3 tytułami padniętych testów z logu (job „Unit test time”: `plik > test: 20.4 s (100% z 20.0 s)`), PR-y w toku, wstrzymane (`#N wstrzymany: <powód>`, a wpis PR-a, który nie jest już otwarty, z podpowiedzią `--release`), zielone, scalalne i niewstrzymane od najstarszego.
- Z `--registry` po niej sekcja „zaległe »w PR«” (strażnik 20.12, #1903): wpisy rejestru, których status zaczyna się od „w PR #N” albo „w PR (#N”, a PR N nie jest już otwarty (ta sama lista otwartych PR-ów), po PR-ze („  #1903: G-1501, G-1503”). Na stdout najwyżej 5 linii, pełna lista w `--out`. Każdy wpis idzie do archiwum (`rej.py g-archive G <PR>`) albo dostaje status „częściowo …”; ten status i „w PR” tylko we „wcześniej:” sekcja pomija.
- Na końcu sekcja „porzucone” (do 5 linii, całość w `--out`): lokalne gałęzie z pracą poza origin/main bez otwartego PR-a, ostatni commit starszy niż 2 h (zawartość po squashu i scalone PR-y wykluczone, starsze niż 14 dni tylko policzone), a z `--registry` glitche „w naprawie” albo „gotowe na gałęzi” bez numeru PR-a. Każdą pozycję albo oddajesz (`pnpm handoff`), albo zamykasz z wpisem w rejestrze.
- `ponów: tak` znaczy: przebieg zakończony i pierwsza próba. Ponowienie (rerun) to decyzja orkiestratora, nie skryptu.
- Kod 6: błąd `gh api`, na stderr `zostało: <kroki>`.

## Po raporcie agenta: `pnpm handoff`
```
ORKIESTRACJA_STOPKA="$(printf 'Co-Authored-By: …\nClaude-Session: …')" pnpm handoff [--dry-run] [--keep-body] <worktree> "<tytuł PR>" <plik-opisu>
```
- Stopka to dwie linie atrybucji z instrukcji sesji. Do repo nie trafia: zmienna albo `--stopka <plik w scratchpadzie>`. Bez niej skrypt nic nie robi (kod 2).
- Wynik to jedna linia: `handoff: PR #<n> sha <pełny sha> gałąź <g> (PR nowy|istniejący; scalenie main: tak|nie trzeba; indeks: commit|bez zmian[; opis: zaktualizowany|zachowany (--keep-body)][; wstrzymanie zdjęte (<powód>)])`. Numer i sha idą do pliku stanu i do subskrypcji PR-a.
- Kod 3 to konflikt przy scaleniu main. Scalenie zostaje otwarte, a MERGE_MSG ma już wiadomość ze stopką. Rozwiąż konflikty, zrób `git add` i `git commit --no-edit`, potem ponów `handoff`. Kod 5 to push odrzucony albo nieudany po 4 ponowieniach. Kod 6 to błąd `gh api`.
- **Linia „Naprawia:” (20.12).** Plik opisu piszesz sam (`handoff` nie ma szablonu): G, które PR zamyka, idą w linię zaczynającą się od `Naprawia:` (np. `Naprawia: G-1501, G-1503`) albo w nawias na końcu tytułu (`(G-1799)`, `(G-1787, G-1788)`). Tylko stąd `after-merge` bierze G do archiwum; G wspomniane gdzie indziej (np. „po #1932”) zostają w rejestrze.
- Otwarty PR tej gałęzi zostaje, skrypt nie zakłada drugiego, więc ponowienie po poprawkach jest bezpieczne. Jego opis dostaje treść pliku opisu (`PATCH …/pulls/<n>`, domyślnie zawsze): plik pisze się na to oddanie, a weryfikator, `after-merge` (G-NNN z opisu) i tablica czytają opis z GitHuba. `--keep-body` zostawia opis bez zmian; tak woła `handoff` `after-merge --refresh`, bo opis z mapy bywa starszy niż ten na GitHubie.
- Po udanym pushu `handoff` zdejmuje wstrzymanie PR-a (`pnpm state --hold`); kluczem jest numer PR-a, nie gałąź.
- `--dry-run` scala i commituje lokalnie, a push, założenie PR-a, PATCH opisu i zdjęcie wstrzymania tylko wypisuje.
- Konflikt tylko w plikach generowanych skrypt rozwiązuje sam: wersja main każdego, przy `docs/rejestry-indeks.md` jeszcze `rej.py index`, commit scalenia ze stopką (`--cleanup=strip`). Przy mapie (`packages/app/public/map/*`, w tym `index.json`) potem `seki-heavy pnpm map:przelicz` i osobny commit `chore(map): przeliczenie mapy po scaleniu main` ze stopką; padnięte przeliczenie to kod 7. Wynik mówi wtedy np. `scalenie main: tak (konflikt indeksu przeliczony, mapy z main, przeliczona)`. Konflikt w czymkolwiek innym: kod 3.

## Po weryfikacji: `pnpm merge-pr` (wołany przez `after-merge`)
```
pnpm merge-pr [--dry-run] <PR> [<worktree agenta>...]
```
- Uruchamiasz w swoim checkoucie (repo bieżącego katalogu). Bieżącego ani głównego worktree skrypt nie usuwa.
- Kod 3: CI na head nie jest całe `success` albo `skipped`. Lista pokazuje nazwę, status i wynik. Brak check-runs też daje kod 3.
- Kod 4: PR zmienia `packages/{sim,engine,app,core}`, a main od scalenia zmienił plik, który zmienia też PR, albo plik wrażliwy tego samego rodzaju: mapy i tablice generowane (gdy PR je zmienia albo `tools/osm-import`), złoty hash (gdy PR zmienia `packages/sim/src`), kontrakty `core`. Wtedy `pnpm handoff` (scala main) i czekasz na nowe CI. Inne ruchy main nie zatrzymują zielonego PR-a; czerwony main po scaleniu: od razu revert tego PR-a (decyzja użytkownika 19.12, wcześniej 12.12 i lekcja 10.12 o kaskadzie CI).
- Razem z gałęzią PR-a i gałęzią checkoutu worktree skrypt usuwa gałąź harnessu `worktree-<nazwa katalogu>`, jeśli istnieje. Usuwa tylko worktree tego PR-a (gałąź PR-a albo czysty HEAD zawarty w head PR-a, blokada 13.12); inny pomija z uwagą na stderr.
- Kod 2: PR zamknięty, nie do main albo `origin/<gałąź>` różni się od head PR-a (push po CI).
- Kod 10: PR wstrzymany (`pnpm state --hold`), sprawdzany przed odczytem PR-a, także z `--dry-run`. `after-merge` daje ten sam kod przed jakimkolwiek krokiem, a z `--refresh=<lista>` wstrzymany PR pomija (handoff wypchnąłby niezweryfikowane poprawki).
- Wynik to jedna linia ze sha scalenia, liczbą zielonych check-runs, usuniętymi worktree i gałęziami. Ostrzeżenia sprzątania idą na stderr i nie zmieniają kodu.

## Czekanie na CI: `pnpm ci:wait`
```
pnpm ci:wait <PR|sha> [--bg] [--limit 3600] [--out <plik>]
```
- Kiedy: po `pnpm handoff` (orkiestrator) i u weryfikatora, który czyta wynik CI. Wołasz przez `run_in_background`, z `--bg` w linii: dostajesz jedno powiadomienie po końcu zamiast strumienia zdarzeń PR-a. Nie odpytujesz CI ręcznie.
- Czyta się pierwszą linię. `ci: PR #N sha <sha> zielone 23/23` (kod 0, `neutral` też się liczy) to zgoda na `pnpm merge-pr`. `ci: CZERWONE k/n: <nazwa (wynik)>, …; PR #N sha <sha>` (kod 3) ma pod spodem do 30 linii `  <job>: <linia błędu>` z logów padniętych jobów, najwyżej 10 z jednego. Pełny log tylko, gdy tych linii brak (`(log niedostępny)` albo `(bez linii błędu; …)`).
- Kod 4: `ci: LIMIT … w toku k/n: <nazwy>` (czekanie dłuższe niż `--limit` sekund) albo `ci: brak check-runów po … s` (CI nie ruszyło przez 5 min). Kod 6: trzy nieudane odczyty z rzędu. Kod 2: zły argument.
- Sha head bierze z PR-a przy starcie. Po nowym pushu wołasz jeszcze raz.

## Orientacja: `pnpm status`
```
pnpm status [--zapisz /root/.claude/stan-orkiestratora.md] [--scratchpad <katalog scratchpadu>]
```
- Kiedy: na starcie sesji i po każdym scaleniu, zamiast serii `git worktree list`, `git log`, odczytów PR-ów i CI.
- Wynik to blok Markdown: otwarte PR-y (head 8 znaków, CI `zielone`/`CZERWONE`/`w toku` z liczbami, mergeable z `mergeable_state`), worktree (gałąź, `+przed/-za` origin/main po `git fetch`, powód locka) i 5 najnowszych `*-raport.md` w scratchpadzie.
- `--zapisz` podmienia w pliku stanu tylko treść między liniami `<!-- auto -->` i `<!-- /auto -->`. Resztę pliku (decyzje, kolejka, notatki) piszesz ręcznie jak dotąd i nie wpisujesz jej do bloku, bo następne `pnpm status` ją nadpisze. Plik bez bloku dostaje go na końcu. Blok bez linii zamykającej daje kod 2 i plik zostaje nietknięty.

## Gałąź rejestru: `pnpm registry-commit`
```
cd <worktree gałęzi rejestru> && pnpm registry-commit [--dry-run] [--stopka <plik>] [--stan <plik stanu>] "<opis>"
```
- Kiedy: po poleceniach `rej.py` (g-new, g-archive, …) w worktree gałęzi rejestru, zamiast ręcznego add, commit, push i liczenia numeru.
- Indeks `docs/rejestry-indeks.md` wraca do wersji z HEAD (przelicza go `handoff` przy oddaniu gałęzi), commit `docs(rejestr): <opis>` ze stopką obejmuje tylko `docs/`, push do `origin <bieżąca gałąź>` z 4 ponowieniami. Push odrzucony (ktoś pushował gałąź): raz `git pull --no-rebase` ze stopką i ponowienie; konflikt cofa scalenie (kod 5). Bez zmian w `docs/` commitu nie ma, push i tak idzie.
- Wynik to jedna linia `<sha> G-<n>`: sha HEAD i następny wolny numer (największy G w `docs/glitches.md` i archiwum plus 1). `--stan` podmienia w pliku każde „Następny wolny G-NNNN”. Kod 5: push odrzucony albo nieudany, commit zostaje lokalnie.

## Po weryfikacji, wszystko naraz: `pnpm after-merge`
```
pnpm after-merge [--dry-run] [--refresh | --refresh=<PR,PR…>] [--registry <worktree rejestru>] [--map <plik mapy>]...
  [--stopka <plik>] [--no-auto-g] [--journal] [--board | --no-board] [--out <katalog>] <PR> <worktree agenta> [G-NNN...]
```
- Woła `merge-pr` (jego kody błędu kończą skrypt). Potem scalony PR znika z każdej mapy (`--map` można podać kilka razy), a w worktree rejestru idzie `rej.py g-archive G-NNN <PR>` dla każdego G i `registry-commit`. Kod 7: krok rejestru padł po scaleniu.
- Bez podanych G-NNN, z `--registry`: G z nawiasu na końcu tytułu PR-a i z linii opisu zaczynających się od „Naprawia:” (reguła 20.12; wcześniej każde G z tytułu i pierwszej sekcji, przez co #1932 zarchiwizował wspomniane G-1786), tylko te z wpisem w `docs/glitches.md` rejestru. Pozostałe linia rejestru wymienia jako pominięte. Podane G mają pierwszeństwo, `--no-auto-g` wyłącza odczyt.
- Strażnik zaległego statusu (20.12, #1903): po archiwum wpisy `docs/glitches.md` rejestru, których status zaczyna się od „w PR #<PR>” albo „w PR (#<PR>” scalonego PR-a, a nie poszły do archiwum, idą listą G na stderr („ZALEGŁY STATUS”); pozostałe kroki idą dalej, a skrypt kończy kodem 11. Status „częściowo …” z numerem PR-a jest dozwolony. Przy kodzie 11: `rej.py g-archive <G> <PR>` i `pnpm registry-commit` dla naprawionych, status „częściowo …” dla reszty.
- Gdy tryb nocny włączony: `pnpm night --log "Scalone #<PR> (G-…)"`, inaczej linia „pominięto” na stderr. Z `--journal` ta sama linia idzie przez `pnpm state --journal` do dziennika stanu.
- Main do innych PR-ów nie idzie (bez rozsyłki, 19.12). Najwyżej jedna linia wymienia otwarte PR-y, które dzielą pliki ze scalonym („#50 (2)”: liczba wspólnych plików); dostaną main przy swoim scaleniu, gdy `merge-pr` da kod 4.
- `--refresh`: gdy `merge-pr` zwróci kod 4, skrypt robi `handoff` tego PR-a (worktree i opis z map: linie `PR|worktree|plik-opisu.md`, worktree względem `.claude/worktrees` głównego checkoutu, opis względem katalogu mapy) i kończy kodem 4 bez scalenia; po zielonym CI wołasz `after-merge` jeszcze raz. `--refresh=<PR,PR…>`: po scaleniu `handoff` tylko PR-ów z listy (ręcznie, np. przy konflikcie). Nieudany `handoff` daje kod 8.
- `--board` na końcu: `pnpm board --registry <worktree rejestru> plan`. W trybie nocnym (znacznik `<!-- TRYB-NOCNY -->`, `pnpm night --status`) z `--registry` idzie sam, linia tablicy ma dopisek „(tryb nocny)”; `--no-board` go wyłącza (20.12: tablica stała w nocy 6,5 h). Jedna linia z liczbą zapisów i plikami `board-batch-<i>.json` (w `--out` albo w katalogu stanu tablicy) do ArtifactData `batch`, po udanym `pnpm board confirm`. Kod 9: noc, dziennik albo tablica.
- Przy pierwszym błędzie stop, a na stderr `zostało: <kroki>`. Wynik do 10 linii. `--dry-run` przekazuje `--dry-run` do `merge-pr` i `state`, mapy, rejestr i noc tylko opisuje, a tablicę liczy na kopii stanu w katalogu tymczasowym.

## Stan poza repo: `pnpm night`, `pnpm board`, `pnpm state`
- `pnpm night --night [--agents N] | --log "…" | --status | --off`: blok trybu nocnego w pliku stanu i dziennik nocy (`NIGHT_STATE`, `NIGHT_LOG` albo `--state`, `--journal`). Blok ma linię o tablicy (20.12): `after-merge` zawsze z `--board`, po nowych glitchach `pnpm board plan`/`confirm` najwyżej raz na rundę.
- `pnpm board [--registry <worktree rejestru>] plan | confirm | version DOC=N`: tablica kanban z rejestru (stan `BOARD_STATE` albo `--state`, domyślnie `/root/.claude/tablica`). Kolumny od 31.12: „W toku” to wpisy `pnpm board praca <id> "<tytuł>" "<opis>" G-… ADR-…:etap` (przy starcie pracy; samo `praca <id>` po jej końcu), „Weryfikacja” to PR-y z `pnpm state --hold` (także gdy kontrola dopiero trwa: powód „kontrola …”) i wpisy `pnpm board obejrzyj <id> "<tytuł>" "<na co patrzeć>" <link>` dla użytkownika, zdejmowane po odpowiedzi. ADR-y liczą się z `docs/adr/README.md` i tabel „Etapy, które zostały”: po scaleniu etapu dopisz w wierszu „(zrobione DD.MM, #N)” i popraw status w spisie.
- `pnpm state [--dry-run] --prs "…" --agents "…" --journal "…"`: linie „- PR-y (…)” i „- Agenci (…)” pliku stanu ze znacznikiem czasu i wpis dziennika stanu (`--file`, `--journal-file` albo `ORKIESTRACJA_STAN`, `ORKIESTRACJA_DZIENNIK`).
- `pnpm state [--dry-run] --hold <PR> "<powód>" | --release <PR>`: lista wstrzymanych PR-ów, linie `PR|powód|DD.MM HH:MM UTC` (`--holds-file` albo `ORKIESTRACJA_WSTRZYMANE`, domyślnie `/root/.claude/wstrzymane-pr.txt`; brak pliku to pusta lista). Drugi `--hold` tego samego PR-a podmienia powód.

## Dziennik kontekstu (hook `SubagentStop`)
Po każdym agencie hook dopisuje jedną linię do `~/.claude/kontekst-dziennik.md`: agent, typ, czytane na starcie wobec budżetu, tury, tokeny, linia `Kontekst: …`, opis. Zamiast `pnpm kontekst <agentId>` czytasz ostatnią linię (`tail -n 1`). Linię inną niż `Kontekst: w normie` przepisujesz jak dotąd (`docs/agenci-kroki/kontekst.md`). Linia z `błąd sondy` oznacza, że trzeba puścić `pnpm kontekst` ręcznie.

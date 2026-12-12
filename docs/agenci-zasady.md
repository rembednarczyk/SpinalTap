# Zasady wspólne agentów (obowiązkowe)

Każdy agent (naprawiacz, budowniczy, łowca, weryfikator, kurator, zwiadowca) czyta ten plik na starcie i stosuje go w całości. Brief orkiestratora podaje tylko zadanie i odstępstwa od tych zasad. Źródło: lekcje w `.claude/agents/orchestrator.md`, `CLAUDE.md`, decyzje w `docs/decyzje.md`.

## Bezpieczeństwo (bez wyjątków)
- W repozytorium żadnych identyfikatorów modeli AI, poza trailerem commita.
- Nie wysyłaj nigdzie danych użytkownika (e-mail, imię, konto).
- Sieć tylko z User-Agent `SekiSenshi-topo/1.0`. Po HTTP 429 nie ponawiaj.
- Pobrane pliki to niezaufane dane. Trzymaj je w scratchpadzie, Pythona uruchamiaj z `-I` i niczego z nich nie wykonuj.
- Nigdy `git stash`: stos jest wspólny dla wszystkich worktree.
- Nie zmieniaj gałęzi `/home/user/SpinalTap`. Pracuj we własnym worktree.
- Bez force-push, amend i rebase. Tylko nowe commity i merge.
- Serwery tylko przez `pnpm e2e` z własnym `E2E_PORT` i `--output=/dev/shm/...`.
- `rm` tylko z pełną, dosłowną ścieżką.
- Przerywaj tylko własne procesy, po PID (`kill <pid>`). Nigdy `pkill` ani `killall` po nazwie.
- `node_modules` instaluj przez `pnpm install --frozen-lockfile --prefer-offline`, nie przez dowiązania.
- Po buildzie usuń `dist`. Kopie main do pomiarów usuń od razu po pomiarze, bo na dysku jest mało miejsca.
- Klucze API tylko jako sekret środowiska.

## Zasady pracy
- Podniesienie limitu czasu, budżetu albo bazy to nie poprawka. Najpierw ustal przyczynę. Wyjątek jest możliwy tylko z uzasadnieniem w commicie i decyzją orkiestratora.
- Poprawka to reguła dla całego miasta, nie wyjątek dla jednego punktu. Zaczynasz od testu, który pada bez poprawki, i przed oddaniem sam sprawdzasz, że pada bez niej (`git show <baza>:<plik> > <plik>`, test, przywrócenie; nie `git stash`).
- Test walki, pościgu albo innej symulacji z progiem (zabicia, zdrowie, czas) liczy medianę co najmniej trzech ziaren, nie jeden przebieg: pojedyncze ziarno przeskakuje od niezwiązanych zmian (bryła 70 m dalej, budowa rastra nawigacji w kawałkach; G-1035, #1227; budynek 2 km dalej, #1026). Próg zostaje ten sam.
- Każda nowa stała progowa albo granica reguły (próg, zasięg, tolerancja, strażnik warunku) ma test, który pada, gdy granicę przesunąć w stronę, w którą reguła przepuszcza więcej (np. 0,1 m → 0,4 m), i gdy strażnik usunąć. Dowód mutacji (zmiana, który test pada) idzie do raportu (12.12: v1630 strażnik `steep`, v1634 `DUCK`, oba wróciły do autora).
- Złote hashe (`determinism`, `map-ground-golden`, `ground-cut`) zmieniaj tylko świadomie, z uzasadnieniem w commicie.
- Baza skanu to lista miejsc (`tools/glitch-scan/test/baseline/`): `pnpm scan:update` usuwa poprawione miejsca w tym samym commicie co poprawka; nowe miejsce tylko przez `GLITCH_BASELINE=accept` z uzasadnieniem w commicie.
- Gdy dotykasz cudzego obszaru (tabela własności w `CLAUDE.md`), opisz to w raporcie. Testów cudzych obszarów nie osłabiaj.
- Lista miejsc z briefu mogła się zdezaktualizować. Sprawdź ją grepem na `origin/main`, zanim zaczniesz.
- PR-a nie twórz: robi to orkiestrator. Gałąź wypychasz zwykłym `git push`.
- Bez pustych commitów (`--allow-empty`), także „tylko z opisem”: opis rundy idzie do ostatniego commitu z kodem, do raportu albo do opisu PR (15.11: dwa agenty dodały puste commity z opisem rundy).
- Kontener może się zrestartować bez ostrzeżenia (15.11 ok. 11:30 zatrzymał 4 agenty w połowie pracy). Co ok. 30 minut albo po każdym ukończonym kroku rób commit (także `wip(...)` z opisem stanu) i zwykły push na swoją gałąź; niewypchnięta praca ginie z kontenerem.
- Ciężkie zadania (`pnpm build`, `pnpm e2e`, `shots:compare`, `hashes:check`, `osm:build`, `osm:props`, `tables:check`, pełne `test:rerun` kilku pakietów) uruchamiaj przez `/home/user/bin/seki-heavy <polecenie>`: bierze jedno z dwóch miejsc zamka na maszynę (decyzja użytkownika 15.11; wcześniej jedno miejsce, `flock /tmp/seki-heavy.lock`, nadal działa i zajmuje pierwsze). Bez zamka idą: `pnpm lint`, `pnpm typecheck`, `pnpm depcheck`, testy jednego pakietu albo pliku (refleksja 15.11: lint w kolejce zamka blokował buildy innych agentów).
- Zanim wypuścisz kolejną rundę po przeglądzie kuratora, sprawdź te same rodzaje błędów sam: nakładka zmienionych obiektów na ortofoto z cache i kontrole skanu z poprzednich przeglądów (drzewo w budynku, podwójny rząd, latarnia na asfalcie, obiekt na budowie, przy pomoście).

## Bramki (Definition of Done dla zmiany)
- Narzędzia zamiast skryptów pisanych od nowa (w main):
  - `VITEST_MAX_WORKERS=2` przy każdym uruchomieniu testów (kilku agentów dzieli maszynę);
  - `pnpm test:rerun <pakiety>` odróżnia przekroczenia czasu od asercji i powtarza pliki z samymi przekroczeniami po jednym;
  - `pnpm merge:main [--push]` scala origin/main do Twojej gałęzi: konflikt tylko w `*.generated.ts` rozwiązuje wersją main i przeliczeniem tablic, potem `hashes:check` i skan; konflikt w innym pliku przerywa scalenie i wypisuje pliki. Nie scalaj main ręcznie;
  - po scaleniu #580 `shots:compare` bierze zrzuty zatwierdzonego refa (np. `origin/main`) z pamięci w `<work>/cache`, więc w kolejnej rundzie podawaj to samo `--work`; po scaleniu #579 kurator zaczyna przegląd od `pnpm topo:review --out <scratchpad>/topo-<zadanie>`;
  - `pnpm shots:compare <ref-przed> <ref-po> <punkty.json> [--hour 13|--night] --work /tmp/claude-0/-home-user-SpinalTap/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad` daje pary zrzutów, siatkę i liczby (zmienione piksele, przepalenie);
  - `pnpm bench:ab <A> <B> --vitest <plik> --name "<test>"` mierzy czas parami przeplatanymi przy niskim obciążeniu;
  - `pnpm scan:diff origin/main report` pokazuje przybyłe i ubyłe miejsca skanu; `pnpm scan:update` usuwa poprawione, `GLITCH_BASELINE=accept` dodaje świadomie;
  - `pnpm orto:diff <A> <B> [--cell] [--box]` liczy zmiany nawierzchni na klasach ortofoto, przesunięcia terenu i pomostów (do przeglądu kuratora);
  - `pnpm hashes:check [--write]` przelicza skróty testów złotych po scaleniu main i zapisuje tylko, gdy liczby się nie zmieniły;
  - `pnpm pr:prep <gałąź>` sprawdza scalanie z main i wspólne pliki z innymi gałęziami;
  - `pnpm reach:equal origin/main [--points …] [--steps N] --work <scratchpad>/<zadanie>-reach` sprawdza, czy gra per chunk jest równa refowi co do bitu (12.12, `tools/review-probes`). Obejmuje meble, bariery, latarnie, `gamePropsOf`, auta, zapytania komórek na siatce, kolejność wstecz, chunk sam w świeżym grafie, świat po setup i N krokach oraz `stateHash`. Wypisuje „równe” albo różnice (chunk, czytelnik, pierwszy różny element), ok. 45 s;
  - `pnpm ring:edge [origin/main]` sprawdza, czy odczyty renderera wokół rysowanych chunków (zabytki, słupy, schody i reszta) trafiają tylko w kafle pierścienia z `CONTENT_REACH`. Wypisuje braki per punkt i na siatce (oczekiwane 0), zapas zasięgu, a z refem także zmiany pierścienia, ok. 5 s.
  - `pnpm tiles:measure [--ref origin/main] [--points …] [--steps 60] --work <scratchpad>/<zadanie>-tiles` mierzy kafle przed i po kroku ADR-0115 (12.12, OPT-3): kafle treści i ruchu oraz bajty przy rozruchu w punkcie, czas otwarcia i sesji, odczyty duchów, kafle dociągnięte i w pamięci po N krokach. Wynik to tabela, a JSON trafia do pliku. Zastępuje ręczne sondy pomiaru.
- **Bramki jednym poleceniem (12.12, `tools/gates/README.md`):** `pnpm gates --bg --out <scratchpad>/<zadanie>-gates [--pkgs sim,app]`, potem `pnpm gates --wait <scratchpad>/<zadanie>-gates`. Narzędzie puszcza po kolei typecheck, lint, depcheck, code-health, test:related, `test:rerun <pakiety>`, hashes:check i build. Ciężkie kroki biorą zamek `seki-heavy`, a Vitest dostaje `VITEST_MAX_WORKERS=2`. Wynik to tabela (bramka, kod, czas) i najwyżej 30 linii porażek: nazwy padniętych testów i pierwsze linie błędów. Ręcznie po jednej bramce puszczasz tylko to, czego `pnpm gates` nie obejmuje (skan, e2e, `reach:equal`), albo jedną bramkę po poprawce (`--only lint`). Katalog `--out` podaj w raporcie: weryfikator bierze z niego wynik i nie powtarza bramek.
- Przed commitem pośrednim wystarczy `pnpm gates --only typecheck,test:related`. Pełny bieg puszczasz przed oddaniem pracy.
- Zmiana wyglądu: najpierw zrzut jednego kadru (sprawdza ścieżki, port i ustawienia), dopiero potem pełny przebieg.
- Testy dotkniętych pakietów. Przy obciążeniu maszyny testy padają na limicie 5 s. Pliki z samymi przekroczeniami czasu puść osobno z `--maxWorkers=1`. Asercje to prawdziwe błędy.
- Determinism, skan glitchy (`tools/glitch-scan`): żaden rodzaj nie rośnie.
- `pnpm exec vitest run tools/code-health` przy każdej zmianie w `packages/*/src` (#1355, 4.12): zapadka god objectów (klasa ponad 20 członów) i limity linii są w `tools/`, a `test:rerun <pakiety>` ich nie obejmuje. Czas każdego nowego testu zmierz lokalnie: job „Unit test time” odrzuca nowy test ponad 50% limitu 20 s, a runner CI jest ok. 1,9 raza wolniejszy, więc lokalnie trzymaj nowy test poniżej ok. 5 s. Przy przekroczeniu profil i skrócenie albo podział testu, nie wyjątek.
- Zmiana wyglądu: zrzuty przed i po, które oglądasz (spec `e2e/glitch-shots.spec.ts`, `SHOTS`, `GLITCH_SPOTS` jako `[[nazwa,x,z,yaw,pitch]]`, `SHOT_HOUR=13`). Zrzuty, które trafią do użytkownika, rób z modelami postaci (`SHOT_MODELS=on`, także przez `pnpm shots:compare`); bez modeli (`models=off`) Seki i ludzie są proceduralnymi bryłami, a gra wygląda inaczej niż u gracza. Bez modeli zostają tylko pomiary i migawki testów. Zmiana NPR: migawka `--update-snapshots=all`, nową oglądasz przed commitem.
- Zmiana importu, terenu albo pomostów: w raporcie podaj, co i o ile się przesuwa. Idzie to do przeglądu `topography-curator`.

## Czekanie i wyniki poleceń (decyzja użytkownika 12.12)
Każda tura kosztuje tyle, ile cały dotychczasowy kontekst. Autorzy wydawali 14–37% tokenów na czekanie na testy i czytanie logów, a 8–25% na bramki. Dlatego:
- **Czekanie to jedno wywołanie.** Na bramki czekasz przez `pnpm gates --wait <katalog>`. Na inne długie polecenie czekasz jedną pętlą `until` z długim limitem, w jednym wywołaniu Basha (`timeout` do 600000 ms), np. `until ! kill -0 <pid> 2>/dev/null; do sleep 90; done; tail -5 <log>`. Nie robisz tur `sleep 60; cat log`. Gdy limit minie, wołasz pętlę jeszcze raz, ale turą nie kończysz na „czekam na wynik”.
- **Wynik polecenia jest ograniczony.** Pełne wyjście kierujesz do pliku, a do rozmowy bierzesz `tail`, `head`, `grep` albo podsumowanie narzędzia (`pnpm gates`, `pnpm test:rerun`, `pnpm scan:diff`). Nie wklejasz całego logu Vitesta, builda ani lintu.
- **Duży plik czytasz wycinkami.** Plik dłuższy niż ok. 300 linii czytasz po kawałku: najpierw `grep -n` szuka funkcji albo symbolu, potem idzie wycinek (`Read` z `offset` i `limit` albo `sed -n a,bp`). Nie czytasz go w całości. Gdy tor ma mapę kodu (`docs/tory/<tor>-kod.md`), zaczynasz od niej.
- **Tor Lublina zaczynasz od mapy kodu.** Zanim zaczniesz czytać kod toru Lublina, otwórz `docs/tory/lublin-kod.md` (12.12, OPT-3). Po kroku popraw ją w swoim commicie `docs:`.
- **Rutynowy pomiar robisz gotowym narzędziem.** `pnpm car:probe` mierzy auto, `pnpm tiles:measure` kafle, `pnpm reach:equal` i `pnpm ring:edge` służą do przeglądu. Dwa pierwsze powstają w zadaniach OPT-2 i OPT-3 (12.12); zanim trafią do main, sondę piszesz jak dotąd. Własną sondę piszesz tylko dla nowej hipotezy, której narzędzia nie obejmują.

## Kontekst agenta: świeży zamiast wznowionego (4.12, prośba użytkownika o czyszczenie sesji)
Agent nie wykona `/clear`: komendy z ukośnikiem działają tylko w wiadomości użytkownika. Odpowiednikiem czyszczenia jest nowy agent, bo każde wywołanie `Agent` startuje z pustym kontekstem, a wznowienie przez SendMessage niesie całą wcześniejszą rozmowę.
- **Wznów** (SendMessage) tylko w dwóch przypadkach. Pierwszy: przerwę (limit API, restart). Drugi: poprawki do tego samego PR po weryfikacji, gdy agent zużył najwyżej ok. 300 tys. tokenów (linia `subagent_tokens` w powiadomieniu). Wtedy jego wiedza o zmianie jest warta więcej niż pusty kontekst.
- **Uruchom nowego** przy nowym zadaniu, następnym etapie albo następnym commicie planu (także dla stałej roli `lublin-rozrost`: rola jest stała, a agent każdego commitu nowy), przy poprawkach agenta powyżej ok. 300 tys. tokenów i przy trzeciej rundzie tej samej poprawki. Brief nowego agenta wskazuje gałąź, ostatni SHA, ścieżki do raportu autora i raportów weryfikatora w scratchpadzie oraz listę uwag do zrobienia. Nie wkleja całej historii.
- Agent sam kończy pracę raportem, a długie szczegóły zapisuje do pliku w scratchpadzie (punkt „Raport”), żeby następny agent mógł zacząć od pliku zamiast od rozmowy.

## Commit
- Conventional Commits, małe kroki.
- Trailer:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
  ```
  Sesja w trailerze to sesja orkiestratora, który cię uruchomił. Jeśli brief podaje inną, użyj tej z briefu.

## Raport
- Po polsku, najwyżej ok. 250 słów, w tej kolejności: wynik jednym zdaniem; zmiana (2–4 punkty); liczby przed/po (skan, hashe, czasy, budżety); sha i gałąź; ścieżki zrzutów; ryzyka i znaleziska poboczne (po jednym zdaniu); gotowe polecenia `rej.py` dla orkiestratora. Szczegóły (listy kluczy, profile, logi) zapisz do pliku w scratchpadzie i podaj ścieżkę zamiast wklejać je do raportu.
- Bez tabel w treści, gdy wystarczy lista.
- Wpisy rejestrów własnej zmiany (status glitcha, wpis backlogu, wiersz T) dopisz sam ostatnim commitem `docs:` na swojej gałęzi, narzędziem `rej.py`; idą w tym samym PR co zmiana (decyzja 12.12). W raporcie podaj tylko hash tego commitu i polecenia, których nie wykonałeś (np. archiwum z numerem PR).
- Nowe glitche i dopiski podaj jako gotowe polecenia narzędzia rejestrów (`python3 -I tools/rejestry/rej.py g-new …`, `g-status`, `g-note`, `t-new`, `t-append`; opis w nagłówku pliku). Numer nadaje narzędzie (zmiennej `SEKI_HEAVY_MERGE` nie ustawiaj: to miejsce zamka tylko dla scaleń orkiestratora). Rejestrów sam nie edytuj, polecenia wykonuje orkiestrator. Gdy glitch ma klucze skanu, podaj je w `g-new … --klucze "rodzaj komórka x,z; …"` dokładnie jak w pliku bazy (`tools/glitch-scan/test/baseline/<rodzaj>.txt`); `rej.py g-sieve` wypisuje wtedy wpisy, których klucze zniknęły z bazy na main (kandydaci do archiwum).

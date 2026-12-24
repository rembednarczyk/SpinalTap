# Brief: ogłuszenie celu zalicza neutralizację

Rola: feature-builder, pakiet sim (+ kontrakt core, jeśli trzeba). Decyzja użytkownika 13.12: ogłuszenie zalicza zadanie neutralizacji. Gałąź `feat/ogluszenie-neutralizacja`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ogluszenie-raport.md`. Budżet startu 30 tys.

## Stan dziś (rozpoznanie)
- Licznik tylko przy śmierci: `death-system.ts:130-145` (`dead:<key>`, `killed:<tag>`, `core/state/flags.ts:12`), kontrakt eliminate/protect `checkContractCleared` (`death-system.ts:62-70`), M0 `eliminate_courier` czeka na `killed:` (`core/quest/definitions.ts:45`). Ogłuszenie: TakedownDone lethal:false, `unconscious`. Wyjątek: `smokerDown` (`contract-plan-system.ts:33`) już liczy ogłuszonego.
- Budzenie: `body-watch-system.ts:18-20,183` (WAKE_TIME 6 s, WAKE_REACH 2 m); po uśpieniu chunka przytomny (ADR-0119, `docs/decyzje.md`:175). Odznaka clean: `scoring.ts:74`.

## Do zrobienia (decyzja użytkownika)
1. Ogłuszenie celu kontraktu eliminate (a także celu M0, kurier) zalicza neutralizację od razu: nowa flaga (np. `down:<key>` lub wspólna `neutralized:<key>`), którą czytają `checkContractCleared` i definicja M0. Zabicie działa jak dotąd. Nie podwajaj liczenia (ogłuszony, potem zabity lub schowany w pojemniku = jedna neutralizacja). Kontrakt protect bez zmian znaczenia (cel ochrony ogłuszony nie jest „zabity”); opisz w raporcie, co przyjąłeś.
2. Ogłuszony cel zaliczony w ten sposób nie budzi się: ani od znalazcy, ani po uśpieniu chunka (jakby skrępowany). Zwykli strażnicy budzą się jak dotąd.
3. Odznaka clean bez zmian (ogłuszenie jej nie psuje). `smokerDown` ujednolić z nową flagą, jeśli to proste.
4. Zapis: jeśli dochodzi stan (flaga trwała zapisuje się już przez flagi; „nie budzi się” może wymagać pola), `SAVE_SCHEMA_VERSION` + migracja z testem. Złoty hash: jeśli się zmienia, stop i raport.
5. Dopisek do ADR-0119 (sekcja „Wykonanie” z datą) i wpis w `docs/decyzje.md` (13.12: ogłuszenie zalicza neutralizację, cel nie budzi się). Tekst dla gracza (opis celu kontraktu, jeśli mówi „zabij”) w `i18n/{en,pl}`. Plik w `changelog.d/`.
6. Testy bez przeglądarki: kontrakt eliminate zakończony samym ogłuszeniem; M0 zaliczony ogłuszeniem kuriera; ogłuszony cel nie wstaje od znalazcy ani po uśpieniu chunka; strażnik wstaje jak dotąd; zapis i wczytanie po ogłuszeniu celu. `pnpm dowod`, mutacje, `pnpm gates --skip test:rerun`.

## Zasady
Uwaga na równoległą pracę: etap policji 5b2 (`crime-system`, `police-*`) i sprzedawcy (dialogi). Nie ruszaj ich plików. Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`. Nowe testy do 50% limitu w tempie main. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.

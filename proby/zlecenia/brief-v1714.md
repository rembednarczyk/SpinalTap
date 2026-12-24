# Brief: weryfikacja PR #1714 (G-1268, obrót koła przy nowym poślizgu; G-1201)

Rola: change-verifier. Gałąź `fix/g1268-zrzut-przodem` (head 277061d5), worktree autora `/home/user/SpinalTap/.claude/worktrees/agent-a9d812d6688172201` (tylko odczyt; własne próby: `git fetch origin fix/g1268-zrzut-przodem && git checkout -b v1714 FETCH_HEAD`). Werdykt PRZYJĘTE albo NIE PRZYJĘTE, raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1714-raport.md`. Budżet startu 20 tys.

## Wejścia
- Opis PR (`gh api repos/rembednarczyk/SpinalTap/pulls/1714 --jq .body`), raport autora `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-raport.md`, sonda `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-probe-final2/car-probe.txt`, dowód, mutacje, bramki w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1268-*`.
- Decyzja użytkownika 13.12 w `docs/decyzje.md` (rów i pole przyjęte). G-1268, G-1201, G-1234, G-1279..G-1281 grepem w `docs/glitches.md`.
- CI: `gh api "repos/rembednarczyk/SpinalTap/commits/277061d56d8f6b21df1e341077398afa59807ccd/check-runs?per_page=100"`.

## Sprawdź (szukasz powodów, by nie przyjąć)
1. Regresje poza zakresem decyzji: czy coś poza rowem przez maskę i polem jest gorsze (hamowanie, ruszanie na zboczu, skoki, poślizg na zakręcie, AI ruchu ulicznego, radiowóz). Sonda autora: 2 regresje, 4 lepiej, 24 bez zmian. Odtwórz jedną rodzinę.
2. Zmiana miary pola w `tools/car-probes` (od kroku 1): czy nie ukrywa regresji, która na main była widoczna w krokach 1+.
3. Koszt: `driveCar` wolniejszy o ok. 20%. W CI dwa testy już przekraczają 20 s (`hover-lublin` G-1158, poprawiony w #1712; `contract-raid` raid_east 20,5 s na #1711). Zmierz lokalnie najwolniejsze testy sim z `driveCar` na main i na gałęzi; wskaż te, które przekroczą 50% limitu w tempie CI (ok. 5× lokalnie).
4. Zapis i wczytanie w trakcie lądowania na rozkręconych kołach i przy pełzaniu dają ten sam przebieg.
5. Mutacje 5/5: czy każda nowa granica (lowSpeed 1,5 m/s, kierunek kontroli trakcji) ma mutację, która pada.

Nie edytujesz kodu. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Ciężkie komendy przez seki-heavy. Nie przełączaj gałęzi w cudzych worktree. Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każde sprawdzenie nie da wyniku; nie kończ tury z „czekam na wynik”.

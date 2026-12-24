Zadanie: druga runda G-1120 (PR #1402, gałąź `fix/hebi-wobec-nieuzbrojonej`, HEAD 71e4ea3e). Weryfikator nie przyjął zmiany. Przeczytaj najpierw:
- raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1120-raport.md;
- raport weryfikatora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1402-raport.md (oraz v1402-spares-final.tsv);
- pierwotny brief: brief-g1120.md w tym samym katalogu;
- docs/agenci-zasady.md, ADR-0070 (reputacja), ADR-0091 (tolerancja terytoriów), ADR-0046, ADR-0031.

Gałąź z origin (pracujesz na tej samej gałęzi PR-u, nowe commity na wierzchu, bez przepisywania historii):
`git fetch origin fix/hebi-wobec-nieuzbrojonej main && git checkout -b fix/hebi-wobec-nieuzbrojonej origin/fix/hebi-wobec-nieuzbrojonej && pnpm install --offline`
Jeśli main poszedł do przodu i coś koliduje, scal `origin/main` zwykłym merge (commit scalenia z obiema liniami stopki). Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina). Nie pushuj.

## Uwagi blokujące do naprawy
1. **Wroga frakcja.** `sparesUnarmed` (`packages/sim/src/systems/ai/ganger-restraint.ts:24-29`) nie patrzy na stanowisko frakcji. Sonda weryfikatora: reputacja Hebi −80, kurier m0 z 3 m przez 10 s daje 0 HP na HEAD (na bazie 34–46). W grze wystarczą 3 zabite Hebi zwarciem (stanowisko „hostile” od −12), żeby po obławie para m0 i lookout tylko patrzyły. Reguła ma nie chronić, gdy frakcja jest wobec Seki wroga (użyj istniejącej funkcji stanowiska z ADR-0070, nie nowego progu).
2. **Hakowanie nie kończy ochrony.** `scanner-system.ts:250-266` (`shortCircuit`) ustawia tylko `lastHitBy` i `search`, nie `alerted`; po Short Circuit na kurierze (80→45 HP) ani on, ani strażnik nie walczą. Raport i opis PR twierdziły inaczej: popraw opis w raporcie.
3. **Trwałość.** `lastHitBy` nie jest zapisywane, więc po wczytaniu uderzony ganger znów oszczędza. Propozycja weryfikatora, którą przyjmuję jako kierunek: trwały stan w domenie (np. flaga `struck:hebi` albo pole per frakcja, zależnie od tego, jak domena dziś trzyma podobne fakty), ustawiany, gdy gracz zrani, przejmie albo zhakuje członka frakcji przed `met_fixer`; reguła sprawdza ten stan. Sprawdź, czy dodanie flagi wymaga zmiany schematu zapisu: jeśli flagi to już zapisywany zbiór, nie podbijaj `SAVE_SCHEMA_VERSION`; jeśli potrzebne nowe pole, podbij z migracją i testem i dopisz linię w ADR-0116 (etap 3 planuje v55). Zbadaj, czy reguła jest wtedy prostsza (np. stan domeny zamiast `lastHitBy` per encja) i wybierz prostsze z uzasadnieniem.
4. **Znalezisko poboczne:** testy kontraktów (`m4-contracts` z retrieval i zapisem w połowie rajdu, `contract-variation`, `reputation-street`, `m4-docks`) grają w nowej grze bez `met_fixer`, więc strażnicy są teraz w nich oszczędzani i walka z nich zniknęła. W grze kontrakty są dopiero po `met_fixer`, więc te testy dostają jawnie `metKaito` (istniejący pomocnik), żeby sprawdzały walkę jak na main. Przeszukaj resztę testów sim i app pod tym kątem (gangerzy Hebi spoza terytorium, nowa gra, brak broni palnej) i wypisz w raporcie, które dostały pomocnik i dlaczego.

## Testy
- Nowe testy, które padają na 71e4ea3e i przechodzą po poprawce (mediana ziaren 7, 11, 77):
  - reputacja Hebi na poziomie wrogim: kurier m0 z 3 m walczy (> 10 HP w 10 s);
  - Short Circuit na kurierze: kurier i strażnik walczą;
  - zwarcie (albo przejęcie) na jednym członku: drugi z pary walczy;
  - zapis i wczytanie po ciosie przed `met_fixer`: po wczytaniu walka dalej (nie wraca ochrona).
- Dotychczasowe 7 testów `hebi-unarmed-restraint.test.ts` zielone. Każdy test poniżej ok. 5 s.
- Złoty hash podłogi tylko ręcznie, jeśli się zmieni (z nazwą reguły w commicie); test dwóch równych przebiegów Lublina zielony; combat-pace (ADR-0089) i W-3 bez zmian.

## Wzorzec
Jak w pierwszej rundzie: reguły zaangażowania i ocena zagrożenia w AI; trwała pamięć wrogości frakcji to wzorzec „faction memory / grudge” z gier z reputacją (Fallout NV: zabicie członka frakcji przesuwa reputację i zostaje w zapisie; Cyberpunk 2077: wrogość gangu po ataku). Opisz krótko, czym się różnimy.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem pełne testy sim, app i persistence (jeśli dotknięty zapis); `pnpm exec vitest run tools/code-health`; `pnpm hashes:check`; skan i18n bez nowych polskich literałów; uwaga na kontrolę czasu testów w CI (ADR-0083).

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw testy, potem poprawka); każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1120-r2-raport.md: odpowiedź na każdą z 4 uwag, wybrany stan trwały i decyzja o schemacie zapisu, testy z dowodem (padają na 71e4ea3e), lista testów z pomocnikiem, złoty hash, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.

# G-1981, G-2000, G-2002, G-2016, G-2053, G-2118: testy, które na wolnej maszynie GitHuba zatrzymują cudze PR-y
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/testy, gałąź fix/szybsze-testy od origin/main. Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-1981` (tylko odczyt). ADR-0046 „Decyzja”, ADR-0083, ADR-0109, docs/agenci-kroki/bramki.md.
Praca LEKKA: jeden vitest naraz (VITEST_MAX_WORKERS=1), przeglądarka najwyżej jedna i przez `/home/user/bin/seki-heavy` z timeout w środku.

## Po co
27.12 PR #2138 (mokra ulica) zatrzymał `police-round-parked`: trzy przejazdy w jednym teście, 80 % limitu. Naprawione w tamtym PR (nie ruszaj tego pliku). To samo spotyka coraz to inny test przy każdym wolnym runnerze.

## Kroki, każdy osobnym commitem
1. **Lista z pomiaru, nie z głowy.** Z artefaktów czasów testów ostatnich ok. 8 przebiegów CI (`gh api repos/rembednarczyk/spinaltap/actions/runs?…`, tylko odczyt; `tools/test-time/src/{artifacts,refresh,times}.ts` umieją je pobrać) zrób tabelę pojedynczych testów, które choć raz przekroczyły 50 % swojego limitu, i zadań, które przekroczyły 75 % swojego. Zapisz w S/testy/tabela.md.
2. **Testy jednostkowe** z tabeli (na pewno: traffic-wreck wąska ulica, traffic-bodies-beside, baked-terrain 2 testy, glitch-scan sign-in-cornice, alchemia-market, bridge-edges-ai, crowd „a shot sends them running”, determinism-cars, model-release kurosawa, jeśli nadal są wolne): cel najwyżej 40 % limitu w tempie main. Drogi w tej kolejności: jedna scena na przypadek (`it.each`), wspólna scena albo tabela raz w `beforeAll` z własnym limitem, krótsza scena z tym samym sprawdzeniem, mniej kosztowna budowa świata. Sprawdź, skąd bierze się nadwyżka pierwszych przypadków w pliku.
3. **E2E** (G-2000, G-2016): `models.spec` i `graphics-toggles.spec.ts:29` do 50 % limitu: rozdzielenie na osobne testy, start gry w `beforeAll`, krótsze dojście do kadru.
4. **Podział na części** (G-2002): odśwież `tools/test-time/data/file-times.json` istniejącym poleceniem, sprawdź równość części po zmianach. G-1872 (baked-terrain 32 ms) jest prawdopodobnie nieaktualny: potwierdź liczbą i napisz w raporcie.

## Granice
Nie podnosisz żadnego limitu ani progu, nie dodajesz wyjątków, nie pomijasz i nie wyłączasz testów, nie zmniejszasz liczby sprawdzeń, ziaren ani scen bez dowodu, że to samo łapie inny przypadek. Kodu produkcyjnego (`packages/*/src`) nie zmieniasz. `.github/workflows` tylko, gdy podział tego wymaga, i opisz to osobno.
Dowód, że test nadal łapie to samo: dla każdego skróconego testu uruchom mutacje z docs/mutacje, które go wskazują, a gdy ich nie ma, co najmniej dwie własne na pilnowanym kodzie, przez `pnpm mutate … --ci` (S/mutacje-ci.md; sprawdź, że test pada tak jak przed zmianą).

## Oddajesz
Tabela przed i po (test, czas lokalny, % limitu w CI przed; po zmianie szacunek i sposób). `pnpm gates` raz na końcu przez seki-heavy, jeden zmieniony spec e2e lokalnie przez `pnpm -s e2e` (drugi zostaje CI). Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-testy.md: pierwszy wiersz „Naprawia: …” tylko w pełni domknięte, części w osobnym akapicie; zakończenie jak w S/pr-start.md. Bez changelogu (gracz nic nie widzi). Bez pusha.

## Kolizje
Nie ruszaj testów, które zmieniają otwarte gałęzie: `police-*`, `traffic-parked-bend*` (PR #2139, #2138), `model-bounds*`, `vehicle-fleet*`, `start-pace*`, `model-textures*` (PR #2140), testy tułowia (`git diff --name-only origin/main...feat/tulow-z-klipow`), testy okien i zapisu (fix/okna-i-zapis). Jeśli któryś z nich jest w tabeli, wypisz go w raporcie. Rejestru nie edytujesz.

# Po H3: decyzje użytkownika z 22.12 o obrażeniach (packages/sim)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Start dopiero po scaleniu H3. Projekt i uwagi: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h3-projekt.md; decyzje: docs/decyzje.md „Jedna funkcja obrażeń H3”.
PR A, ostatni cios (G-1964, G-1172, G-1969): usuń keepKiller i style "keep"; lastHitBy to zawsze by (id auta, nigdy undefined, bo death-system.ts:177 bierze undefined za jej winę); styl przy aucie i wybuchu null. Rzut kończy się w spoczynku z run.by pierwszego auta: śmiertelne koło w ślizgu musi przekazać rzutowi swoje by i driver (run-over.ts:206-217, strike-run.ts:97-99), testy w obie strony (jej koło po cudzym aucie i odwrotnie). Drugie trafienie w już martwego nie zmienia sprawcy. Zmienia się też territory-system.ts:89 (gang nie mści się za cudze auto): test i changelog.
PR B, wybuch (G-1966, G-1967): napaść i morderstwo jak przy strzale; dla Seki pancerz i damageTaken, upadek bez zmian. Zmierz W-3 głośną drogą przed i po.
PR C, cudze trafienie (G-1968): bez jej udziału szukanie w miejscu jak Short Circuit, bez lastKnown Seki.
Każdy PR: test, który pada bez zmiany, changelog.d, weryfikator.

Dopisane 22.12 po weryfikacji H3 (pełny raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-h3-raport.md). Funkcja: packages/sim/src/world/deal-damage.ts.
- G-1968: pole alert potrzebuje trzeciej wartości (szuka na miejscu, bez znajomości pozycji); blow alarmuje sam (strike.ts:184), więc też musi się zmienić.
- G-1964: usunięcie keepKiller nie wystarczy. blow zapisuje sprawcę tylko z kierowcą, a run.by zostaje przy pierwszym aucie (run-over.ts:212-216). Trafienie martwego nadpisuje dziś sprawcę, a decyzja mówi o ostatnim ciosie, który zabił: martwy zachowuje sprawcę śmierci.
- G-1969: death-system.ts:177. G-1966 i G-1967: obecne pola wystarczą.
- Wiersze tabeli deal-damage-sites.test.ts z numerami G-1172 i G-1964 odwracasz świadomie, reszta tabeli bez zmian.

## Dopisek 22.12, 22:10 (oddanie)
Cała paczka u jednego autora: trzy gałęzie jedna na drugiej (fix/h3-a-ostatni-cios od świeżego origin/main, fix/h3-b-wybuch, fix/h3-c-cudze-trafienie), osobny commit i test na każdy glitch. Bez pusha. Złoty hash: jeśli się zmieni, zatrzymaj się na tym PR-ze, opisz przyczynę i nie zmieniaj go sam; pozostałe PR-y dokończ, o ile nie zależą. Opisy PR-ów: pr-h3-a.md, pr-h3-b.md, pr-h3-c.md w scratchpadzie orkiestratora; raport h3-poprawki-raport.md do 1500 znaków. Kolizje: G-1982..1985 (packages/ui, packages/app, audio), PR #2028 (engine, Transform.moves w core). Rejestru nie edytuj.

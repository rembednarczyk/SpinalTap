# ADR-0132 E0: poprawka obsady bez generatora (zgoda użytkownika 22.12)
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Etap: docs/adr/0132-generator-postaci-z-szesciu-widokow.md, wiersz E0, test przyjęcia E0, „Zapis i złoty hash”. Gałąź feat/adr0132-e0-obsada od świeżego origin/main (zanotuj sha).
Dane i podgląd przed i po z próby: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/potrzeby/ (looks-dzis.json, looks.json, tabela-obsady.tsv, szybkie-poprawki-przed-po.png). To propozycje: każdy wpis sprawdź w modelu gry, zanim go weźmiesz.
Zakres:
1. Pomarańczowy krawat szkolny u mężczyzn: krawat w kolorze stroju postaci, zgodnie z rolą. Kto ma krawat z powodu roli, zachowuje go w swoim kolorze.
2. Stałe włosy Tetsu, Hideo i Takumiego (dziś losowe z puli), fartuch Akane, kamizelka Tomo.
3. Dzieci: Hina i Nao na civilian.vrm w stroju dziecka, a mori.vrm wychodzi z puli dzieci. Sprawdź wszystkie pule i wpisy, z których może powstać dziecko, także w tle. Żadne dziecko nie może mieć odkrytego stroju dorosłej. Dodaj test, który to pilnuje dla każdego wpisu i każdej puli dziecięcej.
4. Brakujący wpis Archiwistki i test: każda nazwana postać z rozmową ma wpis w obsadzie. Test ma paść dziś, a przejść po zmianie.
5. Włosów Kaito i Kojiego nie zmieniaj: użytkownik najpierw obejrzy zrzut. Zrób im tylko propozycję przed i po.
Dowód dla użytkownika: zrzuty przed i po, ten sam kadr i światło: osobno dzieci, osobno czterech mężczyzn, osobno Kaito i Koji (propozycja). Podgląd z prawdziwym rendererem gry jest w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/podglad (skopiuj go do siebie, nie zmieniaj oryginału). Zapis: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e0-obsada/. Obejrzyj je sam, zanim oddasz.
Złoty hash bez zmian; jeśli cast.ts go zmienia, zatrzymaj tę część i opisz ją. Schemat zapisu bez zmian. Liczba plików VRM w pamięci (donorFiles, quality.ts) nie rośnie: podaj wartość przed i po.
Kolizje: ADR-0125 4b2a (packages/engine, animacje), G-1391 (packages/sim, policja), H1 P1 (packages/app). Nie dotykaj ich plików.
Nowy worktree: pnpm install --offline --frozen-lockfile. Bramki: VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates w tle, nigdy dwie naraz. Migawka NPR według docs/reguly-twarde.md, obejrzana przed commitem. Najwyżej jeden lokalny spec e2e. Changelog: plik w changelog.d. Nie kończ, dopóki każda bramka nie da wyniku. Nowe commity, bez pusha, rejestru nie edytuj.
Opis PR-a /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0132-e0.md, raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e0-raport.md.

DOPISEK: pierwszy, osobny commit w tej samej gałęzi to G-493 (magentowe piksele). Wpis: python3 -I tools/rejestry/rej.py show G-493 w /home/user/SpinalTap/.claude/worktrees/rejestr-1374. Obraz: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki/arkusz_magenta.png.
- Najpierw potwierdź wadę w pełnej grze zrzutem twarzy Seki, potem test, który pada (np. ścieżka ALPHATEST w toon-shader nie może oddać koloru wyciętego piksela).
- Sprawdź ten sam skutek na wszystkich plikach VRM z trybem MASK i na siatkach miasta z ALPHATEST, w obu ścieżkach (z TINT i bez), w przebiegu konturu, cienia i głębi. Podaj koszt klatki przed i po (discard wyłącza wczesny test głębi).
- Zrzuty przed i po: Seki z bliska, Kaito (klamra), dwie inne osoby, jedno drzewo albo krata z miasta.

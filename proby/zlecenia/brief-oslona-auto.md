# Paczka glitchy z areny: G-2120 (Hebi strzela przez murek) i G-2119 (przeskok przy wsiadaniu)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/oslona, gałąź fix/arena-oslona-auto z origin/main 3dc2928d0. Pełne wpisy: docs/glitches.md (grep po numerze). To praca LEKKA: gra żywa tylko przez podgląd areny (S/podglad-zywo.md, dział „Ruch”), przez seki-heavy; bez długich przebiegów.

## G-2120 (S3): Hebi strzela, gdy na obrazie jeszcze kuca za murkiem
Sytuacje `oslona` (trafia Seki przy 2,98 s) i `oslona-ranny` (2,65 s), murek 1,2 m. Symulacja ma go przy strzale prawie prosto (crouch < 0,3), a poza wstaje wolniej. Trzy sprawy we wpisie: (a) wspólne tempo wstawania w symulacji i w pozie, (b) czubek głowy kucającego ponad murkiem 1,2 m, (c) Seki po rozkazie schowania się w 0,5 s jest dopiero w połowie drogi.
Zacznij od pomiaru: kąt/wysokość głowy i lufy w pozie wobec `crouch` w symulacji, klatka po klatce. Kierunek: poza idzie za wartością z symulacji (jedno źródło czasu), a nie drugi zegar w rendererze. Tempo w SYMULACJI (trudność, czas wychylenia, liczby ganger/policja) zostaje bez zmian; gdyby bez jego zmiany się nie dało, oddaj wynik z liczbami, bez zmiany. Lufa w chwili strzału ma być nad górą murka na obrazie. (b) i (c): zmierz; napraw tylko, gdy to ta sama przyczyna, resztę opisz.

## G-2119 (S4): przez jedną klatkę Seki stoi pół metra dalej
Arena `auto` 0,60 s. Symulacja przestawia ją w jednym kroku od drzwi na środek auta (1,7 m, ok. 1,7 rad), a interpolacja między krokami daje obraz w połowie drogi. Kierunek: przeskok bez interpolacji. Sprawdź to samo przy WYSIADANIU, pasażerze/załodze, metrze i wczytaniu zapisu oraz przy Kairos (zwolniony czas). Rozróżnienie przeskoku od szybkiego ruchu (zryw, wybicie, auto 40 m/s, potrącenie) ma być jawne (np. znacznik z symulacji albo próg z uzasadnieniem), nie zgadywane; jeśli dotyka kontraktu w core, opisz to i zrób najmniejszą zmianę zgodną z ADR-0001.

## Dowód i warunki
1. Osobny commit na glitch: najpierw test, który pada, potem poprawka. Testy z obu stron progu; mutacje w docs/mutacje/arena-oslona-auto.json, `--ci` (S/mutacje-ci.md).
2. Paski z areny przed i po: `oslona`, `oslona-ranny`, `auto` (S/oslona/przed, S/oslona/po); obejrzyj je sam.
3. Stare osłony i strzelanie: zmiana AI gangsterów rusza też policję. Uruchom police-unit-golden, traffic-golden, determinism i testy osłon; złotego hasha nie zmieniasz (gdyby musiał, zatrzymaj się i opisz).
4. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu.
5. Opis PR: S/pr-oslona-auto.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: G-2120, G-2119” (tylko to, co naprawione), stopka jak w S/pr-rece2.md; plik w changelog.d.

## Kolizje
Równolegle: gałąź fix/rece-w-ciele (ręce: arm-*.ts, body-*.ts, character-animation.ts, character-poses.ts, melee-poses.ts, clips/leg*), wejdzie do main lada chwila. Te pliki czytaj z tamtej gałęzi i dotykaj możliwie mało; główna sesja scali main, zanim powstanie PR. `mgla` i `tusz` pracują w npr/*. Rejestru nie edytujesz; znaleziska poboczne wypisz w raporcie.

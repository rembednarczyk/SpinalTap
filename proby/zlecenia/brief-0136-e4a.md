# ADR-0136 etap 4a: auta z fizyką w czasie świata (G-1863)
Zasady: S/brief-rules.md, gdzie S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad.
ADR: docs/adr/0136-auta-potracaja-seki.md: „Kontekst” (zwolniony czas), §1.3, §1.4, wiersz etapu 4, „Test przyjęcia” (po 4a), „Decyzja G-1828”, „Zapis i złoty hash”. Rejestr: G-1863 i zamknięte G-1828 (grep).
Worktree: /home/user/SpinalTap/.claude/worktrees/zwolniony, gałąź fix/g1863-czas-aut, załóż z refactor/adr0136-e23-przeniesienia (03a0feb3, PR #2079 w CI; car-boarding.ts i car-seat.ts są już tam). Najpierw `pnpm install --offline --frozen-lockfile`. Gdy #2079 wejdzie do main (squash), scal origin/main przed bramkami; przy konflikcie w plikach z #2079 bierz stronę main i nałóż własną zmianę.

## Zakres, osobne commity
1. **Czas świata:** auto z fizyką bez Seki za kierownicą (radiowozy, auta gangu, auto pchnięte lub toczące się) jedzie z `ctx.dt × worldTimeScale(ctx)`. Jej auto dalej w `ctx.dt`. Przejrzyj WSZYSTKO, co dla tych aut odlicza czas albo zamienia prędkość na drogę w tym samym kroku: driveCar, tarcie i toczenie, kierowca radiowozu i jego przewidywania (droga hamowania, zapas przed człowiekiem), dym/kolizje, postój i utknięcie, światła i syrena, wysiadanie załogi. W raporcie tabela: miejsce, dziś, po zmianie, powód. Co ma zostać w czasie gracza, zostaw i napisz dlaczego.
2. **`realVelocity`:** jedno wspólne miejsce, które daje prędkość widoczną (`car.vel × skala` dla aut świata, `car.vel` dla jej auta), gotowe dla 4b. Podepnij tylko odbiorców, którzy bez tego dawaliby zły wynik już po 1. (np. unik przed autem, sygnał dla renderera, interpolacja, dźwięk). Zderzenia (`car-pair.ts`, `collideTraffic`) to etap 4b: nie ruszaj, ale opisz, co po 4a jest w nich chwilowo niedokładne i czy to gorsze niż dziś.
3. **Skręt PIT** (`world/police-pit.ts`): przejście na czas świata w tym samym PR-ze; usuń obejście z G-1828, które liczy krok fizyki osobno. Obrót radiowozu 26–30° ma wyjść tak samo bez skanera i ze skanerem (0,6) i przy przyspieszeniu.
4. **Luki testów znalezione w kontroli etapów 2 i 3** (zachowanie bez zmian): auto z ulicy a własne w `useCar` (kolejność wyboru) i zerowanie `look` po zabraniu auta; zerowanie `hornTime` w `stepWheel`; `reloading = 0` w `stagger`. Każdy test ma paść na mutacji, która dziś przechodzi (S/v-0136e23-mut2.json).

## Testy przyjęcia
- Radiowóz i auto ruchu przy skali 1, 0,6 i przy przyspieszeniu: ta sama skala drogi (droga w kroku ÷ droga przy skali 1), jej auto bez zmian. Pada bez zmiany.
- Przy skali 1 nic się nie zmienia: oba złote hashe, police-unit-golden i traffic-golden identyczne. Jeśli któryś się zmieni, znajdź przyczynę i opisz ją z proponowaną wartością; sam nie aktualizuj.
- `police-pit*` także przy skanerze. Wejście i wyjście ze skanera w środku jazdy, hamowania i skrętu PIT: bez skoku położenia i prędkości.
- Sonda z packages/sim/test/audit (player-strike.audit.ts, strike-probe.ts), punkt 5 „Skaner, radiowóz”: te same ziarna i progi (90 na 100 rzutów, co najmniej połowa HP). Uwaga: progiem jest stanie na pasie, przechodzenie to sama liczba (bramka 5, 22.12). Wynik wpisz do tabeli w ADR obok starego.
- Zapis: schemat bez zmian; wczytanie zapisu w trakcie pościgu działa jak dziś.

## Kolizje i poza zakresem
Równolegle: worktree dlonie i mrok (packages/engine), gen-material (tools/blender). W packages/engine wolno ruszyć tylko to, co wynika z pkt 2, i napisz to w raporcie. Poza zakresem: 4b, Striker, potrącenia, tempo pościgu (ADR-0116 6i).

## Oddanie
Bez przeglądarki. ADR: status etapu 4a i odstępstwa. Zmiana widoczna (radiowozy zwalniają przy skanerze): plik w changelog.d/ według wzoru sąsiednich. Mutacje: docs/mutacje/g1863-czas-aut.json, progi w obie strony. Opis PR: S/pr-0136-e4a.md (bez linii z tytułem, linia „Naprawia: G-1863”, stopka jak w S/pr-0136-e23.md).

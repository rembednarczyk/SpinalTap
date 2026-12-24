# Brief B3c6a (ADR-0115): czytelnicy całego miasta przy imporcie, przed startem z częścią miasta

Polecenie użytkownika 10.12: łańcuch Lublina B3c5c → migracja zapisu v58 → B3c6. Scalone: B3c5c4 (#1564), v58 (#1569). B3c6 z planu (ADR-0115, tabela, wiersz B3c6) jest za duży na jeden PR, więc dzielę go:
- **B3c6a (ten krok):** wszystko, co przy imporcie modułów gry albo przy pierwszym użyciu czyta całe miasto, ma działać nad rejestrem z częścią kafli. Wynik gry równy main, gra dalej wczytuje całe miasto.
- B3c6b: systemy ruchu nad częścią kafli (graf policji z kafli, `laneRoute`, `traffic-system`, ciała pojazdów; uwagi w „Wykonanie (B3c5c4)”).
- B3c6c: auta przy krawężniku nad częścią kafli (warunki kuratora #1503: `reach(name)`, test na 1_-1, `nearestWall`, `inBuilding`, `byLane`).
- B3c6d: rozruch z częścią miasta (etap `tiles` w `prepare(at)`, `toEnter` co klatkę, ekran błędu z ponowieniem).
Jeśli pomiar pokaże inny sensowny podział, zaproponuj go w raporcie.

## Start
- Gałąź `feat/mapa-kafle-b3c6a` od `origin/feat/zapis-v58-parked-taken` (aeb43205: main z #1564 i #1570 plus v58, PR #1569 czeka na CI przed merge). Gdy #1569 wejdzie do main, orkiestrator napisze; wtedy wciągnij `origin/main` merge'em (`git merge origin/main -m …` ze stopką), bez rebase.
- Przeczytaj: ADR-0115 (wiersz B3c6 w tabeli planu, „Dług B3c” w B3c1, „Czego B3c5c3b nie robi”, „Wykonanie (B3c5c4)”, uwagi o `LANDING_TOP` i wejściach metra), `docs/backlog.md` (akapit „Cały Lublin”), w scratchpadzie `skala-b3c5c4-raport.md` (§11) i `zapis-v58-raport.md` („Uwagi do B3c6”).
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres
1. **Pomiar przed zmianą.** Sonda duchów (jak w B3c1/B3c2) nad rejestrem wokół startu gry (kafle nabrzeża poza pamięcią) i wokół Nabrzeża (kafle Starego Miasta i Krakowskiego poza pamięcią). Importuj to, co importuje gra: `@seki/sim`, treść renderera (`mapcity`, `skyline-landmarks`, wnętrza, stacje), moduły app przy rozruchu sesji. Lista każdego błędu ducha z nazwą eksportu i rodzajem odczytu (import, pierwsze użycie, każda klatka). Tabela czytelników w ADR jak w B3c1.
2. **Naprawa czytelników z pomiaru**, co najmniej:
   - W7: `SKYLINE_LANDMARKS` (`packages/engine/src/renderer/mapcity/skyline-landmarks.ts`, dziś `lazyArray(() => castleGroup(...mapBuilding))`) pieczone do tabeli pod testem równości (`tables:check`), bo sylwetkę widać właśnie wtedy, gdy kafla zamku nie ma;
   - `LANDING_TOP` w `alchemia/arkady.ts` woła `mapHeight` przy imporcie: leniwie albo pieczone;
   - `INTERIORS`/`interiors()`, `METRO_STATIONS`, `kioskAt`, `SHAFTS`, lampy pokoi: leniwe per wpis albo pieczone (wybierz po pomiarze i uzasadnij);
   - czytelnicy `PARKED_CARS` poza grą (eksport dla `glitch-scan`, testy): na `parkedCarsOf` albo lista budowana poza grą, jeśli to mały koszt; inaczej opisz w raporcie.
   Obszary cudze (engine, app) zmieniaj minimalnie i wypisz w raporcie.
3. **Gorący czytelnicy duchów:** duch to `Proxy`. Sonda: które moduły czytają pola chunków co klatkę i czy mogą trafić na ducha. Wynik w raporcie i ADR; naprawa tylko tam, gdzie mała, reszta jako lista do B3c6b–d.
4. **Test:** import modułów gry nad rejestrem wokół startu i wokół Nabrzeża bez błędu ducha; mutacja (np. przywrócenie `lazyArray` nad `mapBuilding` w sylwetce) czerwona.
5. **Drobna poprawka z v58:** komentarz w `packages/persistence/src/parked-taken-places.ts` mówi, że G-978 „usuwa miejsce, przy którym nie stoi auto”; takie flagi zostają i nic nie robią. Popraw opis (osobny commit `docs` albo `fix`).
- Wzorce: World Partition (warstwa zawsze wczytana, pieczone dane dla dalekiego planu, jak HLOD dla sylwetki), Virtual Proxy i duch (PoEAA, Lazy Load), Lazy Initialization; opisz różnice w ADR-0115 („Wykonanie (B3c6a)”) i dopisz w tabeli planu podział B3c6 na a–d.
- Poza zakresem: systemy ruchu (B3c6b), auta przy krawężniku (B3c6c), rozruch z częścią miasta (B3c6d), zwalnianie (B3c8).

## Wynik gry równy main
Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check` (nowe tablice dopisane), skan bez nowych miejsc, orto 0, zapis bez zmian. Wygląd sylwetki zamku równy main: jeśli zmienia się rysowanie, migawka NPR według CLAUDE.md i obejrzyj ją.

## Testy
- Nowe testy krótkie: bramka „Unit test time” odrzuca nowy test ponad 50% limitu 20 s w tempie main. Pierwsze zbudowanie miasta jako oprawa pliku (`beforeAll(buildCity, CITY_BUILD_MS)`, jak #1451). Limitów nie podnosimy.
- Każdy nowy test pokazuje czerwień na mutacji (sonda mutacyjna w scratchpadzie, wynik w raporcie).
- `packages/persistence/src/migrations.ts` ma 494 z 500 linii: nie dopisuj tam nic.

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash bez zmian, test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence engine` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. e2e tylko `pnpm e2e e2e/smoke-play.spec.ts`, jeśli zmienia się rozruch w app; migawka NPR tylko przy zmianie rysowania. **Nie kończ pracy, dopóki każda bramka nie da wyniku; nie zostawiaj testów w tle i nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6a-raport.md`: pomiar (tabela czytelników), naprawy z dowodami i mutacjami, gorący czytelnicy, wzorce i różnice, bramki z logami (`scratchpad/b3c6a/`), czego nie sprawdzono, obszary cudze, podział B3c6b–d z zakresem każdego, gotowe polecenie rejestru (`b-append` do akapitu „Cały Lublin”). Odpowiedz krótko z commitami i nazwą gałęzi.

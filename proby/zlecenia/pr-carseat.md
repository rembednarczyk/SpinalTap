## Co
`packages/engine/test/car-seat-model.test.ts` szybciej, bez zmiany progów i kroków próbkowania. Pięć testów pliku przekraczało w CI połowę limitu nowego testu i „Unit test time” jest czerwone na main od #1322 (blokuje też #1328).

## Przyczyna (profil CPU, ADR-0083)
- Każdy test ładował pliki postaci od nowa; loader glTF przy ładowaniu skóruje każdy wierzchołek siatki ze szkieletem, żeby policzyć bryłę ograniczającą (ok. 0,6 s na postać).
- Pętla „nad dachem” tworzyła dwa `Vector3` na wierzchołek na klatkę; zbieranie śmieci to 1/3 czasu testu.

## Zmiana
- Scena, którą test tylko czyta (stawy biodrowe, podłoga bohaterki), przechodzi do następnego testu, który sadza te same postacie w tym samym akcie. Ciągłość głowy i wyciąganie dają identyczne liczby ze sceną wspólną i świeżą (uruchomione obie drogi).
- „Nad dachem” liczone wprost z macierzy świata, bez wektora na wierzchołek. Porównanie z dawnym `skinned()` w 350 klatkach: zero różnic.
- Silniki scen zwalniane po teście (G-620).

## Liczby (lokalnie)
| test | przed | po |
|---|---|---|
| never throws a head | 4,2 s | 2,0 s |
| pulled: bent no further back | 3,4 s | 1,0 s |
| drive: drivers' pool under the roof | 3,4 s | 1,9 s |
| pulled: drivers' pool under the roof | 4,2 s | 2,2 s |
| drive: heroine under the roof | 3,5 s | 1,7 s |
| cały plik | 43 s | 23 s |

Najwolniejszy test pliku to teraz stawy biodrowe (2,8 s), które w CI mieściły się w limicie.

## Sprawdzone
`vitest run test/car-seat-model.test.ts` (8/8), `pnpm typecheck`, ESLint pliku. Wynik „Unit test time” w CI tego PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

# G-2033, G-2034, G-2032, G-2014, G-2012: drobne wady wyglądu postaci
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/postacie-drobne, gałąź fix/postacie-drobne z origin/main dc875c8bb (baza: `git merge-base HEAD origin/main`). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2033` (tylko odczyt). Praca LEKKA: jeden vitest naraz, przeglądarka pojedynczo i przez /home/user/bin/seki-heavy. Obrazy: `pnpm -s podglad:postac` (jeden arkusz naraz), S/podglad-zywo.md, a zdjęcia z gry na GitHubie według S/zdjecia-ci.md.

## Osobny commit i test na wpis
Najpierw odtwórz każdą wadę na bazie. Czego się nie da odtworzyć, zostaje bez poprawki, z opisem prób.
1. **G-2033** Skaner nie podświetla hełmu, czapki ani chusty (`scanTargets`, packages/engine/src/renderer/character-views.ts:450). Nakrycie ma świecić razem z głową, także u zdjętych i wracających do puli modeli. Bez nowych rysowań, gdy skaner jest wyłączony.
2. **G-2034** Czapka z wariantu wyglądu bierze rozmiar ze wzrostu (`model-dress.ts`); ma brać z czaszki, tą samą miarą co hełm i chusta (`hat-shell.ts`). Zmierz wszystkie głowy z czapką, nie tylko Sabu: przebicia włosów i odstęp od czaszki przed i po.
3. **G-2032** Telefon leży na krawędzi dłoni, a kciuk przebija ekran (`activity-props.ts`). Telefon w środku dłoni, kciuk nad ekranem. Ruch ramion bez zmian: przesuń telefon, a chwyt palców najwyżej tak, jak trzeba do trzymania. Sprawdź kobietę, mężczyznę i dziecko, przebicie palca przez bryłę w mm przed i po. Jeśli telefon nie da się położyć bez zmiany ruchu ręki, opisz to i zostaw.
4. **G-2014** Pod kurtką Hebi reszta skóry i stroju Seki rysuje się na lewą stronę: `clothRemainder` w `garment-cover.ts` nie kopiuje `sideOrientation`. Obejścia z dwustronną skórą w modelu nie zdejmuj.
5. **G-2012** Po zmianie ubrania góra i nogi Seki przez klatkę prawie białe. Ustal przyczynę: strona podglądu czy także gra (ekwipunek w grze). Napraw u źródła; gdy wada jest tylko w podglądzie, napraw podgląd i napisz to wprost.

## Warunki
Ruch postaci bez zmian (decyzja użytkownika 27.12). Limity trójkątów, rysowań i pamięci bez podnoszenia. Zmiana wyglądu NPR: migawki e2e tylko, gdy zmiana je rusza, i obejrzane przed commitem. Bez broni w nowych bryłach.

## Dowód
Test każdego wpisu pada bez poprawki. Arkusz przed/po na wpis w S/postacie-drobne/ (jedna strona, podpisane pary). Mutacje docs/mutacje/postacie-drobne.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-postacie-drobne.md: pierwszy wiersz „Naprawia: …” tylko z wpisami naprawionymi w całości, zakończenie jak w S/pr-okna.md; changelog.d.

## Kolizje
Gałąź `swiatlo-postaci` (niezatwierdzona praca) zmienia `character-views.ts`, `crowd-views.ts`, `npr/toon-{shader,material,material-factory,neon}.ts` i `city-look.ts`: w `character-views.ts` rób najmniejszą zmianę, plików `npr/toon-*` nie ruszaj. Gałąź `tulow` zmienia ręce i ubrania w ruchu (`arm-*`, `cloth-*`, `spine-bend`, `upper-*`). `okna2` zmienia `packages/ui`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.

# Płaszcz próbny (ADR-0132 E3f, PR 4): jedna wąska runda i zamknięcie
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Brief etapu: S/brief-0132-plaszcz.md. Worktree /home/user/SpinalTap/.claude/worktrees/plaszcz, gałąź feat/adr0132-e3f-plaszcz, stan adc97e17b. Wyniki poprzedniej rundy: S/0132-plaszcz/{film3.mp4,ark3.png}, narzędzia w S/0132-plaszcz/rob.

## Decyzja użytkownika (27.12)
„Tak, zrób tę jedną wąską rundę płaszcza i zamknij”. Jedna runda obrazu, potem testy i koniec. Płaszcz zostaje w generatorze jako narzędzie; do gry wejdzie dopiero z gotowymi postaciami. Nic więcej się nie poprawia.

## Pięć rzeczy do poprawienia
1. **Szara plama na połach** (zwrot, chód i bieg od tyłu, języczek drugiej poły, trójkąt w kucaniu): powoduje ją światło brzegowe postaci (`presets.ts` CHAR rimStrength 0,55, `importedCharacter`). Osłab je tylko na luźnej tkaninie z łańcuszkami, bo wszędzie indziej zabiera niebieski pasek ze spodni. Jasna szarość na płaszczu najwyżej 40 cm² w każdej klatce, najjaśniejszy ton najwyżej 2,5 raza jaśniejszy od podstawowego i w odcieniu płaszcza. Fartuch Moriego i reszta obsady bez zmiany piksela; jeśli fartuch bierze tę samą drogę, wyłącz go z niej.
2. **Obrys rękawów:** przerwy najwyżej 3 % długości, żadna dłuższa niż 0,5 cm.
3. **Szew z tyłu przy pasie:** bez haczyka, przesunięcie szwu względem rozcięcia najwyżej 1 cm.
4. **Kucanie:** róg materiału przy pasku najwyżej 1 cm nad udem, żadnej czarnej kreski dłuższej niż 1 cm.
5. **Film:** dodaj chód i bieg od tyłu i ze skosa.
Zostaje bez zmian, świadomie: poły sztywniejsze od wzoru w szybkim zwrocie, równe fałdy, linia rąbka w siadzie, rulonik w biegu. Nie ruszaj ich.

## Pomiar kosztu
Czas procesora na postać i klatkę obu płaszczy wobec fartucha (0,06-0,11 ms), po poprawkach, bez innych ciężkich zadań w tle (seki-heavy). Poprzednio 0,33-0,39 ms na starszej wersji. Podaj, ile płaszczy mieści się w 0,5 ms, i odległość, od której wchodzi wersja nieruchoma.

## Domknięcie
- Scal origin/main (generator: `chains.py`, `garmentbuild.py`, `film.ts`). Testy i liczby fartucha oraz ośmiu ciał bez zmian.
- Testy progów z punktów 1-4 na zapisanym pliku i w silniku, mutacje docs/mutacje/adr0132-e3f-plaszcz.json (`--ci`, S/mutacje-ci.md), `pnpm gates` raz.
- Karta płaszcza podniosła limit trójkątów 5300 → 6600 (postać 17,6 i 19,0 tys. przy celu 20 tys.). Zostaw, ale napisz to w opisie PR w pierwszych wierszach razem z powodem.
- ADR-0132: wiersz E3f z decyzją użytkownika, kosztem i listą świadomie zostawionych różnic; umiejętność generator-postaci i README ubrań.
- Nic nie wchodzi do manifestu ani obsady. Opis PR: S/pr-0132-plaszcz.md, stopka jak w S/pr-breach.md; bez wpisu w changelog.d, bo gracz nic nie zobaczy.

## Kolizje
Światło (worktree mgla, domykane teraz) zmienia `npr/toon-shader.ts`, `toon-material.ts`, `toon-material-factory.ts`; próba tułowia (tulow) też `toon-material-factory.ts` i `model-rig.ts`; modele: `character-models.ts`. Zmiana światła brzegowego ma być mała i w jednym miejscu; nazwij je w raporcie. Rejestru nie edytujesz.

# ADR-0125 4b2b2: osiłek Hebi w trzech miejscach i zaczepka „Taunt”
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. ADR docs/adr/0125 (wiersz 4b2b2, tabela „Wartości”, „Test przyjęcia” 4b2b2, przypadki brzegowe, „Czego nie wiadomo”) jest wymaganiem; miejsca i zaczepka przyjęte przez użytkownika 22.12.
Gałąź feat/adr0125-4b2b2-osilek, worktree /home/user/SpinalTap/.claude/worktrees/osilek od świeżego origin/main z #2057. Najpierw pnpm install --offline --frozen-lockfile.
## Zakres
Jeden `hebi_thug` w każdym z trzech miejsc zamiast członka grupy (liczba osób bez zmian); `NpcReaction` dostaje "taunt" (kontrakt w core/src/events); zaczepka raz na walkę, z 2-6 m, 1,5 s, przerywa ją cios albo ogłuszenie; klip „Taunt” jest już w tabeli (4b2b1); tekst pl i en w i18n; changelog.
Zaczepka gaśnie płynnie i ze stopami na ziemi, jak ciosy po #2057 (miary: stopa 0-1,5 cm, staw najwyżej 15 cm na klatkę).
## Pomiar trudności
Rynek, poziom 1, ziarna 1-5: mediana straty w walce na pięści do 60 PŻ. Gdy wyjdzie więcej, nie zmieniaj liczb osiłka na własną rękę: podaj pomiar i dwie propozycje.
## Złoty hash
Powinien zostać. Gdy się ruszy, znajdź przyczynę; zmiana tylko ręcznie (vitest z -u na końcu), z powodem w commicie, i napisz o tym w raporcie.
## Bramki i wynik
Test najpierw pada, potem przechodzi (pnpm dowod); mutacje w docs/mutacje/; raz pnpm gates. Arkusze zaczepki i ciosów w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/4b2b2/ (przód i bok, broń i bez, ogłuszenie w zaczepce) oraz jeden zrzut z gry z każdego z trzech miejsc. PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-4b2b2.md. Raport do 1500 znaków.
## Kolizje
W toku: facade2077 i dachy (p3a2-dachy), tools/blender (gen-cialo), spring-bones.ts (odch-sprezyny), ?koszt=miasto w app i engine (odch-pomiar), combat-system.ts i ganger-ai-system.ts (cudzy-strzal: hałas i rozglądanie się; trzymaj tam zmiany małe). Nie ruszaj cudzych plików poza koniecznością.

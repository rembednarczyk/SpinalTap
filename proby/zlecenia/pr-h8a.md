## Co
Pierwszy krok podziału god objectów (H8a, `docs/plany/god-object-hunt-22-12.md`, kolejność zatwierdzona przez użytkownika 22.12). Bez zmiany zachowania.

Lista 40 plików `.glb` stała w jednej linii `main.tsx` i drugi raz w podglądzie Lublina. 23 z 43 commitów `main.tsx` z ostatnich 30 dni zmieniały tylko tę linię. Teraz jest jedna lista w `packages/app/src/city-prop-files.ts`, po jednym pliku w linii.

## Sprawdzone
- Obie stare listy były identyczne, a nowa ma te same pliki w tej samej kolejności.
- Nowy test: na liście jest każdy plik `*-props.glb` z `public/city`, bez powtórzeń, a gra i podgląd nie mają własnych list.
- `vehicle-pieces.test.ts` czyta teraz nową listę i przechodzi.
- `pnpm gates` zielone.

## Niesprawdzone
Gra w przeglądarce lokalnie; wygląd i wczytywanie sprawdza e2e w CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

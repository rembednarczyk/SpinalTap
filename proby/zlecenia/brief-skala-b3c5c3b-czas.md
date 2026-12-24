# Brief: B3c5c3b, czerwone „Unit test time” na #1551 (73ec4020)

Agent: lublin-rozrost. Pracujesz w istniejącym worktree `/home/user/SpinalTap/.claude/worktrees/agent-aa816681bccf13f5d` (gałąź `feat/mapa-kafle-b3c5c3b`, PR #1551). Tylko nowe commity, bez amend/reset. Nie pushujesz.

## Co padło
Log: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/u1551-time.log` (zadanie CI „Unit test time”).
- Błąd (jedyny powód czerwieni): `packages/app/test/m3-loop.test.ts > ... > owns every memory → ending 0,0,0`: 15,0 s, ponad 75% limitu 20 s.
- Ostrzeżenia (53): pierwszy test wielu plików jest o 2-4 s wolniejszy niż na main, np. `w3-site` „keeps the Lutosławski bridge whole” 0,1 → 2,6 s, `scenery-tile-ids` 0,0 → 3,8 s, `takedown-carry-limits` 0,3 → 3,8 s, `trade` 0,2 → 3,6 s. Lokalnie `w3-site` Lutosławski: 1,1 s na gałęzi.

## Hipoteza orkiestratora (do sprawdzenia, nie przyjmuj na wiarę)
B3c5c3b przeniosło liczenie treści (INTERIORS ok. 220 ms, wycięcia METRO/ALCHEMIA/W3 ok. 180 ms, ARKADY, DEPTAK, lampy itd.) z importu do pierwszego użycia (`lazy`/`lazyArray`). Narzędzie `tools/test-time` liczy czas importu osobno, więc ta sama praca wylądowała w czasie pierwszego testu pliku. Jeśli tak, łączny czas pliku (import + testy) jest na gałęzi taki jak na main, a rośnie tylko czas przypisany testom.

## Zadanie
1. Pomiar (ADR-0083: profil, nie wyższy limit). Dla kilku plików z ostrzeżeń i dla `m3-loop`: czas importu, czas pierwszego testu i łączny czas pliku na main (ed5b5ecc albo origin/main) i na gałęzi, mediana 3 przebiegów. Profil (`--cpu-prof` albo pomiar `lazy`) pokazuje, które leniwe wartości kosztują w pierwszym teście i ile.
2. Ustal, czy jest prawdziwy wzrost pracy (łącznie więcej niż main), czy tylko przesunięcie między importem a testem. Sprawdź też, czy coś liczy się teraz więcej niż raz (np. `lazyArray` liczony od nowa, bo poprzednie wywołanie rzuciło błąd ducha, albo pośrednik liczący przy każdym dostępie).
3. Poprawka zależnie od wyniku:
   - prawdziwy wzrost albo podwójne liczenie: usuń przyczynę;
   - samo przesunięcie: wybierz rozwiązanie, które zachowuje cel W6 (import sim/app nie czyta treści chunków) i nie ukrywa kosztu. Np. jawne rozgrzanie treści w setupie testów sim/app (`setupFiles`) dla testów, które i tak mają całe miasto w pamięci, albo inne, uzasadnione wzorcem. Opisz, czym różni się od main i dlaczego. Testy `import-over-ring` i W6 muszą dalej sprawdzać import bez rozgrzania.
   - Zakaz: podnoszenie limitów, dopisywanie do `tools/test-time/src/exceptions.ts` bez pomiaru i uzasadnienia, pomijanie testów.
4. Bramki: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, testy pakietów sim i app, `pnpm exec vitest run packages/app/test/import-over-ring.test.ts`, złoty hash bez zmian. Jeśli da się puścić lokalnie `tools/test-time` porównanie, puść je.

## Raport
Dopisz sekcję „Czas testów” do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c3b-raport.md`: liczby przed/po (main, gałąź, poprawka), przyczyna, wzorzec, commity, wyniki bramek. Odpowiedź krótko po polsku, bez myślników em. Nie kończ, dopóki każda bramka nie da wyniku.

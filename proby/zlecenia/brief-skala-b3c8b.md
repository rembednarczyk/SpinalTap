# Brief: ADR-0115 B3c8b, pamięci nazwane w sim

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8b` od `origin/main` (1cb738f7 lub nowszy, z B3c8a). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8b-raport.md`.

## Cel
Wiersz B3c8b planu ADR-0115: pamięci nazwane w treści sim czyszczone z kaflem i z kaflami, które go czytały (`CONTENT_REACH` odwrotnie), warstwy ruchu (`TrafficLayers.leave`, pamięci trasy), śpiący bez liczenia chunka, warunki v1635. Gra dalej nie włącza `release` (to B3c8d).

## Wejścia
- `docs/adr/0115-sceneria-i-id-per-kafel.md`: wiersze B3c8a–d w tabeli planu (ok. linia 1458), „Wykonanie (B3c8a)” z „Zostaje”, punkty z „(B3c8)” (`grep -n "B3c8"`).
- Mapa kodu toru: `docs/tory/lublin-kod.md` (zacznij od niej).
- Raport weryfikatora B3c8a, sekcje „Zastrzeżenie” i punkt 2: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1663-raport.md`.

## Warunki
- warunek (v1663): `perChunk` wiąże licznik `left` z tablicami z pierwszego wywołania (chunk-reach.ts:51). Po `setLublinTables` z innymi tablicami nie czyści pamięci i maskuje odczyt kafla, który wyszedł. Napraw w tym kroku (np. licznik czytany z bieżących tablic albo wersja tablic), z testem, który pada bez poprawki. Testy czyszczenia pamięci modułowych w sim bez `vi.resetModules` muszą to uwzględnić, inaczej dadzą fałszywą zieleń.
- warunek (v1663): `ghostChunk.empty` nie ma testu, który by go pilnował; dodaj.
- warunek (v1663): komentarz tile-slot.ts:35 („None for the whole city”) jest nieścisły, bo rejestr zawsze daje `left`; popraw.
- warunek (v1635): `BARRIER_CUTS`, linie barier przez granicę chunka dokładnie raz po powrocie kafla, T-251 bez zmian.
- warunek (B3c8a): test sesji `tiles-leave-session` ma po tym kroku łapać sondę `carParks: []` (kafel wracający z pustą listą).
- Przy ponad 25 plikach podziel dalej (b1, b2) w pierwszym commicie `docs:` i zrób tylko b1.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8b-gates --pkgs <pakiety zmiany>`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Pomiary jak w B3c8a: `tiles:measure`, `reach:equal origin/main`, `ring:edge`, pamięć w node na tej samej drodze (start → wschód nabrzeża), skan.
- Złoty hash zgłaszasz, nie zmieniasz. Rejestry przez `rej.py` w ostatnim commicie `docs:`, potem `python3 -I tools/rejestry/rej.py index`.

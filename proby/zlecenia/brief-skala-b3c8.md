# Brief: ADR-0115 B3c8a, zwalnianie kafli (pierwsza część)

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8a` od `origin/main` (79c645e4 lub nowszy). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8a-raport.md`.

## Cel
Kafle za `MAP_TILE_DRAW_UNLOAD_RADIUS` (`toLeave`) wychodzą z pamięci, a pamięci podręczne per kafel czyszczą się razem z nimi. Gra po wyjściu i ponownym wejściu kafla równa grze bez zwalniania.

## Wejścia
- `docs/adr/0115-sceneria-i-id-per-kafel.md`: wiersz B3c8 w tabeli planu (ok. linia 1457), punkty z „(B3c8)” (`grep -n "B3c8"`), sekcja „Wykonanie (B3c7)” i jej „Zostaje”.
- Mapa kodu toru: `docs/tory/lublin-kod.md` (zacznij od niej).
- Narzędzia: `pnpm tiles:measure`, `pnpm reach:equal`, `pnpm ring:edge`, `pnpm kontekst` nie dotyczy.

## Warunki z poprzednich kroków
- warunek (kurator k1657): zwolnienie kafla czytanego przez stronę GPS wymaga ponownego `lacks`, inaczej wraca G-1262 (odczyt wysokości z kafla spoza pamięci);
- warunek (weryfikator v1657): sprawdzić pętlę GPS bez strażnika przy zwalnianiu (kafle wróciły, punkt dalej nie w pamięci) i postój 1-2 klatek, gdy kafel w pasie histerezy poszerza zestaw warstw ruchu;
- warunek (#1650): `crimeInReach` filtruje `mapPointHeld`; po zwolnieniu nic nie może czytać leniwych miejsc nad kaflem, którego nie ma.

## Zakres i limit
B3c8 obejmuje sim, engine i app i przekroczy limit ok. 25 plików. W pierwszym commicie `docs:` zapisz w ADR-0115 podział B3c8 na części (a, b, …), każda do 25 plików z zielonymi bramkami. Zrób tylko B3c8a: mechanizm wyjścia kafla (`toLeave` wpięty w grę) i czyszczenie pamięci w jednym pakiecie, który wybierzesz jako najbezpieczniejszy na start, z testem: wyjście i powrót kafla dają ten sam stan co bez zwalniania (stateHash, mediana z co najmniej 3 ziaren, jeśli to test z progiem).

Wzorzec: zarządzanie zasobami strumieniowanymi z licznikiem odwołań i usuwaniem przy wyjściu z pierścienia (jak streaming poziomów w silnikach otwartego świata). Różnice opisz w ADR.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8a-gates --pkgs <pakiety zmiany>`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Złoty hash zgłaszasz, nie zmieniasz. Rejestry przez `rej.py` w ostatnim commicie `docs:`, potem `python3 -I tools/rejestry/rej.py index`.

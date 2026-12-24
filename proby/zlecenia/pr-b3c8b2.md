ADR-0115 B3c8b2: reszta pamięci treści w sim puszcza to, co zrobiła z kafla, gdy kafel wychodzi, i liczy od nowa po powrocie. Gra dalej nie włącza `release` (B3c8d).

## Zmiana
- Bariery: `LAID` jako `TileMemo` po chunku i indeksie linii (jak `BARRIER_CUTS`), `WORLD_BARRIERS` rekord po chunku, komórki `barrier-room` i `crowd-barriers` z `madeOf`.
- Tłum (`LAID` pasów, `CROWD_CHUNKS`, miejsca, siedzenia), `furniture-index`, `chunkStreetProps`, `WORLD_STREET_PROPS`, `STREET_PROPS_ON_WALLS`, `perItem` w `terrain-items`, ulice (`streetChainsOf`, `chainsNearReads`).
- `DeckGround.pieces` z `madeOf` obejmującym chunki innych kafli (v1667), komentarz w `decks.ts` poprawiony.
- Leniwe punkty trzymają tylko liczby (`lazyPlace` puszcza `place`); `MAP_GAME_PROPS`, `SCENE_PROPS`, `activity-spots` zostają (decyzja planu).
- `systems/crowd-system.ts`: chunk spoza strumienia z mieszkańcami nie czyta `CROWD_CHUNKS`.

## Sprawdzone
- `tile-memories.test.ts`: każda pamięć rzuca po wyjściu swojego kafla albo kafla z wiersza `CONTENT_REACH` i daje miasto po powrocie; płot na nabrzeżu i mur pod Archikatedrą (T-251) dokładnie raz po powrocie (v1635). Mutacje 21/21 czerwone.
- Sterta w node z `release`: zwolnione 16,6 MB (b1: 12,3 MB); bez `release` bez zmian.
- `reach:equal` równe, `ring:edge` 0 braków, skan 4809 -> 4809, złoty hash bez zmian.

## Nie sprawdzone
- Przeglądarka (gra bez `release`), rozmiar paczki, czas startu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

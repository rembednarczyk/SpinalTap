ADR-0116 etap 5b: zapis jednostek policji w akcji (wersja zapisu 59) i załoga radiowozu 2× `tessen_guard` (G-1211).

- Zapis `police` (v59, opcjonalny): wezwania i jednostki (etap, `left`, droga A* jako punkty, prędkości i koszt, `along`, liczniki, sterowanie, bryła jako `CarSnapshot`, klucze załogi). Migracja 58→59 z testem daje puste listy; walidator `validate-police.ts`. Patrol na rozkładzie zostaje poza zapisem.
- Załoga jako posiłki ADR-0029 (`security:<n>@<tick>`, `watch.sent`): wysiada w `dismount`, idzie do miejsca po polu nawigacji, wsiada w `remount` przy drzwiach po swojej stronie (0,6 m); radiowóz czeka najwyżej `CREW_WAIT` 30 s.
- Złoty hash `determinism` 8bf0ead5 → 1d4e735c zmieniony ręcznie (`vitest -u`) decyzją użytkownika 13.12: zmienia go tylko wersja zapisu v59 (z wersją 58 wychodzi poprzedni hash); reguła w commicie, w komentarzu testu i w `docs/decyzje.md`.

Dowód: `pnpm dowod` pada bez zmiany (7 testów), przechodzi z nią (10). Mutacje 10/10. Bramki 7/7 z `hashes:check` (po scaleniu main).

Odstępstwa: brak klipów wsiadania NPC (drzwi się nie otwierają); w `systems/ai/ganger-perception.ts` bez heatu Tessen załoga tylko obserwuje graczkę (bez tego strażnicy zabijali graczkę w `remount`); w `crime-system` przy heat 0 załoga nie jest odsyłana do domu. Bez testów: liczenie do `HEAT_REINFORCEMENTS` i walka przy heat > 0, deptak na Starym Mieście, przejście LOD w trakcie `engage`.

## Runda 2 (po v1709 i CI)
- G-208 `reinforcement-sidestep`: kolumna v59 (12de8b8b, f67e0d3d); z wersją 58 test daje stare hashe, dowód w 979968b4.
- `tile-ids-save` i `item-level-session`: fixtury i łańcuch migracji do v59. Migracja 58→59 zmienia tylko wersję (brak jednostek = brak pola `police`, tak jak zapisuje gra).
- Posiłki: załoga liczy się do limitu i dostaje trop tylko przy heacie Tessen; nowy test (ziarno 9, heat Hebi).
- Walidator: rewir poniżej `MOST_POLICE_BEATS`, droga o długości > 0; wczytanie pomija jednostkę z nieznanego rewiru.
- Mutacje 14/14, bramki 7/7.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

ADR-0115 B3c8a: kafel umie wyjść z pamięci i wrócić. W grze zwalnianie jest jeszcze wyłączone (`boot.ts` bez zmian), włącza je B3c8d.

## Zmiana
- ADR-0115: podział B3c8 na części a (sim, mechanizm), b (pamięci nazwane, warstwy ruchu, śpiący), c (pamięci renderera), d (włączenie w app: dzierżawy GPS, `crimeInReach`, histereza, pomiar pamięci).
- `MapTileRegistry.leave`: chunk kafla spoza startu wraca do stanu ducha; chunk kafla od startu zostaje zwykłym obiektem, a przy wyjściu jego klucze treści stają się getterami z błędem. Licznik `LublinTables.left`, `letsGo`; całe miasto nie zwalnia nic.
- `MapTileStream`: opcja `release` (zwalnianie w `pump` z `toLeave`), `hold` z licznikiem odwołań.
- `perChunk` zwalnia wpisy chunków, których treść nie jest już trzymana.

## Sprawdzone
- Test `tiles-leave-session.test.ts` (3 ziarna): po każdym odcinku `stateHash` i świat równe grze nad całym miastem. Sondy: `toLeave` tylko z kaflem pod graczem i `perChunk` z pustymi listami dają czerwień.
- `reach:equal`, `ring:edge` 0 braków, `tiles:measure` 0 odczytów duchów, skan 346/346, złoty hash bez zmian.
- Pamięć w node (start → wschód nabrzeża): 255,0 → 249,4 MB, kafli treści 16 → 4. Czas sesji w granicach szumu.

## Nie sprawdzone
- Przeglądarka i e2e lokalnie (gra bez zmian zachowania), pełne e2e w CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

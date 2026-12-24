## Co
ADR-0115 B3c2: czytelnicy całego miasta poza ruchem nad rejestrem kafli. Mapa świata, indeks treści i streamer wczytują się nad rejestrem wokół startu bez czytania duchów; mur i latarnia poza nabrzeżem nie czytają nabrzeża. Wynik dla gracza równy main.

## Wzorzec
Lazy Load i Spatial Partition (Game Programming Patterns), streaming kafelkami, Proxy (GoF) dla niewczytanych chunków.

## Zmiany
- Klucze `LUBLIN_STREET_PROPS` dopiero przy wyliczeniu rekordu (`lazyListedRecord` w `lazy.ts`); meble jednego chunka pytają tylko o jego wiersz.
- `cleared-buildings` per kafel: teren sceny z planu (`W3_CLEARED`, `CAR_WASH_AREA`), bloki W-3 tylko dla budynków z kafli nabrzeża.
- `lamp-hosts` per chunk: własna siatka niskich murów, latarnia pyta tylko chunki w zasięgu.
- Testy: `tile-registry-readers.test.ts` (6, najdłuższy 0,74 s), test wypełniania kafla z kilkoma chunkami (uwaga v1453), wspólne dane w `test/fixtures/tile-registry.ts`.
- ADR-0115 „Wykonanie (B3c2)” i nowy wiersz B3c2b (czytelnicy pól chunka startu: `PASSAGES`, `MAP_GAME_PROPS` W-3, `gameClearance`, siatka schodów w `barrier-room`), od którego zależy B3c6.

## Liczby
- Import nad rejestrem: `content/lublin` 41 ms, mapa świata 445 ms, indeks treści 143 ms, streamer 165 ms; zero odczytów chunków nabrzeża (przed zmianą każdy import padał na kluczach mebli). `simulation`/`@seki/sim` padają już tylko na sieci ruchu (B3c5).
- Skróty w trzech kolejnościach równe main (758 latarń, budynki, mury co 25 m, symulacja, zapis); nowy eksport `W3_CLEARED`.
- `settings` 3406,90 → 3407,38 kB; `bench:ab` sesja −4,3%, determinism −3,3% (w rozrzucie).
- Skan 4803 → 4803, mapa 0,95 km².
- Mutacje 13/14 czerwone (zielona: zwężenie zapasu zapytania latarni o 0,6 m, zapas z main, niewykorzystany).

## Bramki
typecheck, lint, depcheck, test:related, code-health, hashes:check, tables:check, skan i scan:diff, build; sim/core/persistence 3816, engine/app 3055.

## Czego nie sprawdzono
e2e (CI), telefon, pamięć w przeglądarce, krok miasta w parach.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

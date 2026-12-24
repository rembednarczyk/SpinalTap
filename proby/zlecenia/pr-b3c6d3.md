Sesja gry działa nad kaflami mapy wokół punktu startu albo zapisu (`openMapTiles(port, at)`) i ściąga resztę przez `MapTileStream`, który nie ma własnego pierścienia. Nowa gra i wczytanie czekają na kafle za etapem „Mapa” ekranu ładowania. Pętla wstrzymuje krok i rysowanie, gdy kafli wokół gracza nie ma, a bilet metra jedzie dopiero po kaflach wokół stacji. Wczytanie przynosi też kafle rozdziałów, w których śpią postacie z zapisu. Pierwszy odczyt wysokości leniwej nad kaflem, którego wiersz `CONTENT_REACH` nie jest w pamięci, rzuca błąd z nazwą kafla (k1639, k1640).

W przeglądarce rozruch dalej otwiera wszystkie kafle. Smoke nad kaflami wokół startu stanął na błędzie renderera: `gateDogs` czyta przejścia całego miasta. Przełączenie rozruchu zostaje na B3c6d3b (ADR-0115).

**Wzorce:** Unreal World Partition (źródło strumieniowania, „block on slow streaming”, teleport czekający na strumieniowanie), Spatial Partition (Nystrom), Lazy Load i Virtual Proxy (PoEAA, GoF), Fail Fast (Shore). Różnice opisuje ADR-0115, sekcja „Wykonanie (B3c6d3, 12.12)”.

**Testy:**
- Z5 w ośmiu punktach (START, Stare Miasto, kładka podzamcze-2-0, wiadukt Zamkowej, (2300; 240), NABRZEZE, most Mełgiewskiej, QUAY): zero odczytów duchów przez setup i 60 kroków, świat równy grze nad całym miastem;
- wstrzymanie gry, metro, ponowienie po kaflu, który nie przyszedł;
- strumień i `holds`;
- KARAOKE i myjnia (k1639, k1640);
- ekran ładowania.

13 mutacji, wszystkie czerwone.

**Równość z main:**
- `hashes:check` zgodny, złoty hash bez zmian, dwa przebiegi Lublina równe;
- `tables:check`: 67 tablic zgodnych;
- skan 4809 → 4809, orto 0, pomosty 19;
- `reach:equal` równe, `ring:edge` 0 braków;
- `test:rerun`: 758 plików, 5592 testy, 0 błędów;
- e2e `smoke-play` zielony.

`smoke.spec.ts` lokalnie przekroczył limit `beforeAll` (90 s), bez błędu strony: do sprawdzenia w CI.

Po merge main (#1642): typecheck, hashes:check, test:related (304) zielone; dodatkowo commit docs z G-1236 do archiwum.

**Przegląd:** weryfikator, potem kurator topografii (rozruch i rozstawienie w punktach startu).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

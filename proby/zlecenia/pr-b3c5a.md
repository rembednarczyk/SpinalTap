ADR-0115 B3c5a: stałe id łańcucha ulicy i liniowe odniesienie (ISO 19148) w treści chunka, pierwszy z trzech kroków sieci ruchu per kafel.

- Pomiar i decyzja architekta (ADR-0115, sekcje „Pomiar i propozycja (B3c5)” i „Decyzja (B3c5, 10.12)”): wariant A, sieć liczona w imporcie tym samym kodem, warstwa kafla `traffic` z kawałkami tras w liniowym odniesieniu i grafem policji, tabela tras w kolejności miasta trzymana stale; równość z main w `tables:check`. Podział: B3c5a (ten PR), B3c5b (generator i warstwa `traffic`, zmiana kontraktu `MapTileLayer`, kurator), B3c5c (systemy i policja). Osobny dług: warstwa `map` 1,6 MB dziś, ok. 250 MB tekstu na Lublin.
- Łańcuch ulicy ma stałe id (chunk i indeks ulicy pierwszego kawałka, np. `krakowskie-0-1.7`) zamiast `#k`; id tras `Nazwa#<id>:<pas>`. Kolejność i indeksy `TRAFFIC_ROUTES` jak na main.
- `osm:build` zapisuje przy 308 kawałkach z ruchem: id, `s0`, długość, `reversed`, medianę połowy jezdni z obu stron.
- Zapis bez zmian (v57): id trasy do niego nie trafia.

Zmiana raz dla Lublina: losowania aut i patroli od nowa (inne id tras w ziarnie). Sześć testów scen ruchu dostało inną scenę (ziarno, mediana z trzech ziaren, hamowanie przed wyjściem), test po wczytaniu w traffic.test bierze rozkład przez `planOf`; lista z powodami w ADR i commicie. Złoty hash podłogi bez zmian.

Liczby: chunki 2 661 445 → 2 684 844 B (gzip 656 074 → 660 868); skan 4809 → 4809 bez zmian miejsc; `tables:check` zgodny.
Bramki u autora: typecheck, lint, depcheck, code-health, test:related, test:rerun sim/core/persistence/app (4723), hashes:check, scan:diff, build; sondy mutacyjne 11/11 czerwone. Po merge main: typecheck, test:related 662, hashes:check zielone.
Znalezisko: G-1187 (RESYNC ruchu skacze w stojące auto gracza), w rejestrze (#1512).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

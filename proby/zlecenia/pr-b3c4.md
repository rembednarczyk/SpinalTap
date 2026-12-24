ADR-0115 B3c4: zaparkowane auta kładzione per kafel mapy.

- Auto rozpoznawane po miejscu, nie po indeksie w `PARKED_CARS` (zapis bez zmian, wersja zostaje).
- Przepisy drogowe auta liczone per chunk (wynik równy main).
- Auta kładzione osobno w każdym kaflu, ciało auta w kaflu z zapasem 0,2 m od krawędzi.
- Testy i sekcja „Wykonanie (B3c4)” w ADR-0115.

Pomiary: odczyty chunków nabrzeża przy starcie 106 → 78 (auta 32 → 0; zostaje sieć ruchu, B3c5). `PARKED_CARS` 302 → 302, jedna taksówka w nabrzeze-0-1 przesunięta o 1,02 m (obrys z zapasem wychodził 2 cm za krawędź mapy). Skan glitchy 4809 → 4809 bez zmian miejsc. Złoty hash bez zmian (podłoga bez aut, G-1177); test dwóch przebiegów Lublina zielony.

Bramki u autora: typecheck, lint, depcheck, code-health, test:related, test:rerun sim/core/persistence/app (4668), hashes:check, build. Sondy mutacyjne 12/17 czerwone, pięć równoważnych na dzisiejszej mapie opisanych w ADR.

Otwarte: migracja flag `parked-taken:<n>` na miejsca przed B3c6 (z podbiciem wersji zapisu, po #1492); łańcuch ulicy czyta chunki tej ulicy w sąsiednich kaflach.

Przy okazji (weryfikacja v1503): main wołał `.map(parkedProp)`, więc indeks auta w chunku trafiał jako `floor`; teraz `parkedProp(p, undefined, true)`. Skutek: jedno auto (krakowskie-1-0, 139.79,-109.19) ma dno bryły -0,30 zamiast -0,90, pozostałe 301 bez zmian. Stary zapis z ukradzioną taksówką nabrzeża (flaga 2302.6,415.x) nie pasuje do nowego miejsca (2303.7,415.0), więc taksówka wraca na ulicę obok skradzionego auta gracza; jedno auto, do przyjęcia wg zasady G-978.

Przegląd kuratora (k1503) i weryfikacja (v1503): PRZYJĘTE.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

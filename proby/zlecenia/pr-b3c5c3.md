## B3c5c3 (ADR-0115): W5b, W4, kształt warstwy ruchu, W6a

Etap c3 łańcucha Lublina (polecenie użytkownika 10.12). Po W6 (#1551) import gry nie czyta treści chunków, więc dało się policzyć warunki kuratora.

**Zmiany**
- **W5b** (`traffic-asked.test.ts`): 59 348 punktów, o które gra pyta o pasy (tłum, auta, bariery), każdy przypisany do kafla, którego treść go zadała. Nad samym pierścieniem tego kafla: 0 błędów „not loaded”, odpowiedzi równe main. 14 punktów tłumu leży do 1,34 m poza chunkami kafla, więc pierścień ruchu dostał zapas `ASK_OVERHANG` 2 m (pierścienie z treścią bez zmian).
- **W4**: na 862 punktach (środki kafli, siatka co ćwierć kafla) trasy w `TRAFFIC_RANGE.high` i za nimi przez `then` są jezdne. Na main test pada (trasa 106 duchem w 26 parach); `TrafficRing.wanted` domyka też po `then`.
- **`TrafficTiles.take`** (vb3c5c2): kształt kawałków, węzłów i krawędzi sprawdzany przed pierwszym zapisem; uszkodzona warstwa nie zostawia nic, ponowienie daje stan jak świeży.
- **W6a**: punkt QUAY (4 kafle, 19 duchów) w `import-over-ring.test.ts`; łapie teraz sylwetkę zamku liczoną przy imporcie (luka z v1551).
- ADR-0115 „Wykonanie (B3c5c3)”.

**Wzorce**: Virtual Proxy / Lazy Initialization (PoEAA), World Partition (ring streaming), domknięcie grafu w zasięgu, walidacja przed mutacją („wszystko albo nic”).

**Bramki u autora**: skan 4809 → 4809, orto 0, hashe zgodne, złoty hash bez zmian, `tables:check` 67/67, `test:rerun` 692 pliki / 4776 testów zielone, paczka main bez zmian; mutacje 11 czerwonych, 3 zielone z wyjaśnieniem.

**Nie sprawdzone**: e2e (CI), gra nad samym pierścieniem w czasie rozgrywki.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

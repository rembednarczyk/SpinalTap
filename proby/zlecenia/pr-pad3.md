## Co
ADR-0107 etap 3: pad w ekwipunku, sklepie, łupie i kiosku metra.
- Strzałki i A działają w siatce ekwipunku (na krawędzi oddaje ruch reszcie panelu), sklepie, łupie i kiosku; przyciski akcji, sloty i filtry w zasięgu pada.
- B w arkuszu zamyka arkusz, nie ekran postaci.
- Sklep: suwak ilości (sprzedaż 1..stos; kupno do min(pieniądze, miejsce w torbie), amunicja do całych pudełek mieszczących się w sakiewce). Kupno n sztuk to n zwykłych komend `buy-item`, core bez zmian.
- Kiosk: pierwsze A przenosi fokus na bilet, drugie kupuje.
- Nowe klucze i18n (en, pl), wpis w changelog.d.

## Dowód
- `pnpm dowod packages/ui/test/pad-panels.test.tsx`: pada na main, przechodzi ze zmianą.
- `docs/mutacje/adr0107-e3.json`: 20/20 padają.
- Weryfikacja: runda 1 NIE PRZYJĘTE (suwak amunicji bez limitu sakiewki), poprawka f3f5eae8, runda 2 PRZYJĘTE.
- `pnpm gates`: 0 z 7 czerwonych, złoty hash bez zmian.

## Nie sprawdzone
Prawdziwy pad i przeglądarka, układ suwaka w linii sklepu na telefonie. Poboczne do rejestru: G-1834, G-1835.

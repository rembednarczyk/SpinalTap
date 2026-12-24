## Co

ADR-0114 E4 cz. 3, wariant B: sieć ulic budowana per dzielnica (`districtGraph` w `graph-bands.ts`).

- Przyczyna: Clipper2 przycina każde przecięcie do pasów zbudowanych z wierzchołków całego wejścia, więc wierzchołki 2 km dalej przesuwały punkty o 1 mm. Kafel dzielnicy zależał od reszty miasta.
- Test `generate-local.test.ts` na małym przypadku z danych (`fixtures/graph-local.json`, 9 KB, 4 pasy zawężone ddmin): 25 ms w bramkach, było 17,1 s. Równość całej dzielnicy sprawdza pomiar `node tools/osm-import/test/generate-local.ts <dzielnica>` (Nabrzeże 4/4 chunków równe).
- Nowe tabele mapy i hashe zatwierdzone przez użytkownika 16.12. Złote hashe się nie zmieniły. Rekwizyty zmieniły się na 9 kaflach.
- Baza skanu glitchy przyjęta (4809 → 4810, +28/-27 kluczy) po ocenie kuratora. G-1302 i G-1303 (S4) zgłoszone.
- ADR-0114 i mapa kodu toru zaktualizowane.

## Sprawdzone

- Kurator topografii: nic nie blokuje. Klucze skanu to szum albo przesunięcia (zaokrąglenie wierzchołków 0,1 m, rysy do 5 cm). Rekwizyty nie wchodzą w jezdnię ani w ściany.
- `pnpm dowod` z `graph-bands.ts`: pada bez zmiany, przechodzi z nią.
- `pnpm gates` 7/7 zielone, ze skanem glitchy.

## Czego nie sprawdzono

- Gry w przeglądarce, e2e i migawek NPR (zostają dla CI).
- Porównania z samymi zdjęciami ortofoto (tylko klasy rastra).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

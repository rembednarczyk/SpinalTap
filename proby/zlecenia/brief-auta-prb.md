Zadanie: PR B z planu aut z Dysku, Datsun 240K GT 1972 jako nowy wygląd z własnym zbliżeniem `-hi`. Decyzja użytkownika 4.12 „opcja 3” w `docs/decyzje.md`: każde auto z Dysku jest przejmowalne i ma własne zbliżenie. Infrastruktura zbliżeń na wygląd jest już na main (PR #1347, 6df74054): `FleetLooks`, `vehicle-closeup-files.ts`, `tools/city_vehicle_looks.py`, Porsche jako wzór.

Przeczytaj najpierw:
- pełny brief aut: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-auta.md. Wymagania 1, 3–7 obowiązują w całości;
- dopisek do ADR-0058 z #1347 (zbliżenia na wygląd, auto ścigane, histereza) i ADR-0063;
- raport autora Porsche: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/autapra-raport.md. Z niego weź łańcuch narzędzi, pomiary i rzeczy, które zawiodły w rundzie 1 Porsche: wnętrze bez deski, prześwit w kabinie, czarna płyta drzwi, gołe tarcze kół, poszarpane zderzaki, wysokość. Sprawdź je na Datsunie przed oddaniem.

Gałąź: `feat/pojazdy-datsun` od origin/main (6df74054 albo nowszy). W worktree uruchom:
`git fetch origin main && git checkout -b feat/pojazdy-datsun origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy. Nie pushuj.

Zakres:
1. Datsun 240K GT (źródło `sketchfab-datsun-240k-gt` w `tools/assets/sources.json`, CC BY-SA 4.0):
   - LOD `-far`, `-lite` i zbliżenie `-hi` (ok. 2500 trójkątów) z siedzeniem, drzwiami i kołami w miejscach, których używa przejmowanie;
   - nadwozie z istniejących w core (sedan albo hatchback), bez zmian w core i sim. Siedzenie sprawdź pomiarem. Jeśli Datsun wymaga zmiany w core albo sim, zatrzymaj się i oddaj propozycję.
2. Licencja CC BY-SA:
   - credits;
   - wiersz README zestawu;
   - plik `.license` przy przerobionym modelu, sprawdzany testem `missingNotices`;
   - `used` w `sources.json`.
3. Dwie luki znalezione przy #1347, każda w osobnym commicie:
   a. Test połączenia `chase` w `babylon-renderer.ts`. Dziś żaden test nie tworzy `BabylonRenderer`, więc zamiana `chase` na `() => null` zostaje zielona. Dodaj test, który pada przy takiej mutacji: NullEngine albo wąski test fabryki floty, bez przeglądarki.
   b. Kontrola zbliżeń `-hi` w skanie glitchy (`tools/glitch-scan/test/vehicle-pieces.ts`). Dziś skan sprawdza tylko LOD floty. Nowa kontrola ma objąć zbliżenia `veh-cyber-hi`, `veh-porsche-hi` i `veh-datsun-hi` co najmniej w zakresie, w jakim skan sprawdza dziś części aut. Bazę przyjmij świadomie (`GLITCH_BASELINE=accept`) z uzasadnieniem w commicie. Znane G-1104 (czarna płyta w `veh-cyber-hi`) ma się w niej pojawić.
4. Nie ruszaj Żuka, GMC ani hovercarów.

Wzorce do opisania w dopisku do ADR-0058 (krótko, bo wzorce są już opisane w #1347):
- Flyweight (GoF);
- LOD;
- Object Pool („Game Programming Patterns”);
- Lazy Load (PoEAA).

Bramki:
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine, app i tools/glitch-scan, `pnpm build`, `hashes:check`; złoty hash bez zmian;
- migawka NPR: obejrzyj ją i opisz zmianę;
- budżety: dc/am na telefonie i P-2 (dziś 212/79 przy 216/80) bez wzrostu, tabela przed i po; rozmiary plików pod limitami testów; pamięć zbliżeń zmierzona. Limitów nie podnosisz;
- zrzuty `e2e/vehicle-shots.spec.ts` (przód, tył, bok, daleko, dzień, noc, wnętrze ze zbliżenia) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta-datsun/. Porównaj ze zdjęciem prawdziwego Datsuna 240K GT (C110, „Kenmeri”) i napisz, z czym;
- `changelog.d`.

Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po: rozmiar, trójkąty, dc/am, pamięć;
- lista zrzutów;
- które testy padają bez zmian;
- czego nie sprawdzono;
- gałąź i SHA.

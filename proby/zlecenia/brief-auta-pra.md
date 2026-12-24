Zadanie: PR A z planu aut z Dysku. Infrastruktura wyglądów z własnym zbliżeniem `-hi` plus pierwszy wygląd: Porsche 911 930 Turbo. Decyzja użytkownika 4.12 „opcja 3” w `docs/decyzje.md` („Auta z Dysku przejmowalne, każde z własnym zbliżeniem”).

Przeczytaj najpierw:
- pełny brief aut: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-auta.md (wymagania 1, 3–7 obowiązują w całości dla Porsche);
- plan poprzedniego agenta: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta-plan.md (ustalenia o `CloseUpPool`, `driverSeat`, `VEHICLE_SIZE`, rozmiarze `vehicle-props.glb`, simplify z UV);
- ADR-0058 i ADR-0063, sekcję trolejbusu (#1338) jako wzór łańcucha `tools/city_vehicles.py` → glb → test modelu → zrzuty.

Gałąź: `feat/pojazdy-auta-hi` od origin/main (4e5a4d0a albo nowszy). W worktree: `git fetch origin main && git checkout -b feat/pojazdy-auta-hi origin/main`, potem `pnpm install --offline`. Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj.

Zakres PR A:
1. Infrastruktura (osobny commit przed Porsche):
   - wygląd poza `vehicle-props.glb`: osobne pliki `city/vehicles/<klucz>.glb` (LOD `-far`, `-lite`) i zbliżenie `-hi` ładowane leniwie, dopiero gdy pula zbliżeń go potrzebuje;
   - pula zbliżeń na wygląd (`Map<klucz, pula>`), z tym samym łącznym limitem miejsc co dziś; zwolnione zbliżenie można wyładować;
   - przejęcie, wsiadanie i wysiadanie zachowują model i skórkę (test sesji w `packages/app/test` z fałszywym RenderPort, który pada na dzisiejszym kodzie dla wyglądu spoza `veh-cyber-hi` albo pokazuje brak wsparcia);
   - upraszczanie z zachowaniem UV (meshoptimizer `simplifyWithAttributes` albo równoważne) w narzędziu, nie w grze.
2. Porsche 930 na nadwoziu hatchback/sedan bez zmian w core (siedzenie ok. 0,35 m według planu; sprawdź pomiarem). Licencja według `tools/assets/sources.json`.
3. Nie ruszaj Żuka, Datsuna, GMC ani hovercarów. Kontrakt `VehicleModel` i `VehicleSpec` w core bez zmian; jeśli Porsche jednak wymaga zmiany w core albo sim, zatrzymaj się i oddaj propozycję.

Wzorce: Flyweight (GoF) dla wspólnej geometrii floty, LOD z zamianą siatek według odległości, Object Pool („Game Programming Patterns”) dla zbliżeń, Lazy Load (PoEAA) dla plików wyglądu. Opisz w dopisku do ADR-0058, czym się od nich różnimy.

Bramki: `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine i app, `pnpm build`, migawka NPR (obejrzyj i opisz), `hashes:check`, złoty hash bez zmian. Budżety: dc/am na telefonie bez wzrostu (tabela przed i po), rozmiary plików pod limitami testów, pamięć zbliżeń zmierzona. Limitów nie podnosisz. Zrzuty `e2e/vehicle-shots.spec.ts` (przód, tył, bok, daleko, dzień, noc, wnętrze ze zbliżenia) do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta/. Porównaj ze zdjęciem prawdziwego 930 i napisz, z czym. `changelog.d`.

Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku: liczby przed i po (rozmiar, trójkąty, dc/am, pamięć), lista zrzutów, czego nie sprawdzono, gałąź i SHA.

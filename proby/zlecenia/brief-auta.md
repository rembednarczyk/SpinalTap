Zadanie: auta z Dysku jako nowe wyglądy w ruchu, każde z własnym zbliżeniem `-hi` (decyzja użytkownika 4.12 „opcja 3”, `docs/decyzje.md`; backlog „Nowe pojazdy z Dysku”, etap (c); ADR-0058 i ADR-0063).

Gałąź: nowa `feat/pojazdy-auta-hi` od origin/main (trolejbus #1338 jest już na main). W swoim worktree: `git fetch origin main && git checkout -b feat/pojazdy-auta-hi origin/main`, potem `pnpm install --offline`. Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj.

Modele (źródła są już w `tools/assets/sources.json` z sha256):
- Porsche 911 930 Turbo 1975,
- Datsun 240K GT 1972 (CC BY-SA 4.0),
- Żuk w wersji Lublin 2077 (decyzja 4.12 w `docs/decyzje.md`: restomod. Sylwetka i proporcje oryginału zostają, do tego elektryczny napęd bez wydechu, pasy LED, panele i osłony, bagażnik z antenami, skrzynia z ekranem albo neonem, ciemny lakier, łaty starej blachy obok nowej elektroniki; kitbash w `tools/blender`),
- GMC Motorhome,
- Cyberpunk Hovercar i Merc Hovercar (CC BY-SA 4.0).

Wymagania:
1. Każdy wygląd ma LOD `-far`, `-lite` oraz własne zbliżenie `-hi`, ok. 2500 trójkątów, z siedzeniem, drzwiami i kołami w miejscach, których używa przejmowanie (dziś są tylko na `veh-cyber-hi`, z jedną skórką na flotę). Przejęcie auta w ruchu nie może zmieniać jego wyglądu. Dodaj test sesji (`packages/app/test`, fałszywy RenderPort) dla każdego wyglądu: przejęcie, wsiadanie i wysiadanie zachowują model i skórkę.
2. Hovercary: ustal, jak jeżdżą w ruchu (koła a unoszenie). Jeśli to wymaga zmiany w sim albo w kontrakcie `VehicleModel` w core, zatrzymaj się i oddaj propozycję z ADR-em. Nie zmieniaj kontraktu sam.
3. Licencje:
   - modele CC BY-SA: credits, wpis w README zestawu i plik `.license` przy przerobionym modelu (test `missingNotices`);
   - reszta według `sources.json`.
4. Budżety:
   - `vehicle-props.glb` i nowe pliki pod limitami testów;
   - wywołania rysowania i aktywne siatki na telefonie bez wzrostu (tabela przed i po);
   - limitów w `tools/perf-budgets.json` nie podnosisz;
   - zbliżenia ładowane jak dziś `veh-cyber-hi` (pula zbliżeń), bez trzymania wszystkich w pamięci naraz. Zmierz pamięć.
5. Komiksowy realizm (CLAUDE.md, `docs/zasady-lokacji.md`):
   - kształt, proporcje i detal jak w rzeczywistości;
   - koła w nadkolach, równo z burtą;
   - szyby ze słupkami;
   - bez brył zastępczych.
   Porównaj każde auto ze zdjęciem prawdziwego modelu i napisz, z czym porównałeś.
6. Zrzuty `e2e/vehicle-shots.spec.ts` (`SHOTS`):
   - każdy wygląd: przód, tył, bok, daleko, dzień i noc, oraz wnętrze ze zbliżenia;
   - katalog `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta/`.
   Wynik obejrzę przed PR-em.
7. Bramki: `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine i app, `pnpm build`, migawka NPR (`pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all`; obejrzyj ją i opisz zmianę), `hashes:check`. Złoty hash ma zostać bez zmian; jeśli się zmieni, napisz, która reguła go ruszyła. Do tego `changelog.d` i dopisek do ADR-0058.

Wzorzec: Flyweight (GoF) dla wspólnej geometrii floty, LOD z zamianą siatek według odległości oraz pula zbliżeń (Object Pool, „Game Programming Patterns”). Napisz, czym się od nich różnimy.

Jeśli zakres wyjdzie za duży na jeden PR, oddaj najpierw dwa auta na kołach (Porsche i Żuka 2077) z całą infrastrukturą zbliżeń na wygląd, a resztę rozpisz jako plan.

Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po (rozmiar, trójkąty, dc/am, pamięć);
- zrzuty;
- czego nie sprawdzono;
- gałąź i SHA.

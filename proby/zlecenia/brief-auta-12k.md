Zadanie: zbliżenia `-hi` aut do przejęcia z budżetem do ok. 12 tys. trójkątów i skórą w wyższej rozdzielczości. Decyzja użytkownika 4.12 w `docs/decyzje.md`, wpis „Zbliżenia aut do przejęcia: 12 tys. trójkątów i wyższa rozdzielczość”. Polecenie brzmiało: „daj samochodom do przejęcia na zbliżeniu budżet 12k i upscaluj”.

Dotyczy: `veh-porsche-hi` (dziś 2956 trójkątów) i `veh-datsun-hi` (dziś 2898, PR #1352). `veh-cyber-hi` (11 719) zostaje bez zmian. Jego usterki z bazy skanu (G-1104, otwarta kabina, podłoga) to osobne zadanie.

Gałąź: `feat/pojazdy-zblizenia-12k` od origin/main (z #1352 już scalonym). W worktree:
`git fetch origin main && git checkout -b feat/pojazdy-zblizenia-12k origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy. Nie pushuj.

Zakres:
1. Geometria:
   - budżet zbliżenia do ok. 12 000 trójkątów na wygląd w narzędziu (`tools/city_vehicle_look_table.py`, `city_vehicle_looks.py`, `city_vehicle_simplify.py`);
   - rozdziel budżet według części, wzorem dzisiejszego `budget`: najwięcej na nadwozie, zderzaki, koła z felgą i kabinę, bo z bliska i z wnętrza widać je najbardziej;
   - zbliżenie bierze ze źródła więcej detalu, którego dziś brakuje. Przykłady: zaokrąglone końce zderzaków Porsche (G-1105), wypukłość dachu, krawędzie nadkoli, lusterka, wycieraczki, klamki, a w kabinie deska, fotele i boczki;
   - wersje blisko, telefon i daleko bez zmian, ich bajty mają zostać te same.
2. Skóra („upscaluj”):
   - komórki skóry zbliżenia w wyższej rozdzielczości, np. 2048 zamiast dzisiejszej, z tekstur źródła (do 4096);
   - przeskalowanie w górę tylko dla komórek, gdzie źródło jest mniejsze niż komórka. Najpierw sprawdź, czy w repo jest gotowa ścieżka upscalingu (np. Real-ESRGAN w narzędziach modeli albo `tools/blender`). Jeśli jej nie ma, użyj filtra Lanczos i napisz to wprost;
   - rysowane komórki (felgi Fuchsa, zegary) narysuj w nowej rozdzielczości.
3. Limity:
   - testy rozmiaru plików `-hi` (dziś np. 819 200 B dla Porsche) podnieś do zmierzonej wielkości z zapasem najwyżej 10 %. Decyzja użytkownika to dopuszcza; w commicie podaj ją jako powód;
   - limit trójkątów zbliżenia w testach ustaw na 12 000;
   - budżetów dc/am w `tools/perf-budgets.json` nie ruszasz, mają zostać bez zmian.
4. Pamięć: pula zbliżeń (12 miejsc zaparkowanych, 2 w ruchu) zmierzona przed i po, na CPU i z teksturą na GPU. Jeśli pula 12 miejsc z 12-tysięcznymi zbliżeniami okaże się za ciężka dla telefonu, zatrzymaj się i oddaj liczby z propozycją, np. mniej miejsc na telefonie albo zbliżenie 12k tylko dla auta ściganego.

Wzorce do opisania w dopisku do ADR-0058:
- LOD z budżetem trójkątów na poziom;
- upraszczanie z zachowaniem atrybutów (meshoptimizer `simplifyWithAttributes`, QEM Garland i Heckbert 1997);
- mipmapy i atlas tekstur.

Bramki:
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine, app i tools/glitch-scan (baza skanu bez nowych miejsc, a ubyłe przez lepszy detal usuń), `pnpm build`, `hashes:check`; złoty hash bez zmian;
- migawka NPR: obejrzyj ją;
- budżety: dc/am telefonu i P-2, tabela przed i po;
- zrzuty `e2e/vehicle-shots.spec.ts` obu aut (przód, tył, bok, daleko, dzień, noc, wnętrze, wnętrze z boku) przed i po, do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta-12k/;
- wypiek deterministyczny (dwa przebiegi, te same bajty);
- `changelog.d`.

Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po: trójkąty, rozmiar plików, rozdzielczość skóry, pamięć puli CPU i GPU, dc/am;
- zrzuty;
- czego nie sprawdzono;
- gałąź i SHA.

Uwagi z weryfikacji #1352 do zrobienia przy okazji, bo dotyczą tych samych plików. Każda idzie osobnym commitem z testem albo pomiarem:
- **Szerokość Datsuna:** dziś 1,82 m zamiast prawdziwych 1,63 m (+12 %), bo wygląd jest wpasowany w bryłę sedana. Komiksowy realizm wymaga proporcji jak w rzeczywistości. Ustal, czy narzędzie może zachować proporcje źródła w szerokości bez zmiany `VehicleSpec` w core. Jeśli nie może, zatrzymaj się z propozycją. Popraw zdanie w ADR-0058, które mówi „jak u Porsche”.
- **Drzwi Datsuna i Porsche z zewnątrz:** to ciemniejszy, kanciasty panel odcinający się od burty (zrzut `datsun-bok-dzien`). Przy 12 tys. trójkątów drzwi mają mieć ten sam kształt i odcień co burta.
- **Przód poduszki Porsche na sedanie:** 0,26 m, za blisko bioder (klucz `? closeup sedan:veh-porsche-hi` w bazie `vehicle-closeup-seat.txt`). Popraw i usuń klucz z bazy.
- **Próg wysokości wersji telefonicznej** w `vehicle-look-models.test.ts` spadł z 1,1 do 1,03 m także dla Porsche. Przywróć osobne progi per wygląd.
- **Wersja telefoniczna Datsuna** traci 8 cm dachu (1,284 m wobec 1,365 m). Popraw, jeśli budżet 350 trójkątów na to pozwala.
- **Zamek na połączeniu `chase`:** dziś podmiana `this` w `babylon-renderer.ts` na `{cameraTargetTransform: null}` zostaje zielona. Agent Lublina ma w commicie 5 zadanie testu połączeń `BabylonRenderer.frame`. Nie dubluj go: jeśli tani zamek (test, że renderer buduje flotę przez `streetVehicles(…, this)`) mieści się w twoich plikach, zrób go; jeśli nie, zostaw.

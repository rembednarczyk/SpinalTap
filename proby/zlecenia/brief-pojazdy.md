Zadanie (prośba użytkownika z 4.12): „Przerzucam Ci nowe modele samochodów (folder Dysku). Autobusu możesz użyć do przerobienia go na trolejbus jak i zwykłe autobusy. W załączniku barwy Lublina.” Decyzje użytkownika z 4.12 są w `docs/decyzje.md` (ostatni wpis) i w ADR-0063 „Zmiana 4.12” (w main od PR #1324). Pozycja 5 backlogu opisuje etapy.

Pracujesz w swoim worktree od origin/main (`pnpm install --offline`). Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj; oddaj commity na gałęzi `feat/pojazdy-z-dysku-e1` i raport po polsku.

Modele (już pobrane, sha256 policz sam): /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/auta-drive/
| plik | id na Dysku | autor | licencja | trójkąty |
|---|---|---|---|---|
| city_bus_-_rigged__-5236.glb | 1MVO26uVtQWFa5sKV_8s7UNCDi--evjKI | Yo.Ri | CC-BY 4.0 | 5,6 tys., szkielet |
| free_1975_porsche_911_930_turbo.glb | 1QvsnFW5jAnXXpH870aJBCO-GjVRNMUa- | Lionsharp Studios | CC-BY 4.0 | 241 tys. |
| free_1972_datsun_240k_gt.glb | 19Y9XfThTwXf_kdbP2XSLW2e_68otrzvJ | Karol Miklas | CC-BY-SA 4.0 | 1,95 mln |
| free_zuk_3d_model.glb | 1MYkxVXqYZ2mv1shPaX0LC8CKHPxGsHlM | Karol Miklas | CC-BY 4.0 | 11,8 tys. |
| free_gmc_motorhome_reimagined_low_poly.glb | 1MQPESvmrbElo6gvNcUk4guRcQUDwkukS | Karol Miklas | CC-BY 4.0 | 43 tys. |
| free_cyberpunk_hovercar.glb | 1P_10aQQ2vs6wcl3cDwiEdpJ35H-Hhouv | Karol Miklas | CC-BY-SA 4.0 | 87 tys. |
| free_merc_hovercar.glb | 1qrDxH26vTN2HHcfnvB5fGFqTU8x6McrI | Karol Miklas | CC-BY-SA 4.0 | 35 tys. |
| standard_bus_stop.glb | 11HkDK4BjFtsLGi0MCnvHV2CRtHQ8leAV | Pukka Films | CC-BY 4.0 | 11,6 tys. |
| autonomous_gt_car_interior_design_-_manual_mode.glb | 1DihUl_-jDp2fTpulNxqLhSGn7sb3gv8_ | benlockett | CC-BY 4.0 | 542 tys. |
URL pobrania: `https://drive.usercontent.google.com/download?id=<id>&export=download&confirm=t` (działa bez logowania). Autor, tytuł i strona Sketchfaba są w `asset.extras` każdego pliku.

Zakres TEGO etapu (E1), bez zmiany kontraktów core:
1. Źródła: wpisy w `tools/assets/sources.json` (wzór: istniejące wpisy z Dysku, sha256), README katalogu `packages/app/public/city/` i dane ekranu „Autorzy” (test pilnuje, że każdy plik CC-BY ma wpis; dla SA licencja CC-BY-SA 4.0 z linkiem, zgodnie z ADR-0063 „Zmiana 4.12”).
2. Trolejbus Lublina z modelu РоАЗ-5236 zamiast autobusu Quaterniusa (`tools/city_vehicles.py`, `veh-trolleybus`, ciało `trolleybus` 2,55 × 3,4 × 12 m): wydłużenie środka jak dziś (`lengthen`), odbieraki i osprzęt dachu nadal rysuje silnik. Barwy MPK Lublin ze zdjęcia `docs/world/koncepty/pojazdy/mpk-lublin-trolejbus-barwy.jpg`: czerwony dach i górny pas nad szybami, czarny pas szyb i czarna maska przodu, biały pas pod szybami, zielony dół z białym łukiem przy przednich drzwiach; bez napisów i logo (cudzy branding, ADR-0058). Barwy jako role palety albo skóra zbliżenia (`city_vehicle_skin.py`), wybierz to, co da z bliska czytelne pasy, i uzasadnij. LOD `-far`, `-lite` i budżety jak w ADR-0058 (blisko do ok. 1600–2000 trójkątów, chyba że zbliżenie).
3. Nowe wyglądy aut na istniejących ciałach (`VEHICLE_SIZE`): Porsche 930 i Datsun 240K (sportowe, ciało `hatchback` albo `sedan`, niskie, `proportional`), Żuk (`delivery` albo `van`), GMC kamper (`delivery`), dwa hovercary (nocne, cyberpunk; ciało wg proporcji; bez unoszenia się w tym etapie). Każdy z `-far` i `-lite`, z kołami jako osobnymi zakresami, jeśli model na to pozwala (`city_vehicle_wheels.py`), i z `settle`. Żuk od razu w wersji Lublin 2077 (dopisek użytkownika 4.12, wpis w `docs/decyzje.md`): restomod, czyli sylwetka i proporcje oryginału rozpoznawalne, a na nich nowa technika: napęd elektryczny bez rury wydechowej, pasy LED zamiast okrągłych reflektorów (świecą: rola `lights`/neon), panele i osłony, bagażnik dachowy z antenami, skrzynia z ekranem reklamowym albo neonem, ciemny lakier, stara blacha z łatami obok nowej elektroniki (kontrast techniki i biedy, `docs/zasady-lokacji.md`). Dodatki modeluj skryptem Blendera bez okna w `tools/blender/` (ADR-0098) albo jako części w wypieku; bez brył zastępczych, kształt jak prawdziwe akcesoria. Wzorzec: restomod / „kitbash” na bazie modelu (praktyka grafików: części z biblioteki dokładane do bryły bazowej). Pokaż przed i po na zrzutach. Rozkład wyglądów w ruchu ulicznym i na parkingach: lakiery ciemne (decyzja 21.11 „dark cyberpunk”), Żuk i kamper rzadkie, sportowe rzadkie.
4. Zwykły autobus miejski (nowe ciało, np. `bus` 2,55 × 3,1 × 12 m) i przystanek z modelu Pukka Films oraz kabina auta gracza z wnętrza GT zostają na E2 i E3. W raporcie zaproponuj ich kształt: autobus potrzebuje nowego `VehicleModel` w core (kontrakt, ADR), tras i przystanków w sim; kabina to osobna część renderera auta gracza. Nie implementuj ich teraz.

Wzorzec (podaj w ADR-0058 albo nowym krótkim ADR i opisz różnice): dyskretne LOD (Luebke i in., „Level of Detail for 3D Graphics”, 2002) z upraszczaniem QEM (Garland i Heckbert 1997, `tools/city_qem.py`), malowanie barw floty przez maski ról zamiast tekstury (trim sheet / palette swap jak w ADR-0022).

Bramki i dowody:
- testy bez przeglądarki dla nowych wyglądów (rozmiar w ciele, LOD-y obecne, liczba trójkątów w budżecie, kolory trolejbusu w pasach na właściwych wysokościach);
- zmiana wyglądu NPR: `pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all`; nową migawkę obejrzyj (Read na png) i opisz; wywołania rysowania i aktywne siatki nie rosną bez uzasadnienia, rozmiar `vehicle-props.glb` podaj przed i po;
- zrzuty trolejbusu i każdego nowego auta z bliska i z daleka (dzień i noc) w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pojazdy/ (narzędzia zrzutów e2e albo `tools`), wymień je w raporcie;
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine i app;
- złoty hash sim nie powinien się ruszyć (same wyglądy); jeśli się ruszy, ustal regułę i opisz;
- wpis `changelog.d/2026-12-04-pojazdy-z-dysku.md`.
Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku: co zrobione, liczby (trójkąty, rozmiar pliku, wywołania rysowania), ścieżki zrzutów, propozycja E2/E3, czego nie sprawdzono, gałąź i SHA.

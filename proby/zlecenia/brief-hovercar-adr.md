Zadanie: ADR-0116 „Hovercar Tessenu: lewitujący radiowóz z pościgiem”, ze statusem Proponowany. Użytkownik przegląda go przed budową. Na tym etapie piszesz tylko ADR, bez kodu produkcyjnego. Prototyp lub pomiar w scratchpadzie jest dozwolony, jeśli rozstrzyga wybór.

Decyzja użytkownika z 4.12 jest w `docs/decyzje.md` (PR #1369), wpis „Hovercar jako radiowóz Tessenu, lewitujący, z pościgiem”. Polecenie brzmiało: „Zrób hovercara lewitującym - fizykę możesz pobrać z naszego repo PodRcr i dopasować. Hovercar będzie samochodem policyjnym w naszej grze, a jednostkami policji będą tessen tak jak kiedyś ustalaliśmy”. Odpowiedzi użytkownika:
1. Hovercar unosi się nisko nad jezdnią, ok. 0,5–1 m, jedzie pasami ruchu i zderza się jak auto.
2. Od razu ma pościg: patroluje, reaguje na przestępstwa z tablicy (ADR-0091) i ściga gracza przy heat i wrogości Tessenu. To punkt 8 ADR-0091, który wymaga dopisku do ADR-0029.
3. Gracz może przejąć radiowóz z karą u Tessen. Jak każde auto (decyzja 4.12, opcja 3) radiowóz dostaje własne zbliżenie `-hi`, a gracz prowadzi go z fizyką zawisu.

Gałąź `docs/adr-0116-hovercar-tessen` od origin/main:
`git fetch origin main && git checkout -b docs/adr-0116-hovercar-tessen origin/main`. Nie pushuj.

## Przeczytaj
- SpinalTap:
  - ADR-0097 (prowadzenie aut: `VehicleSpec`, `DriveInput`, pojazd promieniowy, podkroki 240 Hz, determinizm w `sim`);
  - ADR-0091 (§3a Tessen jako policja, punkt 8);
  - ADR-0029 (heat, świadkowie);
  - ADR-0082 (W-3, pościg przy Tessen ≤ −50);
  - ADR-0058 (wyglądy aut, zbliżenia, `LOOKS`);
  - ADR-0063 (licencje, dwa hovercary Karola Miklasa CC-BY-SA);
  - ADR-0089 (AI walki);
  - ADR-0113 (ucieczka);
  - `docs/decyzje.md` (wpisy z 4.12 o autach z Dysku);
  - kod: `packages/core` (`VehicleSpec`, `VehicleModel`), `packages/sim` (system pojazdu gracza, `traffic-system`, `groundAt`, `SolidIndex`, heat, frakcje i reputacja, tablica przestępstw), `tools/city_vehicle_*` (wypiek wyglądów).
- PodRcr (lokalny klon /home/user/podrcr, tylko do odczytu, repo użytkownika): `src/physics/HoverModel.ts`, `PodDynamics.ts`, `PodSpec.ts`, `PodState.ts`, `EngineGround.ts`, `PodCollisionSolver.ts`, `ImpulseResponse.ts`, `Shove.ts`, `Turbulence.ts`, testy w `tests/`. Ustal, co da się przenieść prawie wprost (sprężyna i tłumienie repulsorów, zasięg, lot po paraboli, twarde lądowanie, przechył w zakręcie), a co trzeba dopasować:
  - PodRcr jest śledzony po trasie, a w mieście jest swobodny ruch w 2D po `groundAt` z rampami i piętrami;
  - PodRcr ma inną grawitację i inne prędkości;
  - w PodRcr jest `Math.random` i zegar, a w `sim` ich nie wolno;
  - `sim` ma krok 60 Hz z podkrokami;
  - kolizje w `sim` idą przez `SolidIndex`.
- Modele: oba hovercary z folderu Dysku (`Cyberpunk Hovercar`, `Merc Hovercar`). Sprawdź, czy są już w `tools/assets/sources.json`. Jeśli nie, pobierz je narzędziami repo albo przez Google Drive, wymiary i proporcje odczytaj z plików. Zaproponuj, który zostaje radiowozem, a który (jeśli któryś) cywilnym hovercarem, i dlaczego. Policyjne barwy Tessenu bierz z palety frakcji (`faction-colors.ts`, PR #1366, może jeszcze nie być na main) i z istniejących barw Tessenu w grze.

## ADR ma rozstrzygnąć
1. **Model w `core`:**
   - czy to nowy `VehicleModel` (`kind: 'hover'`) z `HoverSpec` obok `VehicleSpec`, czy wariant `VehicleSpec` z napędem bez kół;
   - kontrakt `DriveInput` bez zmian albo z dopiskiem;
   - zapis: czy potrzebny jest nowy stan (`SAVE_SCHEMA_VERSION` i migracja).
2. **Fizyka w `sim`:**
   - wzorzec: raycast vehicle z ADR-0097, w którym promień zawieszenia staje się repulsorem bez opony;
   - siła boczna jako model poślizgu (anizotropowe tarcie powietrza, „grip” zależny od zawisu), a nie Pacejka;
   - dopasowanie stałych PodRcr do skali auta miejskiego;
   - determinizm i podkroki;
   - zachowanie na schodach, krawężnikach, rampach i piętrach (`groundAt`);
   - nad wodą: czy unosi się nad Bystrzycą;
   - budżet procesora telefonu przy N radiowozach.
3. **Ruch NPC:**
   - patrol po pasach w `traffic-system`;
   - dojazd do zdarzenia z tablicy, wysiadanie jednostek Tessenu i powrót;
   - ile radiowozów naraz i gdzie się pojawiają;
   - jak to się ma do kafli i pierścieni z ADR-0115.
4. **Pościg (dopisek do ADR-0029, punkt 8 ADR-0091):**
   - co uruchamia pościg: progi heat i postawa Tessenu;
   - poziomy jak gwiazdki GTA albo heat NCPD w CP2077, z opisem różnic;
   - sterowanie pościgiem: steering behaviors Reynoldsa (pursuit z przewidywaniem, evade), blokady drogi, staranowanie (PIT);
   - ucieczka i zgubienie pościgu: linia wzroku, czas, odległość, kryjówki;
   - koniec pościgu i jego skutki;
   - jak pościg ma się do istniejącej drogi głośnej W-3 (ADR-0082) i do wariantu „Tessen wrogo”;
   - balans pieszo i w aucie.
5. **Przejęcie:**
   - zbliżenie `-hi` i fotel;
   - kara u Tessen (ile i kiedy: przy świadkach czy zawsze);
   - czy kradzież radiowozu uruchamia pościg;
   - prowadzenie zawisu przez gracza: sterowanie dotykiem, klawiaturą i padem, wspomagania.
6. **Wygląd:**
   - LOD-y (`-far`, `-lite`, blisko, `-hi`), budżety dc/am telefonu i P-2;
   - efekty: poświata repulsorów, cień, kurz, światła i syrena;
   - dźwięk, zgodnie z zasadami lokacji (dźwięk ze źródła).
7. **Etapy** z bramkami. Każdy etap to osobny PR, a ryzykowne (sim, ruch, zapis) zawsze osobno. Kolejność proponuję taką:
   - fizyka zawisu i auto gracza na testowej podłodze;
   - wygląd radiowozu i zbliżenie;
   - patrol NPC;
   - reakcja na tablicę;
   - pościg;
   - przejęcie z karą.

   Popraw ją, jeśli zależności wymagają innej.
8. **Pytania do użytkownika**, które zostają otwarte, z rekomendacją przy każdym.

## Wzorce (reguła z CLAUDE.md)
Dla każdej decyzji nazwij wzorzec i źródło, a potem opisz, czym się od niego różnimy i dlaczego. Kandydaci:
- raycast vehicle (Bullet `btRaycastVehicle`);
- spring-damper i PD hover controllers, jak w hover racerach (WipEout, F-Zero, praktyka „hover car physics” z Unity);
- Craig Reynolds „Steering Behaviors for Autonomous Characters” (pursuit, evade, path following);
- systemy wanted level: GTA, NCPD w CP2077 (patch 2.0), Watch Dogs;
- PIT maneuver;
- Game Programming Patterns: Component, Update Method, State.

## Weryfikacja przed oddaniem
- ADR wpisany do `docs/adr/README.md` (tabela).
- Liczby z pomiaru, nie zgadywane: wymiary modeli, liczba trójkątów źródeł, koszt kroku fizyki zawisu na podłodze testowej (prototyp w scratchpadzie), jeśli go zmierzysz.
- Zmieniasz tylko dokumentację, więc wystarczy, że pliki `.md` się renderują. `pnpm lint` dla Markdown, jeśli repo go ma.

## Commity i raport
Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Nie zmieniaj niczego w /home/user/podrcr.

Raport po polsku:
- streszczenie decyzji ADR, w kilku punktach;
- pytania do użytkownika z rekomendacjami;
- czego nie sprawdzono;
- gałąź i SHA.

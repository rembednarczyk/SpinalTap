Zadanie: Datsun 240K na własnej bryle 1,63 m (decyzja użytkownika 4.12, `docs/decyzje.md` „Datsun 240K na własnej bryle 1,63 m”; ADR-0058, punkt „Szerokość Datsuna (otwarte, propozycja)”, opcja (a)).

Dziś wygląd Datsuna jest wpasowany w bryłę sedana i ma 1,82 m szerokości zamiast prawdziwych 1,63 m (+12%). Silnik rozciąga każdy wygląd do szerokości bryły (`propsVehicle`: `sx = szerokość bryły / size.x`), a skan zgłasza model węższy niż 0,9 bryły (`vehicle-short-of-body`). Datsun dostaje własną bryłę w `core` (wymiary prawdziwego Skyline C110 hardtop „Kenmeri”: 4,46 × 1,63 × 1,375 m, rozstaw osi 2,61 m; ADR-0058), a kolizje i wygląd mają tę samą szerokość. Opcja (b) (węższy sam wygląd przy bryle sedana) odrzucona: auto zderzałoby się ok. 9 cm od widocznej burty. Każde następne auto z Dysku o innych proporcjach dostanie własną bryłę tak samo, więc zrób to jako ogólny mechanizm, nie wyjątek dla Datsuna.

Przeczytaj:
- ADR-0058 (wyglądy aut, `LOOKS`, zbliżenia `-hi`, sekcje o Datsunie i Porsche);
- ADR-0050 (flota jako wspólna siatka), ADR-0097 (prowadzenie aut, fotel, wsiadanie), ADR-0116 (radiowóz: `VEHICLE_MODELS`, `propulsionOf`, plan zapisu v55 dla etapu 3);
- `docs/decyzje.md` (wpisy z 4.12 o autach z Dysku);
- ADR-0046 (testy), ADR-0031 (god objecty);
- docs/agenci-zasady.md.

Gałąź `feat/datsun-wlasna-bryla` od origin/main:
`git fetch origin main && git checkout -b feat/datsun-wlasna-bryla origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina). Nie pushuj.

## Zakres
1. **Najpierw ustal i opisz w raporcie** (zanim zmienisz kod):
   - jak dziś wygląd jest przypisany do bryły (`VEHICLE_VARIANTS`, `LOOKS`, `VehicleModel`, `VEHICLE_MODELS` w `packages/core/src/ports/types.ts`) i jak losuje się wygląd cywila;
   - czy właściwszy jest nowy `VehicleModel` (np. `datsun`) czy wymiary bryły per wygląd przy modelu `sedan` (Type Object, Nystrom). Weź pod uwagę: zapis (`CarSnapshot.model`, walidacja `validate-cars`), losowanie aut (przebieg Lublina), złoty hash podłogi, kolizje i `roomFor`, fotel i drzwi (ADR-0097), ruch NPC, parkowanie (`PARKED_CARS`), skan glitchy, radiowóz z ADR-0116 (etap 3 dopisze `tessen-hover` do zapisu v55);
   - czy potrzebna jest zmiana zapisu. Jeśli tak: `SAVE_SCHEMA_VERSION` +1 z migracją i testem w `packages/persistence/src/migrations.ts`, i opisz, jak to przesuwa numer v55 z ADR-0116 (dopisz w ADR-0116 jedną linię, jeśli numer się zmienia).
   Wybierz rozwiązanie z mniejszym zasięgiem zmian i uzasadnij. Jeśli wymaga nowego kontraktu w `core` (port, typ, komenda), opisz go krótko jako dopisek do ADR-0058 („Wdrożenie: Datsun na własnej bryle”).
2. **Wdrożenie:** bryła Datsuna 1,63 m szerokości (długość, wysokość i rozstaw osi z prawdziwego auta lub uzasadnione odstępstwo), kolizje i wygląd tej samej szerokości, silnik nie rozciąga Datsuna do 1,82 m. Wszystkie wersje wyglądu (blisko, `-lite`, `-far`, `-hi`) pasują do bryły; skan `vehicle-short-of-body` i `vehicle-off-body` bez wyjątków dla Datsuna. Fotel, drzwi i zbliżenie przy wsiadaniu na swoich miejscach (sprawdź `DRIVER_HIPS` i otwór drzwi).
3. **Symulacja:** to zmiana reguł symulacji. Złoty hash podłogi w `packages/sim/test/determinism.test.ts` aktualizujesz tylko ręcznie (`vitest -u`), jeśli się zmienia, i piszesz w commicie, która reguła go zmieniła. Przebieg Lublina może się zmienić: opisz jak (np. inne auta w losowaniu). Test dwóch równych przebiegów Lublina zielony.

## Testy i wzorce
- Test, który pada bez zmiany: szerokość kolizji Datsuna 1,63 m i wygląd Datsuna nie rozciągany ponad szerokość bryły (np. `sx` = 1 ± tolerancja) przy wszystkich wersjach; inne auta bez zmian (Porsche 1,75 m na hatchbacku, sedan, taxi, van).
- Testy sesji bez renderera (fałszywy `RenderPort`, ADR-0046): wsiadanie, jazda, zderzenie bokiem z Datsunem (kontakt przy widocznej burcie, nie 9 cm obok), parkowanie.
- Zrzuty Datsuna (blisko, `-lite`, `-far`, `-hi`, z przodu, z boku, z góry obok sedana) do scratchpad/datsun-shots/; obejrzyj je sam według `docs/zasady-lokacji.md` (proporcje jak w rzeczywistości).
- Wzorce: Type Object (Nystrom) dla wymiarów bryły per wygląd albo per model, Flyweight floty (ADR-0050), LOD. Różnice opisz w dopisku do ADR-0058.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy core, sim, engine, app, persistence, tools; `pnpm exec vitest run tools/code-health`.
- `tables:check`, `hashes:check` (złoty hash tylko ręcznie, jak wyżej).
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`); jeśli ubywają miejsca Datsuna, `pnpm scan:update` w tym samym commicie.
- Budżety telefonu (`phone-low`) i P-2 bez zmian; migawka NPR tylko jeśli Datsun jest w kadrze (jeśli się zmieni, ustal dlaczego i obejrzyj).
- Każdy nowy test poniżej ok. 5 s.
- Plik w `changelog.d/` (zmiana widoczna dla gracza), teksty bez polskich literałów poza `i18n`.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Repo nie ma konfiguracji formatera: nie puszczaj prettiera z domyślną szerokością, formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/datsun-raport.md:
- wybrane rozwiązanie i odrzucone, z uzasadnieniem;
- wymiary przed i po (bryła, wygląd, `sx`);
- zmiana zapisu (tak/nie, wersja);
- złoty hash i przebieg Lublina: czy i dlaczego się zmieniły;
- testy, sondy, zrzuty;
- co zostaje dla etapu 3 ADR-0116;
- czego nie sprawdzono;
- gałąź i SHA.

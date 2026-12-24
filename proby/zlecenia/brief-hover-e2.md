Zadanie: ADR-0116 etap 2, wygląd i zbliżenie radiowozu Tessenu (`tools`, `engine`). Etap 1 (fizyka zawisu, #1373) jest scalony na main jako 80327228.

Przeczytaj:
- ADR-0116 w całości, zwłaszcza §1 (który model), §7 (wygląd, efekty, dźwięk), „Etapy”, punkt 2, i „Wykonanie (etap 1)”;
- ADR-0058 (wyglądy aut, `LOOKS`, zbliżenia `-hi`);
- ADR-0050 (flota jako wspólna siatka);
- ADR-0063 (licencje, CC-BY-SA, ekran „Autorzy”);
- ADR-0097 (zbliżenie przy wsiadaniu, fotel);
- ADR-0111 (dźwięk przestrzenny);
- ADR-0046 (testy, budżety);
- `docs/zasady-lokacji.md` (komiksowy realizm);
- `docs/decyzje.md`: wpisy z 4.12 o autach z Dysku, zbliżeniach 12k i hovercarze;
- docs/agenci-zasady.md.

Wzór do naśladowania to ostatnie prace przy autach. Przejrzyj je w historii git:
- #1361 (auta 12k);
- #1366 (akcenty Porsche: `_small_lamps`, krotka ekranu nawigacji, strażnik `nav_clearance`);
- wcześniejsze PR-y z Datsunem i Porsche w `tools/city_vehicle_*`.

Gałąź `feat/hover-e2-wyglad` od origin/main:
`git fetch origin main && git checkout -b feat/hover-e2-wyglad origin/main && pnpm install --offline`
Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy. Maszynę dzieli agent Lublina, więc licz się z kolejką. Nie pushuj.

## Zakres (tylko etap 2)
- **Wypiek** Merc Hovercar (źródło w `tools/assets/sources.json`, CC-BY-SA 4.0, Karol Miklas) do `veh-tessen`, skala 4,60 m:
  - wersje: blisko, `-lite` (telefon), `-far` i `-hi` (zbliżenie);
  - budżety wersji bliskich jak Porsche i Datsun;
  - gondole na miejscach z §1 ADR, zgodne z `TESSEN_HOVER.repulsors` w core: wypiek i fizyka mają tę samą geometrię. Dodaj test, który porównuje pozycje gondol z modelu z `HoverSpec`.
- **Barwy** (§7, pytanie 8):
  - lakier granat Tessenu `#2f4a6b`;
  - pas LED w progach `#ff3030`;
  - napis TESSEN na drzwiach;
  - belka świateł czerwono-cyjanowa (`#ff3030`, `#45e8ff`);
  - pierścienie gondol świecą jak w źródle: komórki poświaty skóry, warstwa poświaty, bez nowego przebiegu.
  - Barwy frakcji bierz z `faction-colors.ts` (#1366), nie wpisuj nowych literałów.
- **Wygląd w grze** (engine):
  - `VEHICLE_VARIANTS["tessen-hover"]` dostaje `veh-tessen`;
  - `VEHICLE_MODELS` dopiero w etapie 3, razem z zapisem v55. Etap 1 to wyjaśnia; sprawdź, czy wygląd można podpiąć bez wpisu do listy losowania. Radiowóz nie może się losować cywilom.
- **Efekty:**
  - kołysanie ±3 cm w rendererze, z fazą od id (determinizm sim nietknięty);
  - cień jak auta;
  - miganie belki w wersji bliskiej i w zbliżeniu, z daleka belka świeci stale.
  - Kurz i bryzgi spod gondoli: tylko jeśli zmieszczą się w budżecie High bez nowego wywołania na telefonie. Inaczej zostaw je z uzasadnieniem na później.
- **Fotel i drzwi** do zbliżenia przy wsiadaniu.
  - Weryfikator #1373 zauważył, że `DRIVER_HIPS` (0,33 m) wypada pod nadwoziem, które zaczyna się 0,6 m nad gruntem. Ustal, gdzie siedzi kierowca w modelu.
  - Ustal też, czy encja pustego radiowozu (0,37 m pod podłogą, `restOf` liczy od zawisu z kierowcą) wymaga zmiany w sim. Jeśli tak, nie zmieniaj sim w tym PR, tylko opisz to dla etapu 3.
- **Dźwięk:** buczenie repulsorów z nagrania CC0 (decyzja 22.11: brak nagrania to cisza, bez dźwięków zastępczych). Wysokość tonu zależy od ciągu, a głośność od obciążenia gondol. Dźwięk przestrzenny ze źródła (ADR-0111). Źródło i licencja nagrania trafiają do README zestawu dźwięków.
- **Licencja modelu:** wiersz w README zestawu (CC-BY-SA 4.0, autor, opis zmian) i wpis na ekranie „Autorzy”. Teksty dla gracza w `i18n/{en,pl}`.
- **Kontrola zbliżeń w skanie `vehicle-pieces`:** to luka z backlogu przy PR B. Skan ma też sprawdzać wersje `-hi`.

## Bramki
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy engine, app i tools.
- `pnpm exec vitest run tools/code-health`.
- `tables:check`, `hashes:check`.
- Skan glitchy bez nowych miejsc.
- Migawka NPR: `pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all` tylko wtedy, gdy radiowóz pojawia się w kadrze migawki. Na etapie 2 nie powinien. Jeśli migawka się zmieni, ustal dlaczego.
- Budżety telefonu (`phone-low`) i P-2 bez zmian: wywołania rysowania i aktywne siatki.
- Zrzuty radiowozu (blisko, `-lite`, `-far`, zbliżenie `-hi`, z boku, z przodu, z tyłu, w nocy z belką) do scratchpadu. Obejrzyj je sam przed oddaniem i sprawdź według zasad lokacji: kształt, proporcje, brak dziur i białych plam (lekcja z #1361).
- Każdy nowy test lokalnie poniżej ok. 5 s.

## Wzorce
- LOD (Luebke i in., „Level of Detail for 3D Graphics”);
- Type Object dla wyglądu (Nystrom);
- Flyweight floty (wspólna siatka, ADR-0050).

Różnice opisz w ADR-0116, w nowej sekcji „Wykonanie (etap 2)”.

## Commity i raport
Commity w Conventional Commits po polsku, bez prefiksu `wip`. Każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Zmiana widoczna dla gracza dopiero w etapie 3, więc plik `changelog.d/` dopisz tylko wtedy, gdy coś już widać, np. ekran „Autorzy”.

Raport po polsku zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hover-e2-raport.md:
- budżety trójkątów i tekstur każdej wersji;
- liczby wywołań i siatek przed i po;
- ścieżki zrzutów;
- źródło nagrania;
- co zostaje dla etapu 3;
- czego nie sprawdzono;
- gałąź i SHA.

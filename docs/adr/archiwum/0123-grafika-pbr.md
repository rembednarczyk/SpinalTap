# ADR-0123: Grafika realistyczna (PBR) jako drugi styl obok NPR

Status: Zamknięty bez budowy (22.12); wcześniej: szkic, odłożony (12.12). Polecenie użytkownika: „Przygotuj szkic ADR-u dla grafiki PBR, ale na razie nie będziemy się tym zajmować”. Nie jest przyjęty i nie rusza żadnej pracy; wraca do decyzji użytkownika razem z pytaniami z końca. Podstawa: audyt plików z 12.12 (main 086821eb, Babylon.js `@babylonjs/core` 9.32.0, tylko odczyt). Dotyczy planu §7 (pipeline NPR), ADR-0003 (styl, rewizja „anime z lat 90.”), ADR-0036 (jakość, „SSR na high: nie”), ADR-0042, ADR-0084 (woda w kresce NPR), ADR-0079 (telefon), ADR-0007 (budżety), ADR-0031 (rozmiary), ADR-0001 (import Babylona tylko w `babylon.ts`).

## Kontekst

Użytkownik zapytał 12.12, czy wygląd gry (np. realistyczna grafika, shadery) jest wydzielony tak, żeby zmiana objęła całą grę. Audyt:

- **Jedna fabryka materiałów.** Świat, postacie VRoid, zestaw miasta (budynki, auta), miasto z mapy, tłum i rekwizyty dostają materiał z `npr/toon-material-factory.ts` (`createToonMaterial`) przez fasadę `ToonMaterials` (`npr/toon-material.ts`): 55 plików źródłowych engine, 112 plików testów. Import glTF (`renderer/model-library.ts`) wyrzuca materiały PBR z plików i zostawia kolor bazowy i teksturę.
- **Własne światła i cień.** W scenie nie ma świateł Babylona: 8 slotów świateł w shaderze (`toon-point-lights.ts`, `light-focus.ts`), mapa cienia księżyca (`moon-shadow.ts`, `shadow-maps.ts`).
- **Cel-shading w kilku funkcjach shadera:** `band()` (dwa pasma), twarda krawędź cienia, chłodna strona cienia, rim i odblask przez `smoothstep`, odbicie sondy w schodkach (`wet-reflection.ts`), schodkowane wzory fasad i ziemi (`toon-city.ts`).
- **Potok końcowy LDR:** `DefaultRenderingPipeline` z `hdr = false` w `grading.ts`, bez tonemappingu.
- **Poza fabryką:** 10 `new ShaderMaterial` w 8 plikach (niebo, dal, panorama, woda, szyldy, poświaty) i 13 `new StandardMaterial` w 8 plikach (wszystkie bez oświetlenia: efekty i emisja). 794 linie z kolorami hex w 107 plikach `renderer/`, natężenia świateł w 19 plikach.
- **SSR Babylona nie działa z `ShaderMaterial`:** `GeometryBufferRenderer` 9.32 zapisuje odbijalność tylko dla materiałów PBR i Standard. SSAO2 czyta głębię i normalne, więc działa z obecnymi materiałami.
- **Assety są pod NPR:** tekstury VRoid malowane jak anime (bez map normalnych i szorstkości), reszta świata to płaskie kolory w wierzchołkach i atlas palety zestawu.

Pełna tabela plików: audyt w scratchpadzie sesji z 12.12 (`audyt-grafika-realistyczna.md`, poza repo); najważniejsze liczby są wyżej i w „Etapach”.

## Wzorce i różnice

- **PBR metal-roughness** (Burley, „Physically Based Shading at Disney”, SIGGRAPH 2012; model materiału glTF 2.0): `baseColor`, `roughness`, `metallic`. Bierzemy go bez zmian jako parametry presetów.
- **GGX / Trowbridge-Reitz z Smithem i Fresnelem Schlicka** (Walter i in. 2007; Karis, „Real Shading in Unreal Engine 4”, SIGGRAPH 2013): odblask dla 8 własnych świateł punktowych z zanikiem 1/d² (UE4, okno zaniku Karisa).
- **IBL split-sum** (Karis 2013): prefiltrowana kostka i tablica BRDF. Różnica: kostką jest istniejąca statyczna sonda dzielnicy (`wet-probe.ts`), a nie sonda per obiekt.
- **Tonemapping ACES albo Khronos PBR Neutral** z ekspozycją w HDR (`ImageProcessingConfiguration` Babylona). Wybór przy etapie 2 na zrzutach.
- **SSAO** (Bavoil i Sainz, HBAO, 2008; `SSAO2RenderingPipeline` Babylona) w miejsce cienia kontaktowego.
- **Strategia jako oś ustawień** (wzorzec Strategy, GoF): styl `npr | pbr` wybiera shader w fabryce, tak jak jakość wybiera warianty dziś. Różnica wobec typowego silnika: nie używamy `PBRMaterial` Babylona, bo wymagałby przepisania świateł na `PointLight`, cieni na `ShadowGenerator` i portu ok. 800 linii GLSL miasta (ryzyko i koszt XL); własny shader zachowuje sloty świateł, mapę cienia, instancje, skinning i defines miasta.

## Decyzja (proponowana)

1. **PBR jako drugi styl, nie zamiana NPR.** Oś „styl” (`npr` | `pbr`) niezależna od jakości (Low/Medium/High), w ustawieniach z przeładowaniem jak jakość, parametr `?style=pbr` dla e2e. Ustawienia leżą w localStorage, więc bez zmiany `SAVE_SCHEMA_VERSION`. Domyślnie `npr`.
2. **Własny shader PBR w nowym pliku** `npr/pbr-shader.ts` (nie w `toon-shader.ts`, który ma 533 linie przy limicie 500), wybierany w `createToonMaterial`. Fasada `ToonMaterials` i jej klienci bez zmian.
3. **Presety dostają `roughness` i `metallic`** (`npr/presets.ts`); styl NPR je ignoruje.
4. **HDR z tonemappingiem tylko w stylu PBR** (`grading.ts`); NPR zostaje LDR jak dziś.
5. **Bez SSR na start.** Odbicia z sondy (IBL) i odblask GGX świateł; własny SSR na G-buforze dopiero w etapie 9, po pomiarze na telefonie.
6. **Telefon (Low):** PBR uproszczony (bez SSAO, mała kostka IBL, 1 próbka cienia) albo Low tylko w NPR: pytanie 2.
7. **Migawka NPR (`e2e/npr-perf.spec.ts`) bez zmian;** styl PBR dostaje własną migawkę i własne budżety w `tools/perf-budgets.json`.

## Etapy

Każdy osobnym PR-em. Wielkość: S do dnia, M kilka dni, L tydzień i więcej (z testami i zrzutami).

| Etap | Zakres | Pliki (główne) | Wielkość |
|---|---|---|---|
| 0 | Decyzja użytkownika i przyjęcie tego ADR | ten plik, `docs/decyzje.md` | S |
| 1 | Szkielet stylu: `RenderStyle`, ustawienie w ui i app z i18n, przeładowanie, `?style=pbr`; w PBR wyłączone line art, kontur, glow | `npr/quality.ts`, `renderer/stage.ts`, `babylon-renderer.ts`, `packages/ui/src/store/*`, `packages/app/src/settings.ts`, `i18n/{en,pl}` | S-M |
| 2 | Shader PBR i HDR: Lambert + GGX, zanik 1/d², PCF z mapy cienia, presety z szorstkością, tonemapping, pierwsza migawka PBR | `npr/pbr-shader.ts` (nowy), `toon-material-factory.ts`, `presets.ts`, `grading.ts`, `lighting.ts`, `toon-scene-uniforms.ts`, `toon-point-lights.ts`, `babylon.ts` | L |
| 3 | IBL: sonda dzielnicy jako prefiltrowana kostka, niebo w HDR, `wet-reflection` na Fresnelu i szorstkości | `toon-environment.ts`, `wet-probe.ts`, `wet-reflection.ts`, `atmosphere.ts` | M |
| 4 | SSAO2 zamiast cienia kontaktowego na Medium i High | `contact-shade.ts`, `contact-shade-pass.ts`, `stage.ts` | M |
| 5 | Miasto z mapy i zestaw: `toon-city.ts` bez schodków w PBR, kody nawierzchni na szorstkość, tekstura „swatch → roughness/metallic” dla `city-kit` (auta, budynki) | `toon-city.ts`, `detail-kit.ts`, `tools/city_kit_palette.py` | L |
| 6 | Materiały poza fabryką: woda PBR, niebo, dal i panorama w HDR, szyldy pod bloom, wybuch i wylot lufy jako cząsteczki | `map-water.ts`, `atmosphere.ts`, `far-city.ts`, `skyline.ts`, `map-signs.ts`, `signage.ts`, `effects/*` | M |
| 7 | Przestrojenie świateł lokacji w PBR, zrzuty przed i po | 19 plików z natężeniami świateł | M |
| 8 | Assety (osobny tor): mapy PBR z glTF zachowane przy imporcie, warstwy detalu z normal i roughness, nowe modele postaci i tłumu, jeśli realizm ma objąć postacie | `model-library.ts`, `model-dress.ts`, `garment-assets.ts`, `public/models` | L |
| 9 | Opcjonalnie SSR na High: własny przebieg na G-buforze z celem szorstkości albo planarne odbicie jezdni; pomiar na telefonie | nowe moduły w `npr/` | L |

Etapy 1-4 dają ok. 60-70% widocznej zmiany oświetlenia przy ok. 20% pracy (12-15 plików). Reszta to materiały poza fabryką, światła lokacji i assety.

## Konsekwencje i ryzyka

- **Podwójne utrzymanie:** każda zmiana wyglądu musi działać w dwóch stylach, migawki i zrzuty robione dwa razy.
- **„Gliniana makieta”:** realistyczne światło na płaskich kolorach i teksturach anime nie da realizmu bez etapu 8. Postacie VRoid w PBR wyglądają jak anime w 3D.
- **Telefon:** fragment shader PBR jest kilka razy droższy od `band()`, HDR wymaga celów half-float; telefon już trzyma 5 plików VRoid po ok. 45 MiB.
- **Kompilacja shaderów:** więcej wariantów defines, możliwe przycięcia przy wejściu w dzielnicę mimo `pass-warmup.ts`.
- **Limity kodu:** `toon-shader.ts` (533), `far-city.ts` (582), `babylon-renderer.ts` (521) bez dopisków, nowe moduły obok.
- **Zmiana kierunku stylu:** przyjęcie tego ADR uzupełnia plan §7 i ADR-0003, 0036, 0042, 0084 o drugi styl; NPR zostaje stylem domyślnym.
- **Testy:** 17 plików testów czyta stałe GLSL NPR; przy stylu obok NPR zostają, PBR dostaje własne.

## Pytania do użytkownika (przy powrocie do tematu)

1. PBR jako drugi styl obok NPR czy zamiana NPR? Rekomendacja: drugi styl, NPR domyślny (taniej, bez ryzyka dla obecnego wyglądu).
2. Telefon: PBR uproszczony na Low czy Low tylko w NPR? Rekomendacja: Low tylko w NPR do pomiaru po etapie 2.
3. Realizm postaci (nowe modele, etap 8) w zakresie czy tylko światło i materiały świata? Rekomendacja: najpierw świat (etapy 1-7), postacie osobną decyzją po zrzutach.
4. SSR: odłożony do etapu 9 po pomiarze czy wcale? Rekomendacja: odłożony.
5. Kolejność wobec bieżących torów (ADR-0115 kafle, ADR-0120 kontakt nadwozia)? Rekomendacja: po zamknięciu B3c8 i kolejki ADR-0120.

## Zamknięcie 22.12

Decyzja użytkownika 22.12: grafiki realistycznej nie budujemy, styl gry zostaje jeden (NPR). Nic z tego szkicu nie weszło do kodu i nic nie przechodzi do backlogu.

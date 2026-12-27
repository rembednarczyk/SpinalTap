Nocą mokry bruk i kałuże odbijają witryny, okna, szyldy i lampiony, a na wierzchu leżą koła światła latarń. Całość jest za `?look=mokro` i wchodzi do `?look=full`. Działa tylko razem z `kreska`, `mrok` i `neony`; bez parametru gra się nie zmienia. To porcja P1c (ADR-0143); zastępuje etapy 2a, 2b i 2c z ADR-0084. Obraz przyjęty 27.12.

## Co widać
- **Odbicie** leży tam, gdzie miałoby je lustro, i ciągnie się wzdłuż ulicy. Na kamieniu jest miękkie, w kałuży ostrzejsze.
- **Koła światła** pod latarniami mają 2,25 m promienia.
- **Bruk przy witrynie** bierze jej barwę do 4,4 m, przy szyldzie na ścianie do 3,2 m. Między światłami jest ciemniejszy.
- **Mgła** jest różowa zamiast piaskowej i gęstsza przy światłach.
- **Malowane smugi** szyldów i lamp są pod mokro schowane. Skrawek trawnika do 40 m² jest tam brukiem.
- **Światło witryn w domach z drzwiami gry** zgadza się z narysowaną szybą.

## Jak to działa
- **`high` i `medium`** (`npr/wet-mirror.ts`, `wet-mirror-pass.ts`): trzy przebiegi przed farbą i kreską. Pomniejszony obraz, marsz odbitego promienia po głębi kreski (42 albo 24 kroki, połowa rozdzielczości), nałożenie. Grunt zapisuje w alfie sceny, ile na nim wody. Poza kadrem odbicie bierze barwę z siatki światła neonów.
- **`low`** (`npr/wet-panes.ts`, `renderer/mapcity/wet-pane-feed.ts`): bez nowego przebiegu. Grunt sam liczy trafienie w 16 najbliższych szyb do 45 m i smugi świateł.
- **Domy z drzwiami** (`neon-sources.ts`): witryny liczone od otworu drzwi, tak jak rysuje je ściana.
- **Wspólne pliki:** w `toon-shader.ts` pięć wstawek z `wet-mirror.ts`; w `neon-field.ts` i `neon-air.ts` osobny zestaw liczb pod mokro; po kilka linii w `toon-material*.ts`, `scene-passes.ts`, `cell-builder.ts`, `map-signs.ts`, `prop-views.ts`.

@@KOSZT@@

## Braki z P1d-2b
- **11 zamknięty:** sonda na mapie do 260 m od kliniki daje 0 świateł w złej barwie i 0 w otworze drzwi (było 11 i 18), z elewacjami 2077 i bez nich.
- **1–9:** poprawiane razem z odbiciami i przyjęte w obrazie. Liczb docelowych nie zmierzono osobno, bo odbicie leży na tym samym pikselu co światło.
- **10 zostaje:** ciemny płat przez ok. 20 klatek po teleporcie nie był ruszany.

## Zmienione wartości w istniejących testach
- `boot-params`: `?look=full` ma teraz `wet: true`, a zwykła gra `wet: false`.
- `city-look-wiring`, `paint-pass`: w spisie wszystkich części wyglądu doszło `wet: true`.
- `glsl-functions.ts` (narzędzie testów): mnożenie macierzy przez wektor, `mat3`, `distance`, `exp2`, `log2`.
- Progi, złote hashe, migawki NPR i budżety bez zmian.

## Testy
- **Odbicia** liczone z GLSL przebiegów na procesorze, w ulicy z pudełek. Sześć świateł (szyby, szyldy, lampiony po obu stronach), na kamieniu i w wodzie, do 5° od kierunku lustrzanego; po drugiej stronie ulicy ciemno. Do tego 54 piksele przyjętego obrazu na `high` i `medium`, z tolerancją 1%.
- **Bez `mokro`** nie ma żadnego define’a, przebiegu ani szyby, na trzech jakościach.
@@MUTACJE@@
@@DOWOD@@
@@BRAMKI@@

## Znane i niesprawdzone
- **Telefonu i prawdziwej karty graficznej nie mierzono.** Gdy telefon nie wyrobi, najpierw ujmuje się mgłę na `low`.
- Na stojącej wodzie dalej niż ok. 40 m od oka odbity promień trafia we własny bruk i odbicie słabnie.
- G-2133 (teren wczytany po świetle) i G-2134 (światło na pomostach mostów) zostają otwarte. Ta porcja ich nie rusza.
- Światło na postaciach zostaje w porcji c z P1d-2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

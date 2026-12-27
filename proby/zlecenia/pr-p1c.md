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

## Koszt
`?look=full` na main i na tej gałęzi, 1280×720, noc, deszcz, bez karty graficznej. Czas to zmiana dziesiątego centyla i mediany klatki. Mała maszyna: przed, po, po, przed; `high` i `low` po 30 klatek, `medium` po 12 (pomiar weryfikatora na oddawanym kodzie). GitHub: po 16 klatek; limit 20 minut uciął końcówkę, więc za „przed” stoi jeden bieg na `low` i przy NEON KOI na każdej jakości, a na `low` przy NEON KOI jeden bieg stoi też za „po”.

| Jakość | Kadr | Czas, mała maszyna | Czas, GitHub | Wywołania | Trójkąty | Obrazy na karcie |
| --- | --- | --- | --- | --- | --- | --- |
| `high` | deptak | +1,4% / −0,6% | +5,9% / +5,6% | 190 → 192 | 4 680 064 → 4 680 062 | 431,3 → 436,1 MB |
| `high` | NEON KOI | +2,5% / +3,0% | −1,7% / −0,8% | 369 → 361 | 4 922 893 → 4 922 871 | jak wyżej |
| `medium` | deptak | −1,3% / −4,6% | +0,8% / +0,6% | 178 → 180 | 4 642 960 → 4 642 958 | 392,0 → 396,9 MB |
| `medium` | NEON KOI | −0,4% / +0,5% | +8,6% / +5,0% | 360 → 352 | 4 889 205 → 4 889 183 | jak wyżej |
| `low` | deptak | **+3,1% / +2,1%** | +3,8% / +1,0% | 125 → 124 | 895 684 → 895 682 | 367,0 MB bez zmian |
| `low` | NEON KOI | **+2,8% / +1,8%** | 0,0% / +1,9% | 241 → 230 | 1 007 479 → 1 007 457 | bez zmian |

- Próg z planu, najwyżej +5% na `low`, jest spełniony w obu pomiarach.
- +8,6% / +5,0% na `medium` przy NEON KOI to jeden bieg „przed” na GitHubie; pomiar na małej maszynie tego nie potwierdza.
- 4,8 MB to trzy obrazy przebiegów: ćwierć, pół i cały. Wywołań ubywa przy NEON KOI, bo znikają malowane smugi szyldów.
- Kadry to `mega` (deptak) i `prog` (NEON KOI) z kamer wizji.

## Braki z P1d-2b
- **11 zamknięty:** sonda na mapie do 260 m od kliniki daje 0 świateł w złej barwie i 0 w otworze drzwi (było 11 i 18), z elewacjami 2077 i bez nich.
- **1–9:** poprawiane razem z odbiciami i przyjęte w obrazie. Liczb docelowych nie zmierzono osobno, bo odbicie leży na tym samym pikselu co światło.
- **10 zostaje:** ciemny płat przez ok. 20 klatek po teleporcie nie był ruszany.

## Zmienione wartości w istniejących testach
- `boot-params`: `?look=full` ma teraz `wet: true`, a zwykła gra `wet: false`.
- `city-look-wiring`: w spisie wszystkich części wyglądu doszło `wet: true`; `paint-pass`: `wet: false`, bo test sprawdza samą farbę.
- `glsl-functions.ts` (narzędzie testów): mnożenie macierzy przez wektor, `mat3`, `distance`, `exp2`, `log2`.
- `police-round-parked` (spoza tej porcji): test z trzema przejazdami radiowozu zajął w CI 80 % limitu, więc jest rozdzielony na trzy. Sprawdzenia bez zmian.
- Progi, złote hashe, migawki NPR i budżety bez zmian.

## Testy
- **Odbicia** liczone z GLSL przebiegów na procesorze, w ulicy z pudełek. Sześć świateł (szyby, szyldy, lampiony po obu stronach), na kamieniu i w wodzie, do 5° od kierunku lustrzanego w punktach testu; po drugiej stronie ulicy ciemno. Do tego 54 piksele tej samej ulicy z pudełek, policzone przyjętym kodem na `high` i `medium`, z tolerancją 1%.
- **Bez `mokro`** nie ma żadnego define’a, przebiegu ani szyby, na trzech jakościach.
- **Podłączenia:** każdy przebieg zna wszystkie nazwy ze swojego GLSL i dostaje do nich wartości, w tym głębię kreski i siatkę neonów. Osobne testy pilnują witryn przy elewacjach 2077, większego trawnika obok skrawka i szyb za plecami na telefonie.
- **Mutacje** (`docs/mutacje/adr0143-p1c.json`): 494 z 494 pada, w tym każda liczba wyglądu w dół i w górę. Podłączenia obejmują 48 wcześniejszych mutacji i 40 nowych, dopisanych po tym, jak 12 podłączeń i treść pomniejszonego obrazu okazały się bez testu. W ostatnim przebiegu ruszyły 62 (nowe i te z plików, których dotyczyły uwagi); pozostałe mają wynik z wcześniejszych przebiegów.
- **`pnpm dowod`:** `boot-params` i `wet-light` padają z plikami z main, przechodzą ze zmianą. Testy nowych plików nie ładują się bez nich, więc tam czerwień pokazują mutacje.
- **`pnpm gates`:** 0 z 7 padło. Pełne testy pakietów i e2e puszcza CI.

## Znane i niesprawdzone
- **Telefonu i prawdziwej karty graficznej nie mierzono.** Gdy telefon nie wyrobi, najpierw ujmuje się mgłę na `low`.
- Dalej niż ok. 40 m od oka, na kamieniu i na wodzie, odbity promień trafia we własny bruk i odbicie słabnie.
- **Ruch:** przy marszu i obrocie bruk zmienia się między sąsiednimi klatkami mocniej niż bez mokro (marsz ×1,2–1,5, obrót ×1,2–2,3), bo ma więcej kontrastu. Nagłych skoków nie ma: poza zakresem otoczenia o ponad 0,1 jest najwyżej 0,022% pikseli (bez mokro 0,035%).
- Lampion nad ulicą odbija się mniej dokładnie niż witryna i szyld: w pomiarze kontroli do 8,3° wzdłuż ulicy (witryny, szyldy i okno do 2,9°).
- Witryna ucięta górą kadru: przy ścianie ok. 3 m od oka i kamerze pochylonej o 0,5 rad pojedyncze próbki (7 z 1101) odbijają się w złym miejscu. Ta linia nie ma testu.
- Przy pochyleniu kamery 14–22° odbicia kurtyn i lampionów gasną, a z lewej strony widać jasne strzępy. Wejście do NEON KOI nadal nie ma różu z szyldu, a Rynek ma mało odbić.
- Piksel na krawędzi, w połowie kamień, a w połowie drzwi albo zabytek, może odczytać się jako woda. Na zrzutach tego nie widać.
- G-2133 (teren wczytany po świetle) i G-2134 (światło na pomostach mostów) zostają otwarte. Ta porcja ich nie rusza.
- Światło na postaciach zostaje w porcji c z P1d-2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

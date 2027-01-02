# fix(engine): czysty obraz postaci: poświata miasta, okruchy cienia, linia na tle nieba (G-2396, G-2401, G-2398)

**Dla gracza**
- Szyld i lampa za postacią nie świecą już na jej skórze i włosach (jakość średnia i wysoka).
- Z gładkich powierzchni pod płaskim słońcem zniknęły okruchy cienia własnego.
- Końcówki włosów i brzegi ubrania mają pełną kreskę także na tle nieba.

**Jak**
- G-2396: alfa mapy poświaty niesie bliskość światła, a złożenie pomija na postaci światło dalsze niż 0,5-1 m za nią. Gasnące smugi i iskry są w mapie pełnym światłem, laser dokłada swoją alfę.
- G-2401: zapas cienia własnego rośnie, gdy słońce pada płasko.
- G-2398: niebo kończy postać tak jak miasto.

**Dowód** (S/pm/postacie-swiatlo, S/ps-r2)
- Mori z 1,3 m, `full,elewacje`: wzrost jasności skóry średnio 55 → 0 (`ark.png`).
- Smugi, odbity pocisk, iskra i laser: suma poświaty na postaci i obok jak przed zmianą, także z `keepMarks` (`sonda3.log`).
- Cień ręki, brody i włosów bez zmian u pięciu postaci i przechodniów.
- Rysowania bez zmian: 441 (`high`), 274 (`low`).
- Shadery kompilują się na każdej jakości i w `shading=dawne`. Mutacje: `docs/mutacje/postacie-swiatlo.json`.

**Zostaje**
- Na `low` poświata jak dziś: brak bufora geometrii.
- Broń i przechodnie z prostych brył nie mają znaku postaci, więc szyld nadal przez nich świeci. Laser za postacią też.
- Migawki e2e przeszły w CI bez odświeżania na 42aa9ff11; runda 2 (smugi, iskry, laser) czeka na CI po pushu.

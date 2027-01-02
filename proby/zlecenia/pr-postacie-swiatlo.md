# fix(engine): czysty obraz postaci: poświata miasta, okruchy cienia, linia na tle nieba (G-2396, G-2401, G-2398)

**Dla gracza**
- Szyld i lampa za postacią nie świecą już na jej skórze i włosach (jakość średnia i wysoka).
- Z gładkich powierzchni pod płaskim słońcem zniknęły okruchy cienia własnego.
- Końcówki włosów i brzegi ubrania mają pełną kreskę także na tle nieba.

**Jak**
- G-2396: alfa mapy poświaty niesie bliskość światła, a złożenie pomija na postaci światło dalsze niż 0,5-1 m za nią. Bez nowych rysowań.
- G-2401: zapas cienia własnego rośnie, gdy słońce pada płasko.
- G-2398: niebo kończy postać tak jak miasto.

**Dowód** (S/pm/postacie-swiatlo)
- Mori z 1,3 m, `full,elewacje`: wzrost jasności na skórze średnio 55 → 0 (2 z 4197 px powyżej 5, na brzegu). Arkusz: `ark.png`.
- Cień ręki, brody i włosów bez zmian u Moriego, Kaito, Hany, Kurosawy, Seki i przechodniów. Kierunek słońca jest w grze stały, więc 10:00 i 16:00 mają ten sam cień co 13:00.
- Rysowania bez zmian: 441 (`high`), 274 (`low`). Czas klatki ginie w szumie (`koszt.jsonl`); zapas cienia na `low` poniżej 0,1% czasu procesora (`koszt21.jsonl`).
- Każda jakość i `shading=dawne` bez błędów kompilacji.
- Mutacje: `docs/mutacje/postacie-swiatlo.json`, 27 z 27 zgodnych.

**Zostaje**
- Na `low` poświata jak dziś: brak bufora geometrii.
- Broń nie ma znaku postaci, więc szyld za nią nadal przez nią świeci.
- Migawki e2e do odczytu z CI; mogą się zmienić `rynek-twarz`, `rynek-marsz`, `rynek-brzeg-cienia`, `market-shopper-bag`.

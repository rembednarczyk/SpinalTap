# fix(engine): czysty obraz postaci: poświata miasta, okruchy cienia, linia na tle nieba (G-2396, G-2401, G-2398)

**Dla gracza**
- Szyld albo lampa za postacią nie świeci już na jej skórze i włosach (średnia i wysoka jakość).
- Z gładkiej skóry pod płaskim słońcem zniknęły okruchy cienia własnego.
- Końcówki włosów i brzegi ubrania mają pełną kreskę także na tle nieba.

**Jak**
- G-2396: mapa poświaty niesie w alfie bliskość światła, a złożenie pomija na postaci światło dalsze niż 0,5-1 m za nią (`npr/figure-glow.ts`). Bez nowych rysowań. Przebieg z czarnymi postaciami odrzucony bez pomiaru: rysuje każdą siatkę postaci drugi raz i wycina poświatę obok niej.
- G-2401: zapas cienia własnego rośnie z nachyleniem powierzchni do słońca (`npr/toon-moon-shadow.ts`).
- G-2398: niebo kończy postać tak jak miasto (`npr/figure-line.ts`).

**Dowód**
- Mori z 1,3 m, neon za głową: POMIAR
- KADRY
- KOSZT
- MUTACJE

**Nie sprawdzono / zostaje**
- Na `low` poświata zostaje jak dziś: nie ma tam bufora geometrii.
- Broń nie ma znaku postaci, więc szyld za nią nadal przez nią świeci.
- Migawki e2e nie odświeżone; zmienić się mogą `rynek-twarz`, `rynek-marsz`, `rynek-brzeg-cienia`, `market-shopper-bag`.

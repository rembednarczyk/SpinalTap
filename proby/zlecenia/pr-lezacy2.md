Naprawia: G-2236, G-2237, G-2238, G-2020

## Co widać w grze
- **G-2236:** wróg powalony, ogłuszony na ziemi i obudzony wstaje tam, gdzie leży, zamiast zjeżdżać metr w bok i wracać.
- **G-2237:** zabity przy wstawaniu albo powalony drugi raz rusza z pozy, w której był. Zabity 1,4-3 s po obudzeniu osuwa się jak ogłuszony, nie klipem śmierci od strony trafienia.
- **G-2238:** skóra nóg i bioder pod spodniami nie jest rysowana. Spódnice i szorty bez zmian.
- **G-2020:** szare plamy to światło krawędzi na płaskim boku uda. W kopnięciu ubranie od bioder w dół ma go 10 %, także na spódnicy Seki.

## Dowód
- `lying-jump.test.ts`: 8 postaci, 13 sytuacji, biodra < 10 cm na klatkę; po obudzeniu < 6 cm w bok.
- `leg-skin.test.ts`: skóra nad spodniami przy wstawaniu w najwyżej 3 punktach (przed: do 29), w kopnięciu w żadnym.
- Film `powalony`, 26 klatek, skóra na spodniach bez dłoni: 815 → 11 pikseli (`S/lezacy2/plamki4.txt`). Kopnięcie Kaito z 3 m obejrzane przed i po (`S/lezacy2/film-kop2`, `film-kop7`).
- Mutacje: 90 na GitHubie, 89 zgodnych (`S/lezacy2/mut3/mutate.txt`); ostatnią zamyka nowy test (`mut4`). `pnpm dowod` dla G-2237, G-2238 i G-2020: pada bez zmiany, przechodzi z nią.
- Bramki: `pnpm gates` po scaleniu main: 0 z 7 padło (`S/lezacy2/gates.log`); później doszły tylko test i dziennik.
- `boots-cast.test.ts`: `skin-through.test.ts` padał losowo, gdy plik przed nim w tym samym procesie zamknął sceny; pada bez poprawki pomocnika, przechodzi z nią.

## Znane braki
- `fixer` obudzony 0,5 s po ogłuszeniu idzie jeszcze 8,1 cm w bok na klatkę (cel 6); testu na to nie ma.
- Goro powalony drugi raz w 3,3 s: palce 9,6 cm w ziemi (przed: 3,8).
- Nie sprawdzono: telefon, noc, kopnięcie Kojiego i Seki, migawki NPR.

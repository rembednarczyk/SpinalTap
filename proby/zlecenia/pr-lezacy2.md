Naprawia: G-2236, G-2237, G-2238, G-2020

## Co widać w grze
- **G-2236:** wróg powalony, ogłuszony na ziemi i obudzony wstaje tam, gdzie leży, zamiast zjeżdżać metr w bok i wracać.
- **G-2237:** zabity przy wstawaniu albo powalony drugi raz rusza z pozy, w której był. Zabity 1,4-3 s po obudzeniu osuwa się jak ogłuszony.
- **G-2238:** skóra nóg i bioder pod spodniami nie jest rysowana. Spódnice i szorty bez zmian.
- **G-2020:** szare plamy to światło krawędzi na boku uda; w kopnięciu ubranie od bioder w dół ma go 10 %, także spódnica Seki.

## Dowód
- `lying-jump.test.ts`: 8 postaci, 13 sytuacji, biodra < 10 cm na klatkę; po obudzeniu < 6 cm w bok.
- `takedown-clips.test.ts`: powalony, złapany i puszczony wstaje do 5 cm od swojego miejsca.
- `leg-skin.test.ts`: skóra nad spodniami przy wstawaniu w najwyżej 3 punktach (przed: do 29), w kopnięciu w żadnym.
- Film `powalony`, 26 klatek: 815 → 11 pikseli skóry na spodniach (`S/lezacy2/plamki4.txt`).
- Mutacje: 89 z 90 (`S/lezacy2/mut3`), ostatnią zamyka test (`mut4`); lista po rundzie 2: 31 z 31 (`mut5`).
- `pnpm gates`: 0 z 7 padło (`gates.log`); potem doszły tylko testy, ich pomocnik, lista mutacji i dziennik.

## Znane braki
- `fixer` obudzony 0,5 s po ogłuszeniu idzie 8,1 cm w bok na klatkę (cel 6), bez testu.
- Dłoń w ziemi przez ok. 0,3 s przy drugim powaleniu w 3,3 s: Goro 9,6 cm (przed: 3,8), Genzo 9,2, Tomo 7,5; kciuk Sabu zabitego 2 s po obudzeniu do 8,8. Osobne zlecenie.
- Nie sprawdzono: telefon, noc, kopnięcie Kojiego i Seki, migawki NPR.

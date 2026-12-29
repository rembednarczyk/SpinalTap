# P3a3-w: ściany mniej zadbanych dzielnic (ADR-0143 P3a-3, część B)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/dzielnice, gałąź feat/adr0143-p3a3-dzielnice z origin/main. Praca CIĘŻKA.
Słowa użytkownika 28.12: „w centrum mniej zniszczeń (…), obecne uszkodzenia w innych rejonach/mniej zadbanych dzielnicach” oraz „Ściany wariant 2 z wąską poprawką”. Centrum jest gotowe (#2169, `CENTER_STATE` 0,5) i **nie zmieniasz w nim ani piksela**.

## Co jest w main
`npr/wall-wear.ts` (473 z 500 linii: nowy kod do nowego pliku), `wall-wear-pattern.ts`, `wall-brick.ts`, `wall-coat.ts`, `worn-mark.ts`, stan domu `renderer/mapcity/facade2077/state.ts` (`wallState`: 0 zadbany, 1 jak wizja, 2 zaniedbany). Dziś mają to tylko 14 frontów na Krakowskim. Malunek włącza definicja `WORN` w `toon-material-factory.ts` pod `?look=elewacje`. Dzielnice: `packages/sim/src/content/world-map.ts` (shinsekai-7 Krakowskie, kanal Stare Miasto, targ Podzamcze, doki Nabrzeże Bystrzycy, czechowka, podwale, niecala, chopina).

## Co budujesz
Ubytki do cegły, spękania, zacieki i przecierki na zwykłych kamienicach i blokach poza 14 frontami. Sam malunek ściany, bez brył, okien i wstawek elektronicznych (bryły przyjdą w P3b). Najwyżej istniejące łaty blachy i skrzynki.
- **Stan z dzielnicy**, po decyzji o centrum: Krakowskie poza 14 frontami, Niecała, Chopina i Stare Miasto 0,5; Podwale i Podzamcze 1; Nabrzeże Bystrzycy i Dolina Czechówki 1,25-2. Do tego stałe losowanie domu ±0,25 z jego `look`. Liczone ze środka domu, złagodzone w pasie 60 m, żeby granica dzielnic nie cięła pierzei. Jedna tabela, bez wyjątków w shaderze.
- **Zabytki, świątynie, miejsca pamięci: 0**, bez wyjątków (`docs/topografia.md`, ADR-0143), z testem na pełnej liście.
- **Materiał ma znaczenie:** cegła spod tynku tylko na tynkowanych kamienicach; blok z płyty dostaje rdzę na łączeniach, odpryski betonu i zacieki; nowe wieże i szkło nic.
- Bez brudu jak sadza, chmurnych plam i plam farby: to użytkownikowi się nie podobało. Ubytki ostre, celowe, przy cokole, narożniku, rynnie i pod gzymsem.
- Znane uwagi do tych samych reguł, do uwzględnienia od razu: na `low` plamy pod gzymsem za ciemne (kontrast −25-30 %), za ciemna cegła nocą (+20-25 %).

## Koszt (najważniejsze ryzyko)
Malunek na wszystkich domach w kadrze zamiast czternastu. Zmierz czas klatki i pobrania tekstur na high, medium i low, nocą na Podzamczu, Nabrzeżu i Rynku, przed i po. Cel: do +10 % na high i medium i do +15 % na low w tych kadrach. Ponad cel: na `low` wersja z samą maską ubytków, a na każdej jakości wygaszenie z odległością. Fotografuj i oceniaj pod `?look=full,elewacje`; pod samym `?look=full` i bez parametru 0 różnych pikseli.

## Kadry
Po dwa z Podzamcza, Podwala, Nabrzeża Bystrzycy, Doliny Czechówki i Starego Miasta: noc w deszczu 22:00 i dzień 13:00, z chodnika (3-6 m) i z 25 m; jeden na granicy dzielnic; dwa zabytki dla dowodu; telefon (low, 1833×616); film przejścia 8 s z jednej ulicy na migotanie. Seria zdjęć na GitHubie (S/zdjecia-ci.md), lokalnie pojedyncze kadry (S/podglad-zywo.md). Arkusz: wzór (przyjęte ubytki S/pm/p3a3a/ark3.png) | dziś | po.

## Kolizje
`karp` zmienia `prop-views.ts`, `toon-material-factory.ts` i `renderer/koi-carp`; `lezacy2` `renderer/clips` i ubrania; `mori-atlas` `tools/blender`. Rejestru nie edytujesz.

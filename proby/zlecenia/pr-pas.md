Naprawia: G-2163, G-2168

Pasy jezdni i łączniki, którymi skręca radiowóz, mijają drzewa, słupki, latarnie, ściany i zaparkowane auta. Dotąd część osi szła bliżej niż 1,12 m od przeszkody, czyli pół szerokości radiowozu.

## Miejsca
Odległość osi pasa od przeszkody, pomiar całej mapy: pasy co 1 m, łączniki co 0,25 m.

| Miejsce | Przeszkoda | Przed | Po |
| --- | --- | --- | --- |
| Niecała | drzewo (63,5; 313,5) | 0,97 m | 1,35 m |
| Dolna Panny Marii | słupki OSM n12997741709 i n12997741710 | 0,66 m | 1,35 m |
| Szkolna | drzewo (859,5; 602,5) | 0,86 m | 1,35 m |
| Cicha | ściana budynku | 0,69 m | 1,20 m |
| Plac Zamkowy | zaparkowany hatchback (739; 233,2) | 1,07 m | auta nie ma |
| 11 łączników tras | lampy, słup trakcji, zaparkowany hatchback | 0,00-1,09 m | co najmniej 1,12 m |

## Reguła
- **Pas (G-2163).** Gdy oś ma do przeszkody mniej niż 1,20 m, odsuwa się ku osi ulicy i mija ją o 1,35 m. Przy końcu ulicy, gdzie auta zawracają, wystarcza 1,20 m. Drzewa, słupki, budynki i szerokości jezdni zostają bez zmian. Na Dolnej Panny Marii i Cichej jezdnia gry jest szersza niż w Lublinie, więc słupki i ściana stoją w asfalcie; to stan zastany, do poprawy w G-2184 (T-447). Osie czterech tras przesunęły się o 0,45-0,75 m (wpis T-446 w `docs/topografia.md`).
- **Zaparkowane auta.** Na placu nie staje auto, którego róg ma mniej niż 1,20 m do pasa. Ubyło jedno z 712. Przez to numery 1600 obiektów w czterech chunkach Podzamcza (podzamcze-1-0, 1-1, 2-0, 2-1) przesunęły się o 1; inne kafelki są bez zmian. Zapisy trzymają klucze i miejsca, nie numery, więc im to nie szkodzi.
- **Łączniki (G-2168).** Skręt bierze najkrótszy łuk, który omija przeszkody i zaparkowane auta. Łączników jest 403 zamiast 405: ubyły 81 na 77 i drugi z 77 na 79 na Podzamczu. Każda trasa dojeżdża do tylu tras co przedtem. Oś każdego łuku ma teraz co najmniej 1,12 m do przeszkody, ale wóz zjeżdża z niej na ciasnym skręcie o 0,9-1,0 m, więc w dwóch miejscach nadal ociera się o latarnię: 51 na 104 przy (522,3; 390,9), 1,1 i 2,1 kJ (przed zmianą 3,1 i 3,3), oraz 81 na 84 przy (583,0; 645,8), 2,2 i 0,9 kJ (tyle samo co przed). Oba idą do rejestru.

## Radiowóz na wezwaniu
| Miejsce i ziarna | Przed | Po |
| --- | --- | --- |
| Niecała, 731-738 | 8 z 8 uderza, 7,2-10,6 kJ | 0 z 8 |
| Szkolna S 165, 731-733 | 3 z 3, 27-29 kJ | 0 z 3 |
| Szkolna S 230, 731-733 | 2 z 3, 28-29 kJ | 0 z 3 |
| Plac Zamkowy, 731-733 | 0 z 3 | 0 z 3 |
| Niecała od drugiej strony (S 125), 731-733 | 0 z 3 | 1 z 3: dwa otarcia o inne auto |
| Cicha, 731-736 | 1 z 6: dwa lekkie otarcia o auto | 1 z 6: trzy lekkie otarcia o ścianę, 0,5-0,7 kJ |

Na Cichej radiowóz zawraca w ślepym końcu o rozstawie pasów 2,4 m zamiast 3,0 m, stąd otarcie w jednym ziarnie. Kontrola znalazła tam jeszcze jedno miejsce: przy wezwaniu w S 185-192 radiowóz uderza w bryły przy (-108,5; 147,5) i (-110,3; 146,3) z energią 1,5-8,8 kJ, przed zmianą 1,5-3,2 kJ.

**Zjazd do krawężnika nadal uderza w drzewo.** Gdy wezwanie wypada do ok. 10 m od drzewa, radiowóz uderza w ten sam pień co dotąd: na Szkolnej (S 138-147) z energią 1,7-33,1 kJ, na Niecałej (S 112-116) 2,3-5,9 kJ. W S 142 na Szkolnej mocniej niż przed zmianą: 23,3 i 33,1 kJ zamiast 19,3 i 26,8. To osobna przyczyna: `pullOver` w `police-kerb.ts` omija tylko zaparkowane auta (G-2185).

**Odstęp przeciwnych pasów (por. G-744).** Osie są miejscami bliżej siebie: Niecała 2,05 m (było 2,50), Szkolna 2,15 m (było 2,76), Cicha 2,28 m (było 2,98). Radiowóz ma 2,24 m szerokości, więc na Niecałej i Szkolnej dwa radiowozy jadące dokładnie po osi nie miną się w tych miejscach.

## Strażnik
`tools/glitch-scan/test/lane-clear.test.ts` pada, gdy oś pasa albo łącznika ma mniej niż 1,12 m do przeszkody. Zostawione celowo są w tabeli `LEFT` z liczbą i powodem: 27 przeszkód na sześciu trasach dostawczych deptaków (Krakowskie Przedmieście, Karmelicka, Jezuicka, Szambelańska, Archidiakońska, Grodzka) i dwie kabiny na P-1 Alchemii.

## Sprawdzone
- `pnpm gates`: 7 z 7 zielone na 0a8213709. Po nim doszły tylko dwa testy, mutacje i dokumenty; ich pliki, typy, lint i `code-health` puszczone osobno, zielone.
- Oba testy reguł padają bez poprawki (`pnpm dowod`), strażnik pada na main.
- Skan glitchy na f9686ba5a: 358 z 358, bez nowych wpisów w bazie; jeden wpis ubył (drzewo na Szkolnej).
- Złoty hash determinizmu stoi. Zmieniły się złote ślady ruchu (10 scen) i radiowozu (1 scena), bo przesunęły się cztery trasy i ubyło jedno auto; kod ruchu i kierowcy jest bez zmian.
- Próbne scalenie 0a8213709 z main po #2161 i #2163: złote ślady i testy tej zmiany zielone.
- Mutacje `docs/mutacje/pas-ruchu.json` z progami w obie strony: 40 z 40.

## Nie sprawdzono
- Dolnej Panny Marii w jeździe: na wezwanie w tym miejscu radiowóz nie przyjeżdża ani przed, ani po. Odległość osi jest zmierzona.
- Wyglądu w przeglądarce i testów e2e; puści je CI.

Przy okazji: test `arm-clip` z #2162 (ubranie ustępuje pod ręką) trwał na wolnej maszynie CI 13,9 s przy progu 10, więc każde z trzech temp ma teraz własny przypadek. Liczba dopuszczonych klatek z rąbkiem Hany się nie zwiększyła: 3 w chodzie, 0 w biegu i sprincie (wcześniej 3 razem).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

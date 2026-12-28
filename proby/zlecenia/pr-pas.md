Naprawia: G-2163, G-2168

Pasy jezdni i łączniki, którymi skręca radiowóz, mijają drzewa, słupki, latarnie, ściany i zaparkowane auta. Dotąd część osi szła bliżej niż 1,12 m od przeszkody, czyli pół szerokości radiowozu.

## Miejsca
Odległość osi pasa od przeszkody, pomiar całej mapy co 1 m.

| Miejsce | Przeszkoda | Przed | Po |
| --- | --- | --- | --- |
| Niecała | drzewo (63,5; 313,5) | 0,97 m | 1,35 m |
| Dolna Panny Marii | słupki OSM n12997741709 i n12997741710 | 0,66 m | 1,35 m |
| Szkolna | drzewo (859,5; 602,5) | 0,86 m | 1,35 m |
| Cicha | ściana budynku | 0,69 m | 1,20 m |
| Plac Zamkowy | zaparkowany hatchback (739; 233,2) | 1,07 m | auta nie ma |
| 9 łączników tras | lampy, słup trakcji, zaparkowany hatchback | 0,00-1,09 m | co najmniej 1,12 m |

## Reguła
- **Pas (G-2163).** Gdy oś ma do przeszkody mniej niż 1,20 m, odsuwa się ku osi ulicy i mija ją o 1,35 m. Przy końcu ulicy, gdzie auta zawracają, wystarcza 1,20 m. Drzewa, słupki, budynki i szerokości jezdni zostają bez zmian. Osie czterech tras przesunęły się o 0,45-0,75 m (wpis T-446 w `docs/topografia.md`).
- **Zaparkowane auta.** Na placu nie staje auto, którego róg ma mniej niż 1,20 m do pasa. Ubyło jedno z 712.
- **Łączniki (G-2168).** Skręt bierze najkrótszy łuk, który omija przeszkody i zaparkowane auta. Łączników jest 403 zamiast 405: ubyły 81 na 77 i drugi z 77 na 79 na Podzamczu. Każda trasa dojeżdża do tylu tras co przedtem.

## Radiowóz na wezwaniu
| Miejsce i ziarna | Przed | Po |
| --- | --- | --- |
| Niecała, 731-738 | 8 z 8 uderza, 7,2-10,6 kJ | 0 z 8 |
| Szkolna S 165, 731-733 | 3 z 3, 27-29 kJ | 0 z 3 |
| Szkolna S 230, 731-733 | 2 z 3, 28-29 kJ | 0 z 3 |
| Plac Zamkowy, 731-733 | 0 z 3 | 0 z 3 |
| Niecała od drugiej strony (S 125), 731-733 | 0 z 3 | 1 z 3: dwa otarcia o inne auto |
| Cicha, 731-736 | 1 z 6: dwa lekkie otarcia o auto | 1 z 6: trzy lekkie otarcia o ścianę, 0,5-0,7 kJ |

Na Cichej radiowóz zawraca w ślepym końcu o rozstawie pasów 2,4 m zamiast 3,0 m, stąd otarcie w jednym ziarnie.

## Strażnik
`tools/glitch-scan/test/lane-clear.test.ts` pada, gdy oś pasa albo łącznika ma mniej niż 1,12 m do przeszkody. Zostawione celowo są w tabeli `LEFT` z liczbą i powodem: 27 przeszkód na sześciu trasach dostawczych deptaków (Krakowskie Przedmieście, Karmelicka, Jezuicka, Szambelańska, Archidiakońska, Grodzka) i dwie kabiny na P-1 Alchemii.

## Sprawdzone
- `pnpm gates`: 7 z 7 zielone na 0a8213709. Po nim doszły tylko dwa testy i mutacje; ich pliki, typy, lint i `code-health` puszczone osobno, zielone.
- Oba testy reguł padają bez poprawki (`pnpm dowod`), strażnik pada na main.
- Skan glitchy na f9686ba5a: 358 z 358, bez nowych wpisów w bazie; jeden wpis ubył (drzewo na Szkolnej).
- Złoty hash determinizmu stoi. Zmieniły się złote ślady ruchu (10 scen) i radiowozu (1 scena), bo przesunęły się cztery trasy i ubyło jedno auto; kod ruchu i kierowcy jest bez zmian.
- Próbne scalenie 0a8213709 z main po #2161 i #2163: złote ślady i testy tej zmiany zielone.
- Mutacje `docs/mutacje/pas-ruchu.json` z progami w obie strony: 40 z 40.

## Nie sprawdzono
- Dolnej Panny Marii w jeździe: na wezwanie w tym miejscu radiowóz nie przyjeżdża ani przed, ani po. Odległość osi jest zmierzona.
- Wyglądu w przeglądarce i testów e2e; puści je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

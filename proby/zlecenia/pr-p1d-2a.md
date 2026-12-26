Nocą szyldy, witryny, latarnie, rurki, pręty i lampiony świecą na ściany kamienic. Całość jest za `?look=neony` i wchodzi do `?look=full`; działa z farbą (`?look=full,farba`) i bez niej. Bez parametru gra się nie zmienia. To porcja a z P1d-2 (ADR-0143): same ściany. Bruk, mgła i światło na postaciach idą w porcjach b i c, mokra ulica w P1c, malunek i zdobienia w P3a-3.

## Co widać
- **Własny kolor domu:** każda kamienica jest nocą w jednym ciemnym kolorze według swojego tynku: granat, fiolet, bordo, jagoda albo śliwka. Wcześniej gasła do szarości i czerni.
- **Światło szyldów i witryn** dochodzi po ścianie do trzeciego piętra i słabnie ku górze. Przy samym szyldzie ściana jest do 1,5 raza jaśniejsza i przechodzi w jego barwę.
- **Opaski okien i gzymsy** są 1,4–1,45 raza jaśniejsze od ściany. Okna pięter nad wejściami do wnętrz są całe; wcześniej wejście ucinało je w połowie.
- **Niebo** jest śliwkowe zamiast prawie czarnego, z wysokości dachów mocniej. Tę zmianę ma też sam `mrok`.
- Poświata latarni jest słabsza (przebarwiała mur na brązowo), a lampiony z daleka jaśniejsze (0,92 zamiast 0,75, tylko z `elewacje`).

## Jak to działa
- `npr/neon-field.ts`: siatka światła wokół oka, 256 × 40 × 256 m, komórka 1 m (na `low` 2 m). Domy zasłaniają światło. Okno idzie za graczem blokami 16 m, a nowy blok pojawia się tam, gdzie światło na ścianie już wygasło.
- `mapcity/neon-sources.ts`: źródła czytane z narysowanych szyldów, elewacji i latarni oraz z szyldów gry. Co zgaśnie albo zniknie, gaśnie też w siatce.
- `npr/neon-look.ts`: jeden odczyt siatki na piksel ściany i cztery stopnie światła z karty wizji.
- **Dlaczego na bieżąco, a nie kafle z budowy mapy:** kafle to 160 MB na km² (z rachunku) i osobne wersje dla zgaszonego hologramu i `elewacje`. Na bieżąco jest stałe 10,5 MB i najwyżej ok. 3 ms na klatkę.

## Kolor ścian wobec szkicu (mediana jasności / nasycenia, noc w deszczu)
Kadry są z przyjętego obrazu (`ab62f4cbe`), „przed” to farba bez tej zmiany.

| Miejsce | Szkic | Przed | Po | Po, z farbą |
| --- | --- | --- | --- | --- |
| klinika, piętra 1–3 | 0,220 / 0,33 | 0,098 / 0,30 | 0,258 / 0,32 | 0,235 / 0,37 |
| klinika, 3. piętro | 0,158 / 0,39 | 0,066 / 0,30 | 0,141 / 0,41 | 0,141 / 0,39 |
| sąsiad kliniki | 0,275 / 0,44 | 0,178 / 0,42 | 0,243 / 0,44 | 0,221 / 0,52 |
| deptak, lewa pierzeja | 0,080 / 0,52 | 0,068 / 0,35 | 0,107 / 0,50 | 0,107 / 0,51 |
| deptak, kościół | 0,142 / 0,50 | 0,059 / 0,37 | 0,093 / 0,44 | 0,095 / 0,46 |
| deptak, prawa pierzeja | 0,091 / 0,50 | 0,058 / 0,42 | 0,117 / 0,56 | 0,114 / 0,60 |
| niebo nad deptakiem | 0,043 | 0,028 | 0,062 | 0,062 |
| niebo nad dachami | 0,112 | 0,020 | 0,073 | 0,074 |

- **Prawa połowa deptaka była prawie czarna** (mediana 0,048 przy 0,101 w szkicu), bo mrok zostawia piętrom ok. 0,3 światła nieba, a na ścianę nie padało żadne inne. Teraz ma 0,084.
- `DUSK_LOOK.light.high` zostaje bez zmian.

## Koszt
Pary z maszyn GitHuba, 640 × 360, bez karty graficznej, `?look=full` przed (main) i po. Liczy się stosunek, nie wartość. Mediana z 15 klatek, dwa przebiegi na wersję.

| Jakość | Klatka przy klinice | Klatka na deptaku | Wywołania | Przebiegi |
| --- | --- | --- | --- | --- |
| `high` | 2835–2847 → 2917–2921 ms (+3%) | 2014 → 2068–2085 ms (+3%) | bez zmian (315 i 218) | bez zmian |
| `medium` | 3700–3748 → 3821–3822 ms (+3%) | 2599–2632 → 2656–2697 ms (+2%) | bez zmian (304 i 205) | bez zmian |
| `low` | 2087–2172 → 2245–2278 ms (+6%) | 2144–2266 → 2256–2299 ms (+3%) | bez zmian (185 i 151) | bez zmian |

- **Odczyty tekstur:** jeden więcej na piksel elewacji, na każdej jakości. Bez nowego przebiegu i drugiego rysowania miasta.
- **Pamięć:** 10,5 MB na komputerze i 1,3 MB na `low`, raz w pamięci i raz na karcie.
- **Procesor** (Node na tej maszynie, miasto przy klinice): całe okno liczy się 0,9–1,2 s na `high` i 0,25 s na `low`, rozłożone na 270–360 i ok. 75 klatek. Przejście 16 m to 27–73 ms (`low` 8–18 ms). Limit 3 ms na klatkę bywa przekroczony: zwykle do 5 ms, najdłuższa klatka 10 ms. Gdy nie ma co liczyć, 0,01–0,02 ms.
- **Telefon nie był mierzony.** Gdy nie wyrobi, najpierw ujmuje się całe `neony` z `full` na `low`: rzadsza siatka oszczędza pamięć i procesor, a nie piksele.

## Czego obraz nie spełnia
- Udział cieni (poniżej 0,12) z P1b miał zostać na 55–65%. Przy klinice spadł z 51 do 39% (szkic 44%), na deptaku z 74 do 66% (szkic 58%).
- Niebo nad deptakiem jest jaśniejsze niż w szkicu, nad dachami nadal ciemniejsze.

## Testy

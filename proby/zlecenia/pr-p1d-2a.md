Nocą szyldy, witryny, latarnie, rurki, pręty i lampiony świecą na ściany kamienic. Całość jest za `?look=neony` i wchodzi do `?look=full`; działa z farbą (`?look=full,farba`) i bez niej. Bez parametru gra się nie zmienia. To porcja a z P1d-2 (ADR-0143): same ściany. Bruk, mgła i światło na postaciach idą w porcjach b i c, mokra ulica w P1c, malunek i zdobienia w P3a-3.

## Co widać
- **Własny kolor domu:** każda kamienica jest nocą w jednym ciemnym kolorze według swojego tynku: granat, fiolet, bordo, jagoda albo śliwka. Wcześniej gasła do szarości i czerni.
- **Światło szyldów i witryn** dochodzi po ścianie do trzeciego piętra i słabnie ku górze. Przy samym szyldzie ściana jest do 1,5 raza jaśniejsza i przechodzi w jego barwę.
- **Opaski okien i gzymsy** są 1,4–1,45 raza jaśniejsze od ściany. Okna pięter nad wejściami do wnętrz są całe; wcześniej wejście ucinało je w połowie.
- **Zabytki** ze światłem z mroku (P1b) zachowują własną barwę i jasność; światło szyldu może do nich dojść, najwyżej o 0,25 jasności ekranu. Na Placu Łokietka mur Bramy Krakowskiej ma medianę 0,183 (z samym mrokiem 0,182), a dom obok 0,106 (z samym mrokiem 0,091).
- **Niebo** jest śliwkowe zamiast prawie czarnego, z wysokości dachów mocniej. Tę zmianę ma też sam `mrok`.
- Poświata latarni jest słabsza (przebarwiała mur na brązowo), a lampiony z daleka jaśniejsze (0,92 zamiast 0,75, tylko z `elewacje`).

## Jak to działa
- `npr/neon-field.ts`: siatka światła wokół oka, 256 × 40 × 256 m, komórka 1 m (na `low` 2 m). Domy zasłaniają światło. Okno idzie za graczem blokami 16 m, a nowy blok pojawia się tam, gdzie światło na ścianie już wygasło.
- `mapcity/neon-sources.ts`: źródła czytane z narysowanych szyldów, elewacji i latarni oraz z szyldów gry. Co zgaśnie albo zniknie, gaśnie też w siatce.
- `npr/neon-look.ts`: jeden odczyt siatki na piksel ściany i cztery stopnie światła z karty wizji.
- **Dlaczego na bieżąco, a nie kafle z budowy mapy:** kafle to 160 MB na km² (z rachunku) i osobne wersje dla zgaszonego hologramu i `elewacje`. Na bieżąco jest stałe 10,5 MB i zwykle ok. 3 ms na klatkę, dopóki jest co liczyć.

## Kolor ścian wobec szkicu (mediana jasności / nasycenia, noc w deszczu)
Kadry są z przyjętego obrazu (`ab62f4cbe`), „przed” to farba bez tej zmiany.

| Miejsce | Szkic | Przed | Po | Po, z farbą |
| --- | --- | --- | --- | --- |
| klinika, piętra 1–3 | 0,220 / 0,33 | 0,098 / 0,30 | 0,258 / 0,32 | 0,235 / 0,37 |
| klinika, 3. piętro | 0,158 / 0,39 | 0,066 / 0,30 | 0,141 / 0,41 | 0,141 / 0,39 |
| sąsiad kliniki | 0,275 / 0,44 | 0,178 / 0,42 | 0,243 / 0,44 | 0,221 / 0,52 |
| deptak, lewa pierzeja | 0,080 / 0,52 | 0,068 / 0,35 | 0,107 / 0,50 | 0,107 / 0,51 |
| deptak, kościół (po: zależnie od chwili zdjęcia do 0,115) | 0,142 / 0,50 | 0,059 / 0,37 | 0,093 / 0,44 | 0,095 / 0,46 |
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
- **Skutek dla gracza:** po starcie i po skoku o ponad 48 m ściany są bez światła neonów, aż policzy się całe okno, na `high` ok. 5–6 s przy 60 kl./s. Gdy ulica podniesie się albo opadnie o 8 m, skrajne 8 m wysokości siatki przez ten czas ma stare światło; w grze tego nie oglądano.
- Pomiary są sprzed poprawki zabytków. Ona dodaje kilka działań na piksel ściany, bez odczytu tekstury, i nie była mierzona osobno.
- **Telefon nie był mierzony.** Gdy nie wyrobi, najpierw ujmuje się całe `neony` z `full` na `low`: rzadsza siatka oszczędza pamięć i procesor, a nie piksele.

## Czego obraz nie spełnia
- Udział cieni (poniżej 0,12) z P1b miał zostać na 55–65%. Przy klinice spadł z 51 do 39% (szkic 44%), na deptaku z 74 do 66% (szkic 58%).
- Niebo nad deptakiem jest jaśniejsze niż w szkicu, nad dachami nadal ciemniejsze.

## Testy
- Progi z obu stron: `neon-look.test.ts` (kolor, stopnie światła, jasność, stiuk), `neon-field.test.ts` (siatka i zasłanianie), `neon-sources.test.ts` (siła i zasięg źródeł), `neon-wiring.test.ts` (podłączenie do miasta, szyldów gry, latarni i telefonu), do tego niebo w `dusk-look.test.ts`.
- Domknięcie po niezależnej kontroli (tylko testy, kod gry bez zmian): barwa światła na pikselu (szyld różowy, turkusowy i żółty dają na ścianie różne kolory, także na markizie i na zabytku), rurki w barwie dzielnicy środka komórki (komórka kanału), sam `?look=neony` bez mroku. Do tego: dom przez wiele bloków siatki, kolor domu i jasność zabytku tam, gdzie światła siatki nie ma (ponad 112 m i tuż po starcie), opaska okna z daleka, kolejność światła i farby, paski neonów na straganach, lampiony i pręty zlewane w jedno źródło, spód siatki po skoku.
- Mutacje na maszynach GitHuba: `docs/mutacje/adr0143-p1d2a.json`, 372 mutacje. Pierwsze 335 zgodnych przed poprawką zabytków (333 padają, dwie zmieniają znak „tu nie ma dachu” i mają przechodzić, bo nic od nich nie zależy). Po niej puszczone tylko 16 nowych i 3 dotknięte: 19 z 19 zgodnych. Przy domknięciu puszczone tylko 21 nowych: 21 z 21 zgodnych. Całej listy naraz na ostatnim commicie nie puszczano.
- **Bez testu** zostają:
  - wysokość oka w niebie nad dachami;
  - zmiana wysokości okna siatki w trakcie liczenia: blok już gotowy i blok zaczęty na starej wysokości, razem ze starym światłem w skrajnych 8 m, dopóki blok się nie przeliczy;
  - dwa domy nad tym samym metrem (liczy się wyższy);
  - źródło, któremu zmienia się tylko x albo tylko zasięg;
  - sam `?look=neony` na karcie graficznej: test liczy shader na procesorze, a zdjęcia i pomiary są z `full`;
  - kolejność światła i farby jest sprawdzona na jednym pastelowym tynku, barwa światła na trzech szyldach i trzech tynkach, nie na wszystkich.
  Światła masztów migają i z założenia nie świecą na ściany, więc ich kolejność w komórce nic nie zmienia.
- `pnpm dowod`: testy nieba, lampionów i `?look=` padają z plikami z main, przechodzą ze zmianą.
- `pnpm gates` zielone, hash symulacji bez zmian.
- **Bez parametru:** tekst shadera ścian i ziemi jest ten sam co w main w 512 z 512 zestawów opcji, a nieba bez mroku też. Zdjęcia nie są powtarzalne co do piksela, bo szyldy, kurtyny neonów, kałuże i drony się ruszają. W sześciu kadrach para main i ta gałąź różni się na 2–12% pikseli, para main i main na 2–11%. Na ścianach obejrzanych kadrów różnic powyżej 8 z 255 nie ma.
- **Zabytki:** test piksela ze znakiem zabytku, mrokiem i neonami; kadry Bramy Krakowskiej z trzech stron, także z farbą.
- **Po domknięciu** obraz `?look=full` jest ten sam co przyjęty: sześć kadrów, różnice powyżej 8 z 255 tylko na rzeczach w ruchu; po poprawce zabytków powtórzone na trzech (klinika, deptak, dachy). Zmieniają się tylko mury zabytków.

Pierwszy bieg CI padł na skanie glitchy: `neon-look.ts` wciągał przez `film-curve.ts` Babylona do skanu, który działa w zwykłym Node. `film-curve.ts` liczy teraz kolory sam (20 000 losowych par daje te same wartości), a `tools/code-health/test/scan-loads.test.ts` ładuje moduły skanu w każdej bramce.

Przy testach znalazł się jeden błąd, poprawiony tutaj: szyld albo lampa pod ulicą świeciły na ściany nad nią, gdy teren doczytał się po nich. Żaden z 30 szyldów i lamp gry na mapie Lublina nie leży dziś pod ulicą, więc obrazu to nie zmienia. Podziemi (W-3, Trasa Podziemna) nie sprawdzałem.

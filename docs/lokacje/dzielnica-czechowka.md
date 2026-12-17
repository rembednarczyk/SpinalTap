# Dolina Czechówki (`dzielnica-czechowka`): szkic karty

Status: **surowa, szkic karty** (pilot ADR-0114 E5, decyzja użytkownika 4.12: przy imporcie tylko szkic, pełna karta przed pierwszym zadaniem albo sceną w dzielnicy). Krawędzie z Krakowskim i Podzamczem niesprawdzone do scalenia całości.

Dzielnica `czechowka` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`): sześć chunków `czechowka-0-0`…`czechowka-1-2`, x 100..520, z 160..790, wiersze na krawędziach Podzamcza (z 370, 580). Od północnej krawędzi Krakowskiego (z 160, Świętoduska, Staszica i Niecała) przez Szewską i Probostwo w dół do doliny Czechówki z aleją Solidarności i dalej na zbocze Prusa i Biernackiego; na wschodzie zachodnia pierzeja Lubartowskiej i Podzamcze (x 520). Plac Ofiar Getta (z −4..165) leży w Krakowskim i Starym Mieście, a Cyrulicza (x 549..631) i większa część Kowalskiej (x 512..624) w Podzamczu (T-400). Samo wzgórze Czwartek z kościołem św. Mikołaja leży w północnym rzędzie Podzamcza (ok. x 880, z 560). Nazwy z wyciągu OSM `data/osm/czechowka.json`; położenie każdego do potwierdzenia w przeglądzie kuratora.

## Szkic
- **Frakcja**: mieszkańcy (`civilians`), bez terytoriów gangu. Hebi stoi po obu stronach (Lubartowska na Podzamczu, Krakowskie), więc pełna karta rozstrzygnie, czy dolina jest ich zapleczem, czy ziemią niczyją.
- **Klimat (jedno zdanie)**: kamienice Staszica i Probostwa schodzą skarpą do doliny Czechówki, gdzie aleja Solidarności szumi pod ciemnymi zboczami, a nad nimi świecą neony Lubartowskiej.
- **Miejsca wyróżnione**: kościół Niepokalanego Poczęcia NMP (Szarytki) przy Staszica, Probostwo, dolina Czechówki z aleją Solidarności i kładką, zachodnia pierzeja Lubartowskiej z kamienicą synagogi Chewra Nosim w66324533 (punkt synagogi w Podzamczu).
- **Wycięcia pod znane sceny**: brak; żadna scena ani zadanie nie stoi dziś w prostokącie (pasy przy Krakowskim i Lubartowskiej do sprawdzenia przy scaleniu krawędzi).

## W grze (surowo)
- Pas trudności i paleta jak u sąsiedniego Podzamcza (`district-bands.ts`, `district-palette.ts`, przyciemniona) do pełnej karty; reguły pionu `vertical.ts` łagodniejsze niż na Podzamczu, bez szyldów sklepów.
- Brak mieszkańców, grup gangu, zdarzeń ulicy (`MICRO_SPOTS` puste) i scen.
- Bez ortofotomapy (`data/orto`): archiwalny nalot 2024-06 nie odpowiada dla tych komórek (wyjątek usługi WMS), więc pokrycie gruntu idzie bez niej.
- Bez punktów miasta (`data/osm/points`: meble, hydranty, wejścia, gatunki drzew): pliki obejmują całe miasto, a ich odświeżenie pobrałoby od nowa wszystkie dzielnice.

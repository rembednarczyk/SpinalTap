# Cicha trasa w GPS (ADR-0106)

## Cel dla gracza
Gracz włącza cichą trasę i GPS omija patrole i kamery, które już zna. Mapa pokazuje obie drogi, więc widać, ile metrów kosztuje spokój. Przydaje się przy złej reputacji u Tessenu (poniżej −10), w pościgu i przed przestępstwem. Neutralnego gracza patrol i tak nie zaczepi.

## Co już jest w kodzie (`packages/`)
- Trasa to A* po siatce 2 m: chodnik 2, jezdnia 3 (`app/src/gps/walk-grid.ts:16-21`), w plasterku 4 ms na klatkę (`gps-tracker.ts:52-58`).
- Załoga radiowozu widzi do 40 m (`core/src/crime/patrol.ts:21`), pieszy strażnik 18 m. Rund jest 12, po dwie na dzielnicę, bez Starego Miasta (`sim/src/world/police-patrol.ts`).
- Pieszo krąży całą dobę `hebi-rynek`. Trzej inni Hebi chodzą od 21:00 do 5:00, w dzień stoją (`kanal-patrols.ts:152-157`).
- Kamer jest 7. Pięć działa tylko w strefie konkretnego zlecenia. Dwie przy W-3 (`sim/src/content/devices.ts:75-76`) nie mają strefy: zwykłego przejścia nie zgłoszą, liczą się przy przestępstwie i pościgu.
- Zegar gry biegnie 60 razy szybciej niż czas (`core/src/time/game-clock.ts:13`).

## Pomiar (23.12, sonda na siatce z kodu)
300 par punktów odległych o 150–1000 m, stałe ziarno, znane po 512 m każdej rundy w pobliżu trasy, wzrok 40 m, ściany zasłaniają.

| Dopłata | Droga i tak czysta | Lepsza cicha | Brak cichej | w tym przez limit |
|---|---|---|---|---|
| 6 | 69 | 194 | 37 | 8 |
| 18 | 69 | 183 | 48 | 34 |

Przy dopłacie 6 cicha ma 102 m mniej na widoku i nadkłada 38 m (mediany). Szukanie: mediana 34 ms, p95 99 ms, najdłużej 135 ms, czyli do 34 plasterków. Przy wszystkich rundach naraz i dopłacie 18: do 261 ms. Limit 600 000 komórek nie zadziałał ani razu (otwartych jest 312 382); gdyby zadziałał, zostaje zwykła i „Brak cichej drogi”. Tabela pokazuje górną granicę zysku, bo gracz rzadko zna tyle rund.

## Jak działa
**Wiedza.** Patrol jest znany tam, gdzie gracz go widział: do 40 m, 1,2 rad na bok od kierunku patrzenia, bez ściany po drodze. Ślad to punkt co 8 m, najwyżej 64 na patrol. Tworzy go tylko radiowóz na rundzie i pieszy na pętli. Radiowóz na wezwaniu i w pościgu, załoga pieszo i Hebi na posterunku śladu nie zostawiają. Kamera jest znana po skanerze, pingu albo gdy sama zgłosi gracza.

**Ważność.** 10 godzin zegara gry, czyli 600 s gry bez pauzy. Czekanie w oknie też postarza ślad. Ślad nocnej pętli znika o 5:00.

**Strefy.** Radiowóz: koło 40 m. Pieszy: 18 m. Oba przycięte zablokowanymi komórkami. Kamera: stożek 16 m, tylko dwie bez strefy zlecenia, więc filtr wysokości jest zbędny.

**Koszt i limit.** Komórka strefy ma dopłatę 6 w osobnej warstwie: za 1 m na widoku trasa nadłoży do 3 m. Strefa nie blokuje, więc cel w środku jest osiągalny. Cicha ma najwyżej 1,5 długości zwykłej i 250 m więcej.

**Wynik.**
1. Zwykła ma 0 m w strefach: prowadzi, z napisem „Nic znanego po drodze”.
2. Cicha mieści się w limicie i ma co najmniej 10 m mniej na widoku: prowadzi ona.
3. W innym razie zwykła i „Brak cichej drogi”.
4. Gracz niczego nie zna: zwykła i napis o tym.

**Kolejność na ekranie.** Po postawieniu znacznika najpierw staje zwykła z napisem „Szukam cichej”, potem wchodzi cicha. Przy ponownym liczeniu do wyniku zostaje stara linia.

**Bez skakania.** Raz wybrana cicha zostaje, dopóki ma do 1,7 długości, do 300 m więcej i co najmniej 5 m zysku. Nowy znacznik zeruje wybór. Nowy ślad na trasie zleca szukanie najwyżej raz na 10 s.

**Włączanie** (domyślnie wyłączone): przycisk obok „Metro” (44 px na dotyku), C przy otwartej zakładce mapy, na padzie Ustawienia. C obsługuje sam panel i nie przechodzi do gry. Do zastrzeżonych nie trafia, bo to domyślne kucanie, a zastrzeżonych nie da się przypisać.

**Obraz.** Mapa: cicha pełna, zwykła przygaszona, strefy lekko zabarwione. Minimapa: wybrana linia i napis.

## Teksty (PL / EN)
- „Cicha trasa” / “Quiet route”
- „Cicha: 420 m (+90 m), na widoku 20 m” / “Quiet: 420 m (+90 m), 20 m in sight”
- „Nic znanego po drodze” / “Nothing known on the way”
- „Brak cichej drogi” / “No quiet way”
- „Nie znasz tu patroli ani kamer” / “No known patrols or cameras”

## Zapis i złoty hash
Bez zmian. Przełącznik trafia do ustawień urządzenia, wiedza znika po wczytaniu.

## Podział na PR-y
Po 0106 E5a i E5b, przed E6b. PR 2 po 0107 E4e i nie obok karty urazy (ten sam panel mapy).
1. **Infra/app, M:** `gps/known-watch.ts` (wiedza patroli, warstwa), dopłata w `route.ts` i `metro-route.ts`, wybór trasy. Simulation dodaje eksport `clearSight`. Sonda wchodzi do `tools/`.
2. **UI i app, M:** przycisk, C, ustawienie w `MapSettings` (zapadka `SettingsVm`), strefy, i18n, `changelog.d`.
3. **Infra/app, S:** dwie kamery W-3.

**Zaniechanie:** jeśli sonda po PR 1, z rundami poznanymi w przebiegu gry zamiast założonych, da lepszą cichą w mniej niż 20% par z patrolem po drodze, PR 2 i 3 nie powstają.

## Przyjęcie
- Progi z obu stron: widok 39,9/40,1 m i ściana; koła 39/41 i 17/19 m; ślad 9:59/10:01 h; 4:59/5:01; punkt 64/65; limity 1,5 i 250; zysk 9/10 m; 9,9/10,1 s.
- Gracz przy progu 1,5 i 10 m, 20 przeliczeń: linia zmienia się najwyżej raz.
- Niewidziany patrol i radiowóz na wezwaniu dają trasę co do punktu zwykłą.
- C na mapie nie kuca, w grze nie przełącza trasy.
- 300 par: p95 plasterka do 4 ms, hash bez zmian. Zrzuty 1280×720 i 667×375.
- Mutacje: każdy próg, dopłata, ściana, warunek wiedzy.

## Ryzyka
- Płot zasłania w siatce, a wzrok przepuszcza: strefa za nim wyjdzie za mała.
- Pogoda i kucanie skracają wzrok, strefa zostaje pełna.

## Krytyka
Wdrożone: dwa promienie, opis kamer, sonda z progiem zaniechania, posterunki, czas śladu, wezwania, napis, kolejność tras, histereza, eksport, klawisz, kolejność wobec E5. Odrzucone: obawa o limit 600 000 (pomiar wyżej) i wyrzucenie kamer (są w decyzji 23.12; zostają w małym PR 3).

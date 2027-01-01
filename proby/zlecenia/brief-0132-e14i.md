# ADR-0132 E14i: kabury i paski na broń na dzisiejszych, ubranych modelach
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Plan: docs/plany/warstwy-ubran.md, sekcja „Kabury i paski” i wiersz E14i. Worktree `kabury`, gałąź feat/adr0132-e14i-kabury z main po wejściu nowej Seki (#2254).

## Polecenie użytkownika (31.12)
„Broń na ciele niech dostaje kabury i paski - może przy okazji wykorzystamy je na już ubranych modelach”. Obiecane: zdjęcia przed i po.

## Stan
`packages/engine/src/renderer/loadout.ts` (499 linii, limit 500: najpierw wydziel mały moduł) wiesza schowaną broń na niewidocznych punktach `holsterR` (pistolet, prawe biodro), `holsterL` (pałka, lewe biodro) i `sling` (broń długa i ostrze na plecach). Nic jej nie trzyma.

## Zakres
1. Części: pas biodrowy z kaburą pistoletu, pętla na pałkę, pasek przez pierś z pochwą na ostrze, pas nośny broni długiej. Opaska udowa i ciało bez ubrania: poza zakresem (drugi krok po E14c).
2. Kto: Seki, policja, strażnicy i gangi; każdy, kto ma daną broń. Kabura zostaje pusta, gdy broń jest w ręce albo wypadła. Cywil bez broni nie dostaje nic.
3. To wygląd: nie przedmiot, nie zajmuje miejsca w ekwipunku, nie chroni, nie trafia do zapisu. `core` i `sim` bez zmian.
4. Kształt prosty i czytelny w cieniowaniu gry: pasy 3-4 cm, klamra, kabura jako zamknięta bryła dopasowana do obrysu modelu broni, który już jest w grze. Modeli broni nie zmieniasz i nowych nie tworzysz. Kolor z palety danej frakcji, bez nowych znaków.
5. Pas leży na ubraniu, także na kurtce, kamizelce i płaszczu; gdy odzież jest wierzchnia, pas idzie po jej zewnętrznej stronie albo jest pod nią ukryty, nigdy w połowie. U Seki pas skrosowany „Ostatniego kursu” zostaje i może trzymać pochwę ostrza.
6. Paski idą za szkieletem jak ubranie (wagi z siatki pod spodem). Liczba wywołań rysowania na postać bez zmian: dołącz je do istniejącej siatki albo materiału.

## Bez zgody użytkownika nie zmieniasz
Póz, klipów, ruchu rąk i kątów ramion. Jeżeli dobycie nie trafia w kaburę, przesuwasz kaburę i broń do dłoni, nie dłoń do kabury. Gdy to niemożliwe bez zmiany ruchu, opisz to w raporcie i zostaw.

## Przyjęcie
- Na zdjęciach żadna schowana broń nie wisi w powietrzu, z przodu, boku i tyłu.
- Przebicie najwyżej 2 mm (pas w ciele i ubraniu, broń w ciele) w staniu, chodzie, biegu, kucaniu i siadzie, w każdej postaci z bronią; miara jak w packages/engine/test/arm-clearance.ts albo obok niej.
- Dobycie i schowanie: w klatce przejścia środek chwytu najdalej 4 cm od osi kabury.
- Wywołania rysowania na postać bez zmian; trójkąty do 600 na postać na high, do 250 na low. Budżet siatek w tools/perf-budgets.json bez zmian.
- Każdy próg z testem po obu stronach; limity testów i budżety bez podnoszenia, test do 50% swojego limitu czasu.

## Zdjęcia
Przed i po na tym samym kadrze (podgląd na żywo: S/podglad-zywo.md): Seki z pistoletem, ostrzem, pałką i bronią długą, przód, 3/4, bok i tył; policjant, strażnik Tessen, członek gangu; Seki w biegu, kucaniu i w aucie. Arkusz S/pm/kabury/ark1.png, bez wzorów użytkownika (/root/wzor-seki nie wchodzi do arkusza, repo ani na GitHub). Zwykłe postawy i kamery.

## Kolizje
cien2 (npr/toon-*, cieniowanie), bruk (npr/wet-*), ladowanie (renderer/clips, ragdoll), obchodzenie (sim/ai). Nie dotykaj tych plików.

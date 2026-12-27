Naprawia: G-2139

Część G-2131 (poprawka gotowa, ale jeden kadr wychodzi ponad budżet, niżej „Do decyzji”) i G-2123 (podgląd naprawiony, w grze błędu nie ma).

## Do decyzji: budżet `rynek-modele`
Scena stoi dziś dokładnie na budżecie siatek. Z zapasem na pozy ma **184 siatki przy budżecie 181 i 381 wywołań przy budżecie 378**, więc `e2e/models.spec.ts` w CI będzie czerwony. Dochodzą trzy siatki (twarz, włosy, kurtka) jednego przechodnia 14 m od kamery, tuż za brzegiem ekranu. To +1,7 % siatek, +1,3 % wywołań i +0,8 % trójkątów, w granicy 3 % ze zlecenia, ale plik budżetów miał zostać bez zmian, więc go nie ruszałem. Mniejszy zapas nie pomaga: twarz dochodzi już przy 0,10 m, a zmierzone wychylenie to 0,13 m; kurtka przy 0,3 m, a zmierzone to 0,34 m. Nawet zapas tylko na stanie, chód i siedzenie daje 184. Wyjścia: podnieść budżet tej sceny do 184 i 381 albo zostawić G-2131 na później.

## Zmiana
- **G-2131.** Pudełko siatki postaci było z pozy pliku, więc przy brzegu ekranu znikała noga w sprincie albo kopnięciu. Teraz ma stały zapas z pomiaru największych póz, osobny dla ciała (0,45 × 0,40 × 1,15 m) i dla tego, co niesie sama głowa (0,25 × 0,20 × 0,35 m), dodany raz przy pomiarze pliku. Ten sam zapas mają kurtka z pliku, fartuch, kamizelka, płyta, szorty i włosy pod kaskiem. Postać z części, która stoi przed przyjściem pliku, ma większy. Zysk G-622 zostaje: pudełka mierzone raz na plik, kopie biorą je z niego. Zapas jest równy po obu stronach, więc kolejność siatek przezroczystych się nie zmienia.
- **G-2139.** Za ekranem ładowania auta czekają na pierwszą próbę plików rekwizytów i stają raz, a późny plik przebudowuje flotę tylko wtedy, gdy zmienia wygląd któregoś auta. Bufory są takie same jak z plikami od początku (porównane liczba po liczbie).
- **G-2123.** Babylon nazywa plik z bajtów losowo (`Math.random`), a strona podglądu i arena zaczynają losowość od nowa, więc kolejny plik dostawał tekstury poprzedniego z pamięci. Teraz każdy plik z bajtów ma własny adres. W grze błąd nie występuje: 40 rund podmian obsady, tłumu i kurtek (7710 sprawdzonych części) bez jednej obcej tekstury, a ta sama sonda z zatrzymaną losowością je znajduje.

## Pomiar
**Rysowanie** (Chromium bez GPU, 806×271, suma z ośmiu kierunków, ta sama klatka bez zapasu i z nim):

| Miejsce | Siatki | Trójkąty | Wywołania |
|---|---|---|---|
| Rynek o 17, tłum | 1042 → 1052 (+0,96 %) | +0,19 % | 2293 → 2309 (+0,70 %) |
| Krakowskie Przedmieście o 17 | 1233 → 1237 (+0,32 %) | +0,09 % | 2974 → 2981 (+0,24 %) |

Sceny `rynek-tlum` nie ma w repozytorium, stąd Rynek z tłumem i `rynek-modele`.

**Auta** (ok. 680 aut w Node, 655 w Chromium):

| | Przed | Po |
|---|---|---|
| Start, Node | 134–232 ms + 712–829 ms | 512–604 ms |
| Późny plik bez aut, Node | 707–808 ms | 2–3 ms |
| Start, Chromium bez GPU | 663 i 702 ms (dwie budowy) | 655 ms (jedna); drugi przebieg, na zajętej maszynie, 1322 ms |

Na starcie w przeglądarce zysk czasu jest w granicy szumu. Pewna jest jedna budowa zamiast dwóch i tani późny plik.

## Czego nie ma
- Podgląd postaci po poprawce G-2123 sprawdzony tylko testem, nie w przeglądarce. Telefon niezmierzony.
- Zapas jest z pomiaru co 12. do 25. wierzchołka w wybranych klatkach, z dodatkiem kilku centymetrów. Noszenia na ramieniu nie mierzono.
- Każde przybycie i odjazd zaparkowanego auta nadal układa bufory całej floty od nowa (130–300 ms w Node). To osobna sprawa.

## Testy
`model-bounds-poses` żądał dotąd tego samego zbioru siatek co z pudełek Babylona, czyli pilnował tego błędu. Teraz żąda, żeby rysowana była każda siatka z wierzchołkiem w kadrze: siedem plików postaci w jedenastu ruchach, ubrania, brzegi ekranu z ośmiu stron. `vehicle-fleet-templates`, `start-pace-wiring` i `model-textures` pilnują pozostałych dwóch. Mutacje `docs/mutacje/figury-i-auta.json`: 46 z 46. `pnpm gates` zielone, 848 testów z plików o postaciach, ubraniach, autach i tłumie przechodzi. Budżety `e2e/npr-perf.spec.ts`: 13 z 13 scen w dwóch przebiegach (w pierwszym karcie zabrakło pamięci maszyny, sceny od Alchemii powtórzone). `e2e/models.spec.ts` nie był puszczany, liczby `rynek-modele` są z własnego pomiaru tej samej sceny. Złote hashe, migawki i zapis bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

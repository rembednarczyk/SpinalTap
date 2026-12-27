Naprawia: G-2131, G-2139

Część G-2123 (podgląd naprawiony, w grze błędu nie ma).

## Zmiana
- **G-2131.** Pudełko siatki postaci było z pozy pliku, więc przy brzegu ekranu znikała noga w sprincie albo kopnięciu. Teraz ma zapas z pomiaru, w dwóch rozmiarach. Mały (ciało 0,05 × 0,1 × 0,85 m, głowa 0,05 × 0,08 × 0,165 m) ma, kto stoi, idzie, biegnie albo siedzi, pali czy pije. Duży (ciało 0,45 × 0,45 × 1,15 m) dostaje w klatce, w której zaczyna się cios, trafienie, przewrót, kucanie, osłona, drabina, auto, niesienie, omdlenie albo śmierć, a oddaje dwie sekundy po końcu ruchu. Rozstrzyga stan animacji znany w klatce (`figure-room.ts`), bez mierzenia siatek; pudełka zmieniają się tylko przy przełączeniu. Rodzaj siatki (ciało, głowa, włosy) wynika z wag kości. Ten sam mechanizm obejmuje kurtkę, fartuch, kamizelkę, szorty, włosy pod kaskiem i postać z części, która stoi przed przyjściem pliku. Zysk G-622 zostaje: pudełka mierzone raz na plik.
- **G-2139.** Za ekranem ładowania auta czekają na pierwszą próbę plików rekwizytów i stają raz, a późny plik przebudowuje flotę tylko wtedy, gdy zmienia wygląd któregoś auta. Bufory są takie same jak z plikami od początku (porównane liczba po liczbie).
- **G-2123.** Babylon nazywa plik z bajtów losowo (`Math.random`), a strona podglądu i arena zaczynają losowość od nowa, więc kolejny plik dostawał tekstury poprzedniego z pamięci. Teraz każdy plik z bajtów ma własny adres. W grze błąd nie występuje: 40 rund podmian obsady, tłumu i kurtek (7710 sprawdzonych części) bez jednej obcej tekstury, a ta sama sonda z zatrzymaną losowością je znajduje.

## Pomiar
**Scena budżetu `rynek-modele`** (`e2e/models.spec.ts`, przeszła): **176 siatek i 369 wywołań** przy budżecie 181 i 378. Bez zapasu 173 i 363, z dużym zapasem przez cały czas 184 i 381. Budżet bez zmian.

**Rysowanie** (Chromium bez GPU, 806×271, suma z ośmiu kierunków, ta sama klatka bez zapasu i z nim):

| Miejsce | Siatki | Trójkąty | Wywołania |
|---|---|---|---|
| Rynek o 17, tłum | 998 → 1030 (+3,2 %) | +0,24 % | 2217 → 2273 (+2,5 %) |
| Krakowskie Przedmieście o 17 | 1218 → 1236 (+1,5 %) | +0,13 % | 2951 → 2979 (+0,9 %) |

Na Rynku siatki są o 0,2 punktu ponad 3 % z pierwotnego zlecenia. Dochodzą siatki trzech postaci, które naprawdę mogą sięgnąć kadru; mniejszy zapas byłby poniżej zmierzonego wychylenia. Poprzednia wersja tego opisu podawała +0,96 % i +0,32 %: jej punkt odniesienia zawierał już część zapasu, więc był zawyżony. Sceny `rynek-tlum` nie ma w repozytorium, stąd Rynek z tłumem i `rynek-modele`.

**Auta** (ok. 680 aut w Node, 655 w Chromium):

| | Przed | Po |
|---|---|---|
| Start, Node | 134–232 ms + 712–829 ms | 512–604 ms |
| Późny plik bez aut, Node | 707–808 ms | 2–3 ms |
| Start, Chromium bez GPU, para 1 | 868 ms (215 + 653) | 1150 ms |
| para 2 | 663 ms | 1322 ms |
| para 3 | 702 ms | 655 ms |

W przeglądarce zysku czasu na starcie nie widać: w dwóch parach z trzech po zmianie było wolniej, a przyczyny tego rozrzutu nie ustaliłem. Pewna jest jedna budowa zamiast dwóch i tani późny plik.

## Czego nie ma
- Podgląd postaci po poprawce G-2123 sprawdzony tylko testem, nie w przeglądarce. Telefon niezmierzony.
- Zapas jest z pomiaru co 12. wierzchołka w wybranych klatkach, z dodatkiem od pół do kilku centymetrów. Ciała na ramieniu nie mierzono osobno: niesiony i niosący mają duży zapas.
- `e2e/npr-perf.spec.ts` nie był puszczany po zmianie zapasu. Ze stałym zapasem przeszło 13 z 13 scen, a teraz stojący i idący mają mniejszy. Sprawdzi to CI.
- Każde przybycie i odjazd zaparkowanego auta nadal układa bufory całej floty od nowa (130–300 ms w Node). To osobna sprawa.

## Testy
`model-bounds-poses` żądał dotąd tego samego zbioru siatek co z pudełek Babylona, czyli pilnował tego błędu. Teraz żąda, żeby żaden wierzchołek nie wyszedł poza pudełko: siedem plików postaci w staniu, chodzie, biegu i zajęciach z małym zapasem, w ciosach, upadkach i przy aucie z dużym, i znów z małym po powrocie. Sprawdza też, że kurtka, kamizelka, fartuch, kask i włosy pod nim nie mają nadmiaru. `figure-room` pilnuje, kiedy zapas się przełącza. `start-pace-wiring` żąda teraz, żeby auta stały, zanim zejdzie ekran ładowania. `vehicle-fleet-templates` i `model-textures` pilnują reszty.

Mutacje `docs/mutacje/figury-i-auta.json`: 123 z 123 padają, razem ze stałymi z `--auto-progi`. `pnpm gates` zielone. 720 testów z 83 plików o postaciach, ubraniach, autach i tłumie przechodzi. `e2e/models.spec.ts`: puszczona tylko scena budżetu, zielona, na commicie przed ostatnim (ostatni przenosi importy bez zmiany zachowania). Złote hashe, migawki, budżety i zapis bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Co
ADR-0134 etap 3 ponownie: kierunkowskazy aut ruchu z trasy (cofnięte w #1938).
- Treść b51c3d01 (#1926): pole kontraktu `Transform.signal` (core/ports), sygnał w sim z następnego łuku trasy (30 m albo 3 s przed skrzyżowaniem, gaśnie po łuku, ruszanie z postoju, zjazd przed radiowozem), lampy `indicator` mrugające 1,5 Hz w rendererze.
- Nowe: `nextBend` liczy łuk raz przy wjeździe na odcinek i trzyma go w `VehicleState.bend`; kroki ruchu tylko go czytają. Auto rodzi się z `signal: 0` i `bend: null`. Typy `LaneBend`/`NextBend` w komponencie auta (import z systemów dawał cykle w depcheck).
- traffic-wreck (ADR-0130): przypadek dwóch pasów rozbity na test na ziarno i test mediany, te same kroki (`behindWreck(seed, AL_SOLIDARNOSCI, 400, 6, 25, 9)`), ziarna [1,2,3] i asercje co na main, wzorem wąskiej ulicy w tym pliku.
- Scalony z #1936 (dym zaparkowanych): w vehicle-views.ts obie strony, kod dymu bez zmian. Sekcja „Wykonanie” w ADR-0134, changelog wraca.

## Dlaczego #1926 został cofnięty i co się zmieniło
Diagnoza przy revercie (koszt sygnału pod pokryciem) była błędna. Profil CPU traffic-wreck pod pokryciem: sygnał 0,3–0,4% czasu. Przypadek dwóch pasów na main bez etapu trwał na CI 9,6–17,0 s (mediana 11,6; ponad 15 s w 4 z 14 przebiegów), więc czerwień main po #1926 to zmienność runnerów na teście blisko limitu. Po rozbiciu ok. 1/3 na ziarno (najwyżej ok. 7 s, 35% limitu). Inne testy ruchu ponad 75% już na main: G-1816 (osobna poprawka).

## Dowód
- Testy etapu: traffic-signal, traffic-signal-drive (2,3 s na CI), turn-signal-lamps bez luzowania; 3 nowe testy pamięci łuku, miejsca lamp co do cm.
- Mutacje 14/14 zgodne (`--auto-progi` z plikiem; STEP i INDICATOR_SIZE jako równoważne: krok próbkowania i wielkość poświaty, nie progi).
- Bramki 7/7 (629 testów), złoty hash bez zmian, stan auta poza zapisem i `stateHash`.
- Weryfikator: PRZYJĘTE (sonda 206 159 kroków aut, ziarna 3 i 11, skok zegara: 0 rozbieżności sygnału z pamięcią łuku względem liczenia od zera; czasy z 79 artefaktów CI w 75%).

## Nie sprawdzono
e2e i zrzut lamp lokalnie (CI).

# ADR-0113: Ucieczka przechodniów po mapie bezpieczeństwa zamiast stosu sond

Status: Przyjęty (2.12, decyzja użytkownika: „Tak, zmień test”; wariant C domyślnie w grze, sekcja „Przełączenie (2.12)”). Wcześniej proponowany 1.12 (przegląd kierunku gry przyjęty przez użytkownika: „zgadzam się z kierunkiem”, `docs/plany/przeglad-planu-1-12.md`, punkt D). Dotyczy ADR-0041 (tłum), ADR-0070 (reakcje mieszkańców), G-980 (mapa bezpieczeństwa).

## Kontekst

Kierunek ucieczki cywila wybiera dziś `fleeTurn` w `packages/sim/src/systems/ai/civilian-ai-system.ts`. Ma pięć sond (`FLEE_TURNS`: prosto od zagrożenia, ±π/4, ±π/2, 2,5 m), a na nich kolejne reguły dopisywane glitch po glitchu:
- histereza drogi (G-317, `FLEE_HELD_TURN`, `FLEE_SWITCH_MARGIN`);
- trzymanie obejścia (G-326, `fleeStep`);
- sonda na szerokość ciała (G-338, `bodyWalk`);
- zawrót (G-343, `FLEE_REVERSAL`);
- próg Schmitta kursu (G-928, `heldCourse`);
- rozstrzyganie remisu skosów mapą bezpieczeństwa (G-980, `safestTurn`);
- skos trzymany progiem i droga obejścia (G-1069, `walkedWay`);
- przełączanie pod koniec biegu (G-1070).

Każda reguła naprawia swoją scenę, ale reguły wpływają na siebie. Testy `flee-wall.test.ts` stoją na progu (G-338: 4 skoki przy progu 4, G-1069: mediana 2 przy progu 2), a zdjęcie dwóch łańcuchów słupków na Narutowicza (G-1056) przewróciło scenę G-326.

Źródłem tej rodziny glitchy jest lokalny wybór z kilku promieni: sonda otwiera się i zamyka, gdy biegacz przesuwa się o kilka centymetrów przy słupku albo narożniku. Histereza tylko odsuwa ten problem do kolejnej sceny.

## Wzorzec

- **Mapa bezpieczeństwa (Dijkstra maps, „safety map”), B. Walker, Brogue.** Odległość po ścieżce od zagrożenia razy ujemny współczynnik, rozluźniona po polach przechodnich. Biegacz schodzi po niej do sąsiedniego pola o najniższej wartości. Kieszeń między ścianami jest mniej bezpieczna, niż mówi sama odległość, bo wyjście z niej prowadzi z powrotem obok zagrożenia. Mamy ją już w `flee-map.ts` (`safetyOf`, G-980), ale używamy jej tylko do remisu skosów.
- **Podążanie ścieżką z punktem docelowym na kilka metrów (Reynolds, „path following”).** Biegacz celuje w punkt kilka pól w dół mapy, a nie w kierunek z jednego kroku. Chwilowe otwarcie przerwy między słupkami nie zmienia celu.
- **Omijanie z bliska sterowaniem lokalnym.** Robi to istniejące `steerPoint` i `fleeDetourStep`.

Różnica od Brogue: Brogue działa na siatce kratek, a my na polach `nav-raster` z ciałem 0,76 m i ruchem ciągłym. Dlatego cel jest punktem kilka pól w dół mapy, a krok robi sterowanie lokalne. W Brogue biegacz przechodzi z pola na pole.

## Decyzja (do pomiaru w etapie 1)

1. **Kierunek ucieczki** to punkt `FLEE_LOOKAHEAD` (6 m) w dół mapy bezpieczeństwa pola zagrożenia. Wyznacza go zejście po polach z miejscem na ciało: sąsiad o najniższej wartości, a przy remisie pole bliżej obecnego kursu.
2. **Ponowne planowanie** następuje tylko wtedy, gdy zmienia się pole zagrożenia (mapa jest już trzymana per pole, `safetyOf`), gdy cel jest osiągnięty albo gdy droga do celu jest zamknięta dla ciała. Nie planujemy w każdym kroku.
3. **Krok** robi `steerPoint` z `fleeDetourStep` do celu, bez sond `FLEE_TURNS`.
4. **Martwa strefa (G-317, `FLEE_DEAD_ZONE`), promień ucieczki i stany tłumu** zostają bez zmian.
5. **Poza mapą** (inne piętro, poza oknem `NEAR_WINDOW`) zostaje obecny `fleeTurn` jako zapas.

## Etapy

1. Nowy wybór za flagą w `SimContext`, bez zmiany domyślnego zachowania. Sceny z resztkami po łatkach (G-1070, #1265): wnęka (241,9; −97,3) w scenie 17:1002008 przy pościgu 3 m/s i przy zatrzymaniu 3 m (9–10 kroków ku graczowi), zaułek ziarna 11 przy graczu 1 m (65 skoków), fasada przy graczu 1,5 m SW i zatrzymaniu 2,5 m (2 kroki ku graczowi). Pomiar na wszystkich scenach `flee-*`, `crowd`, `w3-corridor-steering` i scenie Narutowicza z #1262:
   - skoki;
   - kroki ku graczowi;
   - odległość końcowa;
   - koszt na krok w budżecie korytarza W-3.
2. Gdy etap 1 ma na wszystkich scenach skoki nie gorsze i koszt w budżecie: przełączenie domyślne i usunięcie reguł, które przestały być potrzebne. Usuwamy tylko te, których test przechodzi bez nich. Złoty hash podłogi zmienia się jawnie.
3. Testy ucieczki z mediany co najmniej 3 wariantów (decyzja 30.11), z zapasem do progu.

## Skutki

- Rodzina glitchy przełączania kierunku (G-317…G-1070) dostaje wspólną przyczynę i jedną poprawkę zamiast kolejnej reguły.
- Koszt: zejście po mapie przy każdym przeplanowaniu. Mapa już powstaje dla remisu skosów, więc nowy koszt to głównie częstsze jej użycie. Pomiar w etapie 1 rozstrzyga.
- Ryzyko: zachowanie w scenach dziś strojonych ręcznie się zmieni. Dlatego etap 1 idzie za flagą, a usuwanie reguł dopiero po pomiarze.

## Pomiar etapu 1 (1.12)

**Zbudowane.** Flaga `fleeDescent` (`SimulationOptions.fleeDescent`, pole `Simulation.fleeDescent`, w kontekście `SimContext.fleeDescent`), domyślnie wyłączona i niezapisywana. Moduł `packages/sim/src/systems/ai/flee-descent.ts`:
- zejście po mapie pola zagrożenia (`safetyOf`) z komórki biegacza (`startOf`) do sąsiada o największym spadku na metr, przez 6 m. Spadek liczony na metr, bo sam najniższy sąsiad prowadzi po przekątnych. Remis rozstrzyga komórka bliżej linii obecnego kursu;
- biegacz celuje w najdalszą komórkę ścieżki osiągalną prosto dla ciała (`walkable`), a resztę omija `fleeDetourStep`;
- przeplanowanie tylko przy zmianie pola zagrożenia, przy końcu ścieżki i po zepchnięciu ze ścieżki o ponad 1 m;
- ujście mapy oznacza osaczenie: biegacz stoi. Poza mapą zostaje `fleeTurn`.

Stare reguły zostały bez zmian. Przy wyłączonej fladze złoty hash i wszystkie testy sim są bez zmian. Licznik `safetyWork` (obok `steeringWork`) liczy pracę map bezpieczeństwa.

**Jak mierzone.** Pomiar to raport, nie bramka, i nie wchodzi do `pnpm test`. Polecenia:
- `pnpm exec vitest run --config packages/sim/test/audit/flee-descent.config.ts` (tabela do pliku `FLEE_AUDIT_OUT`);
- `pnpm exec vitest run --config packages/sim/test/audit/flee-descent-on.config.ts` (istniejące testy ucieczki z flagą włączoną, progi bez zmian).

59 scen:
- wszystkie przypadki `flee-wall` (G-317, G-326, G-328, G-338, G-343, Narutowicza G-1069);
- `flee-facade`, `flee-far-way`, martwa strefa (`flee-dead-zone`, także tłum);
- strzał na deptaku (`crowd`), korytarz W-3;
- sceny z listy ADR: wnęka 17:1002008 (pościg 3 m/s z zatrzymaniem 1,5/2/2,5 m oraz zatrzymanie 3 m przy 3,5–5 m/s), fasada przy graczu 1,5 m SW z zatrzymaniem 2,5 m, zaułek ziarna 11 przy graczu 1 m.

`barrier-chase-crowd` nie ma uciekających (sami gangerzy), więc flaga go nie dotyczy. Jego asercje przechodzą w obu przebiegach. W komórce tabeli: skoki kursu > 0,4 rad / kroki ku zagrożeniu / odległość końcowa (m) / jednostki pracy na krok (`steeringWork` + `safetyWork`, te same jednostki co budżet korytarza W-3: 1150). „stoi” oznacza, że biegacz nie ruszył (osaczony).

Dwa warianty z flagą:
- **A, sama mapa**: zejście jak w Brogue, czyli B bez reguły półpłaszczyzny (`BEHIND`) i bez rzutu zagrożenia na piętro biegacza (`onFloor`). Punkt strzału to wylot lufy (ok. 1,4 m nad stopami), więc tłum spłoszony strzałem był tu poza mapą i biegł na sondach.
- **B, mapa i półpłaszczyzna** (kod w repozytorium za flagą): ścieżka nie wychodzi za prostą przez jej start prostopadłą do drogi od zagrożenia (luz pół komórki). Biegacz celuje tylko przed tę prostą, czyli reguła G-328 sond przeniesiona na mapę. Zagrożenie do 2 m nad stopami liczy się jako to samo piętro.

Odrzucony po jednym przebiegu: zakaz kroku bliżej zagrożenia niż poprzednia komórka. Ścieżka okrążała wtedy gracza w stałej odległości, a przy płocie pod skosem biegacz stał (razem 24 skoki i 331 kroków ku zagrożeniu).

**Wynik.**
- **Skoki.** Wyłączona flaga: 714, A: 22, B: 65. A jest lepsze w 33 scenach i gorsze w 5 (o 1–3), B lepsze w 28 i gorsze w 10 (o 1–4). Kryterium etapu 2 „skoki nie gorsze na wszystkich scenach” nie jest spełnione, choć sceny ze skokami po łatkach znikają: zaułek ziarna 11 przy 1 m (65 → 0/2), G-343 (25 i 58 → 0–2), hala W-3 (204 i 246 → 0–2).
- **Kroki ku zagrożeniu.** Wyłączona flaga: 828, A: 1499, B: 223. To główna różnica wariantów:
  - A, zgodnie z Brogue, wyprowadza osaczonego obok zagrożenia. Relaksacja mapy (−1,2 na jednostkę odległości, +1,0 na jednostkę drogi) robi z kieszeni miejsce mniej bezpieczne niż drogę za graczem. W G-338 i we wnęce daje to 81–84 kroki przez gracza (na sondach 0–10), w zaułku 24–33.
  - B tego nie robi, ale tam, gdzie mapa opada tylko za zagrożeniem, biegacz stoi, choć droga wzdłuż ściany jest otwarta. Dotyczy to narożnika hali W-3, kieszeni przy płocie (2346; 445) i martwej strefy ziarna 17: biegacz stoi 2 m od gracza.
- **Odległość końcowa.** Na scenach bez pościgu jest równa albo bliska. Wyjątki:
  - w zaułku ziarna 11 obie wersje kończą bliżej gracza (A 3,8 m, B 4,0 m wobec 5,8 m), a próg testu to 5,6 m;
  - w B zostają przypadki „stoi” opisane wyżej.
- **Koszt.** Mediana jednostek na krok wynosi 958 przy wyłączonej fladze, 349 w A i 342 w B, bo nie ma pól obejścia do punktu, który przesuwa się z biegaczem. Średni czas kroku: 2,23 ms przy wyłączonej fladze, 1,98 ms w A, 1,87 ms w B. Wyjątek to zagrożenie w ruchu: nowe pole okna bliskiego i nowa mapa przy każdej zmianie pola gracza. Pościg w zaułku kosztuje 2900–4662 jednostek na krok (na sondach 658–958), ponad budżet korytarza W-3. W korytarzu W-3 w B biegacze kosztują 15 jednostek na krok (przy wyłączonej fladze 953), ale strzały z nowych miejsc robią 4 pola okna bliskiego, a test pozwala na 2.

**Asercje istniejących testów z flagą** (10 plików, 75 testów):
- **A:** 71 przechodzi. Nie przechodzą:
  - `flee-wall`: zaułek przy 2 m (najbliżej 3,75 m < 5,6);
  - `flee-wall`: zaułek przy 1 m (24 kroki ku > 4);
  - `flee-wall`: osaczony w zaułku (biegnie dalej, `late` 240 > 0);
  - `flee-wall`: G-338 (81 kroków ku graczowi > 0).
- **B:** 68 przechodzi. Nie przechodzą:
  - `flee-wall`: te same cztery (zaułek 4,0 m i 4,7 m < 5,4–5,6; osaczony biegnie; G-338 11 kroków ku);
  - `flee-far-way`: płot (2346; 445) k4 (stoi 4,4 s > 2);
  - `flee-far-way`: hala W-3 k6, k7 i k0 (stoi 4,1–5 s);
  - `w3-corridor-steering`: 4 pola okna bliskiego > 2.

Przechodzą m.in. G-317 wzdłuż ściany, G-326, Narutowicza (G-1069), G-343, `flee-facade`, martwa strefa, `crowd` i zapis z paniką.

**Rekomendacja co do etapu 2.** Jeszcze nie przełączać. Mapa usuwa rodzinę skoków, ale żaden wariant nie spełnia kryterium. Najpierw decyzja produktowa: czy osaczony przechodzień może wybiec obok gracza (Brogue, wariant A). Testy G-317, G-328 i G-338 mówią dziś, że nie. Propozycje do etapu 1b:
- **Wariant C.** Zejście po mapie w półpłaszczyźnie (jak B). Gdy nie ma żadnego kroku, to zamiast stać zejście po samej odległości (−dist, bez relaksacji) w tej samej półpłaszczyźnie, czyli droga wzdłuż ściany. Stać dopiero, gdy i tego brak. To powinno przywrócić płot, halę W-3 i martwą strefę ziarna 17 bez wybiegania obok gracza.
- **Mapa jak w Brogue CE.** Przekształcenie nasycające odległość (50·d/(50+d), razy −3) przed relaksacją, żeby dalekie rejony okna 80 m nie ciągnęły za zagrożenie. Dziś współczynnik −1,2 jest liniowy na całym oknie.
- **Koszt przy zagrożeniu w ruchu.** Trzymać mapę, póki zagrożenie jest 1–2 pola od jej źródła. Mapy dla strzałów brać z jednego pola na miejsce strzału, a nie na każdy strzał.
- **Progi testów zostają.** Testy ucieczki przechodzą na medianę co najmniej 3 wariantów (punkt 3 etapów).

Pełna tabela (wył. / A / B):

| scena | wył. | A: sama mapa | B: mapa + półpłaszczyzna |
|---|---|---|---|
| flee-wall G-317: 3:1002004 gracz 2 m | 0 / 0 / 7,0 / 0 | 0 / 22 / 7,0 / 357 | 4 / 1 / 7,0 / 357 |
| flee-wall G-317: 3:1002004 gracz 1 m | 0 / 0 / 7,0 / 0 | 0 / 11 / 7,0 / 357 | 2 / 1 / 7,0 / 357 |
| flee-wall G-317: 17:1002004 gracz -2 m | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 341 | 0 / 0 / 7,0 / 341 |
| flee-wall G-317: 3:1002003 gracz 2 m | 0 / 0 / 7,0 / 0 | 3 / 0 / 7,0 / 370 | 3 / 0 / 7,0 / 370 |
| flee-wall G-317: 3:1002009 start | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 333 | 0 / 0 / 7,0 / 333 |
| flee-wall G-317: zaułek 11:1002001 gracz 2 m | 10 / 9 / 5,8 / 1000 | 0 / 33 / 3,8 / 427 | 2 / 5 / 4,0 / 497 |
| flee-wall G-317 / ADR: zaułek 11:1002001 gracz 1 m | 65 / 0 / 5,6 / 1000 | 0 / 24 / 4,7 / 427 | 2 / 2 / 4,7 / 427 |
| flee-wall G-328: zaułek 11:1002001 osaczony 8 s | 10 / 9 / 5,8 / 625 | 0 / 33 / 3,8 / 267 | 2 / 5 / 4,0 / 311 |
| flee-wall G-317: zaułek 11 pościg 4/1,5 | 21 / 0 / 1,5 / 958 | 1 / 0 / 1,5 / 2900 | 1 / 0 / 1,5 / 2900 |
| flee-wall G-317: zaułek 11 pościg 6/1 | 6 / 0 / 1,0 / 658 | 2 / 0 / 1,0 / 4662 | 2 / 0 / 1,0 / 4662 |
| flee-wall G-326: 17:1002005 gracz 2 m | 2 / 0 / 7,0 / 505 | 0 / 0 / 7,0 / 349 | 0 / 1 / 7,0 / 349 |
| flee-wall G-326: 17:1002005 gracz 1 m | 1 / 0 / 7,0 / 494 | 0 / 0 / 7,0 / 349 | 0 / 1 / 7,0 / 349 |
| flee-wall G-326: 23:1002006 | 2 / 0 / 7,0 / 581 | 0 / 0 / 7,0 / 379 | 0 / 0 / 7,0 / 379 |
| flee-wall G-326: 29:1002006 | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 340 | 0 / 0 / 7,0 / 340 |
| flee-wall G-326: 43:1002008 droga obok gracza | 0 / 0 / 7,0 / 0 | 1 / 0 / 7,0 / 337 | 1 / 0 / 7,0 / 337 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1 m | 1 / 0 / 7,0 / 494 | 0 / 0 / 7,0 / 349 | 0 / 1 / 7,0 / 349 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1,25 m | 2 / 0 / 7,0 / 492 | 0 / 0 / 7,0 / 349 | 0 / 1 / 7,0 / 349 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1,5 m | 2 / 0 / 7,0 / 499 | 0 / 0 / 7,1 / 349 | 0 / 1 / 7,1 / 349 |
| flee-wall G-338: 17:1002008 pościg 3,5/1,5 | 2 / 0 / 1,5 / 3868 | 0 / 81 / 1,5 / 987 | 3 / 11 / 1,4 / 352 |
| flee-wall G-338: 17:1002008 pościg 4/2 | 2 / 0 / 2,0 / 3461 | 0 / 84 / 2,0 / 949 | 2 / 12 / 1,9 / 340 |
| flee-wall G-338: 17:1002008 pościg 4,5/2,5 | 4 / 0 / 2,5 / 3959 | 0 / 84 / 2,5 / 962 | 2 / 12 / 2,0 / 340 |
| flee-wall G-343: 43:1002008 gracz 3; 0 (8 s) | 0 / 0 / 7,0 / 0 | 1 / 0 / 7,0 / 211 | 1 / 0 / 7,0 / 211 |
| flee-wall G-343: 11:1002001 gracz 2; 0 (8 s) | 25 / 118 / 6,2 / 1302 | 0 / 12 / 5,3 / 267 | 1 / 0 / 5,3 / 267 |
| flee-wall G-343: 7:1002001 gracz 2; 0 (8 s) | 58 / 63 / 7,0 / 932 | 0 / 20 / 5,6 / 267 | 2 / 0 / 5,6 / 267 |
| flee-wall G-343: 3:1002002 gracz 0; -2 (8 s) | 0 / 0 / 7,0 / 0 | 1 / 0 / 7,0 / 213 | 1 / 0 / 7,0 / 213 |
| flee-wall G-343: 29:1002002 gracz 0; -2 (8 s) | 0 / 0 / 7,0 / 498 | 0 / 0 / 7,0 / 215 | 0 / 0 / 7,0 / 215 |
| flee-wall G-343: 3:1002001 gracz 1; 0 (8 s) | 0 / 0 / 7,1 / 34 | 0 / 0 / 7,0 / 231 | 0 / 0 / 7,0 / 231 |
| flee-facade G-980: fasada ziarno 3 | 1 / 0 / 7,0 / 1781 | 0 / 1 / 7,0 / 344 | 0 / 0 / 7,0 / 344 |
| flee-facade G-980: fasada ziarno 17 | 1 / 0 / 7,0 / 2043 | 0 / 1 / 7,0 / 344 | 0 / 0 / 7,0 / 344 |
| flee-facade G-980: fasada ziarno 29 | 1 / 0 / 7,0 / 1781 | 0 / 1 / 7,0 / 344 | 0 / 0 / 7,0 / 344 |
| ADR wnęka: 17:1002008 pościg 3/1,5 | 2 / 9 / 1,9 / 3484 | 0 / 81 / 2,8 / 962 | 3 / 11 / 1,4 / 352 |
| ADR wnęka: 17:1002008 pościg 3/2 | 2 / 9 / 2,3 / 3485 | 0 / 84 / 3,2 / 924 | 2 / 12 / 1,9 / 340 |
| ADR wnęka: 17:1002008 pościg 3/2,5 | 2 / 9 / 2,7 / 3256 | 0 / 84 / 3,6 / 924 | 2 / 12 / 2,0 / 340 |
| ADR wnęka: 17:1002008 pościg 3,5/3 | 3 / 10 / 3,0 / 3252 | 0 / 84 / 3,0 / 949 | 2 / 12 / 2,0 / 340 |
| ADR wnęka: 17:1002008 pościg 4/3 | 3 / 10 / 3,0 / 3252 | 0 / 84 / 3,0 / 949 | 2 / 12 / 2,0 / 340 |
| ADR wnęka: 17:1002008 pościg 4,5/3 | 3 / 10 / 3,0 / 3252 | 0 / 84 / 3,0 / 949 | 2 / 12 / 2,0 / 340 |
| ADR wnęka: 17:1002008 pościg 5/3 | 3 / 10 / 3,0 / 3252 | 0 / 84 / 3,0 / 949 | 2 / 12 / 2,0 / 340 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 3,5/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 18 / 2,5 / 1087 | 2 / 1 / 2,5 / 1099 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 4/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 18 / 2,5 / 1087 | 2 / 1 / 2,5 / 1099 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 4,5/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 18 / 2,5 / 1087 | 2 / 1 / 2,5 / 1099 |
| flee-far-way: fence (2322; 437) k0 | 0 / 11 / 16,9 / 2608 | 0 / 2 / 17,0 / 345 | 0 / 0 / 16,9 / 345 |
| flee-far-way: fence (2362; 449) k2 | 1 / 0 / 19,6 / 2425 | 1 / 0 / 18,3 / 342 | 1 / 0 / 18,3 / 342 |
| flee-far-way: fence (2346; 445) k4 | 1 / 0 / 18,4 / 2753 | 0 / 74 / 13,1 / 343 | 0 / 7 / 5,2 / 344 |
| flee-far-way: fence (2334; 437) k0 | 1 / 0 / 17,1 / 3813 | 1 / 0 / 17,2 / 345 | 1 / 0 / 17,2 / 345 |
| flee-far-way: fence with a tree (2362; 449) k2 | 1 / 0 / 19,6 / 2425 | 1 / 0 / 18,3 / 342 | 1 / 0 / 18,3 / 342 |
| flee-far-way: W-3 hall (2519; 396) k5 | 5 / 62 / 11,3 / 2769 | 5 / 62 / 11,3 / 3205 | 5 / 62 / 11,3 / 3205 |
| flee-far-way: W-3 hall (2519; 396) k6 | 204 / 159 / 4,3 / 2403 | 1 / 87 / 12,1 / 410 | 2 / 13 / 5,1 / 411 |
| flee-far-way: W-3 hall (2519; 396) k7 | 246 / 146 / 4,3 / 1188 | 0 / 81 / 12,8 / 483 | stoi: 0 / 0 / 5,0 / 484 |
| flee-far-way: W-3 hall (2519; 436) k0 | 8 / 183 / 1,3 / 2002 | 2 / 77 / 10,8 / 667 | 0 / 0 / 5,0 / 479 |
| flee-dead-zone: seed 3 | 0 / 0 / 7,0 / 21 | 0 / 0 / 7,0 / 60 | 0 / 0 / 7,0 / 60 |
| flee-dead-zone: seed 17 | 0 / 0 / 7,0 / 0 | 0 / 56 / 7,0 / 60 | stoi: 0 / 0 / 2,0 / 61 |
| flee-dead-zone: crowd route walker 1, hostile | 0 / 0 / 7,0 / 0 | 1 / 0 / 7,0 / 57 | 1 / 0 / 7,0 / 57 |
| flee-dead-zone: crowd route walker 2, hostile | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 57 | 0 / 0 / 7,0 / 57 |
| flee-dead-zone: crowd route walker 3, hostile | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,1 / 57 | 0 / 0 / 7,1 / 57 |
| flee-dead-zone: crowd route walker 1, wary | 0 / 0 / 3,5 / 0 | 0 / 0 / 3,5 / 57 | 0 / 0 / 3,5 / 57 |
| flee-dead-zone: crowd route walker 2, wary | 0 / 0 / 3,5 / 7 | 0 / 0 / 3,5 / 57 | 0 / 0 / 3,5 / 57 |
| flee-dead-zone: crowd route walker 3, wary | 0 / 0 / 3,5 / 7 | 0 / 0 / 3,5 / 57 | 0 / 0 / 3,5 / 57 |
| crowd: a shot on the deptak (seed 8) | 0 / 0 / 7,0 / 1264 | 0 / 0 / 7,0 / 1264 | 0 / 0 / 7,4 / 196 |
| w3-corridor-steering: technicians in the fight | 1 / 1 / 26,4 / 953 | 1 / 14 / 25,4 / 861 | 2 / 1 / 26,2 / 15 |
| **razem, 59 scen (skoki / ku)** | **714 / 828** | **22 / 1499** | **65 / 223** |

## Decyzja użytkownika po etapie 1 (1.12)

Pytanie: co robi przechodzień osaczony przez gracza, gdy jedyne wyjście ze ślepego zaułka albo wnęki prowadzi obok gracza. Odpowiedź: „Biegnie wzdłuż ściany”. Wariant C: gdy w półpłaszczyźnie z dala od zagrożenia nie ma kroku po mapie, biegacz schodzi wzdłuż ściany po samej odległości od zagrożenia, a kuli się dopiero na końcu drogi; nie wybiega obok gracza (odrzucony wariant A, jak w Brogue). Etap 2 buduje wariant C za tą samą flagą i powtarza pomiar; przełączenie domyślne dopiero, gdy na wszystkich scenach skoki i kroki ku zagrożeniu nie są gorsze niż dziś, a koszt mieści się w budżecie korytarza W-3.

## Pomiar etapu 2 (2.12)

**Zbudowane** (za tą samą flagą `fleeDescent`, nadal domyślnie wyłączoną; przy wyłączonej wynik wszystkich scen jest co do liczby taki jak w etapie 1):
- **Wariant C** (`flee-descent.ts`). Gdy zejście po mapie w półpłaszczyźnie (B) nie daje ścieżki, biegacz idzie po samej odległości od zagrożenia w tej samej półpłaszczyźnie, czyli wzdłuż ściany. Ścieżka raz poprowadzona po odległości (`along`) idzie tak dalej i nie wraca na mapę, bo mapa prowadziła z powrotem do kieszeni i biegacz biegał wzdłuż ściany tam i z powrotem. Biegacz stoi (kuli się) dopiero na końcu drogi. Nowa ścieżka krótsza niż 3 komórki (ok. 1 m) też jest końcem drogi: to przerzutnik Schmitta razem z progiem dojścia 0,3 m. Biegnący biegacz zaczyna nową ścieżkę najpierw w swoim kursie, a zawraca dopiero, gdy innej drogi nie ma.
- **Podążanie za ścieżką: pure pursuit** (Coulter 1992, path following Reynoldsa; nowy plik `flee-pursuit.ts`). Biegacz celuje w punkt 2 m wzdłuż ścieżki za swoim najbliższym punktem na niej. Punkt za prostą biegacza prostopadłą do drogi od zagrożenia jest podciągany do tej prostej, więc biegacz nie robi kroku ku zagrożeniu. Punkt jest przybliżany wzdłuż ścieżki, dopóki droga do niego jest wolna na całej długości. Najdalsza wolna komórka z etapu 1 przeskakiwała przy słupku i narożniku: we wnęce z G-338 dawała 11–12 kroków ku graczowi, przy rogu 0,41 rad.
- **Przedłużanie zamiast przeplanowania.** Na 5 komórek przed końcem ścieżka jest przedłużana od swojego końca, a pure pursuit ścina zakręt. Od biegacza ścieżka powstaje na nowo tylko wtedy, gdy zszedł ze ścieżki, gdy ścieżka zawraca za niego albo na końcu drogi. Zagrożenie w ruchu daje nową mapę w każdej komórce, ale ścieżka zostaje, dopóki leży na tym samym rastrze. Nowa mapa tylko ją przedłuża.
- **Stojący ludzie** (`standingNear`) są omijani jak ściany, bez osobnego pola (jak `withBodies`). W ślepym zaułku ziarna 11 ścieżka wzdłuż ściany prowadziła przez fixera stojącego w (317; −99,8) i biegacz napierał na niego przez 50 kroków.

**Koszt przy zagrożeniu w ruchu.** Zamiast ponownie używać mapy przy małej zmianie pola zagrożenia mapa stała się tania. Wzorce:
- **Dijkstra z odcięciem** (mapa ograniczona zasięgiem, `safetyWithin` w `flee-map.ts`): relaksacja Brogue tylko po komórkach do odległości biegacza plus 12 m po drodze, z zasięgiem zaokrąglanym w górę co 4 m. To ten sam cel co nasycenie odległości w Brogue CE: dalekie rejony okna nie ciągną mapy.
- **Pole rosnące leniwie** (`lazyField`, jak `FLEE_WINDOW`) tylko do tego zasięgu.
- **Własne okno mapy** `FLEE_MAP_WINDOW`: 48 m boku, przyciąganie co 8 m, czyli wszystko do 20 m od zagrożenia. Biegacz dalej jest poza mapą i biegnie na sondach.
- **Zachowanie planu przy zmianie pola** (opisane wyżej), jak korytarz ścieżki w Detour (M. Mononen): korytarz zostaje, a przy przesunięciu celu zmienia się tylko jego koniec.

W oknie bliskim, 80 m boku, każdy raster kosztował ok. 95 000 jednostek co 8 m ruchu gracza, a każde pole i mapa po 25 600 jednostek na komórkę. Pomiar kolejnych kroków:
- pełne okno: 2900–4662 jednostek na krok;
- mapa z odcięciem w oknie bliskim: 1000–1650;
- przyciąganie rastra co 16 m: 1000–1335;
- okno 48 m: 600–936.

**Pomiar.** Te same 59 scen co w etapie 1 (`flee-descent.audit.ts`). W komórce: skoki / kroki ku zagrożeniu / odległość końcowa (m) / jednostki pracy na krok. Wyniki zbiorczo:
- skoki: 714 przy wyłączonej fladze, 8 w C;
- kroki ku zagrożeniu: 828 przy wyłączonej fladze, 62 w C. Te 62 to scena W-3 hall k5, w której biegacz jest poza mapą (opis niżej);
- mediana jednostek na krok: 958 przy wyłączonej fladze, 125 w C;
- średni czas kroku: 1,97 ms przy wyłączonej fladze, 2,00 ms w C (raport; maszyna była obciążona).

Na każdej scenie skoki i kroki ku zagrożeniu w C są nie gorsze niż przy wyłączonej fladze.

| scena | wył. | C |
|---|---|---|
| flee-wall G-317: 3:1002004 gracz 2 m | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 209 |
| flee-wall G-317: 3:1002004 gracz 1 m | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 208 |
| flee-wall G-317: 17:1002004 gracz -2 m | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 118 |
| flee-wall G-317: 3:1002003 gracz 2 m | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 100 |
| flee-wall G-317: 3:1002009 start | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 120 |
| flee-wall G-317: zaułek 11:1002001 gracz 2 m | 10 / 9 / 5,8 / 1000 | 0 / 0 / 7,0 / 105 |
| flee-wall G-317 / ADR: zaułek 11:1002001 gracz 1 m | 65 / 0 / 5,6 / 1000 | 0 / 0 / 7,0 / 104 |
| flee-wall G-328: zaułek 11:1002001 osaczony 8 s | 10 / 9 / 5,8 / 625 | 0 / 0 / 7,0 / 66 |
| flee-wall G-317: zaułek 11 pościg 4/1,5 | 21 / 0 / 1,5 / 958 | 0 / 0 / 1,5 / 611 |
| flee-wall G-317: zaułek 11 pościg 6/1 | 6 / 0 / 1,0 / 658 | 0 / 0 / 1,0 / 766 |
| flee-wall G-326: 17:1002005 gracz 2 m | 2 / 0 / 7,0 / 505 | 0 / 0 / 7,0 / 124 |
| flee-wall G-326: 17:1002005 gracz 1 m | 1 / 0 / 7,0 / 494 | 0 / 0 / 7,0 / 123 |
| flee-wall G-326: 23:1002006 | 2 / 0 / 7,0 / 581 | 0 / 0 / 7,0 / 189 |
| flee-wall G-326: 29:1002006 | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 126 |
| flee-wall G-326: 43:1002008 droga obok gracza | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 181 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1 m | 1 / 0 / 7,0 / 494 | 0 / 0 / 7,0 / 123 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1,25 m | 2 / 0 / 7,0 / 492 | 0 / 0 / 7,0 / 123 |
| flee-wall G-1069 / ADR: Narutowicza 17:1002005 gracz 1,5 m | 2 / 0 / 7,0 / 499 | 0 / 0 / 7,0 / 124 |
| flee-wall G-338: 17:1002008 pościg 3,5/1,5 | 2 / 0 / 1,5 / 3868 | 1 / 0 / 1,5 / 625 |
| flee-wall G-338: 17:1002008 pościg 4/2 | 2 / 0 / 2,0 / 3461 | 0 / 0 / 2,0 / 612 |
| flee-wall G-338: 17:1002008 pościg 4,5/2,5 | 4 / 0 / 2,5 / 3959 | 0 / 0 / 2,5 / 613 |
| flee-wall G-343: 43:1002008 gracz 3; 0 (8 s) | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 113 |
| flee-wall G-343: 11:1002001 gracz 2; 0 (8 s) | 25 / 118 / 6,2 / 1302 | 0 / 0 / 5,4 / 73 |
| flee-wall G-343: 7:1002001 gracz 2; 0 (8 s) | 58 / 63 / 7,0 / 932 | 0 / 0 / 3,7 / 66 |
| flee-wall G-343: 3:1002002 gracz 0; -2 (8 s) | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 75 |
| flee-wall G-343: 29:1002002 gracz 0; -2 (8 s) | 0 / 0 / 7,0 / 498 | 0 / 0 / 7,0 / 72 |
| flee-wall G-343: 3:1002001 gracz 1; 0 (8 s) | 0 / 0 / 7,1 / 34 | 0 / 0 / 7,0 / 62 |
| flee-facade G-980: fasada ziarno 3 | 1 / 0 / 7,0 / 1781 | 0 / 0 / 7,0 / 118 |
| flee-facade G-980: fasada ziarno 17 | 1 / 0 / 7,0 / 2043 | 0 / 0 / 7,0 / 118 |
| flee-facade G-980: fasada ziarno 29 | 1 / 0 / 7,0 / 1781 | 0 / 0 / 7,0 / 118 |
| ADR wnęka: 17:1002008 pościg 3/1,5 | 2 / 9 / 1,9 / 3484 | 0 / 0 / 1,5 / 625 |
| ADR wnęka: 17:1002008 pościg 3/2 | 2 / 9 / 2,3 / 3485 | 0 / 0 / 2,0 / 623 |
| ADR wnęka: 17:1002008 pościg 3/2,5 | 2 / 9 / 2,7 / 3256 | 0 / 0 / 2,5 / 622 |
| ADR wnęka: 17:1002008 pościg 3,5/3 | 3 / 10 / 3,0 / 3252 | 0 / 0 / 3,0 / 618 |
| ADR wnęka: 17:1002008 pościg 4/3 | 3 / 10 / 3,0 / 3252 | 0 / 0 / 3,0 / 618 |
| ADR wnęka: 17:1002008 pościg 4,5/3 | 3 / 10 / 3,0 / 3252 | 0 / 0 / 3,0 / 618 |
| ADR wnęka: 17:1002008 pościg 5/3 | 3 / 10 / 3,0 / 3252 | 0 / 0 / 3,0 / 618 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 3,5/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 0 / 2,5 / 936 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 4/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 0 / 2,5 / 936 |
| ADR fasada SW: 17:1002008 gracz 1,5 m SW, pościg 4,5/2,5 | 4 / 0 / 2,5 / 2390 | 0 / 0 / 2,5 / 936 |
| flee-far-way: fence (2322; 437) k0 | 0 / 11 / 16,9 / 2608 | 0 / 0 / 18,6 / 167 |
| flee-far-way: fence (2362; 449) k2 | 1 / 0 / 19,6 / 2425 | 0 / 0 / 19,8 / 125 |
| flee-far-way: fence (2346; 445) k4 | 1 / 0 / 18,4 / 2753 | 0 / 0 / 18,1 / 148 |
| flee-far-way: fence (2334; 437) k0 | 1 / 0 / 17,1 / 3813 | 0 / 0 / 18,8 / 170 |
| flee-far-way: fence with a tree (2362; 449) k2 | 1 / 0 / 19,6 / 2425 | 0 / 0 / 19,8 / 125 |
| flee-far-way: W-3 hall (2519; 396) k5 | 5 / 62 / 11,3 / 2769 | 5 / 62 / 11,3 / 2924 |
| flee-far-way: W-3 hall (2519; 396) k6 | 204 / 159 / 4,3 / 2403 | 1 / 0 / 11,5 / 154 |
| flee-far-way: W-3 hall (2519; 396) k7 | 246 / 146 / 4,3 / 1188 | 1 / 0 / 10,4 / 143 |
| flee-far-way: W-3 hall (2519; 436) k0 | 8 / 183 / 1,3 / 2002 | 0 / 0 / 8,2 / 139 |
| flee-dead-zone: seed 3 | 0 / 0 / 7,0 / 21 | 0 / 0 / 7,0 / 18 |
| flee-dead-zone: seed 17 | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 20 |
| flee-dead-zone: crowd route walker 1, hostile | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 28 |
| flee-dead-zone: crowd route walker 2, hostile | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 17 |
| flee-dead-zone: crowd route walker 3, hostile | 0 / 0 / 7,0 / 0 | 0 / 0 / 7,0 / 17 |
| flee-dead-zone: crowd route walker 1, wary | 0 / 0 / 3,5 / 0 | 0 / 0 / 3,5 / 13 |
| flee-dead-zone: crowd route walker 2, wary | 0 / 0 / 3,5 / 7 | 0 / 0 / 3,5 / 17 |
| flee-dead-zone: crowd route walker 3, wary | 0 / 0 / 3,5 / 7 | 0 / 0 / 3,5 / 13 |
| crowd: a shot on the deptak (seed 8) | 0 / 0 / 7,0 / 1264 | 0 / 0 / 14,2 / 60 |
| w3-corridor-steering: technicians in the fight | 1 / 1 / 26,4 / 953 | 0 / 0 / 24,1 / 303 |
| **razem, 59 scen (skoki / ku)** | **714 / 828** | **8 / 62** |

Uwagi do odległości końcowej:
- W zaułku ziarna 11 biegacz wychodzi teraz wzdłuż ściany obok fixera na 7,0 m. Przy wyłączonej fladze było to 5,8 m, w B 4,0 m.
- W G-343 7:1002001 biegacz stoi na końcu drogi w zaułku 3,7 m od gracza (przy wyłączonej fladze 7,0 m z 63 krokami ku graczowi). W 11:1002001 stoi na 5,4 m.
- Strzał na deptaku: 14,2 m wobec 7,0.
- W-3 hall k6, k7 i k0: biegacz przebiega 4,5–6,5 m wzdłuż ściany i stoi na końcu korytarza albo w narożniku pokoju. Jedyne wyjście prowadzi tam obok zagrożenia.

**Koszt.** Na 58 scenach koszt mieści się w budżecie korytarza W-3 (1150): najwięcej 936 przy fasadzie SW, pościgi w zaułku 611–766. Wyjątek to W-3 hall (2519; 396) k5: 2924 jednostek, przy wyłączonej fladze 2769. Biegacz stoi tam w ścianie po stronie hali, do której zagrożenie nie dochodzi po drodze. Pole zagrożenia go nie obejmuje, więc biegnie na sondach `fleeTurn` (decyzja 5) z ich kosztem. Nadwyżka 155 jednostek to pole rośnięte do końca, żeby to stwierdzić. Korytarz W-3: 303 jednostek, 0 pól okna bliskiego (test pozwala na 2, w B były 4).

**Asercje istniejących testów z flagą** (`flee-descent-on.config.ts`, 10 plików, 75 testów): 74 przechodzi. Nie przechodzi `flee-far-way`: „by the west wall of W-3's hall they do not stand”, przypadki k6, k7 i k0. Biegacz stoi tam 3,1–3,6 s (próg 2 s) po przebiegnięciu wzdłuż ściany do końca korytarza albo pokoju, a wyjście prowadzi obok zagrożenia. To zachowanie z decyzji użytkownika (kuli się na końcu drogi), a test sprzed niej pilnuje G-928: biegacz stał od razu, bo nie miał drogi okna. Przechodzą zaułek (5,6 i 5,4 m), osaczony w zaułku (`late` 0), G-338 (0 kroków ku graczowi, ucieka ≥ 7 m), G-343, G-326, Narutowicza, fasada, martwa strefa, `crowd`, korytarz W-3 i zapis z paniką.

**Determinizm z flagą** (uwagi weryfikatora etapu 1).
- Pomiar wszystkich 59 scen z pamięcią miasta i bez niej (`SEKI_CITY_CACHE=off`) daje tę samą tabelę co do liczby.
- Z flagą test „saved and loaded at every 50th step” (G-883) rozjeżdżał się po 6 z 17 wczytań. Gra, z której zapisano, trzymała ścieżkę sprzed zapisu (`DescentMemo`), a wczytana szła nową. Teraz ścieżka przepada po każdym kroku bez ucieczki (`DescentMemo.tick`), więc ucieczka uspokojona do zapisu (`calmForSave`) zaczyna się w obu grach od zera. Z flagą przechodzą wszystkie testy `determinism.test.ts` poza złotym hashem (z flagą `acdbc903` zamiast `f9fc92ae`: reguła ucieczki zmienia przebieg podłogi) oraz `save-load-crowd-panic`, z pamięcią miasta i bez niej.
- Mapa, okno i pole to czyste funkcje położenia zagrożenia i biegacza. Historią jest tylko ścieżka. Biegacz ulicy wrogiej graczowi (nie strach tłumu, więc nie uspokajany do zapisu), zapisany w połowie ucieczki, po wczytaniu planuje od zera i może pobiec inaczej niż w grze, z której zapisano. Dotyczy to tylko postaci zapisywanych, bo tłum jest odtwarzany. Żaden test tego nie sprawdza.

**Kryterium przełączenia: niespełnione, nie przełączono.**
- Skoki i kroki ku zagrożeniu: spełnione na wszystkich 59 scenach.
- Koszt: spełniony poza sceną k5, która biegnie na sondach.
- Asercje: jeden test (3 przypadki) jest sprzeczny z decyzją o kuleniu się na końcu drogi.

Propozycja:
1. Użytkownik albo orkiestrator zatwierdza zmianę asercji k6, k7 i k0 w `flee-far-way` na zachowanie C: biegacz przebiega co najmniej 4 m wzdłuż ściany, nie robi kroku ku zagrożeniu i stoi na końcu drogi. Asercja k5 („far”) zostaje.
2. k5 zostaje wyjątkiem kosztu jako zapas na sondach, tak jak przy wyłączonej fladze. Inna możliwość to osobna reguła dla biegacza w części okna, do której zagrożenie nie dochodzi.
3. Po zatwierdzeniu: przełączenie domyślne w osobnym PR, usunięcie reguł sond tylko tam, gdzie ich testy przechodzą bez nich, i flaga jako wyłącznik awaryjny przenoszony przez `Simulation.fromSnapshot`.

## Przełączenie (2.12)

Decyzja użytkownika (2.12): „Tak, zmień test”. Wariant C jest domyślnym wyborem drogi ucieczki w grze.

**Flaga.** `FLEE_DESCENT = true` (`packages/sim/src/simulation.ts`). Flaga `fleeDescent` zostaje jako wyłącznik awaryjny: `false` przywraca sondy `fleeTurn` wszędzie. Nie jest zapisywana, a `Simulation.fromSnapshot` bierze ją z `FLEE_DESCENT` jak nowa gra albo z jawnego szóstego parametru. Wcześniej wczytana gra miała zawsze `false`. Poza mapą (inne piętro, dalej niż 20 m od zagrożenia) biegacz nadal biegnie na sondach (decyzja 5).

**Testy po nowemu.**
- `flee-far-way`, hala W-3. k5 bez zmian: co najmniej 10 m i postój najwyżej 2 s. k6, k7 i k0 według decyzji użytkownika:
  - biegacz przebiega co najmniej 4 m wzdłuż ściany (jest 6,5, 6,5 i 4,5 m);
  - nie robi żadnego kroku ku zagrożeniu;
  - ma mniej niż 5 skoków (jest 1, 1 i 0);
  - stoi tylko na końcu drogi: z miejsca każdego postoju dłuższego niż 0,5 s osiągalny zysk drogi od zagrożenia po jego stronie (półpłaszczyzna jak w `flee-descent.ts`) wynosi najwyżej 0,5 m. Jest 0,5, 0,5 i 0,25 m, a z punktu startu 7, 7 i 4,25 m.

  Na sondach test pada: 204 i 246 skoków, 159 i 146 kroków ku zagrożeniu.
- G-883 z biegaczem ulicy wrogiej graczowi (`flee-descent.test.ts`). Doker z placu W-3, zapisywany po kluczu, zapisany po 0,5 s ucieczki. Dwa wczytania tego samego zapisu biegną 3 s tak samo, krok po kroku i co do skrótu stanu. Ścieżkę planują od zera.
- `nav-share`: rastry biegaczy to teraz okno mapy (`FLEE_MAP_WINDOW`), a okno sond (`FLEE_WINDOW`) tylko poza mapą. Test liczy oba okna.

**Złoty hash podłogi** (`determinism.test.ts`): `f9fc92ae` → `acdbc903`, jak w pomiarze etapu 2. Zmieniła go reguła ucieczki wariantu C: mieszkańcy i gap na podłodze uciekają przed strzałami po mapie. Usunięcie reguł sond (niżej) go nie zmienia.

**Czas.** Przełączenie bez zmian w kodzie spowalniało bieg podłogi z 0,45–0,65 s do 1,65–1,8 s. Dwa testy determinizmu z trzema biegami przekraczały 5 s. Według profilu 0,95 s z 1,8 s zajmowała relaksacja mapy na stercie par zamienianych destrukturyzacją tablic (79 map, 636 tys. komórek przy ostrzale w ruchu). Poprawki bez zmiany zachowania:
- relaksacja kolejką kubełkową (algorytm Diala, jak wzrost pól w `nav-field.ts`);
- najbliższy punkt ścieżki w `clearAim` raz na krok.

Każdą mapę porównano w trakcie z dawną implementacją, z 0 różnic. Tabela pomiaru jest co do liczby jak wyżej. Bieg podłogi z flagą trwa teraz 0,82–0,97 s, średnio 857 jednostek na krok, czyli w budżecie korytarza W-3. Reszta czasu przypada na pracę mapy: relaksację (ok. 60 ms na bieg), rastry okna mapy (ok. 75 ms), podążanie za ścieżką (ok. 50 ms) i pola (ok. 40 ms).

Testy ucieczki wobec main (lokalnie, 3 przebiegi naprzemiennie, load 2,5, mediana):
- testy podłogi w `determinism.test.ts` są wolniejsze o 36–75%;
- „three fresh runs” trwa 2,77 s zamiast 1,73 s (+1,04 s), „same seed” 2,57 s zamiast 1,68 s, „hard” 2,49 s zamiast 1,77 s;
- pozostałe testy `flee-*`, `crowd*` i `save-load-crowd-panic` zmieniły się o +1–32%, w każdym poniżej 0,5 s;
- cała grupa: 97,8 s zamiast 92,5 s.

Bramka czasu CI (ADR-0083: +30% i ponad 1 s) może zatrzymać 1–3 testy podłogi. Wyjątek albo dalsze przyspieszenie mapy wymaga decyzji orkiestratora.

**Usunięte reguły sond.** Każdą sprawdzono osobno: testy ucieczki i pomiar sceny W-3 hall k5, jedynej zmierzonej sceny na sondach poza mapą.
- `safestTurn` (G-980): remis skosów rozstrzygany mapą całego okna bliskiego. Razem z nią zniknęły `safetyOf`, `safetyFor`, `safetyFrom` i `inPocket`.
- `walkedWay` (G-1069): droga obejścia, po której biegnie biegacz.
- `bendsBack` (G-317): kurs nietrzymany za drogą bliższą prostej, gdy jej obejście zawraca.
- `heldCourse` (G-928 runda 3): kurs trzymany, gdy prostą drogę zamyka tylko szerokość ciała.

Zostają:
- `FLEE_REVERSAL` (G-343). Bez niej k5 ma 25 skoków, 85 kroków ku zagrożeniu i 5,9 m zamiast 11,3, a `flee-far-way` pada.
- Rdzeń zapasu poza mapą: pięć sond z `bodyWalk` (G-338), histereza drogi (G-317, G-1070) i `fleeStep` (G-326).

**Wynik po usunięciu** (te same 59 scen):
- z flagą (gra): co do liczby jak w etapie 2 poza k5, która ma 11,1 m zamiast 11,3 m i 2944 jednostek zamiast 2924 (skoki i kroki ku bez zmian, 5 / 62);
- z wyłącznikiem awaryjnym: 788 skoków i 963 kroki ku zagrożeniu (przed usunięciem 714 / 828). Wracają skoki tam, gdzie pracowały usunięte reguły:
  - zaułek ziarna 11 przy pościgu: 21 → 107 i 6 → 23 skoki, 0 → 74 i 0 → 133 kroki ku;
  - płot z drzewem: 1 → 5;
  - fasada: 1 → 4;
  - korytarz W-3: 1 → 6.

  Wyłącznik nadal działa, ale nie jest już stanem sprzed etapu 1. Pełne cofnięcie to rewert tego commita.

**Znany wyjątek kosztu: W-3 hall (2519; 396) k5.** 2944 jednostek na krok przy budżecie korytarza W-3 1150. Przy wyłączonej fladze było 2769, a przed usunięciem reguł 2924. Biegacz stoi w części hali, do której zagrożenie nie dochodzi po drodze. Pole zagrożenia go nie obejmuje, więc biegnie na sondach `fleeTurn` (decyzja 5) z ich kosztem. Nadwyżka nad sondami (175 jednostek) to pole rośnięte do końca, żeby to stwierdzić. Dług do spłaty osobną regułą dla biegacza w części okna, do której zagrożenie nie dochodzi. Na pozostałych 58 scenach koszt mieści się w budżecie.

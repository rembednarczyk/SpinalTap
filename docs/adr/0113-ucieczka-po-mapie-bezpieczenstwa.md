# ADR-0113: Ucieczka przechodniów po mapie bezpieczeństwa zamiast stosu sond

Status: Proponowany (1.12, przegląd kierunku gry przyjęty przez użytkownika: „zgadzam się z kierunkiem”, `docs/plany/przeglad-planu-1-12.md`, punkt D). Do przyjęcia po pomiarze etapu 1. Dotyczy ADR-0041 (tłum), ADR-0070 (reakcje mieszkańców), G-980 (mapa bezpieczeństwa).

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

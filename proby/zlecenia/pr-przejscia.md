**Dla gracza.** Przechodnie wchodzący z dołu schodami na wiadukt Zamkowej nie stają już na dobre pod krawędzią pomostu przy (733; 161). Ruszający ze stopni tuż przy tej krawędzi stają tam dużo rzadziej: w siatce kontroli nie dochodzi 7 z 780 przejść, na main 32.

**Jak.**
- G-2309: prosta droga do celu (`bankBetween`) nie widziała progu ze schodów na pomost obok. Próg wyższy niż stopień (0,45 m) jest teraz ścianą z obu stron schodów. Teren i tory bez zmian.
- G-2310: tłum omijał jednym prostokątem cały front kliniki z cokołami portalu. Teraz każda część bryły ma własny: odstęp od lica 1,22 -> 0,90 m poza cokołami. Bryła zgadza się z rysunkiem. Trasy tłumu i meble się nie ruszyły, więc gracz tego nie zobaczy.
- G-2308: bez zmiany w kodzie, to nie jest błąd. Oba biegi kończą się w OSM węzłem na obrysie budynku (archikatedra w66286341, Sąd Okręgowy w55897038). Seki wchodzi na górę, staje przy murze i schodzi z powrotem, chodem i biegiem (przejscia/tam).

**Dowód.** Nowe testy `flight-deck-edge` i `scene-block-pedestals` padają na main. Gęsta siatka 260 przejść na dwóch schodach: postoje 2 -> 0 (przejscia/g9-przed, g9-po). Wszystkie schody miasta: Seki 1892 przejścia i przechodnie 444, wyniki te same co na main (przejscia/przed, po). Mutacje 18 z 18 (przejscia-mut1). Złote ślady bez zmian. Koszt kroku w trzech parach w granicach szumu (przejscia/koszt-*).

**Do oceny.** Przy (559,9; 103,5) przechodnie przechodzą; staje tylko Seki idąca metr obok osi, na krzewie obok schodów (kafel, bez zmian).

**Podgląd w grze (kontrola).** Oba miejsca G-2308: przy sądzie Seki staje przy widocznym murze z oknami, przy archikatedrze przy zamkniętych drzwiach portalu.

**Nie sprawdzono.** Podglądu przechodniów na schodach w grze. Rzadkie postoje przy rogu pomostu (733,4; 161,2) zostają do rejestru.

**Przy okazji.** Test kolejności aut kafli (`tile-registry-parked`) podzielony na trzy, bo na wolnym runnerze przekraczał próg czasu; pokrycie bez zmian.

Naprawia: G-2304, G-2309, G-2310

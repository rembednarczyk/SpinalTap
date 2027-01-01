**Dla gracza.** Strażnicy z radiowozu obchodzą stojące na drodze auta i stają obok ściany, zamiast na nią napierać. Przechodnie przy Alchemii nie stają już na murku wykopu, ścianie hali i siedziskach schodów.

**Co się zmienia.**
- G-2323: marsz po rogach stojących aut, z krokiem nawigacji liczonym z każdego rogu (`round-cars.ts`).
- G-2318: miejsce strażnika na gruncie, do 3 m od posterunku, z drogą w obie strony i z dala od drugiego strażnika; bez niego zostaje przy drzwiach. Stałe nawigacji nie zależą już od kolejności importów.
- G-2322: drogi załogi liczone po 2000 pól siatki na krok, zanim wysiądzie (`near-ahead.ts`).
- G-2316: wykop P-2, hala i rabaty placu liczą się jak inne bloki gry; dwa tory targu skrócone.
- G-2324: graf pasów szybciej, wynik bez zmian: pierwszy w procesie ok. 3,0 s zamiast ok. 3,5 s, następne ok. 0,4 s zamiast 0,7 s. Czy przygotowanie testu mieści się w 10 s na GitHubie, pokaże CI.

**Dowód.** Marsz załogi, 525 miejsc na 7 ziarnach (w 116 załoga nie wysiadła): wezwania z grzęźnięciem 54 na main, 11 po (S/grzezna/out/mars-przed.txt, mars-r2.txt, r2-seria.txt). Testy: `round-cars`, `police-crew-post`, `nav-load-order`, `near-ahead`, `police-turn-held`, `crowd-alchemia-lanes`, `lane-graph-arcs-once`; `police-block`, `flight-chase`, `police-abandoned` i `baked-terrain` znów zielone.

**Złote ślady.** 11 w `police-unit-golden` zmienia nowa droga załogi. Wpisane po niezależnej kontroli (S/grzezna/slady.txt).

**Nie sprawdzono.** Podglądu w grze. Cel 20 ms na krok nie jest spełniony: gdy dojazd ma 6 m albo gra jest wczytana w połowie szukania, reszta szukania zostaje w jednym kroku.

**Zostaje.** Strażnik, którego drzwi wypadają w płocie (trasy 30 i 82, ziarno 7), może nie dojść. Ławka przy (624; 30) z G-2316, G-2314 nieruszone.

Naprawia: G-2323. Częściowo: G-2318 (11 z 525 miejsc nadal z grzęźnięciem), G-2316, G-2322, G-2324 (do potwierdzenia czasem testu w CI).

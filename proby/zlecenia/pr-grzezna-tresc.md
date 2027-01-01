Naprawia: G-2318, G-2322, G-2323, G-2324. Część G-2316 opisana niżej.

**Dla gracza.** Strażnicy z radiowozu obchodzą stojące na drodze auta i stają obok ściany, zamiast na nią napierać. Przechodnie przy Alchemii nie stają już na murku wykopu, ścianie hali i siedziskach schodów.

**Co się zmienia.**
- G-2323: marsz po rogach stojących aut (`round-cars.ts`).
- G-2318: miejsce strażnika do 2 m od ściany, z drogą w obie strony; bez niej zostaje przy drzwiach.
- G-2322: drogi załogi liczone po 2000 pól siatki na krok, zanim wysiądzie (`near-ahead.ts`). Wynik szukania ten sam.
- G-2316: wykop P-2, hala i rabaty placu liczą się jak inne bloki gry; dwa ręczne tory targu skrócone.
- G-2324: graf pasów i układanie zaparkowanych aut szybciej, wynik bez zmian.

**Dowód.** 19 pełnych wezwań: 0 grzęźnięć, na main 1 (S/grzezna/out/po-*.jsonl, przed-*.jsonl). Marsz załogi, 306 miejsc na trzech ziarnach: grzęźnięcia 31 przed, 3 po (out/mars-przed.txt, mars-po.txt). Postoje tłumu ponad 2 s na czterech torach: 12 przed, 1 po (S/grzezna/out/gz-tlum.json, tlum-po). Testy: `round-cars`, `police-crew-post`, `near-ahead`, `police-turn-held`, `crowd-alchemia-lanes`, `lane-graph-arcs-once`.

**Złote ślady.** 11 w `police-unit-golden` zmienia nowa droga załogi; na main przechodzą. Wartości: S/grzezna/slady.txt, do wpisania ręcznie. Pozostałe stoją.

**Nie sprawdzono.** Czasu kroku na wolnej maszynie, podglądu w grze.

**Zostaje.** Ławka przy (624; 30) z G-2316, trzy grzęźnięcia w marszu przy bardzo krótkim dojeździe, G-2314 nieruszone.



B3c6d1e krok 2 z ADR-0115: warunki Z10 i Z8 kuratora k1617. Wynik gry nad całym miastem jest równy main co do bitu.

**Pomiar.** Auta zaparkowane czytają same tylko chunki stykające się z działką (kaflem). Łańcuchy i reguły drogi sięgają 0 m od działki. Daleki zasięg (513 m od działki przy rozgrzanych miejscach gry, 981 m bez rozgrzania) przychodzi przez meble (`WORLD_STREET_PROPS`, `clearOfGame`) i bloki scen. To krok 3 i B3c6d, więc kod gry się nie zmienia.

**Z10.** `chainReach(chunks)` w `parked-reach.ts` (plik tylko dla testów) to wzór z danych na zasięg pytań o łańcuchy:
- składowe: krawężniki, drogi przy aucie, ulica przystanku, pierścień Placu Zamkowego, zatoki wokół najdłuższego parkingu przy krawężniku przecinającego krawędź działki;
- wynik: 117,1 m;
- najdalsze zmierzone pytanie: 93,2 m.

Testy w `tile-registry-parked.test.ts`:
- każdy z 23 chunków sam, we własnym grafie modułów, jest równy całemu miastu, a każde pytanie mieści się we wzorze;
- trzy kolejności działek;
- test samego wzoru.

**Z8.** `tools/bake-fixpoint.sh` puszcza `osm:props` i `map:bake`, aż tablice budów i terenu przestaną się zmieniać. Po dwóch rundach kończy się błędem z nazwą pliku. `merge-main.sh` woła go po `map:bake:terrain`. Podpowiedzi kolejności są w `tables:check`, `glitch-fixer.md`, `grid-verify` i `nowa-siatka`.

**Z3'.** Nie zachodzi: `CONTENT_REACH` i pierścień kafli bez zmian (start 12, Nabrzeże 16, QUAY 4).

**Wzorce.** Spatial Partition (Nystrom), Unreal World Partition, Lazy Load i Virtual Proxy, iteracja do punktu stałego z limitem rund (latexmk, GNU Make). Różnice opisuje ADR-0115.

**Sprawdzone:**
- typecheck, lint, depcheck, code-health;
- test:related (757);
- hashes i determinism, złoty hash bez zmian;
- tables:check (67);
- orto:diff 0, pomosty 19;
- scan:diff 4809 → 4809;
- test:rerun sim core app persistence (5007, 0 porażek);
- build;
- mutacje: 9 czerwonych, 1 zielona zgodnie z oczekiwaniem;
- sonda równości z main: auta, teren, świat po 1200 krokach.

**Nie sprawdzone:**
- pamięć i start w przeglądarce (gra bez zmian);
- e2e lokalnie;
- prawdziwe scalenie ze zmienionym placem budowy.

Do przeglądu `topography-curator` (zmiana w `mapcity`/sim treści aut i w imporcie).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

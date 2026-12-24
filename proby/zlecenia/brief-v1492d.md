# Weryfikacja PR #1492, G-1158 runda 5 (gałąź fix/g1158-auto-pod-brzegiem)

Zakres rundy 5 (commity 09a02a2e, 1975ed79, 38a4bca3, merge main c6ce6ec2):
1. Siatka `gaveUp` w `righting.ts` tylko dla aut bez kierowcy (`driven = input !== null`). Sprawdź: gracz w aucie wraca na koła przy każdym przewróceniu, także po wielu próbach; auto bez kierowcy po 2 próbach zasypia.
2. NaN przy uskoku z graczem: `wayOut` w `body-ground.ts` (najmniejsze zachodzenie jak w SAT, 8 kierunków do 0,5 m z bisekcją, potem w górę wzdłuż normalnej minmod). Odtwórz sondę E (100 uskoków z graczem): NaN 0/100, 3+ obroty 0/100. Szukaj NaN i przenikania na innych zestawach ziaren niż autor.
3. Stopnie 0,26–0,6 m × gaz 0,2/0,5/1: auto nigdy nie kończy na dachu; od 0,35 m zatrzymuje się na ścianie (promień koła ok. 0,32 m), do 0,3 m wjeżdża. Oceń, czy to zachowanie jest zgodne z realizmem i nie blokuje miejsc w Lublinie, gdzie gracz dotąd wjeżdżał (krawężniki, rampy P-1, schodki przy wjazdach). Sprawdź rampę P-1 i kilka krawężników z mapy.
Dowód: testy w `vehicle-bank.test.ts` i `vehicle-righting.test.ts` padają na 9765328a, przechodzą na HEAD.
Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1158-raport.md (sekcja runda 5). Poprzednie werdykty: v1492-raport.md, v1492b-raport.md, v1492c-raport.md w scratchpadzie.
Testy z katalogu głównego repo (nie z packages/sim). Nie edytuj kodu, nie pushuj. Werdykt PRZYJĘTE / NIE PRZYJĘTE zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1492d-raport.md.

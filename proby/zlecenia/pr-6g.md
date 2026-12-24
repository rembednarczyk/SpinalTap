## Co
ADR-0116 etap 6g: blokada radiowozu na poziomie 3. Trzecia po id jednostka pościgu Tessenu wybiera skrzyżowanie 120–250 m przed graczką na dalszym ciągu jej pasa, poza kadrem. Dojeżdża tam, staje w poprzek, a załoga wysiada za radiowozem.
- Nowy `sim/world/police-block.ts` z regułami i krokiem jednostki. `police-call-system.ts` woła `stepBlock` i `turnAcross`.
- Stan to flaga domeny czytana co 1 s. Gaśnie, gdy graczka minie blokadę, zawróci albo skręci, gdy jednostka nie zdąży, przy poziomie niższym niż 3, przy szukaniu i gdy graczka idzie pieszo. Zapis i wczyt przenoszą pozycję, etap i flagę.
- Ruch staje przed radiowozem w poprzek według istniejącej reguły aut z obróconą bryłą.
- Gałąź zawiera poprawkę 6f (#1960).

## Pomiar
- Al. Tysiąclecia, Aleja Solidarności, Biernackiego (ziarna 1, 3 i 7): blokada wybrana 190–196 m przed graczką. Radiowóz stoi w poprzek, a załoga wysiada, gdy graczka jest 79–91 m przed blokadą. Odchylenie od prostopadłej wynosi 0,04 rad.
- Poziom 2: bez blokady.

## Dowód
- Mutacje progów blokady (×0,5 i ×3) ze strażnikami: wszystkie padają. Weryfikator puścił 4 z 28 i wszystkie 4 padły.
- Weryfikacja: PRZYJĘTE z zastrzeżeniami. Obrót jest widoczny w kadrze z 80–100 m, co ADR opisuje jako odstępstwo. Przy PIT-cie 20 m/s blokada się nie przesuwa.
- `pnpm gates` 7/7, złoty hash bez zmian.

## Nie sprawdzone
- Ruch `on`, jednostka przysłana z dalszego patrolu, przewidywanie skrętu przed blokadą.
- Poboczne w rejestrze: G-1837 (załoga blokady schodzi ok. 18 m z jezdni i nie wraca).

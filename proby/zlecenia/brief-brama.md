# ADR-0143 P3c, próba: Brama Krakowska w warstwie 2077, trzy warianty na szkicach

Sam projekt: bez zmian w kodzie i w repo, bez commitów. Wynik wybiera użytkownik.
Podstawa: docs/adr/0143 („Warstwa 2077 na zabytkach”, „Pełna moc”, mrok 1 i 2, sześć warstw głębi), docs/topografia.md T-007, T-032, T-033, T-034, T-101, T-154, docs/decyzje.md (warstwa 2077 na zabytkach 25.11 i 22.12), docs/adr/0062 i 0048 (posterunek Hebi w przejeździe), przepis bramy w packages/engine/src/renderer/mapcity/landmarks/. Wizja: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja/ i obraz odniesienia wzor-uzytkownika.png (szukaj w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad), tylko jako inspiracja klimatu.

## Zasady
- Miejsce, obrys, główna bryła, wysokość i znak rozpoznawczy (hełm, zegar, blendy) zostają. Warstwę dałoby się zdjąć: rusztowania, siatki, kable, lampiony, hologramy, światło na murze, mokry bruk.
- Dozwolona jedna wyraźna wariacja detalu, materiału, koloru albo stałego elementu z 2077 plus drobne (użytkownik, 22.12, „na trochę wariacji przy zabytkach”); herby, portale i napisy odsłonięte. Zaznacz, co jest wariacją, a co zdejmowalną warstwą.
- Bez reklam i komercyjnych hologramów na miejscu pamięci (na bramie i obok są tablice). Dzisiejsze neony gzymsów, holograficzną tarczę zegara i skaner Hebi można zostawić, zmienić albo zdjąć; napisz, co z nimi robisz w każdym wariancie.
- Przejazd drożny, sklepienie 4,2 m wolne, latarnia ścienna i posterunek zostają.
- Trzy warianty naprawdę różne pomysłem, każdy z powodem w świecie gry (kto to zawiesił i po co) i z jednym mocnym motywem.

## Wynik w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brama/
- brama-warianty.png: trzy warianty obok siebie i stan dzisiejszy, noc, ten sam kadr z Placu Łokietka, z zachowaną skalą i postacią człowieka; plansze A.png, B.png, C.png z widokiem od Starego Miasta i detalem. Szkice wektorowe albo malowane na zrzucie z gry; bryła bramy z danych gry, bez zniekształceń. Najwyżej dwa zrzuty z gry, przez /home/user/bin/seki-heavy, z już gotowego buildu albo istniejących zrzutów w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad.
- projekt.md do 5000 znaków: dla każdego wariantu pomysł, powód, lista elementów z wymiarami, szacunek trójkątów, wywołań i świateł na high i na telefonie, co ze stanem dzisiejszym, ryzyko; Twoja rekomendacja z powodem.

## Maszyna
Procesor jest zajęty: bez buildów, testów i bramek, bez pełnych pakietów, jeden proces naraz, nice -n 15.

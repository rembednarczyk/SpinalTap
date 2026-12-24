# ADR-0132 E3c: parametry ciała dorosłych postaci

Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md
ADR: docs/adr/0132-generator-postaci-z-szesciu-widokow.md, sekcje „Parametry postaci”, „Ruch ciała i ubrań” (tylko co musi zostać gotowe pod E3d), wiersze E3c i warunki przyjęcia E3c. Umiejętność generator-postaci, README w tools/blender/characters.
Gałąź feat/adr0132-e3c-cialo, worktree /home/user/SpinalTap/.claude/worktrees/gen-cialo (już istnieje, najpierw pnpm install --offline --frozen-lockfile), od gałęzi feat/adr0132-e3b-mori-glowa (jej HEAD, gdy E3b nie jest jeszcze w main) albo od main.

## Cel
Jeden kod z jednej karty liczb daje różne dorosłe ciała: wysokie, niskie, szczupłe, tęgie, starsze, umięśnione. To podstawa mieszkańców miasta, Moriego (E4) i Seki (E8s). Gra się w tym etapie nie zmienia: nic nie wchodzi do manifestu.

## Zakres
1. `karta.py`: schemat parametrów ciała w `chars/<id>/karta.json`: wartość domyślna, zakres, jednostka, źródło zakresu. Wzrost, długość nóg, szerokość barków, klatka, biust, talia, biodra, pośladki, brzuch, umięśnienie, masa, grubość szyi, rąk i nóg, pochylenie pleców. Obwody i głębokości w centymetrach. Zakresy z otwartych danych antropometrycznych (np. ANSUR II, domena publiczna), źródło w README; bez zapytań z danymi użytkownika. Dane tylko jako liczby w tabeli.
2. `body.py`: pole odkształceń na siatce skóry i ubrania podstawowego z `ganger.vrm` i `base-female.vrm` (CC0). To samo pole przesuwa skórę i ubranie. Gładkie między przekrojami; stawy, dłonie, stopy i linia cięcia szyi pod głowę z E3b zostają zgodne z kośćmi. Zmiana proporcji (wzrost, nogi, barki) idzie przez położenie kości, z przeliczeniem macierzy wiązań, żeby klipy gry dalej działały.
3. Presety kobiecy, męski i neutralny to tylko wartości startowe; biust i biodra są niezależne od siebie i od presetu.
4. Tylko dorośli: karta z wiekiem poniżej 18 lat, która podaje biust, biodra, pośladki albo talię, jest odrzucana. Test na wszystkich kartach w repo i na sztucznej karcie dziecka. Dzieci nie powstają w tym etapie.
5. Pomiar: `pomiar` obwodów z gotowej siatki (przekrój w wysokości z karty) i tabela „karta, siatka, różnica”.
6. Osiem dorosłych kart próbnych w różnym wieku i budowie. Wybierz je tak, by pokryły prawdziwą obsadę, w tym Kaito, Oyajiego, Ume i Nobu, oraz dwie osoby z tłumu. Moriego i Seki nie rób tutaj na nowo: Mori dostaje kartę ciała pod E4 (wymiary z jego karty z E3), Seki ma własny etap.
7. Arkusz ośmiu ciał obok siebie: przód, bok, tył, ta sama skala, linia wzrostu. Zwykłe ubranie podstawowe (koszulka i spodnie albo krótkie spodnie, kryjące), stanie w neutralnej pozie, płaskie światło. Bez póz i kadrów na części ciała, bez obcisłości drugiej skóry; to ma być wykres budowy ciała.

## Warunki przyjęcia
- Obwody zmierzone na siatce różnią się od karty najwyżej o 1 cm, na ośmiu ciałach i na skrajach zakresów.
- Wartości domyślne dają te same bajty co szablon; dwa świeże procesy dają te same bajty dla każdej karty.
- Skrajne wartości biustu, bioder, brzucha i masy: bez samoprzecięć w spoczynku; w klipach stania, chodu i biegu skóra nie wychodzi przez ubranie, a siatka nie ma dziur. Podaj najgorszą klatkę i liczbę w cm.
- Suma wag 1, najwyżej 4 kości na punkt; stopy na podłodze do 0,5 cm w staniu i chodzie przy innym wzroście i długości nóg.
- Trójkąty ciała nie rosną wobec szablonu.
- Test wskazuje dwie karty o prawie tych samych wymiarach.
- Kod nie pyta o nazwę postaci ani o preset poza tabelą wartości startowych.
- Testy czytają zapisany plik, nie tylko struktury w pamięci: w E3b trzy rundy odpadły, bo zepsute wagi i normalne w pliku przechodziły testy. Dla wag, normalnych, macierzy wiązań i pola ubrania dodaj po jednej mutacji, która musi padać. Progi z obu stron.
- Vitest uruchamia szybką część bez numpy w CI tak jak E3b; długie testy z ręki, do ok. minuty każdy, dzielone na niezależne pliki, które da się puścić obok siebie.
- `pnpm gates` raz na końcu.

## Poza zakresem
Ruch tkanek miękkich (E3d), stroje, dłonie, protezy i eksport do gry (E4), głowy, dzieci, manifest, silnik.

## Kolizje
E3b jest przyjęte i czeka na scalenie jako osobny PR; ta gałąź stoi na nim. Przed ostatnimi bramkami: git fetch origin main; jeśli PR E3b jest już w main (squash), git merge origin/main i w plikach z E3b bierz wersję tej gałęzi po sprawdzeniu, że zawiera całość wersji z main. `postawy-walki` zmienia packages/engine i tools/animations: nie ruszaj ich.
Na początek, osobnym commitem, zamknij lukę z ostatniej kontroli E3b: `test_the_clothes_and_the_body_of_the_file_hang_on_the_right_bones` porównuje z koszulą tylko rząd 9 kołnierza; obejmij rzędy 7-11 (dziś przechodzi mutacja, która wiesza środek liścia, rzędy 5-8, albo podwinięty brzeg, rzędy 10-11, na samej klatce) i dodaj test zwrotu normalnych modułu, okularów i włosów. Wygląd i bajty głowy bez zmian.

## Wynik
Arkusze w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0132-e3c/, opis PR w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-0132-e3c.md. Raport do 2000 znaków: commity, tabela obwodów (największa różnica), najgorsze przenikanie, bramki, ścieżki arkuszy, otwarte.

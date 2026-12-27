Nocą szyldy, witryny i latarnie barwią też bruk i mgłę, a nie tylko ściany. Całość jest za `?look=neony` i wchodzi do `?look=full`. Bez parametru gra się nie zmienia. To porcja P1d-2b (ADR-0143).

Decyzja użytkownika z 27.12: „domknąć światło na bruku w obecnej wersji i scalić je za ?look=full, a braki poprawić razem z mokrą ulicą”. Trzecia ocena obrazu dała:

| Bruk | Mgła | Głębia | Postacie | Ruch | Dzień | Zgodność z wizją |
| --- | --- | --- | --- | --- | --- | --- |
| **6** | 7 | 7 | 9 | 8 | 9 | **6** |

Bruk i zgodność z wizją są poniżej progu 7 z ADR-u. Dziesięć braków z tej oceny i jedenasty, znaleziony przy sprawdzaniu kodu, przechodzi do P1c (lista niżej).

## Co widać
- **Bruk** jest między światłami fioletowy, a przy szyldzie albo witrynie przechodzi w jej barwę. Fugi i płyty zostają narysowane.
- **Mgła** ma barwę świateł, przez które się patrzy, do 96 m. Nie leży na postaciach, na tym, co trzymają, ani na tym, co świeci.
- **Światło witryny** ma jej własną barwę, a spuszczona roleta nie świeci. Wyjątek to ściany z drzwiami gry, m.in. KLINIKA: za drzwiami część świateł ma barwę innej witryny (brak 11).
- **Para z kratek** bierze kolor świateł obok.
- **Po starcie i po skoku** światło wschodzi od gracza na zewnątrz, zamiast czekać na całe okno.

## Jak to działa
- `npr/neon-field.ts`: ta sama siatka co przy ścianach, z dwiema nowymi warstwami. `street` to światło tuż nad ulicą (jeden odczyt na piksel bruku), `mist` to średnia z komórek 4 m.
- `npr/neon-air.ts`: kolor bruku i mgła. Mgła to 8 odczytów na drodze do oka, na `low` 4. Bez nowego przebiegu.
- `npr/shop-fronts.ts`: barwa i roleta witryny losowane w liczbach całkowitych, tym samym wzorem w shaderze i w siatce. Numer witryny zgadza się na ścianach bez drzwi gry; za drzwiami narysowany parter liczy witryny od nowa, a siatka nie. Bez `neony` witryny losują się po staremu.

## Poprawki przy domykaniu
- Nowy śliwkowy kolor nieba nad dachami działał też przy samym `?look=mrok`. Teraz wymaga neonów, a sam `mrok` ma niebo z main.
- Usunięte powtórzone ustawianie uniformów ściany w `toon-material.ts`. Obrazu nie zmienia.

## Koszt
Maszyny GitHuba bez karty graficznej, `?look=full` na main i na tej gałęzi, ta sama maszyna. Liczy się stosunek, nie wartość. Mediany z dwóch przebiegów na wersję.

| Jakość | Klatka przy klinice | Klatka na deptaku | Wywołania |
| --- | --- | --- | --- |
| `high` | 3848–3855 → 4541–4546 ms (**+18%**) | 2735–2748 → 3147–3184 ms (**+15%**) | bez zmian (315 i 218) |
| `low` | 1121–1134 → 1235–1239 ms (**+10%**) | 1131–1155 → 1259–1272 ms (**+11%**) | bez zmian (185 i 151) |

- **Pamięć siatki:** 10,49 → 10,91 MB na `high`, 1,31 → 1,54 MB na `low`, raz w pamięci i raz na karcie.
- **Światło po skoku** (Node, miasto przy klinice, okno liczone od zera; klatki, w których działa siatka):

| | Światło do 32 m | Do 112 m | Praca procesora razem | Najdłuższa klatka siatki |
| --- | --- | --- | --- | --- |
| `high` | 256–267 → 21–23 klatki | 273–284 → 127–131 klatek | 776–808 → 967–996 ms | 4,0 → 15,2 ms |
| `low` | 44–52 → 7 klatek | 61–69 → 24–25 klatek | 115–136 → 161–175 ms | 3,7 → 8,1 ms |

- Po 6 skoków przed zmianą i 9 po niej. Klatka 15,2 ms trafiła się raz na 9 skoków na `high`, pozostałe osiem ma 8,1–8,6 ms. Przyczyny nie ustalono.
- Szybsze wschodzenie kosztuje: dopóki światło nie wzejdzie, siatka ma 7,5 ms na klatkę zamiast 3 ms. Przy 60 kl./s to ok. 2 s na `high` i 0,4 s na `low`. Zwykłe przejście 16 m to 39–75 ms na `high` (przed 30–61) i 12–22 ms na `low` (przed 8–19), po 3 ms na klatkę.
- **Telefonu nie mierzono**, prawdziwej karty graficznej też nie, a `medium` nie był mierzony w tej porcji. Gdy telefon nie wyrobi, najpierw ujmuje się mgłę na `low`.

## Braki przekazane do P1c
Liczby docelowe są w ADR-0143, „Stan P1d-2b”.
1. Bruk pod różowymi witrynami OBRĄCZKI I SYGNETY nie ma różu (najważniejszy).
2. Szare plamy na bruku przy żółtych witrynach, przy OBRĄCZKACH i przed SREBRNĄ KROPLĄ.
3. Bruk przy drzwiach NEON KOI ma najsłabszą barwę tam, gdzie powinna być najmocniejsza.
4. Bruk przed RAMEN jest oliwkowobrązowy zamiast bursztynowego.
5. Dół kadru kliniki jest za jasny i za jednolity.
6. Bruk pod latarniami i środek deptaka to szeroka blada plama bez kształtu.
7. Mgła na `low` jest piaskowobrązowa.
8. Mgła na `high` nie ma jaśniejszych kłębów przy światłach.
9. Koniec deptaka i okolice Bramy Krakowskiej są w piaskowej mgle.
10. Po teleporcie i wczytaniu przez ok. 20 klatek widać ciemny płat mokrej jezdni o ostrych brzegach.
11. W domach z drzwiami gry światło za drzwiami nie zgadza się z witryną. Do 260 m od kliniki 11 z 1795 świateł ma inną barwę niż szyba albo świeci przed roletą, a 18 stoi w otworze drzwi. Przy KLINICE jedna różowa szyba daje ciepłe światło, a ciepła obok różowe. Poprawka zmieni kilka plam na bruku, więc nie weszła do przyjętego obrazu.

Światło na postaciach zostaje w porcji c.

## Zmienione wartości w istniejących testach
Zmiany wynikają z przyjętej wersji obrazu za `neony`. Jeden próg jest niższy niż na main (śliwkowy dom), a jedno porównanie zastąpiło inne, bo stare przestało być prawdą (cyjan do żółtego); oba są w tabeli.

| Test | Było | Jest | Powód |
| --- | --- | --- | --- |
| `neon-look`: jasność ściany przy świetle | do +50%, beżowa +40%, od 0,18 do 0,95 | −14%, beżowa +70%, od 0,12 do 0,8 | druga runda obrazu: mury przy KLINICE i NEON KOI do liczb z oceny ścian |
| `neon-look`: przejście w barwę szyldu | 42% | 55% | druga runda obrazu: szyldy mają barwić mocniej |
| `neon-look`: bursztyn na zimnym domu | jak inne światła | ćwierć tego | poprawka z oceny ścian |
| `neon-look`: fiolet nieba na ścianie | 30% | 25% | wartość z przyjętej wersji; osobnego powodu commit nie podaje |
| `neon-look`: dom fioletowy, dom śliwkowy | 1,18; `#582f3e` | 1,28; `#542a52` | odcień i jasność sąsiadów KOI z oceny ścian |
| `neon-look`: czerwień do błękitu śliwkowego domu | >1 | >0,95 (jest 0,971) | **niższy próg**: nowy `#542a52` ma prawie tyle błękitu co czerwieni, stary `#582f3e` miał go wyraźnie mniej |
| `neon-look`: błękit domu przy cyjanowym i żółtym szyldzie | cyjan do żółtego >1,2 | żółty do różu >1 (jest 1,018) | **inne porównanie**: bursztyn barwi zimny dom ćwierć tego co inne światła, więc dom zachowuje błękit i stary stosunek wynosi ok. 1,00 |
| `neon-look`: pastelowa ściana, trzy kanały | 0,2319; 0,2243; 0,3379 | 0,2087; 0,2002; 0,2996 | wartości z przyjętej wersji |
| `neon-look`: rozpoznanie neonu po czystości barwy | mierzone przy świetle 0,179 | przy 0,119 | jasność ściany zmienia się teraz od 0,12, a nie od 0,18; progi 70% i 95% bez zmian |
| `neon-look`: światło przed wzejściem | 0,3 siły w całym oknie | przy 0,3 pełne do 17,6 m, gaśnie do 33,6 m | światło wschodzi od gracza na zewnątrz |
| `neon-look`: światło witryny na ścianie | mierzone 2 m nad chodnikiem, 1,5 m wzdłuż ściany, wobec ściany przy samym `mrok` | 3 m wzdłuż ściany, wobec `spill.gain` razy `shopLight` | światło ma barwę swojej witryny |
| `neon-sources`: witryny | co 4 m, 0,5 m od ściany, siła 0,25, jedna barwa | co 3 m, 1,3 m od ściany, siła 2,2, barwa witryny, bez rolet | mają świecić na bruk, nie tylko na własną ścianę |
| `neon-wiring`: wschodzenie światła | po policzeniu całego okna, 3 ms na klatkę | od oka na zewnątrz, 7,5 ms do skutku, potem 3 ms | ciemna ulica przez kilka sekund po skoku |
| `neon-wiring`: liczba świateł witryn domu 20 × 12 m | 16 | 12 | co 3 m zamiast co 4 m, a rolety nie świecą |
| `neon-wiring`: gdzie jest siatka | same elewacje, jedna tekstura | elewacje i ziemia, mgła, trzy tekstury | zakres porcji |
| `neon-wiring`: poświata latarni | 0,53 | 0,30 | latarnia przed KOI była za jasna w ocenie ścian (cel L do 0,28) |
| `dusk-look`: niebo nad dachami | jeden wariant | z neonami i bez; miara to teraz różnica dach–ulica, więc progi względne są dwa razy większe | poprawka wyżej; bez neonów granice w liczbach bez zmian |

## Testy
- **Bez `neony`:** tekst shadera ścian, ziemi i nieba jest ten sam co na main, sprawdzone jednorazowo na 2048 zestawach opcji. Na stałe pilnuje tego `neon-scene.test.ts`: w żadnym zestawie bez neonów nie ma ich kodu, tekstury ani siatki. Cztery kadry na main i na gałęzi (dwa bez parametru, dwa z `mrok`) mają tę samą medianę jasności, a różnice leżą na ruchomych szyldach, kurtynie neonów, kablach i smugach na mokrym bruku.
- **Obraz `?look=full`** przed domknięciem i po nim: trzy kadry (deptak, klinika, telefon na `low`), ta sama mediana jasności, 0,6–1,9% pikseli różnych o więcej niż 8 z 255, wszystkie na rzeczach w ruchu.
- **Mutacje** (`docs/mutacje/adr0143-p1d2b.json`): 353 z 353 pada. Autor znalazł w pierwszym przebiegu 6 bez testu, sprawdzający 5 kolejnych (położenie witryny wzdłuż ściany, zerowanie i obcięcie mgły, dach na drodze światła, blok do odświeżenia); a ostatnia kontrola jeszcze 3 (mgła przed zapaloną szybą, jasność bruku w barwnym świetle, odstęp światła od ścian bocznych); wszystkie mają testy, trzy ostatnie sprawdzone lokalnie. W ostatnim przebiegu ruszyło 181 dotkniętych zmianą testów, reszta ma wynik z poprzednich.
- **Położenie witryn:** test porównuje każde światło z narysowaną siatką ściany bez drzwi, dla 7 wyglądów domu. Domu z drzwiami nie obejmuje (brak 11).
- **`pnpm dowod`:** `dusk-look` i `steam-vents` padają z plikami z main, przechodzą ze zmianą. Testy nowych plików nie ładują się bez nich, więc tam czerwień pokazują mutacje.
- **`pnpm gates`:** 0 z 7 padło. Hash symulacji, budżety, schemat zapisu i migawki NPR bez zmian.
- **Nie sprawdzono:** telefonu, prawdziwej karty graficznej, kosztu na `medium`, kolejności wczytywania kafli po teleporcie w grze. W sondzie teren sąsiedniego kafla, który przyszedł po świetle, zostawił bruk bez światła (0,000 zamiast 0,357), dopóki nic innego nie odświeżyło bloku; w grze to nie wystąpiło, bo teren wczytuje się od 1500 m, a światło sięga 112 m: marsz 460 m, dwie jazdy autem i dwa skoki z ponad 2,5 km w sondzie kontroli nie dały ani jednej złej komórki bruku.
- **Samo `?look=neony`:** dwa kadry (klinika, deptak) bez błędów shadera i strony, bruk i mgła działają.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

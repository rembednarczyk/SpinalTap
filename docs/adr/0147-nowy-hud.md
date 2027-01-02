# ADR-0147: Nowy HUD: linia, pierścień i łuk zamiast paneli

- Status: do wdrożenia (1.01.2027)
- Decyzja użytkownika: `docs/decyzje.md`, „Nowy HUD”: wybór z czterech wariantów pokazanych na kadrach z gry (komputer i telefon)
- Zmienia wygląd i układ z ADR-0028, 0035, 0085, 0097 §3 i §4; dane i zamiary UI zostają

## Kontekst
- W spokoju ekran trzyma dziś do dziewięciu paneli naraz: zadanie, pieniądze, zegar, minimapa, tożsamość, broń, sprzęt, kamera, podpowiedź. Na telefonie dochodzi dziesięć przycisków z literami i znakami typograficznymi.
- Zielonomodre ramki, magenta i bursztyn znaczą po kilka rzeczy naraz. Czerwień bywa paskiem ozdobnym.
- Wnioski z analizy HUD-u Cyberpunka 2077 (SUPERJUMP) i krytyki Interface in Game: HUD dobiera się do sytuacji; jeden kolor ma jedno znaczenie; żadnych ozdób udających informację; znak celu nie ginie i nie wchodzi na inne elementy; jeden wzór podpowiedzi przycisku.

## Decyzja
| Warstwa | Układ |
|---|---|
| bez walki | cienka linia na dole; mała żółta strzałka na linii pokazuje kierunek celu, obok metry; przy osobie albo rzeczy, z którą można coś zrobić, błękitny pierścień ze znakiem czynności; linia prowadzi do przycisku |
| walka | ta sama linia: lewa połowa to zdrowie (pociągnięcie pędzla), prawa to naboje (kreska na nabój) i zapas; czerwone zęby nad linią: miejsce to kierunek wroga, wysokość to bliskość, grubszy ząb celuje |
| samochód | łuk obrotów na dole, prędkość i bieg w środku; złoty klin na łuku zjeżdża ku środkowi, im bliżej skrętu, nad nim znak skrętu i metry |

**Kolory.** Biel kości `#f6f1e6`: stan Seki i auta. Złoto `#ffc34a`: droga i cel. Czerwień `#ff4055`: zagrożenie i brak (zdrowie poniżej 35%, pusty magazynek). Błękit `#62efff`: to, czego można teraz użyć. Rozpoznanie zachowuje kolory dzisiejszej gry (użytkownik 2.01): bursztyn `#ffbf4a` dla `?` i `…`, czerwień `#ff4d5e` dla `!`. Każdy znak ma też własny kształt, a tryby dla daltonistów podmieniają te kolory w jednym miejscu (`hud/tokens.ts`). Pod każdym znakiem ciemna obwódka, żeby był czytelny w dzień i na neonach.

**Minimapa zostaje** (decyzja użytkownika 1.01): mała, z ulicami, budynkami, celem i trasą, bez napisów i ramki. W prawym górnym rogu na komputerze i na telefonie (użytkownik 2.01), na telefonie przycisk menu stoi na lewo od niej. Dotknięcie otwiera mapę.

**Broń.** W środku linii mała aktywna broń, po bokach jeszcze mniejsze, wyszarzone pozostałe („ikonki broni małe”, 2.01; w kołach akordeonu też są małe, koło trzyma cel dotyku). Dotknięcie rozsuwa linię jak akordeon: połówki ściskają się, a trzy bronie stają w kołach po 44 px CSS. Dotknięcie wybiera, po 2,5 s bez wyboru linia się składa. Przytrzymanie chowa broń. Na komputerze akordeon pokazuje się sam na 1,2 s przy zmianie klawiszem 1-3 lub kółkiem, z cyframi.

### Przyciski na telefonie
| Miejsce | Bez walki | Walka | Samochód |
|---|---|---|---|
| duży pod prawym kciukiem | działanie (tylko gdy jest co zrobić), przytrzymanie: drugie działanie | strzał albo cios | gaz |
| obok dużego | broń: dotknięcie wyjmuje, przytrzymanie otwiera akordeon | przeładowanie, celowanie (blok) | hamulec i wsteczny, ręczny, klakson |
| kolumna na lewo | skok na górze, kucnięcie na dole | skok na górze, kucnięcie na dole | wysiadanie (błękitne, poniżej 3 m/s), strzał (tylko z bronią w ręku) |
| końce linii | | małe błękitne: apteczka z liczbą przy zdrowiu, zryw i zdolność z wszczepu po stronie broni (użytkownik 2.01: obawa o tłok po prawej); koło ok. 33 px CSS, pole dotyku 44 px | |
| stałe | skaner | skaner | |
| na lewo od mapy | menu: dotknięcie otwiera, przytrzymanie pokazuje warstwę „na żądanie”; licznik nieprzeczytanych wiadomości i wolnych punktów | jak obok | jak obok |

**Łuk po prawej** (użytkownik 2.01): małe przyciski stoją na jednym okręgu o promieniu 99 px CSS wokół dużego, co 31°, od góry: przeładowanie (w spokoju broń), skaner, skok, kucnięcie, celowanie; średnica 45 px, odstęp ok. 8 px. Dzięki temu błękitne na końcu linii mają ok. 20 px wolnego miejsca. Skok, kucnięcie i skaner mają to samo miejsce w spokoju i w walce. Zmiana kamery przechodzi do menu, na komputerze zostaje klawisz. Gdy w walce jest coś do zrobienia (rozbrojenie, dobicie, ciało), działanie dostaje własny błękitny przycisk nad dużym.

### Gdzie trafia reszta dzisiejszego HUD-u
| Dziś | Nowe miejsce |
|---|---|
| tytuł i treść zadania, pieniądze, dzień i godzina, alias, punkty życia liczbą, poziom i doświadczenie | warstwa „na żądanie” (przytrzymane M, którego dotknięcie dalej otwiera mapę, albo przytrzymany przycisk menu); treść nowego zadania pokazuje się sama na 6 s, zmiana pieniędzy i doświadczenia na 3 s |
| dotknięcie zadania otwiera dziennik, dotknięcie zegara okno czekania (13.11) | tak samo w warstwie „na żądanie” |
| gwiazdki poszukiwania | trzy małe czerwone znaki przy minimapie, przygasają przy szukaniu |
| łuki rozpoznania przy celowniku (użytkownik 1.01: „te w sumie były wygodne”) | zostają w tym samym miejscu także bez wyjętej broni: kierunek, wypełnienie i znak `?` / `…` / `!`, w kolorze i kształcie dzisiejszej gry (`DetectionRing`: promień 46, łuk 36°, grubość 4, tło bieli 18%, przerywany przy szukaniu), dochodzi tylko cienka ciemna obwódka. Po pełnym wykryciu czerwony łuk z `!` stoi ok. 1,2 s i gaśnie, a na linii wyrasta czerwony ząb wroga (bez przerywanej linii między nimi, 2.01), więc jeden wróg nie ma dwóch znaków naraz; gdy wróg zgubi Seki i szuka, ząb wraca do łuku z `…` |
| celownik i znaki trafienia, liczby obrażeń | zostają; w spokoju bez broni celownik to kropka |
| apteczka, zryw, zdolność | znaki na końcach linii na komputerze, przyciski na telefonie; łuk odnowienia na obwodzie |
| wzmocnienia, przebranie, przeciążony wszczep, warunek premii, lista zaczepów | małe znaki nad linią, treść w warstwie „na żądanie” |
| podpowiedź czynności z tekstem | znak w pierścieniu i na przycisku; słowo obok znaku przez pierwsze 5 użyć każdej czynności i zawsze przy włączonym „Zawsze pokazuj HUD”; odmowa: znak przekreślony i powód słowem |
| podpowiedzi pierwszego uruchomienia, napisy rozmów, powiadomienie telefonu, karta zlecenia, skaner | zostają, w nowych kolorach i kroju |
| znacznik kamery „TPP · [V]”, nazwy broni, kalibru, „ABS”, „TC” jako tekst | znikają; ABS i TC migają znakiem przy łuku, uszkodzenie auta zabarwia łuk na czerwono od brzegów |

**Dostępność.** „Zawsze pokazuj HUD” trzyma całą warstwę „na żądanie” bez mapy na ekranie. Skala HUD-u i układ dla palców (ADR-0085), czytnik ekranu (`aria-label` na każdym znaku) i ograniczenie błysków zostają.

**Wzorce:** linia i tylko niezbędne: Returnal; HUD zależny od sytuacji: Cyberpunk 2.1, Ghost of Tsushima; kierunek zagrożenia przy krawędzi pola widzenia: The Last of Us II. Własne: jedna linia, która sama zmienia rolę, zęby zagrożenia i akordeon broni.

## Co trzeba dołożyć poza UI
- `threats` w widoku UI: lista wrogów w walce z kątem względem kamery, bliskością 0-1 i tym, czy celuje. Liczy `packages/app` z symulacji, najwyżej 8, co klatkę HUD-u.
- Kąt do celu względem kamery i położenie na ekranie rzeczy, do której odnosi się podpowiedź (port rzutowania z `engine`, jak liczby obrażeń).
- Następny skręt trasy: strona i metry, liczone z `mapRoute`.
- Zapis i złoty hash bez zmian.

## Etapy
| Etap | Zakres | Status |
|---|---|---|
| E1 | `?hud=nowy`: kolory, przełączanie warstw, linia ze strzałką, pierścień czynności, minimapa bez napisów; komputer i telefon | do zrobienia |
| E2 | walka: zdrowie, naboje, zęby, akordeon broni, przyciski walki na telefonie | do zrobienia |
| E3 | samochód: łuk, klin skrętu, pedały, wysiadanie i strzał z auta | do zrobienia |
| E4 | warstwa „na żądanie”, menu w jednym przycisku, reszta tabeli „Gdzie trafia”, odznaki | do zrobienia |
| E5 | dzień, widok z oczu, daltonizm, skala 0,8-1,4, telefony 667 i 800 px; film dla użytkownika; potem nowy HUD domyślny i usunięcie starego | do zrobienia |

Każdy etap: obraz z gry na komputerze i telefonie porównany z planszą, testy `hud-layout`, `touch-layout`, `ui-scale` w CI, żaden cel dotyku poniżej 44 px CSS i żadne dwa elementy na sobie. Stary HUD działa bez zmian do końca E5.

## Koszt
Same znaki SVG i CSS, bez nowych siatek i shaderów. Cel: aktualizacja HUD-u nie droższa niż dziś, liczba odświeżeń komponentów na sekundę mierzona w E1 i E5.

## Nie sprawdzone
Układ na prawdziwym telefonie, w ruchu i w słońcu.

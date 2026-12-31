# Ubrania warstwami, miejsca w ekwipunku i bielizna Seki (31.12)

Plan do ADR-0132, etapy E14a–E14g. **Polecenie użytkownika (31.12):** „Dorzuć do planu generatora postaci: ubrania na postaci są warstwami/zajmują sloty. Bez ubrań Seki jest w bieliźnie. W załączniku referencje bielizny. Prawdopodobnie potrzebne będzie zwiększenie ilości slotów na ubrania w inventory. Oddzielnym etapem może być dorysowanie brakujących części ubrania ze stroju Seki itd. Rozejrzyj się jak ten problem jest rozwiązywany w gamedevie i dopasuj do tego plan”.

Zmienia decyzję z 23.12 „zostaw na razie trzy miejsca w ekwipunku”. Arkusze wzoru leżą poza repozytorium, tak jak wzór z 29.12.

## Stan dziś
- Miejsca są trzy: głowa, tors, nogi (`GarmentSlot`), 11 ubrań w katalogu. Kurtka i kamizelka zajmują to samo miejsce, wizjer i kask też. Bluzki i butów nie da się zmienić.
- Ubranie z ekwipunku zmienia kolor materiału, dokłada sztywną bryłę albo zakłada plik (`garment-dresser`, ADR-0086). Zdjęcie kurtki nie odsłania bluzki.
- Generator buduje strój z osobnych siatek w kolejności od skóry (E3e), ale powierzchnie niewidoczne pod spodem wycina na stałe. Pod kurtką może więc brakować pleców bluzki.

## Jak robią to inne gry
| Problem | Rozwiązanie w grach | Co bierzemy | Różnica u nas |
|---|---|---|---|
| ile miejsc | Cyberpunk 2077 ma sześć miejsc na części ubioru: głowa, twarz, tors wewnętrzny i zewnętrzny, nogi, stopy; do tego całe stroje. Dodatek graczy Equipment-EX ma ich ponad 30, z osobną warstwą pod koszulką, środkową i na kamizelki ([lista](https://github.com/psiberx/cp2077-equipment-ex)) | sześć miejsc i siódme na kamizelkę | bez biżuterii i osobnych stron ciała: na telefonie lista ma się zmieścić bez przewijania |
| spodnie w butach, koszula pod kurtką | „garment support” w Cyberpunku: każda część ma liczbę porządkową, a siatka zapisany kształt „wciśnięty”; wyższa warstwa wciska niższą ([opis](https://wiki.redmodding.org/cyberpunk-2077-modding/for-mod-creators-theory/3d-modelling/garment-support-how-does-it-work)) | porządek warstw w karcie i jeden kształt „wciśnięty” w pliku ubrania | kształt liczy generator z luzów w karcie, a nie grafik ręcznie |
| ciało przebija przez ubranie | ukrywanie zakrytych części ciała: maski fragmentów siatki w Cyberpunku, węzły Remove Mesh Blocks i Clip with Mesh w Mutable do Unreal Engine ([opis](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/CustomizableObjectNodeModifierRemoveMeshBlocks)) | ciało i każde ubranie podzielone na strefy; ubranie mówi, które zakrywa | pocięcie na segmenty z osobnymi siatkami daje widoczne szwy, więc siatka jest jedna, a strefy to zakresy jej trójkątów |
| koszt wielu siatek | trzy drogi w Unreal: wspólna poza, kopia pozy i scalanie siatek; scalona siatka jest najtańsza w rysowaniu ([dokumentacja](https://dev.epicgames.com/documentation/en-us/unreal-engine/working-with-modular-characters-in-unreal-engine)) | po każdej zmianie ubrania strój scalany raz w jedną siatkę | liczba wywołań rysowania zostaje dzisiejsza |
| pancerz a wygląd | Cyberpunk od 2.0 przeniósł pancerz do wszczepów, a wygląd wybiera się w szafie ([opis zmian](https://www.cyberpunk.net/en/news/49060/update-2-0)) | szafa z zapisanym wyglądem jako późny, osobny etap | pancerz zostaje w ubraniach, bo stoją na nim poziomy i cechy z ADR-0059 |

## Propozycja
### Siedem miejsc
| Miejsce | Warstwa | Przykłady | Chroni |
|---|---|---|---|
| głowa | 60 | kask, czapka | głowę |
| twarz | 50 | wizjer, okulary, maska | głowę |
| tors, spód | 10 | bluzka, koszula | tors i ręce, mało |
| kamizelka | 30 | kamizelka z płytami | tors |
| tors, wierzch | 40 | kurtka, płaszcz | tors i ręce |
| nogi | 20 | spodnie, spódnica, ochraniacze kolan z nimi | nogi |
| stopy | 25 | buty | nogi, mało |

- Kurtka leży na kamizelce albo pod nią: decyduje karta kamizelki, bo w stroju „Ostatni kurs” kamizelka jest na wierzchu.
- Rękawice czekają: nowe ręce ze wszczepu (E12) i rękawica konkurują o to samo miejsce.
- Limit pancerza strefy (8) zostaje. Dzisiejsze wartości dzielą się między warstwy tak, żeby ten sam strój chronił jak przed zmianą.

### Bielizna jako warstwa podstawowa
- Należy do ciała, jest zawsze i nie jest przedmiotem: nie ma jej w ekwipunku i nie da się jej zdjąć.
- Krój według arkusza: granatowy stanik z czarną taśmą pod spodem, śliwkowo-granatowe figi z czarnym pasem. Robocza, matowa, w kroju sportowym: szersze ramiączka i pełniejsze zabudowanie niż na wzorze.
- Zwykła postawa i zwykła kamera podglądu ekwipunku, bez osobnych ujęć, póz i reakcji. Tkanki miękkie nie dostają większego ruchu niż pod ubraniem.
- Dotyczy tylko Seki (27 lat). Mieszkańcy mają stały strój bez rozbierania. Dzieci nie mają takiego stanu w plikach ani w kodzie, pilnuje tego test.

### Rysowanie
1. Ciało i każde ubranie mają te same strefy (ok. 24: szyja, klatka, plecy, brzuch, biodra, ramię, przedramię, udo, łydka, stopa itd., lewa i prawa osobno).
2. Założenie stroju: od najwyższej warstwy w dół zbierane są strefy zakryte w całości, a niższe warstwy tracą w nich trójkąty. Zostaje zakładka 2 cm pod brzegiem, żeby w ruchu nie było dziury.
3. Warstwa częściowo zakryta bierze kształt „wciśnięty” w strefach pod wyższą.
4. Wynik jest scalany w jedną siatkę na stary atlas. Liczone raz przy zmianie, poza klatką rozgrywki.

### Brakujące części stroju
Najpierw spis ze skryptów Seki, potem dorysowanie. Spodziewane braki: plecy, boki i rękawy bluzki pod kurtką i kamizelką, podszewka i przód rozpiętej kurtki, pas spodni pod bluzką, cholewki butów pod nogawką, tył kamizelki, całe stopy.

## Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Przyjęte, gdy |
|---|---|---|---|---|
| E14a | ciało Seki bez dziur, ze stopami i bielizną jako warstwą podstawową; arkusz dla użytkownika | M | E8s w grze | arkusz przyjęty przez użytkownika; test: żadna postać poza dorosłą Seki nie ma tej warstwy |
| E14b | spis i dorysowanie brakujących części stroju „Ostatni kurs” | L | E14a | każda część osobno na ciele nie ma dziury z żadnej strony; w pełnym stroju obraz bez różnic wobec dzisiejszego |
| E14c | strefy, zakrywanie, kształt „wciśnięty” i scalanie w grze | L | E14b | wszystkie zestawienia części w chodzie, biegu, kucaniu i siadzie: przebicie najwyżej 2 mm, zero dziur; tyle samo wywołań rysowania i trójkątów co dziś w pełnym stroju |
| E14d | siedem miejsc w `core`, podział pancerza, zapis w wersji 71 z migracją | M | nic, scalany razem z E14e | stary zapis: ten sam strój, ten sam pancerz w każdej strefie; bluzka i buty dołożone, żeby nikt nie został bez nich |
| E14e | ekran ekwipunku na siedem miejsc, zdejmowanie i zakładanie widoczne na podglądzie; dotyk, pad, klawiatura | M | E14c, E14d | mieści się na telefonie 640 × 360 bez przewijania; pusty slot da się wybrać i pokazuje pasujące rzeczy z plecaka |
| E14f | 11 ubrań katalogu w nowych warstwach | M na partię | E10, E14c | jak E14c, razem z E11 |
| E14g | szafa w kapsule przy Jezuickiej: zapisany wygląd niezależny od pancerza | M | E14e, kapsuła | wygląd nie zmienia pancerza ani przebrań (ADR-0033) |

E10 i E11 budują ubrania od razu w strefach i warstwach z tego planu. E12 (wszczepy) korzysta z tych samych stref na wycięcia.

## Ryzyka
- **Pamięć:** pełne ciało i pełne ubrania to więcej trójkątów w pliku niż na ekranie. Limit 300 MiB modeli jest prawie pełny (281,6), więc E14a mierzy przyrost przed budową reszty.
- **Przebrania (ADR-0033)** czytają ubranie na torsie: po podziale liczy się warstwa wierzchnia, którą widać.
- **Fabuła:** sceny i rozmowy zakładają ubraną Seki, patrz pytanie 1.

## Pytania do użytkownika
1. **Gdzie Seki może być w samej bieliźnie?** Rekomendacja: w podglądzie ekwipunku i w swojej kapsule. W mieście bluzkę, spodnie i buty można zamienić, ale nie zdjąć bez następcy, więc sceny i przechodnie nie potrzebują osobnych reakcji.
2. **Siedem miejsc czy sześć jak w Cyberpunku** (kamizelka w torsie wierzchnim)? Rekomendacja: siedem, bo strój „Ostatni kurs” ma kurtkę i kamizelkę naraz.

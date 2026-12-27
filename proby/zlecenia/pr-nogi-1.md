Naprawia: G-2070, G-2071, G-2072, G-2074, G-2075

Postać zatrzymana z biegu dochodzi do stania krokami, a sprint, trafienie za osłoną, pałka i cios nie przeskakują stopą ani głową.

## Co było i co jest

Najdłuższa droga stawu w jednej klatce przy 60 kl./s, mężczyzna w pięciu pozach stania i Seki w dwóch, pięć faz kroku.

| Glitch | Przyczyna | Przed | Po |
| --- | --- | --- | --- |
| G-2070 zatrzymanie z biegu | symulacja zatrzymuje w jednym kroku, poza szła za nią w jednej klatce | kostka 74,5 cm | 14,0 cm |
| G-2070 zatrzymanie ze sprintu | jak wyżej, do tego pochylenie sprintu znikało od razu | kostka 70,8, głowa 39,5 cm | 14,0 i 4,0 cm |
| G-2070 bieg do sprintu i z powrotem | pochylenie zależało tylko od prędkości | głowa 40,0 cm, kostka 31,2 cm | 3,2 i 11,5 cm |
| G-2071 cios po zatrzymaniu | klip ciosu od razu z pełną wagą | kostka 76,4 cm (pałka), 76,7 cm (pięść) | 16,6 i 29,8 cm |
| G-2072 stanie z pałką | niższa stopa nie stała na ziemi | but 4,7 cm nad ziemią | 0,0 cm |
| G-2074, G-2075 drugie trafienie za niską osłoną | nowe zachwianie zaczynało się od wyprostu | głowa 77,1, stopa 29,5 cm | 14,0 i 7,1 cm |

Ręka z bronią w samym ciosie idzie z jego prędkością (nadgarstek 36 cm na klatkę, tyle co przedtem): granica dotyczy wejścia w cios i powrotu.

Wolna ręka, bez osobnej poprawki (decyzja z 27.12), najwięcej na klatkę:

| | łokieć przed / po | nadgarstek przed / po |
| --- | --- | --- |
| zatrzymanie z biegu | 13,6 / 4,2 cm | 21,0 / 4,1 cm |
| zatrzymanie ze sprintu | 56,5 / 6,1 cm | 88,0 / 9,4 cm |
| bieg do sprintu | 46,1 / 7,9 cm | 58,5 / 13,3 cm |
| sprint do biegu | 46,5 / 6,9 cm | 65,8 / 10,2 cm |

## Jak

- `clips/cut-blow.ts`: jedno przejście z ostatnio pokazanej pozy, staw najwyżej 14 cm na klatkę.
- `clips/stop-steps.ts`: stopa w powietrzu ląduje pierwsza, druga stoi do tego czasu na ziemi.
- `clips/shown-pose.ts`: poza i stawy jako same liczby, bez macierzy silnika.
- Śmierć zaczyna się od pozy, w której postać była. Symulacja, zapis, zasięgi i złoty hash bez zmian.

## Zmiany po przyjęciu obrazu, do obejrzenia

1. **Zatrzymanie w połowie zamachu bronią** (f99d9cb43): noga do 84 cm na klatkę na main, teraz do 17 cm, a ręka kończy cios na czas.
2. **Słabsze trafienie w trakcie zachwiania** (d16340bbd): głowa do 71 cm na klatkę na main, teraz do 16 cm.
3. **Biodra przy zatrzymaniu** (4fda9eadd): przy długim kroku cała postać przysiadała w jednej klatce, głowa do 14,4 cm w dół w 1/30 s (Kurosawa), teraz do 5,8 cm. Wykrył to istniejący test `arm-jog` (nadgarstek Kaito 8,4 cm przy granicy 8), próg bez zmian. Różni się najwyżej 9 z 256 klatek zatrzymań na postać.

Przepisanie przejść na liczby zmienia 42 z 5400 porównanych klatek o 0,1 do 3,7 mm, resztę o mniej.

## Koszt

12 par na przemian, 24 postaci, Node, mediana:

- zwykłe pozowanie: -0,9% (warunek zlecenia +2% spełniony),
- tłum, w którym każda postać zmienia ruch, obrywa albo bije dwa razy na sekundę: **+10,8%, ponad warunek**. To koszt samego przejścia; przed optymalizacją było +55%.

## Testy

- Nowe: `gait-changes`, `blow-changes`, `stop-steps`, `stagger-again`, `death-from-here`, `weapon-stance`, `stop-cast` (osiem postaci obsady, 30 kl./s).
- Mutacje `docs/mutacje/nogi-bez-przeskokow.json`: 138 z 138 zgodnych z oczekiwaniem. Cztery mają oczekiwanie „przechodzi”: `HEAD` w obie strony, `WAITS ×0,5` i zapas tablicy stawów (powody w polu `opis`). `WAITS` nie ma więc testu od dołu.
- `pnpm dowod`: testy padają na plikach z main i przechodzą ze zmianą.

## Znane i poza zakresem

- Cios pięścią po zatrzymaniu z biegu: kostka nadal do 29,8 cm na klatkę, bo zamach trwa 0,12 s.
- Mocny cios i kopnięcie Seki zaczęte przy zatrzymaniu z biegu wbijają but do 9,4 i 4,5 cm w ziemię, tak samo na main.
- Prosty zatrzymany w pół zamachu trafia ręką 14-17 cm dalej od swojego miejsca niż na main.
- Trzeci cios ostrzem ze stania sam obraca głowę o 16,5 cm na klatkę.
- Start do biegu w trakcie ciosu: noga do 21-25 cm na klatkę, jak na main.
- `clips/*` i `character-animation.ts` zmienia też próba tułowia (`tulow`). Pliki `arm-clear`, `arm-room`, `body-now`, `body-room` bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

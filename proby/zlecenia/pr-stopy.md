Naprawia: G-2057, G-2058, G-2059, G-2060, G-2061, G-2062, G-2063, G-2065

Buty całej obsady stoją na podłodze, a przejścia między pozami nie szarpią postacią.

## Co było i co jest

| Glitch | Przyczyna | Przed | Po |
| --- | --- | --- | --- |
| G-2061 | stopy modelu sztywne na goleniach, wysokość liczona z pudełkowych butów rigu (kostka 6,2 cm zamiast 12,9 cm u gangera) | but 2-13 cm pod podłogą w staniu, do 5 cm w chodzie | 0,0 cm w staniu, od -0,9 cm w chodzie (ranny w bok -1,1 cm, ciężko ranna cywilka przy 6 m/s -1,7 cm) |
| G-2057 | wysokość kucania liczona ze skłonem rannego | stopa 87 cm pod ziemią | 0,0 cm |
| G-2058 | trafienie obracało nogi razem z tułowiem, a w drodze na kolano nikt nie stawiał stóp | 21,6 cm pod ziemią | 0,2 cm |
| G-2059 | klip klęku od razu z pełną wagą | staw 113 cm na klatkę | 14 cm |
| G-2060 | biodra klipu liczone od średniej, głowa wzdłuż muru | 13 cm nad ziemią, głowa do 98 stopni od celu | 0,0 cm, 0 stopni |
| G-2062 | zawrócenie zaczynało drugi klip od wagi 0 | staw 124 cm na klatkę | 10,8 cm |
| G-2063 | jak G-2058 | 3,5 cm pod ziemią | 0,2 cm |
| G-2065 | pochylenia głowy nic nie pilnowało | mutacja 20 stopni przechodziła | test pada przy 5 stopniach w obie strony |

## Jak

- `soles.ts` czyta podeszwę z siatki buta raz na plik modelu, przy wczytaniu. Co klatkę liczone są tylko liczby.
- `levelToes` działa zawsze, gdy postać jest na nogach: but na ziemi leży płasko, a w kroku nadal ląduje pięta i odbijają się palce.
- `turnOverFeet` obraca trafiony tułów nad kostkami, które zostają na miejscu.
- `easeOver` prowadzi postać z ostatnio pokazanej pozy do nowej (klęk, wstawanie, zawrócenie za osłoną, ogłuszenie), staw najwyżej 14 cm na klatkę.

## Koszt

Czas pozowania postaci (7 par biegów, mediana): -10,9% razem, od -19,7% (chód) do -4,2% (klęk). Dodatkowe liczenie stóp z nawiązką zwróciło tańsze przeliczanie kości w `model-rig.ts`. Bez nowych przejść po siatce.

## Na co patrzeć

- Biodra w staniu przesuwają się o tyle, ile but był pod podłogą: zwykle do 2 cm, w postawie pięści do 3,6 cm, a w jednym klipie postoju u Genzo 7 cm. Układ ciała nad biodrami się nie zmienia.
- W klęku nogi liczone są na długościach modelu, więc kolana są o 1-8 cm gdzie indziej niż przed zmianą. To więcej niż 1 cm założony w zleceniu.
- Test `blow-cut` dla kopnięcia z pistoletem ma okno 0,22 s zamiast 0,20 s: stopa ma dalej do podłogi, a prędkość stawu jest ta sama.
- Test `cover-boots` sprawdza teraz płaski but niższej stopy, a wyższej palce na ziemi.
- Za kierownicą, w upadku i w ragdollu `looseToes` oddaje stopy sztywne na goleni, żeby nie został skręt ze stania.
- Poza zakresem: w chodzie, gdy obie stopy są w podporze, but wisi 5-9 cm nad ziemią, bo klipy nóg nie niosą wysokości bioder. Tak było też wcześniej.

## Sprawdzone

- `pnpm gates` zielone, 46 mutacji pada (0.5 i 3 razy dla każdego progu).
- e2e `w3-cover` i `npr-perf` lokalnie: żadna migawka się nie zmieniła. W pierwszym przebiegu `npr-perf` parking P-2 przekroczył limit 90 s przy obciążonej maszynie, a trzy testy po nim nie ruszyły; powtórka tej grupy (10 testów) zielona.

Złoty hash, zapis i symulacja bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

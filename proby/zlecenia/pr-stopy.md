Naprawia: G-2057, G-2058, G-2059, G-2060, G-2061, G-2062, G-2063, G-2065

Buty całej obsady stoją na podłodze, a przejścia między pozami nie szarpią postacią.

## Co było i co jest

| Glitch | Przyczyna | Przed | Po |
| --- | --- | --- | --- |
| G-2061 | stopy modelu sztywne na goleniach, wysokość liczona z pudełkowych butów rigu (kostka 6,2 cm zamiast 12,9 cm u gangera) | but 2-13 cm pod podłogą w staniu, do 5 cm w chodzie | 0,0 cm w staniu; w ruchu zdrowi od -0,4 cm (najniższa postać przy 6 m/s -3,7), ranni od -4,0 cm (na main -10 do -11) |
| G-2057 | wysokość kucania liczona ze skłonem rannego | stopa 87 cm pod ziemią | 0,0 cm |
| G-2058 | trafienie obracało nogi razem z tułowiem, a w drodze na kolano nikt nie stawiał stóp | 21,6 cm pod ziemią | 0,2 cm |
| G-2059 | klip klęku od razu z pełną wagą | staw 113 cm na klatkę | 14 cm |
| G-2060 | biodra klipu liczone od średniej, głowa wzdłuż muru | 13 cm nad ziemią, głowa do 98 stopni od celu | 0,0 cm, 0 stopni |
| G-2062 | zawrócenie zaczynało drugi klip od wagi 0 | staw 124 cm na klatkę | 10,8 cm, próg z obu stron |
| G-2063 | jak G-2058 | 3,5 cm pod ziemią | 0,2 cm |
| G-2065 | pochylenia głowy nic nie pilnowało | mutacja 20 stopni przechodziła | test pada przy 5 stopniach w obie strony |

## Jak

- `soles.ts` czyta podeszwę z siatki buta raz na plik modelu, przy wczytaniu. Co klatkę liczone są tylko liczby.
- `levelToes` działa zawsze, gdy postać jest na nogach: but na ziemi leży płasko, a w kroku nadal ląduje pięta i odbijają się palce.
- W klęku but za kolanem stoi na palcach (`onToes`): kostka zostaje jak w pliku modelu, a `standOnToes` obraca goleń w kolanie, aż but dotknie ziemi. Zgięcie kostki w klęku 0 do 2,5 stopnia, w ogłuszeniu na kolanie do 7. W trakcie klękania i wstawania przejściowo do 48 stopni.
- `turnOverFeet` obraca trafiony tułów nad kostkami, które zostają na miejscu.
- `easeOver` prowadzi postać z ostatnio pokazanej pozy do nowej (klęk, wstawanie, zawrócenie za osłoną, ogłuszenie, początek wyzwania osiłka), staw najwyżej 14 cm na klatkę na rigu; na ubranych modelach w kucaniu i trafieniu rannych do 16,6 cm.

## Koszt

Czas pozowania postaci razem: -7,4% u autora, -5,4% w niezależnej kontroli (6 par biegów, mediana). Sam klęk jest droższy: w kontroli +7,9% u mężczyzny i +6,1% u Seki, ok. 3 µs na postać. Dodatkowe liczenie stóp z nawiązką zwróciło tańsze przeliczanie kości w `model-rig.ts`. Bez nowych przejść po siatce.

## Na co patrzeć

- Biodra w staniu przesuwają się o tyle, ile but był pod podłogą: zwykle do 2 cm, w postawie pięści do 3,6 cm, a w jednym klipie postoju u Genzo 7 cm. Układ ciała nad biodrami się nie zmienia.
- W klęku nogi liczone są na długościach modelu, więc kolana są o 1-8 cm gdzie indziej niż przed zmianą. To więcej niż 1 cm założony w zleceniu.
- Test `blow-cut` dla kopnięcia z pistoletem ma okno 0,22 s zamiast 0,20 s: stopa ma dalej do podłogi, a prędkość stawu jest ta sama.
- Test wysokości kostki w klęku (`crouch-clips`) sprawdza teraz palce na ziemi: dawne 8 cm mogło być spełnione tylko butem w ziemi albo złożoną kostką.
- Po scaleniu z wyzwaniem osiłka (ADR-0125 4b2b2) idzie ono przez to samo `easeCuts`; `taunt.test.ts` bez zmian.
- Test `cover-boots` sprawdza teraz płaski but niższej stopy, a wyższej palce na ziemi.
- Za kierownicą, w upadku i w ragdollu `looseToes` oddaje stopy sztywne na goleni, żeby nie został skręt ze stania.
- Poza zakresem: kolano klęczących wysokich postaci (Kaito) jest ok. 20 cm nad ziemią, bo wysokość kucania wynika z wysokości oczu w symulacji. Tak było też wcześniej.
- W chodzie w kucki kostka zgina się do 59-61 stopni (wcześniej ok. 3, za to but tonął w podłodze). Na zrzutach wygląda naturalnie; wpis do rejestru.
- Poza zakresem: w chodzie, gdy obie stopy są w podporze, but wisi 5-9 cm nad ziemią, bo klipy nóg nie niosą wysokości bioder. Tak było też wcześniej.

## Sprawdzone

- Niezależna kontrola: osiem z ośmiu punktów przyjęte, ok. 3700 układów mierzonych na siatce butów obok main, w żadnym skok stawu nie wzrósł o ponad 10%.
- `pnpm gates` zielone. Z 53 mutacji w `docs/mutacje/stopy.json` padają wszystkie poza jedną, która wydłuża tylko obliczenia. Automatyczne progi (0.5 i 3 razy) też padają.
- Klęk całej obsady mierzony na siatce butów; zbliżenia Seki, Kaito i mężczyzny z szablonu ganger obejrzane w rendererze gry obok main.
- Przed poprawką klęku: e2e `w3-cover` i `npr-perf` lokalnie: żadna migawka się nie zmieniła. W pierwszym przebiegu `npr-perf` parking P-2 przekroczył limit 90 s przy obciążonej maszynie, a trzy testy po nim nie ruszyły; powtórka tej grupy (10 testów) zielona.

Złoty hash, zapis i symulacja bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

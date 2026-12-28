Naprawia: G-2126, G-2101, G-2148

Trzy usterki renderera. Każda ma osobny commit i test, który bez poprawki pada.

## Zmiana
- **Obrys i poświata po utracie kontekstu WebGL (G-2126).** Efekt porzucony, zanim doszedł plik jego shadera, i tak się kompilował i zostawiał program pod swoją nazwą. Następny efekt o tej nazwie brał gotowy program bez źródła, więc po przywróceniu kontekstu nie miał z czego się odbudować. To wyścig przy starcie: raz ginął obrys, raz poświata, raz nic. Porzucony efekt już się nie kompiluje (`effect-sources.ts`, zakładane w `stage.ts` przed silnikiem).
- **Plama latarni ucięta prostą linią (G-2101).** Plama była poziomym kwadratem 24 cm nad stopą słupa, a jezdnia pod górę wychodziła ponad niego. Teraz to arkusz leżący na gruncie albo na pomoście mostu, najrzadszy, który trzyma się gruntu na 6 cm. Na równym zostaje ten sam kwadrat. Na murze i uskoku arkusz idzie poziomo, jak dotąd. Bez nowych przejść, lamp i wywołań rysowania.
- **Przyjazd i odjazd zaparkowanego auta (G-2148).** Każde takie zdarzenie układało i wysyłało bufory całej floty. Bufory mają teraz wolne miejsca: auto, które przyjeżdża, wysyła tylko swoje wierzchołki, a odjeżdżające oddaje miejsce. Całość układa się od nowa po zmianie wyglądów, po wczytaniu zapisu i gdy zabraknie miejsca. Bufory wyszły z `vehicle-fleet.ts` do `vehicle-fleet-buffers.ts`, a lista wolnych miejsc jest w `vertex-room.ts`.

## Liczby
| | przed | po |
|---|---|---|
| kadr po przywróceniu kontekstu, wnętrze, model zastępczy: inne piksele | 8793 (brak obrysu) | 0 |
| plamy latarni ucięte przez grunt, z 1337 w mieście | 678 | 4 |
| klatka przy przyjeździe albo odjeździe auta, 674 auta, mediana (przeglądarka bez GPU) | 1046 ms | 7,9 ms |

Spokojna klatka w tym samym pomiarze trwa 7 do 11 ms. Bufory floty są większe o 1,3% (zapas na osiem aut).

## Do wiadomości
- Cztery plamy, które zostały, leżą na placu Litewskim pod powierzchnią misy podniesioną 32 cm nad grunt, wyżej niż plama.
- Gdy zapas ośmiu miejsc się skończy, jedno auto znów układa całą flotę i ta klatka trwa tyle co dawniej.
- Limit pól klasy `Fleet` w `tools/code-health` spada z 25 do 23.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/lampa-kontekst-flota.json` z progami: 41 z 41. `pnpm gates`: zielone. `e2e/npr-perf`: 17 z 17 lokalnie. Złote hashe, migawki i schemat zapisu bez zmian.

Zrzuty obejrzane: utrata kontekstu we wnętrzu i na Wodopojnej w bezchmurną i deszczową noc, w zwykłym wyglądzie i w `?look=full` (obrys, cienie i odbicia w mokrej jezdni wracają; na ulicy różnią się migające szyldy w tle); latarnie na Wodopojnej i w pięciu innych kadrach; parking z 50 autami przed zmianą i po niej, także po odjeździe i powrocie sześciu z nich.

Nie sprawdzono: prawdziwego telefonu i karty graficznej (pomiary i zrzuty są bez GPU).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

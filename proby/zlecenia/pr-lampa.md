Naprawia: G-2126, G-2101, G-2148

Trzy usterki renderera. Każda ma osobny commit i test, który bez poprawki pada.

## Zmiana
- **Obrys i poświata po utracie kontekstu WebGL (G-2126).** Efekt porzucony, zanim doszedł plik jego shadera, i tak się kompilował i zostawiał program pod swoją nazwą. Następny efekt o tej nazwie brał gotowy program bez źródła, więc po przywróceniu kontekstu nie miał z czego się odbudować. To wyścig przy starcie: raz ginął obrys, raz poświata, raz nic. Porzucony efekt już się nie kompiluje (`effect-sources.ts`, zakładane w `stage.ts` przed silnikiem).
- **Plama latarni ucięta prostą linią (G-2101).** Plama była poziomym kwadratem 24 cm nad stopą słupa, a jezdnia pod górę wychodziła ponad niego. Teraz to arkusz leżący na gruncie albo na pomoście mostu, najrzadszy, który trzyma się gruntu na 6 cm. Na równym zostaje ten sam kwadrat. Na murze i uskoku arkusz idzie poziomo, jak dotąd. Bez nowych przejść, lamp i wywołań rysowania, ale siatka poświat ma o 56 tys. trójkątów więcej (cała scena: 5,98 i 6,04 mln, czyli o 1%).
- **Przebudowa poświat (G-2101).** Siatka wszystkich lamp składa się od nowa, gdy dochodzi albo znika blok mebli ulicznych. Z plamami na gruncie trwało to kilka razy dłużej niż przedtem, bo za każdym razem planowała się każda lampa. Teraz lampa ma gotowe wierzchołki, dopóki stoi, a planują się tylko te, które doszły (`halo-parts.ts`).
- **Przyjazd i odjazd zaparkowanego auta (G-2148).** Każde takie zdarzenie układało i wysyłało bufory całej floty. Bufory mają teraz wolne miejsca: auto, które przyjeżdża, wysyła tylko swoje wierzchołki, a odjeżdżające oddaje miejsce. Całość układa się od nowa po zmianie wyglądów, po wczytaniu zapisu i gdy zabraknie miejsca. Bufory wyszły z `vehicle-fleet.ts` do `vehicle-fleet-buffers.ts`, a lista wolnych miejsc jest w `vertex-room.ts`.

## Liczby
| | przed | po |
|---|---|---|
| kadr po przywróceniu kontekstu, wnętrze, model zastępczy: inne piksele | 8793 (brak obrysu) | 0 |
| plamy latarni ucięte przez grunt, z 1337 w mieście | 678 | 4 |
| klatka przy przyjeździe albo odjeździe auta, 674 auta, mediana (przeglądarka bez GPU) | 1046 ms | 7,9 ms |

Koszt poświat, sam czas JS w przeglądarce bez GPU. „Plama na gruncie” to pierwsza wersja tej zmiany, bez gotowych wierzchołków:

| | przed | plama na gruncie | po |
|---|---|---|---|
| przebudowa tych samych bloków, mediana z 15 | 5,7 ms | 39,6 ms | 6,4 ms |
| przejazd (466; 232) do (1010; 280), 11 zdarzeń, poświaty: mediana / suma | 6,5 / 85 ms | 39,1 / 494 ms | 4,2 / 85 ms |
| ten sam przejazd, cały `StreetProps.flush`: mediana / suma | 12,1 / 202 ms | 50,4 / 626 ms | 10,9 / 192 ms |
| start gry, obie budowy razem | 18 ms | 347 ms | 284 ms |
| siatka `props-halo`: wierzchołki / trójkąty | 11,4 / 5,7 tys. | 48,8 / 61,6 tys. | 48,8 / 61,6 tys. |

Pomiary na maszynie dzielonej z innymi pracami, po jednym przebiegu na wersję; „przed” miało dwa i w tabeli jest szybszy. Na starcie liczą się arkusze wszystkich lamp naraz, za ekranem ładowania. Pojedyncze budowy w przejeździe sięgały 24,6 ms (przed zmianą 11,9 ms).

Spokojna klatka w pomiarze aut trwa 7 do 11 ms. Bufory floty są większe o 1,3% (zapas na osiem aut).

## Do wiadomości
- Cztery plamy, które zostały, leżą na placu Litewskim pod powierzchnią misy podniesioną 32 cm nad grunt, wyżej niż plama. Dwie z nich (`lamp-modern-pole` przy -17,7; 56,9 i -18,9; 58,1) przed zmianą nie były ucięte: tracą 6% i 4% światła, a na zrzucie krawędzi nie widać.
- Commit 81e707deb ma jeden czerwony przypadek testu, naprawiony w d79b313dd. `git bisect` może się na nim zatrzymać.
- Lampa, pod którą później pojawi się pomost mostu, nie policzy swojej plamy od nowa. W dzisiejszym mieście niezależna kontrola nie znalazła takiego miejsca.
- Gdy zapas ośmiu miejsc się skończy, jedno auto znów układa całą flotę i ta klatka trwa tyle co dawniej.
- Limit pól klasy `Fleet` w `tools/code-health` spada z 25 do 23.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/lampa-kontekst-flota.json` z progami: 48 z 48, a do tego jedna dopisana po kontroli (latarnia na słupie gaśnie), sprawdzona lokalnie. `pnpm gates`: zielone. `e2e/npr-perf`: 17 z 17 lokalnie. Złote hashe, migawki i schemat zapisu bez zmian.

Zrzuty obejrzane: utrata kontekstu we wnętrzu i na Wodopojnej w bezchmurną i deszczową noc, w zwykłym wyglądzie i w `?look=full` (obrys, cienie i odbicia w mokrej jezdni wracają; na ulicy różnią się migające szyldy w tle); latarnie na Wodopojnej i w pięciu innych kadrach; parking z 50 autami przed zmianą i po niej, także po odjeździe i powrocie sześciu z nich. Zrzuty powstały przed przyspieszeniem przebudowy poświat; siatka poświat całego miasta była po nim bajt w bajt taka sama (porównanie w Node na b250c1e88; późniejszy commit zmienia tylko to, które lampy liczą się od nowa).

Nie sprawdzono: prawdziwego telefonu i karty graficznej (pomiary i zrzuty są bez GPU).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

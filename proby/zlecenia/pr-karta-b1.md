Auta w mieście wysyłają na kartę graficzną tylko to, co widać (ADR-0079 B1, G-2103). Obraz się nie zmienia, a na Krakowskim Przedmieściu karta dostaje o 5,1 mln trójkątów na klatkę mniej.

## Po co
Pomiar telefonu z 26.12 pokazał, że klatkę trzyma karta graficzna. Wspólna siatka zaparkowanych aut ma 1,654 mln trójkątów. 1,648 mln z nich to auta niewidoczne, złożone w punkt, a karta i tak przerabiała je trzy razy: w buforze geometrii, w obrazie i w poświacie.

| Trójkąty na klatkę (20:00, deszcz, 806x271) | przed | po | wywołania |
|---|---|---|---|
| Krakowskie | 11,41 mln | 6,29 mln | bez zmian (570–571) |
| dach | 11,13 mln | 6,02 mln | bez zmian (193–194) |
| Rynek | 5,27 mln | 5,27 mln | 385 |
| `phone-low` | 1,33 mln | 1,33 mln | 185 |

Na Rynku i w `phone-low` tych aut nie ma w kadrze, więc nic się tam nie zmienia. Różnica jednego wywołania zdarza się też między dwoma biegami main.

## Co się zmienia
- **`shown-triangles.ts`, `vehicle-fleet.ts`:** lista trójkątów pokazanych aut idzie do istniejącego bufora, tylko gdy któreś auto zmieni wersję. Ta sama klasa rysuje auta jadące, więc poprawka obejmuje obie siatki.
- **`?koszt=karta`:** w miejscu podwójnej liczby pikseli są dwa okna.
  - „Bufor geometrii stoi”: oddziela drugie rysowanie miasta od przebiegów kreski.
  - „Meble tylko w kadrze”, trzy razy w biegu: wycina z siatek mebli kafle 64 m spoza kadru, więc bez zmiany obrazu mówi, ile najwyżej dałyby kafle.
- **Ekran wyniku** zaczyna się od odpowiedzi, żeby zmieściły się na jednym zrzucie. Bieg: 17 okien, 4 min 41 s.
- **`?koszt=karta,ulica`** mierzy na Krakowskim zamiast na Rynku.
- **Plan i ADR-0079:** koszt według rodzaju i odległości, wynik czterech dróg, warunki dla kafli mebli (B2).

## Dowód
- **Ten sam obraz:** ta sama zamrożona klatka z nową listą i ze wszystkimi trójkątami jak dawniej, na Krakowskim, dachu i w zatoce z autami, o 13:00 i 22:00, dziś i w `?look=full`, oraz na Rynku o 13:00 dziś. 0 pikseli ponad próg 0,2. Wyjątek to Krakowskie w `full` w dzień: 4–12 pikseli, tyle co dwa zdjęcia bez żadnej zmiany.
- **Te same auta:** pokazane trójkąty zaparkowanych aut mają te same pozycje i kolory co na main, co do bitu.
- **Osobne uruchomienia main i tej gałęzi** różnią się o tyle, o ile różnią się dwa uruchomienia main, poza nocą. Na dachu, na Rynku i w zatoce w nocy było więcej (np. dach 322–595 pikseli przy 246–270 między biegami main), dlatego rozstrzyga porównanie w jednej klatce.
- **Podmiana listy:** marsz 210 m przy 712 autach, w Node: najdłużej 3,5 ms, średnio 0,06 ms. Sposób z próby na tej samej trasie: 6,8 i 0,23 ms. Przez Podwale i Podzamcze, przy dużych parkingach, lista rośnie do 271 tys. trójkątów: średnio 0,54 ms, 99% podmian do 1,7 ms, pojedyncze do ok. 17 ms (z próby: 5,7, 22 i 114 ms).
- **Testy:** każde pokazane auto jest na liście, niepokazanego nie ma, także przy zbliżeniu, kradzieży i po wczytaniu zapisu. 39 z 39 mutacji pada; jedna z 12 mutacji niezależnej kontroli przechodziła, więc doszedł test kafla za dalekim rogiem kadru.
- **Pomiar w grze:** oba adresy przechodzą do końca. W oknach „bufor stoi” i „meble w kadrze” obraz jest ten sam, a trójkątów mniej (Rynek 5,08 → 3,30 mln, Krakowskie 6,14 → 4,64 mln).

## Czego nie sprawdzono
- Telefonu ani milisekund na prawdziwej karcie.
- Okna „odczyt”, „3 klatki w locie”, „pytanie na początku” i „równe 30” idą teraz jedno po drugim bez okna bazowego pomiędzy. Gdy telefon nagle zwolni w tym odcinku, różnica pójdzie na ich konto.
- Aut widocznych z bliska w miejscu `,ulica`: na tym odcinku są w zasięgu rysowania, ale stoją za domami.

## Do decyzji
Limit trójkątów `phone-low` (1,47 mln) ma 11% zapasu, ale nie dzięki temu PR-owi. Można go obniżyć do 1,40 mln.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

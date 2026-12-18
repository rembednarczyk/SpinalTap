# Przegląd kierunku gry (1.12)

Pytanie użytkownika 1.12: „spójrz holistycznie na rozwój gry i oceń, czy idziemy w dobrym kierunku, jakie są słabe punkty, co należy przeplanować od nowa”. Odpowiedź użytkownika na ocenę: „zgadzam się z kierunkiem”. Decyzje z tego przeglądu są w [decyzje.md](../decyzje.md) („Przegląd planu (1.12)”), nowa sekcja „Następne” w [backlog.md](../backlog.md).

Dane z main 1.12 (przed południem). Gry nie uruchamiano: ocena dotyczy kierunku pracy, nie odczucia z grania.

## Stan

- Kamienie M0–M2 zrobione, M3 prawie domknięty (akt III z epilogiem; zostaje wnętrze Kaplicy). Gra jest przechodnia od startu do zakończenia.
- Fundament: determinizm, porty, ok. 1100 plików testów, zapadki w CI, 113 ADR-ów. Tempo: 169 scalonych PR-ów od 28.11 do 1.12.
- Lublin z danych (OSM, NMT, ortofoto, BDOT10k) ma dojrzały potok importu z kontrolą jakości.

## Słabe punkty (pomiar)

1. **Rejestr glitchy rośnie mimo szybkiego zamykania.** Od 28.11: 53 zamknięte, 80 nowych (G-991…G-1070); otwartych 352 → 375. 303 z 375 to S4; 165 ma pakiet właściciela `tools` (import mapy), ok. 164 dotyczy krawężników, słupków, schodów, rekwizytów i terenu. Zgłoszenia pochodzą głównie ze skanów i przeglądów, więc rejestr mierzy to, co wykrywają narzędzia, nie to, co odczuwa gracz. Przykład z 1.12: 4 łańcuchy słupków (G-1056) to 2 PR-y, 3 agentów i ponad 2 godziny, w tym naprawa AI ucieczki odsłonięta zmianą mapy (G-1069).
2. **Koszt procesu.** Z 765 commitów od 15.11: 197 `docs` i ok. 145 rejestrów, backlogu i glitchy, czyli około jednej trzeciej pracy to dokumentacja procesu. Przy zmianach S4 obieg (rejestr, kurator, weryfikator, dopiski) często kosztuje więcej niż poprawka.
3. **Backlog bez priorytetu.** „Następne” miało 39 pozycji, najstarsza z 31.10, 9 z 15.11. „Animacje ruchu” mają od 12.11 status pierwszego priorytetu użytkownika i nie są zaczęte. Agenci biorą to, co najbliżej (glitche ze skanów).
4. **Mało pracy w treść i odczucie gry.** M4 („skala treści i polish”) nie ma mierzalnego celu. Treść narracji to ok. 20 plików ink na język; zadania poboczne po etapie 0–1. Glitchy z walki i rozgrywki jest 24, bo nikt ich systematycznie nie szuka: nie ma regularnej sesji gry przez człowieka.
5. **AI ucieczki i tłumu jest kruche.** Stos heurystyk strojony przez kilkanaście glitchy (G-317, G-326, G-338, G-343, G-928, G-980, G-1069, G-1070); testy na progu, zmiana kilku słupków na mapie je przewraca. Każda łatka dokłada regułę.
6. **Decyzje użytkownika blokują pracę.** Czekały 4 sprawy (G-1063, postacie jako osłona, test Ruskiej, G-1067); od G-1063 zależy etap 2b2 ADR-0111.

## Decyzje (przyjęte 1.12)

- **A. M4 jako doświadczenie gracza.** Cel: „pierwsze 2 godziny gry dopracowane”, czyli trasa przez akt I z 2–3 zadaniami pobocznymi, opisana jako scenariusz sesji gry. Prace wybierane według tego, czy poprawiają tę trasę.
- **B. Backlog z limitem.** „Następne” ma najwyżej 5 pozycji; reszta w „Później” do czasu, aż pozycja z „Następne” się zamknie albo użytkownik ją podmieni. Pętla agentów bierze pracę tylko z „Następne”, z rejestru w ramach budżetu C i z PR-ów w toku.
- **C. Glitche S4 z mapy: budżet i kryterium widoczności.** Najwyżej ok. 20% pracy (np. jedna na pięć rund pętli). Kryterium priorytetu: gracz widzi albo odczuwa to z ulicy w zwykłej grze. Zapadki skanu dalej pilnują, żeby nowych miejsc nie przybywało, ale nie każde miejsce ze skanu dostaje własny wpis G i własny PR: poprawki S4 hurtem, kilka miejsc w jednym PR. S3 i wyżej oraz wszystko, co zgłasza użytkownik, bez zmian.
- **D. AI ucieczki na mapie bezpieczeństwa.** Szkic [ADR-0113](../adr/archiwum/0113-ucieczka-po-mapie-bezpieczenstwa.md): przechodzień schodzi po mapie bezpieczeństwa (Dijkstra maps, Brogue), a sondy zostają tylko do omijania przeszkód z bliska. G-1070 (w naprawie 1.12) to ostatnia łatka starych reguł.
- **E. Lżejszy proces.** Weryfikator i kurator tylko przy zmianach ryzykownych (symulacja, renderer, ruch, zapis) albo widocznie zmieniających mapę. Wpisy rejestru i dopiski w tym samym commicie co poprawka. Nieaktualne wpisy rejestru sprzątane od razu (1.12: G-053, G-063, scalone 23–24.11).
- **F. Sesja gry użytkownika.** Co tydzień ok. 30 minut gry z listą odczuć; lista trafia do backlogu jako wejście do priorytetów. Orkiestrator przypomina o niej w raporcie.

## Nowe „Następne” (kolejność)

1. Animacje ruchu: chód w bok i w poprzek, chód w kucki (decyzja 12.11, pierwszy priorytet).
2. Trasa „pierwsze 2 godziny”: scenariusz sesji przez akt I i 2–3 zadania poboczne z planu `docs/plany/zadania-poboczne.md`, potem poprawki według niego.
3. AI ucieczki na mapie bezpieczeństwa (ADR-0113).
4. Pogoda etap 3: wpływ na rozgrywkę (ADR-0112).
5. Testy i CI: pozostałe pozycje przeglądu testów na krawędzi ziarna z 30.11 i czasy jobów CI blisko limitów.

Plac przed Centrum Kultury (ADR-0111, etap 2b2 i 3) wraca do „Następne” po decyzji G-1063. Pozostałe pozycje dawnego „Następne” są w „Później” bez zmian treści.

**Korekta 1.12 (po południu).** Animacje ruchu są w main od ADR-0090 (17.11); punkt 3 oceny opierał się na nieaktualnym wpisie backlogu. Decyzja użytkownika: „Następne” ma 4 pozycje, trasa „pierwsze 2 godziny” jest pierwsza.

# ADR-0117: Generator scen w metrze: scenki jako storylety wybierane regułami do faktów przejazdu

Status: Przyjęty (5.12, decyzja użytkownika „Generator scen w metrze” w `docs/decyzje.md`: teksty i obsada, długość przejazdu bez zmian, bez wyborów gracza). Dotyczy ADR-0032 (fala 2), ADR-0034 (metro), ADR-0035 (pule knotów), ADR-0036 (scena wagonu), ADR-0040 (czynności postaci), ADR-0042 (stacje w Lublinie), ADR-0046 (testy), ADR-0056 (języki), ADR-0070 (reputacja), ADR-0112 (pogoda). Stan kodu: `origin/main` b1b5727a.

## Kontekst

Przejazd metrem trwa 7, 9 albo 11 s (5 s plus 2 s za przystanek, ADR-0034) na jednej linii: Plac Litewski (`shinsekai`), Brama Krakowska (`kanal`), Plac Zamkowy (`targ`), Nabrzeże Bystrzycy (`doki`). Dziś `createKnotPool(lines, "metro_ride_", domain)` daje po kolei jedną z 10 stałych scenek `metro_ride_<n>` (`packages/narrative/ink/{en,pl}/metro.ink`), bez związku z trasą, porą, pogodą, aktem, reputacją i czynami gracza. Skutki widoczne dla gracza:
- głośnik zapowiada stację spoza trasy (scenki 1–4 mają zapowiedź jednej, stałej stacji);
- plotka o „dziewczynie z wraku, co wybiła Hebi spod myjni” pada przed zadaniem z kurierem Hebi;
- „ostatni pociąg tej nocy” pada w południe;
- `MetroController.showRide` dzieli przejazd po równo między linie, więc dwie linie po ok. 130 znaków dostają po 3,5 s, za mało na przeczytanie;
- pasażerowie w wagonie (`ridersFor(from, to)` w `engine/renderer/metro-plan.ts`) są stali dla trasy i niezwiązani z tymi, którzy mówią.

Użytkownik (5.12): „napisać generator scen podczas przejazdu w metro, póki co jest dosyć generycznie”. Odpowiedzi: teksty i obsada (scenki dobierane do trasy, pory, pogody, aktu, reputacji i czynów gracza, zapowiedzi prawdziwych przystanków, w wagonie ci, którzy mówią); długość bez zmian (7–11 s, generator dopasowuje scenę do długości); bez wyborów gracza.

## Wzorce i różnice

- **Reguły do faktów** (Elan Ruskin, Valve, GDC 2012, „AI-driven Dynamic Dialog through Fuzzy Pattern Matching”, dialogi Left 4 Dead 2): zapytanie to zbiór faktów o chwili, reguła to lista kryteriów i odpowiedź, wygrywa najbardziej szczegółowa pasująca reguła (najwięcej spełnionych kryteriów), remis rozstrzyga los, a pamięć tego, co już padło, wraca jako fakt i wyklucza powtórki.
  - Różnica: reguły są danymi TS obok plików ink (`packages/narrative/src/metro-scenes.ts`), z typowanymi kryteriami (pora, pogoda, flagi, stopnie reputacji), a nie osobną bazą z tekstowymi parami klucz–wartość. Typy łapią literówkę w kluczu przy kompilacji, a test sprawdza, że knot reguły istnieje w obu językach.
  - Różnica: remis rozstrzyga ziarno przejazdu (`seedHash(ziarno gry, tick odjazdu)`), nie `Math.random`. Ta sama gra, ta sama chwila i ta sama pamięć dają tę samą scenę.
  - Różnica: kryterium czasu. Reguła podaje najkrótszy przejazd, w którym scenka się mieści (`minRide` 7, 9 albo 11 s). Ruskin go nie ma, bo jego linie nie mają twardego okna.
  - Różnica: pamięć użytych jest oknem ostatnich `METRO_SCENE_MEMORY` scenek, nie stałymi faktami „już powiedziane”. Pula jest mała, a przejazdów w grze wiele, więc scenka wraca po kilku innych. Gdy wszystkie pasujące są w oknie, wygrywa ta użyta najdawniej.
- **Storylety** (Emily Short, „Storylets: You Want Them”, 2019; quality-based narrative z Fallen London i StoryNexus): scenka to samodzielny kawałek treści z warunkami dostępności opisanymi stanem gry (jakości), wybierany z talii, a nie pozycja w drzewie. Short dzieli wybór storyletów na oparty na jakościach (gracz widzi dostępne i wybiera) i na wyrazistości (salience: system wybiera najlepiej pasujący). Nasz wybór jest wyrazistością w wersji Ruskina, bo gracz nie wybiera (decyzja użytkownika). Różnica: storylet nie zmienia stanu gry (knot nie wysyła komend, jak dziś pule ADR-0035), więc jakości tylko czytamy.
- **Czas czytania napisów** (Netflix Timed Text Style Guide, angielski, programy dla dorosłych: do 20 znaków na sekundę, najkrótszy napis 5/6 s): linia potrzebuje `max(1 s, znaki / 20)`. Różnica: najkrótszy czas zaokrąglony do 1 s, nazwy mówiącego nie liczymy.

## Decyzja

### 1. Fakty przejazdu (`core`, `world/metro-scene.ts`; liczone w `app`)
`MetroRideFacts` to zapytanie w chwili odjazdu:
- trasa: `from`, `to`, przystanki po drodze w kolejności jazdy (`stops`, bez `from`, z `to`) i kierunek (`east` w stronę Nabrzeża, `west` w stronę Placu Litewskiego); `seconds` przejazdu;
- pora: godzina gry (`hour`) i faza dnia (`DayPhase`);
- pogoda w chwili odjazdu (`WeatherId`, ta sama, którą widzi gracz, także wymuszona w debugu);
- akt (1–3, po flagach zakończeń aktów) i flagi domeny (w tym `killed:<tag>`, `act1_ending`, `metro_pass`);
- stopnie reputacji każdej frakcji (`ReputationTier`), poziom heat, rodzaj zlecenia w toku albo `null`, liczba ukończonych zleceń, przepustka metra.

App liczy fakty z `DomainState` (`app/src/controllers/metro-scenes.ts`); ink i UI nie znają `sim`. `core` trzyma typy, kryteria i wybór (czyste funkcje), `narrative` tabelę reguł, `app` liczenie faktów, rozkład linii w czasie i pamięć użytych.

### 2. Reguły (`MetroSceneRule`)
Reguła ma knot, `minRide` i kryteria `when` (wszystkie opcjonalne, każde obecne to jedno kryterium szczegółowości): `to`, `from`, `via` (którykolwiek z przystanków trasy łącznie z `from`), `direction`, `phase`, `hours` (przedział godzin z przejściem przez północ), `weather`, `act`, `flags` (każda ustawiona; każda flaga liczy się osobno), `without` (żadna ustawiona), `rep` (stopnie per frakcja; każda frakcja osobno), `heat` (`min`, `max`), `contract` (`true`, `false` albo lista rodzajów), `minContracts`, `pass`. Szczegółowość to liczba kryteriów, jak u Ruskina.

### 3. Wybór (`pickMetroScene`)
Kandydaci: reguły, których kryteria pasują i których `minRide` mieści się w przejeździe. Bez tych z okna pamięci (`METRO_SCENE_MEMORY` = 4 w etapie 1); gdy zostaje pusto, kandydaci z okna, z wyborem najdawniej użytej. Z kandydatów zostają najszczegółowsi, a remis rozstrzyga `seedHash(ziarno przejazdu) % n`. Gdy nic nie pasuje, przejazd ma same zapowiedzi.

### 4. Przebieg sceny
- Zapowiedź głośnika to osobny knot na stację, `metro_stop_<id>` (JP i język gracza: „Tsugi wa Plac Zamkowy. Next stop: Plac Zamkowy.”). Przejazd zapowiada tylko swoje przystanki, w kierunku jazdy. Zapowiedzi stacji wyszły ze scenek 1–4; ich linie pasażerów zostały, z regułą stacji docelowej. Linie głośnika w scenkach (opóźnienie przez kota, ostatni pociąg, przepustka Tessen) nie wymieniają stacji (test).
- Kolejność: pierwsza zapowiedź (najbliższy przystanek), scenka, pozostałe zapowiedzi do stacji docelowej. Zapowiedź stacji docelowej jest zawsze; pośrednie wypadają od ostatniej, gdy się nie mieszczą.
- Linia trwa `max(1 s, znaki / 20)`. Zapas czasu rozkłada się proporcjonalnie na linie, ostatnia kończy się z przyjazdem. Czego nie da się zmieścić, nie wchodzi. Test w `narrative` sprawdza, że każda scenka razem z najdłuższą zapowiedzią stacji docelowej mieści się w swoim `minRide` po angielsku i po polsku, więc wybór nie zależy od języka.
- Długość: scenka na 7 s ma 1–2 krótkie linie (do ok. 70 znaków razem), na 9 s do ok. 110 znaków, na 11 s 3–4 linie do ok. 150 znaków.

### 5. Ziarno i pamięć
Ziarno przejazdu to `seedHash(ziarno gry, tick odjazdu)`, gdzie tick odjazdu to `arriveTick − round(sekundy · SIM_HZ)` z przejazdu w domenie, więc przejazd wczytany w wagonie ma to samo ziarno. Pamięć użytych żyje w `app` (`MetroScenes`), poza zapisem: zapis zostaje w v54 (etap 3 ADR-0116 planuje v55). Po restarcie strony okno jest puste, więc scenka może wrócić wcześniej niż po czterech przejazdach; to nieszkodliwe, a pole zapisu i migracja kosztowałyby więcej niż powtórka. Nowa gra i wczytanie w tej samej karcie też zaczynają z pustym oknem (`MetroController.reset` woła `MetroScenes.forget`), więc pierwsza scenka gry nie zależy od tego, co grało wcześniej w karcie. Przejazd wczytany w wagonie może dostać inną scenkę niż przed zapisem (inne okno pamięci, zegar przesunięty o sekundy przejazdu).

### 6. Obsada (etap 2, kontrakt)
- Reguła dostaje `cast`: role mówiących (kod mówiącego ink, archetyp i czynność ADR-0040). Archetypy: matka z dzieckiem, doker Tessen, ganger Hebi, korpo Kagami, staruszka, student, grajek, kaznodzieja, zmęczony nocny pracownik. Czynności: siedzi, stoi przy drzwiach, telefon, śpi.
- `MetroRideView` (core, `world/wave2.ts`, kontrakt `RenderPort.setMetroRide`) dostaje opcjonalne `cast: readonly MetroRider[]` (archetyp, czynność, miejsce w wagonie z listy miejsc). App składa obsadę: mówiący scenki plus 0–2 statystów z pory (noc pusto, ranek tłok), deterministycznie z ziarna przejazdu. Engine tylko stawia obsadę; `ridersFor` zostaje jako zapas, gdy obsady brak (stary zapis, test bez app).
- Przy okazji G-1119 (pasażerowie bez broni w pozie z dobytą bronią): obsada stoi w pozach bez broni, osobny commit z testem planu wagonu.
- Test sesji bez renderera: odjazd przekazuje do fałszywego `RenderPort` obsadę zawierającą każdego mówiącego scenki.

### 7. Treść (etap 2)
Co najmniej 30 scenek w ink en i pl (polski świadomie): pora (noc, ranek), pogoda (ulewa, smog), czyny gracza po flagach (kurier Hebi, zakończenia aktów, wysoka i niska reputacja, heat), trasa (Nabrzeże i Tessen, Targ na Placu Zamkowym, Stare Miasto przy Bramie Krakowskiej), reklamy frakcji. Okno pamięci rośnie do 6.

## Etapy
1. **Etap 1 (ten PR):** ADR, fakty, zapowiedzi `metro_stop_<id>`, reguły i wybór, rozkład linii w czasie, dotychczasowe 10 scenek z regułami (skrócone tam, gdzie nie mieściły się w czasie czytania), testy.
2. **Etap 2:** obsada (`cast` w regułach, `MetroRideView.cast`, engine stawia obsadę), G-1119 osobnym commitem, nowe scenki do co najmniej 30, test sesji z obsadą.

## Testy (ADR-0046)
- `core`: kryteria i szczegółowość, wybór z remisem z ziarna, okno pamięci, przejście godzin przez północ.
- `narrative`: każda reguła wskazuje knot istniejący w en i pl, bez wyborów; każda stacja ma zapowiedź, która wymienia tylko siebie; każda scenka z najdłuższą zapowiedzią mieści się w `minRide` w obu językach; linie głośnika w scenkach nie wymieniają stacji.
- `app`: dla wszystkich par stacji w obu kierunkach zapowiedzi wymieniają tylko przystanki trasy; plotka o kurierze nie pada przed `killed:hebi_courier`; scenka nocna nie pada w dzień; dwa generatory z tym samym ziarnem dają te same sceny, a kolejne przejazdy nie powtarzają scenki w oknie pamięci; linie mieszczą się w czasie przejazdu.

## Konsekwencje
- Bez zmiany zapisu, symulacji i złotych hashy (metro nie jest w przebiegu podłogi).
- Nowa scenka to knot w obu plikach ink i wiersz w `METRO_SCENES`; numeracja knotów przestaje mieć znaczenie (`createKnotPool` zostaje dla radia).
- Polski katalog ink zmieniony świadomie: zapowiedzi stacji wyszły ze scenek do `metro_stop_<id>`, za długie linie skrócone.

## Wykonanie (etap 1, 5.12)
- `core/world/metro-scene.ts`: fakty, kryteria, szczegółowość, `pickMetroScene`, `metroRoute`, `readSeconds`; `narrative/src/metro-scenes.ts`: `METRO_SCENES` i `metroStopKnot`; `app/controllers/metro-scenes.ts` (`MetroScenes`: fakty z domeny, ziarno, okno pamięci) i `app/presenters/metro-ride-lines.ts` (`planRideLines`, `lineAt`). `MetroController` bierze skrypt przejazdu zamiast puli `metro_ride_`.
- Zapowiedzi (20 znaków/s, z „Tsugi wa … Next stop: …”): od 2,35 s (Plac Zamkowy, en) do 3,25 s (Nabrzeże Bystrzycy, pl). Na scenkę zostaje w 7 s ok. 3,75 s, w 9 s ok. 5,75 s, w 11 s ok. 7,75 s.
- Reguły dziesięciu scenek: stacja docelowa (1 Plac Litewski, 2 Brama Krakowska, 4 Nabrzeże), trasa przez Nabrzeże (3), deszcz (7), `killed:hebi_courier` (9), godziny 23–4 (10), bez warunków (5, 6, 8). Na 7 s pasują 1, 2 i 8, reszta na 9 s i dłużej. Linie skrócone w obu językach (np. scenka 7 z ok. 260 do ok. 115 znaków).
- Krótkie scenki 11–16 (przegląd #1411): z dziesięcioma trasy 7 s miały 1–2 pasujące scenki (kot na torach w kółko), a okno pamięci nie działało. Sześć nowych na 7 s (59–76 znaków): cztery bez warunków (drzwi z kopa, babcia z kurą pod reklamą chromowanych oczu, Kagami Kredyt pod zastaw nerki, wąż Hebi na szyi), targ pod Zamkiem do Placu Zamkowego, trójoka ryba z Bystrzycy do Nabrzeża. Każda para stacji w obu kierunkach ma bez flag, o każdej godzinie i przy każdej pogodzie co najmniej 6 scenek do wyboru (więcej niż okno 4); test jedzie każdą parą po kolei i sprawdza, że scenka nie wraca w oknie.
- Przykład (Plac Litewski → Nabrzeże, 0:00, en): 0,00 s zapowiedź Bramy Krakowskiej, 2,84 s „Mom, why is that man sleeping standing up?”, 5,10 s „He works for Tessen, sweetie. That's how they rest.”, 7,83 s zapowiedź Nabrzeża (Plac Zamkowy wypadł, bo się nie mieścił).

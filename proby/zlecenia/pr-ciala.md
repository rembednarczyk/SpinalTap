Naprawia: G-1152, G-1153, G-481, G-1301, G-2155, G-2160

Zabici leżą na ziemi, a nie w niej, w ścianie ani w powietrzu, stopy nie jadą po ziemi w upadku, a broń leży tam, gdzie powinna. Zmiana dotyczy tylko `packages/engine`; symulacja, zapis i złote hashe bez zmian. **G-1169 jest naprawiony częściowo**, zob. niżej.

| Wpis | Przed | Po |
| --- | --- | --- |
| G-2155 najniższy punkt goleni i buta (Mori) | 17 cm pod ziemią | ok. 3 cm |
| G-2160 dłoń w spodniach, chód Moriego, 30/60/120 kl./s | 23 / 77 / 77 mm | 0 / 3,6 / 3,8 mm |
| G-1153 przesuw stopy podparcia, śmierć na stojąco | 0,09–0,41 m | do 0,05 m |
| G-1153 przesuw w biegu i chodzie | do 0,74 m | do 0,17 m |
| G-1152 najdalej za ścianą na końcu upadku | 1,32 m | 0 tam, gdzie ciało się mieści |
| G-481 ciało zabitego 2 m nad ulicą | 2 m | na chodniku |

## Przyczyny i zmiany
- **G-2155:** klip obniżał biodra o stałą liczbę metrów dla nogi 0,86 m, a cywile mają krótsze nogi. Wysokość bioder zależy teraz od nogi, a golenie i buty kładą się na ziemi. Sprawdzone na sześciu postaciach.
- **G-2160:** przejście z pozy sprzed śmierci do klipu prowadziło rękę przez udo. Ręka umierającego omija je teraz; ruch rąk żywych bez zmian.
- **G-1153:** droga bioder była skrócona do 0,5 m, a stopy jechały za biodrami. Stopa stoi teraz tak długo, jak klip na niej stoi. Test G-2071 mierzył zanik dawnej pozy także na kolanach i kostkach, czyli żądał tego ślizgu; te stawy są z niego wyjęte i pilnuje ich `death-feet.test.ts`.
- **G-1152:** `layBody` przyjmuje opis miejsca zajmowanego przez ciało, dla upadku liczony z klatek klipu. Ciało obraca się w trakcie upadku o najmniejszy wystarczający kąt, a potem w razie potrzeby odsuwa. Krawędź dachu liczy się jak ściana. Sprawdzone: ściana, róg, wnęka, ściana 4 cm, auto (jako bryła), słupek, dach.
- **G-481:** ciało spada z przyspieszeniem ziemskim na pierwsze podłoże pod sobą (ulica, dach, kładka).
- **G-1301:** broń z kabury zostaje przy niej, ciało w kryjówce nie zabiera broni leżącej gdzie indziej, broń nie leci za krawędź dachu, a pudełko sprzed wczytania modeli dostaje model.
- **G-1169 (częściowo):** po powrocie kawałka mapy i po wczytaniu gry na tej samej stronie zwłoki leżą dokładnie tak, jak leżały (pamięć 64 ciał). Po otwarciu strony od nowa leżą w ostatniej klatce klipu „Death”, także te z obezwładnienia i trafione z tyłu. Zapis zna przyczynę śmierci, ale `Transform` jej nie niesie. Dokończenie wymaga nowego pola w kontrakcie.

## Znane ograniczenia
- Dłoń wyrzucona przy trafieniu w głowę bywa za ścianą do 0,33 m przez ok. 0,35 s, zanim ciało się obróci.
- W miejscu węższym niż ciało (róg 0,35 m, wnęka szerokości 0,9 m) zostaje do ok. 0,2 m kończyny w ścianie.
- Przy ścianie tuż za plecami ciało obraca się w upadku nawet o 180 stopni.
- Zabity, gdy już leżał powalony ciosem, nie jest odsuwany od ścian.
- Ciało na ziemi jest tylko w obrazie: byt zabitego w skoku zostaje w symulacji na wysokości śmierci, więc podnoszenie go liczy się stamtąd.

## Koszt
Leżące ciało nic nie liczy co klatkę (0,003 ms przed i po). Dwanaście osób zabitych naraz, NullEngine, ta maszyna pod obciążeniem: średnia klatka upadku 0,1 ms przed, 0,3–0,7 ms po. Ścian szukają najwyżej dwa ciała na klatkę: ok. 200 promieni na klatkę w otwartym miejscu, do ok. 1000 przy ścianie. Promień symulacji w mieście kosztuje 1,3–8,6 µs.

## Testy
- **`pnpm gates`:** typy, lint, zależności, code-health, 318 testów powiązanych, hashe i build zielone. Pierwszy pełny przebieg padł na code-health (41 importów w `character-views.ts`, limit 40); po przeniesieniu pamięci zwłok całość puszczona drugi raz.
- **42 pliki testów rąk, chodu, śmierci, broni i ragdolla:** 730 z 730.
- **`pnpm dowod`:** test każdego wpisu pada na kodzie bez poprawki i przechodzi z nią.
- **Mutacje** (`docs/mutacje/ciala.json` z `--auto-progi`): 83 z 83 zgodne z oczekiwaniem. Cztery z nich mają przechodzić: dotyczą gęstości próbek zasięgu upadku, nie progu.
- **Zmienione istniejące testy:** `death-from-here` (kolana i kostki wyjęte z miary zaniku pozy) i `corpse-hold` (po wczytaniu poza śmierci zamiast ogłuszenia, część o ścianie została).
- **Obraz:** paski z areny przed i po: śmierć w otwartym miejscu, śmierć przy murku i Mori. Sceny śmierci były tymczasowe i nie ma ich w zmianie.

## Nie sprawdzono
- Prawdziwej przeglądarki z kartą graficzną i telefonu.
- Kosztu sondy ścian w pełnej scenie miasta; zmierzone są liczba promieni i sam promień symulacji.
- Zdjęć pierwszej klatki dłoni (G-2160) i powrotu kawałka mapy; oba pilnują testy.
- Testów e2e, w tym migawek NPR; puści je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

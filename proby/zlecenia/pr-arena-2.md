Drugi krok areny mechanik (ADR-0144): strona `?arena=<sytuacja>` i pasek klatek ruchu jednym poleceniem. Gracz nic nie zauważy: gra tej strony nie pobiera i nie ma jej w menu.

## Po co
Kto pracuje nad nogami, rękami albo tułowiem, dostaje teraz tę samą chwilę ruchu klatka obok klatki, bez tytułu i nowej gry:
```
pnpm podglad --arena stop chod cios --out <katalog>
```
| czas (ta maszyna, bez kolejki) | wynik |
|---|---|
| od polecenia do pierwszego paska, zimny start | 29 s (cel: 60 s) |
| następna sytuacja na otwartej stronie | 14–16 s, na obciążonej maszynie do 18,8 s |

## Co się zmienia
- **`app/src/arena/`**: plac poza miastem (miara co metr, schody i pochylnia na 3 m), trzy sytuacje zapisane jako dane, symulacja z rysowaniem na żądanie i sama strona.
  - `stop`: bieg i zatrzymanie, na płaskim i na schodach.
  - `chod`: chód, bieg, sprint, skręt.
  - `cios`: dwa ciosy Seki trafiają Hebi, potem jego pałka trafia ją. Pierwszy cios Seki uruchamia walkę, więc wątek fabuły nie jest potrzebny.
- **`boot.ts`**: nowy wiersz `PAGES`, paczka kodu ładowana tylko pod `?arena`.
- **`pnpm podglad --arena`**: ten sam proces co podgląd miasta. Jeden PNG na sytuację: górny rząd z boku, dolny z przodu, nad kolumną czas i to, co się dzieje. Opis w `docs/agenci-kroki/zdjecia.md`.
- **Poprawka przy okazji:** podgląd budował grę w trybie deweloperskim (wolniejszy kod Reacta), bo czytnik shaderów zostawiał `NODE_ENV=development`. Teraz buduje jak produkcja.
- **Z odbioru kroku 1:** test wczytania zapisu w południe. Wcześniej `TimeOfDaySync.reset` z `sent = 1` przechodził, teraz pada.

## Rozmiar gry
| | przed | po |
|---|---|---|
| kod, który pobiera gra | 7 006 488 B (gzip 2 100 049) | 7 007 591 B (gzip 2 101 131) |
| paczka areny, tylko pod `?arena` | brak | 6,6 kB |

Gra pobiera o dwa małe pliki więcej, bo części wspólne z areną są teraz osobno.

## Dowód
- **Te same wywołania renderera:** `arena-calls-session.test.ts` puszcza sesję gry i arenę na tym samym świecie i porównuje wszystkie wywołania `RenderPort` krok po kroku. Lista wyjątków ma dwa wpisy, oba o miejscach miasta (sala W-3 Tessena, hologram na ruinach fary).
- **Powtarzalność symulacji** (nie obrazu co do piksela, patrz niżej): dwa biegi dają te same pozycje w każdym kroku, inne ziarno w `cios` daje inne. `stop` i `chod` nie mają losowości, więc ziarno ich nie zmienia. Trafienia wypadają dokładnie w klatkach paska. Sytuacja startuje o podanej godzinie i w trzeciej osobie.
- **Ta sama poza co w pełnej grze:** `zgodnosc.png`, cztery chwile biegu i zatrzymania obok siebie. W obu miejscach Seki przebiega 4,725 m w 81 kroków. Porównanie okiem, klatka gry o jeden krok później, bo gra rysuje stan sprzed ostatniego kroku.
- **Gra nie ładuje areny:** `boot.test.ts` sprawdza stronę dla każdego adresu i to, że o arenę pyta tylko `boot.ts`.
- **Przeglądarka:** jeden nowy spec `e2e/arena.spec.ts` (strona startuje i daje różne klatki obu kamer).
- **Mutacje:** `docs/mutacje/adr0144-arena-2.json` z progami automatycznymi, 70 z 70 zgodnie z oczekiwaniem (na maszynach GitHuba). Trzy z nich mają przechodzić, z powodem w pliku.
- **Bramki lokalnie:** wszystkie 7 zielone w jednym pełnym biegu, na ostatnim commicie. Hashe bez zmian. Nowy spec: 9,5 s, sam test 2,1 s.

## Co widać na paskach (do paczki ruchu, tu bez poprawek)
- Seki stoi na podłodze i na stopniu, a kamera z boku pokazuje ją całą we wszystkich sytuacjach. W `cios` głowę Hebi ucina prawa krawędź w 0,90 s z boku, a w 1,15 s z przodu jego dłoń dotyka krawędzi; poprawka w kroku 3.
- `stop`: 0,05 s po puszczeniu gałki Seki stoi już prosto ze złączonymi nogami. Nie ma kroku hamującego, na schodach tak samo.
- `cios`: trafienie działa (błysk, odchylenie Hebi, potem Seki), ale pierwsza pięść kończy ok. 30 cm przed jego tułowiem, druga ok. 80 cm (Hebi już się cofnął), a pałka ok. 40 cm od jej głowy (odległości z klatek).
- Przy zatrzymaniu na schodach kamera z przodu patrzy z góry, a czubki butów zasłania najbliższy stopień.

## Co się nie powtarza na obrazie
Kroki symulacji są te same, ale dwóch pasków nie da się porównać różnicą pikseli:
- **Oczy:** faza mrugnięcia zależy od tego, co grało wcześniej na tej stronie. W 3 z 14 otwarć `stop` oczy Seki różniły się w 4 klatkach (70–568 px). Według kodu model wraca z puli silnika z licznikiem swojej twarzy (osobną próbą nie potwierdzone), a strona nie wyzeruje go bez zmiany w `engine`.
- **Hebi w `cios`:** między dwoma uruchomieniami 160–370 px na jego sylwetce w każdej klatce. Pozy i chwila ciosu okiem bez różnic, przyczyna nieznana. Kontrola miała też dwa uruchomienia bez żadnej różnicy.
- **Błysk po ciosie w Seki:** układ poziomych pasów liczy zegar strony.

## Czego nie sprawdzono
- Zgodności pozy w pełnej grze na schodach i w walce (sprawdzone: bieg i zatrzymanie na płaskim).
- Podmiany shadera na otwartej stronie areny (używa tej samej drogi co podgląd miasta).
- Pliku mp4 (opcjonalny) nie ma. Osłona, auto, panel dla człowieka i link na telefon to krok 3.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

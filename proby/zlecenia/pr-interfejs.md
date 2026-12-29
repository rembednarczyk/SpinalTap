Naprawia: G-2190, G-2191

Błąd w rysowaniu jednej części interfejsu zdejmuje tylko tę część. Do tego autozapis, który po błędzie nie nadpisuje dobrego zapisu, karta rozliczenia w niskim oknie z myszą i strzałki do komunikatu o nowej mapie. Gałąź wyrasta z #2166 i ma już scalony main po nim.

## Interfejs po własnym błędzie (G-2190)
**Przyczyna.** W `packages/ui` i `packages/app` nie było żadnej granicy błędu Reacta. Wyjątek w rysowaniu dowolnej części opróżniał `#ui-root`: znikał HUD, menu pauzy, komunikaty i okno zatrzymanej gry.

**Teraz.** Każda część strony stoi w tym samym komponencie `Part`, a wszystkie są w `game-ui.tsx`.
- **Okno**, które padło, zamyka się swoją zwykłą drogą i oddaje sterowanie, zegar i fokus. Następne otwarcie rysuje je od nowa.
- **HUD i komunikaty** próbują wrócić 3 razy co 1 s, potem dopiero w nowej grze albo po wczytaniu. Próby liczą się na całą grę i nie odnawiają się po udanym powrocie: czwarty przejściowy błąd zdejmuje HUD do nowej gry albo wczytania. HUD jest jedną częścią: stały błąd minimapy zdejmuje go w całości.
- **Sterowanie dotykiem** ma te same 3 próby, a po nich zostaje sam przycisk pauzy. Bez niego telefon nie miał drogi do menu, zapisu ani wyjścia.
- **Pauza**, która padła, wraca do gry i otwiera się następnym naciśnięciem.
- **Tytuł, wczytywanie i śmierć** po 3 próbach dają okno z przeładowaniem strony.
- **Wspomnienie**, które otwiera się samo i nie daje się narysować, nie wraca w tej grze. Inaczej zabierałoby sterowanie przy każdym kroku. Zostaje do odegrania po wczytaniu. Tak samo ekran końca: nie liczy się jako obejrzany.
- Gracz widzi istniejący komunikat o błędzie, konsola dostaje jeden wpis na 10 s.

## Zapis po błędzie (G-2190)
- **Zatrzymana gra** nie pisze autozapisu przy ukryciu ani przeładowaniu strony. Była też druga droga: przez co najmniej 2 s przed zatrzymaniem kroki idą dalej i autozapis mógł trafić w ten czas. Trzecia: samo wejście do miejsca prosi o zapis, a ten szedł przed rysowaniem klatki, która padała jako pierwsza. Zapis czeka na całą klatkę narysowaną po kroku, który o niego poprosił, więc stan, którego nie da się narysować, nie trafia do autozapisu.
- **Polecenie z interfejsu.** Próba: wyjątek przy zdjęciu kurtki, wyborze kwestii i zamknięciu sklepu zostawiał czynność w połowie, a autozapis ją zapisywał. Teraz czeka tak samo jak po przerwanym kroku.
- **Autozapis wyłączony:** gracz raz na grę dowiaduje się, że stan po błędzie może być uszkodzony.

Zapis ręczny działa jak dotąd.

## Karta i strzałki (G-2191)
| Okno z myszą | Treść karty przed | Nad rozmową | W grze i w metrze |
|---|---|---|---|
| 667 × 375 | 0 px | 181 z 181 px | 70 px |
| 740 × 360 | 0 px | 181 z 181 px | 55 px |
| 844 × 390 | 0 px | 181 z 181 px | 85 px |

- Przycisk jest cały w każdym z nich, a strzałki nad rozmową i w metrze przewijają treść i dochodzą do niego. W grze i w metrze karta stoi z lewej i na czas do 15 s zasłania minimapę. Zmiana dotyczy okien do 500 px wysokości; wyższe i dotyk bez zmian.
- **Komunikat o nowej mapie:** strzałka w górę prowadzi do niego także z czekania, ekranu końca, przejazdu i z góry listy w kiosku. W rozmowie w lewo albo w prawo, bo góra i dół zostają odpowiedziom.
- Enter i A na komunikacie naciskają jego przycisk, a nie to, co jest pod nim. Próba w Chromium pokazała, że A robiło jedno i drugie: przeładowanie i jeszcze godzinę czekania albo zamknięcie ekranu końca. Pad wysyłał klawisz wprost na `window`, gdzie Chromium nie daje pierwszeństwa fazie capture. Teraz idzie do `document`.
- W czekaniu góra przestaje dodawać godzinę, gdy komunikat jest na ekranie; lewo i prawo działają dalej.

**Zostaje:** w swobodnej grze pad nie zamyka karty. Wszystkie 16 przycisków ma tam swoją czynność. Karta znika po 15 s albo na Enter.

## Testy
- **Chromium (SwiftShader):** błąd w komunikatach, HUD-zie, otwartym ekwipunku i sklepie. Reszta interfejsu stoi, HUD wraca przed upływem 1,8 s, oba okna otwierają się znowu. Po nich działa pauza, zapis i nowa gra, a stały błąd obrazu pokazuje okno zatrzymania; autozapis przed ukryciem strony i po nim jest ten sam.
- **Chromium, zapis i dotyk:** wejście do kliniki, której obraz pada od pierwszej klatki, kończy się oknem zatrzymania, a autozapis zostaje ten sprzed wejścia. Bez błędu prośba o zapis w grze i ukrycie strony piszą jak dotąd. W 740 × 360 z dotykiem po stałym błędzie sterowania zostaje przycisk pauzy i otwiera menu.
- **Chromium, komunikat o nowej mapie:** z rozmowy, kiosku, przejazdu, czekania i ekranu końca strzałki do niego dochodzą, Enter i A z podstawionego pada dają po jednym naciśnięciu, okno zostaje otwarte, a strzałka w dół do niego wraca.
- **`e2e/ui-scale.spec.ts`:** 5 z 5, w tym nowy test karty w trzech niskich oknach (przed scaleniem main i przed zmianą klawisza pada).
- **Mutacje** (`docs/mutacje/interfejs-po-bledzie.json`): 71 z 71 zgodnych, razem z progami zmiany w obie strony.
- **`pnpm gates`:** jedyne, co padło, to zapadka rozmiaru `main.tsx`: plik zmalał, baza obniżona ze 133 na 131. Po poprawce `code-health`, `typecheck` i `lint` zielone; pozostałych bramek po niej nie powtarzano.
- **Wszystkie testy `packages/app` i `packages/ui`:** 2286 z 2286 po scaleniu main i po tej poprawce.
- Złoty hash i schemat zapisu bez zmian.

## Nie sprawdzono
- Prawdziwego telefonu i prawdziwego pada.
- Miejsca, którego pierwszy obraz wychodzi cały, a dopiero późniejszy pada: taki stan autozapis przyjmie.
- Strzałek pada w przeglądarce: w próbie z podstawionym padem sam przycisk A szedł z pada, a strzałki z klawiatury.
- Pozostałych testów e2e; puści je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

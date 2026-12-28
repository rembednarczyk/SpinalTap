Naprawia: G-1989, G-2003, G-2018, G-2019, G-2047, G-1891

Sześć usterek okien, komunikatów i zapisu. Każda najpierw odtworzona testem, każda ma osobny commit.

## Zmiana
- **Komunikaty o zapisie na tytule i w czasie ładowania (G-1989).** Rysował je tylko HUD, którego tam nie ma. Kolumna komunikatów ma teraz własną warstwę, jedną dla wszystkich ekranów, więc komunikat przy zmianie ekranu zostaje tym samym elementem. Wyjście do tytułu zabiera komunikaty gry.
- **Baza, która nie odpowiada (G-2003).** Otwarcie bazy zapisów ma limit 10 s. Po nim zapis ręczny, szybki, autozapis, wczytanie i lista kończą się zwykłym błędem, a następna próba otwiera bazę od nowa. Spóźnione otwarcie jest zamykane i niczego nie pisze. Limit biegnie w dziesięciu obrotach strony po 1 s: start gry potrafi zająć stronę dłużej niż 10 s i jeden zegar odrzucał wtedy gotową odpowiedź bazy (wykryło to pierwsze CI tego PR).
- **Spotkanie uliczne pod telefonem (G-2018).** Scena czeka, aż zamkną się telefon i inne okna, tą samą drogą co na koniec walki. Nie jest wtedy zapisana jako rozegrana, więc zapis i wczytanie jej nie gubią.
- **15 s karty rozliczenia (G-2019).** Czas stoi pod oknem, w rozmowie, w pauzie, w menu postaci i przy stronie w tle (telefon po przełączeniu aplikacji), i biegnie dalej od tego samego miejsca. Długość bez zmian.
- **Komunikat o przeładowaniu (G-2047).** Stoi pod jakością grafiki i teksturami postaci, a zmiana przy krawędzi ekranu przewija listę tylko o tyle, ile trzeba. W innych kartach zostaje na dole. Pad i strzałki trafiają na „Przeładuj teraz” z wiersza nad nim i pod nim na każdej karcie: nawigacja liczyła środki przycisków i mijała ten przy krawędzi. Lista klawiszy nie wystawia już strzałkom pozycji przewiniętych poza widok. Skutek uboczny: gdy czeka przeładowanie, strzałka w dół z części zakładek trafia od razu na „Przeładuj teraz” i mija wiersze pod zakładką; są osiągalne innymi strzałkami (dopisane do rejestru przy starszym wpisie o strzałkach).
- **Gang po skończonym przestępstwie (G-1891).** Po wyniku `failed` i `assisted` znika propozycja i znacznik przestępstwa w toku: lidera można obezwładnić, a zranienie jest napaścią. Zastrzeżenie: rozmowa z liderem otwarta w chwili końca przestępstwa zostaje otwarta, a przyjęcie roboty nic już nie robi. Tej drogi zmiana nie dotyka, to osobny wpis do rejestru.

## Do wiadomości
- „Wczytano grę” pojawia się teraz, gdy gra jest już na ekranie, a nie na początku ładowania: za ekranem ładowania start może się jeszcze nie udać. Po dłuższym wczytaniu gracz zobaczy ten komunikat w grze, a wcześniej zwykle zdążył zniknąć.
- G-1891: po samym zdjęciu znacznika ekipa zaczynała strzelać do graczki ok. 2 s po tym, jak stała jej na czatach (cztery próby na cztery, handel i wymuszenie). Dlatego jej ludzie dalej ją tolerują, tak jak gang na swoim terenie (nowe pole `ai.turf`, nie zapisywane).
- G-2019: wpis mówi o ofercie kontraktu, a 15 s ma karta rozliczenia po kontrakcie. Innej karty z takim licznikiem nie ma.

## Testy
`pnpm dowod` dla każdego wpisu: pada bez zmiany, przechodzi z nią. Mutacje `docs/mutacje/okna-i-zapis.json`: 41 z 41; doszła jedna na zajętą stronę (limit jednym zegarem), jej test sprawdzony ręcznie: pada bez poprawki. `pnpm gates`: zielone. Zrzuty 667 × 375 i 1280 × 720 tytułu, ładowania i ustawień obejrzane. Złote hashe i schemat zapisu bez zmian.

Dwa starsze testy opisywały poprzednie zachowanie i są zmienione: `wave1-hud` zakładał, że czas karty rozliczenia biegnie pod oknem (teraz stoi i biegnie dalej od swoich 10 s), a `session-order` nie znał czyszczenia komunikatów przy wyjściu do tytułu.

Test warstw HUD-u (`ui-scale-layers`) sprawdza teraz, że komunikat leży na skalowanej warstwie, a nie że leży w samym HUD-zie. `e2e/dialogue-fit` dostał kolumnę komunikatów w liście mierzonych części.

Nowy `e2e/settings-nav` sprawdza strzałki w ustawieniach w prawdziwym układzie (667 × 375 i 1280 × 720, oba języki, pięć kart); lokalnie pada na poprzedniej wersji i przechodzi z poprawką. Niezależna kontrola uruchomiła też zmieniony `dialogue-fit` (2 z 2). Po poprawce limitu bazy `smoke` i `graphics-toggles` przechodzą lokalnie (7 z 7); `ui-scale` i `touch-layout` sprawdza CI.

Nie sprawdzono: prawdziwego telefonu, czytnika ekranu i prawdziwej przeglądarki z zablokowaną bazą (test używa `fake-indexeddb`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Co zmienia się dla gracza
- G-1951: po wczytaniu i w nowej grze licznik RAM pokazuje RAM tej gry, więc na dotyku hacki nie zostają wyłączone.
- G-1955: premia trwającego kontraktu zostaje na HUD po wczytaniu.
- G-1952: kiosk metra zamyka się pod ostrzałem i oddaje sterowanie.
- G-1877: wczytanie na ekranie końca zamyka ten ekran i nie kasuje zakończenia we wczytanej grze.
- G-1876: silnik, pisk opon i czujnik parkowania milczą w pauzie, w menu postaci i na ekranie tytułowym.
- G-1883: wczytanie gry w aucie nie odtwarza dźwięków drzwi ani gaszonego silnika.
- G-1956: Enter na Anuluj anuluje czekanie, a po kliknięciu + lub − Enter dalej czeka wybraną liczbę godzin.
- G-1977: telefon i menu postaci nie otwierają się nad oknem czekania.
- G-1978: klawisz B nie zmienia stacji radia pod żadnym oknem; w telefonie stację wybiera się przyciskami.

## Jak
- UI nie ma już własnych list okien: czyta ze store trzy warunki, które aplikacja liczy z rejestru paneli (`panels.ts`).
- Strażnik klasy G-1515 (`hud-parts-load.test.ts`) przechodzi po wszystkich częściach HUD i pada, gdy po wczytaniu któraś pokazuje stan poprzedniej gry.
- W `main.tsx` przeniesione jedno wywołanie (`carAudio.frame`).

## Sprawdzone
- `pnpm gates` na d64bd6be: 7 z 7 zielonych (typecheck, lint, depcheck, code-health, testy powiązane 319/319, hashe, build).
- Złote hashe bez zmian.
- `pnpm dowod` z rundy 1 (10 plików testów): pada bez zmiany, przechodzi z nią. Test kliknięcia + z rundy 2 pada na 2319b1a8.
- Mutacje w `docs/mutacje/fix-g1951-okna-hud.json`: 20 pada, 1 równoważna.
- Zachowanie fokusu po kliknięciu i dotknięciu przycisku: strona testowa w Chromium (dotyk emulowany).

## Zmienione testy
- Trzy wiersze tabeli paneli (czekanie, metro, ekran końca) opisywały naprawiane błędy.
- Siedem testów UI dostaje warunek ze store; listę okien sprawdza `panel-keys-ui.test.tsx` na prawdziwej sesji, pod każdym panelem.

## Niesprawdzone
- Cała gra w przeglądarce i e2e, w tym wywołanie w `main.tsx`.
- Pełne testy pakietów (CI).
- Prawdziwy pad, telefon i czytnik ekranu.

Niezależna weryfikacja: PRZYJĘTE w dwóch rundach. Enter i fokus w oknie czekania sprawdzone na prawdziwym oknie w Chromium.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

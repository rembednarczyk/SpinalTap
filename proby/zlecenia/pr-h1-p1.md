## Co się zmienia dla gracza
- Nowa gra po śmierci zaczyna się bez telefonu, włamania, rozmowy, sklepu ani ekranu końcowego z poprzedniej gry (G-1987).
- Uszkodzony zapis nie podmienia już trwającej gry w połowie: symulacja, rozmowa i okna zostają te same (G-1991, G-1992). Gdy trzeba przy tym dociągnąć kafle mapy, ekran błędu daje tylko ponowienie i menu główne, bez powrotu do gry (sprzed zmiany, G-2008).
- Ekran ładowania po każdym błędzie ma „Spróbuj ponownie” i „Menu główne”, nie tylko przy braku kafla mapy (G-1988).

## Jak
- Kolejność przy nowej grze i wczytaniu: zbuduj symulację, wczytaj ink, dopiero potem `leave()` i reszta. Wyjątek w dwóch pierwszych krokach niczego nie rusza.
- Rejestr paneli ma `leave()` i jest częścią `SESSION_PARTS`, więc nowa gra, wczytanie i wyjście do tytułu zamykają panele jednym wywołaniem. Włamanie trzyma `hack`, a jego `reset` go nie zamyka: robi to rejestr.
- `NarrativeRuntime.loadState` przy wyjątku oddaje stan sprzed próby. inkjs czyta po kawałku i stan ucięty po polu `flows` psuł rozmowę w toku.
- `LoadingController`: błąd bez nazwy kafla daje pustą listę, ekran pokazuje wtedy nowy tekst `loading.failedStart` (en, pl) i przyciski, a przyczyna idzie do konsoli. Wyjątek rzucony od razu przez `RenderPort.prepare` jest traktowany jak odrzucony start.
- Powód przy części `radio` mówi też o kolejności wstawek.

## Zmienione oczekiwania `session-order.test.ts` (K1)
- „a new game”: telefon zamyka się po zdjęciu pobudki, a ink zeruje się na początku.
- „a load”: ink wczytuje się na początku, a telefon zamyka się po zdjęciu pobudki zamiast przed.
- „the way to the title”: bez zmian.

## Sprawdzenie
- Niezależna kontrola: PRZYJĘTE osobno dla każdego z czterech glitchy; dziewięć miejsc wyjątku, stara gra bez zmian. Ekranu błędu nie oglądano w przeglądarce i nie pilnuje go żaden test e2e.
- Testy każdego glitcha padały przed poprawką. Mutacje: `docs/mutacje/h1-p1.json`.
- Złote hashe, schemat zapisu i kontrakty `core` bez zmian. Progów liczbowych w zmianie nie ma.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

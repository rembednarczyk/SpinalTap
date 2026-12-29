Naprawia: G-2206, G-1888, G-2067, G-2013

Gracz nic nie zobaczy. Zmiana dotyczy lokalnej bramki `test:related`, wypieku tekstur postaci i miernika kodu.

- **G-2206:** z równie bliskich testów bramka bierze najszybsze, do 250 s zapisanego czasu, zamiast 40 pierwszych po nazwie. Test limitu trójkątów, który padł w #2173, teraz wchodzi. `--list` nie gubi już końca długiej listy.
- **G-1888:** testy, które czytają katalog, są w `tools/test-related/data/readers.json`. Nowy taki test bez wpisu daje czerwień.
- **G-2067:** `raport.json` wypieku ma odcisk opcji i wersji kodera, a test liczy go z kodu. Ponowny wypiek dał te same bajty, więc plików postaci nie ruszono.
- **G-2013:** pola z typów bazowych się liczą. Nowe linie bazowe tylko od miernika: UiState 113, UiIntents 70, CharacterRig 68 → 70, SettingsVm 43 → 48.

**Dowód.** Ostatnie 100 przebiegów CI na PR-ach (od 26.12): stary wybór pominął 10 czerwonych plików testów, nowy łapie 8. Ostatnie 300 (od 20.12): 17 z 23; dwa z pozostałych sześciu padły w PR-ach, które zmieniały tylko narzędzia. Zapisany czas na pięciu ostatnich gałęziach: +2%, na jedenastu +19%. Zmierzony zegarem: #2171 283 → 237 s, #2173 126 → 261 s. Testy każdego wpisu padają bez poprawki. Mutacje: 134 wykryte, żadna nie przeżyła, jedna bez wyniku. `pnpm gates` zielone.

**Granice.** Na 600 starszych przebiegach (17–20.12), z wielkimi zmianami mapy, nowy wybór łapie 35 z 91 pominiętych i gubi 3 z 10 dawniej łapanych; tam rozstrzyga CI.

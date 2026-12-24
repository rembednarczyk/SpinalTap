Migracja zapisu v58: flagi zajętych aut `parked-taken:<n>` przechodzą z indeksu na miejsce (ADR-0115, G-978). To warunek przed B3c6.

**Problem.** Stare flagi wskazują auto po indeksie w `PARKED_CARS`, a lista zmieniała kolejność (#1058, kafle). Na main żaden stary indeks nie wskazywał już właściwego auta. Do tego sim musiał czytać całą listę aut miasta tylko po to, żeby odczytać indeks.

**Zmiana.** Wzorzec: wersjonowana migracja schematu (upcasting), jak przy G-978.
- `SAVE_SCHEMA_VERSION` 57 → 58. Migracja `placeParkedFlags` w `persistence` zamienia `parked-taken:<n>` na `parked-taken:<miejsce>` według zamrożonej tabeli `parked-taken-places.ts`.
- Indeks spoza tabeli (także ujemny) jest usuwany. Flagi z miejscem zostają bez zmian, wynik jest posortowany i bez powtórzeń.
- `takenParked` w sim czyta tylko miejsca. Sim nie zna tabeli ani `PARKED_CARS`.

**Tabela.** Flagi z indeksem powstawały od #882 do #1058, cały czas pod v53. `PARKED_CARS` miała w tym czasie 7 wersji. Tylko indeksy 0–25 (parking na Placu Zamkowym) znaczą we wszystkich to samo auto, więc tylko one są w tabeli. Wybór jednej listy powtórzyłby G-978 dla zapisów z innych dni.

**Dowód.** Testy w persistence, w sesji app (wczytanie v57 oraz hash po zapisie v58 równy grze ciągłej) i w sim. Mutacje 5/5 czerwone: brak zamiany, tabela przesunięta o 1, nieznany indeks zachowany, migracja tylko podbijająca wersję, sim czytający indeks.

**Złoty hash** podłogi: 0f237496 → 8bf0ead5. Zmienia go tylko numer wersji zapisu: z wersją ustawioną na 57 przebieg daje stary hash (sprawdzone ręcznie). Reguły symulacji bez zmian. `hashes:check` zgodne.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

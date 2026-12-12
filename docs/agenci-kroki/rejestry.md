# Krok: wpisy rejestrów i polecenia `rej.py`

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją przy ostatnim commicie `docs:` i przy zgłaszaniu znalezisk.

- Wpisy rejestrów własnej zmiany (status glitcha, wpis backlogu, wiersz T) dopisz sam ostatnim commitem `docs:` na swojej gałęzi, narzędziem `rej.py`; idą w tym samym PR co zmiana (decyzja 12.12). W raporcie podaj tylko hash tego commitu i polecenia, których nie wykonałeś (np. archiwum z numerem PR).
- Nowe glitche i dopiski podaj jako gotowe polecenia narzędzia rejestrów (`python3 -I tools/rejestry/rej.py g-new …`, `g-status`, `g-note`, `t-new`, `t-append`; opis w nagłówku pliku). Numer nadaje narzędzie (zmiennej `SEKI_HEAVY_MERGE` nie ustawiaj: to miejsce zamka tylko dla scaleń orkiestratora); te polecenia wykonuje orkiestrator.
- Plików rejestrów nie edytujesz ręcznie: wpisy własnej zmiany tylko przez `rej.py`, reszta jako polecenia w raporcie.
- Gdy glitch ma klucze skanu, podaj je w `g-new … --klucze "rodzaj komórka x,z; …"` dokładnie jak w pliku bazy (`tools/glitch-scan/test/baseline/<rodzaj>.txt`); `rej.py g-sieve` wypisuje wtedy wpisy, których klucze zniknęły z bazy na main (kandydaci do archiwum).
- Indeks `docs/rejestry-indeks.md` jest generowany (`python3 -I tools/rejestry/rej.py index`, ADR-0121 (a)), nie edytuj go: każde polecenie zapisu `rej.py` przelicza go w tym samym commicie, a test `tools/rejestry` sprawdza, że jest aktualny. Na starcie czytaj z niego sekcję „Teraz”. Status glitcha zaczyna się od wartości ze zbioru zamkniętego (zgłoszone, potwierdzone, w naprawie, w PR, częściowo, zablokowane, później, odłożone, duplikat); `g-new` i `g-status` odrzucają inne.
- Rejestry i archiwa (`docs/glitches.md`, `docs/glitches-archiwum.md`, `docs/backlog.md`, `docs/backlog-archiwum.md`, `docs/topografia.md`, `docs/decyzje.md`) czytasz grepem po ID, nie w całości (ADR-0121 (b)).

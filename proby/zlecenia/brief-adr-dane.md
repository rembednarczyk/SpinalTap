# Dane do budowy w każdym otwartym ADR (22.12, prośba użytkownika)
Użytkownik: „Czy każdy ADR dostanie te wypracowane szczegóły? Wraz z planem na wyróżniki?” Odpowiedź: tak, każdy.
Worktree: /home/user/SpinalTap/.claude/worktrees/porzadek-adr (gałąź docs/porzadek-adr-22-12). Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md; tylko dokumenty.
Źródła w worktree: docs/plany/przeglad-adr-22-12.md, notatki docs/plany/przeglad-adr-22-12/*.md (tam są szczegóły z dowodami), docs/decyzje.md (ostatnie sekcje, decyzje użytkownika mają pierwszeństwo). Kod czytaj w tym worktree, a stan main przez git show origin/main:<plik>.

W każdym otwartym ADR ma być jedna sekcja „## Dane do budowy (22.12)” w stałym układzie:
1. **Stan na main**: co działa, z PR-em albo plikiem:linią; popraw też nagłówek Status, jeśli kłamie.
2. **Etapy, które zostały**: tabela etap | zakres jednego PR-a | rozmiar (S/M/L) | zależy od | dotyka plików. Jeden etap to jeden mały PR.
3. **Wartości**: każda liczba z jednostką i źródłem (decyzja użytkownika, pomiar, kod) albo z dopiskiem „propozycja bez pomiaru”.
4. **Test przyjęcia** do każdego etapu: co mierzy, próg, ziarna; test ma paść przed zmianą.
5. **Przypadki brzegowe**: wczytanie zapisu w trakcie, pauza, śmierć, dotyk i pad, słaby telefon, tylko te, które mają sens dla tego ADR-u.
6. **Zapis i złoty hash**: czy się zmieniają i czy jest na to zgoda.
7. **Czego nie wiadomo** i kto to rozstrzyga (pomiar, użytkownik).
Zasady pisania: sprawdź w kodzie to, co wpisujesz, zamiast przepisywać notatkę; notatka mogła się pomylić. Brakującą liczbę zaproponuj z uzasadnieniem w jednym zdaniu. Sekcja 25 do 70 linii; zastępuje stare plany, które straciły ważność (usuń je albo skróć do jednego zdania, historia jest w git). Prosta polszczyzna, bez długich myślników i bez konstrukcji „to nie X, to Y”.
Tylko pliki z Twojej listy. Nie commituj, jeśli brief tego nie każe: commit robi agent końcowy.

Mutacje liczą maszyny GitHuba, a maszyna sesji zostaje dla przeglądarki i bramek (decyzja użytkownika 26.12, ADR-0122).

**Dlaczego.** W pomiarze 13 godzin oba miejsca kolejki `seki-heavy` były zajęte przez 97% czasu, z tego 51% przez mutacje.

**Co się zmienia**
- `pnpm mutate … --ci`: commit idzie na gałąź `mutacje/<znak>`, lista dzieli się na najwyżej 8 maszyn (`.github/workflows/mutate.yml`, tylko `workflow_dispatch`, uprawnienia tylko do odczytu), wynik wraca w jednej tabeli, a gałąź znika. Mutacja z maszyny, która padła, dostaje `błąd` i nie znika z tabeli.
- `--po <mutate.json>`: mutacja zgodna w poprzednim wyniku nie rusza drugi raz, gdy ona, jej plik i testy są takie same.
- Lokalnie jedna kopia commita na cały bieg, przywracana przed każdą mutacją (dotąd kopia na mutację, więc pamięć modułów Vitesta przepadała). Bieg mutacji kończy się na pierwszym padającym teście; gdy to tylko przekroczony czas, idą wszystkie testy.
- Reguły pracy agentów: najpierw obraz, potem testy; dwie ciężkie prace naraz; jedna widoczna cecha na PR.

**Sprawdzone.** Testy `tools/dowod` i `tools/code-health`, typy, lint. **Niesprawdzone przed scaleniem:** samo uruchomienie na GitHubie, bo `workflow_dispatch` działa dopiero z main; próba zaraz po scaleniu.

Gracz nic nie widzi.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

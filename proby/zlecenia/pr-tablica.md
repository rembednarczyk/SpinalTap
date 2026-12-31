**Zmiana (decyzja użytkownika 31.12, „Tak, wprowadź obie grupy i popraw W toku oraz ADR-y”):** kolumna „Weryfikacja” na tablicy była zawsze pusta, bo skrypt nigdy nic do niej nie wpisywał.

- **Weryfikacja:** PR-y z `pnpm state --hold` z powodem oraz rzeczy do obejrzenia przez użytkownika (`pnpm board obejrzyj <id> …` z linkiem);
- **W toku:** tylko prace wpisane przez `pnpm board praca <id> …` oraz ich glitche i ADR-y. Glitche naprawione częściowo wracają do „Do zrobienia” z etykietą;
- **ADR-y:** liczone z `docs/adr/README.md`, archiwum i ostatniej tabeli „Etapy” (wiersz ze słowem „zrobione” jest zamknięty). Wcześniej były wpisywane ręcznie i stały od 19.12.

**Sprawdzone:** nowy test pięciu kolumn w `night-board-state.test.ts`, tablica przeliczona na prawdziwych danych, strona obejrzana na szerokim ekranie i w rozmiarze telefonu.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

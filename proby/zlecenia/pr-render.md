Render budował grę po każdym scaleniu, także gdy zmieniła się sama dokumentacja, i 29.12 zużył miesięczne 500 minut. Teraz pomija scalenia, które zmieniają tylko: `docs/`, `changelog.d/`, pliki `.md` w katalogu głównym, `e2e/`, `tools/`, testy pakietów, `.github/` i `.claude/`. Decyzja użytkownika z 29.12.

Pliki `.md` w `packages/app/public` trafiają do gry, więc nadal uruchamiają budowanie.

**Sprawdzone:** składnia z dokumentacją Render, plik wczytuje się jako YAML, kod gry nic nie importuje z tych katalogów. Na 161 scaleniach od 22.12 filtr pomija 60 (37%) i żadne z nich nie zmienia `packages/*/src` ani `packages/app/public`.

**Nie sprawdzone:** działanie na samym Render; limit odnowi się w styczniu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

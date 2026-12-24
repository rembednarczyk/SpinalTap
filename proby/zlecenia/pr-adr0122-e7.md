## ADR-0122 E7 (P9 + P10): `pnpm ci:czekaj` i `pnpm stan`, `oddaj` sam rozwiązuje konflikt indeksu

- `ci:czekaj <PR|sha>`: czeka na check-runy i kończy jedną linią: ZIELONE, CZERWONE z liniami błędów z logu joba (do 30), albo LIMIT. Kody: 0 zielone, 3 czerwone, 4 limit, 2 zły argument.
- `stan [--zapisz]`: otwarte PR-y, worktree i raporty; z `--zapisz` podmienia blok `<!-- auto -->…<!-- /auto -->` w pliku stanu, reszta pliku nietknięta.
- `wspolne.sh`: odczyt check-runów (`check_runs`, `ci_zle`) ze stronami `page=N`; `scal.sh` z niego korzysta, zasady bez zmian.
- `oddaj.sh`: gdy jedynym plikiem w konflikcie jest `docs/rejestry-indeks.md`, bierze wersję main, przelicza indeks i domyka scalenie. Konflikt w innym pliku nadal daje kod 3.
- Dokumentacja: `docs/agenci-kroki/orkiestracja.md` („Czekanie na CI”, „Orientacja”), wiersz E7 ADR-0122.

### Sprawdzone
- `tools/orkiestracja`: 43 testy (21 nowych dla ci:czekaj/stan, 2 dla oddaj); test konfliktu indeksu pada na poprzednim `oddaj.sh`.
- `pnpm mutate`: 10/10 mutacji pada.
- Sondy tylko do odczytu na repo: zielony PR, limit, czerwony commit z liniami `##[error]`, `pnpm stan`.
- `pnpm gates --skip test:rerun`: 6/6 (hashes zielone w pierwszym biegu; pełne testy pakietów w CI, decyzja 12.12).

### Niesprawdzone
- Logi w formacie innym niż GitHub Actions (wynik wtedy „bez linii błędu”).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

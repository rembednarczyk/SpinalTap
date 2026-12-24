## Skrypty orkiestracji: angielskie nazwy i dwa nowe (ADR-0122, zmiana 17.12)

Decyzja użytkownika 17.12 („Tak, wszystkie 6. Jedna uwaga: zmień wszystkie nazwy skryptów na angielskie”).

- Zmiana nazw (git mv): `oddaj.sh` → `handoff.sh`, `scal.sh` → `merge-pr.sh`, `stan.sh` → `status.sh`, `ci-czekaj.sh` → `ci-wait.sh`, `wspolne.sh` → `common.sh`; skrypty pnpm `handoff`, `merge-pr`, `ci:wait`, `status`.
- Nowy `registry-commit.sh` (P23): po `rej.py` przywraca indeks z HEAD, commit `docs(rejestr): …` ze stopką, push, wypisuje sha i następny wolny numer G (`--stan` podmienia go w pliku stanu).
- Nowy `after-merge.sh` (P24): `merge-pr`, archiwum glitchy z `registry-commit`, lista PR-ów do odświeżenia main, gdy scalony PR dotykał `packages/` (`--refresh` odświeża przez `handoff`).
- Odwołania: package.json, docs/agenci-kroki/orkiestracja.md, narzedzia.md (przegenerowane), .claude/agents/orchestrator.md, ADR-0122 („Zmiana 17.12”, E15), docs/adr/README.md.

Testy `tools/orkiestracja` 53/53 (było 43), 4 celowe usterki w nowych skryptach wywracają testy; `pnpm gates` 7/7.
Nie sprawdzono: nowe skrypty na prawdziwym repo i GitHubie (tylko atrapy).

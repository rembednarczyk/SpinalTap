# Brief: co jeszcze zrobić maszynowo i deterministycznie, żeby odciążyć agentów (druga runda po ADR-0122)

Analiza tylko do odczytu. Repo `/home/user/SpinalTap` (main), nie edytuj plików repo, nie commituj, nie przełączaj gałęzi. Piszesz tylko w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/analiza-procedur2*` (raport `analiza-procedur2.md`, skrypty i wyniki pośrednie obok). Raport końcowy po polsku, do 2500 znaków, bez myślników em.

## Pytanie użytkownika
„Sprawdź w kodzie, co jeszcze możemy robić maszynowo/deterministycznie, aby odciążyć agentów.”

## Co już jest (nie proponuj ponownie, chyba że z danymi, że nie działa)
ADR-0122 (`docs/adr/0122-procedury-zamiast-tokenow.md`): P1 `lublin:pomiary`, P2 `car:probe all`, P3 `mutate`, P4 `dowod`, P5 `tools/orkiestracja/oddaj.sh` i `scal.sh`, P6 hook sondy kontekstu, P7 `bench:memo`, P8 czas w `seki-heavy`. Wcześniej: `pnpm gates`, `tiles:measure`, `rej.py` (rejestry), `test:related`, `test-rerun`, `glitch-scan`, `pr-prep`, `ci-scope`, `hashes`, `code-health`, `i18n-scan` (katalog `tools/`).

## Dane (dowody, nie przeczucia)
- Transkrypty agentów: `/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/agent-*.jsonl` (ok. 790 agentów, `*.meta.json` z typem). Pliki są duże: przetwarzaj skryptem Pythona (`python3 -I`), nie czytaj ich narzędziem Read. Wyciągnij wywołania narzędzi (Bash: komenda; Write: ścieżka; Read: ścieżka) i zużycie tokenów z `message.usage`.
- Policz i pogrupuj:
  1. Komendy Bash powtarzane między agentami po normalizacji (sha, ścieżki worktree, liczby): najczęstsze wzorce, liczba agentów, tokeny wyniku.
  2. Skrypty pisane od nowa (heredoc `python3 - <<`, `node -e`, pliki `*.py`/`*.mjs`/`*.ts` zapisywane do scratchpada albo `/tmp`): grupy o podobnej treści (sondy, przeliczenia, parsowanie logów, porównania z main).
  3. Pliki czytane na starcie przez wielu agentów (Read i `sed -n`/`cat`), z rozmiarem.
  4. Pętle czekania (`sleep`, `until`, ponowne `cat` logów), ponowienia tej samej komendy po błędzie.
  5. Czynności po stronie orkiestratora powtarzane w każdej rundzie (stan, dziennik, raporty, briefy) na podstawie `/root/.claude/stan-orkiestratora-dziennik.md` (grep, nie czytaj w całości) i szablonów w `.claude/agents/orchestrator.md` („Szablon briefu”).
- Uwzględnij różnicę przed i po 12.12 20:00Z (narzędzia ADR-0122 weszły wtedy), jeśli dane pozwalają.

## Sprawdź też
- P6: plik `~/.claude/kontekst-dziennik.md` nie istnieje, choć hook `SubagentStop` jest w `.claude/settings.json` repo. Ustal przyczynę (np. sesja działa z katalogu `/home/user`, więc ustawienia projektu SpinalTap mogą się nie wczytywać) i opisz, jak to sprawdzić i naprawić. Nie zmieniaj ustawień.
- Kroki w `docs/agenci-kroki/*.md` i definicje `.claude/agents/*.md`: które kroki są listą komend do ręcznego wykonania, a mogłyby być narzędziem.

## Wynik
W `analiza-procedur2.md`: tabela kandydatów: czynność | dowód (liczba agentów, wywołań, szacunek tokenów) | proponowane narzędzie albo zmiana | deterministyczne tak/nie | koszt zbudowania S/M/L | zysk. Posortuj po zysku do kosztu. Dla 3-5 najlepszych krótki szkic interfejsu (polecenie, wejście, wyjście). Osobno: P6 (przyczyna i naprawa). W raporcie końcowym: top 5 z liczbami, P6, czego nie dało się zmierzyć.

Nie kończ, dopóki plik raportu nie jest zapisany. Nie kończ tury z „czekam na wynik”.

#!/usr/bin/env bash
# Commit i push gałęzi rejestru po poleceniach `rej.py` (ADR-0122, zmiana 17.12, P23), dla orkiestratora.
# Działa w repo bieżącego katalogu (worktree gałęzi rejestru).
#
#   tools/orkiestracja/registry-commit.sh [--dry-run] [--stopka <plik>] [--stan <plik>] "<opis>"
#
# Kroki:
#  1. docs/rejestry-indeks.md z HEAD (zapisy `rej.py` go przeliczają; indeks liczy `handoff` przy oddaniu);
#  2. `git add -A -- docs` i commit „docs(rejestr): <opis>” ze stopką; bez zmian w docs/ commitu nie ma;
#  3. `git push -u origin HEAD:<gałąź>`, do 4 ponowień (2, 4, 8, 16 s); odrzucenie bez ponowień;
#  4. następny wolny numer: największy G-NNN w docs/glitches.md i docs/glitches-archiwum.md plus 1;
#     z --stan podmienia w pliku każde „Następny wolny G-NNNN” na nowy numer.
# Wynik (stdout, jedna linia): `<pełny sha HEAD> G-<n>`.
# Stopka jak w handoff.sh: `--stopka <plik>` albo ORKIESTRACJA_STOPKA (do repo nie trafia).
# --dry-run robi kroki lokalne (commit, numer, plik stanu), a push tylko wypisuje.
# Kody: 2 zły argument albo stan, 5 push, 1 inny błąd git. Bez force-push, amend, --no-verify i stash.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Commit i push gałęzi rejestru po poleceniach rej.py (ADR-0122 P23), dla orkiestratora.
Użycie: pnpm registry-commit [--dry-run] [--stopka <plik>] [--stan <plik>] "<opis>"
Wejście: worktree gałęzi rejestru (bieżący katalog) ze zmianami rej.py w docs/; stopka atrybucji
  z --stopka albo ORKIESTRACJA_STOPKA.
Wyjście: docs/rejestry-indeks.md z HEAD, commit „docs(rejestr): <opis>” ze stopką, push z ponowieniem
  (odrzucony: raz git pull --no-rebase ze stopką, konflikt cofnięty);
  jedna linia „<sha> G-<n>” z następnym wolnym numerem glitcha. --stan <plik> podmienia w pliku
  „Następny wolny G-NNNN”. --dry-run robi kroki lokalne, push tylko wypisuje.
Kody: 0 gotowe, 1 błąd git, 2 zły argument albo stan, 5 push.
POMOC
  exit 0 ;;
esac
NAZWA=registry-commit
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

DRY_RUN=0
stopka="${ORKIESTRACJA_STOPKA:-}"
stan=""
args=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --stopka) [ $# -ge 2 ] || { echo "registry-commit: --stopka bez pliku" >&2; exit 2; }; stopka=$(cat -- "$2"); shift ;;
    --stan) [ -f "${2:-}" ] || { echo "registry-commit: --stan wymaga istniejącego pliku" >&2; exit 2; }; stan=$2; shift ;;
    -*) echo "registry-commit: nieznana opcja $1" >&2; exit 2 ;;
    *) args+=("$1") ;;
  esac
  shift
done
if [ "${#args[@]}" -ne 1 ] || [ -z "${args[0]// /}" ]; then
  echo "użycie: registry-commit.sh [--dry-run] [--stopka <plik>] [--stan <plik>] \"<opis>\"" >&2
  exit 2
fi
opis=${args[0]}
stopka=$(printf '%s' "$stopka" | sed -e '/^[[:space:]]*$/d')
[ -n "$stopka" ] || { echo "registry-commit: brak stopki (--stopka <plik> albo ORKIESTRACJA_STOPKA)" >&2; exit 2; }
[ -z "$stan" ] || stan=$(cd "$(dirname -- "$stan")" && pwd)/$(basename -- "$stan")

top=$(git rev-parse --show-toplevel 2>/dev/null) || { echo "registry-commit: $(pwd) nie jest repo git" >&2; exit 2; }
cd "$top"
branch=$(git rev-parse --abbrev-ref HEAD)
case "$branch" in HEAD | main) echo "registry-commit: $top nie stoi na gałęzi rejestru (teraz: $branch)" >&2; exit 2 ;; esac
if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  echo "registry-commit: w $top trwa scalenie; dokończ je, potem ponów" >&2
  exit 2
fi

# 1–2. Indeks z HEAD, commit zmian w docs/.
index=docs/rejestry-indeks.md
if git cat-file -e "HEAD:$index" 2>/dev/null; then git checkout -q HEAD -- "$index"; fi
git add -A -- docs
commit="bez zmian"
if ! git diff --cached --quiet; then
  git commit -q -m "docs(rejestr): $opis" -m "$stopka"
  commit="nowy"
fi
sha=$(git rev-parse HEAD)

# 3. Push z ponowieniem przy błędzie sieci; odrzucony (ktoś pushował gałąź rejestru): raz git pull --no-rebase
# (fetch i scalenie ze stopką) i ponowienie; konflikt cofa scalenie, kod 5.
pushed=0 pulled=0
[ "$DRY_RUN" = 0 ] || { zdalnie git push -q -u origin "HEAD:$branch"; pushed=1; }
for n in 0 1 2 3 4; do
  [ "$pushed" = 0 ] || break
  [ "$n" -eq 0 ] || { echo "registry-commit: push nieudany, ponowienie $n z 4" >&2; przerwa "$n"; }
  if out=$(git push -q -u origin "HEAD:$branch" 2>&1); then
    pushed=1
    break
  fi
  printf '%s\n' "$out" >&2
  if grep -qiE 'protected branch|permission' <<<"$out" || { grep -qiE 'rejected|non-fast-forward' <<<"$out" && [ "$pulled" = 1 ]; }; then
    echo "registry-commit: push odrzucony (nie błąd sieci), bez ponowień; commit $commit $sha zostaje lokalnie" >&2
    exit 5
  fi
  if grep -qiE 'rejected|non-fast-forward' <<<"$out"; then
    # Someone else pushed the registry branch: git pull --no-rebase (fetch + merge with the footer), once.
    pulled=1
    echo "registry-commit: push odrzucony, git pull --no-rebase origin $branch i ponowienie" >&2
    if ! { git fetch -q origin "$branch" && git merge -q --no-edit -m "chore: scalenie origin/$branch do $branch" -m "$stopka" FETCH_HEAD; } >/dev/null 2>&1; then
      git merge --abort 2>/dev/null || true
      echo "registry-commit: git pull --no-rebase origin $branch z konfliktem, scalenie cofnięte; commit $sha zostaje lokalnie" >&2
      exit 5
    fi
    sha=$(git rev-parse HEAD)
  fi
done
[ "$pushed" = 1 ] || { echo "registry-commit: push nieudany po 4 ponowieniach; commit $sha zostaje lokalnie" >&2; exit 5; }

# 4. Następny wolny numer glitcha.
last=$(cat docs/glitches.md docs/glitches-archiwum.md 2>/dev/null | grep -oE '\bG-[0-9]+' | sed 's/^G-//' | sort -n | tail -n 1 || true)
next="G-$(( 10#${last:-0} + 1 ))"
if [ -n "$stan" ]; then
  if grep -qE 'Następny wolny G-[0-9]+' "$stan"; then
    sed -i -E "s/Następny wolny G-[0-9]+/Następny wolny $next/g" "$stan"
  else
    echo "registry-commit: uwaga: w $stan nie ma „Następny wolny G-NNNN”, plik bez zmian" >&2
  fi
fi
echo "$sha $next"

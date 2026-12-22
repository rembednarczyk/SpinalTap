#!/usr/bin/env bash
# Testy powiązane na main zaraz po scaleniu (polecenie użytkownika 20.12), dla orkiestratora; woła je after-merge.sh.
# Wtopa 20.12: #1970 i #1963 były zielone osobno, scalone po sobie bez main w drugim dały czerwony main (TypeError),
# a wykryło to dopiero CI kolejnych PR-ów po ok. 40 min.
#
#   tools/orkiestracja/main-check.sh [--dry-run] <sha scalenia>
#
# Kroki:
#  1. `git fetch origin main`; sha (7-40 hex) musi być commitem; pliki zmienione przez commit scalenia
#     (`git diff-tree -r`, squash ma jednego rodzica; przy scaleniu z dwoma rodzicami różnica od pierwszego);
#     z nich tylko pliki pakietów (`packages/**`: źródła, testy, fikstury i dane), obecne w commicie (usunięte
#     nie idą do test:related). Bez nich jedna linia „pominięto” i kod 0;
#  2. osobny worktree, domyślnie `<główny worktree>/.claude/worktrees/main-check` (zmienna MAIN_CHECK_DIR),
#     odłączony na sha: tworzony albo przestawiany (`checkout --force --detach`, to katalog tylko tego skryptu);
#     nigdy bieżący ani główny worktree (katalog orkiestratora): wtedy kod 2; `pnpm install --offline
#     --frozen-lockfile` w nim;
#  3. `VITEST_MAX_WORKERS=${VITEST_MAX_WORKERS:-2} timeout ${MAIN_CHECK_TIMEOUT:-1200} pnpm -s test:related <pliki>`
#     w tym worktree; pełny log (install i testy) do MAIN_CHECK_LOG albo pliku w katalogu tymczasowym;
#  4. gdy testy padły wyłącznie z przeciążenia („timed out” albo proces zabity SIGKILL, G-1965), te same pliki jeszcze
#     raz w jednym procesie i ten wynik się liczy; asercja albo nieznany błąd to od razu czerwony main.
# --dry-run: krok 1, potem tylko komendy kroków 2 i 3 (worktree i log nietknięte).
# Wynik (stdout, jedna linia): „main-check: <sha> zielone (<n> plików testów, <k> plików pakietów)”,
# „main-check: <sha> CZERWONE: <padające pliki testów>; log <plik>” albo „pominięto”.
# Kody: 0 zielone albo pominięte, 1 przygotowanie (fetch, worktree, install; ogon logu na stderr), 2 zły argument,
# 12 czerwone, 13 przekroczony czas (MAIN_CHECK_TIMEOUT).
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Testy powiązane na main zaraz po scaleniu PR-a, w osobnym worktree (polecenie użytkownika 20.12).
Użycie: pnpm main-check [--dry-run] <sha scalenia>
Wejście: sha commita scalenia (7-40 hex), po git fetch origin main. Pliki pakietów (packages/**) zmienione przez
  ten commit idą do pnpm test:related w worktree MAIN_CHECK_DIR (domyślnie <główny worktree>/.claude/worktrees/
  main-check, odłączony na sha, nigdy katalog orkiestratora) po pnpm install --offline --frozen-lockfile.
  Zmienne: VITEST_MAX_WORKERS (2), MAIN_CHECK_TIMEOUT (1200 s), MAIN_CHECK_LOG (pełny log; domyślnie plik
  tymczasowy). --dry-run: tylko komendy (worktree nietknięty).
Wyjście: jedna linia: „zielone (<n> plików testów, …)”, „CZERWONE: <padające pliki testów>; log <plik>” albo
  „pominięto, bez zmian w pakietach”. Pliki, które padły tylko przez przekroczony czas testu albo SIGKILL, idą
  jeszcze raz w jednym procesie: „zielone (…); przeciążenie, po powtórce zielone: <pliki>” albo CZERWONE.
Kody: 0 zielone albo pominięte, 1 przygotowanie (fetch, worktree, install), 2 zły argument, 12 czerwone,
  13 przekroczony czas.
POMOC
  exit 0 ;;
esac

zly() { echo "main-check: $1 (pnpm main-check --help)" >&2; exit 2; }
DRY_RUN=0 sha=""
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -*) zly "nieznana opcja $a" ;;
    *) [ -z "$sha" ] || zly "podaj jeden sha"; sha=$a ;;
  esac
done
[ -n "$sha" ] || zly "brak sha scalenia"
[[ "$sha" =~ ^[0-9a-f]{7,40}$ ]] || zly "sha to 7-40 znaków hex, nie $sha"
workers=${VITEST_MAX_WORKERS:-2} limit=${MAIN_CHECK_TIMEOUT:-1200}
[[ "$limit" =~ ^[1-9][0-9]*$ ]] || zly "MAIN_CHECK_TIMEOUT to liczba sekund, nie $limit"

# 1. Pliki pakietów zmienione przez commit scalenia.
git fetch -q origin main || { echo "main-check: git fetch origin main padł" >&2; exit 1; }
full=$(git rev-parse -q --verify "$sha^{commit}") || zly "nie ma commita $sha (po git fetch origin main)"
short=${full:0:10}
if [ "$(git rev-list --parents -n 1 "$full" | wc -w)" -gt 2 ]; then
  changed=$(git diff --name-only "$full^1" "$full")
else
  changed=$(git diff-tree -r --no-commit-id --name-only --root "$full")
fi
files=()
while IFS= read -r f; do
  [[ "$f" = packages/* ]] || continue
  if git cat-file -e "$full:$f" 2>/dev/null; then files+=("$f"); fi
done <<<"$changed"
if [ "${#files[@]}" = 0 ]; then
  echo "main-check: $short pominięto, bez zmian w pakietach"
  exit 0
fi

# 2. Worktree tylko dla tego skryptu, nigdy katalog orkiestratora.
main_wt=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
here=$(git rev-parse --show-toplevel)
dir=${MAIN_CHECK_DIR:-$main_wt/.claude/worktrees/main-check}
[[ "$dir" = /* ]] || dir="$PWD/$dir"
real() { (cd "$1" 2>/dev/null && pwd -P) || printf '%s\n' "$1"; }
for d in "$here" "$main_wt"; do
  [ "$(real "$dir")" != "$(real "$d")" ] || zly "MAIN_CHECK_DIR to katalog orkiestratora ($d), nie osobny worktree"
done
cmd="VITEST_MAX_WORKERS=$workers timeout $limit pnpm -s test:related ${files[*]}"
if [ "$DRY_RUN" = 1 ]; then
  echo "main-check: [dry-run] $short w $dir: pnpm install --offline --frozen-lockfile; $cmd"
  exit 0
fi
log=${MAIN_CHECK_LOG:-$(mktemp "${TMPDIR:-/tmp}/main-check-$short.XXXXXX")}
: >"$log"
przygotowanie() {
  echo "main-check: $short $1; log $log" >&2
  tail -n 20 "$log" >&2
  exit 1
}
if [ -e "$dir" ]; then
  # Only a worktree of this repository: `checkout --force` would wipe whatever else sits there.
  common() { git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null | xargs -r realpath; }
  [ "$(common "$dir" || true)" = "$(common .)" ] ||
    zly "$dir istnieje i nie jest worktree tego repo"
  git -C "$dir" checkout -q --force --detach "$full" >>"$log" 2>&1 || przygotowanie "worktree nie przestawiony na $short"
else
  mkdir -p -- "$(dirname -- "$dir")"
  git worktree add -q --detach "$dir" "$full" >>"$log" 2>&1 || przygotowanie "worktree nie utworzony"
fi
(cd "$dir" && pnpm install --offline --frozen-lockfile) >>"$log" 2>&1 || przygotowanie "pnpm install --offline --frozen-lockfile padł"

# 3. Testy powiązane.
rc=0
(cd "$dir" && VITEST_MAX_WORKERS=$workers timeout "$limit" pnpm -s test:related "${files[@]}") >>"$log" 2>&1 || rc=$?
plain=$(sed 's/\x1b\[[0-9;]*m//g' "$log")
if [ "$rc" = 124 ]; then
  echo "main-check: $short PRZEKROCZONY CZAS ($limit s) testów powiązanych ${#files[@]} plików pakietów; log $log"
  exit 13
fi
red() {
  local bad
  bad=$(grep -oE 'FAIL +(\|[^|]*\| +)?[^ >]+' <<<"$1" | awk '{ print $NF }' | awk '!seen[$0]++' | paste -sd ' ' - || true)
  echo "main-check: $short CZERWONE: ${bad:-(kod $rc, bez nazwy pliku w logu)}; log $log"
  exit 12
}
# Pliki, które padły wyłącznie z przeciążenia (G-1965); pusto, gdy w logu jest choć jeden inny błąd albo błąd nieznany.
overloaded() {
  awk -v dir="$(real "$dir")/" '
    function add(f) { if (!(f in seen)) { seen[f] = 1; files = files (files == "" ? "" : "\n") f } }
    / FAIL +/ { f = $0; sub(/^.* FAIL +(\|[^|]*\| +)?/, "", f); sub(/ >.*$/, "", f); add(f); open = 1; next }
    /^Error: (Test|Hook) timed out in [0-9]+ms/ { open = 0; next }
    /^Caused by: Error: Worker exited unexpectedly with signal SIGKILL .*while running test file / {
      f = $0; sub(/^.*while running test file /, "", f); if (index(f, dir) == 1) f = substr(f, length(dir) + 1); add(f); killed++; next }
    /^Error: \[vitest-pool\]: Worker [a-z]+ emitted error/ { pool++; next }
    /^(Caused by: )?[A-Za-z ]*(Error|Exception)( |:|$)/ { other = 1 }
    open && NF { other = 1 }
    END { if (!other && !open && pool == killed) print files }' <<<"$1"
}
again=""
if [ "$rc" != 0 ]; then
  again=$(overloaded "$plain")
  [ -n "$again" ] || red "$plain"
  # Przekroczony czas testu albo proces zabity z braku pamięci: te same pliki jeszcze raz, w jednym procesie.
  mapfile -t retry <<<"$again"
  printf '\n=== main-check: powtórka w jednym procesie: %s\n' "${retry[*]}" >>"$log"
  rc=0
  second=$(cd "$dir" && VITEST_MAX_WORKERS=1 timeout "$limit" pnpm -s exec vitest run "${retry[@]}" 2>&1) || rc=$?
  second=$(sed 's/\x1b\[[0-9;]*m//g' <<<"$second")
  printf '%s\n' "$second" >>"$log"
  if [ "$rc" = 124 ]; then
    echo "main-check: $short PRZEKROCZONY CZAS ($limit s) powtórki: ${retry[*]}; log $log"
    exit 13
  fi
  [ "$rc" = 0 ] || red "$second"
  again="; przeciążenie, po powtórce zielone: ${retry[*]}"
fi
n=$(grep -oE 'Test Files +([0-9]+ failed \| )?[0-9]+ passed' <<<"$plain" | grep -oE '[0-9]+' | tail -n 1 || true)
echo "main-check: $short zielone (${n:-0} plików testów, ${#files[@]} plików pakietów)$again; log $log"

# Wspólne kawałki skryptów orkiestratora (`handoff.sh`, `merge-pr.sh`, `ci-wait.sh`, `round.sh`; ADR-0122 P5). Wczytywany przez `source`, nie uruchamiany.
# Tylko `gh api` REST: GraphQL i `gh pr` w tej sesji nie działają.

# Właściciel i nazwa repo GitHuba: `ORKIESTRACJA_REPO` (test, inne repo) albo adres `origin` katalogu $1.
repo_of() {
  if [ -n "${ORKIESTRACJA_REPO:-}" ]; then
    printf '%s\n' "$ORKIESTRACJA_REPO"
    return 0
  fi
  local url
  url=$(git -C "$1" remote get-url origin)
  if [[ "$url" =~ github\.com[:/]([^/]+)/([^/]+)$ ]]; then
    printf '%s/%s\n' "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]%.git}"
    return 0
  fi
  echo "$NAZWA: nie rozpoznaję repo GitHuba z origin ($url); podaj ORKIESTRACJA_REPO=właściciel/repo" >&2
  return 1
}

# Krok z efektem poza lokalnym repo (push, POST/PUT do API, usuwanie worktree): w --dry-run tylko wypisany.
zdalnie() {
  if [ "${DRY_RUN:-0}" = 1 ]; then
    printf '[dry-run]' >&2
    printf ' %q' "$@" >&2
    printf '\n' >&2
    return 0
  fi
  "$@"
}

# Przerwa przed ponowieniem n (1, 2, 3…): 2, 4, 8, 16 s; `ORKIESTRACJA_PRZERWA` zmienia podstawę (test: 0).
przerwa() {
  local base="${ORKIESTRACJA_PRZERWA:-2}"
  sleep $((base * (1 << ($1 - 1))))
}

# Check-runy commitu $2 w repo $1 (`merge-pr`, `ci:wait`, `status`): strony po 100 (`page=N`) do pierwszej niepełnej,
# bez `--paginate`. Wynik TSV w linii: nazwa, status, wynik (`brak`, gdy jeszcze go nie ma), id (job Actions).
# Kod 1, gdy gh api padnie na którejś stronie.
check_runs() {
  local page=1 out n
  while :; do
    out=$(gh api "repos/$1/commits/$2/check-runs?per_page=100&page=$page" \
      --jq '.check_runs[] | [.name, .status, (.conclusion // "brak"), (.id | tostring)] | @tsv') || return 1
    n=0
    if [ -n "$out" ]; then
      printf '%s\n' "$out"
      n=$(printf '%s\n' "$out" | wc -l)
    fi
    [ "$n" -ge 100 ] || return 0
    page=$((page + 1))
  done
}

# Linie z `check_runs` (stdin), które nie są zakończone jednym z wyników $@ (np. `success skipped`).
ci_zle() {
  awk -F'\t' -v ok=" $* " '!($2 == "completed" && index(ok, " " $3 " ") > 0)'
}

# Log joba Actions $2 w repo $1 (`ci:wait`, `round`) bez znaczników czasu i kodów ANSI; kod 1, gdy gh api go nie odda.
job_log() {
  local log
  log=$(timeout 60 gh api "repos/$1/actions/jobs/$2/logs" </dev/null 2>/dev/null) || return 1
  printf '%s\n' "$log" | sed -E 's/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z //; s/\x1b\[[0-9;]*m//g'
}

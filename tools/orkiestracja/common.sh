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

# Wstrzymane PR-y (zmiana 19.12, po NIE PRZYJĘTE weryfikatora: poprawki autora leżą lokalnie bez pushu). Plik poza
# repo z liniami `PR|powód|data`: ORKIESTRACJA_WSTRZYMANE albo /root/.claude/wstrzymane-pr.txt; brak pliku to pusta
# lista. Pisze `pnpm state --hold/--release` i `handoff` (zdejmuje po pushu), czytają `round`, `merge-pr`, `after-merge`.
wstrzymane_plik() {
  printf '%s\n' "${ORKIESTRACJA_WSTRZYMANE:-/root/.claude/wstrzymane-pr.txt}"
}

# Wpis PR-a $1 jako „<powód>|<data>”; kod 1, gdy PR nie jest wstrzymany.
wstrzymanie() {
  local f
  f=$(wstrzymane_plik)
  [ -f "$f" ] || return 1
  awk -F'|' -v n="$1" '{ p = $1; gsub(/[[:space:]#]/, "", p) } p == n { print $2 "|" $3; found = 1; exit } END { exit !found }' "$f"
}

# Bez wpisu PR-a $1; kod 1, gdy go nie było. Plik bez innych wpisów zostaje pusty.
wstrzymanie_zdejmij() {
  local f tmp
  f=$(wstrzymane_plik)
  wstrzymanie "$1" >/dev/null || return 1
  tmp=$(mktemp "${TMPDIR:-/tmp}/wstrzymane.XXXXXX")
  awk -F'|' -v n="$1" '{ p = $1; gsub(/[[:space:]#]/, "", p) } p != n' "$f" >"$tmp"
  cat "$tmp" >"$f"
  rm -f "$tmp"
}

# Linie przekroczeń czasu z logu joba „Unit test time” (stdin, już bez czasu i ANSI z `job_log`), do 3:
# `##[error]<plik> > <opis> > <test>: <czas> s, over N% of its <limit> s limit. Find what…` daje
# `<plik> > <test>: <czas> s (N% z <limit> s)`, najwyżej 160 bajtów (skraca tytuł testu na granicy znaku UTF-8,
# nie czas). Czyta wejście do końca: wcześniejsze wyjście dałoby SIGPIPE pisarzowi, a przy pipefail koniec skryptu.
# LC_ALL=C: length/substr liczą bajty, a zakres bajtów [\200-\277] przyjmuje każdy awk; gawk w locale UTF-8
# (runner CI) odrzuca go błędem „Invalid collation character” i kończy round/ci-wait kodem 1.
przekroczenia() {
  LC_ALL=C awk '
    n < 3 && /^##\[error\]/ && match($0, /: [0-9.]+ s, over [0-9]+% of its [0-9.]+ s limit/) {
      head = substr($0, 10, RSTART - 10); tail = substr($0, RSTART + 2, RLENGTH - 2)
      split(tail, w, " ")
      t = w[1] " s (" w[4] " z " w[7] " s)"
      file = head; sub(/ > .*$/, "", file)
      test = head; sub(/^.* > /, "", test)
      room = 160 - length(file) - length(t) - 5
      if (length(test) > room) {
        k = room - 3
        while (k > 0 && substr(test, k + 1, 1) ~ /[\200-\277]/) k--
        test = substr(test, 1, k) "…"
      }
      print file " > " test ": " t; n++
    }'
}

# Wpisy docs/glitches.md ($1), których bieżący status zaczyna się od „w PR #N” albo „w PR (#N”: linie „G-NNN<TAB>N”
# w kolejności pliku. „częściowo …” z numerem PR-a i „w PR” tylko we „wcześniej:” się nie liczą (strażnik zaległego
# statusu 20.12: `after-merge` dla scalonego PR-a, `round` dla PR-ów, które nie są już otwarte).
w_pr() {
  awk '
    /^### G-[0-9]+/ { id = $2; next }
    /^- Status:/ && id != "" {
      s = $0; sub(/^- Status:[[:space:]]*/, "", s)
      if (match(s, /^w PR \(?#[0-9]+/)) { n = substr(s, 1, RLENGTH); sub(/^w PR \(?#/, "", n); print id "\t" n }
      id = ""
    }' "$1"
}

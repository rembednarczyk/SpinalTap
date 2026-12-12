# Wspólne kawałki `oddaj.sh` i `scal.sh` (ADR-0122 P5). Wczytywany przez `source`, nie uruchamiany.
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

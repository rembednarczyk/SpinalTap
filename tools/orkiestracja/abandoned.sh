#!/usr/bin/env bash
# Wykrywacz porzuconej pracy dla `pnpm round` (strażnik wtop, decyzja użytkownika 19.12). Działa w repo bieżącego
# katalogu, tylko odczyt. Wołany przez round.sh, można też samemu (opis: --help).
#
#  (a) gałęzie lokalne (worktree z `git worktree list`, `worktree-agent-*`, `fix/*`, `feat/*`, `test/*`) z commitami
#      spoza origin/main, bez otwartego PR-a, z ostatnim commitem starszym niż ORKIESTRACJA_PORZUCONE_H godzin (2),
#      których zawartości nie ma w main: scalenie gałęzi do origin/main (`git merge-tree`) zmienia drzewo main
#      (squash też się liczy jako „w main”) i żaden PR tej gałęzi nie jest scalony (zbiorczo 300 ostatnio zmienionych
#      zamkniętych PR-ów, potem `gh api …/pulls?head=…&state=all`, najwyżej 10 odczytów); gałęzie starsze niż
#      ORKIESTRACJA_PORZUCONE_DNI (14) dni tylko policzone;
#  (b) z --registry: glitche z docs/glitches.md rejestru ze statusem „w naprawie” albo z „gotowe na gałęzi”,
#      bez numeru PR-a („#NNN”) w statusie i niewymienione w tytule ani pierwszej sekcji opisu otwartego PR-a.
# Wynik: linia na znalezisko, (a) od najstarszej. Kody: 0 gotowe, 2 zły argument, 6 API GitHuba.
set -euo pipefail

case " $* " in *" --help "*)
  cat <<'EOF'
Wykrywacz porzuconej pracy (19.12): gałęzie z pracą bez PR-a i poza main, glitche „w naprawie” bez PR-a.
Użycie: bash tools/orkiestracja/abandoned.sh [--registry <worktree rejestru>] (zwykle przez pnpm round)
Wejście: repo bieżącego katalogu (origin/main bez fetch), gh api REST; ORKIESTRACJA_PORZUCONE_H (2) godzin.
Wyjście: linia na znalezisko: „gałąź <g>: …” od najstarszej, „G-NNN: <status>” z rejestru.
Kody: 0 gotowe, 2 zły argument, 6 API GitHuba.
EOF
  exit 0 ;;
esac
NAZWA=round
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

registry=""
while [ $# -gt 0 ]; do
  case "$1" in
    --registry) [ -d "${2:-}" ] || { echo "round: --registry wymaga katalogu" >&2; exit 2; }; registry=$2; shift ;;
    *) echo "round: abandoned.sh: nieznany argument $1" >&2; exit 2 ;;
  esac
  shift
done
hours=${ORKIESTRACJA_PORZUCONE_H:-2} days=${ORKIESTRACJA_PORZUCONE_DNI:-14}
repo=$(repo_of .) || exit 2
now=$(date +%s)

# (a) Gałęzie: najpierw tanie filtry lokalne, potem zbiorcza lista zamkniętych PR-ów (3 strony po 100, ostatnio
# zmienione), potem merge-tree, na końcu najwyżej 10 odczytów PR-ów jednej gałęzi.
open=$(timeout 60 gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | [.head.ref, .title, ((((.body // "") | split("\n## ")[0]) // "") | gsub("\n"; " "))] | @tsv' </dev/null) || {
  echo "round: gh api nie odczytał otwartych PR-ów (porzucone)" >&2
  exit 6
}
if git rev-parse -q --verify refs/remotes/origin/main >/dev/null; then
  wtb=$(git worktree list --porcelain | awk '/^worktree / { p = substr($0, 10) } /^branch / { b = substr($0, 8); sub(/^refs\/heads\//, "", b); print b "\t" p }')
  cands=$({ cut -f1 <<<"$wtb"; git for-each-ref --format='%(refname:short)' 'refs/heads/worktree-agent-*' 'refs/heads/fix/' 'refs/heads/feat/' 'refs/heads/test/'; } | grep -v '^main$' | grep . | sort -u || true)
  tree=$(git rev-parse 'refs/remotes/origin/main^{tree}')
  heads=$(cut -f1 <<<"$open")
  old=0 left=()
  while IFS= read -r b; do
    [ -n "$b" ] || continue
    ! grep -qxF -- "$b" <<<"$heads" || continue
    n=$(git rev-list --count "refs/remotes/origin/main..refs/heads/$b" 2>/dev/null || echo 0)
    [ "$n" -gt 0 ] || continue
    ct=$(git log -1 --format=%ct "refs/heads/$b")
    [ $((now - ct)) -ge $((hours * 3600)) ] || continue
    if [ $((now - ct)) -gt $((days * 86400)) ]; then old=$((old + 1)); continue; fi
    left+=("$ct"$'\t'"$n"$'\t'"$b")
  done <<<"$cands"
  found=() skipped=0
  if [ "${#left[@]}" -gt 0 ]; then
    merged=""
    for page in 1 2 3; do
      m=$(timeout 60 gh api "repos/$repo/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=$page" --jq '.[] | select(.merged_at != null) | .head.ref' </dev/null) || {
        echo "round: gh api nie odczytał zamkniętych PR-ów (porzucone)" >&2
        exit 6
      }
      merged+="$m"$'\n'
      [ "$(grep -c . <<<"$m" || true)" -gt 0 ] || break
    done
    asked=0
    for x in "${left[@]}"; do
      IFS=$'\t' read -r ct n b <<<"$x"
      ! grep -qxF -- "$b" <<<"$merged" || continue
      mt=$(git merge-tree --write-tree refs/remotes/origin/main "refs/heads/$b" 2>/dev/null | head -n 1 || true)
      [ "$mt" != "$tree" ] || continue
      if [ "$asked" -ge 10 ]; then skipped=$((skipped + 1)); continue; fi
      asked=$((asked + 1))
      m=$(timeout 60 gh api "repos/$repo/pulls?head=${repo%%/*}:$b&state=all&per_page=100" --jq '[.[] | select(.merged_at != null)] | length' </dev/null) || {
        echo "round: gh api nie odczytał PR-ów gałęzi $b (porzucone)" >&2
        exit 6
      }
      [ "${m:-0}" = 0 ] || continue
      w=$(awk -F'\t' -v b="$b" '$1 == b { print $2; exit }' <<<"$wtb")
      found+=("$ct"$'\t'"gałąź $b: $n commit(ów) poza main, ostatni $(((now - ct) / 3600)) h temu, bez PR-a${w:+ (worktree $w)}")
    done
  fi
  [ "${#found[@]}" = 0 ] || printf '%s\n' "${found[@]}" | sort -n | cut -f2-
  [ "$skipped" = 0 ] || echo "gałęzie: $skipped kolejnych niesprawdzonych (limit 10 odczytów API)"
  [ "$old" = 0 ] || echo "gałęzie: $old z pracą poza main starszych niż $days dni (pominięte; ORKIESTRACJA_PORZUCONE_DNI)"
fi

# (b) Rejestr.
if [ -n "$registry" ] && [ -f "$registry/docs/glitches.md" ]; then
  inpr=$(cut -f2- <<<"$open" | grep -oE 'G-[0-9]+' | sort -u | tr '\n' ' ' || true)
  awk -v inpr=" $inpr" '
    /^### G-[0-9]+/ { id = $2; if (index(inpr, " " id " ")) id = ""; next }
    /^- Status:/ && id != "" {
      s = substr($0, 11)
      if ((s ~ /^w naprawie/ || s ~ /gotowe na gałęzi/) && s !~ /#[0-9]+/) print id ": " substr(s, 1, 140)
      id = ""
    }' "$registry/docs/glitches.md"
fi

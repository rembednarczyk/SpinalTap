#!/usr/bin/env bash
# Wszystko po zielonym CI i werdykcie weryfikatora jednym poleceniem (ADR-0122, zmiana 17.12, P24), dla orkiestratora.
# Działa w repo bieżącego katalogu (checkout orkiestratora).
#
#   tools/orkiestracja/after-merge.sh [--dry-run] [--refresh] [--registry <worktree rejestru>] [--map <plik>]
#     [--stopka <plik>] [--stan <plik>] <PR> [<worktree agenta>...] [G-NNN...]
#
# Kroki:
#  1. `merge-pr.sh <PR> <worktree...>`; jego kod błędu kończy skrypt;
#  2. podane G-NNN: w worktree rejestru `rej.py g-archive G-NNN <PR>` dla każdego, potem `registry-commit.sh`
#     („docs(rejestr): archiwum G-… po #<PR>”, --stan przekazany dalej);
#  3. pliki scalonego PR-a (`gh api …/pulls/<PR>/files`, strony po 100): gdy któryś leży w packages/, otwarte
#     PR-y z pliku mapy (linie `PR|worktree|plik-opisu.md`; worktree względem <główny worktree>/.claude/worktrees,
#     opis względem katalogu mapy) dostają main: bez --refresh lista gotowych komend `pnpm handoff`,
#     z --refresh `handoff.sh` dla każdego i jego linia wyniku.
# Wynik (stdout): do 10 linii. --dry-run przekazuje --dry-run do merge-pr, a rejestr i odświeżanie tylko opisuje.
# Kody: kody merge-pr (2, 3, 4, 6), 2 zły argument, 6 API GitHuba, 7 krok rejestru, 8 któryś handoff przy --refresh.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Po weryfikacji: scalenie PR-a, archiwum jego glitchy w gałęzi rejestru i lista PR-ów do odświeżenia main (ADR-0122 P24).
Użycie: pnpm after-merge [--dry-run] [--refresh] [--registry <worktree>] [--map <plik>] [--stopka <plik>]
  [--stan <plik>] <PR> [<worktree agenta>...] [G-NNN...]
Wejście: jak merge-pr; G-NNN wymaga --registry (worktree gałęzi rejestru) i stopki (--stopka albo
  ORKIESTRACJA_STOPKA); --map: linie „PR|worktree|plik-opisu.md” otwartych PR-ów orkiestratora.
Wyjście: do 10 linii: wynik merge-pr, linia rejestru („<sha> G-<n>”), a gdy scalony PR dotykał packages/,
  otwarte PR-y z mapy z gotową komendą „pnpm handoff …” (z --refresh: handoff wykonany, jego linia).
Kody: 0 gotowe, 2 zły argument, 3 i 4 z merge-pr, 6 API GitHuba, 7 krok rejestru, 8 handoff przy --refresh.
POMOC
  exit 0 ;;
esac
NAZWA=after-merge
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"
DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
LIMIT=10

zly() { echo "after-merge: $1 (pnpm after-merge --help)" >&2; exit 2; }
# Absolute path of $1 (it must exist).
abs() { printf '%s/%s\n' "$(cd "$(dirname -- "$1")" && pwd)" "$(basename -- "$1")"; }
trim() { local s=$1; s=${s#"${s%%[![:space:]]*}"}; printf '%s' "${s%"${s##*[![:space:]]}"}"; }
# $1 as one shell word, quoted only when needed.
q() {
  if [[ "$1" =~ ^[A-Za-z0-9_./:@%+=,-]+$ ]]; then printf '%s' "$1"; else printf "'%s'" "${1//\'/\'\\\'\'}"; fi
}

DRY_RUN=0 REFRESH=0 registry="" map="" stopka_file="" stan="" pr=""
wts=() gs=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --refresh) REFRESH=1 ;;
    --registry) [ -d "${2:-}" ] || zly "--registry wymaga katalogu"; registry=$(cd "$2" && pwd); shift ;;
    --map) [ -f "${2:-}" ] || zly "--map wymaga pliku"; map=$(abs "$2"); shift ;;
    --stopka) [ -f "${2:-}" ] || zly "--stopka wymaga pliku"; stopka_file=$(abs "$2"); shift ;;
    --stan) [ -f "${2:-}" ] || zly "--stan wymaga pliku"; stan=$(abs "$2"); shift ;;
    -*) zly "nieznana opcja $1" ;;
    *)
      if [ -z "$pr" ]; then [[ "$1" =~ ^[0-9]+$ ]] || zly "pierwszy argument to numer PR-a, nie $1"; pr=$1
      elif [[ "$1" =~ ^G-[0-9]+$ ]]; then gs+=("$1")
      else wts+=("$1")
      fi ;;
  esac
  shift
done
[ -n "$pr" ] || zly "brak numeru PR-a"
if [ "${#gs[@]}" -gt 0 ]; then
  [ -n "$registry" ] || zly "G-NNN bez --registry <worktree rejestru>"
  [ -n "$stopka_file" ] || [ -n "${ORKIESTRACJA_STOPKA:-}" ] || zly "G-NNN bez stopki (--stopka <plik> albo ORKIESTRACJA_STOPKA)"
fi
repo=$(repo_of .) || exit 2
out=()

# 1. Scalenie.
mopts=()
[ "$DRY_RUN" = 0 ] || mopts+=(--dry-run)
rc=0
line=$(bash "$DIR/merge-pr.sh" "${mopts[@]}" "$pr" "${wts[@]}") || rc=$?
[ "$rc" = 0 ] || exit "$rc"
out+=("$line")

# 2. Archiwum glitchy w gałęzi rejestru.
if [ "${#gs[@]}" -gt 0 ]; then
  if [ "$DRY_RUN" = 1 ]; then
    out+=("after-merge: [dry-run] w $registry: rej.py g-archive ${gs[*]} $pr, registry-commit")
  else
    for g in "${gs[@]}"; do
      (cd "$registry" && python3 -I tools/rejestry/rej.py g-archive "$g" "$pr" >/dev/null) || {
        echo "after-merge: rej.py g-archive $g $pr padł w $registry (PR już scalony)" >&2
        exit 7
      }
    done
    ropts=()
    [ -z "$stopka_file" ] || ropts+=(--stopka "$stopka_file")
    [ -z "$stan" ] || ropts+=(--stan "$stan")
    rline=$(cd "$registry" && bash "$DIR/registry-commit.sh" "${ropts[@]}" "archiwum ${gs[*]} po #$pr") || {
      echo "after-merge: registry-commit padł w $registry (PR już scalony, g-archive zrobione)" >&2
      exit 7
    }
    out+=("after-merge: rejestr ${gs[*]}: $rline")
  fi
fi

# 3. Czy scalony PR dotykał packages/.
pkgs=0 page=1
while :; do
  files=$(gh api "repos/$repo/pulls/$pr/files?per_page=100&page=$page" --jq '.[].filename') || {
    printf '%s\n' "${out[@]}"
    echo "after-merge: gh api nie odczytał plików PR-a #$pr" >&2
    exit 6
  }
  ! grep -q '^packages/' <<<"$files" || pkgs=1
  [ "$(grep -c . <<<"$files" || true)" -ge 100 ] || break
  page=$((page + 1))
done

# 4. Otwarte PR-y z mapy do odświeżenia main.
todo=()
if [ "$pkgs" = 0 ]; then
  out+=("after-merge: PR #$pr nie dotykał packages/, main do innych PR-ów niepotrzebny")
elif [ -z "$map" ]; then
  out+=("after-merge: PR #$pr dotykał packages/; bez --map nie wypiszę PR-ów do odświeżenia")
else
  open=$(gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | [(.number | tostring), .title] | @tsv') || {
    printf '%s\n' "${out[@]}"
    echo "after-merge: gh api nie odczytał otwartych PR-ów" >&2
    exit 6
  }
  main_wt=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
  mapdir=$(dirname -- "$map")
  while IFS='|' read -r n w d || [ -n "$n" ]; do
    n=${n//[[:space:]]/} w=$(trim "$w") d=$(trim "$d")
    [[ "$n" =~ ^[0-9]+$ ]] && [ "$n" != "$pr" ] || continue
    t=$(awk -F'\t' -v n="$n" '$1 == n { print "+" $2; exit }' <<<"$open")
    [ -n "$t" ] || continue
    [[ "$w" = /* ]] || w="$main_wt/.claude/worktrees/$w"
    [[ "$d" = /* ]] || d="$mapdir/$d"
    todo+=("$n"$'\t'"$w"$'\t'"$d"$'\t'"${t#+}")
  done <"$map"
  how="komendy"
  [ "$REFRESH" = 0 ] || how="odświeżam"
  [ "$DRY_RUN" = 0 ] || [ "$REFRESH" = 0 ] || how="[dry-run] bez odświeżania"
  out+=("after-merge: PR #$pr dotykał packages/; main do ${#todo[@]} otwartych PR-ów z mapy ($how)")
fi

hopts=()
[ -z "$stopka_file" ] || hopts+=(--stopka "$stopka_file")
failed=0 lines=()
for x in "${todo[@]}"; do
  IFS=$'\t' read -r n w d t <<<"$x"
  if [ "$REFRESH" = 1 ] && [ "$DRY_RUN" = 0 ]; then
    err=$(mktemp "${TMPDIR:-/tmp}/after-merge.XXXXXX")
    rc=0
    res=$(bash "$DIR/handoff.sh" "${hopts[@]}" "$w" "$t" "$d" 2>"$err") || rc=$?
    if [ "$rc" = 0 ]; then lines+=("  #$n: $res"); else
      failed=1
      lines+=("  #$n: BŁĄD kod $rc: $(grep . "$err" | head -n 1)")
    fi
    rm -f "$err"
  else
    lines+=("  #$n: pnpm handoff$( [ -z "$stopka_file" ] || printf ' --stopka %s' "$(q "$stopka_file")") $(q "$w") $(q "$t") $(q "$d")")
  fi
done
room=$((LIMIT - ${#out[@]}))
if [ "${#lines[@]}" -gt "$room" ]; then
  out+=("${lines[@]:0:$((room - 1))}" "  … i jeszcze $((${#lines[@]} - room + 1)) (pełna lista: $map)")
else
  out+=("${lines[@]}")
fi
printf '%s\n' "${out[@]}"
[ "$failed" = 0 ] || exit 8

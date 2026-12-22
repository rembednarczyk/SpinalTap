#!/usr/bin/env bash
# Scalenie zweryfikowanego PR-a i sprzątanie (ADR-0122 P5), dla orkiestratora. Działa w repo bieżącego katalogu.
#
#   tools/orkiestracja/merge-pr.sh [--dry-run] <PR> [<worktree agenta>...]
#
# Kroki:
#  0. PR z listy wstrzymanych (`pnpm state --hold` po NIE PRZYJĘTE; plik ORKIESTRACJA_WSTRZYMANE albo
#     /root/.claude/wstrzymane-pr.txt, common.sh): odmowa kodem 10 przed odczytem PR-a, także z --dry-run; poprawki
#     autora czekają lokalnie bez pushu, a zielone CI dotyczy starego head (zmiana 19.12);
#  1. PR z `gh api repos/<repo>/pulls/<PR>`: otwarty, do main, pełny sha head;
#  2. check-runs head (`check_runs` z common.sh, wszystkie strony): każdy zakończony z `success` albo `skipped`,
#     inaczej stop z listą; brak check-runs to też stop;
#  3. git fetch origin main <gałąź PR-a>: origin/<gałąź> musi być head PR-a; jeśli PR sam zmienia
#     packages/{sim,engine,app,core}: stop z listą plików, gdy main od bazy scalenia (merge-base main i head)
#     zmienił plik, który zmienia też PR, albo plik wrażliwy tego samego rodzaju co praca PR-a: mapy i tablice
#     generowane (PR je zmienia albo tools/osm-import), złoty hash (PR zmienia packages/sim/src), kontrakty core
#     (decyzje użytkownika 12.12 i 19.12; czerwony main po scaleniu: od razu revert PR-a);
#  4. `gh api -X PUT …/pulls/<PR>/merge -f merge_method=squash -f sha=<pełny sha>`;
#  5. podane worktree agentów, tylko czyste z HEAD zawartym w head PR-a, także te na gałęzi PR-a (inne zostają,
#     z uwagą na stderr: G-1913): `git worktree unlock`, `git worktree remove --force`, `git branch -D` ich gałęzi,
#     gałęzi harnessu `worktree-<nazwa katalogu>` i lokalnej gałęzi PR-a, o ile nie mają commitów spoza head i main.
#     Bieżącego ani głównego worktree nie usuwa.
# Wynik (stdout, jedna linia): `merge-pr: PR #<n> scalony squash, sha <sha scalenia> (head <sha>); …`.
# --dry-run czyta PR, CI i git naprawdę, a scalenie i sprzątanie tylko wypisuje.
# Kody: 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main zmienił wspólne pliki, 6 API GitHuba,
# 10 PR wstrzymany (zdejmuje `pnpm state --release <PR>` albo `pnpm handoff` po PRZYJĘTE).
# Bez force-push, amend, --no-verify i stash.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
Użycie: pnpm merge-pr [--dry-run] <PR> [<worktree agenta>...]
Wejście: PR otwarty do main; check-runy head (wszystkie success albo skipped); main od bazy nie zmienił
  plików PR-a ani wrażliwych tego samego rodzaju (mapy, tablice, złoty hash, kontrakty core).
Wyjście: jedna linia „merge-pr: PR #<n> scalony squash, sha <sha> (head <sha>); …”; usuwa podane worktree
  i ich gałęzie, o ile są czyste i całe w scalonym head (inne zostają, uwaga na stderr). --dry-run czyta PR, CI i git, a scalenie i sprzątanie tylko wypisuje.
Kody: 0 scalone, 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main zmienił wspólne pliki, 6 API GitHuba,
  10 PR wstrzymany po NIE PRZYJĘTE (lista ORKIESTRACJA_WSTRZYMANE; zdejmuje pnpm state --release albo handoff).
POMOC
  exit 0 ;;
esac
NAZWA=merge-pr
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

DRY_RUN=0
args=()
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -*) echo "merge-pr: nieznana opcja $a" >&2; exit 2 ;;
    *) args+=("$a") ;;
  esac
done
if [ "${#args[@]}" -lt 1 ] || ! [[ "${args[0]}" =~ ^[0-9]+$ ]]; then
  echo "użycie: merge-pr.sh [--dry-run] <PR> [<worktree agenta>...]" >&2
  exit 2
fi
pr="${args[0]}"
wts=("${args[@]:1}")

# 0. Wstrzymany PR (NIE PRZYJĘTE, poprawki bez pushu) nie idzie do scalenia mimo zielonego CI.
if h=$(wstrzymanie "$pr"); then
  echo "merge-pr: PR #$pr wstrzymany: ${h%%|*} (od ${h#*|}; $(wstrzymane_plik)); po PRZYJĘTE pnpm handoff zdejmie wstrzymanie, ręcznie: pnpm state --release $pr" >&2
  exit 10
fi
repo=$(repo_of .) || exit 2

# 1. PR.
info=$(gh api "repos/$repo/pulls/$pr" --jq '[.state, (.merged | tostring), .head.sha, .head.ref, .base.ref] | @tsv') || {
  echo "merge-pr: gh api nie odczytał PR-a #$pr" >&2
  exit 6
}
IFS=$'\t' read -r state merged sha ref base <<<"$info"
if [ "$state" != open ] || [ "$merged" = true ]; then
  echo "merge-pr: PR #$pr nie jest otwarty (state $state, merged $merged)" >&2
  exit 2
fi
[ "$base" = main ] || { echo "merge-pr: PR #$pr idzie do $base, nie do main" >&2; exit 2; }
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "merge-pr: niepełny sha head PR-a: $sha" >&2; exit 2; }

# 2. CI na bieżącym head.
runs=$(check_runs "$repo" "$sha") || {
  echo "merge-pr: gh api nie odczytał check-runs $sha" >&2
  exit 6
}
[ -n "$runs" ] || { echo "merge-pr: brak check-runs na head $sha (CI nie ruszyło?)" >&2; exit 3; }
total=$(printf '%s\n' "$runs" | wc -l)
bad=$(printf '%s\n' "$runs" | ci_zle success skipped)
if [ -n "$bad" ]; then
  echo "merge-pr: CI na $sha nie całe zielone ($(printf '%s\n' "$bad" | wc -l) z $total):" >&2
  printf '%s\n' "$bad" | head -n 20 | awk -F'\t' '{ printf "  %s: %s %s\n", $1, $2, $3 }' >&2
  exit 3
fi

# 3. Main a sim, engine, app od bazy scalenia.
git fetch -q origin main "$ref"
fetched=$(git rev-parse "refs/remotes/origin/$ref")
if [ "$fetched" != "$sha" ]; then
  echo "merge-pr: origin/$ref ($fetched) to nie head PR-a ($sha); ktoś pushował po CI?" >&2
  exit 2
fi
mbase=$(git merge-base origin/main "$sha")
# A PR of docs or tools merges without the fresh main (user 12.12).
# 19.12 (user): stop only when main changed a file the PR also changes, or a file whose meaning crosses files
# and the PR works on the same kind: generated map files and tables (PR changes them or tools/osm-import),
# the golden hash (PR changes packages/sim/src), core contracts (any PR in packages); otherwise a green PR
# merges as it is, and main's CI after the merge is the net (red main: revert the PR at once).
own=$(git diff --name-only "$mbase" "$sha" -- packages/sim packages/engine packages/app packages/core)
moved=""
if [ -n "$own" ]; then
  allmoved=$(git diff --name-only "$mbase" origin/main -- packages/sim packages/engine packages/app packages/core)
  mine=$(git diff --name-only "$mbase" "$sha")
  common=$(comm -12 <(printf '%s\n' "$allmoved" | sort -u) <(printf '%s\n' "$mine" | sort -u))
  pick() { printf '%s\n' "$1" | grep -E "$2" || true; }
  map='^packages/app/public/map/|\.generated\.ts$'
  hash='^packages/sim/test/(determinism[^/]*\.test\.ts|fixtures/determinism-floor\.ts)$'
  sensitive=$(pick "$allmoved" '^packages/core/src/(ports|events|commands)/')
  [ -z "$(pick "$mine" "$map|^tools/osm-import/")" ] || sensitive+=$'\n'$(pick "$allmoved" "$map")
  [ -z "$(pick "$mine" '^packages/sim/src/')" ] || sensitive+=$'\n'$(pick "$allmoved" "$hash")
  moved=$(printf '%s\n%s\n' "$common" "$sensitive" | sed '/^$/d' | sort -u)
fi
if [ -n "$moved" ]; then
  n=$(printf '%s\n' "$moved" | wc -l)
  echo "merge-pr: main ruszył we wspólnych albo wrażliwych plikach od scalenia ($(git rev-parse --short "$mbase")..$(git rev-parse --short origin/main), $n plików):" >&2
  printf '%s\n' "$moved" | head -n 10 | sed 's/^/  /' >&2
  echo "  scal main do gałęzi (handoff.sh) i poczekaj na CI nowego head" >&2
  exit 4
fi

# 4. Squash z pełnym sha head.
if [ "$DRY_RUN" = 1 ]; then
  zdalnie gh api -X PUT "repos/$repo/pulls/$pr/merge" -f merge_method=squash -f "sha=$sha" --jq .sha
  msha="(dry-run)"
else
  msha=$(gh api -X PUT "repos/$repo/pulls/$pr/merge" -f merge_method=squash -f "sha=$sha" --jq .sha) || {
    echo "merge-pr: gh api nie scalił PR-a #$pr" >&2
    exit 6
  }
fi

# 5. Sprzątanie worktree i gałęzi.
here=$(git rev-parse --show-toplevel)
main_wt=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
branches=()
git show-ref --verify -q "refs/heads/$ref" && branches+=("$ref")
removed=0
warn=()
kept=()
for w in "${wts[@]}"; do
  if [ ! -d "$w" ]; then warn+=("brak $w"); continue; fi
  w=$(cd "$w" && pwd -P)
  if [ "$w" = "$(cd "$here" && pwd -P)" ] || [ "$w" = "$(cd "$main_wt" && pwd -P)" ]; then
    warn+=("pomijam bieżący albo główny worktree $w")
    continue
  fi
  b=$(git -C "$w" symbolic-ref --short -q HEAD || true)
  # Blokada (13.12, z kopii scal.sh; od G-1913 także dla worktree na gałęzi PR-a): usuwa tylko worktree z HEAD
  # zawartym w scalonym head i bez niezacommitowanych zmian. Inaczej to praca innego agenta albo poprawki autora
  # bez pushu, których squash nie ma.
  whead=$(git -C "$w" rev-parse HEAD)
  if ! git merge-base --is-ancestor "$whead" "$sha" 2>/dev/null || [ -n "$(git -C "$w" status --porcelain 2>/dev/null)" ]; then
    if [ "$b" = "$ref" ]; then
      warn+=("zostawiam $w (gałąź $b PR-a #$pr: ma commity bez pushu albo zmiany, których scalenie nie objęło)")
    else
      warn+=("pomijam $w (gałąź ${b:-odłączona}: nie należy do PR-a #$pr albo ma zmiany)")
    fi
    [ -z "$b" ] || kept+=("$b")
    continue
  fi
  [ -z "$b" ] || [[ " ${branches[*]} " == *" $b "* ]] || branches+=("$b")
  # The harness names the worktree `agent-<id>` and leaves a branch `worktree-agent-<id>` beside the
  # agent's own branch; it goes with the worktree.
  hb="worktree-$(basename "$w")"
  git show-ref --verify -q "refs/heads/$hb" && [[ " ${branches[*]} " != *" $hb "* ]] && branches+=("$hb")
  zdalnie git worktree unlock "$w" 2>/dev/null || true
  if zdalnie git worktree remove --force "$w"; then removed=$((removed + 1)); else warn+=("nie usunięto $w"); fi
done
deleted=()
for b in "${branches[@]}"; do
  [[ " ${kept[*]:-} " != *" $b "* ]] || continue
  # Gałąź z commitami spoza scalonego head i main zostaje: po `branch -D` byłyby tylko w reflogu (G-1913).
  if ! git merge-base --is-ancestor "$b" "$sha" 2>/dev/null && ! git merge-base --is-ancestor "$b" origin/main 2>/dev/null; then
    warn+=("zostawiam gałąź $b (commity spoza scalonego head PR-a #$pr)")
    continue
  fi
  if zdalnie git branch -q -D "$b"; then deleted+=("$b"); else warn+=("nie usunięto gałęzi $b"); fi
done
for x in "${warn[@]}"; do echo "merge-pr: uwaga: $x" >&2; done
echo "merge-pr: PR #$pr scalony squash, sha $msha (head $sha); CI $total zielonych; worktree usunięte: $removed; gałęzie: ${deleted[*]:-brak}"

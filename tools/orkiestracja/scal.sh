#!/usr/bin/env bash
# Scalenie zweryfikowanego PR-a i sprzątanie (ADR-0122 P5), dla orkiestratora. Działa w repo bieżącego katalogu.
#
#   tools/orkiestracja/scal.sh [--dry-run] <PR> [<worktree agenta>...]
#
# Kroki:
#  1. PR z `gh api repos/<repo>/pulls/<PR>`: otwarty, do main, pełny sha head;
#  2. check-runs head (`check_runs` z wspolne.sh, wszystkie strony): każdy zakończony z `success` albo `skipped`,
#     inaczej stop z listą; brak check-runs to też stop;
#  3. git fetch origin main <gałąź PR-a>: origin/<gałąź> musi być head PR-a; jeśli PR sam zmienia
#     packages/{sim,engine,app}: czy main ruszył tam od bazy scalenia (merge-base main i head), poza plikami testów: tak, to stop
#     z listą plików (PR samych docs i narzędzi scala się bez tego, decyzja użytkownika 12.12);
#  4. `gh api -X PUT …/pulls/<PR>/merge -f merge_method=squash -f sha=<pełny sha>`;
#  5. podane worktree agentów: `git worktree unlock`, `git worktree remove --force`, `git branch -D` ich gałęzi,
#     gałęzi harnessu `worktree-<nazwa katalogu>` i lokalnej gałęzi PR-a. Bieżącego ani głównego worktree nie usuwa.
# Wynik (stdout, jedna linia): `scal: PR #<n> scalony squash, sha <sha scalenia> (head <sha>); …`.
# --dry-run czyta PR, CI i git naprawdę, a scalenie i sprzątanie tylko wypisuje.
# Kody: 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main ruszył w sim/engine/app, 6 API GitHuba.
# Bez force-push, amend, --no-verify i stash.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Scalenie zweryfikowanego PR-a squashem i sprzątanie worktree agentów (ADR-0122 P5), dla orkiestratora.
Użycie: pnpm scal [--dry-run] <PR> [<worktree agenta>...]
Wejście: PR otwarty do main; check-runy head (wszystkie success albo skipped); main nie ruszył
  w packages/{sim,engine,app} od bazy poza plikami testów, gdy PR je zmienia.
Wyjście: jedna linia „scal: PR #<n> scalony squash, sha <sha> (head <sha>); …”; usuwa podane worktree
  i ich gałęzie. --dry-run czyta PR, CI i git, a scalenie i sprzątanie tylko wypisuje.
Kody: 0 scalone, 2 zły argument albo stan PR-a, 3 CI nie całe zielone, 4 main ruszył w sim/engine/app, 6 API GitHuba.
POMOC
  exit 0 ;;
esac
NAZWA=scal
. "$(dirname "${BASH_SOURCE[0]}")/wspolne.sh"

DRY_RUN=0
args=()
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -*) echo "scal: nieznana opcja $a" >&2; exit 2 ;;
    *) args+=("$a") ;;
  esac
done
if [ "${#args[@]}" -lt 1 ] || ! [[ "${args[0]}" =~ ^[0-9]+$ ]]; then
  echo "użycie: scal.sh [--dry-run] <PR> [<worktree agenta>...]" >&2
  exit 2
fi
pr="${args[0]}"
wts=("${args[@]:1}")
repo=$(repo_of .) || exit 2

# 1. PR.
info=$(gh api "repos/$repo/pulls/$pr" --jq '[.state, (.merged | tostring), .head.sha, .head.ref, .base.ref] | @tsv') || {
  echo "scal: gh api nie odczytał PR-a #$pr" >&2
  exit 6
}
IFS=$'\t' read -r state merged sha ref base <<<"$info"
if [ "$state" != open ] || [ "$merged" = true ]; then
  echo "scal: PR #$pr nie jest otwarty (state $state, merged $merged)" >&2
  exit 2
fi
[ "$base" = main ] || { echo "scal: PR #$pr idzie do $base, nie do main" >&2; exit 2; }
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "scal: niepełny sha head PR-a: $sha" >&2; exit 2; }

# 2. CI na bieżącym head.
runs=$(check_runs "$repo" "$sha") || {
  echo "scal: gh api nie odczytał check-runs $sha" >&2
  exit 6
}
[ -n "$runs" ] || { echo "scal: brak check-runs na head $sha (CI nie ruszyło?)" >&2; exit 3; }
total=$(printf '%s\n' "$runs" | wc -l)
bad=$(printf '%s\n' "$runs" | ci_zle success skipped)
if [ -n "$bad" ]; then
  echo "scal: CI na $sha nie całe zielone ($(printf '%s\n' "$bad" | wc -l) z $total):" >&2
  printf '%s\n' "$bad" | head -n 20 | awk -F'\t' '{ printf "  %s: %s %s\n", $1, $2, $3 }' >&2
  exit 3
fi

# 3. Main a sim, engine, app od bazy scalenia.
git fetch -q origin main "$ref"
fetched=$(git rev-parse "refs/remotes/origin/$ref")
if [ "$fetched" != "$sha" ]; then
  echo "scal: origin/$ref ($fetched) to nie head PR-a ($sha); ktoś pushował po CI?" >&2
  exit 2
fi
mbase=$(git merge-base origin/main "$sha")
# Only a PR that itself changes sim, engine or app has to be tested against main's newer code there (decision
# of the user 12.12); a PR of docs or tools merges without the fresh main.
own=$(git diff --name-only "$mbase" "$sha" -- packages/sim packages/engine packages/app)
moved=""
# Main moving only in test files does not stop the merge (decision of the user 13.12): the PR's own code
# does not change, and CI on main after the merge runs the tests together.
[ -z "$own" ] || moved=$(git diff --name-only "$mbase" origin/main -- packages/sim packages/engine packages/app \
  ':(exclude)packages/*/test/**' ':(exclude)**/*.test.ts')
if [ -n "$moved" ]; then
  n=$(printf '%s\n' "$moved" | wc -l)
  echo "scal: main ruszył w sim/engine/app od scalenia ($(git rev-parse --short "$mbase")..$(git rev-parse --short origin/main), $n plików):" >&2
  printf '%s\n' "$moved" | head -n 10 | sed 's/^/  /' >&2
  echo "  scal main do gałęzi (oddaj.sh) i poczekaj na CI nowego head" >&2
  exit 4
fi

# 4. Squash z pełnym sha head.
if [ "$DRY_RUN" = 1 ]; then
  zdalnie gh api -X PUT "repos/$repo/pulls/$pr/merge" -f merge_method=squash -f "sha=$sha" --jq .sha
  msha="(dry-run)"
else
  msha=$(gh api -X PUT "repos/$repo/pulls/$pr/merge" -f merge_method=squash -f "sha=$sha" --jq .sha) || {
    echo "scal: gh api nie scalił PR-a #$pr" >&2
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
for w in "${wts[@]}"; do
  if [ ! -d "$w" ]; then warn+=("brak $w"); continue; fi
  w=$(cd "$w" && pwd -P)
  if [ "$w" = "$(cd "$here" && pwd -P)" ] || [ "$w" = "$(cd "$main_wt" && pwd -P)" ]; then
    warn+=("pomijam bieżący albo główny worktree $w")
    continue
  fi
  b=$(git -C "$w" symbolic-ref --short -q HEAD || true)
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
  if zdalnie git branch -q -D "$b"; then deleted+=("$b"); else warn+=("nie usunięto gałęzi $b"); fi
done
for x in "${warn[@]}"; do echo "scal: uwaga: $x" >&2; done
echo "scal: PR #$pr scalony squash, sha $msha (head $sha); CI $total zielonych; worktree usunięte: $removed; gałęzie: ${deleted[*]:-brak}"

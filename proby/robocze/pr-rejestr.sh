#!/bin/bash
# PR z rejestrami: przelicza indeks, zatwierdza go, wypycha i otwiera PR.  pr-rejestr.sh "<tytuł>" <plik-opisu>
set -euo pipefail
S=/tmp/claude-0/s/999399459739/scratchpad
[ $# -eq 2 ] && [ -s "$2" ] || { echo 'użycie: pr-rejestr.sh "<tytuł>" <plik-opisu>' >&2; exit 2; }
cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374
[ -z "$(git status --porcelain)" ] || { echo "niezapisane zmiany w rejestrze" >&2; exit 3; }
python3 -I tools/rejestry/rej.py index
if [ -n "$(git status --porcelain)" ]; then
  git add docs/rejestry-indeks.md
  { echo "docs(rejestry): przeliczony indeks"; echo; cat $S/stopka.txt; } | git commit -q -F -
fi
git push -q origin rejestr-1374
gh api -X POST repos/rembednarczyk/spinaltap/pulls -f title="$1" -f head=rejestr-1374 -f base=main -F body=@"$2" --jq .number

#!/bin/bash
# Scala origin/main do gałęzi rejestru i staje na konflikcie; commit i push tylko przy czystym wyniku.
set -euo pipefail
S=/tmp/claude-0/s/999399459739/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374
[ -z "$(git status --porcelain)" ] || { echo "drzewo brudne: najpierw commit"; exit 2; }
git fetch -q origin main
if ! git merge -q origin/main -m "chore: scalenie origin/main do rejestru"; then
  r=$(git diff --name-only --diff-filter=U | grep -v '^docs/rejestry-indeks.md$' || true)
  [ -z "$r" ] || { echo "KONFLIKT, rozwiąż ręcznie i dopiero potem git add:"; echo "$r"; exit 1; }
  python3 -I tools/rejestry/rej.py index; git add docs/rejestry-indeks.md; git commit -q --no-edit
fi
if git grep -nE '^(<<<<<<< |>>>>>>> )' -- docs changelog.d; then echo "znaczniki konfliktu w plikach"; exit 1; fi
git push -q origin rejestr-1374; git log --oneline -1

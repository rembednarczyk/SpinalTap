# runda.sh <katalog> <zadania>: kadry z obecnego kodu; maska.sh robi to samo z zielonym obrazkiem
cd /home/user/SpinalTap/.claude/worktrees/plecak; /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/pm/plecak/gra/pola.ts "$2" "$1" 2>&1 | grep -v "^{" | sort | uniq -c

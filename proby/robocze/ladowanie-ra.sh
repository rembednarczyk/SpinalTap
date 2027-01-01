S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/ladowanie
for r in "$@"; do RA=$r FULL=true TS=0.4,0.433,0.467,0.5,0.533,0.567,0.633,0.7,0.767 bash $S/ladowanie-unik.sh $W $S/ladowanie-ra-$r.txt; done

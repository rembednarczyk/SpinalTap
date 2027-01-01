S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/ladowanie
for c in "$@"; do LL=${c%_*} RA=${c#*_} FULL=true TS=0.384,0.4,0.417,0.434,0.467,0.5,0.55,0.6,0.7 bash $S/ladowanie-unik.sh $W $S/ladowanie-rc-$c.txt; done

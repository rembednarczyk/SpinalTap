P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; WT=/home/user/SpinalTap/.claude/worktrees/nogi
f(){ timeout 2400 /home/user/bin/seki-heavy timeout 900 node $P/film.mjs $WT $P/dist-film-$1 $P/kl3-$1 $P/$2.json >> $P/film3.log 2>&1; echo "$1 $2 $?" >> $P/film3.log; }
: > $P/film3.log
f po plan3a; f przed plan3a; f po plan3b; f przed plan3b
echo koniec >> $P/film3.log

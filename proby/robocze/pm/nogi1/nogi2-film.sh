P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; WT=/home/user/SpinalTap/.claude/worktrees/nogi
f(){ timeout 2400 /home/user/bin/seki-heavy timeout 900 node $P/film.mjs $WT $P/dist-film-$1 $P/kl-$1 $P/$2.json >> $P/film2.log 2>&1; echo "$1 $2 $?" >> $P/film2.log; }
: > $P/film2.log
f po plan2a; f po plan2n; f przed plan2n; f po plan-b
echo koniec >> $P/film2.log

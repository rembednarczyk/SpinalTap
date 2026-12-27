for r in "a przed po" "b po przed" "c przed po" "d po przed"; do set -- $r
for v in $2 $3; do d=/home/user/SpinalTap/.claude/worktrees/start; [ $v = przed ] && d=/tmp/claude-0/s/999399459739/scratchpad/start-przed; timeout 280 /home/user/bin/seki-heavy bash /tmp/claude-0/s/999399459739/scratchpad/start-low2.sh $d $v-$1; echo $v-$1 $(cut -d' ' -f1 /proc/loadavg); done; done; echo koniec

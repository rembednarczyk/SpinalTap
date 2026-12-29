cd /home/user/SpinalTap/.claude/worktrees/wybor
S=/tmp/claude-0/s/999399459739/scratchpad/wybor-ci
k=$1; g=$2
mapfile -t L < <(python3 -I -c "
import json,os,sys
d=json.load(open('$S/real-last.json'))['$k']['$g']
print('\n'.join(f for f in d if os.path.exists(f)))")
s=$(date +%s); VITEST_MAX_WORKERS=2 pnpm exec vitest run "${L[@]}" > $S/wall-$k-$g.log 2>&1; e=$(date +%s)
echo "$k $g files ${#L[@]} wall $((e-s)) s load $(cut -d' ' -f1 /proc/loadavg)" >> $S/wall.txt

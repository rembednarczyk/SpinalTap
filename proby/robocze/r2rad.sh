# r2rad.sh <in> <out> [scene]: przebieg sond w radiowoz3
S=/tmp/claude-0/s/999399459739/scratchpad; cd ${WT:-/home/user/SpinalTap/.claude/worktrees/radiowoz3}; n=$(basename $2 .out); cp $S/${3:-rad5-scene}.ts packages/sim/test/zz-$n-scene.ts; sed "s/zz-rad2-scene/zz-$n-scene/" $S/rad2-run.test.ts > packages/sim/test/zz-$n-run.test.ts; rm -f $2 $TR
IN=$1 OUT=$2 TR=$TR timeout 2400 pnpm exec vitest run packages/sim/test/zz-$n-run.test.ts > $2.log 2>&1; echo "$1 rc $?" | tee $2.done
rm -f packages/sim/test/zz-$n-*

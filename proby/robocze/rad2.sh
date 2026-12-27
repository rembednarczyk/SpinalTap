# rad2.sh <worktree> <in> <out>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $1; cp $S/rad2-scene.ts packages/sim/test/zz-rad2-scene.ts; cp $S/rad2-run.test.ts packages/sim/test/zz-rad2-run.test.ts; rm -f $3
IN=$2 OUT=$3 TR=$TR /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run packages/sim/test/zz-rad2-run.test.ts > $3.log 2>&1; echo "$2 rc $?"

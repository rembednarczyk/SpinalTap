S=/tmp/claude-0/s/999399459739/scratchpad
r() { (cd $1 && AT=$4 KINDS=$3 SEEDS=$5 OUT=$S/radiowoz/$2.jsonl /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/radiowoz-sonda.test.ts > $S/radiowoz/$2.log 2>&1); }
P=$S/radiowoz-przed; N=/home/user/SpinalTap/.claude/worktrees/radiowoz
r $N po230 sedan,wreck 230 1,2,3,4,5,6,7,8
r $N pofree free 230 1,2,3,4,5,6,7,8,9,10,11,12
r $P przedfree free 230 1,2,3,4,5,6,7,8,9,10,11,12
r $P przed230 sedan,wreck 230 1,2,3,4,5,6,7,8

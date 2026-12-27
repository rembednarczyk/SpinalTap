S=/tmp/claude-0/s/999399459739/scratchpad
r() { (cd $1 && AT=$4 KINDS=$3 SEEDS=$5 OUT=$S/radiowoz/$2.jsonl /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/radiowoz-sonda.test.ts > $S/radiowoz/$2.log 2>&1); }
P=$S/radiowoz-przed; N=/home/user/SpinalTap/.claude/worktrees/radiowoz
K=$(seq -s, 13 36)
r $N pofree2 free 230 $K
r $P przedfree2 free 230 $K
r $N powreck2 wreck 230 $(seq -s, 9 20)
r $P przedwreck2 wreck 230 $(seq -s, 9 20)

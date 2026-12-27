# nogi4-z.sh <main|stare|wt> <held> <who>
S=/tmp/claude-0/s/999399459739/scratchpad; case $1 in wt) D=/home/user/SpinalTap/.claude/worktrees/nogi;; zap) D=$S/nogi4-stare;; *) D=$S/nogi4-$1;; esac
cp /home/user/SpinalTap/.claude/worktrees/nogi/packages/engine/test/stance-rig.ts $D/packages/engine/test/nogi4-rig.ts; cp $S/nogi4-nieparz.test.ts $D/packages/engine/test/
O=$S/nogi4-$1-$2-$3.nieparz; rm -f $O; cd $D
V_WHO=$3 V_HELD=$2 V_OUT=$O VITEST_MAX_WORKERS=1 timeout 580 pnpm exec vitest run packages/engine/test/nogi4-nieparz.test.ts 2>&1 | grep -E "Tests|Error:|Duration"

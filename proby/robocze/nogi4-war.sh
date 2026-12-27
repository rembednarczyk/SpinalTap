S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi; F=packages/engine/src/renderer/clips/cut-blow.ts
r(){ OUT=$S/nogi4-w-$1.txt VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run packages/engine/test/nogi4-war.test.ts 2>&1 | grep -E "Tests|Error"; }
cp $F $S/nogi4-cut.bak
r baza
sed -i 's/if (own && tooFar(cut.w))/if (own)/' $F; git diff --stat; r own; cp $S/nogi4-cut.bak $F
sed -i '/cut.off = offBy(pose, own);/d' $F; git diff --stat; r off; cp $S/nogi4-cut.bak $F
echo KONIEC

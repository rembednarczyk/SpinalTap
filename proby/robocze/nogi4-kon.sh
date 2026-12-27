S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi; F=packages/engine/src/renderer/clips/cut-blow.ts; T=packages/engine/test
pnpm dowod $T/gait-changes.test.ts --files $F --base 864676142 --out $S/nogi4-dowod 2>&1 | tail -8
git status --short
cp $S/nogi4-ogon.test.ts $S/nogi1-same.test.ts $T/
v(){ OUT=$S/nogi4-ogon-$1.txt NOGI_OUT=$S/nogi4-same-$1.txt VITEST_MAX_WORKERS=1 timeout 300 pnpm exec vitest run $T/nogi4-ogon.test.ts $T/nogi1-same.test.ts 2>&1 | grep -E "Tests|Error"; }
v po; cp $F $S/nogi4-cut3.bak; git show 864676142:$F > $F; v przed; cp $S/nogi4-cut3.bak $F; rm $T/nogi4-ogon.test.ts $T/nogi1-same.test.ts
cmp $S/nogi4-same-po.txt $S/nogi4-same-przed.txt && echo RUCH-IDENTYCZNY; wc -l $S/nogi4-same-po.txt
paste $S/nogi4-ogon-przed.txt $S/nogi4-ogon-po.txt; git status --short; echo KONIEC

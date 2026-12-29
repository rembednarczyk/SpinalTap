cd /home/user/SpinalTap/.claude/worktrees/mori-gra; T=/tmp/claude-0/s/999399459739/scratchpad/0132-e7/tmp
timeout 400 pnpm exec vitest run packages/engine/test/zz-e7d.probe.test.ts --disable-console-intercept > $T/t5.log 2>&1
sed -i 's/const TUCKS = 3;/const TUCKS = 1;/' packages/engine/src/renderer/clips/ground.ts
timeout 100 pnpm exec vitest run packages/engine/test/zz-e7e.probe.test.ts --disable-console-intercept > $T/t4.log 2>&1
sed -i 's/const TUCKS = 1;/const TUCKS = 3;/' packages/engine/src/renderer/clips/ground.ts
echo KONIEC >> $T/t4.log

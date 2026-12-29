cd /home/user/SpinalTap/.claude/worktrees/mori-gra; T=/tmp/claude-0/s/999399459739/scratchpad/0132-e7/tmp
sed -i 's/const TUCKS = 3;/const TUCKS = 1;/' packages/engine/src/renderer/clips/ground.ts
timeout 300 pnpm exec vitest run --disable-console-intercept packages/engine/test/zz-e7e.probe.test.ts > $T/t4.log 2>&1
sed -i 's/const TUCKS = 1;/const TUCKS = 3;/' packages/engine/src/renderer/clips/ground.ts
timeout 500 pnpm exec vitest run --disable-console-intercept packages/engine/test/zz-e7d.probe.test.ts > $T/t5.log 2>&1
timeout 500 pnpm exec vitest run packages/engine/test/{model-bounds,moon-shadow-figures,leg-skin}.test.ts tools/blender/test/character-card.test.ts > $T/t6.log 2>&1
echo KONIEC >> $T/t6.log

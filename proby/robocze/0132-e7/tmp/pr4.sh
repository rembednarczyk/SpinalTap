cd /home/user/SpinalTap/.claude/worktrees/mori-gra; T=/tmp/claude-0/s/999399459739/scratchpad/0132-e7/tmp; G=packages/engine/src/renderer/clips/ground.ts
timeout 400 pnpm exec vitest run packages/engine/test/{seat-feet,idle-hands-model,model-release}.test.ts > $T/t7.log 2>&1
cp $G $T/ground.bak
sed -i 's/^  const under = Math.max(0, before) \* (1 - w);/  if ((globalThis as unknown as { noSeat?: boolean }).noSeat) return;\n&/' $G; grep -c noSeat $G
timeout 400 pnpm exec vitest run packages/engine/test/zz-e7f.probe.test.ts --disable-console-intercept > $T/t4.log 2>&1
cp $T/ground.bak $G
echo KONIEC >> $T/t4.log

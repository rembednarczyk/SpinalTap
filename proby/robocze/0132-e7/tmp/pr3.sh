cd /home/user/SpinalTap/.claude/worktrees/mori-gra; T=/tmp/claude-0/s/999399459739/scratchpad/0132-e7/tmp; G=packages/engine/src/renderer/clips/ground.ts
cp $G $T/ground.bak
sed -i 's/      if (rise <= 1e-4) break;/      { const g = (globalThis as unknown as { tuck?: number[] }).tuck; if (g) g[i] = Math.max(g[i]!, rise); }\n&/' $G
timeout 400 pnpm exec vitest run packages/engine/test/zz-e7e.probe.test.ts --disable-console-intercept > $T/t4.log 2>&1
cp $T/ground.bak $G
timeout 400 pnpm exec vitest run packages/engine/test/model-bounds.test.ts > $T/t6.log 2>&1
echo KONIEC >> $T/t4.log

cd /home/user/SpinalTap/.claude/worktrees/dostawcze
timeout 200 pnpm exec vitest run tools/glitch-scan/test/zz-dostawcze.test.ts 2>&1 | tail -30
timeout 200 pnpm exec vitest run tools/glitch-scan/test/van-lines.test.ts tools/glitch-scan/test/lane-clear.test.ts --reporter=verbose 2>&1 | tail -30
echo KONIEC; uptime

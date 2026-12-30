cd /home/user/SpinalTap/.claude/worktrees/dostawcze
export VITEST_MAX_WORKERS=2
DOST_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-who-po.txt timeout 300 pnpm exec vitest run packages/sim/test/zz-dost.test.ts
git checkout HEAD~1 -- packages/app/public/map packages/sim/src/content/traffic-net.ts
DOST_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-who-przed.txt timeout 300 pnpm exec vitest run packages/sim/test/zz-dost.test.ts
git checkout HEAD -- packages/app/public/map packages/sim/src/content/traffic-net.ts

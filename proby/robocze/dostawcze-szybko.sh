cd /home/user/SpinalTap/.claude/worktrees/dostawcze; export VITEST_MAX_WORKERS=2
DOST_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-prof2.txt pnpm exec vitest run packages/sim/test/zz-t.test.ts 2>&1 | grep -E "Tests|Error"
rm packages/sim/test/zz-t.test.ts
pnpm exec vitest run packages/sim/test/van-line.test.ts tools/osm-import/test/traffic-layer.test.ts 2>&1 | grep -E "×|Tests|Error"

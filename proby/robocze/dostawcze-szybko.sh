cd /home/user/SpinalTap/.claude/worktrees/dostawcze; export VITEST_MAX_WORKERS=2
pnpm exec vitest run packages/sim/test/van-line.test.ts tools/osm-import/test/traffic-layer.test.ts 2>&1 | grep -E "×|Tests|Error"

cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
SEKI_POZY="$1" SEKI_POZY_OUT="$2" timeout 300 pnpm exec vitest run --config tools/character-preview/src/poses/e4.vitest.tmp.ts 2>&1 | tail -${3:-6}

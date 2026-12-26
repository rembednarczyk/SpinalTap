cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
for f in "$@"; do VITEST_MAX_WORKERS=1 SEKI_POZY=$O/$f.vrm SEKI_POZY_OUT=$O/$f.poz.json SEKI_POZY_FILM=1 timeout 300 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts --testNamePattern "writes the poses" 2>&1 | grep -v "^$" | tail -${T:-5}; done

cd /home/user/SpinalTap/.claude/worktrees/cien2; P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
L=$(grep -lE "toon-shader|figure-neon|sheet-tones|painted-ink|line-art|crowd-puppet|crowd-views|model-library|toon-material|toon-neon|outline|cloth-dent" packages/engine/test/*.test.ts)
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run $L > $P/r3t.log 2>&1; echo KONIEC $? >> $P/r3t.log

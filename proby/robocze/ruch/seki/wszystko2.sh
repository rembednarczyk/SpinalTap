cd /tmp/claude-0/s/999399459739/scratchpad/ruch/seki; echo START > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/film.log
NOWE="6 7 8 11" ORG=6,7,8 bash /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/film.sh >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/film.log 2>&1
bash /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koniec.sh > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/koniec.log 2>&1
/home/user/bin/seki-heavy timeout 600 node /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/gra.mjs /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/dist-po /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/gra > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/gra.log 2>&1
bash /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/testy.sh
cd /home/user/SpinalTap/.claude/worktrees/ruch
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run tools/animations/test packages/engine/test/full-motion.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/testy3.log 2>&1
echo CALOSC $?

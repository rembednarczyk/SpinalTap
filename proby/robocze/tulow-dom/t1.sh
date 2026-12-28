cd /home/user/SpinalTap/.claude/worktrees/tulow
VITEST_MAX_WORKERS=2 timeout 1700 pnpm exec vitest run $(sed 's#^#packages/engine/#' /tmp/claude-0/s/999399459739/scratchpad/tulow-dom/lista.txt) --reporter=json --outputFile=/tmp/claude-0/s/999399459739/scratchpad/tulow-dom/t1.json > /tmp/claude-0/s/999399459739/scratchpad/tulow-dom/t1.log 2>&1
echo KONIEC $? >> /tmp/claude-0/s/999399459739/scratchpad/tulow-dom/t1.log

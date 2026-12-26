S=/tmp/claude-0/s/999399459739/scratchpad/p1d-r2
until [ $(grep -c "^kod" $S/out/e2e.log 2>/dev/null || echo 0) -ge 1 ]; do sleep 3; done
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run tools/glitch-scan/test/glitch-scan.test.ts tools/glitch-scan/test/scan-cache.test.ts > $S/out/skan.log 2>&1; echo "kod $?" >> $S/out/skan.log

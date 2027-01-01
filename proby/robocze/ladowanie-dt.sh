S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/ladowanie
for c in "$@"; do PR=1 LL=${c%_*} RA=${c#*_} /home/user/bin/seki-heavy timeout 300 env VITEST_MAX_WORKERS=2 pnpm exec vitest run --disable-console-intercept packages/engine/test/roll-landing.test.ts -t "dodges out" > $S/ladowanie-dt-$c.log 2>&1; done; echo > $S/ladowanie-dt.done

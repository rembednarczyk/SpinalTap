#!/usr/bin/env bash
# pomiar nowych ujęć na bazie i na zmianie
P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; S=palka-seki,cios-bieg,palka-bieg,oslona-2x30,oslona-2x45,oslona-2x60,ranny-bieg9,ranny-bieg11,ranny-bieg13,ranny-bieg15
for w in "$@"; do
  case $w in przed) cd /tmp/claude-0/s/999399459739/scratchpad/nogi2-przed;; *) cd /home/user/SpinalTap/.claude/worktrees/nogi;; esac
  mkdir -p $P/nowe-$w; NOGI_OUT=$P/nowe-$w NOGI_SYT=$S VITEST_MAX_WORKERS=2 timeout 900 pnpm exec vitest run packages/app/test/nogi1-pomiar.test.ts > $P/nowe-$w/log.txt 2>&1; tail -5 $P/nowe-$w/log.txt
done; echo koniec

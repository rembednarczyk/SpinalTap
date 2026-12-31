#!/bin/bash
S3=/tmp/claude-0/s/999399459739/scratchpad/schody3r3; cd /home/user/SpinalTap/.claude/worktrees/schody3; export VITEST_MAX_WORKERS=2
for f in 0.3 0.6; do export FR=$f
timeout 235 /home/user/bin/seki-heavy pnpm map:bake:terrain > $S3/bake-$f.log 2>&1
timeout 300 pnpm sonda $S3/baza.ts --timeout 190 --out $S3/baza-f$f > /dev/null 2>&1;  timeout 500 pnpm sonda $S3/npc2.ts --timeout 330 --out $S3/npc2-f$f >/dev/null 2>&1
{ echo "== $f"; python3 -I $S3/p2.py f$f; } >> $S3/petla.txt; done; echo koniec >> $S3/petla.txt

#!/bin/bash
S3=/tmp/claude-0/s/999399459739/scratchpad/schody3r3; S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/schody3; export VITEST_MAX_WORKERS=2
until grep -q "6/6" $S3/przelicz.log; do sleep 3; done
timeout 300 pnpm sonda $S3/baza.ts --timeout 190 --out $S3/baza-k > $S3/k-baza.log 2>&1
timeout 600 pnpm sonda $S3/npc2.ts --timeout 330 --out $S3/npc2-k > $S3/k-npc2.log 2>&1
timeout 1000 pnpm sonda $S/v-schody3c/v-npc.ts --timeout 900 --out $S3/npc-k > $S3/k-npc.log 2>&1
timeout 900 /home/user/bin/seki-heavy pnpm exec vitest run tools/glitch-scan/test/glitch-scan.test.ts > $S3/k-skan.log 2>&1
echo koniec > $S3/k1.done

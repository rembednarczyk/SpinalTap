#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/rece2-mut; while ! grep -q KONIEC $D/lancuch5.done; do sleep 3; done
cd /home/user/SpinalTap/.claude/worktrees/rece; VITEST_MAX_WORKERS=2 pnpm mutate $D/e1.json --no-baseline --out $D/out-e1 > $D/e1.log 2>&1; echo KONIEC > $D/lancuch6.done
